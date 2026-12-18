"use client";

import {
  BarChart3,
  Camera,
  CheckCircle2,
  LayoutDashboard,
  Settings,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { getLocalDateKey, normalizeAnalysis } from "@/lib/nutrition-math";
import {
  DEFAULT_SETTINGS,
  type AppSettings,
  type LoggedMeal,
  type MealSlot,
  type NutritionAnalysis,
  type SavedMealTemplate,
} from "@/lib/nutrition-schema";
import {
  clearAllMeals,
  deleteMeal,
  deleteMealTemplate,
  getAllMeals,
  getAllSavedTemplates,
  loadSettings,
  saveMeal,
  saveMealTemplate,
  saveSettings,
} from "@/lib/storage";
import { HistoryView } from "./HistoryView";
import { MealAnalyzer } from "./MealAnalyzer";
import { SettingsView } from "./SettingsView";
import { TodayDashboard } from "./TodayDashboard";

type TabId = "today" | "analyze" | "history" | "settings";

function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

export function FoodTrackerApp() {
  const [activeTab, setActiveTab] = useState<TabId>("analyze");
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() =>
    getLocalDateKey()
  );
  const [meals, setMeals] = useState<LoggedMeal[]>([]);
  const [savedTemplates, setSavedTemplates] = useState<SavedMealTemplate[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [editingMeal, setEditingMeal] = useState<LoggedMeal | null>(null);
  const [draftTemplate, setDraftTemplate] = useState<SavedMealTemplate | null>(
    null
  );
  const [toast, setToast] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2800);
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      const [loadedMeals, loadedTemplates] = await Promise.all([
        getAllMeals(),
        getAllSavedTemplates(),
      ]);
      if (!active) return;

      const loadedSettings = loadSettings();
      setMeals(loadedMeals);
      setSavedTemplates(loadedTemplates);
      setSettings(loadedSettings);
      const todayKey = getLocalDateKey();
      const hasTodayMeals = loadedMeals.some((m) => m.dateKey === todayKey);
      if (hasTodayMeals) {
        setActiveTab("today");
      }
      setHydrated(true);
    }
    void init();
    return () => {
      active = false;
    };
  }, []);

  const mealsForSelectedDate = useMemo(
    () => meals.filter((m) => m.dateKey === selectedDateKey),
    [meals, selectedDateKey]
  );

  const handleSaveMeal = async (meal: LoggedMeal) => {
    await saveMeal(meal);
    setMeals((prev) => {
      const exists = prev.some((m) => m.id === meal.id);
      const next = exists
        ? prev.map((m) => (m.id === meal.id ? meal : m))
        : [meal, ...prev];
      return next.sort(
        (a, b) =>
          new Date(b.loggedAt).getTime() - new Date(a.loggedAt).getTime()
      );
    });
    const wasEditing = Boolean(editingMeal);
    setEditingMeal(null);
    setDraftTemplate(null);
    setSelectedDateKey(meal.dateKey);
    setActiveTab("today");
    showToast(
      wasEditing
        ? `Updated "${meal.analysis.meal_title}"`
        : `Logged "${meal.analysis.meal_title}" (${meal.analysis.totals.calories} kcal)`
    );
  };

  const handleDeleteMeal = async (id: string) => {
    await deleteMeal(id);
    setMeals((prev) => prev.filter((m) => m.id !== id));
    if (editingMeal?.id === id) {
      setEditingMeal(null);
    }
    showToast("Meal deleted from log");
  };

  const handleClearAllMeals = async () => {
    await clearAllMeals();
    setMeals([]);
    setEditingMeal(null);
    showToast("Cleared all local meals");
  };

  const handleSaveTemplate = async (payload: {
    name: string;
    defaultSlot: MealSlot;
    imageDataUrl?: string;
    userNote?: string;
    analysis: NutritionAnalysis;
  }) => {
    const cleanName = payload.name.trim() || "Saved Meal";
    const existing = savedTemplates.find(
      (t) => t.name.toLowerCase() === cleanName.toLowerCase()
    );
    const template: SavedMealTemplate = {
      id: existing?.id ?? makeId("tpl"),
      name: cleanName,
      defaultSlot: payload.defaultSlot,
      imageDataUrl: payload.imageDataUrl,
      userNote: payload.userNote,
      analysis: normalizeAnalysis({
        ...payload.analysis,
        clarifying_questions: [],
      }),
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      lastUsedAt: existing?.lastUsedAt,
      useCount: existing?.useCount ?? 0,
    };

    await saveMealTemplate(template);
    setSavedTemplates((prev) => {
      const next = existing
        ? prev.map((t) => (t.id === template.id ? template : t))
        : [template, ...prev];
      return next.sort((a, b) => b.useCount - a.useCount);
    });
    showToast(`Saved "${cleanName}" to 1-tap favorites`);
  };

  const handleQuickLogTemplate = async (template: SavedMealTemplate) => {
    const now = new Date().toISOString();
    const logged: LoggedMeal = {
      id: makeId("meal"),
      loggedAt: now,
      dateKey: selectedDateKey,
      mealSlot: template.defaultSlot,
      imageDataUrl: template.imageDataUrl,
      userNote: template.userNote,
      analysis: normalizeAnalysis(
        JSON.parse(JSON.stringify(template.analysis))
      ),
      source: "manual",
      modelUsed: "saved-favorite",
    };

    const updatedTemplate: SavedMealTemplate = {
      ...template,
      useCount: template.useCount + 1,
      lastUsedAt: now,
    };

    await Promise.all([saveMeal(logged), saveMealTemplate(updatedTemplate)]);

    setMeals((prev) =>
      [logged, ...prev].sort(
        (a, b) =>
          new Date(b.loggedAt).getTime() - new Date(a.loggedAt).getTime()
      )
    );
    setSavedTemplates((prev) =>
      prev
        .map((t) => (t.id === updatedTemplate.id ? updatedTemplate : t))
        .sort((a, b) => b.useCount - a.useCount)
    );
    setActiveTab("today");
    showToast(
      `Quick-logged "${template.name}" (${template.analysis.totals.calories} kcal)`
    );
  };

  const handleTweakTemplate = (template: SavedMealTemplate) => {
    setEditingMeal(null);
    setDraftTemplate(template);
    setActiveTab("analyze");
  };

  const handleDeleteTemplate = async (id: string) => {
    await deleteMealTemplate(id);
    setSavedTemplates((prev) => prev.filter((t) => t.id !== id));
    if (draftTemplate?.id === id) {
      setDraftTemplate(null);
    }
    showToast("Removed favorite meal");
  };

  const handleUpdateSettings = (next: AppSettings) => {
    setSettings(next);
    saveSettings(next);
    showToast("Settings saved");
  };

  const handleOpenEditMeal = (meal: LoggedMeal) => {
    setDraftTemplate(null);
    setEditingMeal(meal);
    setActiveTab("analyze");
  };

  const navItems: { id: TabId; label: string; Icon: typeof LayoutDashboard }[] =
    [
      { id: "today", label: "Today", Icon: LayoutDashboard },
      { id: "analyze", label: "Analyze", Icon: Camera },
      { id: "history", label: "History", Icon: BarChart3 },
      { id: "settings", label: "Goals & AI", Icon: Settings },
    ];

  return (
    <div className="min-h-screen flex flex-col pb-28 md:pb-12">
      {/* Top Desktop / Tablet Header */}
      <header className="sticky top-0 z-30 border-b border-[#E5E2D9]/90 bg-[#F7F6F2]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <button
            type="button"
            onClick={() => {
              setEditingMeal(null);
              setDraftTemplate(null);
              setActiveTab("today");
            }}
            className="flex items-center gap-2.5 text-left"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`${BASE_PATH}/icon.svg`}
              alt="MacroLens logo"
              className="h-9 w-9 rounded-xl shadow-xs"
            />
            <div>
              <span className="block text-base font-extrabold tracking-tight text-stone-900 leading-none">
                MacroLens
              </span>
              <span className="text-[11px] font-medium text-stone-500">
                Precision Nutrition Engine
              </span>
            </div>
          </button>

          {/* Desktop Nav */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-1 rounded-2xl border border-[#E5E2D9] bg-white p-1 shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
          >
            {navItems.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    if (id !== "analyze") {
                      setEditingMeal(null);
                      setDraftTemplate(null);
                    }
                    setActiveTab(id);
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                    active
                      ? id === "analyze"
                        ? "bg-emerald-700 text-white shadow-xs"
                        : "bg-stone-900 text-white shadow-xs"
                      : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Compact Daily Status Pill */}
          <button
            type="button"
            onClick={() => setActiveTab("today")}
            className="inline-flex items-center gap-2 rounded-full border border-[#E5E2D9] bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:border-stone-300"
          >
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span className="font-mono tabular-nums">
              {meals
                .filter((m) => m.dateKey === getLocalDateKey())
                .reduce((acc, m) => acc + m.analysis.totals.calories, 0)
                .toLocaleString()}
            </span>
            <span className="text-stone-400">
              / {settings.goals.calories.toLocaleString()} kcal
            </span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 sm:px-6 pt-6">
        {!hydrated ? (
          <div className="space-y-4 animate-pulse">
            <div className="h-10 w-56 rounded-2xl bg-stone-200/70" />
            <div className="h-56 w-full rounded-3xl bg-stone-200/60" />
          </div>
        ) : (
          <>
            {activeTab === "today" && (
              <TodayDashboard
                selectedDateKey={selectedDateKey}
                onSelectDateKey={setSelectedDateKey}
                mealsForDate={mealsForSelectedDate}
                savedTemplates={savedTemplates}
                goals={settings.goals}
                onStartAnalyze={() => {
                  setEditingMeal(null);
                  setDraftTemplate(null);
                  setActiveTab("analyze");
                }}
                onEditMeal={handleOpenEditMeal}
                onDeleteMeal={(id) => void handleDeleteMeal(id)}
                onSaveMealAsFavorite={(meal) =>
                  void handleSaveTemplate({
                    name: meal.analysis.meal_title,
                    defaultSlot: meal.mealSlot,
                    imageDataUrl: meal.imageDataUrl,
                    userNote: meal.userNote,
                    analysis: meal.analysis,
                  })
                }
                onQuickLogTemplate={(tpl) => void handleQuickLogTemplate(tpl)}
                onTweakTemplate={handleTweakTemplate}
                onDeleteTemplate={(id) => void handleDeleteTemplate(id)}
              />
            )}

            {activeTab === "analyze" && (
              <MealAnalyzer
                settings={settings}
                editingMeal={editingMeal}
                draftTemplate={draftTemplate}
                savedTemplates={savedTemplates}
                defaultDateKey={selectedDateKey}
                onSaveMeal={handleSaveMeal}
                onSaveTemplate={handleSaveTemplate}
                onQuickLogTemplate={handleQuickLogTemplate}
                onTweakTemplate={handleTweakTemplate}
                onDeleteTemplate={handleDeleteTemplate}
                onOpenKitchenSettings={() => setActiveTab("settings")}
                onCancelEdit={() => {
                  setEditingMeal(null);
                  setDraftTemplate(null);
                  setActiveTab("today");
                }}
              />
            )}

            {activeTab === "history" && (
              <HistoryView
                meals={meals}
                goals={settings.goals}
                onEditMeal={handleOpenEditMeal}
                onDeleteMeal={(id) => void handleDeleteMeal(id)}
                onJumpToDate={(dateKey) => {
                  setSelectedDateKey(dateKey);
                  setActiveTab("today");
                }}
              />
            )}

            {activeTab === "settings" && (
              <SettingsView
                settings={settings}
                meals={meals}
                onUpdateSettings={handleUpdateSettings}
                onClearAllMeals={handleClearAllMeals}
              />
            )}
          </>
        )}
      </main>

      {/* Floating Toast */}
      {toast && (
        <div className="fixed bottom-28 md:bottom-6 left-1/2 z-50 -translate-x-1/2">
          <div className="inline-flex items-center gap-2 rounded-full bg-stone-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg whitespace-nowrap">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            {toast}
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation (iPhone Home-Indicator Safe-Area Aware) */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E5E2D9] bg-white/95 backdrop-blur-md px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
          {navItems.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  if (id !== "analyze") {
                    setEditingMeal(null);
                    setDraftTemplate(null);
                  }
                  setActiveTab(id);
                }}
                className={`flex flex-col items-center justify-center gap-1 rounded-2xl py-2 text-[11px] font-bold transition-colors ${
                  active
                    ? id === "analyze"
                      ? "bg-emerald-700 text-white"
                      : "bg-stone-900 text-white"
                    : "text-stone-500 hover:bg-stone-100"
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
