import {
  DEFAULT_SETTINGS,
  MAX_ZOOM,
  MIN_ZOOM,
  STORAGE_KEYS,
} from './constants';
import { createSeedData } from './seedData';
import type {
  AppSettings,
  Deck,
  Flashcard,
  ReviewLog,
  ThemeMode,
} from '../types/deck';

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    if (saved === 'light' || saved === 'dark') return saved;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ) {
      return 'dark';
    }
  } catch {
    // ignore
  }
  return 'light';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  } catch {
    // ignore
  }
}

export function loadZoom(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ZOOM);
    if (!raw) return 1;
    const num = Number(raw);
    if (Number.isFinite(num)) {
      return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(num.toFixed(2))));
    }
  } catch {
    // ignore
  }
  return 1;
}

export function saveZoom(zoom: number): void {
  try {
    localStorage.setItem(STORAGE_KEYS.ZOOM, String(Number(zoom.toFixed(2))));
  } catch {
    // ignore
  }
}

export function loadSidebarHidden(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEYS.SIDEBAR_HIDDEN) === 'true';
  } catch {
    return false;
  }
}

export function saveSidebarHidden(hidden: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SIDEBAR_HIDDEN, String(hidden));
  } catch {
    // ignore
  }
}

export function loadLibrary(): {
  decks: Deck[];
  cards: Flashcard[];
  reviews: ReviewLog[];
  settings: AppSettings;
} {
  try {
    const initialized = localStorage.getItem(STORAGE_KEYS.INITIALIZED);
    const rawDecks = localStorage.getItem(STORAGE_KEYS.DECKS);
    const rawCards = localStorage.getItem(STORAGE_KEYS.CARDS);
    const rawReviews = localStorage.getItem(STORAGE_KEYS.REVIEWS);
    const rawSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);

    const settings: AppSettings = {
      ...DEFAULT_SETTINGS,
      ...safeParse<Partial<AppSettings>>(rawSettings, {}),
    };

    if (!initialized && !rawDecks && !rawCards) {
      const seed = createSeedData();
      localStorage.setItem(STORAGE_KEYS.DECKS, JSON.stringify(seed.decks));
      localStorage.setItem(STORAGE_KEYS.CARDS, JSON.stringify(seed.cards));
      localStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'seeded');
      return {
        decks: seed.decks,
        cards: seed.cards,
        reviews: [],
        settings,
      };
    }

    const decks = safeParse<Deck[]>(rawDecks, []);
    const cards = safeParse<Flashcard[]>(rawCards, []);
    const reviews = safeParse<ReviewLog[]>(rawReviews, []);

    return { decks, cards, reviews, settings };
  } catch {
    const seed = createSeedData();
    return {
      decks: seed.decks,
      cards: seed.cards,
      reviews: [],
      settings: DEFAULT_SETTINGS,
    };
  }
}

export function saveDecks(decks: Deck[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.DECKS, JSON.stringify(decks));
    localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'active');
  } catch {
    // ignore quota errors gracefully
  }
}

export function saveCards(cards: Flashcard[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.CARDS, JSON.stringify(cards));
    localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'active');
  } catch {
    // ignore
  }
}

export function saveReviews(reviews: ReviewLog[]): void {
  try {
    // Keep last 5000 review logs to stay lean in localStorage
    const trimmed = reviews.slice(-5000);
    localStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify(trimmed));
  } catch {
    // ignore
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function clearAllLibraryData(): void {
  try {
    localStorage.setItem(STORAGE_KEYS.DECKS, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.CARDS, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'empty');
  } catch {
    // ignore
  }
}

export function estimateStorageBytes(): number {
  try {
    let total = 0;
    for (const key of Object.values(STORAGE_KEYS)) {
      const val = localStorage.getItem(key);
      if (val) total += val.length * 2; // UTF-16 approximation
    }
    return total;
  } catch {
    return 0;
  }
}
