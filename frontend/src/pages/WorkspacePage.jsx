import React, { useState } from 'react';
import {
  FolderOpen,
  FileText,
  FileUp,
  Bookmark,
  Calendar,
  Plus,
  ArrowRight,
  UploadCloud,
  CheckCircle2,
  Trash2
} from 'lucide-react';

export default function WorkspacePage() {
  const [activeTab, setActiveTab] = useState('Files');
  const [files, setFiles] = useState([]);
  const [notes, setNotes] = useState([]);
  const [newNote, setNewNote] = useState('');
  const [uploading, setUploading] = useState(false);

  const tabs = ['Files', 'Notes', 'Saved Insights', 'Plans'];

  const handleFileUpload = (e) => {
    const uploaded = Array.from(e.target.files || []);
    if (uploaded.length === 0) return;
    setUploading(true);
    setTimeout(() => {
      setFiles((prev) => [
        ...prev,
        ...uploaded.map((f) => ({
          name: f.name,
          size: `${(f.size / 1024).toFixed(1)} KB`,
          date: new Date().toLocaleDateString()
        }))
      ]);
      setUploading(false);
    }, 500);
  };

  const handleAddNote = (e) => {
    e.preventDefault();
    if (!newNote.trim()) return;
    setNotes((prev) => [
      { text: newNote.trim(), date: new Date().toLocaleTimeString() },
      ...prev
    ]);
    setNewNote('');
  };

  return (
    <div className="p-6 sm:p-8 max-w-6xl mx-auto space-y-6 select-none">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold text-vera-primary tracking-tight">
          Workspace
        </h1>
        <p className="text-xs sm:text-sm text-vera-secondary">
          Organize your research, files and ideas.
        </p>
      </div>

      {/* Tabs Row (Files, Notes, Saved Insights, Plans) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {tabs.map((tab) => {
          const active = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`px-5 py-2 rounded-full text-xs font-semibold shrink-0 transition-all cursor-pointer ${
                active
                  ? 'bg-vera-accent-soft text-vera-accent border border-vera-accent/40 font-bold'
                  : 'bg-surface-elevated text-vera-secondary border border-vera-border hover:bg-surface hover:text-vera-primary'
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Files */}
      {activeTab === 'Files' && (
        <>
          {files.length === 0 ? (
            /* Empty State Matching Screen 7 */
            <div className="min-h-[420px] bg-surface-elevated rounded-3xl border border-vera-border flex flex-col items-center justify-center p-8 text-center space-y-4 shadow-vera-sm">
              <div className="w-20 h-20 rounded-2xl bg-vera-accent-soft border border-vera-accent/30 flex items-center justify-center text-vera-accent shadow-sm">
                <FolderOpen className="w-10 h-10" />
              </div>

              <div className="space-y-1.5 max-w-md">
                <h2 className="text-xl font-bold text-vera-primary tracking-tight">
                  Your workspace is empty
                </h2>
                <p className="text-xs text-vera-secondary leading-relaxed">
                  Upload files, save notes and organize your research for better decisions.
                </p>
              </div>

              <label className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-vera-accent to-vera-accent-hover hover:opacity-95 text-white text-xs font-semibold shadow-md shadow-indigo-500/20 cursor-pointer transition-all">
                <UploadCloud className="w-3.5 h-3.5" />
                <span>+ Upload a file</span>
                <input type="file" multiple className="hidden" onChange={handleFileUpload} />
              </label>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-vera-secondary">
                  {files.length} uploaded files in workspace
                </span>
                <label className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-vera-accent-soft text-vera-accent text-xs font-semibold cursor-pointer hover:bg-vera-accent/20 transition-colors">
                  <Plus className="w-3.5 h-3.5" /> Upload more
                  <input type="file" multiple className="hidden" onChange={handleFileUpload} />
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {files.map((f, i) => (
                  <div key={i} className="bg-surface-elevated rounded-2xl p-4 border border-vera-border flex items-center justify-between shadow-xs">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-vera-accent-soft text-vera-accent flex items-center justify-center">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-vera-primary truncate max-w-[150px]">{f.name}</p>
                        <p className="text-[10px] text-vera-muted">{f.size} • {f.date}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setFiles(files.filter((_, idx) => idx !== i))}
                      className="p-1.5 text-vera-muted hover:text-red-500 rounded-lg cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Tab 2: Notes */}
      {activeTab === 'Notes' && (
        <div className="bg-surface-elevated rounded-3xl p-6 border border-vera-border space-y-4 shadow-vera-sm">
          <form onSubmit={handleAddNote} className="space-y-3">
            <textarea
              rows={3}
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Jot down a quick note, constraint, or hypothesis..."
              className="w-full p-4 rounded-2xl bg-surface border border-vera-border focus:border-vera-accent text-xs text-vera-primary focus:outline-none transition-all"
            />
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-vera-accent hover:bg-vera-accent-hover text-white text-xs font-semibold shadow-xs cursor-pointer"
            >
              Add Note
            </button>
          </form>

          {notes.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-vera-border">
              {notes.map((n, i) => (
                <div key={i} className="p-3 rounded-xl bg-surface border border-vera-border flex items-center justify-between text-xs">
                  <span className="text-vera-primary">{n.text}</span>
                  <span className="text-[10px] text-vera-muted">{n.date}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Saved Insights */}
      {activeTab === 'Saved Insights' && (
        <div className="bg-surface-elevated rounded-3xl p-8 border border-vera-border text-center space-y-3 shadow-vera-sm">
          <Bookmark className="w-8 h-8 text-vera-accent mx-auto" />
          <h3 className="text-sm font-bold text-vera-primary">No saved insights yet</h3>
          <p className="text-xs text-vera-secondary max-w-sm mx-auto">
            Pin trade-off summaries and risk assessments from decision results to view them here anytime.
          </p>
        </div>
      )}

      {/* Tab 4: Plans */}
      {activeTab === 'Plans' && (
        <div className="bg-surface-elevated rounded-3xl p-8 border border-vera-border text-center space-y-3 shadow-vera-sm">
          <Calendar className="w-8 h-8 text-vera-accent mx-auto" />
          <h3 className="text-sm font-bold text-vera-primary">No implementation plans</h3>
          <p className="text-xs text-vera-secondary max-w-sm mx-auto">
            Once a decision alternative is selected, generate an actionable rollout roadmap and track milestones here.
          </p>
        </div>
      )}
    </div>
  );
}
