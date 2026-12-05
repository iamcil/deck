import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Edit3,
  PauseCircle,
  PlayCircle,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { computeCardPriorityWeight, getCardState } from '../../lib/srs';
import type { CardState, Deck, Flashcard } from '../../types/deck';
import { Button } from '../ui/Button';
import { IconButton } from '../ui/IconButton';
import { SearchInput } from '../ui/SearchInput';
import { SelectDropdown } from '../ui/SelectDropdown';
import { StatusBadge } from '../ui/StatusBadge';

interface CardsViewProps {
  decks: Deck[];
  cards: Flashcard[];
  initialDeckFilter?: string;
  onBackToDecks: () => void;
  onCreateCard: (deckId?: string) => void;
  onEditCard: (card: Flashcard) => void;
  onDeleteCard: (card: Flashcard) => void;
  onToggleSuspendCard: (cardId: string) => void;
  onResetCardProgress: (cardId: string) => void;
  isModalOpen: boolean;
}

type StateFilter = 'all' | CardState;

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

export function CardsView({
  decks,
  cards,
  initialDeckFilter = 'all',
  onBackToDecks,
  onCreateCard,
  onEditCard,
  onDeleteCard,
  onToggleSuspendCard,
  onResetCardProgress,
  isModalOpen,
}: CardsViewProps) {
  const [search, setSearch] = useState('');
  const [deckFilter, setDeckFilter] = useState<string>(initialDeckFilter);
  const [stateFilter, setStateFilter] = useState<StateFilter>('all');

  useEffect(() => {
    setDeckFilter(initialDeckFilter);
  }, [initialDeckFilter]);

  const deckMap = useMemo(
    () => new Map(decks.map((d) => [d.id, d.name])),
    [decks],
  );

  useEffect(() => {
    if (isModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isTypingTarget(e.target)) return;
      if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        onCreateCard(deckFilter === 'all' ? undefined : deckFilter);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen, deckFilter, onCreateCard]);

  const filteredCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = Date.now();

    return cards
      .filter((card) => {
        if (deckFilter !== 'all' && card.deckId !== deckFilter) return false;
        if (stateFilter !== 'all' && getCardState(card) !== stateFilter) {
          return false;
        }
        if (q) {
          const hay = `${card.front} ${card.back}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          computeCardPriorityWeight(b, now) - computeCardPriorityWeight(a, now),
      );
  }, [cards, deckFilter, stateFilter, search]);

  return (
    <div className="max-w-5xl mx-auto px-6 sm:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <button
            type="button"
            onClick={onBackToDecks}
            className="inline-flex items-center gap-1.5 text-xs text-ink-muted hover:text-ink-strong transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
            Back to Decks
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink-strong">
            Cards
          </h1>
          <div className="flex items-center gap-2 text-xs text-ink-subtle font-mono tabular-nums">
            <span>{filteredCards.length} shown</span>
            <span aria-hidden="true">·</span>
            <span>{cards.length} total</span>
          </div>
        </div>

        <Button
          variant="primary"
          disabled={decks.length === 0}
          onClick={() =>
            onCreateCard(deckFilter === 'all' ? undefined : deckFilter)
          }
        >
          <Plus className="w-4 h-4" strokeWidth={1.75} />
          New Card
        </Button>
      </div>

      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="flex-1">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search front or back..."
            ariaLabel="Search cards"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <SelectDropdown
            label="Deck"
            value={deckFilter}
            onChange={setDeckFilter}
            options={[
              { value: 'all', label: 'All Decks', meta: `${cards.length}` },
              ...decks.map((d) => ({
                value: d.id,
                label: d.name,
                meta: `${cards.filter((c) => c.deckId === d.id).length}`,
              })),
            ]}
          />

          <SelectDropdown
            label="State"
            value={stateFilter}
            onChange={(val) => setStateFilter(val as StateFilter)}
            options={[
              { value: 'all', label: 'All States' },
              { value: 'new', label: 'New' },
              { value: 'learning', label: 'Learning' },
              { value: 'review', label: 'Review' },
              { value: 'suspended', label: 'Suspended' },
            ]}
          />
        </div>
      </div>

      {filteredCards.length > 0 ? (
        <div className="bg-surface border border-line rounded-[12px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-line text-xs font-medium text-ink-muted bg-sidebar">
                  <th className="py-3 px-4">Front / Back</th>
                  <th className="py-3 px-4 hidden md:table-cell">Deck</th>
                  <th className="py-3 px-4">State</th>
                  <th className="py-3 px-4 text-right hidden sm:table-cell">
                    Streak
                  </th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-subtle text-sm">
                {filteredCards.map((card) => {
                  const state = getCardState(card);
                  const stateLabel =
                    state === 'new'
                      ? 'New'
                      : state === 'learning'
                        ? 'Learning'
                        : state === 'suspended'
                          ? 'Suspended'
                          : 'Review';

                  return (
                    <tr
                      key={card.id}
                      className="hover:bg-hover transition-colors duration-100"
                    >
                      <td className="py-3 px-4 max-w-md">
                        <p className="font-medium text-ink-strong truncate">
                          {card.front}
                        </p>
                        <p className="text-xs text-ink-subtle truncate mt-0.5">
                          {card.back}
                        </p>
                      </td>
                      <td className="py-3 px-4 hidden md:table-cell text-xs text-ink-muted whitespace-nowrap">
                        <span className="truncate block max-w-[160px]">
                          {deckMap.get(card.deckId) ?? 'Unknown'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge>{stateLabel}</StatusBadge>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-ink-secondary whitespace-nowrap hidden sm:table-cell">
                        {card.reps}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <IconButton
                            variant="ghost"
                            size="sm"
                            label="Edit card"
                            onClick={() => onEditCard(card)}
                          >
                            <Edit3 className="w-3.5 h-3.5" strokeWidth={1.75} />
                          </IconButton>
                          <IconButton
                            variant="ghost"
                            size="sm"
                            label={
                              card.suspended ? 'Unsuspend card' : 'Suspend card'
                            }
                            onClick={() => onToggleSuspendCard(card.id)}
                          >
                            {card.suspended ? (
                              <PlayCircle
                                className="w-3.5 h-3.5"
                                strokeWidth={1.75}
                              />
                            ) : (
                              <PauseCircle
                                className="w-3.5 h-3.5"
                                strokeWidth={1.75}
                              />
                            )}
                          </IconButton>
                          <IconButton
                            variant="ghost"
                            size="sm"
                            label="Reset SRS progress"
                            onClick={() => onResetCardProgress(card.id)}
                          >
                            <RotateCcw
                              className="w-3.5 h-3.5"
                              strokeWidth={1.75}
                            />
                          </IconButton>
                          <IconButton
                            variant="ghost"
                            size="sm"
                            label="Delete card"
                            onClick={() => onDeleteCard(card)}
                          >
                            <Trash2
                              className="w-3.5 h-3.5"
                              strokeWidth={1.75}
                            />
                          </IconButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-faint border border-line rounded-[16px] p-10 text-center space-y-3">
          <p className="font-display text-base font-semibold text-ink-strong">
            No matching cards
          </p>
          <p className="text-xs text-ink-subtle">
            Try clearing the search filter or add a new flashcard.
          </p>
          {(search || deckFilter !== 'all' || stateFilter !== 'all') && (
            <div className="pt-2">
              <Button
                variant="outline"
                size="compact"
                onClick={() => {
                  setSearch('');
                  setDeckFilter('all');
                  setStateFilter('all');
                }}
              >
                Clear Filters
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
