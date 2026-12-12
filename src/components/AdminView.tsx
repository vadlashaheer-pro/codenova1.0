import React, { useEffect, useState, useCallback } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Save,
  Shield,
  Users,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LANGUAGE_REGISTRY } from '../data/languages';
import {
  listAllUsersForAdmin,
  savePlatformSettings,
} from '../lib/projectService';
import { PlatformSettings, SystemStatus, UserProfile } from '../types/ide';

interface AdminViewProps {
  platformSettings: PlatformSettings | null;
  onPlatformSettingsChange: (settings: PlatformSettings) => void;
}

export function AdminView({
  platformSettings,
  onPlatformSettingsChange,
}: AdminViewProps) {
  const { isAdmin, firebaseUser } = useAuth();
  const { notify } = useToast();

  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [disabledLanguages, setDisabledLanguages] = useState<string[]>(
    platformSettings?.disabledLanguages || []
  );
  const [maxRate, setMaxRate] = useState<number>(
    platformSettings?.maxExecutionsPerMinute || 30
  );
  const [maintenanceMessage, setMaintenanceMessage] = useState<string>(
    platformSettings?.maintenanceMessage || ''
  );

  useEffect(() => {
    if (platformSettings) {
      setDisabledLanguages(platformSettings.disabledLanguages);
      setMaxRate(platformSettings.maxExecutionsPerMinute);
      setMaintenanceMessage(platformSettings.maintenanceMessage);
    }
  }, [platformSettings]);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [statusRes, userList] = await Promise.all([
        fetch('/api/system/status').then((r) => r.json()),
        isAdmin ? listAllUsersForAdmin().catch(() => []) : Promise.resolve([]),
      ]);
      setStatus(statusRes);
      setUsers(userList);
    } catch {
      notify('Unable to refresh platform status.', 'error');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, notify]);

  useEffect(() => {
    if (isAdmin) {
      void loadAdminData();
    }
  }, [isAdmin, loadAdminData]);

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-6 py-20 text-center space-y-3">
        <Shield className="w-10 h-10 text-rose-500 mx-auto" />
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
          Administrator Access Required
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Platform management controls are restricted to verified administrator accounts.
        </p>
      </div>
    );
  }

  const toggleLanguageDisabled = (langId: string) => {
    setDisabledLanguages((prev) =>
      prev.includes(langId) ? prev.filter((id) => id !== langId) : [...prev, langId]
    );
  };

  const handleSaveSettings = async () => {
    if (!firebaseUser) return;
    setSaving(true);
    try {
      const saved = await savePlatformSettings(firebaseUser.uid, {
        disabledLanguages,
        maxExecutionsPerMinute: maxRate,
        maintenanceMessage,
      });
      onPlatformSettingsChange(saved);
      notify('Platform settings saved to Firestore.', 'success');
    } catch (err: any) {
      notify(err?.message || 'Failed to save platform settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800/90">
        <div className="space-y-1">
          <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
            Role-Gated Administration
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Platform &amp; Execution Console
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Monitor sandbox execution health, API configuration, quotas, registered users, and language availability.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadAdminData()}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-slate-300 transition-colors whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Health
        </button>
      </div>

      {/* Live Infrastructure Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] p-4 space-y-1.5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Execution Engine</p>
          <div className="flex items-center gap-2">
            {status?.executionEngine.online ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
            )}
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {status?.executionEngine.online ? 'Judge0 Connected' : 'Engine Offline'}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-code tabular-nums truncate">
            {status ? `${status.executionEngine.latencyMs} ms · ${status.executionEngine.liveLanguageCount} runtimes` : 'Checking...'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] p-4 space-y-1.5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Nova AI API</p>
          <div className="flex items-center gap-2">
            {status?.aiEngine.configured ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
            )}
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {status?.aiEngine.configured ? 'Configured (Server)' : 'API Key Missing'}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {status?.aiEngine.provider || 'Gemini 4 Hydrogen'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] p-4 space-y-1.5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Session Executions</p>
          <p className="text-2xl font-bold font-mono-code tabular-nums text-slate-900 dark:text-slate-50">
            {status?.metrics.totalExecutions ?? 0}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {status?.metrics.failedExecutions ?? 0} errors · {status?.metrics.rateLimitHits ?? 0} throttled
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] p-4 space-y-1.5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Registered Users</p>
          <p className="text-2xl font-bold font-mono-code tabular-nums text-slate-900 dark:text-slate-50">
            {users.length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Uptime: {status ? `${Math.floor(status.uptimeSeconds / 60)}m` : '—'}
          </p>
        </div>
      </section>

      {/* Quota & Language Registry Management */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Quotas &amp; Platform Notice
            </h2>
            <Activity className="w-4 h-4 text-blue-500" />
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                Execution Quota (requests / min / IP)
              </label>
              <input
                type="number"
                min={1}
                max={600}
                value={maxRate}
                onChange={(e) => setMaxRate(Number(e.target.value) || 30)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-mono-code"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                Global Maintenance / Announcement Banner (optional)
              </label>
              <input
                type="text"
                maxLength={300}
                value={maintenanceMessage}
                onChange={(e) => setMaintenanceMessage(e.target.value)}
                placeholder="Leave blank when operating normally"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="pt-2 space-y-1 text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-slate-800">
              <p>Endpoint: {status?.executionEngine.endpoint || 'https://ce.judge0.com'}</p>
              <p>CPU Limit: {status?.quotas.defaultCpuLimitSeconds ?? 5}s · Memory Limit: {status?.quotas.defaultMemoryLimitMb ?? 128} MB</p>
              <p>Request Payload Cap: {status?.quotas.maxPayloadKb ?? 512} KB</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleSaveSettings()}
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save Platform Settings'}
          </button>
        </div>

        {/* Language Registry Overrides */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Language Registry Controls
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Disable or re-enable live execution for specific languages across CodeNova.
              </p>
            </div>
            <span className="text-xs font-mono-code tabular-nums text-slate-500">
              {disabledLanguages.length} disabled
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-72 overflow-y-auto pr-1">
            {LANGUAGE_REGISTRY.filter(
              (l) => l.executionMode === 'judge0' || l.executionMode === 'web-preview'
            ).map((lang) => {
              const disabled = disabledLanguages.includes(lang.id);
              return (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => toggleLanguageDisabled(lang.id)}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg border text-xs transition-colors ${
                    disabled
                      ? 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <span className="truncate font-medium">{lang.name}</span>
                  <span className="text-[11px] shrink-0 ml-2">
                    {disabled ? 'Off' : 'On'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Users Table & Error Monitoring */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-500" />
              User Directory
            </h2>
            <span className="text-xs font-mono-code tabular-nums text-slate-500">
              {users.length} accounts
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-4">User</th>
                  <th className="py-2.5 px-4">Email</th>
                  <th className="py-2.5 px-4">Role</th>
                  <th className="py-2.5 px-4 text-right">Theme</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 px-4 text-center text-slate-500">
                      No user profiles found yet.
                    </td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr key={u.uid}>
                      <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-slate-100">
                        {u.displayName}
                      </td>
                      <td className="py-2.5 px-4 text-slate-500 dark:text-slate-400 font-mono-code">
                        {u.email}
                      </td>
                      <td className="py-2.5 px-4 capitalize font-medium text-slate-700 dark:text-slate-300">
                        {u.role}
                      </td>
                      <td className="py-2.5 px-4 text-right capitalize text-slate-500">
                        {u.theme}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Recent Server Error Log
            </h2>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800/80 max-h-64 overflow-y-auto">
            {!status || status.metrics.recentErrors.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                No backend errors logged during this session.
              </div>
            ) : (
              status.metrics.recentErrors.map((err, idx) => (
                <div key={idx} className="px-4 py-3 space-y-1 text-xs">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="font-mono-code text-rose-500">{err.endpoint}</span>
                    <span className="tabular-nums">{new Date(err.timestamp).toLocaleTimeString()}</span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 break-words">{err.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
