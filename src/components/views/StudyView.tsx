import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Edit3,
  Flame,
  Layers,
  PauseCircle,
  Undo2,
} from 'lucide-react';
import { RATING_CONFIG } from '../../lib/constants';
import {
  playFlipSound,
  playRatingSound,
  playStreakSound,
} from '../../lib/sound';
import { getCardState, pickNextAdaptiveCard } from '../../lib/srs';
import type {
  AppSettings,
  Deck,
  Flashcard,
  Rating,
} from '../../types/deck';
import { Button } from '../ui/Button';
import { FormattedText } from '../ui/FormattedText';
import { IconButton } from '../ui/IconButton';
import { MultiDeckDropdown } from '../ui/MultiDeckDropdown';
import { StatusBadge } from '../ui/StatusBadge';

interface StudyViewProps {
  decks: Deck[];
  cards: Flashcard[];
  settings: AppSettings;
  selectedDeckIds: string[] | 'all';
  onSelectDeckIds: (deckIds: string[] | 'all') => void;
  onRateCard: (cardId: string, rating: Rating) => { logId: string; prevCard: Flashcard };
  onUndoReview: (prevCard: Flashcard, logId: string) => void;
  onSuspendCard: (cardId: string) => void;
  onEditCard: (card: Flashcard) => void;
  onGoToDecks: () => void;
  isModalOpen: boolean;
}

interface UndoSnapshot {
  prevCard: Flashcard;
  logId: string;
  recentIds: string[];
  streak: number;
  score: number;
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return false;
}

