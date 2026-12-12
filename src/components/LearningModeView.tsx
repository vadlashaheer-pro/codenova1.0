import React, { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Circle, Play, Terminal } from 'lucide-react';
import { getLanguageById } from '../data/languages';
import { TUTORIAL_LESSONS } from '../data/tutorials';
import { LearningProgressRecord, TutorialLesson } from '../types/ide';

interface LearningModeViewProps {
  progressMap: Record<string, LearningProgressRecord>;
  onTryLessonInCompiler: (lesson: TutorialLesson) => void;
  onToggleLessonCompleted: (lesson: TutorialLesson, completed: boolean) => void;
}

export function LearningModeView({
  progressMap,
  onTryLessonInCompiler,
  onToggleLessonCompleted,
}: LearningModeViewProps) {
  const [levelFilter, setLevelFilter] = useState<'All' | 'Beginner' | 'Intermediate' | 'Practice'>('All');
  const [activeLessonId, setActiveLessonId] = useState<string>(TUTORIAL_LESSONS[0].id);

  const filteredLessons = useMemo(() => {
    if (levelFilter === 'All') return TUTORIAL_LESSONS;
    return TUTORIAL_LESSONS.filter((l) => l.level === levelFilter);
  }, [levelFilter]);

  const activeLesson = useMemo(
    () => TUTORIAL_LESSONS.find((l) => l.id === activeLessonId) || TUTORIAL_LESSONS[0],
    [activeLessonId]
  );

  const completedCount = useMemo(
    () => TUTORIAL_LESSONS.filter((l) => progressMap[l.id]?.completed).length,
    [progressMap]
  );

  const activeLang = getLanguageById(activeLesson.languageId);
  const isCompleted = Boolean(progressMap[activeLesson.id]?.completed);

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800/90">
        <div className="space-y-1">
          <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
            Learning Mode · Separate from Professional Workspace
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Interactive Tutorials &amp; Practice Exercises
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Study focused language guides and launch any example directly inside the live CodeNova compiler.
          </p>
        </div>

        <div className="text-right shrink-0">
          <p className="text-xs text-slate-500 dark:text-slate-400">Completion Progress</p>
          <p className="text-lg font-bold font-mono-code tabular-nums text-slate-900 dark:text-slate-100">
            {completedCount} / {TUTORIAL_LESSONS.length} lessons
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0F1524] border border-slate-200 dark:border-slate-800 w-fit">
        {(['All', 'Beginner', 'Intermediate', 'Practice'] as const).map((lvl) => (
          <button
            key={lvl}
            type="button"
            onClick={() => setLevelFilter(lvl)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              levelFilter === lvl
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {lvl}
          </button>
        ))}
      </div>

      {/* Two-Column Curriculum + Reader */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Lesson List */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] divide-y divide-slate-200 dark:divide-slate-800/80 overflow-hidden">
          {filteredLessons.map((lesson) => {
            const lang = getLanguageById(lesson.languageId);
            const done = Boolean(progressMap[lesson.id]?.completed);
            const isSelected = lesson.id === activeLesson.id;

            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => setActiveLessonId(lesson.id)}
                className={`w-full text-left px-4 py-3.5 flex items-start gap-3 transition-colors ${
                  isSelected
                    ? 'bg-blue-50/70 dark:bg-blue-950/30'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
              >
                {done ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                    {lesson.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {lang.name} · {lesson.level} · {lesson.duration}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Lesson Reader */}
        <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800/80">
            <div className="space-y-1.5">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {activeLang.name} · {activeLesson.level} · {activeLesson.duration}
              </p>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                {activeLesson.title}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {activeLesson.summary}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onToggleLessonCompleted(activeLesson, !isCompleted)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                  isCompleted
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-300'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {isCompleted ? 'Completed' : 'Mark Complete'}
              </button>

              <button
                type="button"
                onClick={() => onTryLessonInCompiler(activeLesson)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Try It in Compiler
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-blue-500" />
              Concept Walkthrough
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed list-disc pl-5">
              {activeLesson.explanation.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Terminal className="w-4 h-4 text-blue-500" />
                Example Program ({activeLang.defaultFileName})
              </h3>
              <button
                type="button"
                onClick={() => onTryLessonInCompiler(activeLesson)}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                Open &amp; Execute
              </button>
            </div>
            <pre className="p-4 rounded-lg bg-slate-950 text-slate-100 text-xs font-mono-code overflow-x-auto leading-relaxed">
              {activeLesson.code}
            </pre>
          </div>

          {activeLesson.exercisePrompt && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800/80 space-y-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Practice Challenge
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {activeLesson.exercisePrompt}
              </p>
              {activeLesson.testCases && activeLesson.testCases.length > 0 && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Includes {activeLesson.testCases.length} automated test cases loaded directly into the IDE Test Runner when you click Try It.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
