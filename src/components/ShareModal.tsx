import React, { useState } from 'react';
import { Check, Copy, Globe, Link2, Lock, X } from 'lucide-react';
import { ProjectRecord, ProjectVisibility } from '../types/ide';

interface ShareModalProps {
  project: ProjectRecord | null;
  isGuest: boolean;
  onClose: () => void;
  onSaveSharing: (
    project: ProjectRecord,
    visibility: ProjectVisibility,
    allowFork: boolean
  ) => Promise<void>;
  onSignIn: () => void;
}

export function ShareModal({
  project,
  isGuest,
  onClose,
  onSaveSharing,
  onSignIn,
}: ShareModalProps) {
  const [visibility, setVisibility] = useState<ProjectVisibility>(
    project?.visibility || 'private'
  );
  const [allowFork, setAllowFork] = useState<boolean>(project?.allowFork ?? true);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!project) return null;

  const shareUrl = `${window.location.origin}${window.location.pathname}?project=${encodeURIComponent(
    project.id
  )}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback unavailable
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveSharing(project, visibility, allowFork);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className="max-w-md w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Share Project
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-xs">
              {project.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {isGuest || project.isLocalGuest ? (
            <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
              <p>
                This project is currently stored locally in Guest Mode. Sign in with Google and save
                it to the cloud to generate a protected share link.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSignIn();
                }}
                className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
              >
                Sign In with Google to Share
              </button>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Access Control
                </label>
                <div className="space-y-2">
                  {[
                    {
                      id: 'private' as ProjectVisibility,
                      icon: Lock,
                      title: 'Private',
                      desc: 'Only your account can read or edit this project.',
                    },
                    {
                      id: 'unlisted' as ProjectVisibility,
                      icon: Link2,
                      title: 'Unlisted Link',
                      desc: 'Read-only access for anyone with this unique link.',
                    },
                    {
                      id: 'public' as ProjectVisibility,
                      icon: Globe,
                      title: 'Public',
                      desc: 'Discoverable read-only project that others can view and duplicate.',
                    },
                  ].map((opt) => {
                    const Icon = opt.icon;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setVisibility(opt.id)}
                        className={`w-full flex items-start gap-3 p-3 rounded-lg border text-left transition-colors ${
                          visibility === opt.id
                            ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/30'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <Icon className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                        <div>
                          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {opt.title}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {opt.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
                    Allow Project Duplication (Fork)
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Let viewers import a copy into their own workspace
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAllowFork((v) => !v)}
                  className={`px-3 py-1 rounded text-xs font-semibold ${
                    allowFork
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  {allowFork ? 'Allowed' : 'Disabled'}
                </button>
              </div>

              {visibility !== 'private' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Shareable URL
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={shareUrl}
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs font-mono-code text-slate-700 dark:text-slate-300"
                    />
                    <button
                      type="button"
                      onClick={() => void handleCopy()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleSave()}
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
                >
                  {saving ? 'Updating...' : 'Save Access Settings'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
