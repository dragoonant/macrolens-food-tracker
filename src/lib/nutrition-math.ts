import type {
  ItemMacros,
  LoggedMeal,
  NutritionAnalysis,
  NutritionItem,
  NutritionTotals,
} from "./nutrition-schema";

export function round1(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.round(value * 10) / 10;
}

export function roundCal(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.round(value);
}

/**
 * Guarantees Rule 5: totals strictly equals the sum of all items' calories & macros.
 */
export function recalculateTotals(items: NutritionItem[]): NutritionTotals {
  let calories = 0;
  let protein_g = 0;
  let carbs_g = 0;
  let fat_g = 0;

  for (const item of items) {
    calories += item.macros.calories;
    protein_g += item.macros.protein_g;
    carbs_g += item.macros.carbs_g;
    fat_g += item.macros.fat_g;
  }

  return {
    calories: roundCal(calories),
    protein_g: round1(protein_g),
    carbs_g: round1(carbs_g),
    fat_g: round1(fat_g),
  };
}

/**
 * Estimates calories from macros using the Atwater 4-4-9 factors
 * and checks consistency with reported calories.
 */
export function checkMacroCalorieAlignment(macros: {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}): {
  fromMacros: number;
  diff: number;
  diffPercent: number;
  aligned: boolean;
} {
  const fromMacros = roundCal(
    macros.protein_g * 4 + macros.carbs_g * 4 + macros.fat_g * 9
  );
  const diff = Math.abs(roundCal(macros.calories) - fromMacros);
  const base = Math.max(macros.calories, fromMacros, 1);
  const diffPercent = Math.round((diff / base) * 100);
  // Allow natural variation (fiber, alcohol, rounding) up to ~15% or 25 kcal
  const aligned = diff <= 25 || diffPercent <= 15;
  return { fromMacros, diff, diffPercent, aligned };
}

/**
 * Normalizes an analysis object: rounds item values cleanly and enforces exact totals sum.
 */
export function normalizeAnalysis(
  analysis: NutritionAnalysis
): NutritionAnalysis {
  const normalizedItems: NutritionItem[] = analysis.items.map((item) => {
    const macros: ItemMacros = {
      calories: roundCal(item.macros.calories),
      protein_g: round1(item.macros.protein_g),
      carbs_g: round1(item.macros.carbs_g),
      fat_g: round1(item.macros.fat_g),
    };
    if (typeof item.macros.fiber_g === "number") {
      macros.fiber_g = round1(item.macros.fiber_g);
    }
    if (typeof item.macros.sugar_g === "number") {
      macros.sugar_g = round1(item.macros.sugar_g);
    }
    return {
      ...item,
      estimated_portion: {
        ...item.estimated_portion,
        amount: round1(item.estimated_portion.amount),
      },
      macros,
    };
  });

  return {
    ...analysis,
    items: normalizedItems,
    totals: recalculateTotals(normalizedItems),
    clarifying_questions: analysis.clarifying_questions
      .map((q) => q.trim())
      .filter((q) => q.length > 0)
      .slice(0, 3),
  };
}

/**
 * Scales an item's portion amount and all its macros proportionally by a factor.
 */
export function scaleItemByFactor(
  item: NutritionItem,
  factor: number
): NutritionItem {
  const safeFactor = Number.isFinite(factor) && factor >= 0 ? factor : 1;
  const newAmount = round1(item.estimated_portion.amount * safeFactor);

  const scaledMacros: ItemMacros = {
    calories: roundCal(item.macros.calories * safeFactor),
    protein_g: round1(item.macros.protein_g * safeFactor),
    carbs_g: round1(item.macros.carbs_g * safeFactor),
    fat_g: round1(item.macros.fat_g * safeFactor),
  };
  if (typeof item.macros.fiber_g === "number") {
    scaledMacros.fiber_g = round1(item.macros.fiber_g * safeFactor);
  }
  if (typeof item.macros.sugar_g === "number") {
    scaledMacros.sugar_g = round1(item.macros.sugar_g * safeFactor);
  }

  return {
    ...item,
    estimated_portion: {
      ...item.estimated_portion,
      amount: newAmount,
      display_text: formatUpdatedDisplayText(
        item.estimated_portion.display_text,
        newAmount,
        item.estimated_portion.unit
      ),
    },
    macros: scaledMacros,
  };
}

/**
 * Scales an item to a new numeric amount, proportionally adjusting macros.
 */
export function scaleItemToAmount(
  item: NutritionItem,
  newAmount: number
): NutritionItem {
  const prevAmount = item.estimated_portion.amount;
  if (prevAmount <= 0 || !Number.isFinite(newAmount) || newAmount < 0) {
    return {
      ...item,
      estimated_portion: {
        ...item.estimated_portion,
        amount: round1(Math.max(0, newAmount)),
      },
    };
  }
  const factor = newAmount / prevAmount;
  return scaleItemByFactor(item, factor);
}

function formatUpdatedDisplayText(
  prevDisplay: string,
  newAmount: number,
  unit: string
): string {
  const unitLabel = unit === "fl_oz" ? "fl oz" : unit;
  // If display_text has a parenthetical like "(~150g)", update that cleanly; otherwise show amount + unit
  const parenRegex = /\(~?\d+(?:\.\d+)?\s*(?:g|ml|oz|fl oz|fl_oz|cup|tbsp|tsp|piece)\)/i;
  if (parenRegex.test(prevDisplay)) {
    return prevDisplay.replace(parenRegex, `(~${newAmount}${unitLabel === "g" || unitLabel === "ml" ? "" : " "}${unitLabel})`);
  }
  return `${newAmount} ${unitLabel}`;
}

export interface DailyNutritionSummary {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  sugar_g: number;
  mealCount: number;
}

export function summarizeMeals(meals: LoggedMeal[]): DailyNutritionSummary {
  let calories = 0;
  let protein_g = 0;
  let carbs_g = 0;
  let fat_g = 0;
  let fiber_g = 0;
  let sugar_g = 0;

  for (const meal of meals) {
    calories += meal.analysis.totals.calories;
    protein_g += meal.analysis.totals.protein_g;
    carbs_g += meal.analysis.totals.carbs_g;
    fat_g += meal.analysis.totals.fat_g;
    for (const item of meal.analysis.items) {
      fiber_g += item.macros.fiber_g ?? 0;
      sugar_g += item.macros.sugar_g ?? 0;
    }
  }

  return {
    calories: roundCal(calories),
    protein_g: round1(protein_g),
    carbs_g: round1(carbs_g),
    fat_g: round1(fat_g),
    fiber_g: round1(fiber_g),
    sugar_g: round1(sugar_g),
    mealCount: meals.length,
  };
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  return getLocalDateKey(dt);
}

export function formatReadableDate(dateKey: string): string {
  const today = getLocalDateKey();
  if (dateKey === today) return "Today";
  if (dateKey === shiftDateKey(today, -1)) return "Yesterday";
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function suggestMealSlot(date: Date = new Date()): "breakfast" | "lunch" | "dinner" | "snack" {
  const hour = date.getHours();
  if (hour >= 5 && hour < 11) return "breakfast";
  if (hour >= 11 && hour < 15) return "lunch";
  if (hour >= 17 && hour < 22) return "dinner";
  return "snack";
}
