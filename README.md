# MacroLens — Precision Nutrition Food Tracker

A mobile-first Next.js PWA built for personal daily food tracking, hosted cleanly on **GitHub Pages** with direct browser-to-Gemini structured vision analysis.

## Live App
- **GitHub Pages**: `https://dragoonant.github.io/macrolens-food-tracker/`
- On **iPhone Safari**: open the URL → tap **Share** → **Add to Home Screen** for a full-screen app experience.

## Setup (First Launch on Your Phone/Browser)
1. Open the **Goals & AI** tab.
2. Paste your Google Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey) (stored privately in your device's browser storage only—never uploaded to GitHub).
3. Fill in **My Kitchen & Personal Defaults** (usual milk, cooking oil, dining habits, bowl sizes) and daily calorie/macro goals, then tap **Save Settings**.

## Key Features
- **Exact Precision Prompt & JSON Schema**: Enforces all 8 precision nutrition rules via Google Gemini Structured Outputs (`responseJsonSchema`).
- **Voice Note Dictation + One-Tap Chips**: Speak or tap quick context chips (`Restaurant meal`, `Cooked in oil`, `Dressing on the side`, `Nutrition Facts label`, etc.) as Rule 6 ground truth.
- **Interactive Clarifying-Question Refinement**: Answer 1–3 high-leverage follow-ups to recalculate macros and upgrade confidence.
- **Inline Editing & Portion Scaling**: Scale any component by multiplier (`0.5×`–`2×`) or exact grams/ml with automatic Rule 5 totals recalculation.
- **1-Tap Saved Frequent Meals**: Bookmark repeat breakfasts, coffees, or staples for instant logging.
- **Private Local Persistence**: All meals, favorites, and compressed thumbnails live privately in your browser's IndexedDB.

## Local Development
```powershell
npm.cmd install
npm.cmd run dev
```
Open http://localhost:3000.
