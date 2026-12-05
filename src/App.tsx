import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CardModal } from './components/modals/CardModal';
import { ConfirmModal } from './components/modals/ConfirmModal';
import { DeckModal } from './components/modals/DeckModal';
import { ShortcutsModal } from './components/modals/ShortcutsModal';
import { AppShell } from './components/layout/AppShell';
import { CardsView } from './components/views/CardsView';
import { DecksView } from './components/views/DecksView';
import { ImportView } from './components/views/ImportView';
import { KeybindsView } from './components/views/KeybindsView';
import { SettingsView } from './components/views/SettingsView';
import { StudyView } from './components/views/StudyView';
import { MAX_ZOOM, MIN_ZOOM, ZOOM_STEP } from './lib/constants';
import { createId } from './lib/importExport';
import { createSeedData } from './lib/seedData';
import { computeNextReview } from './lib/srs';
import {
  clearAllLibraryData,
  loadLibrary,
  loadSidebarHidden,
  loadTheme,
  loadZoom,
  saveCards,
  saveDecks,
  saveReviews,
  saveSettings,
  saveSidebarHidden,
  saveTheme,
  saveZoom,
} from './lib/storage';
import type {
  AppSettings,
  Deck,
  DuplicateStrategy,
  Flashcard,
  ParsedImportResult,
  Rating,
  ReviewLog,
  ThemeMode,
  ViewId,
} from './types/deck';

function isTypingElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

