import { z } from "zod";

export const CONFIDENCE_LEVELS = ["low", "medium", "high"] as const;
export type ConfidenceLevel = (typeof CONFIDENCE_LEVELS)[number];

export const FOOD_CATEGORIES = [
  "solid_food",
  "beverage",
  "sauce_or_dressing",
  "cooking_fat",
  "condiment",
] as const;
export type FoodCategory = (typeof FOOD_CATEGORIES)[number];

export const PORTION_UNITS = [
  "g",
  "ml",
  "oz",
  "fl_oz",
  "cup",
  "tbsp",
  "tsp",
  "piece",
] as const;
export type PortionUnit = (typeof PORTION_UNITS)[number];

export const MEAL_SLOTS = ["breakfast", "lunch", "dinner", "snack"] as const;
export type MealSlot = (typeof MEAL_SLOTS)[number];

export const EstimatedPortionSchema = z.object({
  amount: z.number().min(0),
  unit: z.enum(PORTION_UNITS),
  display_text: z.string().min(1),
});

export const ItemMacrosSchema = z.object({
  calories: z.number().min(0),
  protein_g: z.number().min(0),
  carbs_g: z.number().min(0),
  fat_g: z.number().min(0),
  fiber_g: z.number().min(0).optional(),
  sugar_g: z.number().min(0).optional(),
});

export const NutritionItemSchema = z.object({
  name: z.string().min(1),
  category: z.enum(FOOD_CATEGORIES),
  estimated_portion: EstimatedPortionSchema,
  macros: ItemMacrosSchema,
  confidence: z.enum(CONFIDENCE_LEVELS),
  notes_and_assumptions: z.string().optional(),
});

export const NutritionTotalsSchema = z.object({
  calories: z.number().min(0),
  protein_g: z.number().min(0),
  carbs_g: z.number().min(0),
  fat_g: z.number().min(0),
});

export const NutritionAnalysisSchema = z.object({
  meal_title: z.string().min(1),
  overall_confidence: z.enum(CONFIDENCE_LEVELS),
  items: z.array(NutritionItemSchema),
  totals: NutritionTotalsSchema,
  clarifying_questions: z.array(z.string()),
});

export type EstimatedPortion = z.infer<typeof EstimatedPortionSchema>;
export type ItemMacros = z.infer<typeof ItemMacrosSchema>;
export type NutritionItem = z.infer<typeof NutritionItemSchema>;
export type NutritionTotals = z.infer<typeof NutritionTotalsSchema>;
export type NutritionAnalysis = z.infer<typeof NutritionAnalysisSchema>;

export interface ClarifyingQA {
  question: string;
  answer: string;
}

export interface LoggedMeal {
  id: string;
  loggedAt: string; // ISO string
  dateKey: string; // YYYY-MM-DD in local time
  mealSlot: MealSlot;
  imageDataUrl?: string;
  userNote?: string;
  clarifyingHistory?: ClarifyingQA[];
  analysis: NutritionAnalysis;
  source: "gemini" | "demo" | "manual";
  modelUsed?: string;
}

export interface DailyGoals {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

export interface PersonalKitchenProfile {
  usualMilk: string;
  usualCookingFat: string;
  usualSweetener: string;
  typicalPortionStyle: string;
  customNotes: string;
}

export interface SavedMealTemplate {
  id: string;
  name: string;
  defaultSlot: MealSlot;
  imageDataUrl?: string;
  userNote?: string;
  analysis: NutritionAnalysis;
  createdAt: string;
  lastUsedAt?: string;
  useCount: number;
}

export interface AppSettings {
  goals: DailyGoals;
  preferredModel: string;
  forceDemoMode: boolean;
  customApiKey?: string;
  personalProfile: PersonalKitchenProfile;
}

export const DEFAULT_GOALS: DailyGoals = {
  calories: 2100,
  protein_g: 150,
  carbs_g: 210,
  fat_g: 70,
};

export const DEFAULT_PERSONAL_PROFILE: PersonalKitchenProfile = {
  usualMilk: "",
  usualCookingFat: "",
  usualSweetener: "",
  typicalPortionStyle: "",
  customNotes: "",
};

export const DEFAULT_SETTINGS: AppSettings = {
  goals: DEFAULT_GOALS,
  preferredModel: "gemini-2.5-flash",
  forceDemoMode: false,
  customApiKey: "",
  personalProfile: DEFAULT_PERSONAL_PROFILE,
};

/**
 * Exact JSON Schema passed to Gemini Structured Outputs (`responseJsonSchema`).
 * Matches the user-provided precision nutrition schema verbatim.
 */
export const NUTRITION_ANALYSIS_JSON_SCHEMA = {
  type: "object",
  properties: {
    meal_title: {
      type: "string",
      description:
        "Short human-readable name for the meal, e.g. 'Grilled Salmon Bowl with Iced Latte'.",
    },
    overall_confidence: {
      type: "string",
      enum: ["low", "medium", "high"],
      description:
        "Overall confidence in the identification and portion estimates.",
    },
    items: {
      type: "array",
      description: "Individual food and drink components visible in the photo.",
      items: {
        type: "object",
        properties: {
          name: {
            type: "string",
            description:
              "Specific food or beverage name, e.g. 'cooked white rice' or 'iced oat milk latte'.",
          },
          category: {
            type: "string",
            enum: [
              "solid_food",
              "beverage",
              "sauce_or_dressing",
              "cooking_fat",
              "condiment",
            ],
          },
          estimated_portion: {
            type: "object",
            properties: {
              amount: {
                type: "number",
                description: "Numeric estimate of quantity.",
              },
              unit: {
                type: "string",
                enum: ["g", "ml", "oz", "fl_oz", "cup", "tbsp", "tsp", "piece"],
              },
              display_text: {
                type: "string",
                description:
                  "Human-friendly portion, e.g. '1 medium fillet (~150g)' or '12 fl oz cup'.",
              },
            },
            required: ["amount", "unit", "display_text"],
          },
          macros: {
            type: "object",
            properties: {
              calories: { type: "number" },
              protein_g: { type: "number" },
              carbs_g: { type: "number" },
              fat_g: { type: "number" },
              fiber_g: { type: "number" },
              sugar_g: { type: "number" },
            },
            required: ["calories", "protein_g", "carbs_g", "fat_g"],
          },
          confidence: {
            type: "string",
            enum: ["low", "medium", "high"],
          },
          notes_and_assumptions: {
            type: "string",
            description:
              "Hidden ingredients or visual caveats, e.g. 'Assumes light olive oil used for grilling'.",
          },
        },
        required: [
          "name",
          "category",
          "estimated_portion",
          "macros",
          "confidence",
        ],
      },
    },
    totals: {
      type: "object",
      properties: {
        calories: { type: "number" },
        protein_g: { type: "number" },
        carbs_g: { type: "number" },
        fat_g: { type: "number" },
      },
      required: ["calories", "protein_g", "carbs_g", "fat_g"],
    },
    clarifying_questions: {
      type: "array",
      items: { type: "string" },
      description:
        "1-3 brief questions that would meaningfully improve accuracy, e.g. 'Is the milk whole, skim, or oat?'",
    },
  },
  required: [
    "meal_title",
    "overall_confidence",
    "items",
    "totals",
    "clarifying_questions",
  ],
} as const;
