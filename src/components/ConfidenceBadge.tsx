"use client";

import {
  Coffee,
  Droplets,
  Flame,
  Salad,
  Utensils,
} from "lucide-react";
import type { ConfidenceLevel, FoodCategory } from "@/lib/nutrition-schema";

const CONFIDENCE_STYLES: Record<
  ConfidenceLevel,
  { bg: string; text: string; dot: string; label: string }
> = {
  high: {
    bg: "bg-emerald-50 border-emerald-200/80",
    text: "text-emerald-800",
    dot: "bg-emerald-500",
    label: "High confidence",
  },
  medium: {
    bg: "bg-amber-50 border-amber-200/80",
    text: "text-amber-800",
    dot: "bg-amber-500",
    label: "Medium confidence",
  },
  low: {
    bg: "bg-rose-50 border-rose-200/80",
    text: "text-rose-800",
    dot: "bg-rose-500",
    label: "Low confidence",
  },
};

export function ConfidenceBadge({
  level,
  compact = false,
}: {
  level: ConfidenceLevel;
  compact?: boolean;
}) {
  const style = CONFIDENCE_STYLES[level];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${style.bg} ${style.text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {compact ? level.charAt(0).toUpperCase() + level.slice(1) : style.label}
    </span>
  );
}

const CATEGORY_META: Record<
  FoodCategory,
  { label: string; style: string; Icon: typeof Utensils }
> = {
  solid_food: {
    label: "Solid Food",
    style: "bg-stone-100 text-stone-700 border-stone-200",
    Icon: Utensils,
  },
  beverage: {
    label: "Beverage",
    style: "bg-sky-50 text-sky-700 border-sky-200",
    Icon: Coffee,
  },
  sauce_or_dressing: {
    label: "Sauce / Dressing",
    style: "bg-amber-50 text-amber-800 border-amber-200",
    Icon: Droplets,
  },
  cooking_fat: {
    label: "Cooking Fat",
    style: "bg-orange-50 text-orange-800 border-orange-200",
    Icon: Flame,
  },
  condiment: {
    label: "Condiment",
    style: "bg-lime-50 text-lime-800 border-lime-200",
    Icon: Salad,
  },
};

export function CategoryBadge({ category }: { category: FoodCategory }) {
  const { label, style, Icon } = CATEGORY_META[category];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${style}`}
    >
      <Icon className="h-3 w-3" />
      {label}
    </span>
  );
}
