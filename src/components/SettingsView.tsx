"use client";

import {
  Check,
  ChefHat,
  Download,
  KeyRound,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { roundCal } from "@/lib/nutrition-math";
import { formatPersonalProfileContext } from "@/lib/nutrition-prompt";
import type { AppSettings, LoggedMeal } from "@/lib/nutrition-schema";

interface SettingsViewProps {
  settings: AppSettings;
  meals: LoggedMeal[];
  onUpdateSettings: (next: AppSettings) => void;
  onClearAllMeals: () => Promise<void>;
}

const MACRO_PRESETS = [
  { label: "Balanced (30/40/30)", p: 0.3, c: 0.4, f: 0.3 },
  { label: "High Protein (35/35/30)", p: 0.35, c: 0.35, f: 0.3 },
  { label: "Low Carb (35/20/45)", p: 0.35, c: 0.2, f: 0.45 },
  { label: "Endurance (25/55/20)", p: 0.25, c: 0.55, f: 0.2 },
];

const GEMINI_MODELS = [
  { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash (Fast & accurate — Recommended)" },
  { id: "gemini-2.5-pro", label: "Gemini 2.5 Pro (Maximum visual reasoning)" },
  { id: "gemini-2.5-flash-lite", label: "Gemini 2.5 Flash-Lite (Ultra-low latency)" },
];

export function SettingsView({
  settings,
  meals,
  onUpdateSettings,
  onClearAllMeals,
}: SettingsViewProps) {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const macroKcal = roundCal(
    draft.goals.protein_g * 4 +
      draft.goals.carbs_g * 4 +
      draft.goals.fat_g * 9
  );

  const formattedProfilePreview = formatPersonalProfileContext(
    draft.personalProfile
  );

  const applyPreset = (p: number, c: number, f: number) => {
    const kcal = Math.max(1000, draft.goals.calories || 2000);
    setDraft({
      ...draft,
      goals: {
        calories: kcal,
        protein_g: Math.round((kcal * p) / 4),
        carbs_g: Math.round((kcal * c) / 4),
        fat_g: Math.round((kcal * f) / 9),
      },
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings(draft);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(meals, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `macrolens-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
            Goals & AI Engine
          </h2>
          <p className="text-sm text-stone-500">
            Configure daily nutrition targets, Gemini model settings, and local
            data.
          </p>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-2xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-800 transition-colors"
        >
          {savedNotice ? (
            <>
              <Check className="h-4 w-4" />
              Saved!
            </>
          ) : (
            "Save Settings"
          )}
        </button>
      </div>

      {/* Daily Targets Card */}
      <div className="rounded-3xl border border-[#E5E2D9] bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-stone-900">
            Daily Nutrition Targets
          </h3>
          <span className="font-mono text-xs text-stone-500 tabular-nums">
            Macros sum to <strong>{macroKcal} kcal</strong>
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {(
            [
              ["calories", "Calories (kcal)"],
              ["protein_g", "Protein (g)"],
              ["carbs_g", "Carbs (g)"],
              ["fat_g", "Fat (g)"],
            ] as const
          ).map(([field, label]) => (
            <label key={field} className="block space-y-1.5">
              <span className="text-xs font-semibold text-stone-600">
                {label}
              </span>
              <input
                type="number"
                min="0"
                value={draft.goals[field]}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    goals: {
                      ...draft.goals,
                      [field]: Math.max(0, Number(e.target.value) || 0),
                    },
                  })
                }
                className="w-full rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2 font-mono text-base font-bold text-stone-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
            </label>
          ))}
        </div>

        <div className="space-y-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
            Auto-Split Macros from Calorie Goal
          </span>
          <div className="flex flex-wrap gap-2">
            {MACRO_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPreset(preset.p, preset.c, preset.f)}
                className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:border-emerald-600 hover:bg-emerald-50 hover:text-emerald-800 transition-colors"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Personal Kitchen & Defaults Card */}
      <div className="rounded-3xl border border-[#E5E2D9] bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 rounded-xl bg-emerald-50 p-2 text-emerald-700">
              <ChefHat className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-stone-900">
                My Kitchen &amp; Personal Defaults
              </h3>
              <p className="text-xs text-stone-500">
                Injected into Gemini automatically so it knows your usual milk,
                cooking oils, and staples—cutting down guesses and follow-up
                questions.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-stone-700">
              Usual Milk / Creamer
            </span>
            <input
              type="text"
              value={draft.personalProfile.usualMilk}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  personalProfile: {
                    ...draft.personalProfile,
                    usualMilk: e.target.value,
                  },
                })
              }
              placeholder="e.g. unsweetened oat milk, 2% milk, black coffee"
              className="w-full rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-stone-700">
              Usual Cooking Oil / Fat
            </span>
            <input
              type="text"
              value={draft.personalProfile.usualCookingFat}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  personalProfile: {
                    ...draft.personalProfile,
                    usualCookingFat: e.target.value,
                  },
                })
              }
              placeholder="e.g. avocado oil spray, 1 tsp olive oil, butter"
              className="w-full rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-stone-700">
              Usual Sweetener / Syrup
            </span>
            <input
              type="text"
              value={draft.personalProfile.usualSweetener}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  personalProfile: {
                    ...draft.personalProfile,
                    usualSweetener: e.target.value,
                  },
                })
              }
              placeholder="e.g. none / unsweetened, sugar-free vanilla"
              className="w-full rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-stone-700">
              Typical Portion / Dining Habits
            </span>
            <input
              type="text"
              value={draft.personalProfile.typicalPortionStyle}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  personalProfile: {
                    ...draft.personalProfile,
                    typicalPortionStyle: e.target.value,
                  },
                })
              }
              placeholder="e.g. dressing on side, lean cuts, light rice"
              className="w-full rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </label>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-stone-700">
            Extra Kitchen &amp; Brand Notes
          </span>
          <textarea
            rows={2}
            value={draft.personalProfile.customNotes}
            onChange={(e) =>
              setDraft({
                ...draft,
                personalProfile: {
                  ...draft.personalProfile,
                  customNotes: e.target.value,
                },
              })
            }
            placeholder="e.g. My home bowls are ~18cm diameter; protein powder is 1 scoop = 130 kcal / 25g protein; sourdough slices are ~55g."
            className="w-full resize-none rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
          />
        </label>

        {formattedProfilePreview && (
          <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-3.5 space-y-1">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-emerald-800">
              Active Context Sent With Home Meal Photos
            </span>
            <pre className="whitespace-pre-wrap font-mono text-[11px] text-stone-700 leading-relaxed">
              {formattedProfilePreview}
            </pre>
          </div>
        )}
      </div>

      {/* Gemini Vision Engine Card */}
      <div className="rounded-3xl border border-[#E5E2D9] bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-700" />
            <h3 className="text-base font-bold text-stone-900">
              Google Gemini Vision Engine
            </h3>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
              draft.customApiKey?.trim()
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-amber-200 bg-amber-50 text-amber-800"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {draft.customApiKey?.trim()
              ? "API key saved on this device"
              : "Demo Mode — add API key for live vision"}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-stone-600">
              Gemini Model
            </span>
            <select
              value={draft.preferredModel}
              onChange={(e) =>
                setDraft({ ...draft, preferredModel: e.target.value })
              }
              className="w-full rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2.5 text-sm font-medium text-stone-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
            >
              {GEMINI_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-stone-600">
              <KeyRound className="h-3.5 w-3.5" />
              Gemini API Key (Device-Local Only)
            </span>
            <input
              type="password"
              value={draft.customApiKey ?? ""}
              onChange={(e) =>
                setDraft({ ...draft, customApiKey: e.target.value })
              }
              placeholder="AIza..."
              className="w-full rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2.5 font-mono text-xs text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
            <p className="text-[11px] text-stone-500">
              Stored privately in your browser only—never uploaded to GitHub.{" "}
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-emerald-700 underline hover:text-emerald-800"
              >
                Get a free Gemini key →
              </a>
            </p>
          </label>
        </div>

        <label className="flex items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-stone-50/60 p-4 cursor-pointer">
          <div>
            <span className="block text-sm font-semibold text-stone-900">
              Force Demo Simulator Mode
            </span>
            <span className="text-xs text-stone-500">
              Test the full UI, clarifying follow-ups, and portion scaling
              without consuming API calls.
            </span>
          </div>
          <input
            type="checkbox"
            checked={draft.forceDemoMode}
            onChange={(e) =>
              setDraft({ ...draft, forceDemoMode: e.target.checked })
            }
            className="h-5 w-5 accent-emerald-700 rounded cursor-pointer"
          />
        </label>
      </div>

      {/* Data Management Card */}
      <div className="rounded-3xl border border-[#E5E2D9] bg-white p-5 sm:p-6 space-y-4">
        <div>
          <h3 className="text-base font-bold text-stone-900">
            Local Storage & Export
          </h3>
          <p className="text-xs text-stone-500">
            Meals and compressed thumbnails are saved privately in your
            browser&apos;s IndexedDB ({meals.length} meal
            {meals.length === 1 ? "" : "s"} stored).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportJson}
            disabled={meals.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50 disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            Export Meals JSON
          </button>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              disabled={meals.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear All Logged Meals
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-rose-700">
                Delete all {meals.length} meals?
              </span>
              <button
                type="button"
                onClick={async () => {
                  await onClearAllMeals();
                  setConfirmClear(false);
                }}
                className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
              >
                Confirm Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-600"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </form>
  );
}
