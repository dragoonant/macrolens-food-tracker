"use client";

import type { DailyNutritionSummary } from "@/lib/nutrition-math";
import type { DailyGoals } from "@/lib/nutrition-schema";

interface MacroProgressRingProps {
  summary: DailyNutritionSummary;
  goals: DailyGoals;
}

export function MacroProgressRing({ summary, goals }: MacroProgressRingProps) {
  const radius = 64;
  const strokeWidth = 12;
  const circumference = 2 * Math.PI * radius;
  const rawPct = goals.calories > 0 ? summary.calories / goals.calories : 0;
  const clampedPct = Math.min(1, Math.max(0, rawPct));
  const strokeDashoffset = circumference * (1 - clampedPct);
  const remaining = Math.round(goals.calories - summary.calories);
  const isOver = remaining < 0;

  const macros = [
    {
      label: "Protein",
      value: summary.protein_g,
      goal: goals.protein_g,
      barColor: "bg-blue-500",
      trackColor: "bg-blue-100",
      textColor: "text-blue-700",
    },
    {
      label: "Carbs",
      value: summary.carbs_g,
      goal: goals.carbs_g,
      barColor: "bg-amber-500",
      trackColor: "bg-amber-100",
      textColor: "text-amber-700",
    },
    {
      label: "Fat",
      value: summary.fat_g,
      goal: goals.fat_g,
      barColor: "bg-rose-500",
      trackColor: "bg-rose-100",
      textColor: "text-rose-700",
    },
  ];

  return (
    <div className="rounded-3xl border border-[#E5E2D9] bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <div className="flex flex-col sm:flex-row items-center gap-6">
        {/* Radial Calorie Ring */}
        <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
          <svg
            className="h-full w-full -rotate-90"
            viewBox="0 0 160 160"
            aria-label={`Calories consumed: ${summary.calories} of ${goals.calories}`}
          >
            <circle
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke="#EFECE4"
              strokeWidth={strokeWidth}
            />
            <circle
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke={isOver ? "#E11D48" : "#15803D"}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-500 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
              {isOver ? "Over Goal" : "Remaining"}
            </span>
            <span
              className={`font-mono text-3xl font-bold tabular-nums tracking-tight ${
                isOver ? "text-rose-600" : "text-stone-900"
              }`}
            >
              {Math.abs(remaining).toLocaleString()}
            </span>
            <span className="text-xs font-medium text-stone-500 tabular-nums">
              {summary.calories.toLocaleString()} / {goals.calories.toLocaleString()} kcal
            </span>
          </div>
        </div>

        {/* Macro Progress Bars */}
        <div className="w-full flex-1 space-y-4">
          {macros.map((macro) => {
            const pct =
              macro.goal > 0
                ? Math.min(100, Math.round((macro.value / macro.goal) * 100))
                : 0;
            const over = macro.value > macro.goal;
            return (
              <div key={macro.label} className="space-y-1.5">
                <div className="flex items-baseline justify-between text-sm">
                  <span className="font-semibold text-stone-800">
                    {macro.label}
                  </span>
                  <div className="flex items-baseline gap-1.5 font-mono text-xs tabular-nums">
                    <span className={`font-semibold ${macro.textColor}`}>
                      {macro.value}g
                    </span>
                    <span className="text-stone-400">/ {macro.goal}g</span>
                    <span
                      className={`ml-1 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                        over
                          ? "bg-rose-50 text-rose-600"
                          : "bg-stone-100 text-stone-600"
                      }`}
                    >
                      {pct}%
                    </span>
                  </div>
                </div>
                <div
                  className={`h-2.5 w-full overflow-hidden rounded-full ${macro.trackColor}`}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-500 ease-out ${
                      over ? "bg-rose-500" : macro.barColor
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}

          {/* Secondary Micronutrient Strip */}
          <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-stone-500 border-t border-stone-100">
            <span className="tabular-nums">
              Fiber:{" "}
              <strong className="font-mono text-stone-800">
                {summary.fiber_g}g
              </strong>
            </span>
            <span className="text-stone-300">•</span>
            <span className="tabular-nums">
              Sugar:{" "}
              <strong className="font-mono text-stone-800">
                {summary.sugar_g}g
              </strong>
            </span>
            <span className="text-stone-300">•</span>
            <span className="tabular-nums">
              Meals logged:{" "}
              <strong className="font-mono text-stone-800">
                {summary.mealCount}
              </strong>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
