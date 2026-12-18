"use client";

import {
  Bookmark,
  Camera,
  Check,
  CheckCircle2,
  ChefHat,
  Code2,
  Copy,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Store,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { analyzeMealClient } from "@/lib/analyze-client";
import { DEMO_PRESETS, type DemoPreset } from "@/lib/demo-meals";
import { processImageFile } from "@/lib/image-utils";
import {
  checkMacroCalorieAlignment,
  getLocalDateKey,
  normalizeAnalysis,
  recalculateTotals,
  round1,
  roundCal,
  suggestMealSlot,
} from "@/lib/nutrition-math";
import {
  formatPersonalProfileContext,
  hasPersonalProfileDefaults,
} from "@/lib/nutrition-prompt";
import {
  FOOD_CATEGORIES,
  MEAL_SLOTS,
  PORTION_UNITS,
  type AppSettings,
  type ClarifyingQA,
  type FoodCategory,
  type LoggedMeal,
  type MealSlot,
  type NutritionAnalysis,
  type NutritionItem,
  type PortionUnit,
  type SavedMealTemplate,
} from "@/lib/nutrition-schema";
import { ClarifyingQuestionsPanel } from "./ClarifyingQuestionsPanel";
import { ConfidenceBadge } from "./ConfidenceBadge";
import { ItemCard } from "./ItemCard";
import { SavedFavoritesShelf } from "./SavedFavoritesShelf";
import { VoiceNoteInput } from "./VoiceNoteInput";

interface MealAnalyzerProps {
  settings: AppSettings;
  editingMeal: LoggedMeal | null;
  draftTemplate: SavedMealTemplate | null;
  savedTemplates: SavedMealTemplate[];
  defaultDateKey: string;
  onSaveMeal: (meal: LoggedMeal) => Promise<void>;
  onSaveTemplate: (meal: {
    name: string;
    defaultSlot: MealSlot;
    imageDataUrl?: string;
    userNote?: string;
    analysis: NutritionAnalysis;
  }) => Promise<void>;
  onQuickLogTemplate: (template: SavedMealTemplate) => Promise<void>;
  onTweakTemplate: (template: SavedMealTemplate) => void;
  onDeleteTemplate: (id: string) => Promise<void>;
  onOpenKitchenSettings: () => void;
  onCancelEdit?: () => void;
}

export function MealAnalyzer({
  settings,
  editingMeal,
  draftTemplate,
  savedTemplates,
  defaultDateKey,
  onSaveMeal,
  onSaveTemplate,
  onQuickLogTemplate,
  onTweakTemplate,
  onDeleteTemplate,
  onOpenKitchenSettings,
  onCancelEdit,
}: MealAnalyzerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const [imagePreview, setImagePreview] = useState<string | undefined>(
    editingMeal?.imageDataUrl ?? draftTemplate?.imageDataUrl
  );
  const [imageBase64, setImageBase64] = useState<string | undefined>(undefined);
  const [imageMimeType, setImageMimeType] = useState<string>("image/jpeg");
  const [activePresetId, setActivePresetId] = useState<string | undefined>(
    undefined
  );

  const [userNote, setUserNote] = useState<string>(
    editingMeal?.userNote ?? draftTemplate?.userNote ?? ""
  );
  const [mealSlot, setMealSlot] = useState<MealSlot>(
    editingMeal?.mealSlot ?? draftTemplate?.defaultSlot ?? suggestMealSlot()
  );
  const [dateKey, setDateKey] = useState<string>(
    editingMeal?.dateKey ?? defaultDateKey ?? getLocalDateKey()
  );
  const [useHomeDefaults, setUseHomeDefaults] = useState<boolean>(true);
  const [savedAsFavorite, setSavedAsFavorite] = useState<boolean>(false);

  const [analysis, setAnalysis] = useState<NutritionAnalysis | null>(
    editingMeal?.analysis ?? draftTemplate?.analysis ?? null
  );
  const [source, setSource] = useState<"gemini" | "demo" | "manual">(
    editingMeal?.source ?? "demo"
  );
  const [modelUsed, setModelUsed] = useState<string | undefined>(
    editingMeal?.modelUsed
  );
  const [apiBanner, setApiBanner] = useState<string | undefined>(undefined);
  const [clarifyingHistory, setClarifyingHistory] = useState<ClarifyingQA[]>(
    editingMeal?.clarifyingHistory ?? []
  );

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isRefining, setIsRefining] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [showRawJson, setShowRawJson] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);

  // Manual item composer state
  const [showAddItem, setShowAddItem] = useState(false);
  const [newItemName, setNewItemName] = useState("");
  const [newItemCategory, setNewItemCategory] =
    useState<FoodCategory>("solid_food");
  const [newItemAmount, setNewItemAmount] = useState("100");
  const [newItemUnit, setNewItemUnit] = useState<PortionUnit>("g");
  const [newItemCalories, setNewItemCalories] = useState("150");
  const [newItemProtein, setNewItemProtein] = useState("10");
  const [newItemCarbs, setNewItemCarbs] = useState("15");
  const [newItemFat, setNewItemFat] = useState("5");

  // Sync when editingMeal or draftTemplate prop changes
  useEffect(() => {
    if (editingMeal) {
      setImagePreview(editingMeal.imageDataUrl);
      if (editingMeal.imageDataUrl?.startsWith("data:image/jpeg;base64,")) {
        setImageBase64(editingMeal.imageDataUrl.split(",")[1]);
        setImageMimeType("image/jpeg");
      } else {
        setImageBase64(undefined);
      }
      setActivePresetId(undefined);
      setUserNote(editingMeal.userNote ?? "");
      setMealSlot(editingMeal.mealSlot);
      setDateKey(editingMeal.dateKey);
      setAnalysis(editingMeal.analysis);
      setSource(editingMeal.source);
      setModelUsed(editingMeal.modelUsed);
      setClarifyingHistory(editingMeal.clarifyingHistory ?? []);
      setErrorMsg(null);
      setApiBanner(undefined);
      setSavedAsFavorite(false);
    } else if (draftTemplate) {
      setImagePreview(draftTemplate.imageDataUrl);
      if (draftTemplate.imageDataUrl?.startsWith("data:image/jpeg;base64,")) {
        setImageBase64(draftTemplate.imageDataUrl.split(",")[1]);
        setImageMimeType("image/jpeg");
      } else {
        setImageBase64(undefined);
      }
      setActivePresetId(undefined);
      setUserNote(draftTemplate.userNote ?? "");
      setMealSlot(draftTemplate.defaultSlot);
      setDateKey(defaultDateKey ?? getLocalDateKey());
      setAnalysis(JSON.parse(JSON.stringify(draftTemplate.analysis)));
      setSource("manual");
      setModelUsed("saved-favorite");
      setClarifyingHistory([]);
      setErrorMsg(null);
      setApiBanner(undefined);
      setSavedAsFavorite(false);
    }
  }, [editingMeal, draftTemplate, defaultDateKey]);

  const hasDefaults = hasPersonalProfileDefaults(settings.personalProfile);
  const activePersonalContext =
    useHomeDefaults && hasDefaults
      ? formatPersonalProfileContext(settings.personalProfile)
      : undefined;

  const isLiveKeyConfigured = Boolean(settings.customApiKey?.trim());
  const willUseDemo = settings.forceDemoMode || !isLiveKeyConfigured;

  const activePreset: DemoPreset | undefined = DEMO_PRESETS.find(
    (p) => p.id === activePresetId
  );

  const handleFileSelected = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setErrorMsg("Please select an image file (JPEG, PNG, WebP, or HEIC).");
      return;
    }
    setErrorMsg(null);
    try {
      const processed = await processImageFile(file);
      setImagePreview(processed.previewDataUrl);
      setImageBase64(processed.base64);
      setImageMimeType(processed.mimeType);
      setActivePresetId(undefined);
      setAnalysis(null);
      setClarifyingHistory([]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to process image."
      );
    }
  };

  const handleRunAnalysis = async (overridePreset?: DemoPreset) => {
    const presetToRun = overridePreset ?? activePreset;
    if (!imageBase64 && !presetToRun) {
      setErrorMsg("Please upload a meal photo or choose a sample meal first.");
      return;
    }

    setErrorMsg(null);
    setApiBanner(undefined);
    setIsAnalyzing(true);

    try {
      const data = await analyzeMealClient({
        mode: "initial",
        imageBase64: overridePreset ? undefined : imageBase64,
        mimeType: imageMimeType,
        userNote: userNote.trim() || undefined,
        personalContext: activePersonalContext,
        model: settings.preferredModel,
        forceDemo: overridePreset ? true : settings.forceDemoMode,
        demoPresetId: presetToRun?.id,
        apiKey: settings.customApiKey?.trim() || undefined,
      });

      setAnalysis(normalizeAnalysis(data.analysis));
      setSource(data.source);
      setModelUsed(data.modelUsed);
      setApiBanner(data.note);
      setClarifyingHistory([]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Unable to analyze meal photo."
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSelectPreset = async (preset: DemoPreset) => {
    setImagePreview(preset.imageSvgDataUrl);
    setImageBase64(undefined);
    setActivePresetId(preset.id);
    setErrorMsg(null);
    await handleRunAnalysis(preset);
  };

  const handleRefine = async (answers: ClarifyingQA[]) => {
    if (!analysis) return;
    setErrorMsg(null);
    setIsRefining(true);
    try {
      const data = await analyzeMealClient({
        mode: "refine",
        imageBase64,
        mimeType: imageMimeType,
        userNote: userNote.trim() || undefined,
        personalContext: activePersonalContext,
        previousAnalysis: analysis,
        clarifyingAnswers: answers,
        model: settings.preferredModel,
        forceDemo:
          source === "demo" || settings.forceDemoMode || !imageBase64,
        demoPresetId: activePresetId,
        apiKey: settings.customApiKey?.trim() || undefined,
      });

      setAnalysis(normalizeAnalysis(data.analysis));
      setClarifyingHistory((prev) => [...prev, ...answers]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to refine analysis."
      );
    } finally {
      setIsRefining(false);
    }
  };

  const handleUpdateItem = (index: number, updated: NutritionItem) => {
    if (!analysis) return;
    const nextItems = [...analysis.items];
    nextItems[index] = updated;
    setAnalysis({
      ...analysis,
      items: nextItems,
      totals: recalculateTotals(nextItems),
    });
  };

  const handleDeleteItem = (index: number) => {
    if (!analysis) return;
    const nextItems = analysis.items.filter((_, idx) => idx !== index);
    setAnalysis({
      ...analysis,
      items: nextItems,
      totals: recalculateTotals(nextItems),
    });
  };

  const handleAddManualItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!analysis || !newItemName.trim()) return;
    const amt = round1(Math.max(0, Number(newItemAmount) || 0));
    const newItem: NutritionItem = {
      name: newItemName.trim(),
      category: newItemCategory,
      estimated_portion: {
        amount: amt,
        unit: newItemUnit,
        display_text: `${amt} ${newItemUnit === "fl_oz" ? "fl oz" : newItemUnit}`,
      },
      macros: {
        calories: roundCal(Math.max(0, Number(newItemCalories) || 0)),
        protein_g: round1(Math.max(0, Number(newItemProtein) || 0)),
        carbs_g: round1(Math.max(0, Number(newItemCarbs) || 0)),
        fat_g: round1(Math.max(0, Number(newItemFat) || 0)),
      },
      confidence: "high",
      notes_and_assumptions: "Added manually by user.",
    };
    const nextItems = [...analysis.items, newItem];
    setAnalysis({
      ...analysis,
      items: nextItems,
      totals: recalculateTotals(nextItems),
    });
    setNewItemName("");
    setShowAddItem(false);
  };

  const handleReset = () => {
    setImagePreview(undefined);
    setImageBase64(undefined);
    setActivePresetId(undefined);
    setUserNote("");
    setAnalysis(null);
    setClarifyingHistory([]);
    setErrorMsg(null);
    setApiBanner(undefined);
    setShowRawJson(false);
  };

  const handleCopyJson = async () => {
    if (!analysis) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(analysis, null, 2));
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSave = async () => {
    if (!analysis) return;
    setIsSaving(true);
    try {
      const meal: LoggedMeal = {
        id:
          editingMeal?.id ??
          (typeof crypto !== "undefined" && "randomUUID" in crypto
            ? crypto.randomUUID()
            : `meal_${Date.now()}`),
        loggedAt: editingMeal?.loggedAt ?? new Date().toISOString(),
        dateKey,
        mealSlot,
        imageDataUrl: imagePreview,
        userNote: userNote.trim() || undefined,
        clarifyingHistory:
          clarifyingHistory.length > 0 ? clarifyingHistory : undefined,
        analysis: normalizeAnalysis(analysis),
        source,
        modelUsed,
      };
      await onSaveMeal(meal);
      if (!editingMeal) {
        handleReset();
      }
    } finally {
      setIsSaving(false);
    }
  };

  const isNonFood = Boolean(
    analysis &&
      analysis.items.length === 0 &&
      analysis.totals.calories === 0 &&
      analysis.overall_confidence === "low"
  );

  const totalsAlignment = analysis
    ? checkMacroCalorieAlignment(analysis.totals)
    : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
            {editingMeal ? "Edit Logged Meal" : "Analyze Meal Photo"}
          </h2>
          <p className="text-sm text-stone-500">
            Decomposes ingredients, surfaces hidden fats, and asks high-leverage
            follow-ups.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
              willUseDemo
                ? "border-amber-200 bg-amber-50 text-amber-800"
                : "border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                willUseDemo ? "bg-amber-500" : "bg-emerald-500"
              }`}
            />
            {willUseDemo ? "Demo Simulator" : `Live • ${settings.preferredModel}`}
          </span>

          {editingMeal && onCancelEdit && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              <X className="h-3.5 w-3.5" />
              Cancel
            </button>
          )}
        </div>
      </div>

      {/* 1-Tap Saved Frequent Meals Shelf */}
      {!editingMeal && savedTemplates.length > 0 && (
        <SavedFavoritesShelf
          templates={savedTemplates}
          onQuickLog={(tpl) => void onQuickLogTemplate(tpl)}
          onTweakTemplate={onTweakTemplate}
          onDeleteTemplate={(id) => void onDeleteTemplate(id)}
          compact
        />
      )}

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Photo + Context Note + Presets */}
        <div className="lg:col-span-5 space-y-4">
          {/* Hidden file inputs */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFileSelected(file);
              e.target.value = "";
            }}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFileSelected(file);
              e.target.value = "";
            }}
          />

          {/* Dropzone / Photo Preview */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void handleFileSelected(file);
            }}
            className={`relative overflow-hidden rounded-3xl border-2 border-dashed transition-all ${
              isDragging
                ? "border-emerald-500 bg-emerald-50/50"
                : imagePreview
                ? "border-transparent bg-white shadow-sm"
                : "border-[#D8D4C9] bg-white hover:border-emerald-600/50"
            }`}
          >
            {imagePreview ? (
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imagePreview}
                  alt="Meal preview"
                  className="aspect-[4/3] w-full object-cover bg-stone-100"
                />
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/70 via-black/30 to-transparent p-3.5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-white/95 px-3 py-1.5 text-xs font-semibold text-stone-900 shadow-sm hover:bg-white"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Replace
                    </button>
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-white/95 px-3 py-1.5 text-xs font-semibold text-stone-900 shadow-sm hover:bg-white sm:hidden"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      Camera
                    </button>
                  </div>
                  {!editingMeal && (
                    <button
                      type="button"
                      onClick={handleReset}
                      className="rounded-xl bg-black/50 p-1.5 text-white hover:bg-black/70"
                      title="Clear photo"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
                <div className="mb-3 rounded-2xl bg-emerald-50 p-3.5 text-emerald-700">
                  <ImagePlus className="h-7 w-7" />
                </div>
                <p className="text-sm font-bold text-stone-900">
                  Drop a meal photo here
                </p>
                <p className="mt-1 text-xs text-stone-500 max-w-xs">
                  Plates, bowls, coffee cups, or snacks — works best from a
                  slight top-down angle with utensils or a cup for scale.
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-800 transition-colors"
                  >
                    <Camera className="h-4 w-4" />
                    Take Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-xs font-semibold text-stone-800 hover:bg-stone-50 transition-colors"
                  >
                    <Upload className="h-4 w-4" />
                    Upload Image
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* User Context Note (Rule 6) + Voice + Kitchen Defaults Toggle */}
          <div className="rounded-3xl border border-[#E5E2D9] bg-white p-4 sm:p-5 space-y-4">
            <VoiceNoteInput
              value={userNote}
              onChange={(next) => {
                setUserNote(next);
                if (next.toLowerCase().includes("restaurant meal")) {
                  setUseHomeDefaults(false);
                }
              }}
            />

            {/* Home Kitchen Defaults vs Restaurant Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-200/80 bg-stone-50/70 px-3 py-2">
              {hasDefaults ? (
                <>
                  <div className="flex items-center gap-2 text-xs">
                    {useHomeDefaults ? (
                      <ChefHat className="h-4 w-4 text-emerald-700 shrink-0" />
                    ) : (
                      <Store className="h-4 w-4 text-amber-700 shrink-0" />
                    )}
                    <span className="font-semibold text-stone-800">
                      {useHomeDefaults
                        ? "My Kitchen Defaults: ON"
                        : "Restaurant Mode (Home defaults off)"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setUseHomeDefaults((prev) => !prev)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                        useHomeDefaults
                          ? "bg-emerald-700 text-white hover:bg-emerald-800"
                          : "bg-amber-600 text-white hover:bg-amber-700"
                      }`}
                    >
                      {useHomeDefaults ? "Switch to Restaurant" : "Use Home Defaults"}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2 text-xs text-stone-500">
                    <ChefHat className="h-4 w-4 text-stone-400 shrink-0" />
                    <span>No kitchen defaults set yet</span>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenKitchenSettings}
                    className="rounded-lg bg-white border border-stone-200 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-50"
                  >
                    Set My Defaults
                  </button>
                </>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                  Meal Slot
                </span>
                <select
                  value={mealSlot}
                  onChange={(e) => setMealSlot(e.target.value as MealSlot)}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2 text-xs font-semibold capitalize text-stone-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
                >
                  {MEAL_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                  Log Date
                </span>
                <input
                  type="date"
                  value={dateKey}
                  onChange={(e) => setDateKey(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2 text-xs font-semibold text-stone-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
              </label>
            </div>

            <button
              type="button"
              onClick={() => void handleRunAnalysis()}
              disabled={isAnalyzing || (!imageBase64 && !activePreset)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Decomposing Meal & Estimating Macros...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  {analysis ? "Re-Analyze Photo" : "Analyze Meal"}
                </>
              )}
            </button>
          </div>

          {/* 1-Click Sample Meals for Instant Demo Testing */}
          {!editingMeal && (
            <div className="rounded-3xl border border-[#E5E2D9] bg-white p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Try Sample Meals
                </span>
                <span className="text-[11px] text-stone-400">
                  Tests Rules 1–8 instantly
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_PRESETS.map((preset) => {
                  const selected = activePresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={isAnalyzing}
                      onClick={() => void handleSelectPreset(preset)}
                      className={`group flex flex-col items-start rounded-2xl border p-2.5 text-left transition-all ${
                        selected
                          ? "border-emerald-600 bg-emerald-50/60"
                          : "border-stone-200 bg-stone-50/50 hover:border-stone-300 hover:bg-white"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={preset.imageSvgDataUrl}
                        alt={preset.label}
                        className="mb-2 aspect-[4/3] w-full rounded-xl object-cover border border-stone-200/70"
                      />
                      <span className="text-xs font-bold text-stone-900 line-clamp-1">
                        {preset.label}
                      </span>
                      <span className="mt-0.5 text-[10px] text-stone-500 line-clamp-2">
                        {preset.subtitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Structured Analysis Breakdown */}
        <div className="lg:col-span-7 space-y-4">
          {errorMsg && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
              {errorMsg}
            </div>
          )}

          {apiBanner && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-2.5 text-xs font-medium text-amber-900">
              <span>{apiBanner}</span>
              <button
                type="button"
                onClick={onOpenKitchenSettings}
                className="rounded-lg bg-amber-900 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-800"
              >
                Add API Key
              </button>
            </div>
          )}

          {isAnalyzing && !analysis && (
            <div className="rounded-3xl border border-[#E5E2D9] bg-white p-8 text-center space-y-3">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-emerald-700" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-stone-900">
                  Running precision nutrition decomposition...
                </p>
                <p className="text-xs text-stone-500">
                  Estimating portion weights, hidden cooking fats, and macro
                  consistency.
                </p>
              </div>
            </div>
          )}

          {!isAnalyzing && !analysis && (
            <div className="rounded-3xl border border-dashed border-[#DAD6CB] bg-white/70 p-10 text-center space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-stone-100 text-stone-500">
                <Sparkles className="h-6 w-6" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h3 className="text-base font-bold text-stone-900">
                  Ready for Precision Breakdown
                </h3>
                <p className="text-xs text-stone-500 leading-relaxed">
                  Upload a meal photo or click any sample meal on the left to
                  inspect decomposed ingredients, hidden calorie notes,
                  clarifying follow-ups, and exact JSON schema output.
                </p>
              </div>
            </div>
          )}

          {analysis && (
            <div className="space-y-4">
              {/* Meal Title + Totals Summary Card */}
              <div className="rounded-3xl border border-[#E5E2D9] bg-white p-5 space-y-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-2">
                    <input
                      type="text"
                      value={analysis.meal_title}
                      onChange={(e) =>
                        setAnalysis({ ...analysis, meal_title: e.target.value })
                      }
                      aria-label="Meal title"
                      className="w-full rounded-xl border border-transparent bg-transparent px-1 -ml-1 text-lg sm:text-xl font-extrabold tracking-tight text-stone-900 hover:border-stone-200 focus:border-emerald-600 focus:bg-stone-50 focus:outline-none"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <ConfidenceBadge level={analysis.overall_confidence} />
                      {modelUsed && (
                        <span className="rounded-full bg-stone-100 px-2.5 py-0.5 font-mono text-[11px] font-medium text-stone-600">
                          {source === "gemini" ? modelUsed : "demo-simulator"}
                        </span>
                      )}
                      {totalsAlignment && analysis.items.length > 0 && (
                        <span
                          className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800"
                          title={`Totals strictly match Σ items. Macro energy check: 4P+4C+9F = ${totalsAlignment.fromMacros} kcal`}
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Math verified ({totalsAlignment.fromMacros} kcal by 4/4/9)
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowRawJson((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      showRawJson
                        ? "border-stone-900 bg-stone-900 text-white"
                        : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                    }`}
                  >
                    <Code2 className="h-3.5 w-3.5" />
                    JSON
                  </button>
                </div>

                {/* Totals Grid */}
                <div className="grid grid-cols-4 gap-2.5">
                  <div className="rounded-2xl bg-stone-900 p-3 text-white">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                      Calories
                    </span>
                    <span className="mt-0.5 block font-mono text-xl sm:text-2xl font-bold tabular-nums">
                      {analysis.totals.calories}
                    </span>
                    <span className="text-[10px] text-stone-400">kcal</span>
                  </div>
                  <div className="rounded-2xl bg-blue-50/80 border border-blue-100 p-3">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-blue-600">
                      Protein
                    </span>
                    <span className="mt-0.5 block font-mono text-xl sm:text-2xl font-bold text-blue-950 tabular-nums">
                      {analysis.totals.protein_g}
                    </span>
                    <span className="text-[10px] text-blue-700">grams</span>
                  </div>
                  <div className="rounded-2xl bg-amber-50/80 border border-amber-100 p-3">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-amber-700">
                      Carbs
                    </span>
                    <span className="mt-0.5 block font-mono text-xl sm:text-2xl font-bold text-amber-950 tabular-nums">
                      {analysis.totals.carbs_g}
                    </span>
                    <span className="text-[10px] text-amber-700">grams</span>
                  </div>
                  <div className="rounded-2xl bg-rose-50/80 border border-rose-100 p-3">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-rose-600">
                      Fat
                    </span>
                    <span className="mt-0.5 block font-mono text-xl sm:text-2xl font-bold text-rose-950 tabular-nums">
                      {analysis.totals.fat_g}
                    </span>
                    <span className="text-[10px] text-rose-700">grams</span>
                  </div>
                </div>

                {/* Raw JSON Inspector */}
                {showRawJson && (
                  <div className="rounded-2xl border border-stone-800 bg-stone-950 p-3.5 text-stone-100 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] font-semibold text-emerald-400">
                        Schema-Validated JSON Output
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopyJson()}
                        className="inline-flex items-center gap-1 rounded-lg bg-stone-800 px-2.5 py-1 text-[11px] font-medium text-stone-200 hover:bg-stone-700"
                      >
                        {copiedJson ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-400" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy JSON
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="max-h-72 overflow-auto font-mono text-[11px] leading-relaxed text-stone-300">
                      {JSON.stringify(analysis, null, 2)}
                    </pre>
                  </div>
                )}
              </div>

              {/* Clarifying Questions / Rule 8 Non-Food Panel */}
              <ClarifyingQuestionsPanel
                questions={analysis.clarifying_questions}
                isNonFood={isNonFood}
                isRefining={isRefining}
                quickSuggestions={activePreset?.quickAnswerSuggestions}
                onRefine={handleRefine}
                onTryAnotherPhoto={handleReset}
              />

              {/* Previously answered clarifying Q&A history */}
              {clarifyingHistory.length > 0 && (
                <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 px-4 py-3 space-y-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                    Applied Clarifications
                  </span>
                  {clarifyingHistory.map((qa, i) => (
                    <p key={i} className="text-xs text-stone-700">
                      <span className="font-medium text-stone-500">
                        {qa.question}
                      </span>{" "}
                      → <strong className="text-stone-900">{qa.answer}</strong>
                    </p>
                  ))}
                </div>
              )}

              {/* Decomposed Components List */}
              {!isNonFood && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                      Decomposed Components ({analysis.items.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowAddItem((prev) => !prev)}
                      className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Item
                    </button>
                  </div>

                  {/* Manual Add Item Form */}
                  {showAddItem && (
                    <form
                      onSubmit={handleAddManualItem}
                      className="rounded-2xl border border-emerald-200 bg-white p-4 space-y-3 shadow-sm"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-emerald-800">
                          Add Custom Component
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowAddItem(false)}
                          className="text-stone-400 hover:text-stone-600"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          required
                          value={newItemName}
                          onChange={(e) => setNewItemName(e.target.value)}
                          placeholder="e.g., extra olive oil or side salad"
                          className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                        />
                        <div className="grid grid-cols-3 gap-1.5">
                          <select
                            value={newItemCategory}
                            onChange={(e) =>
                              setNewItemCategory(e.target.value as FoodCategory)
                            }
                            className="rounded-xl border border-stone-200 bg-stone-50 px-2 py-2 text-xs text-stone-800 focus:border-emerald-600 focus:outline-none"
                          >
                            {FOOD_CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {c.replace(/_/g, " ")}
                              </option>
                            ))}
                          </select>
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            value={newItemAmount}
                            onChange={(e) => setNewItemAmount(e.target.value)}
                            className="rounded-xl border border-stone-200 bg-stone-50 px-2 py-2 font-mono text-xs text-stone-900 focus:border-emerald-600 focus:outline-none"
                            placeholder="Amt"
                          />
                          <select
                            value={newItemUnit}
                            onChange={(e) =>
                              setNewItemUnit(e.target.value as PortionUnit)
                            }
                            className="rounded-xl border border-stone-200 bg-stone-50 px-2 py-2 text-xs text-stone-800 focus:border-emerald-600 focus:outline-none"
                          >
                            {PORTION_UNITS.map((u) => (
                              <option key={u} value={u}>
                                {u}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div className="grid grid-cols-4 gap-2">
                        {[
                          ["Calories", newItemCalories, setNewItemCalories],
                          ["Protein (g)", newItemProtein, setNewItemProtein],
                          ["Carbs (g)", newItemCarbs, setNewItemCarbs],
                          ["Fat (g)", newItemFat, setNewItemFat],
                        ].map(([label, val, setter]) => (
                          <label key={label as string} className="space-y-1">
                            <span className="text-[10px] font-medium text-stone-500">
                              {label as string}
                            </span>
                            <input
                              type="number"
                              min="0"
                              step="0.5"
                              value={val as string}
                              onChange={(e) =>
                                (setter as (v: string) => void)(e.target.value)
                              }
                              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-1.5 font-mono text-xs text-stone-900 focus:border-emerald-600 focus:outline-none"
                            />
                          </label>
                        ))}
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add to Meal
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="space-y-2.5">
                    {analysis.items.map((item, idx) => (
                      <ItemCard
                        key={`${item.name}-${idx}`}
                        item={item}
                        onChange={(updated) => handleUpdateItem(idx, updated)}
                        onDelete={() => handleDeleteItem(idx)}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Primary Log / Save Action */}
              {!isNonFood && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#E5E2D9] bg-white p-4 shadow-sm">
                  <div className="text-xs text-stone-600">
                    Logging to{" "}
                    <strong className="capitalize text-stone-900">
                      {mealSlot}
                    </strong>{" "}
                    on <strong className="text-stone-900">{dateKey}</strong>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={analysis.items.length === 0}
                      onClick={async () => {
                        await onSaveTemplate({
                          name: analysis.meal_title,
                          defaultSlot: mealSlot,
                          imageDataUrl: imagePreview,
                          userNote: userNote.trim() || undefined,
                          analysis: normalizeAnalysis(analysis),
                        });
                        setSavedAsFavorite(true);
                        setTimeout(() => setSavedAsFavorite(false), 2000);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                        savedAsFavorite
                          ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                          : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                      }`}
                    >
                      {savedAsFavorite ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-700" />
                          Saved Favorite
                        </>
                      ) : (
                        <>
                          <Bookmark className="h-3.5 w-3.5" />
                          Save Favorite
                        </>
                      )}
                    </button>
                    {!editingMeal && (
                      <button
                        type="button"
                        onClick={handleReset}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3 py-2.5 text-xs font-semibold text-stone-600 hover:bg-stone-50"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Clear
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isSaving || analysis.items.length === 0}
                      onClick={() => void handleSave()}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-45 transition-colors"
                    >
                      {isSaving ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4" />
                      )}
                      {editingMeal ? "Save Changes" : "Log Meal"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
