"use client";

import { CalendarDays, Edit3, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import {
  formatReadableDate,
  getLocalDateKey,
  shiftDateKey,
  summarizeMeals,
} from "@/lib/nutrition-math";
import {
  MEAL_SLOTS,
  type DailyGoals,
  type LoggedMeal,
  type MealSlot,
} from "@/lib/nutrition-schema";
import { ConfidenceBadge } from "./ConfidenceBadge";

interface HistoryViewProps {
  meals: LoggedMeal[];
  goals: DailyGoals;
  onEditMeal: (meal: LoggedMeal) => void;
  onDeleteMeal: (id: string) => void;
  onJumpToDate: (dateKey: string) => void;
}

export function HistoryView({
  meals,
  goals,
  onEditMeal,
  onDeleteMeal,
  onJumpToDate,
}: HistoryViewProps) {
  const [query, setQuery] = useState("");
  const [slotFilter, setSlotFilter] = useState<MealSlot | "all">("all");

  // 7-day trend data
  const trendDays = useMemo(() => {
    const today = getLocalDateKey();
    return Array.from({ length: 7 }, (_, i) => {
      const dateKey = shiftDateKey(today, -(6 - i));
      const dayMeals = meals.filter((m) => m.dateKey === dateKey);
      const summary = summarizeMeals(dayMeals);
      const [, m, d] = dateKey.split("-").map(Number);
      const label = new Date(
        Number(dateKey.slice(0, 4)),
        m - 1,
        d
      ).toLocaleDateString(undefined, { weekday: "short" });
      return {
        dateKey,
        label,
        summary,
      };
    });
  }, [meals]);

  const maxChartVal = Math.max(
    goals.calories * 1.15,
    ...trendDays.map((d) => d.summary.calories),
    500
  );

  const activeDays = trendDays.filter((d) => d.summary.mealCount > 0);
  const avgCalories =
    activeDays.length > 0
      ? Math.round(
          activeDays.reduce((acc, d) => acc + d.summary.calories, 0) /
            activeDays.length
        )
      : 0;
  const avgProtein =
    activeDays.length > 0
      ? Math.round(
          activeDays.reduce((acc, d) => acc + d.summary.protein_g, 0) /
            activeDays.length
        )
      : 0;

  const filteredMeals = useMemo(() => {
    const q = query.trim().toLowerCase();
    return meals.filter((meal) => {
      if (slotFilter !== "all" && meal.mealSlot !== slotFilter) return false;
      if (!q) return true;
      if (meal.analysis.meal_title.toLowerCase().includes(q)) return true;
      if (meal.userNote?.toLowerCase().includes(q)) return true;
      return meal.analysis.items.some((item) =>
        item.name.toLowerCase().includes(q)
      );
    });
  }, [meals, query, slotFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
          Trends & Meal History
        </h2>
        <p className="text-sm text-stone-500">
          7-day calorie consistency and searchable log of all analyzed meals.
        </p>
      </div>

      {/* 7-Day Calorie Trend Card */}
      <div className="rounded-3xl border border-[#E5E2D9] bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-stone-900">
              7-Day Calorie Intake
            </h3>
            <p className="text-xs text-stone-500">
              Click any bar to view that day on your dashboard.
            </p>
          </div>
          <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
            <div>
              <span className="text-stone-400">Avg kcal: </span>
              <strong className="text-stone-900">{avgCalories}</strong>
            </div>
            <div>
              <span className="text-stone-400">Avg protein: </span>
              <strong className="text-blue-700">{avgProtein}g</strong>
            </div>
          </div>
        </div>

        {/* Bar Chart */}
        <div className="relative pt-4">
          {/* Goal dashed line */}
          <div
            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-emerald-600/45 flex justify-end"
            style={{
              bottom: `${Math.min(
                100,
                (goals.calories / maxChartVal) * 100
              ) * 0.72 + 28}%`,
            }}
          >
            <span className="-mt-4 rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-800">
              Goal {goals.calories}
            </span>
          </div>

          <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-44">
            {trendDays.map((day) => {
              const pct = Math.min(
                100,
                Math.round((day.summary.calories / maxChartVal) * 100)
              );
              const over = day.summary.calories > goals.calories;
              return (
                <button
                  key={day.dateKey}
                  type="button"
                  onClick={() => onJumpToDate(day.dateKey)}
                  className="group flex h-full flex-col items-center justify-end gap-1.5"
                >
                  <span className="font-mono text-[10px] font-semibold text-stone-500 tabular-nums">
                    {day.summary.calories > 0 ? day.summary.calories : "—"}
                  </span>
                  <div className="flex w-full max-w-[42px] flex-1 items-end rounded-xl bg-stone-100/80 p-1">
                    <div
                      className={`w-full rounded-lg transition-all duration-300 ${
                        day.summary.calories === 0
                          ? "bg-transparent"
                          : over
                          ? "bg-rose-500 group-hover:bg-rose-600"
                          : "bg-emerald-600 group-hover:bg-emerald-700"
                      }`}
                      style={{
                        height: `${day.summary.calories > 0 ? Math.max(8, pct) : 0}%`,
                      }}
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-stone-600">
                    {day.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by meal title, ingredient, or note..."
            className="w-full rounded-2xl border border-[#E5E2D9] bg-white pl-10 pr-4 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {(["all", ...MEAL_SLOTS] as const).map((slot) => (
            <button
              key={slot}
              type="button"
              onClick={() => setSlotFilter(slot)}
              className={`rounded-xl px-3 py-2 text-xs font-semibold capitalize whitespace-nowrap transition-colors ${
                slotFilter === slot
                  ? "bg-stone-900 text-white"
                  : "border border-[#E5E2D9] bg-white text-stone-600 hover:bg-stone-50"
              }`}
            >
              {slot}
            </button>
          ))}
        </div>
      </div>

      {/* Meal History List */}
      {filteredMeals.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#DAD6CB] bg-white/80 p-10 text-center space-y-2">
          <CalendarDays className="mx-auto h-7 w-7 text-stone-400" />
          <p className="text-sm font-bold text-stone-800">
            No matching meals found
          </p>
          <p className="text-xs text-stone-500">
            {meals.length === 0
              ? "Logged meals will appear here automatically."
              : "Try clearing your search or slot filter."}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredMeals.map((meal) => (
            <div
              key={meal.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#E5E2D9] bg-white p-3.5 hover:border-stone-300 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                {meal.imageDataUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={meal.imageDataUrl}
                    alt={meal.analysis.meal_title}
                    className="h-14 w-16 shrink-0 rounded-xl object-cover border border-stone-200/70"
                  />
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-stone-500">
                      {formatReadableDate(meal.dateKey)}
                    </span>
                    <span className="text-stone-300">•</span>
                    <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-stone-600">
                      {meal.mealSlot}
                    </span>
                    <ConfidenceBadge
                      level={meal.analysis.overall_confidence}
                      compact
                    />
                  </div>
                  <p className="mt-0.5 truncate text-sm font-bold text-stone-900">
                    {meal.analysis.meal_title}
                  </p>
                  <div className="mt-1 flex items-center gap-2 font-mono text-[11px] tabular-nums text-stone-500">
                    <span className="font-bold text-stone-800">
                      {meal.analysis.totals.calories} kcal
                    </span>
                    <span>P {meal.analysis.totals.protein_g}g</span>
                    <span>C {meal.analysis.totals.carbs_g}g</span>
                    <span>F {meal.analysis.totals.fat_g}g</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                <button
                  type="button"
                  onClick={() => onEditMeal(meal)}
                  className="inline-flex items-center gap-1 rounded-xl border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                >
                  <Edit3 className="h-3 w-3" />
                  Open
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteMeal(meal.id)}
                  className="rounded-xl p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                  title="Delete meal"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
