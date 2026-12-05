export type ViewId =
  | 'home'
  | 'decks'
  | 'cards'
  | 'import'
  | 'keybinds'
  | 'settings';

export type ThemeMode = 'light' | 'dark';

export type Rating = 1 | 2 | 3 | 4;

export type CardState = 'new' | 'learning' | 'review' | 'suspended';

export interface Flashcard {
  id: string;
  deckId: string;
  front: string;
  back: string;
  createdAt: number;
  updatedAt: number;
  reps: number;
  interval: number;
  ease: number;
  lapses: number;
  dueAt: number;
  lastReviewedAt: number | null;
  suspended?: boolean;
}

export interface Deck {
  id: string;
  name: string;
  description: string;
  createdAt: number;
  updatedAt: number;
}

export interface ReviewLog {
  id: string;
  cardId: string;
  deckId: string;
  rating: Rating;
  reviewedAt: number;
  intervalAfter: number;
}

export interface AppSettings {
  soundEnabled: boolean;
}

export type DuplicateStrategy = 'skip' | 'overwrite' | 'duplicate';

export interface ImportCardDraft {
  front: string;
  back: string;
  srs?: {
    reps?: number;
    interval?: number;
    ease?: number;
    lapses?: number;
    dueAt?: number;
    lastReviewedAt?: number | null;
    suspended?: boolean;
  };
}

export interface ImportDeckGroup {
  deckName: string;
  description: string;
  cards: ImportCardDraft[];
}

export interface ParsedImportResult {
  ok: boolean;
  error?: string;
  groups: ImportDeckGroup[];
  totalCards: number;
  skippedInvalid: number;
  sourceKind: 'single-deck' | 'deck-array' | 'card-array' | 'backup';
}

export interface DeckStats {
  total: number;
  due: number;
  newCount: number;
  learning: number;
  mastered: number;
  suspended: number;
  retentionPct: number;
}
