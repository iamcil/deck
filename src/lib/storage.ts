import {
  DEFAULT_SETTINGS,
  MAX_ZOOM,
  MIN_ZOOM,
  STORAGE_KEYS,
} from './constants';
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

    const parsedSettings = safeParse<
      Partial<AppSettings> & { soundEnabled?: boolean }
    >(rawSettings, {});
    const resolvedVolume =
      typeof parsedSettings.soundVolume === 'number' &&
      Number.isFinite(parsedSettings.soundVolume)
        ? Math.min(1, Math.max(0, parsedSettings.soundVolume))
        : DEFAULT_SETTINGS.soundVolume;
    const resolvedMuted =
      typeof parsedSettings.soundMuted === 'boolean'
        ? parsedSettings.soundMuted
        : parsedSettings.soundEnabled === false;

    const settings: AppSettings = {
      soundMuted: resolvedMuted,
      soundVolume: resolvedVolume,
    };

    const TEMPLATE_DECK_IDS = new Set([
      'deck-vim-keys',
      'deck-systems',
      'deck-typography',
    ]);
    const TEMPLATES_CLEARED_KEY = 'deck_templates_cleared_v1';

    if (!initialized && !rawDecks && !rawCards) {
      localStorage.setItem(STORAGE_KEYS.DECKS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.CARDS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'empty');
      localStorage.setItem(TEMPLATES_CLEARED_KEY, '1');
      return {
        decks: [],
        cards: [],
        reviews: [],
        settings,
      };
    }

    let decks = safeParse<Deck[]>(rawDecks, []);
    let cards = safeParse<Flashcard[]>(rawCards, []);
    let reviews = safeParse<ReviewLog[]>(rawReviews, []);

    if (!localStorage.getItem(TEMPLATES_CLEARED_KEY)) {
      const hadTemplates = decks.some((d) => TEMPLATE_DECK_IDS.has(d.id));
      if (hadTemplates || initialized === 'seeded') {
        decks = decks.filter((d) => !TEMPLATE_DECK_IDS.has(d.id));
        cards = cards.filter((c) => !TEMPLATE_DECK_IDS.has(c.deckId));
        reviews = reviews.filter((r) => !TEMPLATE_DECK_IDS.has(r.deckId));
        localStorage.setItem(STORAGE_KEYS.DECKS, JSON.stringify(decks));
        localStorage.setItem(STORAGE_KEYS.CARDS, JSON.stringify(cards));
        localStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify(reviews));
        localStorage.setItem(
          STORAGE_KEYS.INITIALIZED,
          decks.length > 0 ? 'active' : 'empty',
        );
      }
      localStorage.setItem(TEMPLATES_CLEARED_KEY, '1');
    }

    return { decks, cards, reviews, settings };
  } catch {
    return {
      decks: [],
      cards: [],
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
