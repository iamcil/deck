import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ClipboardCopy,
  ClipboardPaste,
  Download,
  FileUp,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AI_PROMPT_TEMPLATE, SAMPLE_IMPORT_JSON } from '../../lib/constants';
import { exportLibraryJson, parseImportJson } from '../../lib/importExport';
import type {
  Deck,
  DuplicateStrategy,
  Flashcard,
  ParsedImportResult,
} from '../../types/deck';
import { AlertBanner } from '../ui/AlertBanner';
import { Button } from '../ui/Button';
import { SelectDropdown } from '../ui/SelectDropdown';
import { StatusBadge } from '../ui/StatusBadge';

interface ImportViewProps {
  decks: Deck[];
  cards: Flashcard[];
  onBackToDecks: () => void;
  onCommitImport: (
    parsed: ParsedImportResult,
    options: {
      targetDeckId: string | 'auto';
      duplicateStrategy: DuplicateStrategy;
    },
  ) => { decksCreated: number; cardsAdded: number; cardsUpdated: number; cardsSkipped: number };
  onStudyImported: (deckId?: string) => void;
  isModalOpen: boolean;
}

export function ImportView({
  decks,
  cards,
  onBackToDecks,
  onCommitImport,
  onStudyImported,
  isModalOpen,
}: ImportViewProps) {
  const [rawJson, setRawJson] = useState('');
  const [targetDeckId, setTargetDeckId] = useState<string | 'auto'>('auto');
  const [duplicateStrategy, setDuplicateStrategy] =
    useState<DuplicateStrategy>('skip');
  const [clipboardNotice, setClipboardNotice] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [importSummary, setImportSummary] = useState<{
    decksCreated: number;
    cardsAdded: number;
    cardsUpdated: number;
    cardsSkipped: number;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const parsed = useMemo(() => parseImportJson(rawJson), [rawJson]);

  useEffect(() => {
    if (isModalOpen) return;

    const handlePaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT')
      ) {
        return;
      }
      const text = e.clipboardData?.getData('text/plain');
      if (text && text.trim()) {
        e.preventDefault();
        setRawJson(text);
        setClipboardNotice(null);
        setImportSummary(null);
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [isModalOpen]);

  const handlePasteFromClipboard = async () => {
    setClipboardNotice(null);
    setImportSummary(null);
    if (!navigator.clipboard?.readText) {
      setClipboardNotice(
        'Clipboard read API is unavailable in this browser context. Press Ctrl/Cmd + V inside the JSON box below.',
      );
      return;
    }
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setClipboardNotice('Your clipboard is currently empty.');
        return;
      }
      setRawJson(text);
    } catch {
      setClipboardNotice(
        'Clipboard permission was blocked. Click the JSON box below and press Ctrl/Cmd + V to paste.',
      );
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawJson(reader.result);
        setClipboardNotice(null);
        setImportSummary(null);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(AI_PROMPT_TEMPLATE);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 1800);
    } catch {
      setClipboardNotice('Unable to write to clipboard automatically.');
    }
  };

  const handleExportDownload = () => {
    const json = exportLibraryJson(decks, cards);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `deck-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    if (!parsed.ok) return;
    const summary = onCommitImport(parsed, {
      targetDeckId,
      duplicateStrategy,
    });
    setImportSummary(summary);
  };

  return (
    <div className="w-full max-w-4xl mx-auto my-auto px-6 py-8 space-y-8">
      {/* Header */}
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
            Clipboard JSON Import
          </h1>
          <p className="text-sm text-ink-subtle">
            Paste a deck object, card array, or Deck backup directly from your clipboard.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="outline" size="compact" onClick={handleCopyPrompt}>
            {copiedPrompt ? (
              <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
            ) : (
              <ClipboardCopy className="w-3.5 h-3.5" strokeWidth={1.75} />
            )}
            {copiedPrompt ? 'Copied Schema Prompt' : 'Copy LLM Prompt'}
          </Button>
          <Button variant="outline" size="compact" onClick={handleExportDownload}>
            <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
            Export Library
          </Button>
        </div>
      </div>

      {/* Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="primary" onClick={handlePasteFromClipboard}>
            <ClipboardPaste className="w-4 h-4" strokeWidth={1.75} />
            Paste from Clipboard
          </Button>

          <Button
            variant="secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            <FileUp className="w-4 h-4" strokeWidth={1.75} />
            Load .json File
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json,text/plain"
            onChange={handleFileUpload}
            className="hidden"
          />

          <Button
            variant="outline"
            onClick={() => {
              setRawJson(SAMPLE_IMPORT_JSON);
              setClipboardNotice(null);
              setImportSummary(null);
            }}
          >
            <Sparkles className="w-4 h-4" strokeWidth={1.75} />
            Load Sample
          </Button>

          {rawJson && (
            <Button
              variant="outline"
              onClick={() => {
                setRawJson('');
                setClipboardNotice(null);
                setImportSummary(null);
              }}
            >
              <Trash2 className="w-4 h-4" strokeWidth={1.75} />
              Clear
            </Button>
          )}
        </div>

        <span className="text-xs text-ink-faint">
          Or press Ctrl/Cmd+V anywhere on this page
        </span>
      </div>

      {clipboardNotice && (
        <AlertBanner mode="neutral" title="Clipboard Access">
          {clipboardNotice}
        </AlertBanner>
      )}

      {importSummary && (
        <AlertBanner mode="neutral" title="Import Complete">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <span className="font-mono text-xs tabular-nums text-ink-secondary">
              {importSummary.cardsAdded} added · {importSummary.cardsUpdated} updated ·{' '}
              {importSummary.cardsSkipped} skipped · {importSummary.decksCreated} new decks
            </span>
            <Button
              variant="primary"
              size="compact"
              onClick={() =>
                onStudyImported(
                  targetDeckId === 'auto' ? undefined : targetDeckId,
                )
              }
            >
              Study Imported Cards
            </Button>
          </div>
        </AlertBanner>
      )}

      {/* Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <section className="bg-surface border border-line rounded-[16px] p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-line-subtle">
            <h2 className="font-display text-base font-semibold text-ink-strong">
              JSON Payload
            </h2>
            <span className="font-mono text-2xs tabular-nums text-ink-faint">
              {rawJson.length.toLocaleString()} chars
            </span>
          </div>

          <textarea
            value={rawJson}
            onChange={(e) => {
              setRawJson(e.target.value);
              setImportSummary(null);
            }}
            spellCheck={false}
            placeholder={`Paste JSON here...\n\nAccepted shapes:\n• { "name": "Deck", "cards": [{ "front": "...", "back": "..." }] }\n• [{ "front": "...", "back": "..." }]\n• [{ "question": "...", "answer": "..." }]\n• Deck full library backup JSON`}
            className="w-full flex-1 min-h-[340px] rounded-[12px] bg-subtle border border-line p-4 font-mono text-xs leading-relaxed text-ink-primary placeholder:text-ink-faint focus:outline-none focus:border-line-focus resize-y"
          />
        </section>

        <section className="bg-surface border border-line rounded-[16px] p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-line-subtle">
              <h2 className="font-display text-base font-semibold text-ink-strong">
                Parsed Preview
              </h2>
              {parsed.ok && (
                <StatusBadge>
                  {parsed.groups.length}{' '}
                  {parsed.groups.length === 1 ? 'deck' : 'decks'} ·{' '}
                  {parsed.totalCards} cards
                </StatusBadge>
              )}
            </div>

            {!rawJson.trim() ? (
              <div className="py-12 text-center space-y-2">
                <p className="text-sm font-medium text-ink-secondary">
                  Waiting for JSON payload
                </p>
                <p className="text-xs text-ink-subtle max-w-xs mx-auto leading-relaxed">
                  Click &ldquo;Paste from Clipboard&rdquo; or press Ctrl/Cmd+V to inspect and validate flashcards before saving to localStorage.
                </p>
              </div>
            ) : !parsed.ok ? (
              <AlertBanner mode="danger" title="Parse Error">
                {parsed.error}
              </AlertBanner>
            ) : (
              <div className="space-y-4">
                {parsed.skippedInvalid > 0 && (
                  <AlertBanner mode="neutral">
                    {parsed.skippedInvalid} item(s) omitted because front or back text was missing.
                  </AlertBanner>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-ink-muted mb-1.5">
                      Destination Deck
                    </label>
                    <SelectDropdown
                      value={targetDeckId}
                      onChange={setTargetDeckId}
                      className="w-full"
                      options={[
                        {
                          value: 'auto',
                          label: 'Match / Create by Name',
                        },
                        ...decks.map((d) => ({
                          value: d.id,
                          label: d.name,
                        })),
                      ]}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-ink-muted mb-1.5">
                      Duplicate Fronts
                    </label>
                    <SelectDropdown
                      value={duplicateStrategy}
                      onChange={(val) =>
                        setDuplicateStrategy(val as DuplicateStrategy)
                      }
                      className="w-full"
                      options={[
                        { value: 'skip', label: 'Skip Existing' },
                        { value: 'overwrite', label: 'Update Existing' },
                        { value: 'duplicate', label: 'Import All' },
                      ]}
                    />
                  </div>
                </div>

                <div className="border border-line rounded-[12px] divide-y divide-line-subtle max-h-[240px] overflow-y-auto">
                  {parsed.groups.map((group, gIdx) => (
                    <div key={gIdx} className="divide-y divide-line-subtle">
                      <div className="px-3.5 py-2 bg-sidebar flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-ink-strong truncate">
                          {targetDeckId === 'auto'
                            ? group.deckName
                            : decks.find((d) => d.id === targetDeckId)?.name ??
                              group.deckName}
                        </span>
                        <span className="font-mono text-2xs tabular-nums text-ink-subtle shrink-0">
                          {group.cards.length} cards
                        </span>
                      </div>

                      {group.cards.slice(0, 12).map((card, cIdx) => (
                        <div key={cIdx} className="px-3.5 py-2.5 space-y-1">
                          <p className="text-xs font-medium text-ink-strong truncate">
                            {card.front}
                          </p>
                          <p className="text-xs text-ink-subtle truncate">
                            {card.back}
                          </p>
                        </div>
                      ))}
                      {group.cards.length > 12 && (
                        <div className="px-3.5 py-2 text-2xs font-mono tabular-nums text-ink-faint">
                          +{group.cards.length - 12} more cards in this deck
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-line-subtle flex items-center justify-between gap-3">
            <span className="text-xs text-ink-faint font-mono tabular-nums">
              {parsed.ok
                ? `Ready: ${parsed.totalCards} cards`
                : 'No valid payload'}
            </span>
            <Button
              variant="primary"
              disabled={!parsed.ok}
              onClick={handleImport}
            >
              Import {parsed.ok ? parsed.totalCards : 0} Cards
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
