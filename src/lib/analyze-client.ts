import { GoogleGenAI } from "@google/genai";
import { runDemoInitialAnalysis, runDemoRefinement } from "./demo-meals";
import { normalizeAnalysis } from "./nutrition-math";
import {
  buildInitialAnalysisPrompt,
  buildRefinementPrompt,
  NUTRITION_SYSTEM_PROMPT,
} from "./nutrition-prompt";
import {
  NUTRITION_ANALYSIS_JSON_SCHEMA,
  NutritionAnalysisSchema,
  type ClarifyingQA,
  type NutritionAnalysis,
} from "./nutrition-schema";

export interface AnalyzeMealParams {
  mode: "initial" | "refine";
  imageBase64?: string;
  mimeType?: string;
  userNote?: string;
  personalContext?: string;
  previousAnalysis?: NutritionAnalysis;
  clarifyingAnswers?: ClarifyingQA[];
  model?: string;
  forceDemo?: boolean;
  demoPresetId?: string;
  apiKey?: string;
}

export interface AnalyzeMealResult {
  analysis: NutritionAnalysis;
  source: "gemini" | "demo";
  modelUsed: string;
  note?: string;
}

const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";

export async function analyzeMealClient(
  params: AnalyzeMealParams
): Promise<AnalyzeMealResult> {
  const {
    mode,
    imageBase64,
    mimeType = "image/jpeg",
    userNote,
    personalContext,
    previousAnalysis,
    clarifyingAnswers,
    model,
    forceDemo,
    demoPresetId,
    apiKey,
  } = params;

  const trimmedKey = apiKey?.trim() || "";
  const shouldUseDemo =
    Boolean(forceDemo) || !trimmedKey || Boolean(demoPresetId && !imageBase64);

  if (shouldUseDemo) {
    await new Promise((resolve) => setTimeout(resolve, 380));

    if (mode === "refine" && previousAnalysis && clarifyingAnswers) {
      const refined = runDemoRefinement(previousAnalysis, clarifyingAnswers);
      return {
        analysis: refined,
        source: "demo",
        modelUsed: "demo-simulator",
        note: !trimmedKey
          ? "Demo Mode active — add your Gemini API key in Goals & AI for live photo analysis."
          : undefined,
      };
    }

    const combinedDemoContext = [personalContext, userNote]
      .filter((v) => v && v.trim().length > 0)
      .join(" | ");

    const demoResult = runDemoInitialAnalysis(
      demoPresetId,
      combinedDemoContext || undefined
    );

    return {
      analysis: demoResult,
      source: "demo",
      modelUsed: "demo-simulator",
      note: !trimmedKey
        ? "Demo Mode active — add your Gemini API key in Goals & AI for live photo analysis."
        : undefined,
    };
  }

  if (!imageBase64) {
    throw new Error("Please upload or capture a photo for live Gemini analysis.");
  }

  const selectedModel = model?.trim() || DEFAULT_GEMINI_MODEL;
  const ai = new GoogleGenAI({ apiKey: trimmedKey });

  const userPrompt =
    mode === "refine" && previousAnalysis && clarifyingAnswers
      ? buildRefinementPrompt(
          previousAnalysis,
          userNote,
          clarifyingAnswers,
          personalContext
        )
      : buildInitialAnalysisPrompt(userNote, personalContext);

  const response = await ai.models.generateContent({
    model: selectedModel,
    contents: [
      {
        role: "user",
        parts: [
          {
            inlineData: {
              mimeType,
              data: imageBase64,
            },
          },
          { text: userPrompt },
        ],
      },
    ],
    config: {
      systemInstruction: NUTRITION_SYSTEM_PROMPT,
      responseMimeType: "application/json",
      responseJsonSchema: NUTRITION_ANALYSIS_JSON_SCHEMA,
      temperature: 0.2,
    },
  });

  const rawText = response.text;
  if (!rawText) {
    throw new Error("Gemini returned an empty response. Please try again.");
  }

  let jsonPayload: unknown;
  try {
    jsonPayload = JSON.parse(rawText);
  } catch {
    throw new Error(
      "Gemini returned non-JSON output. Please try again or switch models."
    );
  }

  const validated = NutritionAnalysisSchema.safeParse(jsonPayload);
  if (!validated.success) {
    throw new Error(
      "Gemini response did not match the required nutrition schema. Please retry."
    );
  }

  return {
    analysis: normalizeAnalysis(validated.data),
    source: "gemini",
    modelUsed: selectedModel,
  };
}
