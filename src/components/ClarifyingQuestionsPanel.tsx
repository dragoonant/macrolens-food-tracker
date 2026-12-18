"use client";

import { HelpCircle, Loader2, RefreshCw, Sparkles, TriangleAlert } from "lucide-react";
import { useState } from "react";
import type { ClarifyingQA } from "@/lib/nutrition-schema";

interface ClarifyingQuestionsPanelProps {
  questions: string[];
  isNonFood: boolean;
  isRefining: boolean;
  quickSuggestions?: Record<number, string[]>;
  onRefine: (answers: ClarifyingQA[]) => Promise<void>;
  onTryAnotherPhoto?: () => void;
}

export function ClarifyingQuestionsPanel({
  questions,
  isNonFood,
  isRefining,
  quickSuggestions,
  onRefine,
  onTryAnotherPhoto,
}: ClarifyingQuestionsPanelProps) {
  const [answers, setAnswers] = useState<Record<number, string>>({});

  if (questions.length === 0) return null;

  if (isNonFood) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50/80 p-4 space-y-3">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-rose-100 p-2 text-rose-700">
            <TriangleAlert className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-rose-900">
              No Food or Beverage Detected (Rule 8)
            </h4>
            {questions.map((q, idx) => (
              <p key={idx} className="text-sm text-rose-800/90">
                {q}
              </p>
            ))}
          </div>
        </div>
        {onTryAnotherPhoto && (
          <button
            type="button"
            onClick={onTryAnotherPhoto}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-800 transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Upload a Different Photo
          </button>
        )}
      </div>
    );
  }

  const hasAnyAnswer = questions.some(
    (_, idx) => (answers[idx] ?? "").trim().length > 0
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasAnyAnswer || isRefining) return;
    const payload: ClarifyingQA[] = questions
      .map((question, idx) => ({
        question,
        answer: (answers[idx] ?? "").trim(),
      }))
      .filter((qa) => qa.answer.length > 0);
    await onRefine(payload);
    setAnswers({});
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-amber-200/90 bg-gradient-to-br from-amber-50/90 to-orange-50/40 p-4 sm:p-5 space-y-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 rounded-xl bg-amber-100 p-1.5 text-amber-800">
            <HelpCircle className="h-4 w-4" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-stone-900">
              Quick Follow-Ups to Sharpen Accuracy
            </h4>
            <p className="text-xs text-stone-600">
              Answer any of these to override visual guesses and recalculate macros.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-3.5">
        {questions.map((question, idx) => {
          const chips = quickSuggestions?.[idx] ?? [];
          return (
            <div key={idx} className="space-y-1.5">
              <label className="block text-xs font-semibold text-stone-800">
                {idx + 1}. {question}
              </label>
              {chips.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {chips.map((chip) => {
                    const active = answers[idx] === chip;
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() =>
                          setAnswers((prev) => ({
                            ...prev,
                            [idx]: active ? "" : chip,
                          }))
                        }
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                          active
                            ? "border-emerald-700 bg-emerald-700 text-white"
                            : "border-amber-200 bg-white/90 text-stone-700 hover:border-amber-400"
                        }`}
                      >
                        {chip}
                      </button>
                    );
                  })}
                </div>
              )}
              <input
                type="text"
                value={answers[idx] ?? ""}
                onChange={(e) =>
                  setAnswers((prev) => ({ ...prev, [idx]: e.target.value }))
                }
                placeholder="Type your answer (e.g., oat milk, no oil, half portion)..."
                className="w-full rounded-xl border border-amber-200/90 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none"
              />
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-end">
        <button
          type="submit"
          disabled={!hasAnyAnswer || isRefining}
          className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
        >
          {isRefining ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Refining Macros...
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5" />
              Refine Analysis
            </>
          )}
        </button>
      </div>
    </form>
  );
}
