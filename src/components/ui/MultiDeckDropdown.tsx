import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import type { Deck } from '../../types/deck';

interface MultiDeckDropdownProps {
  decks: Deck[];
  selectedDeckIds: string[] | 'all';
  onChange: (next: string[] | 'all') => void;
  className?: string;
}

export function MultiDeckDropdown({
  decks,
  selectedDeckIds,
  onChange,
  className = '',
}: MultiDeckDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleMouseDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open]);

  const isAllSelected =
    selectedDeckIds === 'all' ||
    (decks.length > 0 && selectedDeckIds.length === decks.length);

  const selectedSet =
    selectedDeckIds === 'all'
      ? new Set(decks.map((d) => d.id))
      : new Set(selectedDeckIds);

  const summaryLabel = (() => {
    if (decks.length === 0) return 'No Decks';
    if (isAllSelected) return 'All Decks';
    if (selectedSet.size === 0) return 'Select Decks';
    if (selectedSet.size === 1) {
      const onlyId = Array.from(selectedSet)[0];
      return decks.find((d) => d.id === onlyId)?.name ?? '1 deck';
    }
    return `${selectedSet.size} decks selected`;
  })();

  const toggleAll = () => {
    if (isAllSelected) {
      // Keep at least first deck selected if toggling off from All, or empty
      onChange(decks[0] ? [decks[0].id] : 'all');
    } else {
      onChange('all');
    }
  };

  const toggleDeck = (deckId: string) => {
    const next = new Set(selectedSet);
    if (next.has(deckId)) {
      if (next.size <= 1) return; // Require at least one selected deck
      next.delete(deckId);
    } else {
      next.add(deckId);
    }

    if (next.size === decks.length) {
      onChange('all');
    } else {
      onChange(Array.from(next));
    }
  };

  return (
    <div
      ref={containerRef}
      className={['relative inline-block', className].join(' ')}
    >
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Select decks to study"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full inline-flex items-center justify-between gap-2 px-3 py-2 text-sm rounded-[12px] bg-surface border border-line text-ink-primary hover:bg-hover transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]"
      >
        <span className="truncate font-medium text-ink-strong">
          {summaryLabel}
        </span>
        <ChevronDown
          className={[
            'w-4 h-4 text-ink-subtle shrink-0 transition-transform duration-150',
            open ? 'rotate-180' : '',
          ].join(' ')}
          strokeWidth={1.75}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-multiselectable="true"
          className="absolute left-0 sm:right-0 sm:left-auto mt-1.5 min-w-[230px] w-full z-40 rounded-[12px] bg-surface-glass backdrop-blur-md border border-line p-1 max-h-72 overflow-y-auto"
        >
          <li
            role="option"
            aria-selected={isAllSelected}
            onClick={toggleAll}
            className={[
              'flex items-center justify-between gap-2 px-2.5 py-2 rounded-[8px] text-xs cursor-pointer transition-colors',
              isAllSelected
                ? 'bg-hover-strong text-ink-strong font-medium'
                : 'text-ink-muted hover:bg-hover hover:text-ink-strong',
            ].join(' ')}
          >
            <span className="truncate">All Decks</span>
            <span
              className={[
                'w-4 h-4 rounded-[4px] border flex items-center justify-center shrink-0',
                isAllSelected
                  ? 'bg-accent border-transparent text-accent-fg'
                  : 'border-line-strong bg-transparent',
              ].join(' ')}
            >
              {isAllSelected && <Check className="w-3 h-3" strokeWidth={2.25} />}
            </span>
          </li>

          {decks.length > 0 && (
            <li aria-hidden="true" className="my-1 border-t border-line-subtle" />
          )}

          {decks.map((deck) => {
            const checked = selectedSet.has(deck.id);
            return (
              <li
                key={deck.id}
                role="option"
                aria-selected={checked}
                onClick={() => toggleDeck(deck.id)}
                className={[
                  'flex items-center justify-between gap-2 px-2.5 py-2 rounded-[8px] text-xs cursor-pointer transition-colors',
                  checked
                    ? 'text-ink-strong font-medium hover:bg-hover'
                    : 'text-ink-muted hover:bg-hover hover:text-ink-strong',
                ].join(' ')}
              >
                <span className="truncate">{deck.name}</span>
                <span
                  className={[
                    'w-4 h-4 rounded-[4px] border flex items-center justify-center shrink-0',
                    checked
                      ? 'bg-accent border-transparent text-accent-fg'
                      : 'border-line-strong bg-transparent',
                  ].join(' ')}
                >
                  {checked && <Check className="w-3 h-3" strokeWidth={2.25} />}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
