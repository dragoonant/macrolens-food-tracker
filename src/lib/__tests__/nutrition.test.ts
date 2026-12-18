import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEMO_PRESETS,
  runDemoInitialAnalysis,
  runDemoRefinement,
} from "../demo-meals";
import {
  checkMacroCalorieAlignment,
  normalizeAnalysis,
  recalculateTotals,
  scaleItemByFactor,
  scaleItemToAmount,
} from "../nutrition-math";
import {
  buildInitialAnalysisPrompt,
  formatPersonalProfileContext,
  hasPersonalProfileDefaults,
} from "../nutrition-prompt";
import {
  NUTRITION_ANALYSIS_JSON_SCHEMA,
  NutritionAnalysisSchema,
} from "../nutrition-schema";

describe("Precision Nutrition Schema & Rules", () => {
  it("validates all demo presets strictly against NutritionAnalysisSchema and Rule 5 math", () => {
    for (const preset of DEMO_PRESETS) {
      const parsed = NutritionAnalysisSchema.safeParse(preset.analysis);
      assert.equal(
        parsed.success,
        true,
        `Preset ${preset.id} should pass schema validation`
      );
      const recomputed = recalculateTotals(preset.analysis.items);
      assert.deepEqual(
        preset.analysis.totals,
        recomputed,
        `Preset ${preset.id} totals must equal exact sum of items`
      );
    }
  });

  it("enforces Rule 8 for non-food photo preset", () => {
    const nonFood = runDemoInitialAnalysis("non-food");
    assert.equal(nonFood.items.length, 0);
    assert.deepEqual(nonFood.totals, {
      calories: 0,
      protein_g: 0,
      carbs_g: 0,
      fat_g: 0,
    });
    assert.equal(nonFood.overall_confidence, "low");
    assert.ok(nonFood.clarifying_questions.length >= 1);
  });

  it("recalculates totals strictly via normalizeAnalysis even if raw totals are off", () => {
    const base = runDemoInitialAnalysis("avocado-toast");
    const drifted = {
      ...base,
      totals: { calories: 9999, protein_g: 0, carbs_g: 0, fat_g: 0 },
    };
    const fixed = normalizeAnalysis(drifted);
    assert.equal(fixed.totals.calories, base.totals.calories);
    assert.equal(fixed.totals.protein_g, base.totals.protein_g);
  });

  it("scales portion amount and macros proportionally", () => {
    const base = runDemoInitialAnalysis("salmon-bowl");
    const salmon = base.items[0];
    const half = scaleItemByFactor(salmon, 0.5);
    assert.equal(half.estimated_portion.amount, 75);
    assert.equal(half.macros.calories, Math.round(salmon.macros.calories * 0.5));
    assert.equal(half.macros.protein_g, Math.round(salmon.macros.protein_g * 5) / 10);

    const exact200 = scaleItemToAmount(salmon, 300);
    assert.equal(exact200.estimated_portion.amount, 300);
    assert.equal(exact200.macros.calories, salmon.macros.calories * 2);
  });

  it("checks Atwater 4-4-9 macro-to-calorie alignment", () => {
    const aligned = checkMacroCalorieAlignment({
      calories: 400,
      protein_g: 30,
      carbs_g: 40,
      fat_g: 13.3,
    });
    assert.equal(aligned.aligned, true);

    const skewed = checkMacroCalorieAlignment({
      calories: 900,
      protein_g: 10,
      carbs_g: 10,
      fat_g: 5,
    });
    assert.equal(skewed.aligned, false);
  });

  it("updates items, totals, confidence, and clears resolved clarifying questions on refinement", () => {
    const initial = runDemoInitialAnalysis("salmon-bowl");
    const refined = runDemoRefinement(initial, [
      {
        question: initial.clarifying_questions[0],
        answer: "Unsweetened oat milk, no syrup",
      },
      {
        question: initial.clarifying_questions[1],
        answer: "Low-fat ponzu / soy-based",
      },
    ]);

    assert.equal(refined.clarifying_questions.length, 0);
    assert.equal(refined.overall_confidence, "high");
    assert.ok(refined.totals.calories < initial.totals.calories);
    assert.deepEqual(refined.totals, recalculateTotals(refined.items));
  });

  it("exports the exact required top-level properties in JSON Schema", () => {
    assert.deepEqual(NUTRITION_ANALYSIS_JSON_SCHEMA.required, [
      "meal_title",
      "overall_confidence",
      "items",
      "totals",
      "clarifying_questions",
    ]);
  });

  it("formats and injects personal kitchen defaults while prioritizing meal notes", () => {
    assert.equal(hasPersonalProfileDefaults({}), false);

    const ctx = formatPersonalProfileContext({
      usualMilk: "unsweetened oat milk",
      usualCookingFat: "avocado oil",
      customNotes: "home bowls are ~18cm",
    });
    assert.ok(ctx.includes("unsweetened oat milk"));
    assert.ok(ctx.includes("avocado oil"));
    assert.ok(ctx.includes("home bowls are ~18cm"));

    const prompt = buildInitialAnalysisPrompt("2 tbsp olive oil", ctx);
    assert.ok(prompt.includes("User's Personal Kitchen Defaults"));
    assert.ok(prompt.includes("2 tbsp olive oil"));
    assert.ok(prompt.includes("Rule 6"));
  });
});
