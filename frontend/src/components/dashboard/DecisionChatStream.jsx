import React, { useEffect, useRef } from 'react';
import {
  Sparkles,
  User,
  Sliders,
  Layers,
  ArrowRight,
  Globe,
  TrendingUp,
  Lightbulb,
  ExternalLink,
  Trophy,
  CheckCircle2,
  Scale,
  FileText
} from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';

/**
 * Lightweight, cozy renderer for AI Markdown formatting
 */
function MarkdownBlock({ content, isDark = false }) {
  if (!content) return null;

  const lines = content.split('\n');
  const elements = [];
  let currentList = [];

  const flushList = () => {
    if (currentList.length > 0) {
      elements.push(
        <ul key={`list-${elements.length}`} className="my-2 space-y-1 pl-4 list-disc marker:text-[#7B61FF]">
          {currentList.map((item, idx) => (
            <li key={idx} className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-[#CBD5E1]' : 'text-[#384360]'}`}>
              <span dangerouslySetInnerHTML={{ __html: formatInline(item) }} />
            </li>
          ))}
        </ul>
      );
      currentList = [];
    }
  };

  const formatInline = (text) => {
    return text
      .replace(/\*\*(.*?)\*\*/g, `<strong class="font-semibold ${isDark ? 'text-[#F8FAFC]' : 'text-[#17213D]'}">$1</strong>`)
      .replace(/\*(.*?)\*/g, `<em class="italic ${isDark ? 'text-[#94A3B8]' : 'text-[#4A5568]'}">$1</em>`)
      .replace(/`(.*?)`/g, `<code class="px-1.5 py-0.5 rounded font-mono text-xs ${isDark ? 'bg-[#1E1B4B] text-[#A78BFA]' : 'bg-[#EEF0FD] text-[#6366F1]'}">$1</code>`);
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();

    if (!line) {
      flushList();
      return;
    }

    // Callout box for key factors or tips (starts with 💡)
    if (line.startsWith('💡')) {
      flushList();
      elements.push(
        <div key={idx} className={`my-2.5 p-3 rounded-xl border text-xs leading-relaxed flex items-start gap-2.5 font-medium ${
          isDark
            ? 'bg-[#1E1B4B]/60 border-[#4338CA]/40 text-[#C4B5FD]'
            : 'bg-[#F5F3FF] border-[#DDD6FE] text-[#5B21B6]'
        }`}>
          <span className="shrink-0 text-sm">💡</span>
          <div dangerouslySetInnerHTML={{ __html: formatInline(line.replace(/^💡\s*/, '')) }} />
        </div>
      );
      return;
    }

    if (line.startsWith('### ')) {
      flushList();
      elements.push(
        <h3 key={idx} className={`text-xs sm:text-sm font-bold mt-3 mb-1.5 flex items-center gap-2 ${
          isDark ? 'text-[#F8FAFC]' : 'text-[#17213D]'
        }`}>
          <span dangerouslySetInnerHTML={{ __html: formatInline(line.replace('### ', '')) }} />
        </h3>
      );
    } else if (line.startsWith('## ')) {
      flushList();
      elements.push(
        <h2 key={idx} className={`text-sm sm:text-base font-bold mt-3 mb-1.5 ${
          isDark ? 'text-[#F8FAFC]' : 'text-[#17213D]'
        }`}>
          <span dangerouslySetInnerHTML={{ __html: formatInline(line.replace('## ', '')) }} />
        </h2>
      );
    } else if (line.startsWith('---')) {
      flushList();
      elements.push(<hr key={idx} className={`my-3 border ${isDark ? 'border-[#1E293B]' : 'border-[#F0F2FA]'}`} />);
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      currentList.push(line.slice(2));
    } else if (/^\d+\.\s/.test(line)) {
      flushList();
      const numMatch = line.match(/^(\d+)\.\s(.*)/);
      if (numMatch) {
        elements.push(
          <div key={idx} className="flex items-start gap-2 my-1.5">
            <span className={`shrink-0 w-4 h-4 rounded-full font-bold text-[11px] flex items-center justify-center mt-0.5 ${
              isDark ? 'bg-[#1E1B4B] text-[#A78BFA]' : 'bg-[#EEF0FD] text-[#7B61FF]'
            }`}>
              {numMatch[1]}
            </span>
            <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-[#CBD5E1]' : 'text-[#384360]'}`}>
              <span dangerouslySetInnerHTML={{ __html: formatInline(numMatch[2]) }} />
            </p>
          </div>
        );
      }
    } else {
      flushList();
      elements.push(
        <p key={idx} className={`text-xs sm:text-sm leading-relaxed my-1.5 ${isDark ? 'text-[#CBD5E1]' : 'text-[#384360]'}`}>
          <span dangerouslySetInnerHTML={{ __html: formatInline(line) }} />
        </p>
      );
    }
  });

  flushList();

  return <div className="space-y-0.5">{elements}</div>;
}

export default function DecisionChatStream({
  messages,
  loading,
  isWebSearchActive = false,
  onSelectSuggestion,
  onConvertToMatrix,
  onDeepResearch
}) {
  const { isDark } = useSettings();
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  return (
    <div className="space-y-4 pb-2">
      {messages.map((msg, index) => {
        const isUser = msg.role === 'user';

        if (isUser) {
          return (
            <div key={msg.id || index} className="flex justify-end items-start gap-2.5">
              <div className="max-w-xl bg-gradient-to-r from-[#7B61FF] to-[#6366F1] text-white rounded-2xl rounded-tr-none px-4 py-2.5 shadow-sm text-xs sm:text-sm leading-relaxed space-y-2">
                {/* User Attached Desktop File Preview */}
                {msg.attachment && (
                  <div className="p-2 rounded-xl bg-white/15 backdrop-blur-xs border border-white/20 flex items-center gap-2.5">
                    {msg.attachment.isImage && msg.attachment.previewUrl ? (
                      <div className="w-12 h-12 rounded-lg overflow-hidden bg-black/20 shrink-0 border border-white/30 shadow-xs">
                        <img
                          src={msg.attachment.previewUrl}
                          alt={msg.attachment.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4 text-white" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate max-w-[200px] sm:max-w-xs">
                        {msg.attachment.name}
                      </div>
                      <div className="text-[10px] text-white/80">
                        {msg.attachment.size} • Attached Desktop File
                      </div>
                    </div>
                  </div>
                )}
                <div>{msg.content}</div>
              </div>
              <div className="w-7 h-7 rounded-full bg-[#17213D] text-white flex items-center justify-center shrink-0 shadow-xs text-xs font-bold">
                <User className="w-3.5 h-3.5" />
              </div>
            </div>
          );
        }

        const data = msg.decisionData || {};
        const hasAlternatives = Array.isArray(data.alternatives) && data.alternatives.length > 0;
        const hasCriteria = Array.isArray(data.criteria) && data.criteria.length > 0;
        const hasPrompts = Array.isArray(data.followUpPrompts) && data.followUpPrompts.length > 0;

        return (
          <div key={msg.id || index} className="flex items-start gap-3">
            {/* VERA 24K HD Logo Avatar */}
            <div className={`w-8 h-8 rounded-xl border p-0.5 flex items-center justify-center shrink-0 shadow-xs mt-0.5 overflow-hidden ${
              isDark ? 'bg-[#151D30] border-[#334155]' : 'bg-white border-[#E2E6F5]'
            }`}>
              <img src="/vera-logo-icon.png" alt="VERA" className="w-full h-full object-contain rounded-lg" />
            </div>

            <div className="flex-1 max-w-3xl space-y-3">
              {/* Main Response Box */}
              <div className={`rounded-2xl p-4 sm:p-5 shadow-xs border space-y-3.5 ${
                isDark ? 'bg-[#151D30] border-[#1E293B]' : 'bg-white border-[#E2E6F5]'
              }`}>
                {/* Header tag */}
                <div className={`flex items-center justify-between pb-2.5 border-b ${
                  isDark ? 'border-[#1E293B]' : 'border-[#F0F2FA]'
                }`}>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#7B61FF] flex items-center gap-1.5">
                      <Sparkles className="w-3 h-3" />
                      VERA Decision Intelligence
                    </span>
                    {data.title && (
                      <span className={`text-[11px] hidden sm:inline ${isDark ? 'text-[#94A3B8]' : 'text-[#8C95AA]'}`}>• {data.title}</span>
                    )}
                    {data.webSearchUsed && (
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border flex items-center gap-1 ${
                        isDark ? 'text-[#34D399] bg-[#064E3B]/40 border-[#059669]/40' : 'text-[#059669] bg-[#ECFDF5] border-[#A7F3D0]'
                      }`}>
                        <Globe className="w-2.5 h-2.5" />
                        Web Researched
                      </span>
                    )}
                  </div>
                  <span className={`text-[10px] ${isDark ? 'text-[#64748B]' : 'text-[#A0A8BF]'}`}>Evidence-Guided</span>
                </div>

                {/* Short, cozy Markdown text */}
                <MarkdownBlock content={msg.content} isDark={isDark} />

                {/* Clean Candidate Alternatives Cards */}
                {hasAlternatives && (
                  <div className={`pt-2.5 border-t space-y-2 ${isDark ? 'border-[#1E293B]' : 'border-[#F0F2FA]'}`}>
                    <div className={`text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${isDark ? 'text-[#F8FAFC]' : 'text-[#17213D]'}`}>
                      <Layers className="w-3 h-3 text-[#7B61FF]" />
                      Candidate Pathways ({data.alternatives.length})
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {data.alternatives.map((alt, altIdx) => (
                        <div
                          key={altIdx}
                          className={`p-2.5 rounded-xl border transition-colors ${
                            isDark ? 'bg-[#1E293B] border-[#334155] hover:border-[#7B61FF]/40' : 'bg-[#F8F9FE] border-[#E2E6F5] hover:border-[#7B61FF]/40'
                          }`}
                        >
                          <div className={`text-xs font-bold truncate ${isDark ? 'text-[#F8FAFC]' : 'text-[#17213D]'}`}>
                            {alt.name}
                          </div>
                          {alt.description && (
                            <div className={`text-[11px] mt-0.5 line-clamp-2 leading-relaxed ${isDark ? 'text-[#94A3B8]' : 'text-[#5E6882]'}`}>
                              {alt.description}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Verified Web Sources & Benchmark Cards (Clickable Deep Research Links) */}
                {Array.isArray(data.sources) && data.sources.length > 0 && (
                  <div className={`pt-2.5 border-t space-y-2 ${isDark ? 'border-[#1E293B]' : 'border-[#F0F2FA]'}`}>
                    <div className={`text-[11px] font-bold uppercase tracking-wider flex items-center justify-between ${isDark ? 'text-[#F8FAFC]' : 'text-[#17213D]'}`}>
                      <div className="flex items-center gap-1.5">
                        <Globe className="w-3 h-3 text-[#7B61FF]" />
                        <span>Verified Web Sources & Benchmarks ({data.sources.length})</span>
                      </div>
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full flex items-center gap-1 border ${
                        isDark ? 'text-[#34D399] bg-[#064E3B]/40 border-[#059669]/40' : 'text-[#059669] bg-[#ECFDF5] border-[#A7F3D0]'
                      }`}>
                        <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
                        Live Web Grounding
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {data.sources.map((src, srcIdx) => (
                        <a
                          key={srcIdx}
                          href={src.url || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`p-2.5 rounded-xl border transition-all group block text-left shadow-2xs ${
                            isDark
                              ? 'bg-[#1E293B] border-[#334155] hover:border-[#7B61FF] hover:bg-[#1E1B4B]/40'
                              : 'bg-[#F8F9FE] border-[#E2E6F5] hover:border-[#7B61FF] hover:bg-[#EEF0FD]/40'
                          }`}
                          title={`Open ${src.domain || src.title} in new tab`}
                        >
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <span className="text-[10px] font-bold text-[#7B61FF] truncate">
                              {src.domain || 'External Source'}
                            </span>
                            <ExternalLink className="w-3 h-3 text-[#8C95AA] group-hover:text-[#7B61FF] shrink-0 transition-colors" />
                          </div>
                          <div className={`text-xs font-semibold line-clamp-1 transition-colors ${
                            isDark ? 'text-[#F8FAFC] group-hover:text-[#A78BFA]' : 'text-[#17213D] group-hover:text-[#6366F1]'
                          }`}>
                            {src.title}
                          </div>
                          {src.snippet && (
                            <p className={`text-[11px] mt-1 line-clamp-2 leading-relaxed ${isDark ? 'text-[#94A3B8]' : 'text-[#5E6882]'}`}>
                              {src.snippet}
                            </p>
                          )}
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Clean Criteria Chips */}
                {hasCriteria && (
                  <div className={`pt-2.5 border-t space-y-2 ${isDark ? 'border-[#1E293B]' : 'border-[#F0F2FA]'}`}>
                    <div className="flex items-center justify-between">
                      <div className={`text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${isDark ? 'text-[#F8FAFC]' : 'text-[#17213D]'}`}>
                        <Sliders className="w-3 h-3 text-[#7B61FF]" />
                        Key Factors & Weights
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isDark ? 'text-[#A78BFA] bg-[#1E1B4B]' : 'text-[#7B61FF] bg-[#EEF0FD]'}`}>
                        100% Total
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {data.criteria.map((crit, critIdx) => (
                        <div
                          key={critIdx}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs ${
                            isDark ? 'bg-[#1E293B] border-[#334155]' : 'bg-[#F4F6FD] border-[#E2E6F5]'
                          }`}
                        >
                          <span className={`font-semibold ${isDark ? 'text-[#F8FAFC]' : 'text-[#17213D]'}`}>{crit.name}</span>
                          <span className={`px-1 py-0.2 rounded font-bold text-[10px] shadow-2xs ${
                            isDark ? 'bg-[#0F172A] text-[#A78BFA]' : 'bg-white text-[#6366F1]'
                          }`}>
                            {crit.weight}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Final Decision & One Clear Recommended Choice */}
                {data.finalDecision && (
                  <div className={`pt-3 border-t space-y-3 ${isDark ? 'border-[#1E293B]' : 'border-[#F0F2FA]'}`}>
                    {/* Final Decision Verdict Banner */}
                    <div className={`p-3.5 sm:p-4 rounded-2xl border-2 shadow-xs space-y-3 ${
                      isDark
                        ? 'bg-gradient-to-br from-[#1E1B4B]/80 via-[#1B1736]/70 to-[#161B33]/80 border-[#7B61FF]/60'
                        : 'bg-gradient-to-br from-[#FAF5FF] via-[#F5F3FF] to-[#EEF2FF] border-[#7B61FF]/40'
                    }`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#7B61FF] text-white text-[11px] font-bold uppercase tracking-wider shadow-xs">
                          <Trophy className="w-3.5 h-3.5 text-[#FDE047]" />
                          <span>Final Decision • One Recommended Choice</span>
                        </div>
                        {data.finalDecision.confidenceScore && (
                          <div className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[10px] font-bold shadow-2xs ${
                            isDark
                              ? 'bg-[#0F172A] text-[#34D399] border-[#059669]/40'
                              : 'bg-white text-[#059669] border-[#A7F3D0]'
                          }`}>
                            <CheckCircle2 className="w-3 h-3 text-[#10B981]" />
                            <span>{data.finalDecision.confidenceScore}% Confidence</span>
                          </div>
                        )}
                      </div>

                      <div className="space-y-1">
                        <div className={`text-sm sm:text-base font-extrabold flex items-center gap-2 ${isDark ? 'text-[#F8FAFC]' : 'text-[#17213D]'}`}>
                          <span className="text-[#7B61FF] text-base">★</span>
                          <span>{data.finalDecision.recommendedChoice}</span>
                        </div>
                        {data.finalDecision.verdictSummary && (
                          <p className={`text-xs sm:text-[13px] font-medium leading-relaxed ${isDark ? 'text-[#CBD5E1]' : 'text-[#384360]'}`}>
                            {data.finalDecision.verdictSummary}
                          </p>
                        )}
                      </div>

                      {data.finalDecision.explanation && (
                        <div className={`p-3 rounded-xl border text-xs leading-relaxed space-y-1 ${
                          isDark
                            ? 'bg-[#0F172A] border-[#4338CA]/40 text-[#CBD5E1]'
                            : 'bg-white border-[#DDD6FE] text-[#4A5568]'
                        }`}>
                          <div className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${
                            isDark ? 'text-[#A78BFA]' : 'text-[#7B61FF]'
                          }`}>
                            <Lightbulb className="w-3 h-3 text-[#7B61FF]" />
                            <span>Decision Explanation & Rationale</span>
                          </div>
                          <p>{data.finalDecision.explanation}</p>
                        </div>
                      )}
                    </div>

                    {/* Head-to-Head Comparison Matrix ("Compare Both") */}
                    {data.finalDecision.comparison && (
                      <div className={`p-3.5 sm:p-4 rounded-2xl border space-y-3 ${
                        isDark ? 'bg-[#111827] border-[#1F2937]' : 'bg-[#F8F9FE] border-[#E2E6F5]'
                      }`}>
                        <div className="flex items-center justify-between">
                          <div className={`text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                            isDark ? 'text-[#F8FAFC]' : 'text-[#17213D]'
                          }`}>
                            <Scale className="w-3.5 h-3.5 text-[#7B61FF]" />
                            <span>Head-to-Head Comparison: {data.finalDecision.comparison.optionA} vs {data.finalDecision.comparison.optionB}</span>
                          </div>
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                            isDark ? 'text-[#94A3B8] bg-[#1E293B] border-[#334155]' : 'text-[#5E6882] bg-white border-[#E2E6F5]'
                          }`}>
                            Compare Both
                          </span>
                        </div>

                        {Array.isArray(data.finalDecision.comparison.factors) && (
                          <div className="space-y-2">
                            {data.finalDecision.comparison.factors.map((item, fIdx) => (
                              <div
                                key={fIdx}
                                className={`p-2.5 rounded-xl border transition-all text-xs space-y-1.5 ${
                                  isDark ? 'bg-[#1E293B] border-[#334155] hover:border-[#7B61FF]/30' : 'bg-white border-[#E2E6F5] hover:border-[#7B61FF]/30'
                                }`}
                              >
                                <div className="flex items-center justify-between flex-wrap gap-1">
                                  <div className={`font-semibold flex items-center gap-1.5 ${isDark ? 'text-[#F8FAFC]' : 'text-[#17213D]'}`}>
                                    <span>{item.factor}</span>
                                    {item.weight && (
                                      <span className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${
                                        isDark ? 'text-[#A78BFA] bg-[#1E1B4B]' : 'text-[#7B61FF] bg-[#EEF0FD]'
                                      }`}>
                                        {item.weight}
                                      </span>
                                    )}
                                  </div>
                                  {item.winner && (
                                    <div className={`inline-flex items-center gap-1 text-[10px] font-bold border px-2 py-0.5 rounded-full ${
                                      isDark ? 'text-[#34D399] bg-[#064E3B]/40 border-[#059669]/40' : 'text-[#059669] bg-[#ECFDF5] border-[#A7F3D0]'
                                    }`}>
                                      <Trophy className="w-2.5 h-2.5 text-[#10B981]" />
                                      <span>{item.winner} Wins</span>
                                    </div>
                                  )}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                                  <div className={`p-1.5 rounded-lg border flex items-center justify-between ${
                                    item.winner === data.finalDecision.comparison.optionA
                                      ? isDark ? 'bg-[#2E1065]/70 border-[#6D28D9] text-[#DDD6FE] font-medium' : 'bg-[#F5F3FF] border-[#DDD6FE] text-[#5B21B6] font-medium'
                                      : isDark ? 'bg-[#182234] border-[#334155] text-[#94A3B8]' : 'bg-[#F9FAFB] border-[#E5E7EB] text-[#4B5563]'
                                  }`}>
                                    <span className="font-semibold truncate">{data.finalDecision.comparison.optionA}</span>
                                    <span className="font-bold">{item.optionAScore || '—'}</span>
                                  </div>
                                  <div className={`p-1.5 rounded-lg border flex items-center justify-between ${
                                    item.winner === data.finalDecision.comparison.optionB
                                      ? isDark ? 'bg-[#2E1065]/70 border-[#6D28D9] text-[#DDD6FE] font-medium' : 'bg-[#F5F3FF] border-[#DDD6FE] text-[#5B21B6] font-medium'
                                      : isDark ? 'bg-[#182234] border-[#334155] text-[#94A3B8]' : 'bg-[#F9FAFB] border-[#E5E7EB] text-[#4B5563]'
                                  }`}>
                                    <span className="font-semibold truncate">{data.finalDecision.comparison.optionB}</span>
                                    <span className="font-bold">{item.optionBScore || '—'}</span>
                                  </div>
                                </div>

                                {item.analysis && (
                                  <p className={`text-[11px] leading-relaxed pt-0.5 ${isDark ? 'text-[#94A3B8]' : 'text-[#5E6882]'}`}>
                                    {item.analysis}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {data.finalDecision.comparison.secondaryChoiceCondition && (
                          <div className={`p-2.5 rounded-xl border text-xs leading-relaxed flex items-start gap-2 ${
                            isDark
                              ? 'bg-[#172554]/70 border-[#1E40AF] text-[#93C5FD]'
                              : 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1E40AF]'
                          }`}>
                            <span className="shrink-0 text-sm">💡</span>
                            <div>
                              <strong className="font-bold">When to choose {data.finalDecision.comparison.optionB} instead: </strong>
                              <span>{data.finalDecision.comparison.secondaryChoiceCondition}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Direct Action Buttons (only shown when alternatives exist) */}
                {hasAlternatives && (
                  <div className={`pt-2.5 border-t flex flex-wrap items-center justify-between gap-2 ${
                    isDark ? 'border-[#1E293B]' : 'border-[#F0F2FA]'
                  }`}>
                    <div className="flex items-center gap-2">
                      {onConvertToMatrix && (
                        <button
                          type="button"
                          onClick={() => onConvertToMatrix(data)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#7B61FF] hover:bg-[#6D52F7] text-white text-xs font-semibold shadow-2xs transition-all hover:scale-[1.01]"
                        >
                          <Sliders className="w-3 h-3" />
                          <span>Build Matrix</span>
                        </button>
                      )}
                    </div>

                    <span className={`text-[10px] ${isDark ? 'text-[#64748B]' : 'text-[#8C95AA]'}`}>
                      Empirical Analysis Ready
                    </span>
                  </div>
                )}
              </div>

              {/* Quick Suggestion Pills */}
              {hasPrompts && (
                <div className="space-y-1.5 pl-1">
                  <div className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${
                    isDark ? 'text-[#94A3B8]' : 'text-[#7C849A]'
                  }`}>
                    <TrendingUp className="w-3 h-3 text-[#7B61FF]" />
                    Quick Answers
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {data.followUpPrompts.map((promptText, pIdx) => (
                      <button
                        key={pIdx}
                        type="button"
                        onClick={() => onSelectSuggestion && onSelectSuggestion(promptText)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border shadow-2xs transition-all text-left ${
                          isDark
                            ? 'bg-[#151D30] hover:bg-[#1E293B] text-[#CBD5E1] hover:text-[#A78BFA] border-[#334155] hover:border-[#7B61FF]'
                            : 'bg-white hover:bg-[#F4F6FD] text-[#4A5568] hover:text-[#7B61FF] border-[#D5DAEA] hover:border-[#7B61FF]'
                        }`}
                      >
                        <span>{promptText}</span>
                        <ArrowRight className="w-2.5 h-2.5 opacity-60" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}

      {/* Typing / Loading Indicator */}
      {loading && (
        <div className="flex items-start gap-3">
          <div className={`w-8 h-8 rounded-xl border p-0.5 flex items-center justify-center shrink-0 shadow-xs overflow-hidden animate-pulse ${
            isDark ? 'bg-[#1E293B] border-[#334155]' : 'bg-white border-[#E2E6F5]'
          }`}>
            <img src="/vera-logo-icon.png" alt="VERA" className="w-full h-full object-contain rounded-lg" />
          </div>
          <div className={`rounded-2xl px-4 py-3 shadow-xs border flex items-center gap-2.5 ${
            isDark ? 'bg-[#151D30] border-[#1E293B]' : 'bg-white border-[#E2E6F5]'
          }`}>
            <div className="flex space-x-1">
              <div className="w-1.5 h-1.5 rounded-full bg-[#7B61FF] animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-1.5 h-1.5 rounded-full bg-[#7B61FF] animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-1.5 h-1.5 rounded-full bg-[#7B61FF] animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
            <span className={`text-xs font-medium ${isDark ? 'text-[#94A3B8]' : 'text-[#5E6882]'}`}>
              {isWebSearchActive
                ? '🌐 VERA is researching external websites, benchmarks & live evidence...'
                : 'VERA is structuring your decision options & trade-offs...'}
            </span>
          </div>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}
