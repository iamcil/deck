import type { CardState, DeckStats, Flashcard, Rating } from '../types/deck';

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

export function getCardState(card: Flashcard): CardState {
  if (card.suspended) return 'suspended';
  if (card.reps === 0 && card.lastReviewedAt === null) return 'new';
  if (card.interval < 6 || card.reps < 2) return 'learning';
  return 'review';
}

export function isCardDue(card: Flashcard, now: number = Date.now()): boolean {
  if (card.suspended) return false;
  return card.dueAt <= now;
}

export interface ReviewOutcome {
  reps: number;
  interval: number;
  ease: number;
  lapses: number;
  dueAt: number;
  lastReviewedAt: number;
}

export function computeNextReview(
  card: Flashcard,
  rating: Rating,
  now: number = Date.now(),
): ReviewOutcome {
  let reps = card.reps;
  let interval = card.interval;
  let ease = card.ease || 2.5;
  let lapses = card.lapses;
  let dueAt = now;

  if (rating === 1) {
    reps = 0;
    if (card.reps > 0) {
      lapses += 1;
    }
    ease = Math.max(1.3, Number((ease - 0.2).toFixed(2)));
    interval = 0;
    dueAt = now + MINUTE_MS;
  } else if (rating === 2) {
    ease = Math.max(1.3, Number((ease - 0.15).toFixed(2)));
    if (reps === 0) {
      reps = 1;
      interval = 0.5;
      dueAt = now + 12 * HOUR_MS;
    } else {
      interval = Math.max(1, Math.round(Math.max(1, interval) * 1.2));
      dueAt = now + interval * DAY_MS;
    }
  } else if (rating === 3) {
    if (reps === 0) {
      reps = 1;
      interval = 1;
    } else if (reps === 1) {
      reps = 2;
      interval = 6;
    } else {
      reps += 1;
      interval = Math.max(interval + 1, Math.round(interval * ease));
    }
    dueAt = now + interval * DAY_MS;
  } else {
    ease = Math.min(3.5, Number((ease + 0.15).toFixed(2)));
    if (reps === 0) {
      reps = 1;
      interval = 4;
    } else {
      reps += 1;
      interval = Math.max(
        interval + 2,
        Math.round(Math.max(1, interval) * ease * 1.3),
      );
    }
    dueAt = now + interval * DAY_MS;
  }

  return {
    reps,
    interval,
    ease,
    lapses,
    dueAt,
    lastReviewedAt: now,
  };
}

/**
 * Weighted priority score deciding which card to teach next.
 * HIGHER weight = higher urgency to show next.
 *
 * Weights combine 4 signals:
 * 1. Schedule readiness (overdue vs future interval)
 * 2. Difficulty (lower SM-2 ease factor adds urgency)
 * 3. Lapses (forgotten cards gain persistent priority weight)
 * 4. Novelty (unseen cards slot ahead of well-known reviews, below missed/due cards)
 */
export function computeCardPriorityWeight(
  card: Flashcard,
  now: number = Date.now(),
): number {
  const ease = card.ease || 2.5;
  const difficultyWeight = (2.5 - ease) * 45;
  const lapseWeight = card.lapses * 22;

  if (card.lastReviewedAt === null) {
    // Unseen cards have solid baseline urgency (60), ordered slightly by age
    const ageHours = Math.min(72, Math.max(0, (now - card.createdAt) / HOUR_MS));
    return 60 + ageHours * 0.25;
  }

  const hoursDelta = (now - card.dueAt) / HOUR_MS;

  if (hoursDelta >= 0) {
    // Due or overdue: strong base weight (80) + overdue hours + difficulty/lapses
    return 80 + Math.min(120, hoursDelta * 2.5) + difficultyWeight + lapseWeight;
  }

  // Not yet due (continuous study mode): negative distance scaled gently,
  // offset by difficulty, lapses, and low streak so weaker cards stay near the top
  const futurePenalty = Math.min(95, Math.abs(hoursDelta) * 0.85);
  const lowRepBoost = card.reps === 0 ? 35 : Math.max(0, 15 - card.reps * 4);
  return 50 - futurePenalty + difficultyWeight + lapseWeight + lowRepBoost;
}

/**
 * Picks the next card using weighted adaptive priority across selected decks,
 * avoiding immediate back-to-back repeats when alternatives exist.
 */
export function pickNextAdaptiveCard(
  cards: Flashcard[],
  options: {
    selectedDeckIds?: string[] | 'all';
    recentIds?: string[];
    now?: number;
  } = {},
): Flashcard | null {
  const { selectedDeckIds = 'all', recentIds = [], now = Date.now() } = options;

  const deckSet =
    selectedDeckIds === 'all' ? null : new Set(selectedDeckIds);

  const active = cards.filter(
    (c) => !c.suspended && (deckSet === null || deckSet.has(c.deckId)),
  );

  if (active.length === 0) return null;
  if (active.length === 1) return active[0];

  const recentSet = new Set(recentIds.slice(-Math.min(2, active.length - 1)));
  const candidates = active.filter((c) => !recentSet.has(c.id));
  const pool = candidates.length > 0 ? candidates : active;

  const weighted = pool.map((card) => ({
    card,
    weight: computeCardPriorityWeight(card, now),
  }));

  weighted.sort((a, b) => b.weight - a.weight);
  return weighted[0].card;
}

export function computeDeckStats(
  cards: Flashcard[],
  now: number = Date.now(),
): DeckStats {
  let due = 0;
  let newCount = 0;
  let learning = 0;
  let mastered = 0;
  let suspended = 0;
  let reviewedTotal = 0;
  let passedCount = 0;

  for (const card of cards) {
    const state = getCardState(card);
    if (state === 'suspended') {
      suspended += 1;
      continue;
    }
    if (isCardDue(card, now)) {
      due += 1;
    }
    if (state === 'new') {
      newCount += 1;
    } else if (state === 'learning') {
      learning += 1;
    } else if (state === 'review') {
      mastered += 1;
    }

    if (card.lastReviewedAt !== null) {
      reviewedTotal += 1;
      if (card.lapses === 0 || card.reps >= 2) {
        passedCount += 1;
      }
    }
  }

  const retentionPct =
    reviewedTotal > 0 ? Math.round((passedCount / reviewedTotal) * 100) : 0;

  return {
    total: cards.length,
    due,
    newCount,
    learning,
    mastered,
    suspended,
    retentionPct,
  };
}
