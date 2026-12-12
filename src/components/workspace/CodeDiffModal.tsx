import React, { useMemo } from 'react';
import { Check, FileDiff, X } from 'lucide-react';

interface CodeDiffModalProps {
  open: boolean;
  fileName: string;
  originalCode: string;
  proposedCode: string;
  isFounderEdition?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

interface DiffLine {
  type: 'same' | 'removed' | 'added';
  lineNumberOld: number | null;
  lineNumberNew: number | null;
  text: string;
}

function computeSimpleDiff(oldText: string, newText: string): {
  lines: DiffLine[];
  addedCount: number;
  removedCount: number;
} {
  const oldLines = oldText.replace(/\r\n/g, '\n').split('\n');
  const newLines = newText.replace(/\r\n/g, '\n').split('\n');

  // Guard LCS memory for very large files
  if (oldLines.length * newLines.length > 120_000) {
    const lines: DiffLine[] = [
      ...oldLines.map((text, idx) => ({
        type: 'removed' as const,
        lineNumberOld: idx + 1,
        lineNumberNew: null,
        text,
      })),
      ...newLines.map((text, idx) => ({
        type: 'added' as const,
        lineNumberOld: null,
        lineNumberNew: idx + 1,
        text,
      })),
    ];
    return { lines, addedCount: newLines.length, removedCount: oldLines.length };
  }

  const m = oldLines.length;
  const n = newLines.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (oldLines[i] === newLines[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const lines: DiffLine[] = [];
  let i = 0;
  let j = 0;
  let addedCount = 0;
  let removedCount = 0;

  while (i < m && j < n) {
    if (oldLines[i] === newLines[j]) {
      lines.push({
        type: 'same',
        lineNumberOld: i + 1,
        lineNumberNew: j + 1,
        text: oldLines[i],
      });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      lines.push({
        type: 'removed',
        lineNumberOld: i + 1,
        lineNumberNew: null,
        text: oldLines[i],
      });
      removedCount++;
      i++;
    } else {
      lines.push({
        type: 'added',
        lineNumberOld: null,
        lineNumberNew: j + 1,
        text: newLines[j],
      });
      addedCount++;
      j++;
    }
  }

  while (i < m) {
    lines.push({
      type: 'removed',
      lineNumberOld: i + 1,
      lineNumberNew: null,
      text: oldLines[i],
    });
    removedCount++;
    i++;
  }
  while (j < n) {
    lines.push({
      type: 'added',
      lineNumberOld: null,
      lineNumberNew: j + 1,
      text: newLines[j],
    });
    addedCount++;
    j++;
  }

  return { lines, addedCount, removedCount };
}

export function CodeDiffModal({
  open,
  fileName,
  originalCode,
  proposedCode,
  isFounderEdition = false,
  onConfirm,
  onCancel,
}: CodeDiffModalProps) {
  const diff = useMemo(
    () => (open ? computeSimpleDiff(originalCode, proposedCode) : { lines: [], addedCount: 0, removedCount: 0 }),
    [open, originalCode, proposedCode]
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Preview AI Code Changes"
    >
      <div
        className={`w-full max-w-4xl max-h-[85vh] rounded-2xl border flex flex-col overflow-hidden shadow-2xl ${
          isFounderEdition
            ? 'bg-[#0A0A0D] border-[#D4AF37]/35 text-[#F5EFE0]'
            : 'bg-white dark:bg-[#0F1524] border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100'
        }`}
      >
        {/* Header */}
        <div
          className={`px-5 py-3.5 border-b flex items-center justify-between gap-4 ${
            isFounderEdition
              ? 'border-[#D4AF37]/20 bg-[#070709]'
              : 'border-slate-200 dark:border-slate-800'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <FileDiff
              className={`w-4 h-4 shrink-0 ${
                isFounderEdition ? 'text-[#E5C158]' : 'text-blue-500'
              }`}
            />
            <div className="min-w-0">
              <h2 className="text-sm font-semibold truncate">
                Review AI Changes · <span className="font-mono-code">{fileName}</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                <span className="text-emerald-500 font-medium">+{diff.addedCount} added</span>
                {' · '}
                <span className="text-rose-500 font-medium">-{diff.removedCount} removed</span>
                {' · '}
                You can undo applied AI changes anytime from the editor toolbar.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Close diff preview"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Diff Body */}
        <div className="flex-1 min-h-0 overflow-auto bg-[#070A12] font-mono-code text-xs leading-5">
          {diff.lines.map((line, idx) => {
            const bgClass =
              line.type === 'added'
                ? 'bg-emerald-500/12 text-emerald-200'
                : line.type === 'removed'
                  ? 'bg-rose-500/14 text-rose-200'
                  : 'text-slate-300';
            const prefix = line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' ';

            return (
              <div key={idx} className={`flex px-3 py-0.5 whitespace-pre ${bgClass}`}>
                <span className="w-9 shrink-0 select-none text-right pr-2 text-slate-500 tabular-nums">
                  {line.lineNumberOld ?? ''}
                </span>
                <span className="w-9 shrink-0 select-none text-right pr-3 text-slate-500 tabular-nums">
                  {line.lineNumberNew ?? ''}
                </span>
                <span className="w-4 shrink-0 select-none font-bold">{prefix}</span>
                <span className="flex-1">{line.text || ' '}</span>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div
          className={`px-5 py-3.5 border-t flex items-center justify-end gap-2.5 ${
            isFounderEdition
              ? 'border-[#D4AF37]/20 bg-[#070709]'
              : 'border-slate-200 dark:border-slate-800'
          }`}
        >
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              isFounderEdition
                ? 'bg-gradient-to-r from-[#C89F2E] to-[#E5C158] text-[#090806] hover:brightness-110'
                : 'bg-blue-600 hover:bg-blue-500 text-white'
            }`}
          >
            <Check className="w-3.5 h-3.5" />
            Apply Changes to {fileName}
          </button>
        </div>
      </div>
    </div>
  );
}
