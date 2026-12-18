"use client";

import {
  AlertCircle,
  Calculator,
  Check,
  Edit3,
  Scale,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";
import {
  checkMacroCalorieAlignment,
  round1,
  roundCal,
  scaleItemByFactor,
  scaleItemToAmount,
} from "@/lib/nutrition-math";
import {
  CONFIDENCE_LEVELS,
  FOOD_CATEGORIES,
  PORTION_UNITS,
  type ConfidenceLevel,
  type FoodCategory,
  type NutritionItem,
  type PortionUnit,
} from "@/lib/nutrition-schema";
import { CategoryBadge, ConfidenceBadge } from "./ConfidenceBadge";

interface ItemCardProps {
  item: NutritionItem;
  onChange: (updated: NutritionItem) => void;
  onDelete: () => void;
}

const QUICK_MULTIPLIERS = [0.5, 0.75, 1.25, 1.5, 2];

export function ItemCard({ item, onChange, onDelete }: ItemCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [showScaler, setShowScaler] = useState(false);
  const [draft, setDraft] = useState<NutritionItem>(item);
  const [customAmountInput, setCustomAmountInput] = useState<string>(
    String(item.estimated_portion.amount)
  );

  const alignment = checkMacroCalorieAlignment(item.macros);

  const openEditor = () => {
    setDraft(JSON.parse(JSON.stringify(item)));
    setIsEditing(true);
    setShowScaler(false);
  };

  const handleSaveEdit = () => {
    const cleaned: NutritionItem = {
      ...draft,
      name: draft.name.trim() || item.name,
      estimated_portion: {
        ...draft.estimated_portion,
        amount: round1(Math.max(0, Number(draft.estimated_portion.amount) || 0)),
        display_text:
          draft.estimated_portion.display_text.trim() ||
          `${draft.estimated_portion.amount} ${draft.estimated_portion.unit}`,
      },
      macros: {
        calories: roundCal(Math.max(0, Number(draft.macros.calories) || 0)),
        protein_g: round1(Math.max(0, Number(draft.macros.protein_g) || 0)),
        carbs_g: round1(Math.max(0, Number(draft.macros.carbs_g) || 0)),
        fat_g: round1(Math.max(0, Number(draft.macros.fat_g) || 0)),
        ...(typeof draft.macros.fiber_g === "number"
          ? { fiber_g: round1(Math.max(0, draft.macros.fiber_g)) }
          : {}),
        ...(typeof draft.macros.sugar_g === "number"
          ? { sugar_g: round1(Math.max(0, draft.macros.sugar_g)) }
          : {}),
      },
      notes_and_assumptions: draft.notes_and_assumptions?.trim() || undefined,
    };
    onChange(cleaned);
    setCustomAmountInput(String(cleaned.estimated_portion.amount));
    setIsEditing(false);
  };

  const handleSyncCaloriesFromMacros = () => {
    const kcal = roundCal(
      draft.macros.protein_g * 4 +
        draft.macros.carbs_g * 4 +
        draft.macros.fat_g * 9
    );
    setDraft((prev) => ({
      ...prev,
      macros: {
        ...prev.macros,
        calories: kcal,
      },
    }));
  };

  const handleQuickScale = (factor: number) => {
    const scaled = scaleItemByFactor(item, factor);
    onChange(scaled);
    setCustomAmountInput(String(scaled.estimated_portion.amount));
  };

  const handleApplyCustomAmount = () => {
    const parsed = Number(customAmountInput);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    const scaled = scaleItemToAmount(item, parsed);
    onChange(scaled);
    setCustomAmountInput(String(scaled.estimated_portion.amount));
  };

  if (isEditing) {
    return (
      <div className="rounded-2xl border-2 border-emerald-600/30 bg-white p-4 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
            Edit Component
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-medium text-stone-600 hover:bg-stone-50"
            >
              <X className="h-3.5 w-3.5" />
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveEdit}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <Check className="h-3.5 w-3.5" />
              Save
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-stone-500">
              Item Name
            </span>
            <input
              type="text"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              className="w-full rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2 text-sm font-medium text-stone-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-stone-500">
                Category
              </span>
              <select
                value={draft.category}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    category: e.target.value as FoodCategory,
                  })
                }
                className="w-full rounded-xl border border-stone-200 bg-stone-50/70 px-2.5 py-2 text-xs font-medium text-stone-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
              >
                {FOOD_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-stone-500">
                Confidence
              </span>
              <select
                value={draft.confidence}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    confidence: e.target.value as ConfidenceLevel,
                  })
                }
                className="w-full rounded-xl border border-stone-200 bg-stone-50/70 px-2.5 py-2 text-xs font-medium text-stone-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
              >
                {CONFIDENCE_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Portion controls */}
        <div className="grid grid-cols-3 gap-2">
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-stone-500">
              Amount
            </span>
            <input
              type="number"
              step="0.5"
              min="0"
              value={draft.estimated_portion.amount}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  estimated_portion: {
                    ...draft.estimated_portion,
                    amount: Number(e.target.value),
                  },
                })
              }
              className="w-full rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-1.5 font-mono text-sm text-stone-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-stone-500">Unit</span>
            <select
              value={draft.estimated_portion.unit}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  estimated_portion: {
                    ...draft.estimated_portion,
                    unit: e.target.value as PortionUnit,
                  },
                })
              }
              className="w-full rounded-xl border border-stone-200 bg-stone-50/70 px-2.5 py-1.5 text-sm text-stone-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
            >
              {PORTION_UNITS.map((unit) => (
                <option key={unit} value={unit}>
                  {unit}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-stone-500">
              Display Label
            </span>
            <input
              type="text"
              value={draft.estimated_portion.display_text}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  estimated_portion: {
                    ...draft.estimated_portion,
                    display_text: e.target.value,
                  },
                })
              }
              className="w-full rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-1.5 text-xs text-stone-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </label>
        </div>

        {/* Macros Grid */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
              Macros & Calories
            </span>
            <button
              type="button"
              onClick={handleSyncCaloriesFromMacros}
              className="inline-flex items-center gap-1 rounded-lg bg-stone-100 px-2 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-200 transition-colors"
              title="Set calories to 4×protein + 4×carbs + 9×fat"
            >
              <Calculator className="h-3 w-3" />
              Sync kcal (4/4/9)
            </button>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {(
              [
                ["calories", "Calories", "kcal"],
                ["protein_g", "Protein", "g"],
                ["carbs_g", "Carbs", "g"],
                ["fat_g", "Fat", "g"],
                ["fiber_g", "Fiber", "g"],
                ["sugar_g", "Sugar", "g"],
              ] as const
            ).map(([field, label]) => (
              <label key={field} className="block space-y-1">
                <span className="text-[11px] font-medium text-stone-500">
                  {label}
                </span>
                <input
                  type="number"
                  step={field === "calories" ? "1" : "0.1"}
                  min="0"
                  value={draft.macros[field] ?? ""}
                  placeholder="—"
                  onChange={(e) => {
                    const val = e.target.value;
                    setDraft({
                      ...draft,
                      macros: {
                        ...draft.macros,
                        [field]:
                          val === "" &&
                          (field === "fiber_g" || field === "sugar_g")
                            ? undefined
                            : Number(val),
                      },
                    });
                  }}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50/70 px-2.5 py-1.5 font-mono text-sm text-stone-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
              </label>
            ))}
          </div>
        </div>

        <label className="block space-y-1">
          <span className="text-[11px] font-medium text-stone-500">
            Notes & Assumptions
          </span>
          <input
            type="text"
            value={draft.notes_and_assumptions ?? ""}
            onChange={(e) =>
              setDraft({ ...draft, notes_and_assumptions: e.target.value })
            }
            placeholder="Hidden ingredients, cooking method, or visual caveats..."
            className="w-full rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2 text-xs text-stone-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
          />
        </label>
      </div>
    );
  }

  return (
    <div className="group rounded-2xl border border-[#E5E2D9] bg-white p-4 transition-all hover:border-stone-300">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="font-semibold text-stone-900 capitalize leading-snug">
              {item.name}
            </h4>
            <ConfidenceBadge level={item.confidence} compact />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
            <CategoryBadge category={item.category} />
            <span className="font-medium text-stone-700">
              {item.estimated_portion.display_text}
            </span>
            <span className="font-mono text-[11px] text-stone-400 tabular-nums">
              ({item.estimated_portion.amount} {item.estimated_portion.unit})
            </span>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1">
          <div className="font-mono text-lg font-bold text-stone-900 tabular-nums">
            {item.macros.calories}
            <span className="ml-0.5 text-xs font-medium text-stone-400">
              kcal
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setCustomAmountInput(String(item.estimated_portion.amount));
                setShowScaler((prev) => !prev);
              }}
              className={`rounded-lg p-1.5 text-xs transition-colors ${
                showScaler
                  ? "bg-emerald-50 text-emerald-700"
                  : "text-stone-400 hover:bg-stone-100 hover:text-stone-700"
              }`}
              title="Scale portion size"
            >
              <Scale className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={openEditor}
              className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 transition-colors"
              title="Edit item details"
            >
              <Edit3 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
              title="Remove item"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Macro pills */}
      <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-xs tabular-nums">
        <span className="rounded-lg bg-blue-50 px-2 py-0.5 font-medium text-blue-700">
          P {item.macros.protein_g}g
        </span>
        <span className="rounded-lg bg-amber-50 px-2 py-0.5 font-medium text-amber-800">
          C {item.macros.carbs_g}g
        </span>
        <span className="rounded-lg bg-rose-50 px-2 py-0.5 font-medium text-rose-700">
          F {item.macros.fat_g}g
        </span>
        {typeof item.macros.fiber_g === "number" && (
          <span className="rounded-lg bg-stone-100 px-2 py-0.5 text-stone-600">
            Fiber {item.macros.fiber_g}g
          </span>
        )}
        {typeof item.macros.sugar_g === "number" && (
          <span className="rounded-lg bg-stone-100 px-2 py-0.5 text-stone-600">
            Sugar {item.macros.sugar_g}g
          </span>
        )}
        {!alignment.aligned && (
          <span
            className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-0.5 text-[11px] text-amber-700"
            title={`4/4/9 macro sum is ~${alignment.fromMacros} kcal`}
          >
            <AlertCircle className="h-3 w-3" />
            ~{alignment.fromMacros} kcal by macros
          </span>
        )}
      </div>

      {/* Notes & assumptions (Rule 3 / Rule 4 transparency) */}
      {item.notes_and_assumptions && (
        <div className="mt-3 flex items-start gap-2 rounded-xl bg-[#FAF8F3] border border-[#EDE8DC] px-3 py-2 text-xs text-stone-600">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
          <span>{item.notes_and_assumptions}</span>
        </div>
      )}

      {/* Quick Portion Scaler */}
      {showScaler && (
        <div className="mt-3 rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
              Quick Portion Scale (Auto-Recalculates Macros)
            </span>
            <div className="flex flex-wrap items-center gap-1">
              {QUICK_MULTIPLIERS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleQuickScale(m)}
                  className="rounded-lg border border-emerald-200 bg-white px-2 py-0.5 font-mono text-xs font-semibold text-emerald-800 hover:bg-emerald-600 hover:text-white transition-colors"
                >
                  {m}×
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-stone-600">Exact amount:</span>
            <input
              type="number"
              step="1"
              min="0"
              value={customAmountInput}
              onChange={(e) => setCustomAmountInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleApplyCustomAmount();
              }}
              className="w-24 rounded-lg border border-stone-200 bg-white px-2.5 py-1 font-mono text-xs text-stone-900 focus:border-emerald-600 focus:outline-none"
            />
            <span className="text-xs font-medium text-stone-500">
              {item.estimated_portion.unit}
            </span>
            <button
              type="button"
              onClick={handleApplyCustomAmount}
              className="rounded-lg bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              Apply
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
