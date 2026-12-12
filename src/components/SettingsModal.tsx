import React from 'react';
import { LogOut, Moon, Sun, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { EditorThemeId } from '../types/ide';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export function SettingsModal({ open, onClose }: SettingsModalProps) {
  const { profile, preferences, isGuest, signInWithGoogle, signOut, updatePreferences } = useAuth();

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className="max-w-lg w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Workspace Settings &amp; Profile
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            aria-label="Close settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Account Section */}
          <div className="flex items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-3 min-w-0">
              {profile?.photoURL ? (
                <img
                  src={profile.photoURL}
                  alt={profile.displayName}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                  <User className="w-5 h-5 text-slate-500" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {profile ? profile.displayName : 'Guest Developer'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {profile
                    ? `${profile.email} · ${profile.role === 'admin' ? 'Administrator' : 'Member'}`
                    : 'Local browser storage only'}
                </p>
              </div>
            </div>

            {isGuest ? (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  void signOut();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-rose-500 whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            )}
          </div>

          {/* Appearance */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  Interface Theme
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Switch between dark workspace and crisp light mode
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() =>
                    void updatePreferences({ theme: 'dark', editorTheme: 'codenova-dark' })
                  }
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium ${
                    preferences.theme === 'dark'
                      ? 'bg-slate-800 text-white shadow-sm'
                      : 'text-slate-500'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  Dark
                </button>
                <button
                  type="button"
                  onClick={() => void updatePreferences({ theme: 'light', editorTheme: 'light' })}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium ${
                    preferences.theme === 'light'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-400'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  Light
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  Editor Theme
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Monaco syntax highlighting color scheme
                </p>
              </div>
              <select
                value={preferences.editorTheme}
                onChange={(e) =>
                  void updatePreferences({ editorTheme: e.target.value as EditorThemeId })
                }
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100"
              >
                <option value="codenova-dark">CodeNova Midnight</option>
                <option value="vs-dark">VS Code Dark+</option>
                <option value="light">Clean Light</option>
                <option value="hc-black">High Contrast</option>
              </select>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  Font Size
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  JetBrains Mono editor font size ({preferences.fontSize}px)
                </p>
              </div>
              <input
                type="range"
                min={11}
                max={24}
                value={preferences.fontSize}
                onChange={(e) => void updatePreferences({ fontSize: Number(e.target.value) })}
                className="w-32 accent-blue-600"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  Tab Indentation
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Spaces per indent level
                </p>
              </div>
              <select
                value={preferences.tabSize}
                onChange={(e) => void updatePreferences({ tabSize: Number(e.target.value) })}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100"
              >
                <option value={2}>2 spaces</option>
                <option value={4}>4 spaces</option>
              </select>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Word Wrap</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Wrap long code lines to fit editor viewport
                </p>
              </div>
              <button
                type="button"
                onClick={() => void updatePreferences({ wordWrap: !preferences.wordWrap })}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                  preferences.wordWrap
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                {preferences.wordWrap ? 'Enabled' : 'Disabled'}
              </button>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  Code Minimap
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Show overview scrollbar minimap in Monaco
                </p>
              </div>
              <button
                type="button"
                onClick={() => void updatePreferences({ minimap: !preferences.minimap })}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                  preferences.minimap
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                {preferences.minimap ? 'Visible' : 'Hidden'}
              </button>
            </div>
          </div>

          {/* Keyboard Shortcuts Reference */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Keyboard Shortcuts
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-400">
              <div className="flex justify-between">
                <span>Run Code</span>
                <kbd className="font-mono-code text-slate-800 dark:text-slate-200">Ctrl + Enter</kbd>
              </div>
              <div className="flex justify-between">
                <span>Save Project</span>
                <kbd className="font-mono-code text-slate-800 dark:text-slate-200">Ctrl + S</kbd>
              </div>
              <div className="flex justify-between">
                <span>Command Palette</span>
                <kbd className="font-mono-code text-slate-800 dark:text-slate-200">Ctrl + Shift + P</kbd>
              </div>
              <div className="flex justify-between">
                <span>Find in File</span>
                <kbd className="font-mono-code text-slate-800 dark:text-slate-200">Ctrl + F</kbd>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
