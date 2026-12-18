import { normalizeAnalysis } from "./nutrition-math";
import type {
  ClarifyingQA,
  NutritionAnalysis,
  NutritionItem,
} from "./nutrition-schema";

export interface DemoPreset {
  id: string;
  label: string;
  subtitle: string;
  suggestedNote: string;
  imageSvgDataUrl: string;
  analysis: NutritionAnalysis;
  quickAnswerSuggestions: Record<number, string[]>;
}

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

const SALMON_BOWL_SVG = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480">
  <defs>
    <linearGradient id="bg1" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F5F1E8"/>
      <stop offset="100%" stop-color="#E7E0D2"/>
    </linearGradient>
    <radialGradient id="bowlShadow" cx="50%" cy="55%" r="50%">
      <stop offset="70%" stop-color="#1C1917" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#1C1917" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="640" height="480" fill="url(#bg1)"/>
  <ellipse cx="268" cy="275" rx="185" ry="165" fill="url(#bowlShadow)"/>
  <circle cx="265" cy="250" r="168" fill="#FAFAF9" stroke="#D6D3D1" stroke-width="6"/>
  <circle cx="265" cy="250" r="150" fill="#F5F5F4"/>
  <!-- White rice base -->
  <path d="M125 250 A140 140 0 0 0 405 250 L265 250 Z" fill="#FFFDF7"/>
  <circle cx="185" cy="310" r="36" fill="#FAF7EE"/>
  <circle cx="255" cy="338" r="42" fill="#FFFDF7"/>
  <circle cx="330" cy="312" r="38" fill="#FAF7EE"/>
  <!-- Edamame & greens -->
  <ellipse cx="188" cy="195" rx="48" ry="38" fill="#4D7C0F" opacity="0.88"/>
  <circle cx="168" cy="184" r="11" fill="#84CC16"/>
  <circle cx="192" cy="176" r="10" fill="#A3E635"/>
  <circle cx="206" cy="204" r="11" fill="#84CC16"/>
  <circle cx="174" cy="210" r="9" fill="#65A30D"/>
  <!-- Avocado fan -->
  <path d="M300 138 Q365 152 385 215 Q342 225 305 202 Z" fill="#65A30D"/>
  <path d="M312 150 Q358 164 374 210 Q340 218 312 198 Z" fill="#BEF264"/>
  <!-- Grilled salmon fillet -->
  <rect x="195" y="195" width="142" height="86" rx="22" transform="rotate(-10 266 238)" fill="#F97316"/>
  <rect x="206" y="205" width="120" height="66" rx="16" transform="rotate(-10 266 238)" fill="#FB923C"/>
  <!-- Grill char marks & gloss -->
  <path d="M214 216 L242 266 M246 210 L274 260 M278 205 L306 254" stroke="#9A3412" stroke-width="5" stroke-linecap="round" opacity="0.65"/>
  <ellipse cx="242" cy="218" rx="22" ry="6" transform="rotate(-10 242 218)" fill="#FED7AA" opacity="0.6"/>
  <!-- Sesame dressing drizzle -->
  <path d="M180 280 Q235 256 278 292 T365 270" fill="none" stroke="#D97706" stroke-width="6" stroke-linecap="round" opacity="0.82"/>
  <!-- Iced latte cup -->
  <ellipse cx="524" cy="368" rx="64" ry="18" fill="#1C1917" opacity="0.12"/>
  <path d="M468 184 L482 362 Q524 378 566 362 L580 184 Z" fill="#D6A97A" stroke="#E7E5E4" stroke-width="4"/>
  <path d="M474 244 L482 362 Q524 378 566 362 L574 244 Z" fill="#A67449" opacity="0.72"/>
  <rect x="492" y="204" width="26" height="24" rx="5" fill="#FFFFFF" opacity="0.55" transform="rotate(10 505 216)"/>
  <rect x="528" y="212" width="26" height="24" rx="5" fill="#FFFFFF" opacity="0.5" transform="rotate(-12 541 224)"/>
  <ellipse cx="524" cy="184" rx="56" ry="12" fill="#F5F5F4" stroke="#D6D3D1" stroke-width="3"/>
  <rect x="520" y="96" width="10" height="106" rx="5" fill="#15803D" transform="rotate(8 525 149)"/>
