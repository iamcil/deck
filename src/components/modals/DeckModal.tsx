import React, { useEffect, useState } from 'react';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

interface DeckModalProps {
  open: boolean;
  onClose: () => void;
  initialName?: string;
  initialDescription?: string;
  mode: 'create' | 'edit';
  onSave: (data: { name: string; description: string }) => void;
}

export function DeckModal({
  open,
  onClose,
  initialName = '',
  initialDescription = '',
  mode,
  onSave,
}: DeckModalProps) {
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setName(initialName);
      setDescription(initialDescription);
      setError('');
    }
  }, [open, initialName, initialDescription]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Deck name is required.');
      return;
    }
    onSave({ name: trimmed, description: description.trim() });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'create' ? 'New Deck' : 'Edit Deck'}
      subtitle={
        mode === 'create'
          ? 'Create a focused collection of flashcards.'
          : 'Update deck title and summary.'
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="deck-form">
            {mode === 'create' ? 'Create Deck' : 'Save Changes'}
          </Button>
        </>
      }
    >
      <form id="deck-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="deck-name-input"
            className="block text-xs font-medium text-ink-muted mb-1.5"
          >
            Deck Name
          </label>
          <input
            id="deck-name-input"
            type="text"
            autoFocus
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError('');
            }}
            placeholder="e.g. Linear Algebra Foundations"
            className="w-full rounded-[12px] bg-subtle border border-line px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-faint focus:outline-none focus:border-line-focus"
          />
          {error && (
            <p className="mt-1.5 text-xs text-danger-muted">{error}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="deck-desc-input"
            className="block text-xs font-medium text-ink-muted mb-1.5"
          >
            Description
          </label>
          <textarea
            id="deck-desc-input"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional summary of topics covered in this deck..."
            className="w-full rounded-[12px] bg-subtle border border-line px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-faint focus:outline-none focus:border-line-focus resize-none"
          />
        </div>
      </form>
    </Modal>
  );
}
