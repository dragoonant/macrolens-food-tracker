"use client";

import { Bookmark, Edit3, Plus, Trash2 } from "lucide-react";
import type { SavedMealTemplate } from "@/lib/nutrition-schema";

interface SavedFavoritesShelfProps {
  templates: SavedMealTemplate[];
  onQuickLog: (template: SavedMealTemplate) => void;
  onTweakTemplate: (template: SavedMealTemplate) => void;
  onDeleteTemplate: (id: string) => void;
  compact?: boolean;
}

export function SavedFavoritesShelf({
  templates,
  onQuickLog,
  onTweakTemplate,
  onDeleteTemplate,
  compact = false,
}: SavedFavoritesShelfProps) {
  if (templates.length === 0) return null;

  return (
    <div className="rounded-3xl border border-[#E5E2D9] bg-white p-4 space-y-3 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Bookmark className="h-4 w-4 text-emerald-700 fill-emerald-700/15" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-stone-600">
            1-Tap Frequent Meals ({templates.length})
          </h3>
        </div>
        <span className="text-[11px] text-stone-400">
          Tap + to log instantly
        </span>
      </div>

      <div className="flex gap-2.5 overflow-x-auto pb-1 -mx-1 px-1 snap-x">
        {templates.map((tpl) => (
          <div
            key={tpl.id}
            className={`snap-start shrink-0 rounded-2xl border border-stone-200/90 bg-[#FAF9F5] p-3 flex flex-col justify-between gap-2.5 ${
              compact ? "w-56" : "w-64"
            }`}
          >
            <div className="flex items-start gap-2.5">
              {tpl.imageDataUrl && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={tpl.imageDataUrl}
                  alt={tpl.name}
                  className="h-11 w-11 shrink-0 rounded-xl object-cover border border-stone-200/80"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-stone-900">
                  {tpl.name}
                </p>
                <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[11px] tabular-nums text-stone-500">
                  <span className="font-bold text-stone-800">
                    {tpl.analysis.totals.calories} kcal
                  </span>
                  <span>•</span>
                  <span className="text-blue-700">
                    P {tpl.analysis.totals.protein_g}g
                  </span>
                  <span>C {tpl.analysis.totals.carbs_g}g</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onDeleteTemplate(tpl.id)}
                className="rounded-lg p-1 text-stone-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                title="Remove favorite"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onQuickLog(tpl)}
                className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 active:scale-[0.98] transition-all"
              >
                <Plus className="h-3.5 w-3.5" />
                Log Now
              </button>
              <button
                type="button"
                onClick={() => onTweakTemplate(tpl)}
                className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition-colors"
                title="Open in analyzer to tweak portions before logging"
              >
                <Edit3 className="h-3 w-3" />
                Tweak
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
