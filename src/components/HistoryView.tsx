import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Play,
  Search,
  Trash2,
  XCircle,
  X,
  Clock,
} from 'lucide-react';
import { ExecutionHistoryRecord } from '../types/ide';

interface HistoryViewProps {
  history: ExecutionHistoryRecord[];
  onReopenExecution: (record: ExecutionHistoryRecord) => void;
  onDeleteExecution: (recordId: string) => void;
}

export function HistoryView({
  history,
  onReopenExecution,
  onDeleteExecution,
}: HistoryViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'success' | 'failed'>('all');
  const [inspectRecord, setInspectRecord] = useState<ExecutionHistoryRecord | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return history.filter((item) => {
      if (statusFilter === 'success' && !item.success) return false;
      if (statusFilter === 'failed' && item.success) return false;
      if (!q) return true;
      return (
        item.projectName.toLowerCase().includes(q) ||
        item.languageName.toLowerCase().includes(q) ||
        item.status.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q)
      );
    });
  }, [history, search, statusFilter]);

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800/90">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Execution History
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Review past compilation runs, inspect stdout/stderr snapshots, and reopen previous code in the workspace.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0F1524] border border-slate-200 dark:border-slate-800">
            {[
              { id: 'all', label: 'All' },
              { id: 'success', label: 'Passed' },
              { id: 'failed', label: 'Errors' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id as any)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === tab.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-56">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search runs..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
            />
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-800 bg-white dark:bg-[#0F1524] p-12 text-center space-y-2">
          <Clock className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            No execution records found
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Every program run through the sandboxed compiler is logged here for quick inspection and rerun.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Project</th>
                <th className="py-3 px-4">Language</th>
                <th className="py-3 px-4">Summary</th>
                <th className="py-3 px-4 text-right">Duration</th>
                <th className="py-3 px-4 text-right">Memory</th>
                <th className="py-3 px-4 text-right">Timestamp</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80 text-xs">
              {filtered.map((record) => (
                <tr
                  key={record.id}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 font-medium ${
                        record.success
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {record.success ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5" />
                      )}
                      {record.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {record.projectName}
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                    {record.languageName}
                  </td>
                  <td className="py-3 px-4 text-slate-500 dark:text-slate-400 max-w-xs truncate font-mono-code">
                    {record.summary || '—'}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-code tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    {record.timeMs} ms
                  </td>
                  <td className="py-3 px-4 text-right font-mono-code tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {record.memoryKb > 0 ? `${(record.memoryKb / 1024).toFixed(1)} MB` : '—'}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {new Date(record.createdAt).toLocaleString()}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setInspectRecord(record)}
                        title="Inspect Snapshot"
                        className="p-1.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onReopenExecution(record)}
                        title="Reopen in Compiler"
                        className="p-1.5 rounded text-blue-600 dark:text-blue-400 hover:bg-blue-500/10"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteExecution(record.id)}
                        title="Delete Record"
                        className="p-1.5 rounded text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Snapshot Modal */}
      {inspectRecord && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setInspectRecord(null)}
        >
          <div
            className="max-w-3xl w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {inspectRecord.projectName} · {inspectRecord.languageName}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  {inspectRecord.status} · {inspectRecord.timeMs} ms ·{' '}
                  {new Date(inspectRecord.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectRecord(null)}
                className="p-1.5 rounded text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                  Source Snapshot
                </p>
                <pre className="p-3.5 rounded-lg bg-slate-950 text-slate-100 text-xs font-mono-code overflow-x-auto max-h-56">
                  {inspectRecord.codeSnapshot || '(Empty)'}
                </pre>
              </div>
              {inspectRecord.stdout && (
                <div>
                  <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 mb-1.5">
                    Standard Output
                  </p>
                  <pre className="p-3.5 rounded-lg bg-slate-950 text-emerald-200 text-xs font-mono-code overflow-x-auto max-h-40">
                    {inspectRecord.stdout}
                  </pre>
                </div>
              )}
              {inspectRecord.stderr && (
                <div>
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400 mb-1.5">
                    Standard Error / Compiler Output
                  </p>
                  <pre className="p-3.5 rounded-lg bg-slate-950 text-rose-200 text-xs font-mono-code overflow-x-auto max-h-40">
                    {inspectRecord.stderr}
                  </pre>
                </div>
              )}
            </div>
            <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B101D]">
              <button
                type="button"
                onClick={() => {
                  const rec = inspectRecord;
                  setInspectRecord(null);
                  onReopenExecution(rec);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Reopen in Compiler
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
