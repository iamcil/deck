import type {
  Deck,
  Flashcard,
  ImportCardDraft,
  ImportDeckGroup,
  ParsedImportResult,
} from '../types/deck';

function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*\n([\s\S]*?)\n```$/i);
  if (fenceMatch) {
    return fenceMatch[1].trim();
  }
  return trimmed;
}

function normalizeString(val: unknown): string {
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  return '';
}

function extractCardDraft(item: unknown): ImportCardDraft | null {
  if (!item || typeof item !== 'object') return null;
  const obj = item as Record<string, unknown>;

  const front = normalizeString(
    obj.front ?? obj.question ?? obj.prompt ?? obj.term ?? obj.q,
  );
  const back = normalizeString(
    obj.back ?? obj.answer ?? obj.definition ?? obj.response ?? obj.a,
  );

  if (!front || !back) return null;

  const srs =
    typeof obj.reps === 'number' || typeof obj.interval === 'number'
      ? {
          reps: typeof obj.reps === 'number' ? obj.reps : 0,
          interval: typeof obj.interval === 'number' ? obj.interval : 0,
          ease: typeof obj.ease === 'number' ? obj.ease : 2.5,
          lapses: typeof obj.lapses === 'number' ? obj.lapses : 0,
          dueAt: typeof obj.dueAt === 'number' ? obj.dueAt : undefined,
          lastReviewedAt:
            typeof obj.lastReviewedAt === 'number' ? obj.lastReviewedAt : null,
          suspended: typeof obj.suspended === 'boolean' ? obj.suspended : false,
        }
      : undefined;

  return {
    front,
    back,
    srs,
  };
}

export function parseImportJson(
  rawInput: string,
  fallbackDeckName = 'Imported Deck',
): ParsedImportResult {
  const cleaned = stripCodeFences(rawInput);
  if (!cleaned) {
    return {
      ok: false,
      error: 'Paste JSON content or use "Paste from Clipboard" to preview cards.',
      groups: [],
      totalCards: 0,
      skippedInvalid: 0,
      sourceKind: 'single-deck',
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid JSON syntax';
    return {
      ok: false,
      error: `Invalid JSON: ${message}`,
      groups: [],
      totalCards: 0,
      skippedInvalid: 0,
      sourceKind: 'single-deck',
    };
  }

  let skippedInvalid = 0;

  if (
    parsed &&
    typeof parsed === 'object' &&
    !Array.isArray(parsed) &&
    Array.isArray((parsed as Record<string, unknown>).decks) &&
    Array.isArray((parsed as Record<string, unknown>).cards)
  ) {
    const obj = parsed as { decks: unknown[]; cards: unknown[] };
    const deckMap = new Map<string, ImportDeckGroup>();

    for (const d of obj.decks) {
      if (!d || typeof d !== 'object') continue;
      const deckObj = d as Record<string, unknown>;
      const id = normalizeString(deckObj.id) || normalizeString(deckObj.name);
      const name = normalizeString(deckObj.name ?? deckObj.title) || fallbackDeckName;
      const description = normalizeString(deckObj.description);
      if (id) {
        deckMap.set(id, { deckName: name, description, cards: [] });
      }
    }

    for (const c of obj.cards) {
      const draft = extractCardDraft(c);
      if (!draft) {
        skippedInvalid += 1;
        continue;
      }
      const deckId = normalizeString((c as Record<string, unknown>).deckId);
      const target =
        (deckId && deckMap.get(deckId)) ||
        deckMap.values().next().value ||
        (() => {
          const group: ImportDeckGroup = {
            deckName: fallbackDeckName,
            description: '',
            cards: [],
          };
          deckMap.set('__fallback__', group);
          return group;
        })();
      target.cards.push(draft);
    }

    const groups = Array.from(deckMap.values()).filter((g) => g.cards.length > 0);
    const totalCards = groups.reduce((acc, g) => acc + g.cards.length, 0);

    if (totalCards === 0) {
      return {
        ok: false,
        error: 'Backup JSON contained 0 valid cards with front/back fields.',
        groups: [],
        totalCards: 0,
        skippedInvalid,
        sourceKind: 'backup',
      };
    }

    return {
      ok: true,
      groups,
      totalCards,
      skippedInvalid,
      sourceKind: 'backup',
    };
  }

  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    const obj = parsed as Record<string, unknown>;
    const rawCards = Array.isArray(obj.cards)
      ? obj.cards
      : Array.isArray(obj.items)
        ? obj.items
        : null;

    if (!rawCards) {
      return {
        ok: false,
        error: 'Expected a "cards" array on the JSON object, or a top-level array of cards.',
        groups: [],
        totalCards: 0,
        skippedInvalid: 0,
        sourceKind: 'single-deck',
      };
    }

    const deckName =
      normalizeString(obj.name ?? obj.title ?? obj.deckName) || fallbackDeckName;
    const description = normalizeString(obj.description ?? obj.summary);
    const cards: ImportCardDraft[] = [];

    for (const item of rawCards) {
      const draft = extractCardDraft(item);
      if (draft) cards.push(draft);
      else skippedInvalid += 1;
    }

    if (cards.length === 0) {
      return {
        ok: false,
        error: 'No valid cards found. Each card needs "front" and "back".',
        groups: [],
        totalCards: 0,
        skippedInvalid,
        sourceKind: 'single-deck',
      };
    }

    return {
      ok: true,
      groups: [{ deckName, description, cards }],
      totalCards: cards.length,
      skippedInvalid,
      sourceKind: 'single-deck',
    };
  }

  if (Array.isArray(parsed)) {
    if (parsed.length === 0) {
      return {
        ok: false,
        error: 'The JSON array is empty.',
        groups: [],
        totalCards: 0,
        skippedInvalid: 0,
        sourceKind: 'card-array',
      };
    }

    const looksLikeDeckArray = parsed.some(
      (item) =>
        item &&
        typeof item === 'object' &&
        Array.isArray((item as Record<string, unknown>).cards),
    );

    if (looksLikeDeckArray) {
      const groups: ImportDeckGroup[] = [];
      for (const item of parsed) {
        if (!item || typeof item !== 'object') continue;
        const obj = item as Record<string, unknown>;
        const rawCards = Array.isArray(obj.cards) ? obj.cards : [];
        const cards: ImportCardDraft[] = [];
        for (const c of rawCards) {
          const draft = extractCardDraft(c);
          if (draft) cards.push(draft);
          else skippedInvalid += 1;
        }
        if (cards.length > 0) {
          groups.push({
            deckName: normalizeString(obj.name ?? obj.title) || fallbackDeckName,
            description: normalizeString(obj.description),
            cards,
          });
        }
      }

      const totalCards = groups.reduce((acc, g) => acc + g.cards.length, 0);
      if (totalCards === 0) {
        return {
          ok: false,
          error: 'No valid cards found inside the deck array.',
          groups: [],
          totalCards: 0,
          skippedInvalid,
          sourceKind: 'deck-array',
        };
      }

      return {
        ok: true,
        groups,
        totalCards,
        skippedInvalid,
        sourceKind: 'deck-array',
      };
    }

    const cards: ImportCardDraft[] = [];
    for (const item of parsed) {
      const draft = extractCardDraft(item);
      if (draft) cards.push(draft);
      else skippedInvalid += 1;
    }

    if (cards.length === 0) {
      return {
        ok: false,
        error: 'No valid cards found. Each item requires "front" and "back".',
        groups: [],
        totalCards: 0,
        skippedInvalid,
        sourceKind: 'card-array',
      };
    }

    return {
      ok: true,
      groups: [{ deckName: fallbackDeckName, description: '', cards }],
      totalCards: cards.length,
      skippedInvalid,
      sourceKind: 'card-array',
    };
  }

  return {
    ok: false,
    error: 'Unsupported JSON structure. Provide an object with "cards" or an array of cards.',
    groups: [],
    totalCards: 0,
    skippedInvalid: 0,
    sourceKind: 'single-deck',
  };
}

export function exportDeckJson(deck: Deck, cards: Flashcard[]): string {
  const deckCards = cards
    .filter((c) => c.deckId === deck.id)
    .map((c) => ({
      front: c.front,
      back: c.back,
      reps: c.reps,
      interval: c.interval,
      ease: c.ease,
      lapses: c.lapses,
      dueAt: c.dueAt,
      lastReviewedAt: c.lastReviewedAt,
      ...(c.suspended ? { suspended: true } : {}),
    }));

  return JSON.stringify(
    {
      name: deck.name,
      description: deck.description,
      cards: deckCards,
    },
    null,
    2,
  );
}

export function exportLibraryJson(decks: Deck[], cards: Flashcard[]): string {
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      decks,
      cards,
    },
    null,
    2,
  );
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
