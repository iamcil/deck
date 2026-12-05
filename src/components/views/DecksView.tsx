import { useEffect, useMemo, useState } from 'react';
import {
  ClipboardPaste,
  Download,
  Edit3,
  Play,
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

function toFilenameSlug(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'deck';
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

  const handleExportDeckJson = (deck: Deck) => {
    const json = exportDeckJson(deck, cards);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${toFilenameSlug(deck.name)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const globalStats = useMemo(() => computeDeckStats(cards), [cards]);

  return (
    <div className="w-full max-w-3xl mx-auto my-auto px-6 py-8 space-y-8">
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

      {/* Decks List View */}
      {deckEntries.length > 0 ? (
        <div className="bg-surface border border-line rounded-[12px] divide-y divide-line-subtle overflow-hidden">
          {deckEntries.map(({ deck, stats }, idx) => {
            const isSelected = idx === selectedIndex;
            const masteredPct =
              stats.total > 0
                ? Math.round((stats.mastered / stats.total) * 100)
                : 0;

            return (
              <div
                key={deck.id}
                role="button"
                tabIndex={0}
                onMouseEnter={() => setSelectedIndex(idx)}
                onClick={() => onViewDeckCards(deck.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onViewDeckCards(deck.id);
                  }
                }}
                className={[
                  'px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors duration-150 cursor-pointer',
                  isSelected ? 'bg-hover/70' : 'hover:bg-hover',
                ].join(' ')}
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="font-display text-base font-semibold tracking-tight text-ink-strong truncate">
                      {deck.name}
                    </h2>
                    <StatusBadge>
                      {stats.mastered === stats.total && stats.total > 0
                        ? 'Mastered'
                        : 'Active'}
                    </StatusBadge>
                  </div>

                  {deck.description && (
                    <p className="text-xs text-ink-muted truncate max-w-2xl">
                      {deck.description}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 text-2xs font-mono tabular-nums text-ink-subtle">
                    <span>{stats.total} cards</span>
                    <span aria-hidden="true">·</span>
                    <span>{stats.newCount} new</span>
                    <span aria-hidden="true">·</span>
                    <span>{stats.learning} learning</span>
                    <span aria-hidden="true">·</span>
                    <span>{masteredPct}% mastered</span>
                  </div>
                </div>

                <div
                  className="flex items-center gap-1.5 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <IconButton
                    variant="solid"
                    size="md"
                    label={`Study ${deck.name}`}
                    onClick={() => onStudyDeck(deck.id)}
                  >
                    <Play className="w-4 h-4 fill-current" strokeWidth={1.75} />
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
                    label="Export as JSON"
                    onClick={() => handleExportDeckJson(deck)}
                  >
                    <Download className="w-4 h-4" strokeWidth={1.75} />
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