</svg>
`);

const AVOCADO_TOAST_SVG = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480">
  <rect width="640" height="480" fill="#F4F2EC"/>
  <ellipse cx="320" cy="272" rx="220" ry="158" fill="#1C1917" opacity="0.08"/>
  <ellipse cx="320" cy="252" rx="215" ry="152" fill="#FFFFFF" stroke="#E7E5E4" stroke-width="5"/>
  <!-- Sourdough slice -->
  <path d="M168 232 Q178 164 285 162 Q430 160 462 215 Q474 295 430 326 Q285 338 182 316 Q156 286 168 232 Z" fill="#B45309"/>
  <path d="M184 236 Q192 180 285 178 Q418 176 446 222 Q456 286 418 312 Q285 322 194 302 Q174 278 184 236 Z" fill="#FDE68A"/>
  <!-- Mashed avocado -->
  <path d="M198 242 Q218 192 308 192 Q408 192 428 238 Q426 288 386 298 Q278 308 208 286 Z" fill="#65A30D"/>
  <path d="M214 246 Q234 206 312 204 Q396 206 412 242 Q406 278 372 288 Q276 294 222 276 Z" fill="#84CC16"/>
  <!-- Poached eggs -->
  <ellipse cx="268" cy="242" rx="52" ry="42" fill="#FAFAF9"/>
  <circle cx="268" cy="242" r="22" fill="#F59E0B"/>
  <circle cx="262" cy="235" r="6" fill="#FDE68A" opacity="0.8"/>
  <ellipse cx="366" cy="248" rx="48" ry="38" fill="#FAFAF9"/>
  <circle cx="366" cy="248" r="20" fill="#F59E0B"/>
  <circle cx="360" cy="241" r="5" fill="#FDE68A" opacity="0.8"/>
  <!-- Chili flakes & olive oil sheen -->
  <circle cx="222" cy="264" r="3" fill="#DC2626"/>
  <circle cx="318" cy="276" r="3" fill="#DC2626"/>
  <circle cx="408" cy="230" r="3" fill="#DC2626"/>
  <path d="M226 210 Q276 196 324 214" fill="none" stroke="#EAB308" stroke-width="4" stroke-linecap="round" opacity="0.65"/>
</svg>
`);

const BURRITO_BOWL_SVG = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480">
  <rect width="640" height="480" fill="#F6F3EC"/>
  <ellipse cx="320" cy="262" rx="198" ry="155" fill="#1C1917" opacity="0.1"/>
  <ellipse cx="320" cy="246" rx="194" ry="150" fill="#D6C7B2" stroke="#A8967E" stroke-width="6"/>
  <ellipse cx="320" cy="246" rx="172" ry="130" fill="#FAF7F0"/>
  <!-- Cilantro lime rice -->
  <ellipse cx="248" cy="282" rx="88" ry="62" fill="#FFFDF7"/>
  <!-- Black beans -->
  <ellipse cx="386" cy="280" rx="76" ry="52" fill="#292524"/>
  <!-- Grilled chicken chunks -->
  <rect x="208" y="154" width="46" height="36" rx="12" fill="#B45309"/>
  <rect x="260" y="146" width="52" height="38" rx="12" fill="#92400E"/>
  <rect x="236" y="190" width="54" height="38" rx="12" fill="#C2410C"/>
  <rect x="296" y="178" width="48" height="34" rx="12" fill="#B45309"/>
  <!-- Corn salsa -->
  <circle cx="378" cy="186" r="44" fill="#FACC15" opacity="0.9"/>
  <circle cx="366" cy="174" r="6" fill="#EF4444"/>
  <circle cx="394" cy="196" r="6" fill="#16A34A"/>
  <!-- Guacamole scoop -->
  <circle cx="322" cy="248" r="44" fill="#65A30D"/>
  <circle cx="316" cy="242" r="34" fill="#84CC16"/>
  <!-- Sour cream dollop -->
  <circle cx="272" cy="268" r="24" fill="#FFFFFF" stroke="#E7E5E4" stroke-width="2"/>
