import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FolderOpen,
  Plus,
  HelpCircle,
  Clock,
  ChevronRight,
  Pencil,
  Trash2,
  X,
  Check,
  AlertTriangle,
  Loader2,
  SlidersHorizontal
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { decisionService } from '../services/decisionService';

export default function DecisionsPage() {
  const navigate = useNavigate();
  const { token } = useAuth();
  const { confirmBeforeDeleting } = useSettings();
  const [decisions, setDecisions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [demoLoading, setDemoLoading] = useState(false);

  // Edit Modal State
  const [editingDecision, setEditingDecision] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete Modal State
  const [deletingDecision, setDeletingDecision] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Toast / Feedback message
  const [feedbackMsg, setFeedbackMsg] = useState(null);

  useEffect(() => {
    let isMounted = true;
    if (token) {
      decisionService.getDecisions(token)
        .then((data) => {
          if (isMounted) setDecisions(data || []);
        })
        .catch(() => {})
        .finally(() => {
          if (isMounted) setLoading(false);
        });
    } else {
      setLoading(false);
    }
    return () => { isMounted = false; };
  }, [token]);

  const handleStartExample = async () => {
    try {
      setDemoLoading(true);
      const demoDec = await decisionService.getOrCreateDemoDecision(token);
      if (demoDec && demoDec.id) {
        navigate(`/decision/${demoDec.id}`);
      }
    } catch (err) {
      navigate('/create-decision');
    } finally {
      setDemoLoading(false);
    }
  };

  const openEditModal = (dec) => {
    setEditingDecision(dec);
    setEditTitle(dec.title || '');
    setEditDescription(dec.description || '');
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingDecision || !editTitle.trim() || savingEdit) return;

    try {
      setSavingEdit(true);
      await decisionService.updateDecision(
        editingDecision.id,
        {
          title: editTitle.trim(),
          description: editDescription.trim()
        },
        token
      );

      setDecisions((prev) =>
        prev.map((d) =>
          d.id === editingDecision.id
            ? { ...d, title: editTitle.trim(), description: editDescription.trim() }
            : d
        )
      );

      setEditingDecision(null);
      setFeedbackMsg({ type: 'success', text: 'Decision updated successfully.' });
      setTimeout(() => setFeedbackMsg(null), 3000);
    } catch (err) {
      console.error('[DecisionsPage] Failed to update decision:', err);
      setFeedbackMsg({ type: 'error', text: err.message || 'Failed to update decision.' });
      setTimeout(() => setFeedbackMsg(null), 4000);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingDecision || deleting) return;

    try {
      setDeleting(true);
      await decisionService.deleteDecision(deletingDecision.id, token);

      setDecisions((prev) => prev.filter((d) => d.id !== deletingDecision.id));
      setDeletingDecision(null);
      setFeedbackMsg({ type: 'success', text: 'Decision deleted successfully.' });
      setTimeout(() => setFeedbackMsg(null), 3000);
    } catch (err) {
      console.error('[DecisionsPage] Failed to delete decision:', err);
      setFeedbackMsg({ type: 'error', text: err.message || 'Failed to delete decision.' });
      setTimeout(() => setFeedbackMsg(null), 4000);
    } finally {
      setDeleting(false);
    }
  };

  const handleEditMatrix = (dec) => {
    navigate('/create-decision', {
      state: {
        id: dec.id,
        title: dec.title,
        question: dec.question || dec.description,
        criteria: dec.criteria || [],
        alternatives: dec.alternatives || []
      }
    });
  };

  return (
    <div className="p-6 sm:p-8 max-w-6xl mx-auto space-y-6 select-none relative">
      {/* Feedback Banner */}
      {feedbackMsg && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-2.5 rounded-xl text-xs font-semibold shadow-lg flex items-center gap-2 border transition-all animate-in fade-in slide-in-from-top-2 ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
              : 'bg-red-500/15 text-red-400 border-red-500/30'
          }`}
        >
          {feedbackMsg.type === 'success' ? (
            <Check className="w-4 h-4 text-emerald-400" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-red-400" />
          )}
          <span>{feedbackMsg.text}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl sm:text-3xl font-bold text-vera-primary tracking-tight">
          Decisions
        </h1>
        {decisions.length > 0 && (
          <button
            type="button"
            onClick={() => navigate('/create-decision')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-vera-accent hover:bg-vera-accent-hover text-white text-xs font-semibold shadow-vera-sm hover:scale-105 transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Decision</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="min-h-[280px] flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-vera-accent" />
        </div>
      ) : decisions.length === 0 ? (
        /* Empty State */
        <div className="space-y-6">
          <div className="min-h-[380px] bg-surface-elevated rounded-3xl border border-vera-border flex flex-col items-center justify-center p-8 text-center space-y-4 shadow-vera-sm">
            <div className="w-20 h-20 rounded-2xl bg-vera-accent-soft border border-vera-accent/30 flex items-center justify-center text-vera-accent shadow-sm">
              <FolderOpen className="w-10 h-10" />
            </div>

            <div className="space-y-1.5 max-w-md">
              <h2 className="text-xl font-bold text-vera-primary tracking-tight">
                No decisions yet
              </h2>
              <p className="text-xs text-vera-secondary leading-relaxed">
                Start your first decision and let VERA help you compare options, analyze risks and find the best path.
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate('/create-decision')}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-vera-accent hover:bg-vera-accent-hover text-white text-xs font-semibold shadow-md shadow-indigo-500/20 transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Start a new decision</span>
            </button>
          </div>

          <div
            onClick={handleStartExample}
            className="bg-surface-elevated rounded-2xl p-4 border border-vera-border hover:border-vera-accent shadow-xs cursor-pointer transition-all flex items-center justify-between group"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-vera-accent-soft flex items-center justify-center text-vera-accent">
                <HelpCircle className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-vera-primary group-hover:text-vera-accent transition-colors">
                  Not sure where to start?
                </h4>
                <p className="text-[11px] text-vera-muted">
                  {demoLoading ? 'Loading demo framework...' : 'Try an example to see how VERA works.'}
                </p>
              </div>
            </div>

            <ChevronRight className="w-4 h-4 text-vera-muted group-hover:text-vera-accent group-hover:translate-x-0.5 transition-all" />
          </div>
        </div>
      ) : (
        /* Decisions Grid with Edit and Delete */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {decisions.map((dec) => {
            const topRec = dec.decision_results?.[0];
            const score = topRec?.overall_score ? Math.round(topRec.overall_score * 100) / 100 : null;

            return (
              <div
                key={dec.id}
                onClick={() => navigate(`/decision/${dec.id}`)}
                className="bg-surface-elevated rounded-2xl p-5 border border-vera-border hover:border-vera-accent shadow-xs hover:shadow-vera-md cursor-pointer transition-all space-y-3 group relative"
              >
                {/* Header row: Title + Actions */}
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-vera-primary group-hover:text-vera-accent transition-colors line-clamp-1 flex-1 pr-1">
                    {dec.title}
                  </h3>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {score !== null && (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-bold">
                        {score}
                      </span>
                    )}

                    {/* Edit Option Button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditModal(dec);
                      }}
                      className="p-1 rounded-lg text-vera-muted hover:text-vera-accent hover:bg-vera-accent-soft transition-colors cursor-pointer"
                      title="Edit Decision"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>

                    {/* Delete Option Button */}
                    <button
                      type="button"
                      onClick={async (e) => {
                        e.stopPropagation();
                        if (confirmBeforeDeleting) {
                          setDeletingDecision(dec);
                        } else {
                          try {
                            setDeleting(true);
                            await decisionService.deleteDecision(dec.id, token);
                            setDecisions((prev) => prev.filter((d) => d.id !== dec.id));
                            setFeedbackMsg({ type: 'success', text: 'Decision deleted successfully.' });
                            setTimeout(() => setFeedbackMsg(null), 3000);
                          } catch (err) {
                            setFeedbackMsg({ type: 'error', text: err.message || 'Failed to delete decision.' });
                            setTimeout(() => setFeedbackMsg(null), 4000);
                          } finally {
                            setDeleting(false);
                          }
                        }
                      }}
                      className="p-1 rounded-lg text-vera-muted hover:text-red-500 hover:bg-red-500/15 transition-colors cursor-pointer"
                      title="Delete Decision"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-vera-secondary line-clamp-2 leading-relaxed">
                  {dec.description || 'Structured multi-criteria evaluation with verified evidence.'}
                </p>

                <div className="flex items-center justify-between text-xs text-vera-muted pt-2 border-t border-vera-border-subtle">
                  <div className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{new Date(dec.created_at).toLocaleDateString()}</span>
                  </div>
                  <span className="font-semibold text-vera-accent group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                    View Analysis <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ============================================================== */}
      {/* EDIT DECISION MODAL                                            */}
      {/* ============================================================== */}
      {editingDecision && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className="bg-surface-elevated rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-vera-border space-y-5 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-vera-border-subtle">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-vera-accent-soft text-vera-accent flex items-center justify-center">
                  <Pencil className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-vera-primary">
                    Edit Decision
                  </h3>
                  <p className="text-xs text-vera-muted">
                    Update your decision details or adjust options & criteria.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingDecision(null)}
                className="p-1.5 rounded-lg text-vera-muted hover:text-vera-primary hover:bg-surface transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-vera-primary">
                  Decision Title
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="e.g. Which college or laptop should I choose?"
                  required
                  className="w-full px-3.5 py-2.5 bg-surface border border-vera-border focus:border-vera-accent rounded-xl text-sm text-vera-primary placeholder-vera-muted focus:outline-none transition-all shadow-2xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-vera-primary">
                  Description & Context
                </label>
                <textarea
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  placeholder="Add background notes or specifics..."
                  className="w-full px-3.5 py-2.5 bg-surface border border-vera-border focus:border-vera-accent rounded-xl text-xs sm:text-sm text-vera-primary placeholder-vera-muted focus:outline-none resize-none transition-all shadow-2xs"
                />
              </div>

              {/* Edit Full Options & Matrix Link */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const target = editingDecision;
                    setEditingDecision(null);
                    handleEditMatrix(target);
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-surface hover:bg-vera-accent-soft border border-vera-border text-vera-accent text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Edit Options & Criteria in Matrix Builder →</span>
                </button>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-vera-border-subtle">
                <button
                  type="button"
                  onClick={() => setEditingDecision(null)}
                  disabled={savingEdit}
                  className="px-4 py-2 rounded-xl border border-vera-border text-xs font-semibold text-vera-secondary hover:bg-surface transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit || !editTitle.trim()}
                  className="px-5 py-2 rounded-xl bg-vera-accent hover:bg-vera-accent-hover text-white text-xs font-semibold shadow-xs flex items-center gap-1.5 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {savingEdit ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save Changes</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* DELETE DECISION CONFIRMATION MODAL                            */}
      {/* ============================================================== */}
      {deletingDecision && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className="bg-surface-elevated rounded-3xl max-w-md w-full p-6 shadow-2xl border border-vera-border space-y-4 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-2xl bg-red-500/15 border border-red-500/30 text-red-500 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1.5">
              <h3 className="text-base font-bold text-vera-primary">
                Delete Decision?
              </h3>
              <p className="text-xs text-vera-secondary leading-relaxed">
                Are you sure you want to delete <span className="font-semibold text-vera-primary">"{deletingDecision.title}"</span>? This will permanently remove this decision, its options, and analysis.
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingDecision(null)}
                disabled={deleting}
                className="px-4 py-2 rounded-xl border border-vera-border text-xs font-semibold text-vera-secondary hover:bg-surface transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="px-5 py-2 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-semibold shadow-xs flex items-center gap-1.5 transition-all disabled:opacity-50 cursor-pointer"
              >
                {deleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <span>Delete</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
