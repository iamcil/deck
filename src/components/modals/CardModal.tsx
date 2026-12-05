import React, { useEffect, useState } from 'react';
import type { Deck, Flashcard } from '../../types/deck';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { SelectDropdown } from '../ui/SelectDropdown';

interface CardModalProps {
  open: boolean;
  onClose: () => void;
  decks: Deck[];
  defaultDeckId?: string;
  editingCard?: Flashcard | null;
  onSave: (data: {
    deckId: string;
    front: string;
    back: string;
  }) => void;
}

export function CardModal({
  open,
  onClose,
  decks,
  defaultDeckId,
  editingCard,
  onSave,
}: CardModalProps) {
  const [deckId, setDeckId] = useState(defaultDeckId || decks[0]?.id || '');
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingCard) {
      setDeckId(editingCard.deckId);
      setFront(editingCard.front);
      setBack(editingCard.back);
    } else {
      setDeckId(defaultDeckId || decks[0]?.id || '');
      setFront('');
      setBack('');
    }
    setError('');
  }, [open, editingCard, defaultDeckId, decks]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const f = front.trim();
    const b = back.trim();
    if (!deckId) {
      setError('Select or create a deck first.');
      return;
    }
    if (!f || !b) {
      setError('Both front and back fields are required.');
      return;
    }
    onSave({
      deckId,
      front: f,
      back: b,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="2xl"
      title={editingCard ? 'Edit Flashcard' : 'New Flashcard'}
      subtitle="Use backticks (`code`) for inline monospace code spans."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="card-form">
            {editingCard ? 'Save Card' : 'Add Card'}
          </Button>
        </>
      }
    >
      <form id="card-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-ink-muted mb-1.5">
            Deck
          </label>
          <SelectDropdown
            value={deckId}
            onChange={setDeckId}
            options={decks.map((d) => ({ value: d.id, label: d.name }))}
            className="w-full"
          />
        </div>

        <div>
          <label
            htmlFor="card-front-input"
            className="block text-xs font-medium text-ink-muted mb-1.5"
          >
            Front (Prompt)
          </label>
          <textarea
            id="card-front-input"
            rows={3}
            autoFocus
            value={front}
            onChange={(e) => {
              setFront(e.target.value);
              if (error) setError('');
            }}
            placeholder="Question or prompt..."
            className="w-full rounded-[12px] bg-subtle border border-line px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-faint focus:outline-none focus:border-line-focus resize-y"
          />
        </div>

        <div>
          <label
            htmlFor="card-back-input"
            className="block text-xs font-medium text-ink-muted mb-1.5"
          >
            Back (Answer)
          </label>
          <textarea
            id="card-back-input"
            rows={3}
            value={back}
            onChange={(e) => {
              setBack(e.target.value);
              if (error) setError('');
            }}
            placeholder="Direct, accurate answer..."
            className="w-full rounded-[12px] bg-subtle border border-line px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-faint focus:outline-none focus:border-line-focus resize-y"
          />
        </div>

        {error && <p className="text-xs text-danger-muted">{error}</p>}
      </form>
    </Modal>
  );
}
