import {
  DEFAULT_PERSONAL_PROFILE,
  DEFAULT_SETTINGS,
  type AppSettings,
  type LoggedMeal,
  type SavedMealTemplate,
} from "./nutrition-schema";

const DB_NAME = "macrolens_nutrition_db";
const DB_VERSION = 2;
const MEALS_STORE = "meals";
const TEMPLATES_STORE = "saved_meals";
const SETTINGS_STORAGE_KEY = "macrolens_settings_v1";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isBrowser() || !("indexedDB" in window)) {
      reject(new Error("IndexedDB is not available in this environment."));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(MEALS_STORE)) {
        const store = db.createObjectStore(MEALS_STORE, { keyPath: "id" });
        store.createIndex("dateKey", "dateKey", { unique: false });
        store.createIndex("loggedAt", "loggedAt", { unique: false });
      }
      if (!db.objectStoreNames.contains(TEMPLATES_STORE)) {
        const templates = db.createObjectStore(TEMPLATES_STORE, {
          keyPath: "id",
        });
        templates.createIndex("useCount", "useCount", { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Failed to open IndexedDB."));
  });
}

export async function getAllMeals(): Promise<LoggedMeal[]> {
  if (!isBrowser()) return [];
  try {
    const db = await openDB();
    return await new Promise<LoggedMeal[]>((resolve, reject) => {
      const tx = db.transaction(MEALS_STORE, "readonly");
      const store = tx.objectStore(MEALS_STORE);
      const request = store.getAll();
      request.onsuccess = () => {
        const rows = (request.result as LoggedMeal[]) ?? [];
        rows.sort(
          (a, b) =>
            new Date(b.loggedAt).getTime() - new Date(a.loggedAt).getTime()
        );
        resolve(rows);
      };
      request.onerror = () => reject(request.error);
    });
  } catch {
    return [];
  }
}

export async function saveMeal(meal: LoggedMeal): Promise<void> {
  if (!isBrowser()) return;
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(MEALS_STORE, "readwrite");
    const store = tx.objectStore(MEALS_STORE);
    const request = store.put(meal);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function deleteMeal(id: string): Promise<void> {
  if (!isBrowser()) return;
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(MEALS_STORE, "readwrite");
    const store = tx.objectStore(MEALS_STORE);
    const request = store.delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function clearAllMeals(): Promise<void> {
  if (!isBrowser()) return;
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(MEALS_STORE, "readwrite");
    const store = tx.objectStore(MEALS_STORE);
    const request = store.clear();
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function getAllSavedTemplates(): Promise<SavedMealTemplate[]> {
  if (!isBrowser()) return [];
  try {
    const db = await openDB();
    return await new Promise<SavedMealTemplate[]>((resolve, reject) => {
      const tx = db.transaction(TEMPLATES_STORE, "readonly");
      const store = tx.objectStore(TEMPLATES_STORE);
      const request = store.getAll();
      request.onsuccess = () => {
        const rows = (request.result as SavedMealTemplate[]) ?? [];
        rows.sort((a, b) => {
          if (b.useCount !== a.useCount) return b.useCount - a.useCount;
          return (
            new Date(b.lastUsedAt ?? b.createdAt).getTime() -
            new Date(a.lastUsedAt ?? a.createdAt).getTime()
          );
        });
        resolve(rows);
      };
      request.onerror = () => reject(request.error);
    });
  } catch {
    return [];
  }
}

export async function saveMealTemplate(
  template: SavedMealTemplate
): Promise<void> {
  if (!isBrowser()) return;
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(TEMPLATES_STORE, "readwrite");
    const store = tx.objectStore(TEMPLATES_STORE);
    const request = store.put(template);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function deleteMealTemplate(id: string): Promise<void> {
  if (!isBrowser()) return;
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(TEMPLATES_STORE, "readwrite");
    const store = tx.objectStore(TEMPLATES_STORE);
    const request = store.delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export function loadSettings(): AppSettings {
  if (!isBrowser()) return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      goals: {
        ...DEFAULT_SETTINGS.goals,
        ...(parsed.goals ?? {}),
      },
      personalProfile: {
        ...DEFAULT_PERSONAL_PROFILE,
        ...(parsed.personalProfile ?? {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}