</svg>
`);

const NON_FOOD_SVG = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480">
  <rect width="640" height="480" fill="#E7E5E4"/>
  <rect x="130" y="108" width="380" height="230" rx="16" fill="#1C1917"/>
  <rect x="148" y="126" width="344" height="194" rx="8" fill="#334155"/>
  <rect x="176" y="156" width="120" height="14" rx="4" fill="#94A3B8"/>
  <rect x="176" y="184" width="220" height="10" rx="4" fill="#64748B"/>
  <rect x="176" y="204" width="180" height="10" rx="4" fill="#64748B"/>
  <path d="M90 344 L550 344 L526 376 L114 376 Z" fill="#A8A29E"/>
  <rect x="278" y="344" width="84" height="10" rx="4" fill="#78716C"/>
</svg>
`);

export const DEMO_PRESETS: DemoPreset[] = [
  {
    id: "salmon-bowl",
    label: "Grilled Salmon Bowl & Iced Latte",
    subtitle: "Mixed bowl + ambiguous beverage + cooking fat",
    suggestedNote: "",
    imageSvgDataUrl: SALMON_BOWL_SVG,
    analysis: normalizeAnalysis({
      meal_title: "Grilled Salmon Bowl with Iced Latte",
      overall_confidence: "medium",
      items: [
        {
          name: "grilled Atlantic salmon fillet",
          category: "solid_food",
          estimated_portion: {
            amount: 150,
            unit: "g",
            display_text: "1 medium fillet (~150g)",
          },
          macros: {
            calories: 312,
            protein_g: 33.2,
            carbs_g: 0,
            fat_g: 18.8,
            fiber_g: 0,
            sugar_g: 0,
          },
          confidence: "high",
          notes_and_assumptions:
            "Estimated from bowl diameter (~20 cm); visible grill marks and surface sheen.",
        },
        {
          name: "cooked white jasmine rice",
          category: "solid_food",
          estimated_portion: {
            amount: 180,
            unit: "g",
            display_text: "1 cup cooked (~180g)",
          },
          macros: {
            calories: 234,
            protein_g: 4.3,
            carbs_g: 50.8,
            fat_g: 0.5,
            fiber_g: 0.7,
            sugar_g: 0.2,
          },
          confidence: "medium",
          notes_and_assumptions:
            "Bowl depth is partially hidden underneath salmon and toppings.",
        },
        {
          name: "sliced avocado",
          category: "solid_food",
          estimated_portion: {
            amount: 60,
            unit: "g",
            display_text: "1/3 medium avocado (~60g)",
          },
          macros: {
            calories: 96,
            protein_g: 1.2,
            carbs_g: 5.1,
            fat_g: 8.8,
            fiber_g: 4.0,
            sugar_g: 0.4,
          },
          confidence: "high",
        },
        {
          name: "shelled edamame & steamed greens",
          category: "solid_food",
          estimated_portion: {
            amount: 65,
            unit: "g",
            display_text: "1/2 cup (~65g)",
          },
          macros: {
            calories: 78,
            protein_g: 7.2,
            carbs_g: 6.4,
            fat_g: 3.0,
            fiber_g: 3.1,
            sugar_g: 1.4,
          },
          confidence: "medium",
        },
        {
          name: "sesame ginger dressing",
          category: "sauce_or_dressing",
          estimated_portion: {
            amount: 1.5,
            unit: "tbsp",
            display_text: "1.5 tbsp drizzle (~22ml)",
          },
          macros: {
            calories: 95,
            protein_g: 0.4,
            carbs_g: 4.2,
            fat_g: 8.6,
            fiber_g: 0.1,
            sugar_g: 3.5,
          },
          confidence: "low",
          notes_and_assumptions:
            "Visible glossy amber drizzle across rice; oil-based sesame dressing assumed.",
        },
        {
          name: "olive oil (grilling)",
          category: "cooking_fat",
          estimated_portion: {
            amount: 1,
            unit: "tsp",
            display_text: "1 tsp (~5ml)",
          },
          macros: {
            calories: 40,
            protein_g: 0,
            carbs_g: 0,
            fat_g: 4.5,
            fiber_g: 0,
            sugar_g: 0,
          },
          confidence: "low",
          notes_and_assumptions:
            "Assumes light oil brushed on salmon prior to grilling.",
        },
        {
          name: "iced latte (assumed 2% milk, lightly sweetened)",
          category: "beverage",
          estimated_portion: {
            amount: 12,
            unit: "fl_oz",
            display_text: "12 fl oz cup with ice",
          },
          macros: {
            calories: 145,
            protein_g: 6.5,
            carbs_g: 18.0,
            fat_g: 5.0,
            fiber_g: 0,
            sugar_g: 17.0,
          },
          confidence: "low",
          notes_and_assumptions:
            "Opaque milky iced coffee; milk type and added syrup cannot be verified visually.",
        },
      ],
      totals: {
        calories: 1000,
        protein_g: 52.8,
        carbs_g: 84.5,
        fat_g: 49.2,
      },
      clarifying_questions: [
        "What kind of milk is in the iced latte (whole, 2%, skim, oat, or almond) and does it have syrup?",
        "Was the sesame dressing light/low-fat or standard oil-based?",
      ],
    }),
    quickAnswerSuggestions: {
      0: [
        "Unsweetened oat milk, no syrup",
        "Skim milk with sugar-free vanilla syrup",
        "Whole milk with 2 pumps vanilla syrup",
      ],
      1: [
        "Low-fat ponzu / soy-based (~30 kcal)",
        "Standard sesame oil dressing",
        "No dressing, just soy sauce",
      ],
    },
  },
  {
    id: "avocado-toast",
    label: "Avocado Sourdough Toast & Eggs",
    subtitle: "High-clarity breakfast with olive oil finish",
    suggestedNote: "",
    imageSvgDataUrl: AVOCADO_TOAST_SVG,
    analysis: normalizeAnalysis({
      meal_title: "Avocado Sourdough Toast with Poached Eggs",
      overall_confidence: "high",
      items: [
        {
          name: "toasted country sourdough bread",
          category: "solid_food",
          estimated_portion: {
            amount: 65,
            unit: "g",
            display_text: "1 large thick slice (~65g)",
          },
          macros: {
            calories: 175,
            protein_g: 6.2,
            carbs_g: 34.5,
            fat_g: 1.0,
            fiber_g: 2.0,
            sugar_g: 1.5,
          },
          confidence: "high",
        },
        {
          name: "mashed avocado",
          category: "solid_food",
          estimated_portion: {
            amount: 80,
            unit: "g",
            display_text: "1/2 medium avocado (~80g)",
          },
          macros: {
            calories: 128,
            protein_g: 1.6,
            carbs_g: 6.8,
            fat_g: 11.8,
            fiber_g: 5.4,
            sugar_g: 0.5,
          },
          confidence: "high",
        },
        {
          name: "poached large eggs",
          category: "solid_food",
          estimated_portion: {
            amount: 2,
            unit: "piece",
            display_text: "2 large eggs (~100g)",
          },
          macros: {
            calories: 144,
            protein_g: 12.6,
            carbs_g: 0.8,
            fat_g: 9.6,
            fiber_g: 0,
            sugar_g: 0.4,
          },
          confidence: "high",
        },
        {
          name: "extra-virgin olive oil drizzle",
          category: "cooking_fat",
          estimated_portion: {
            amount: 1,
            unit: "tsp",
            display_text: "1 tsp finish (~5ml)",
          },
          macros: {
            calories: 40,
            protein_g: 0,
            carbs_g: 0,
            fat_g: 4.5,
          },
          confidence: "low",
          notes_and_assumptions:
            "Glossy sheen over avocado suggests light olive oil finish or buttered toast underneath.",
        },
      ],
      totals: {
        calories: 487,
        protein_g: 20.4,
        carbs_g: 42.1,
        fat_g: 26.9,
      },
      clarifying_questions: [
        "Was butter or olive oil added to the toast or avocado?",
      ],
    }),
    quickAnswerSuggestions: {
      0: [
        "No oil or butter added",
        "1 tbsp olive oil drizzled on top",
        "Lightly buttered toast (~1 tsp butter)",
      ],
    },
  },
  {
    id: "burrito-bowl",
    label: "Chicken Burrito Bowl",
    subtitle: "Deep bowl with hidden depth & creamy toppings",
    suggestedNote: "",
    imageSvgDataUrl: BURRITO_BOWL_SVG,
    analysis: normalizeAnalysis({
      meal_title: "Grilled Chicken Burrito Bowl",
      overall_confidence: "low",
      items: [
        {
          name: "grilled adobo chicken thigh",
          category: "solid_food",
          estimated_portion: {
            amount: 130,
            unit: "g",
            display_text: "1 generous scoop (~130g)",
          },
          macros: {
            calories: 235,
            protein_g: 31.5,
            carbs_g: 2.0,
            fat_g: 10.8,
          },
          confidence: "medium",
          notes_and_assumptions:
            "Assumes marinated chicken thigh rather than lean breast.",
        },
        {
          name: "cilantro lime white rice",
          category: "solid_food",
          estimated_portion: {
            amount: 195,
            unit: "g",
            display_text: "1 full scoop (~195g)",
          },
          macros: {
            calories: 270,
            protein_g: 4.8,
            carbs_g: 53.0,
            fat_g: 4.0,
            fiber_g: 1.0,
          },
          confidence: "low",
          notes_and_assumptions:
            "Deep bowl hides exact rice depth; assumes light rice bran oil used in prep.",
        },
        {
          name: "seasoned black beans",
          category: "solid_food",
          estimated_portion: {
            amount: 110,
            unit: "g",
            display_text: "1/2 cup (~110g)",
          },
          macros: {
            calories: 140,
            protein_g: 8.5,
            carbs_g: 24.5,
            fat_g: 0.8,
            fiber_g: 8.2,
          },
          confidence: "medium",
        },
        {
          name: "guacamole",
          category: "condiment",
          estimated_portion: {
            amount: 90,
            unit: "g",
            display_text: "1 standard scoop (~90g)",
          },
          macros: {
            calories: 150,
            protein_g: 1.8,
            carbs_g: 8.0,
            fat_g: 13.5,
            fiber_g: 6.0,
          },
          confidence: "medium",
        },
        {
          name: "sour cream",
          category: "sauce_or_dressing",
          estimated_portion: {
            amount: 2,
            unit: "tbsp",
            display_text: "2 tbsp dollop (~30g)",
          },
          macros: {
            calories: 60,
            protein_g: 0.9,
            carbs_g: 1.4,
            fat_g: 5.8,
          },
          confidence: "medium",
          notes_and_assumptions: "Assumes full-fat sour cream.",
        },
        {
          name: "roasted chili-corn salsa",
          category: "condiment",
          estimated_portion: {
            amount: 65,
            unit: "g",
            display_text: "1/3 cup (~65g)",
          },
          macros: {
            calories: 65,
            protein_g: 2.0,
            carbs_g: 14.0,
            fat_g: 0.6,
            fiber_g: 2.0,
            sugar_g: 3.5,
          },
          confidence: "high",
        },
      ],
      totals: {
        calories: 920,
        protein_g: 49.5,
        carbs_g: 102.9,
        fat_g: 35.5,
      },
      clarifying_questions: [
        "Is the chicken breast or thigh, and did you order double meat?",
        "Is that a full scoop or half scoop of rice underneath?",
        "Is the white dollop regular sour cream or Greek yogurt?",
      ],
    }),
    quickAnswerSuggestions: {
      0: ["Regular chicken breast", "Double chicken thigh"],
      1: ["Half scoop of rice", "Full scoop of white rice"],
      2: ["Plain nonfat Greek yogurt", "Regular full-fat sour cream"],
    },
  },
  {
    id: "non-food",
    label: "Non-Food Test (Laptop Desk)",
    subtitle: "Verifies Rule 8: empty items & zeroed totals",
    suggestedNote: "",
    imageSvgDataUrl: NON_FOOD_SVG,
    analysis: normalizeAnalysis({
      meal_title: "No Food or Beverage Detected",
      overall_confidence: "low",
      items: [],
      totals: {
        calories: 0,
        protein_g: 0,
        carbs_g: 0,
        fat_g: 0,
      },
      clarifying_questions: [
        "No food or drink was detected in this photo. Please upload a clear photo of your meal or beverage.",
      ],
    }),
    quickAnswerSuggestions: {},
  },
];

