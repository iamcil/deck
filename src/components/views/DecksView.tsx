import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ClipboardCopy,
  ClipboardPaste,
  Edit3,
  List,
  Plus,
  Trash2,
} from 'lucide-react';
import { exportDeckJson } from '../../lib/importExport';
import { computeDeckStats } from '../../lib/srs';
import type { Deck, Flashcard } from '../../types/deck';
import { Button } from '../ui/Button';
import { IconButton } from '../ui/IconButton';
import { StatusBadge } from '../ui/StatusBadge';

interface DecksViewProps {
  decks: Deck[];
  cards: Flashcard[];
  onStudyDeck: (deckId: string) => void;
  onViewDeckCards: (deckId: string) => void;
  onCreateDeck: () => void;
  onEditDeck: (deck: Deck) => void;
  onDeleteDeck: (deck: Deck) => void;
  onAddCardToDeck: (deckId: string) => void;
  onGoToImport: () => void;
  isModalOpen: boolean;
}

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

export function DecksView({
  decks,
  cards,
  onStudyDeck,
  onViewDeckCards,
  onCreateDeck,
  onEditDeck,
  onDeleteDeck,
  onAddCardToDeck,
  onGoToImport,
  isModalOpen,
}: DecksViewProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [copiedDeckId, setCopiedDeckId] = useState<string | null>(null);

  const deckEntries = useMemo(() => {
    return decks.map((deck) => {
      const deckCards = cards.filter((c) => c.deckId === deck.id);
      const stats = computeDeckStats(deckCards);
      return { deck, stats };
    });
  }, [decks, cards]);

  useEffect(() => {
    if (selectedIndex >= deckEntries.length) {
      setSelectedIndex(Math.max(0, deckEntries.length - 1));
    }
  }, [deckEntries.length, selectedIndex]);

  useEffect(() => {
    if (isModalOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isTypingTarget(e.target)) return;

      const key = e.key.toLowerCase();
      if (key === 'n') {
        e.preventDefault();
        onCreateDeck();
        return;
      }

      if (deckEntries.length === 0) return;

      if (key === 'j' || e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((idx) => Math.min(deckEntries.length - 1, idx + 1));
      } else if (key === 'k' || e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((idx) => Math.max(0, idx - 1));
      } else if (e.key === 'Enter' && document.activeElement === document.body) {
        e.preventDefault();
        const item = deckEntries[selectedIndex];
        if (item) onStudyDeck(item.deck.id);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen, deckEntries, selectedIndex, onCreateDeck, onStudyDeck]);

  const handleCopyDeckJson = async (deck: Deck) => {
    const json = exportDeckJson(deck, cards);
    try {
      await navigator.clipboard.writeText(json);
      setCopiedDeckId(deck.id);
      setTimeout(() => {
        setCopiedDeckId((curr) => (curr === deck.id ? null : curr));
      }, 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const globalStats = useMemo(() => computeDeckStats(cards), [cards]);

  return (
    <div className="max-w-6xl mx-auto px-6 sm:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink-strong">
            Decks
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-ink-subtle font-mono tabular-nums">
            <span>{decks.length} decks</span>
            <span aria-hidden="true">·</span>
            <span>{globalStats.total} cards</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Button variant="outline" onClick={onGoToImport}>
            <ClipboardPaste className="w-4 h-4" strokeWidth={1.75} />
            Import JSON
          </Button>
          <Button variant="primary" onClick={onCreateDeck}>
            <Plus className="w-4 h-4" strokeWidth={1.75} />
            New Deck
          </Button>
        </div>
      </div>

      {/* Decks Grid */}
      {deckEntries.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {deckEntries.map(({ deck, stats }, idx) => {
            const isSelected = idx === selectedIndex;
            const masteredPct =
              stats.total > 0
                ? Math.round((stats.mastered / stats.total) * 100)
                : 0;

            return (
              <article
                key={deck.id}
                onMouseEnter={() => setSelectedIndex(idx)}
                className={[
                  'bg-surface rounded-[12px] border p-6 flex flex-col justify-between gap-5 transition-colors duration-150',
                  isSelected ? 'border-line-strong' : 'border-line',
                ].join(' ')}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-ink-subtle font-mono tabular-nums mb-1.5">
                        <span>{stats.total} cards</span>
                        <span aria-hidden="true">·</span>
                        <span>{masteredPct}% mastered</span>
                      </div>
                      <h2 className="font-display text-lg font-semibold tracking-tight text-ink-strong truncate">
                        {deck.name}
                      </h2>
                    </div>

                    <StatusBadge>
                      {stats.mastered === stats.total && stats.total > 0
                        ? 'Mastered'
                        : 'Active'}
                    </StatusBadge>
                  </div>

                  <p className="text-sm text-ink-muted leading-relaxed line-clamp-2 min-h-[42px]">
                    {deck.description || 'No description provided.'}
                  </p>

                  {/* Monochrome mastery bar */}
                  <div className="pt-1 space-y-1.5">
                    <div className="h-1 w-full bg-subtle rounded-full overflow-hidden">
                      <div
                        className="h-full bg-accent transition-all duration-200"
                        style={{ width: `${masteredPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-2xs font-mono tabular-nums text-ink-faint">
                      <span>{stats.newCount} new</span>
                      <span>{stats.learning} learning</span>
                      <span>{stats.mastered} review</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-line-subtle flex items-center justify-between gap-2">
                  <Button
                    variant="primary"
                    size="compact"
                    onClick={() => onStudyDeck(deck.id)}
                  >
                    <BookOpen className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Study
                  </Button>

                  <div className="flex items-center gap-1">
                    <IconButton
                      variant="ghost"
                      size="md"
                      label="Browse cards in deck"
                      onClick={() => onViewDeckCards(deck.id)}
                    >
                      <List className="w-4 h-4" strokeWidth={1.75} />
                    </IconButton>
                    <IconButton
                      variant="ghost"
                      size="md"
                      label="Add card to deck"
                      onClick={() => onAddCardToDeck(deck.id)}
                    >
                      <Plus className="w-4 h-4" strokeWidth={1.75} />
                    </IconButton>
                    <IconButton
                      variant="ghost"
                      size="md"
                      label="Copy deck JSON to clipboard"
                      onClick={() => handleCopyDeckJson(deck)}
                    >
                      {copiedDeckId === deck.id ? (
                        <Check
                          className="w-4 h-4 text-ink-strong"
                          strokeWidth={1.75}
                        />
                      ) : (
                        <ClipboardCopy className="w-4 h-4" strokeWidth={1.75} />
                      )}
                    </IconButton>
                    <IconButton
                      variant="ghost"
                      size="md"
                      label="Edit deck"
                      onClick={() => onEditDeck(deck)}
                    >
                      <Edit3 className="w-4 h-4" strokeWidth={1.75} />
                    </IconButton>
                    <IconButton
                      variant="ghost"
                      size="md"
                      label="Delete deck"
                      onClick={() => onDeleteDeck(deck)}
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                    </IconButton>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="bg-faint border border-line rounded-[16px] p-10 text-center space-y-4">
          <p className="font-display text-lg font-semibold text-ink-strong">
            No decks yet
          </p>
          <p className="text-sm text-ink-subtle max-w-md mx-auto">
            Create your first flashcard deck or import a JSON deck directly from your clipboard.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Button onClick={onCreateDeck}>
              <Plus className="w-4 h-4" strokeWidth={1.75} />
              Create Deck
            </Button>
            <Button variant="secondary" onClick={onGoToImport}>
              <ClipboardPaste className="w-4 h-4" strokeWidth={1.75} />
              Paste JSON
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