export function StudyView({
  decks,
  cards,
  settings,
  selectedDeckIds,
  onSelectDeckIds,
  onRateCard,
  onUndoReview,
  onSuspendCard,
  onEditCard,
  onGoToDecks,
  isModalOpen,
}: StudyViewProps) {
  const [currentCardId, setCurrentCardId] = useState<string | null>(null);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [streak, setStreak] = useState(0);
  const [score, setScore] = useState(0);
  const [undoStack, setUndoStack] = useState<UndoSnapshot[]>([]);
  const [exitDirection, setExitDirection] = useState<'left' | 'right' | null>(
    null,
  );
  const [enterKey, setEnterKey] = useState(0);

  const transitionTimerRef = useRef<number | null>(null);

  const deckMap = useMemo(
    () => new Map(decks.map((d) => [d.id, d])),
    [decks],
  );
  const cardMap = useMemo(
    () => new Map(cards.map((c) => [c.id, c])),
    [cards],
  );

  const selectedDeckSet = useMemo(
    () =>
      selectedDeckIds === 'all' ? null : new Set(selectedDeckIds),
    [selectedDeckIds],
  );

  const activeScopedCards = useMemo(() => {
    return cards.filter(
      (c) =>
        !c.suspended &&
        (selectedDeckSet === null || selectedDeckSet.has(c.deckId)),
    );
  }, [cards, selectedDeckSet]);

  // Keep currentCardId valid or pick the first weighted adaptive card
  useEffect(() => {
    const existing = currentCardId ? cardMap.get(currentCardId) : undefined;
    const isValid =
      existing &&
      !existing.suspended &&
      (selectedDeckSet === null || selectedDeckSet.has(existing.deckId));

    if (!isValid) {
      const next = pickNextAdaptiveCard(cards, {
        selectedDeckIds,
        recentIds,
      });
      setCurrentCardId(next?.id ?? null);
      setRevealed(false);
      setEnterKey((k) => k + 1);
    }
  }, [cards, cardMap, currentCardId, selectedDeckIds, selectedDeckSet, recentIds]);

  // Reset recent history when selected decks change
  useEffect(() => {
    setRecentIds([]);
    setUndoStack([]);
    setExitDirection(null);
    const next = pickNextAdaptiveCard(cards, { selectedDeckIds });
    setCurrentCardId(next?.id ?? null);
    setRevealed(false);
    setEnterKey((k) => k + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDeckIds]);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current) {
        window.clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  const currentCard = currentCardId ? cardMap.get(currentCardId) ?? null : null;

  const handleFlip = useCallback(() => {
    if (!currentCard || exitDirection) return;
    playFlipSound(settings.soundEnabled);
    setRevealed((prev) => !prev);
  }, [currentCard, exitDirection, settings.soundEnabled]);

  const advanceWithAnimation = useCallback(
    (
      direction: 'left' | 'right',
      nextRecentIds: string[],
      updatedCardsList?: Flashcard[],
    ) => {
      if (transitionTimerRef.current) {
        window.clearTimeout(transitionTimerRef.current);
      }
      setExitDirection(direction);

      transitionTimerRef.current = window.setTimeout(() => {
        const pool = updatedCardsList ?? cards;
        const nextCard = pickNextAdaptiveCard(pool, {
          selectedDeckIds,
          recentIds: nextRecentIds,
        });
        setCurrentCardId(nextCard?.id ?? null);
        setRevealed(false);
        setExitDirection(null);
        setEnterKey((k) => k + 1);
      }, 170);
    },
    [cards, selectedDeckIds],
  );

  const handleRate = useCallback(
    (rating: Rating) => {
      if (!currentCard || !revealed || exitDirection) return;

      const snapshot: UndoSnapshot = {
        prevCard: { ...currentCard },
        logId: '',
        recentIds: [...recentIds],
        streak,
        score,
      };

      const { logId, prevCard } = onRateCard(currentCard.id, rating);
      snapshot.logId = logId;
      snapshot.prevCard = prevCard;

      const nextStreak =
        rating >= 3 ? streak + 1 : rating === 2 ? streak : 0;
      const multiplier = nextStreak >= 10 ? 2 : nextStreak >= 5 ? 1.5 : 1;
      const basePoints =
        rating === 4 ? 15 : rating === 3 ? 10 : rating === 2 ? 5 : 0;
      const earned = Math.round(basePoints * multiplier);

      setStreak(nextStreak);
      setScore((s) => s + earned);

      playRatingSound(rating, settings.soundEnabled);
      if (nextStreak > 0 && nextStreak % 5 === 0) {
        playStreakSound(settings.soundEnabled);
      }

      const nextRecent = [...recentIds.slice(-4), currentCard.id];
      setUndoStack((prev) => [...prev.slice(-19), snapshot]);
      setRecentIds(nextRecent);

      const projectedCards = cards.map((c) => {
        if (c.id !== currentCard.id) return c;
        return {
          ...c,
          lastReviewedAt: Date.now(),
          reps: rating === 1 ? 0 : c.reps + 1,
          lapses: rating === 1 && c.reps > 0 ? c.lapses + 1 : c.lapses,
          dueAt:
            rating === 1
              ? Date.now() + 60_000
              : rating === 2
                ? Date.now() + 12 * 3600_000
                : rating === 3
                  ? Date.now() + Math.max(1, c.interval || 1) * 86_400_000
                  : Date.now() + Math.max(4, (c.interval || 2) * 2) * 86_400_000,
        };
      });

      const direction = rating <= 2 ? 'left' : 'right';
      advanceWithAnimation(direction, nextRecent, projectedCards);
    },
    [
      currentCard,
      revealed,
      exitDirection,
      recentIds,
      streak,
      score,
      onRateCard,
      settings.soundEnabled,
      cards,
      advanceWithAnimation,
    ],
  );

  const handleUndo = useCallback(() => {
    if (exitDirection) return;
    const last = undoStack[undoStack.length - 1];
    if (!last) return;
    onUndoReview(last.prevCard, last.logId);
    setRecentIds(last.recentIds);
    setStreak(last.streak);
    setScore(last.score);
    setCurrentCardId(last.prevCard.id);
    setUndoStack((prev) => prev.slice(0, -1));
    setRevealed(true);
    setEnterKey((k) => k + 1);
  }, [exitDirection, undoStack, onUndoReview]);

  const handleSuspendCurrent = useCallback(() => {
    if (!currentCard || exitDirection) return;
    onSuspendCard(currentCard.id);
    const remaining = cards.map((c) =>
      c.id === currentCard.id ? { ...c, suspended: true } : c,
    );
    advanceWithAnimation('left', recentIds, remaining);
  }, [
    currentCard,
    exitDirection,
    onSuspendCard,
    cards,
    recentIds,
    advanceWithAnimation,
  ]);

  useEffect(() => {
    if (isModalOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isTypingTarget(e.target)) return;

      const key = e.key.toLowerCase();

      if (key === 'z' && undoStack.length > 0) {
        e.preventDefault();
        handleUndo();
        return;
      }

      if (!currentCard || exitDirection) return;

      if (e.key === ' ' || e.key === 'Enter') {
        if (
          document.activeElement instanceof HTMLButtonElement &&
          document.activeElement.dataset.cardStage !== 'true'
        ) {
          return;
        }
        e.preventDefault();
        handleFlip();
        return;
      }

      if (revealed && (key === '1' || key === '2' || key === '3' || key === '4')) {
        e.preventDefault();
        handleRate(Number(key) as Rating);
        return;
      }

      if (key === 'e') {
        e.preventDefault();
        onEditCard(currentCard);
        return;
      }

      if (key === 's') {
        e.preventDefault();
        handleSuspendCurrent();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isModalOpen,
    currentCard,
    exitDirection,
    revealed,
    undoStack.length,
    handleUndo,
    handleFlip,
    handleRate,
    handleSuspendCurrent,
    onEditCard,
  ]);

  const currentDeck = currentCard ? deckMap.get(currentCard.deckId) : undefined;
  const cardState = currentCard ? getCardState(currentCard) : 'new';

  const cardMotionClass =
    exitDirection === 'left'
      ? 'animate-card-exit-left'
      : exitDirection === 'right'
        ? 'animate-card-exit-right'
        : 'animate-card-enter';

  const multiplierLabel = streak >= 10 ? '2x' : streak >= 5 ? '1.5x' : null;

  return (
    <div className="max-w-3xl mx-auto px-6 sm:px-8 py-6 sm:py-8 space-y-6">
      {/* Compact top bar — no big title */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <MultiDeckDropdown
            decks={decks}
            selectedDeckIds={selectedDeckIds}
            onChange={onSelectDeckIds}
            className="min-w-[200px]"
          />

          {undoStack.length > 0 && (
            <Button variant="outline" size="compact" onClick={handleUndo}>
              <Undo2 className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Undo</span>
            </Button>
          )}
        </div>

        {/* Gamified streak & score */}
        <div className="flex items-center gap-3 font-mono text-xs tabular-nums text-ink-subtle">
          <span
            className={[
              'inline-flex items-center gap-1.5 transition-colors',
              streak >= 3 ? 'text-ink-strong font-medium' : 'text-ink-subtle',
            ].join(' ')}
          >
            <Flame className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>{streak} streak</span>
            {multiplierLabel && (
              <span className="text-2xs text-ink-muted">
                ({multiplierLabel})
              </span>
            )}
          </span>
          <span aria-hidden="true">·</span>
          <span>{score} pts</span>
        </div>
      </div>

      {/* Physical Card Stack Stage */}
      {currentCard ? (
        <div className="max-w-xl mx-auto space-y-6 pt-4">
          <div className="relative pb-3">
            {activeScopedCards.length > 2 && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-6 bottom-0 top-4 rounded-[16px] bg-sidebar border border-line-subtle"
              />
            )}
            {activeScopedCards.length > 1 && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-3 bottom-1.5 top-2 rounded-[16px] bg-surface border border-line"
              />
            )}

            {/* Active Flashcard — no internal dividers */}
            <article
              key={`${currentCard.id}-${enterKey}`}
              className={[
                'relative z-10 bg-surface border border-line-strong rounded-[16px] p-6 sm:p-8 min-h-[340px] flex flex-col justify-between will-change-transform',
                cardMotionClass,
              ].join(' ')}
            >
              {/* Card top metadata */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-ink-subtle min-w-0">
                  <span className="font-medium text-ink-secondary truncate max-w-[200px]">
                    {currentDeck?.name ?? 'Deck'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <StatusBadge>
                    {cardState === 'new'
                      ? 'New'
                      : cardState === 'learning'
                        ? 'Learning'
                        : 'Review'}
                  </StatusBadge>
                </div>

                <div className="flex items-center gap-1">
                  <IconButton
                    variant="ghost"
                    size="md"
                    label="Edit card"
                    onClick={() => onEditCard(currentCard)}
                  >
                    <Edit3 className="w-4 h-4" strokeWidth={1.75} />
                  </IconButton>
                  <IconButton
                    variant="ghost"
                    size="md"
                    label="Suspend card"
                    onClick={handleSuspendCurrent}
                  >
                    <PauseCircle className="w-4 h-4" strokeWidth={1.75} />
                  </IconButton>
                </div>
              </div>

              {/* Card Body */}
              <div
                role="button"
                tabIndex={0}
                data-card-stage="true"
                onClick={handleFlip}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    e.stopPropagation();
                    handleFlip();
                  }
                }}
                className="flex-1 flex flex-col justify-center py-8 cursor-pointer focus:outline-none select-text"
              >
                <div className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-ink-strong text-center">
                  <FormattedText text={currentCard.front} />
                </div>

                {revealed && (
                  <div className="mt-8 text-base sm:text-lg text-ink-primary text-center">
                    <FormattedText text={currentCard.back} />
                  </div>
                )}
              </div>

              {/* Card bottom action */}
              <div className="flex items-center justify-center pt-2">
                {!revealed ? (
                  <Button
                    variant="primary"
                    className="w-full sm:w-auto min-w-[180px]"
                    onClick={handleFlip}
                  >
                    Show Answer
                  </Button>
                ) : (
                  <span className="text-xs text-ink-faint">
                    Choose how well you recalled it
                  </span>
                )}
              </div>
            </article>
          </div>

          {/* Rating Controls */}
          {revealed && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {([1, 2, 3, 4] as Rating[]).map((rating) => {
                const item = RATING_CONFIG[rating];
                return (
                  <button
                    key={rating}
                    type="button"
                    onClick={() => handleRate(rating)}
                    className={[
                      'flex items-center justify-center px-4 py-3 rounded-[12px] border text-sm font-medium transition-colors duration-150 cursor-pointer active:scale-[0.98]',
                      rating === 1
                        ? 'bg-danger-soft border-danger-line text-danger-ink hover:bg-danger-hover'
                        : rating === 3
                          ? 'bg-accent text-accent-fg border-transparent hover:bg-accent-hover'
                          : 'bg-surface border-line text-ink-strong hover:bg-hover',
                    ].join(' ')}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <section className="max-w-xl mx-auto bg-faint border border-line rounded-[16px] p-8 sm:p-10 text-center space-y-5">
          <div className="w-10 h-10 rounded-[12px] bg-surface border border-line mx-auto flex items-center justify-center text-ink-strong">
            <Layers className="w-5 h-5" strokeWidth={1.75} />
          </div>

          <div className="space-y-2 max-w-sm mx-auto">
            <h2 className="font-display text-xl font-semibold tracking-tight text-ink-strong">
              No active cards
            </h2>
            <p className="text-sm text-ink-subtle leading-relaxed">
              Add flashcards or import a JSON deck in Decks to start studying.
            </p>
          </div>

          <div className="flex items-center justify-center pt-1">
            <Button variant="primary" onClick={onGoToDecks}>
              Go to Decks
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}