export function runDemoInitialAnalysis(
  presetId?: string,
  userNote?: string
): NutritionAnalysis {
  const preset =
    DEMO_PRESETS.find((p) => p.id === presetId) ?? DEMO_PRESETS[0];

  // Deep clone to avoid mutating preset data
  const cloned: NutritionAnalysis = JSON.parse(JSON.stringify(preset.analysis));

  if (userNote && userNote.trim().length > 0 && cloned.items.length > 0) {
    return applyUserContextToDemo(cloned, userNote.trim(), true);
  }

  return normalizeAnalysis(cloned);
}

export function runDemoRefinement(
  previousAnalysis: NutritionAnalysis,
  answers: ClarifyingQA[]
): NutritionAnalysis {
  const combinedText = answers
    .map((a) => `${a.question} ${a.answer}`)
    .join(" | ");
  const updated = applyUserContextToDemo(
    JSON.parse(JSON.stringify(previousAnalysis)),
    combinedText,
    false
  );

  // Clear questions that received an answer
  const remainingQuestions = previousAnalysis.clarifying_questions.filter(
    (q) => {
      const match = answers.find((a) => a.question === q);
      return !match || match.answer.trim().length === 0;
    }
  );

  updated.clarifying_questions = remainingQuestions;
  if (remainingQuestions.length === 0 && updated.items.length > 0) {
    updated.overall_confidence = "high";
  }

  return normalizeAnalysis(updated);
}

