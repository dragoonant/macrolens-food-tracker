import type {
  ClarifyingQA,
  NutritionAnalysis,
  PersonalKitchenProfile,
} from "./nutrition-schema";

export const NUTRITION_SYSTEM_PROMPT = `You are a precision nutrition analysis engine for a food-tracking app. Analyze the provided meal or beverage photo (and any accompanying user text note) and return strictly valid JSON matching the required schema.

Rules:
1. Decompose the meal: Break mixed plates into individual visible components (proteins, starches, vegetables, sauces/dressings, garnishes, and drinks) rather than returning a single generic entry when components are clearly distinguishable.
2. Estimate portions realistically: Use visual cues such as plate/bowl diameter, utensils, cups, hands, and food density to estimate weight in grams (g) for solids and milliliters (ml) or fluid ounces (fl_oz) for liquids.
3. Account for likely hidden calories: If a food appears glossy, fried, dressed, or creamy, explicitly note your assumption (e.g., cooking oil, butter, or dressing) in \`notes_and_assumptions\` and include it as a separate item when practical.
4. Do not invent precision: Mark \`confidence\` as "low" for ambiguous liquids (e.g., black coffee vs. sweetened latte), deep bowls where depth is hidden, or heavily mixed dishes.
5. Keep math consistent: Ensure \`totals\` equals the sum of all items' \`calories\`, \`protein_g\`, \`carbs_g\`, and \`fat_g\`. Double-check that macros broadly align with calories (~4 kcal/g protein, ~4 kcal/g carbs, ~9 kcal/g fat).
6. Prioritize user notes: If the user supplies text context (e.g., "sugar-free syrup" or "2 tbsp olive oil"), treat it as ground truth over visual guesses.
7. Ask high-leverage follow-ups: Populate \`clarifying_questions\` with 1 to 3 short questions only when an unknown detail would noticeably change calories or macros (e.g., type of milk, dressing on the side, cooking method). Leave it empty if the meal is straightforward.
8. Non-food images: If the image does not contain food or drink, return an empty \`items\` array, zeroed \`totals\`, \`"overall_confidence": "low"\`, and note the issue in \`clarifying_questions\`.`;

export function formatPersonalProfileContext(
  profile?: Partial<PersonalKitchenProfile>
): string {
  if (!profile) return "";
  const lines: string[] = [];
  if (profile.usualMilk?.trim()) {
    lines.push(`- Usual milk/creamer: ${profile.usualMilk.trim()}`);
  }
  if (profile.usualCookingFat?.trim()) {
    lines.push(`- Usual cooking oil/fat: ${profile.usualCookingFat.trim()}`);
  }
  if (profile.usualSweetener?.trim()) {
    lines.push(`- Usual sweetener/syrup: ${profile.usualSweetener.trim()}`);
  }
  if (profile.typicalPortionStyle?.trim()) {
    lines.push(
      `- Typical portion / dining habits: ${profile.typicalPortionStyle.trim()}`
    );
  }
  if (profile.customNotes?.trim()) {
    lines.push(`- Additional kitchen/diet notes: ${profile.customNotes.trim()}`);
  }
  return lines.join("\n");
}

export function hasPersonalProfileDefaults(
  profile?: Partial<PersonalKitchenProfile>
): boolean {
  return formatPersonalProfileContext(profile).length > 0;
}

export function buildInitialAnalysisPrompt(
  userNote?: string,
  personalContext?: string
): string {
  const parts: string[] = [
    "Analyze this meal or beverage photo following all 8 rules strictly. If the photo clearly shows a packaged Nutrition Facts label, read the exact label macros and mark confidence accordingly.",
  ];

  const trimmedProfile = personalContext?.trim();
  if (trimmedProfile) {
    parts.push(
      [
        "User's Personal Kitchen Defaults (use these as helpful priors when visually ambiguous at home, unless contradicted by the photo or the meal-specific note below; note when applied in `notes_and_assumptions`):",
        trimmedProfile,
      ].join("\n")
    );
  }

  const trimmedNote = userNote?.trim();
  if (trimmedNote) {
    parts.push(
      `Meal-specific user note (treat as highest-priority ground truth over visual guesses and defaults per Rule 6): "${trimmedNote}"`
    );
  }

  parts.push("Return strictly valid JSON matching the schema.");
  return parts.join("\n\n");
}

export function buildRefinementPrompt(
  previousAnalysis: NutritionAnalysis,
  originalNote: string | undefined,
  answers: ClarifyingQA[],
  personalContext?: string
): string {
  const formattedQA = answers
    .filter((qa) => qa.answer.trim().length > 0)
    .map(
      (qa, idx) =>
        `${idx + 1}. Q: ${qa.question}\n   User Answer: ${qa.answer.trim()}`
    )
    .join("\n");

  return [
    "Refine your previous nutrition analysis for this photo using the user's answers to your clarifying questions.",
    personalContext?.trim()
      ? `User's Personal Kitchen Defaults:\n${personalContext.trim()}`
      : undefined,
    originalNote?.trim()
      ? `Original user note: "${originalNote.trim()}"`
      : undefined,
    `Previous JSON analysis:\n${JSON.stringify(previousAnalysis, null, 2)}`,
    `User answers to clarifying questions (treat as ground truth per Rule 6):\n${formattedQA}`,
    [
      "Instructions for refinement:",
      "- Update affected items, names, portions, macros, and notes_and_assumptions based on the user's answers.",
      "- Upgrade confidence from 'low' to 'medium' or 'high' where ambiguity was resolved.",
      "- Recalculate `totals` so it strictly equals the sum of all items (Rule 5).",
      "- Remove resolved questions from `clarifying_questions`; leave it empty if no major unknowns remain.",
      "- Return strictly valid JSON matching the required schema.",
    ].join("\n"),
  ]
    .filter(Boolean)
    .join("\n\n");
}
