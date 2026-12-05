import type { AppSettings, Rating, ViewId } from '../types/deck';

export const APP_VERSION = 'v1.0.0';

export const STORAGE_KEYS = {
  THEME: 'deck_theme',
  ZOOM: 'deck_app_zoom',
  SIDEBAR_HIDDEN: 'deck_sidebar_hidden',
  DECKS: 'deck_decks_v1',
  CARDS: 'deck_cards_v1',
  REVIEWS: 'deck_reviews_v1',
  SETTINGS: 'deck_settings_v1',
  INITIALIZED: 'deck_initialized_v1',
} as const;

export const DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: true,
};

export const MIN_ZOOM = 0.7;
export const MAX_ZOOM = 1.8;
export const ZOOM_STEP = 0.1;

export interface NavItemConfig {
  id: ViewId;
  label: string;
  section: 'primary' | 'footer';
}

export const NAV_ITEMS: NavItemConfig[] = [
  { id: 'home', label: 'Home', section: 'primary' },
  { id: 'decks', label: 'Decks', section: 'primary' },
  { id: 'keybinds', label: 'Keybinds', section: 'footer' },
  { id: 'settings', label: 'Settings', section: 'footer' },
];

export const RATING_CONFIG: Record<
  Rating,
  { label: string; key: string; description: string }
> = {
  1: { label: 'Again', key: '1', description: 'Missed — bring back soon' },
  2: { label: 'Hard', key: '2', description: 'Recalled with effort' },
  3: { label: 'Good', key: '3', description: 'Standard recall' },
  4: { label: 'Easy', key: '4', description: 'Instant recall' },
};

export interface ShortcutEntry {
  keys: string[];
  action: string;
  scope: 'Home' | 'Navigation' | 'Decks' | 'Global';
}

export const SHORTCUT_GROUPS: ShortcutEntry[] = [
  { keys: ['Space', 'Enter'], action: 'Reveal card back / flip card', scope: 'Home' },
  { keys: ['1'], action: 'Rate card as Again', scope: 'Home' },
  { keys: ['2'], action: 'Rate card as Hard', scope: 'Home' },
  { keys: ['3'], action: 'Rate card as Good', scope: 'Home' },
  { keys: ['4'], action: 'Rate card as Easy', scope: 'Home' },
  { keys: ['Z'], action: 'Undo last review rating', scope: 'Home' },
  { keys: ['E'], action: 'Edit current card', scope: 'Home' },
  { keys: ['S'], action: 'Suspend current card', scope: 'Home' },
  { keys: ['G', 'H'], action: 'Go to Home', scope: 'Navigation' },
  { keys: ['G', 'D'], action: 'Go to Decks', scope: 'Navigation' },
  { keys: ['G', ','], action: 'Go to Settings', scope: 'Navigation' },
  { keys: ['B'], action: 'Hide or show navigation sidebar', scope: 'Navigation' },
  { keys: ['J', 'K'], action: 'Move selection down / up in Decks', scope: 'Decks' },
  { keys: ['Enter'], action: 'Study selected deck', scope: 'Decks' },
  { keys: ['N'], action: 'Create new deck', scope: 'Decks' },
  { keys: ['/'], action: 'Focus nearest search input', scope: 'Global' },
  { keys: ['?'], action: 'Open keyboard shortcuts modal', scope: 'Global' },
  { keys: ['Ctrl/Cmd', '+'], action: 'Zoom interface in', scope: 'Global' },
  { keys: ['Ctrl/Cmd', '-'], action: 'Zoom interface out', scope: 'Global' },
  { keys: ['Ctrl/Cmd', '0'], action: 'Reset interface zoom', scope: 'Global' },
  { keys: ['Esc'], action: 'Close active modal, dropdown, or drawer', scope: 'Global' },
];

export const SAMPLE_IMPORT_JSON = `{
  "name": "HTTP & Web Caching",
  "description": "Cache headers, conditional requests, and status semantics.",
  "cards": [
    {
      "front": "What does Cache-Control: no-cache actually mean?",
      "back": "The response CAN be stored in caches, but it MUST be revalidated with the origin server before reuse."
    },
    {
      "front": "Which request header pairs with an ETag response header for conditional validation?",
      "back": "If-None-Match"
    },
    {
      "front": "What HTTP status code signals that a resource has permanently moved AND preserves the HTTP method?",
      "back": "308 Permanent Redirect"
    }
  ]
}`;

export const AI_PROMPT_TEMPLATE = `Generate 10 concise flashcards on [TOPIC] as valid JSON matching this schema. Output JSON only:
{
  "name": "Deck Name",
  "description": "One-sentence summary of the deck.",
  "cards": [
    {
      "front": "Clear, atomic question or prompt",
      "back": "Direct, accurate answer"
    }
  ]
}`;