function applyUserContextToDemo(
  analysis: NutritionAnalysis,
  contextText: string,
  isInitialNote: boolean
): NutritionAnalysis {
  const lower = contextText.toLowerCase();

  analysis.items = analysis.items
    .map((item): NutritionItem | null => {
      const nameLower = item.name.toLowerCase();

      // Beverage milk / sugar-free adjustments
      if (item.category === "beverage" || nameLower.includes("latte")) {
        if (lower.includes("unsweetened") && lower.includes("oat")) {
          return {
            ...item,
            name: "iced oat milk latte (unsweetened)",
            macros: {
              calories: 95,
              protein_g: 2.5,
              carbs_g: 13.0,
              fat_g: 3.5,
              fiber_g: 1.5,
              sugar_g: 4.0,
            },
            confidence: "high",
            notes_and_assumptions:
              "Updated per user note: unsweetened oat milk, no syrup.",
          };
        }
        if (lower.includes("sugar-free") || lower.includes("skim")) {
          return {
            ...item,
            name: "iced skim milk latte (sugar-free syrup)",
            macros: {
              calories: 70,
              protein_g: 7.0,
              carbs_g: 10.0,
              fat_g: 0.3,
              fiber_g: 0,
              sugar_g: 9.5,
            },
            confidence: "high",
            notes_and_assumptions:
              "Updated per user note: skim milk with sugar-free syrup.",
          };
        }
        if (lower.includes("whole milk") || lower.includes("2 pumps")) {
          return {
            ...item,
            name: "iced whole milk vanilla latte",
            macros: {
              calories: 215,
              protein_g: 7.0,
              carbs_g: 28.0,
              fat_g: 7.8,
              fiber_g: 0,
              sugar_g: 27.0,
            },
            confidence: "high",
            notes_and_assumptions:
              "Updated per user note: whole milk with sweetened vanilla syrup.",
          };
        }
      }

      // Dressing adjustments
      if (item.category === "sauce_or_dressing" && nameLower.includes("sesame")) {
        if (lower.includes("ponzu") || lower.includes("soy") || lower.includes("low-fat")) {
          return {
            ...item,
            name: "light ponzu / soy dressing",
            macros: {
              calories: 25,
              protein_g: 1.5,
              carbs_g: 4.5,
              fat_g: 0.2,
              sugar_g: 2.0,
            },
            confidence: "high",
            notes_and_assumptions: "Updated per user note: low-fat soy/ponzu dressing.",
          };
        }
        if (lower.includes("standard sesame")) {
          return {
            ...item,
            confidence: "high",
            notes_and_assumptions: "Confirmed standard oil-based sesame dressing.",
          };
        }
      }

      // Cooking fat / olive oil adjustments
      if (item.category === "cooking_fat") {
        if (lower.includes("no oil") || lower.includes("no butter")) {
          return null;
        }
        if (lower.includes("1 tbsp") && lower.includes("olive oil")) {
          return {
            ...item,
            estimated_portion: {
              amount: 1,
              unit: "tbsp",
              display_text: "1 tbsp (~15ml)",
            },
            macros: {
              calories: 119,
              protein_g: 0,
              carbs_g: 0,
              fat_g: 13.5,
            },
            confidence: "high",
            notes_and_assumptions: "Updated per user note: 1 tbsp olive oil.",
          };
        }
        if (lower.includes("2 tbsp") && lower.includes("olive oil")) {
          return {
            ...item,
            estimated_portion: {
              amount: 2,
              unit: "tbsp",
              display_text: "2 tbsp (~30ml)",
            },
            macros: {
              calories: 238,
              protein_g: 0,
              carbs_g: 0,
              fat_g: 27.0,
            },
            confidence: "high",
            notes_and_assumptions: "Updated per user note: 2 tbsp olive oil.",
          };
        }
        if (lower.includes("butter")) {
          return {
            ...item,
            name: "butter (on toast)",
            macros: {
              calories: 34,
              protein_g: 0,
              carbs_g: 0,
              fat_g: 3.8,
            },
            confidence: "high",
            notes_and_assumptions: "Updated per user note: ~1 tsp butter.",
          };
        }
      }

      // Burrito bowl adjustments
      if (nameLower.includes("chicken")) {
        if (lower.includes("chicken breast")) {
          return {
            ...item,
            name: "grilled chicken breast",
            macros: {
              calories: 195,
              protein_g: 36.0,
              carbs_g: 1.5,
              fat_g: 4.5,
            },
            confidence: "high",
            notes_and_assumptions: "Confirmed grilled chicken breast.",
          };
        }
        if (lower.includes("double")) {
          return {
            ...item,
            name: "double grilled adobo chicken thigh",
            estimated_portion: {
              amount: 260,
              unit: "g",
              display_text: "2 scoops (~260g)",
            },
            macros: {
              calories: 470,
              protein_g: 63.0,
              carbs_g: 4.0,
              fat_g: 21.6,
            },
            confidence: "high",
            notes_and_assumptions: "Updated per user note: double portion of chicken.",
          };
        }
      }

      if (nameLower.includes("rice") && lower.includes("half scoop")) {
        return {
          ...item,
          estimated_portion: {
            amount: 100,
            unit: "g",
            display_text: "1/2 scoop (~100g)",
          },
          macros: {
            calories: 138,
            protein_g: 2.5,
            carbs_g: 27.0,
            fat_g: 2.0,
            fiber_g: 0.5,
          },
          confidence: "high",
          notes_and_assumptions: "Updated per user note: half scoop of rice.",
        };
      }

      if (nameLower.includes("sour cream") && lower.includes("greek yogurt")) {
        return {
          ...item,
          name: "plain nonfat Greek yogurt",
          macros: {
            calories: 18,
            protein_g: 3.0,
            carbs_g: 1.2,
            fat_g: 0,
          },
          confidence: "high",
          notes_and_assumptions: "Updated per user note: nonfat Greek yogurt instead of sour cream.",
        };
      }

      if (!isInitialNote && item.confidence === "low") {
        return {
          ...item,
          confidence: "medium",
        };
      }

      return item;
    })
    .filter((item): item is NutritionItem => item !== null);

  return analysis;
}
