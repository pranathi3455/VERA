import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { RotateCcw, Plus, Paperclip, Globe, Mic, Send, X, FileText, Check } from 'lucide-react';

import HeroMotionStage from '../components/dashboard/HeroMotionStage';
import DecisionChatStream from '../components/dashboard/DecisionChatStream';
import { useChat } from '../context/ChatContext';
import { useSettings } from '../context/SettingsContext';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isDark } = useSettings();

  const {
    messages,
    loading,
    activeDecisionData,
    promptQuery,
    setPromptQuery,
    sendMessage,
    startTopic,
    clearChat,
    isChatting,
    isWebSearchActive,
    toggleWebSearch
  } = useChat();

  const [attachedFile, setAttachedFile] = useState(null);
  const textareaRef = useRef(null);
  const handledQueryRef = useRef(null);
  const fileInputRef = useRef(null);

  // Check URL query parameter 'q' (from search bar or external links)
  useEffect(() => {
    const queryParam = searchParams.get('q');
    if (queryParam && queryParam.trim() && handledQueryRef.current !== queryParam.trim()) {
      handledQueryRef.current = queryParam.trim();
      startTopic(queryParam.trim());
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, startTopic, setSearchParams]);

  // Handle file picker selection from user desktop
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isImage = file.type.startsWith('image/');
    let previewUrl = null;
    if (isImage) {
      previewUrl = URL.createObjectURL(file);
    }

    let sizeFormatted = '';
    if (file.size < 1024) {
      sizeFormatted = `${file.size} B`;
    } else if (file.size < 1024 * 1024) {
      sizeFormatted = `${(file.size / 1024).toFixed(1)} KB`;
    } else {
      sizeFormatted = `${(file.size / (1024 * 1024)).toFixed(1)} MB`;
    }

    setAttachedFile({
      file,
      name: file.name,
      size: file.size,
      sizeFormatted,
      type: file.type || 'file',
      isImage,
      previewUrl
    });

    // Reset input value so re-selecting same file works
    e.target.value = '';
    textareaRef.current?.focus();
  };

  const handleRemoveAttachment = () => {
    if (attachedFile?.previewUrl) {
      URL.revokeObjectURL(attachedFile.previewUrl);
    }
    setAttachedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSendMessage = (textToSend) => {
    const raw = textToSend || promptQuery;
    if ((!raw || !raw.trim()) && !attachedFile) return;

    const attachmentPayload = attachedFile ? {
      name: attachedFile.name,
      size: attachedFile.sizeFormatted,
      isImage: attachedFile.isImage,
      previewUrl: attachedFile.previewUrl,
      type: attachedFile.type
    } : null;

    let queryText = (raw || '').trim();
    if (!queryText && attachedFile) {
      queryText = `Analyze and evaluate this attached file: ${attachedFile.name}`;
    }

    sendMessage(queryText, null, {
      searchWeb: isWebSearchActive,
      attachment: attachmentPayload
    });

    setAttachedFile(null);
  };

  const handleConvertToMatrix = (data) => {
    const target = data || activeDecisionData || {};
    navigate('/create-decision', {
      state: {
        title: target.title || 'Structured Decision',
        question: target.question || promptQuery || 'How should we evaluate candidate alternatives?',
        criteria: target.criteria || [],
        alternatives: target.alternatives || []
      }
    });
  };

  // Render Prompt Input Card (Identical sleek compact styling in both states)
  const renderPromptCard = () => (
    <div className="w-full max-w-3xl mx-auto">
      {/* Hidden file input for desktop photo/file selection */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/*,.pdf,.doc,.docx,.txt,.csv,.json,.xlsx"
        className="hidden"
      />

      <div className={`rounded-2xl sm:rounded-3xl p-3 sm:p-3.5 shadow-md border transition-all space-y-2 ${
        isDark ? 'bg-[#151D30]' : 'bg-white'
      } ${
        isWebSearchActive
          ? 'border-[#7B61FF] ring-2 ring-[#7B61FF]/10'
          : isDark
          ? 'border-[#1E293B] hover:border-[#7B61FF]/40'
          : 'border-[#D5DAEA] hover:border-[#7B61FF]/40'
      }`}>
        {/* Attached File Preview Chip */}
        {attachedFile && (
          <div className={`flex items-center justify-between p-2 sm:p-2.5 rounded-xl border border-[#7B61FF]/30 shadow-2xs ${
            isDark ? 'bg-[#1E293B]' : 'bg-[#F8F9FE]'
          }`}>
            <div className="flex items-center gap-2.5 min-w-0">
              {attachedFile.isImage && attachedFile.previewUrl ? (
                <div className={`w-10 h-10 rounded-lg overflow-hidden border shrink-0 shadow-2xs ${
                  isDark ? 'bg-[#0F172A] border-[#334155]' : 'bg-white border-[#D5DAEA]'
                }`}>
                  <img src={attachedFile.previewUrl} alt={attachedFile.name} className="w-full h-full object-cover" />
                </div>
              ) : (
                <div className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${
                  isDark ? 'bg-[#1E1B4B] text-[#A78BFA] border-[#4338CA]/40' : 'bg-[#EEF0FD] text-[#7B61FF] border-[#DDD6FE]'
                }`}>
                  <FileText className="w-5 h-5" />
                </div>
              )}
              <div className="min-w-0">
                <div className={`text-xs font-bold truncate max-w-[200px] sm:max-w-md ${
                  isDark ? 'text-[#F8FAFC]' : 'text-[#17213D]'
                }`}>
                  {attachedFile.name}
                </div>
                <div className={`text-[10px] flex items-center gap-1.5 ${
                  isDark ? 'text-[#94A3B8]' : 'text-[#5E6882]'
                }`}>
                  <span>{attachedFile.sizeFormatted}</span>
                  <span className="text-[#A0A8BF]">•</span>
                  <span className={`font-medium flex items-center gap-0.5 ${
                    isDark ? 'text-[#34D399]' : 'text-[#059669]'
                  }`}>
                    <Check className="w-2.5 h-2.5" /> Attached from desktop
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRemoveAttachment}
              className={`p-1 rounded-full transition-colors ${
                isDark ? 'text-[#8C95AA] hover:text-[#FB7185] hover:bg-[#E11D48]/20' : 'text-[#8C95AA] hover:text-[#E11D48] hover:bg-[#FFE4E6]'
              }`}
              title="Remove attachment"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <textarea
          ref={textareaRef}
          rows={1}
          value={promptQuery}
          onChange={(e) => setPromptQuery(e.target.value)}
          placeholder={
            isWebSearchActive
              ? "🌐 Research external websites & benchmark data for any decision..."
              : isChatting
              ? "Reply to VERA, add constraints, or ask follow-up questions..."
              : "Ask VERA about a decision... (e.g. college, career, laptop, strategy)"
          }
          className={`w-full text-sm focus:outline-none resize-none bg-transparent min-h-[36px] max-h-24 py-1 ${
            isDark ? 'text-[#F8FAFC] placeholder-[#64748B]' : 'text-[#17213D] placeholder-[#8C95AA]'
          }`}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSendMessage();
            }
          }}
        />

        {/* Action Bar inside prompt card */}
        <div className={`flex flex-wrap items-center justify-between gap-2 pt-2 border-t ${
          isDark ? 'border-[#1E293B]' : 'border-[#F0F2FA]'
        }`}>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => {
                setPromptQuery((prev) => (prev ? `${prev} + option: ` : 'Compare option A vs option B'));
                textareaRef.current?.focus();
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                isDark
                  ? 'bg-[#1E293B] hover:bg-[#283548] text-[#94A3B8] hover:text-[#A78BFA] border-[#334155]'
                  : 'bg-[#F4F6FD] hover:bg-[#EEF0FD] text-[#5E6882] hover:text-[#7B61FF] border-[#E2E6F5]'
              }`}
            >
              <Plus className={`w-3.5 h-3.5 ${isDark ? 'text-[#A78BFA]' : 'text-[#7B61FF]'}`} />
              <span>Add options</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-all ${
                attachedFile
                  ? isDark
                    ? 'bg-[#1E1B4B] text-[#A78BFA] border-[#7B61FF]/40 shadow-xs font-bold'
                    : 'bg-[#EEF0FD] text-[#7B61FF] border-[#7B61FF]/40 shadow-xs font-bold'
                  : isDark
                  ? 'bg-[#1E293B] hover:bg-[#283548] text-[#94A3B8] hover:text-[#A78BFA] border-[#334155]'
                  : 'bg-[#F4F6FD] hover:bg-[#EEF0FD] text-[#5E6882] hover:text-[#7B61FF] border-[#E2E6F5]'
              }`}
              title="Select a picture or file from your desktop"
            >
              <Paperclip className={`w-3.5 h-3.5 ${
                attachedFile
                  ? isDark ? 'text-[#A78BFA]' : 'text-[#7B61FF]'
                  : isDark ? 'text-[#94A3B8]' : 'text-[#5E6882]'
              }`} />
              <span>{attachedFile ? 'Attached' : 'Attach'}</span>
              {attachedFile && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#7B61FF] animate-pulse" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                if (promptQuery.trim()) {
                  sendMessage(promptQuery.trim(), null, { searchWeb: true });
                } else {
                  toggleWebSearch();
                  textareaRef.current?.focus();
                }
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                isWebSearchActive
                  ? 'bg-[#7B61FF] text-white shadow-xs border border-[#6D52F7]'
                  : isDark
                  ? 'bg-[#1E293B] hover:bg-[#283548] text-[#94A3B8] hover:text-[#A78BFA] border border-[#334155]'
                  : 'bg-[#F4F6FD] hover:bg-[#EEF0FD] text-[#5E6882] hover:text-[#7B61FF] border border-[#E2E6F5]'
              }`}
              title={isWebSearchActive ? 'Live web research active — click to toggle off' : 'Click to research external websites & benchmarks'}
            >
              <Globe className={`w-3.5 h-3.5 ${isWebSearchActive ? 'text-white' : isDark ? 'text-[#94A3B8]' : 'text-[#5E6882]'}`} />
              <span>{isWebSearchActive ? 'Search web ON' : 'Search web'}</span>
              {isWebSearchActive && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
              )}
            </button>

            {isChatting && (
              <button
                type="button"
                onClick={clearChat}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                  isDark
                    ? 'bg-[#4C0519]/40 hover:bg-[#4C0519]/70 text-[#FDA4AF] border-[#9F1239]/50'
                    : 'bg-[#FFF1F2] hover:bg-[#FFE4E6] text-[#E11D48] border-[#FECDD3]'
                }`}
                title="Start a new decision conversation"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>New Decision</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setPromptQuery('Which option provides the highest return with lowest risk?');
                textareaRef.current?.focus();
              }}
              className={`p-1.5 rounded-full transition-colors ${
                isDark
                  ? 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1E293B]'
                  : 'text-[#7C849A] hover:text-[#17213D] hover:bg-[#F4F6FD]'
              }`}
              title="Quick voice or query suggestion"
            >
              <Mic className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => handleSendMessage()}
              disabled={loading || (!promptQuery.trim() && !attachedFile)}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                (promptQuery.trim() || attachedFile) && !loading
                  ? 'bg-gradient-to-r from-[#7B61FF] to-[#6366F1] hover:from-[#6D52F7] hover:to-[#5558E6] text-white shadow-md shadow-indigo-500/20 hover:scale-105'
                  : isDark
                  ? 'bg-[#1E293B] text-[#64748B] cursor-not-allowed'
                  : 'bg-[#E2E6F5] text-[#8C95AA] cursor-not-allowed'
              }`}
              title="Send decision prompt"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-full w-full max-w-5xl mx-auto flex flex-col overflow-hidden select-none px-4 sm:px-6">
      {/* ============================================================== */}
      {/* STATE 1: INITIAL HERO STATE (NO SCROLLING)                     */}
      {/* ============================================================== */}
      {!isChatting ? (
        <div className="flex-1 flex flex-col justify-between py-4 overflow-hidden">
          <div className="w-full">
            <HeroMotionStage />
          </div>
          <div className="w-full pb-4 shrink-0">
            {renderPromptCard()}
          </div>
        </div>
      ) : (
        /* ============================================================== */
        /* STATE 2: ACTIVE CHAT STATE (ONLY MESSAGES SCROLL, PROMPT DOCKED)*/
        /* ============================================================== */
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden py-3">
          {/* Scrollable Conversation Stream */}
          <div className="flex-1 min-h-0 overflow-y-auto px-1 sm:px-2 py-2 space-y-4">
            <DecisionChatStream
              messages={messages}
              loading={loading}
              isWebSearchActive={isWebSearchActive}
              onSelectSuggestion={(suggestionText) => {
                if (suggestionText.includes('Quantitative Decision Matrix')) {
                  handleConvertToMatrix();
                } else {
                  handleSendMessage(suggestionText);
                }
              }}
              onConvertToMatrix={handleConvertToMatrix}
            />
          </div>

          {/* Permanently Docked Bottom Prompt Card */}
          <div className="shrink-0 w-full pt-2 pb-2">
            {renderPromptCard()}
          </div>
        </div>
      )}
    </div>
  );
}
