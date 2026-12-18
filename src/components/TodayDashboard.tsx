"use client";

import {
  Bookmark,
  Camera,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  HelpCircle,
  Plus,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import {
  formatReadableDate,
  getLocalDateKey,
  shiftDateKey,
  summarizeMeals,
} from "@/lib/nutrition-math";
import type {
  DailyGoals,
  LoggedMeal,
  SavedMealTemplate,
} from "@/lib/nutrition-schema";
import { ConfidenceBadge } from "./ConfidenceBadge";
import { MacroProgressRing } from "./MacroProgressRing";
import { SavedFavoritesShelf } from "./SavedFavoritesShelf";

interface TodayDashboardProps {
  selectedDateKey: string;
  onSelectDateKey: (dateKey: string) => void;
  mealsForDate: LoggedMeal[];
  savedTemplates: SavedMealTemplate[];
  goals: DailyGoals;
  onStartAnalyze: () => void;
  onEditMeal: (meal: LoggedMeal) => void;
  onDeleteMeal: (id: string) => void;
  onSaveMealAsFavorite: (meal: LoggedMeal) => void;
  onQuickLogTemplate: (template: SavedMealTemplate) => void;
  onTweakTemplate: (template: SavedMealTemplate) => void;
  onDeleteTemplate: (id: string) => void;
}

export function TodayDashboard({
  selectedDateKey,
  onSelectDateKey,
  mealsForDate,
  savedTemplates,
  goals,
  onStartAnalyze,
  onEditMeal,
  onDeleteMeal,
  onSaveMealAsFavorite,
  onQuickLogTemplate,
  onTweakTemplate,
  onDeleteTemplate,
}: TodayDashboardProps) {
  const summary = summarizeMeals(mealsForDate);
  const todayKey = getLocalDateKey();
  const isToday = selectedDateKey === todayKey;

  return (
    <div className="space-y-6">
      {/* Date Navigation Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onSelectDateKey(shiftDateKey(selectedDateKey, -1))
            }
            className="rounded-xl border border-[#E5E2D9] bg-white p-2 text-stone-600 hover:bg-stone-50 transition-colors"
            aria-label="Previous day"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="min-w-[140px] text-center">
            <h2 className="text-lg font-extrabold tracking-tight text-stone-900">
              {formatReadableDate(selectedDateKey)}
            </h2>
            <p className="font-mono text-[11px] text-stone-400">
              {selectedDateKey}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onSelectDateKey(shiftDateKey(selectedDateKey, 1))
            }
            disabled={isToday}
            className="rounded-xl border border-[#E5E2D9] bg-white p-2 text-stone-600 hover:bg-stone-50 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
            aria-label="Next day"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          {!isToday && (
            <button
              type="button"
              onClick={() => onSelectDateKey(todayKey)}
              className="ml-1 rounded-xl bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800"
            >
              Today
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onStartAnalyze}
          className="inline-flex items-center gap-2 rounded-2xl bg-emerald-700 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-emerald-800 transition-colors"
        >
          <Camera className="h-4 w-4" />
          Analyze Meal
        </button>
      </div>

      {/* Calorie Ring & Macro Bars */}
      <MacroProgressRing summary={summary} goals={goals} />

      {/* 1-Tap Saved Frequent Meals */}
      {savedTemplates.length > 0 && (
        <SavedFavoritesShelf
          templates={savedTemplates}
          onQuickLog={onQuickLogTemplate}
          onTweakTemplate={onTweakTemplate}
          onDeleteTemplate={onDeleteTemplate}
        />
      )}

      {/* Logged Meals List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
            Meals Logged ({mealsForDate.length})
          </h3>
        </div>

        {mealsForDate.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#DAD6CB] bg-white/80 p-10 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <UtensilsCrossed className="h-7 w-7" />
            </div>
            <div className="space-y-1 max-w-sm mx-auto">
              <h4 className="text-base font-bold text-stone-900">
                No meals logged for {formatReadableDate(selectedDateKey).toLowerCase()}
              </h4>
              <p className="text-xs text-stone-500 leading-relaxed">
                Snap or upload a meal photo to decompose ingredients, uncover
                hidden cooking fats, and track your daily macros.
              </p>
            </div>
            <button
              type="button"
              onClick={onStartAnalyze}
              className="inline-flex items-center gap-2 rounded-2xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Log Your First Meal
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {mealsForDate.map((meal) => {
              const timeStr = new Date(meal.loggedAt).toLocaleTimeString([], {
                hour: "numeric",
                minute: "2-digit",
              });
              const pendingQuestions =
                meal.analysis.clarifying_questions.length;
              return (
                <div
                  key={meal.id}
                  className="group rounded-3xl border border-[#E5E2D9] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] hover:border-stone-300 transition-all"
                >
                  <div className="flex flex-col sm:flex-row gap-4">
                    {/* Thumbnail */}
                    {meal.imageDataUrl && (
                      <button
                        type="button"
                        onClick={() => onEditMeal(meal)}
                        className="shrink-0 overflow-hidden rounded-2xl border border-stone-200/80 sm:w-28 sm:h-24 aspect-[16/9] sm:aspect-auto bg-stone-100"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={meal.imageDataUrl}
                          alt={meal.analysis.meal_title}
                          className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      </button>
                    )}

                    {/* Meal Info */}
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-stone-600">
                              {meal.mealSlot}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] text-stone-400">
                              <Clock className="h-3 w-3" />
                              {timeStr}
                            </span>
                            <ConfidenceBadge
                              level={meal.analysis.overall_confidence}
                              compact
                            />
                            {pendingQuestions > 0 && (
                              <button
                                type="button"
                                onClick={() => onEditMeal(meal)}
                                className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-800 hover:bg-amber-100"
                              >
                                <HelpCircle className="h-3 w-3" />
                                {pendingQuestions} follow-up
                                {pendingQuestions > 1 ? "s" : ""}
                              </button>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => onEditMeal(meal)}
                            className="mt-1 block text-left text-base font-bold text-stone-900 hover:text-emerald-800 transition-colors"
                          >
                            {meal.analysis.meal_title}
                          </button>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="font-mono text-xl font-extrabold text-stone-900 tabular-nums">
                            {meal.analysis.totals.calories}
                          </div>
                          <span className="text-[11px] font-medium text-stone-400">
                            kcal
                          </span>
                        </div>
                      </div>

                      {/* Component preview chips */}
                      <p className="text-xs text-stone-500 line-clamp-1">
                        {meal.analysis.items.map((i) => i.name).join(" • ")}
                      </p>

                      {/* Macro Footer & Actions */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                          <span className="rounded-lg bg-blue-50 px-2 py-0.5 font-semibold text-blue-700">
                            P {meal.analysis.totals.protein_g}g
                          </span>
                          <span className="rounded-lg bg-amber-50 px-2 py-0.5 font-semibold text-amber-800">
                            C {meal.analysis.totals.carbs_g}g
                          </span>
                          <span className="rounded-lg bg-rose-50 px-2 py-0.5 font-semibold text-rose-700">
                            F {meal.analysis.totals.fat_g}g
                          </span>
                          <span className="text-[11px] text-stone-400">
                            ({meal.analysis.items.length} items)
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSaveMealAsFavorite(meal)}
                            className="rounded-xl p-1.5 text-stone-400 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                            title="Save as 1-tap favorite meal"
                          >
                            <Bookmark className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditMeal(meal)}
                            className="inline-flex items-center gap-1 rounded-xl border border-stone-200 px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition-colors"
                          >
                            <Edit3 className="h-3 w-3" />
                            Inspect / Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteMeal(meal.id)}
                            className="rounded-xl p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                            title="Delete meal"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