export function App() {
  const initialLibrary = useMemo(() => loadLibrary(), []);

  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [zoom, setZoom] = useState<number>(() => loadZoom());
  const [sidebarHidden, setSidebarHidden] = useState<boolean>(() =>
    loadSidebarHidden(),
  );
  const [activeView, setActiveView] = useState<ViewId>('home');
  const [studyDeckIds, setStudyDeckIds] = useState<string[] | 'all'>('all');
  const [cardsDeckFilter, setCardsDeckFilter] = useState<string>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [decks, setDecks] = useState<Deck[]>(initialLibrary.decks);
  const [cards, setCards] = useState<Flashcard[]>(initialLibrary.cards);
  const [reviews, setReviews] = useState<ReviewLog[]>(initialLibrary.reviews);
  const [settings, setSettings] = useState<AppSettings>(initialLibrary.settings);

  const [deckModal, setDeckModal] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    deck: Deck | null;
  }>({ open: false, mode: 'create', deck: null });

  const [cardModal, setCardModal] = useState<{
    open: boolean;
    editingCard: Flashcard | null;
    defaultDeckId?: string;
  }>({ open: false, editingCard: null });

  const [confirmModal, setConfirmModal] = useState<{
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    danger: boolean;
    onConfirm: () => void;
  }>({
    open: false,
    title: '',
    description: '',
    confirmLabel: 'Confirm',
    danger: true,
    onConfirm: () => {},
  });

  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const gChordTimerRef = useRef<number | null>(null);
  const gChordActiveRef = useRef(false);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveZoom(zoom);
  }, [zoom]);

  useEffect(() => {
    saveSidebarHidden(sidebarHidden);
  }, [sidebarHidden]);

  useEffect(() => {
    saveDecks(decks);
  }, [decks]);

  useEffect(() => {
    saveCards(cards);
  }, [cards]);

  useEffect(() => {
    saveReviews(reviews);
  }, [reviews]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const toggleSidebarHidden = useCallback(() => {
    setSidebarHidden((prev) => !prev);
  }, []);

  const isAnyModalOpen =
    deckModal.open || cardModal.open || confirmModal.open || shortcutsOpen;

  // Global keyboard shortcuts (Zoom, /, ?, B, G-chord navigation)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey) {
        if (e.key === '=' || e.key === '+') {
          e.preventDefault();
          setZoom((z) => Math.min(MAX_ZOOM, Number((z + ZOOM_STEP).toFixed(2))));
          return;
        }
        if (e.key === '-') {
          e.preventDefault();
          setZoom((z) => Math.max(MIN_ZOOM, Number((z - ZOOM_STEP).toFixed(2))));
          return;
        }
        if (e.key === '0') {
          e.preventDefault();
          setZoom(1);
          return;
        }
      }

      if (isAnyModalOpen) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isTypingElement(e.target)) return;

      const key = e.key.toLowerCase();

      if (gChordActiveRef.current) {
        gChordActiveRef.current = false;
        if (gChordTimerRef.current) {
          window.clearTimeout(gChordTimerRef.current);
          gChordTimerRef.current = null;
        }
        const map: Record<string, ViewId> = {
          h: 'home',
          d: 'decks',
          ',': 'settings',
        };
        if (map[key]) {
          e.preventDefault();
          setActiveView(map[key]);
          return;
        }
      }

      if (key === 'g') {
        gChordActiveRef.current = true;
        if (gChordTimerRef.current) {
          window.clearTimeout(gChordTimerRef.current);
        }
        gChordTimerRef.current = window.setTimeout(() => {
          gChordActiveRef.current = false;
        }, 800);
        return;
      }

      if (e.key === '/') {
        const searchEl = document.querySelector<HTMLInputElement>(
          '[data-search-input="true"]',
        );
        if (searchEl) {
          e.preventDefault();
          searchEl.focus();
          searchEl.select();
        }
        return;
      }

      if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen(true);
        return;
      }

      if (key === 'b') {
        e.preventDefault();
        toggleSidebarHidden();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAnyModalOpen, toggleSidebarHidden]);

  const handleRateCard = useCallback(
    (cardId: string, rating: Rating) => {
      const target = cards.find((c) => c.id === cardId);
      const prevCard = target ? { ...target } : ({} as Flashcard);
      const outcome = target ? computeNextReview(target, rating) : null;
      const logId = createId('rev');

      if (target && outcome) {
        setCards((prev) =>
          prev.map((c) =>
            c.id === cardId
              ? {
                  ...c,
                  reps: outcome.reps,
                  interval: outcome.interval,
                  ease: outcome.ease,
                  lapses: outcome.lapses,
                  dueAt: outcome.dueAt,
                  lastReviewedAt: outcome.lastReviewedAt,
                  updatedAt: Date.now(),
                }
              : c,
          ),
        );

        setReviews((prev) => [
          ...prev,
          {
            id: logId,
            cardId,
            deckId: target.deckId,
            rating,
            reviewedAt: Date.now(),
            intervalAfter: outcome.interval,
          },
        ]);
      }

      return { logId, prevCard };
    },
    [cards],
  );

  const handleUndoReview = useCallback((prevCard: Flashcard, logId: string) => {
    if (!prevCard.id) return;
    setCards((prev) =>
      prev.map((c) => (c.id === prevCard.id ? prevCard : c)),
    );
    if (logId) {
      setReviews((prev) => prev.filter((r) => r.id !== logId));
    }
  }, []);

  const handleSuspendCard = useCallback((cardId: string) => {
    setCards((prev) =>
      prev.map((c) =>
        c.id === cardId
          ? { ...c, suspended: !c.suspended, updatedAt: Date.now() }
          : c,
      ),
    );
  }, []);

  const handleResetCardProgress = useCallback((cardId: string) => {
    const now = Date.now();
    setCards((prev) =>
      prev.map((c) =>
        c.id === cardId
          ? {
              ...c,
              reps: 0,
              interval: 0,
              ease: 2.5,
              lapses: 0,
              dueAt: now,
              lastReviewedAt: null,
              suspended: false,
              updatedAt: now,
            }
          : c,
      ),
    );
  }, []);

  const handleSaveDeck = useCallback(
    (data: { name: string; description: string }) => {
      const now = Date.now();
      if (deckModal.mode === 'create') {
        const newDeck: Deck = {
          id: createId('deck'),
          name: data.name,
          description: data.description,
          createdAt: now,
          updatedAt: now,
        };
        setDecks((prev) => [newDeck, ...prev]);
      } else if (deckModal.deck) {
        const targetId = deckModal.deck.id;
        setDecks((prev) =>
          prev.map((d) =>
            d.id === targetId
              ? { ...d, name: data.name, description: data.description, updatedAt: now }
              : d,
          ),
        );
      }
    },
    [deckModal],
  );

  const handleDeleteDeck = useCallback(
    (deck: Deck) => {
      const deckCardCount = cards.filter((c) => c.deckId === deck.id).length;
      setConfirmModal({
        open: true,
        title: `Delete "${deck.name}"?`,
        description: `This permanently removes the deck and its ${deckCardCount} ${
          deckCardCount === 1 ? 'card' : 'cards'
        } from localStorage.`,
        confirmLabel: 'Delete Deck',
        danger: true,
        onConfirm: () => {
          setDecks((prev) => prev.filter((d) => d.id !== deck.id));
          setCards((prev) => prev.filter((c) => c.deckId !== deck.id));
          setStudyDeckIds((prev) => {
            if (prev === 'all') return 'all';
            const filtered = prev.filter((id) => id !== deck.id);
            return filtered.length === 0 ? 'all' : filtered;
          });
        },
      });
    },
    [cards],
  );

  const handleSaveCard = useCallback(
    (data: { deckId: string; front: string; back: string }) => {
      const now = Date.now();
      if (cardModal.editingCard) {
        const id = cardModal.editingCard.id;
        setCards((prev) =>
          prev.map((c) =>
            c.id === id
              ? {
                  ...c,
                  deckId: data.deckId,
                  front: data.front,
                  back: data.back,
                  updatedAt: now,
                }
              : c,
          ),
        );
      } else {
        const newCard: Flashcard = {
          id: createId('card'),
          deckId: data.deckId,
          front: data.front,
          back: data.back,
          createdAt: now,
          updatedAt: now,
          reps: 0,
          interval: 0,
          ease: 2.5,
          lapses: 0,
          dueAt: now,
          lastReviewedAt: null,
        };
        setCards((prev) => [newCard, ...prev]);
        setDecks((prev) =>
          prev.map((d) =>
            d.id === data.deckId ? { ...d, updatedAt: now } : d,
          ),
        );
      }
    },
    [cardModal.editingCard],
  );

  const handleDeleteCard = useCallback((card: Flashcard) => {
    setConfirmModal({
      open: true,
      title: 'Delete flashcard?',
      description: `Remove "${card.front.slice(0, 80)}${
        card.front.length > 80 ? '...' : ''
      }" from this deck?`,
      confirmLabel: 'Delete Card',
      danger: true,
      onConfirm: () => {
        setCards((prev) => prev.filter((c) => c.id !== card.id));
      },
    });
  }, []);

  const handleCommitImport = useCallback(
    (
      parsed: ParsedImportResult,
      options: {
        targetDeckId: string | 'auto';
        duplicateStrategy: DuplicateStrategy;
      },
    ) => {
      const now = Date.now();
      let nextDecks = [...decks];
      let nextCards = [...cards];
      let decksCreated = 0;
      let cardsAdded = 0;
      let cardsUpdated = 0;
      let cardsSkipped = 0;

      for (const group of parsed.groups) {
        let destDeckId = options.targetDeckId;

        if (destDeckId === 'auto') {
          const existingDeck = nextDecks.find(
            (d) => d.name.toLowerCase() === group.deckName.toLowerCase(),
          );
          if (existingDeck) {
            destDeckId = existingDeck.id;
          } else {
            const newDeck: Deck = {
              id: createId('deck'),
              name: group.deckName,
              description: group.description,
              createdAt: now,
              updatedAt: now,
            };
            nextDecks = [newDeck, ...nextDecks];
            destDeckId = newDeck.id;
            decksCreated += 1;
          }
        }

        for (const draft of group.cards) {
          const existingIdx = nextCards.findIndex(
            (c) =>
              c.deckId === destDeckId &&
              c.front.trim().toLowerCase() === draft.front.trim().toLowerCase(),
          );

          if (existingIdx !== -1) {
            if (options.duplicateStrategy === 'skip') {
              cardsSkipped += 1;
              continue;
            }
            if (options.duplicateStrategy === 'overwrite') {
              const prev = nextCards[existingIdx];
              nextCards[existingIdx] = {
                ...prev,
                back: draft.back,
                updatedAt: now,
              };
              cardsUpdated += 1;
              continue;
            }
          }

          const newCard: Flashcard = {
            id: createId('card'),
            deckId: destDeckId,
            front: draft.front,
            back: draft.back,
            createdAt: now,
            updatedAt: now,
            reps: draft.srs?.reps ?? 0,
            interval: draft.srs?.interval ?? 0,
            ease: draft.srs?.ease ?? 2.5,
            lapses: draft.srs?.lapses ?? 0,
            dueAt: draft.srs?.dueAt ?? now,
            lastReviewedAt: draft.srs?.lastReviewedAt ?? null,
            suspended: draft.srs?.suspended ?? false,
          };

          nextCards = [newCard, ...nextCards];
          cardsAdded += 1;
        }
      }

      setDecks(nextDecks);
      setCards(nextCards);

      return { decksCreated, cardsAdded, cardsUpdated, cardsSkipped };
    },
    [decks, cards],
  );

  const handleRestoreDemo = useCallback(() => {
    setConfirmModal({
      open: true,
      title: 'Restore starter decks?',
      description:
        'Adds the default starter decks without deleting your custom decks.',
      confirmLabel: 'Restore Starter Decks',
      danger: false,
      onConfirm: () => {
        const seed = createSeedData();
        setDecks((prev) => {
          const existingIds = new Set(prev.map((d) => d.id));
          const missing = seed.decks.filter((d) => !existingIds.has(d.id));
          return [...prev, ...missing];
        });
        setCards((prev) => {
          const existingIds = new Set(prev.map((c) => c.id));
          const missing = seed.cards.filter((c) => !existingIds.has(c.id));
          return [...prev, ...missing];
        });
      },
    });
  }, []);

  const handleClearAll = useCallback(() => {
    setConfirmModal({
      open: true,
      title: 'Clear all local data?',
      description:
        'This deletes all decks, flashcards, and spaced repetition review history stored in localStorage.',
      confirmLabel: 'Clear All Data',
      danger: true,
      onConfirm: () => {
        clearAllLibraryData();
        setDecks([]);
        setCards([]);
        setReviews([]);
        setStudyDeckIds('all');
      },
    });
  }, []);

  return (
    <>
      <AppShell
        activeView={activeView}
        onSelectView={setActiveView}
        zoom={zoom}
        sidebarHidden={sidebarHidden}
        onToggleSidebarHidden={toggleSidebarHidden}
        mobileOpen={mobileMenuOpen}
        onOpenMobile={() => setMobileMenuOpen(true)}
        onCloseMobile={() => setMobileMenuOpen(false)}
      >
        {activeView === 'home' && (
          <StudyView
            decks={decks}
            cards={cards}
            settings={settings}
            selectedDeckIds={studyDeckIds}
            onSelectDeckIds={setStudyDeckIds}
            onRateCard={handleRateCard}
            onUndoReview={handleUndoReview}
            onSuspendCard={handleSuspendCard}
            onEditCard={(card) =>
              setCardModal({ open: true, editingCard: card })
            }
            onGoToDecks={() => setActiveView('decks')}
            isModalOpen={isAnyModalOpen}
          />
        )}

        {activeView === 'decks' && (
          <DecksView
            decks={decks}
            cards={cards}
            onStudyDeck={(deckId) => {
              setStudyDeckIds([deckId]);
              setActiveView('home');
            }}
            onViewDeckCards={(deckId) => {
              setCardsDeckFilter(deckId);
              setActiveView('cards');
            }}
            onCreateDeck={() =>
              setDeckModal({ open: true, mode: 'create', deck: null })
            }
            onEditDeck={(deck) =>
              setDeckModal({ open: true, mode: 'edit', deck })
            }
            onDeleteDeck={handleDeleteDeck}
            onAddCardToDeck={(deckId) =>
              setCardModal({
                open: true,
                editingCard: null,
                defaultDeckId: deckId,
              })
            }
            onGoToImport={() => setActiveView('import')}
            isModalOpen={isAnyModalOpen}
          />
        )}

        {activeView === 'cards' && (
          <CardsView
            decks={decks}
            cards={cards}
            initialDeckFilter={cardsDeckFilter}
            onBackToDecks={() => setActiveView('decks')}
            onCreateCard={(deckId) =>
              setCardModal({
                open: true,
                editingCard: null,
                defaultDeckId: deckId,
              })
            }
            onEditCard={(card) =>
              setCardModal({ open: true, editingCard: card })
            }
            onDeleteCard={handleDeleteCard}
            onToggleSuspendCard={handleSuspendCard}
            onResetCardProgress={handleResetCardProgress}
            isModalOpen={isAnyModalOpen}
          />
        )}

        {activeView === 'import' && (
          <ImportView
            decks={decks}
            cards={cards}
            onBackToDecks={() => setActiveView('decks')}
            onCommitImport={handleCommitImport}
            onStudyImported={(deckId) => {
              setStudyDeckIds(deckId ? [deckId] : 'all');
              setActiveView('home');
            }}
            isModalOpen={isAnyModalOpen}
          />
        )}

        {activeView === 'keybinds' && <KeybindsView />}

        {activeView === 'settings' && (
          <SettingsView
            theme={theme}
            onChangeTheme={setTheme}
            zoom={zoom}
            onChangeZoom={setZoom}
            settings={settings}
            onUpdateSettings={(patch) =>
              setSettings((prev) => ({ ...prev, ...patch }))
            }
            decks={decks}
            cards={cards}
            reviews={reviews}
            onRequestRestoreDemo={handleRestoreDemo}
            onRequestClearAll={handleClearAll}
          />
        )}
      </AppShell>

      <DeckModal
        open={deckModal.open}
        onClose={() => setDeckModal((prev) => ({ ...prev, open: false }))}
        mode={deckModal.mode}
        initialName={deckModal.deck?.name ?? ''}
        initialDescription={deckModal.deck?.description ?? ''}
        onSave={handleSaveDeck}
      />

      <CardModal
        open={cardModal.open}
        onClose={() => setCardModal((prev) => ({ ...prev, open: false }))}
        decks={decks}
        defaultDeckId={cardModal.defaultDeckId}
        editingCard={cardModal.editingCard}
        onSave={handleSaveCard}
      />

      <ConfirmModal
        open={confirmModal.open}
        onClose={() => setConfirmModal((prev) => ({ ...prev, open: false }))}
        title={confirmModal.title}
        description={confirmModal.description}
        confirmLabel={confirmModal.confirmLabel}
        danger={confirmModal.danger}
        onConfirm={confirmModal.onConfirm}
      />

      <ShortcutsModal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />
    </>
  );
}

export default App;
