import { Download, Minus, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { MAX_ZOOM, MIN_ZOOM, ZOOM_STEP } from '../../lib/constants';
import { exportLibraryJson } from '../../lib/importExport';
import { estimateStorageBytes } from '../../lib/storage';
import type {
  AppSettings,
  Deck,
  Flashcard,
  ReviewLog,
  ThemeMode,
} from '../../types/deck';
import { Button } from '../ui/Button';
import { IconButton } from '../ui/IconButton';

interface SettingsViewProps {
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  zoom: number;
  onChangeZoom: (zoom: number) => void;
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  decks: Deck[];
  cards: Flashcard[];
  reviews: ReviewLog[];
  onRequestRestoreDemo: () => void;
  onRequestClearAll: () => void;
}

export function SettingsView({
  theme,
  onChangeTheme,
  zoom,
  onChangeZoom,
  settings,
  onUpdateSettings,
  decks,
  cards,
  reviews,
  onRequestRestoreDemo,
  onRequestClearAll,
}: SettingsViewProps) {
  const storageKb = (estimateStorageBytes() / 1024).toFixed(1);

  const handleExport = () => {
    const json = exportLibraryJson(decks, cards);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `deck-library-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-3xl mx-auto px-6 sm:px-8 py-8 space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink-strong">
          Settings
        </h1>
        <p className="mt-1.5 text-sm text-ink-subtle">
          Appearance, audio feedback, and localStorage persistence.
        </p>
      </div>

      {/* Appearance & Zoom */}
      <section className="bg-surface border border-line rounded-[16px] p-6 space-y-6">
        <div className="pb-3 border-b border-line-subtle">
          <h2 className="font-display text-base font-semibold text-ink-strong">
            Appearance &amp; Scale
          </h2>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-ink-primary">Theme</p>
            <p className="text-xs text-ink-subtle">
              Switch between architectural paper light and carbon ink dark.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 rounded-[12px] bg-subtle border border-line self-start sm:self-auto">
            {(['light', 'dark'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onChangeTheme(mode)}
                className={[
                  'px-3.5 py-1.5 text-xs font-medium rounded-[8px] capitalize transition-colors cursor-pointer',
                  theme === mode
                    ? 'bg-elevated text-ink-strong border border-line-subtle'
                    : 'text-ink-muted hover:text-ink-strong',
                ].join(' ')}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-4 border-t border-line-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-ink-primary">
              Interface Zoom
            </p>
            <p className="text-xs text-ink-subtle">
              Scale the workspace from 70% to 180%.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <IconButton
              variant="outline"
              size="md"
              label="Zoom out"
              disabled={zoom <= MIN_ZOOM + 0.01}
              onClick={() =>
                onChangeZoom(
                  Math.max(MIN_ZOOM, Number((zoom - ZOOM_STEP).toFixed(2))),
                )
              }
            >
              <Minus className="w-4 h-4" strokeWidth={1.75} />
            </IconButton>

            <span className="font-mono text-xs tabular-nums text-ink-strong w-14 text-center">
              {Math.round(zoom * 100)}%
            </span>

            <IconButton
              variant="outline"
              size="md"
              label="Zoom in"
              disabled={zoom >= MAX_ZOOM - 0.01}
              onClick={() =>
                onChangeZoom(
                  Math.min(MAX_ZOOM, Number((zoom + ZOOM_STEP).toFixed(2))),
                )
              }
            >
              <Plus className="w-4 h-4" strokeWidth={1.75} />
            </IconButton>

            <Button
              variant="outline"
              size="compact"
              onClick={() => onChangeZoom(1)}
              disabled={Math.abs(zoom - 1) < 0.01}
            >
              Reset
            </Button>
          </div>
        </div>
      </section>

      {/* Audio & Feedback */}
      <section className="bg-surface border border-line rounded-[16px] p-6 space-y-5">
        <div className="pb-3 border-b border-line-subtle">
          <h2 className="font-display text-base font-semibold text-ink-strong">
            Audio &amp; Study
          </h2>
        </div>

        <label className="flex items-center justify-between gap-4 cursor-pointer">
          <div>
            <p className="text-sm font-medium text-ink-primary">
              Sound effects
            </p>
            <p className="text-xs text-ink-subtle">
              Play subtle audio cues when flipping cards, rating recall, and hitting streaks.
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.soundEnabled}
            onChange={(e) =>
              onUpdateSettings({ soundEnabled: e.target.checked })
            }
            className="w-4 h-4 accent-neutral-900 dark:accent-white cursor-pointer"
          />
        </label>
      </section>

      {/* Data & Persistence */}
      <section className="bg-surface border border-line rounded-[16px] p-6 space-y-5">
        <div className="pb-3 border-b border-line-subtle flex items-center justify-between gap-4">
          <h2 className="font-display text-base font-semibold text-ink-strong">
            Local Storage
          </h2>
          <span className="font-mono text-xs tabular-nums text-ink-subtle">
            {decks.length} decks · {cards.length} cards · {reviews.length}{' '}
            reviews · {storageKb} KB
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button variant="secondary" onClick={handleExport}>
            <Download className="w-4 h-4" strokeWidth={1.75} />
            Export JSON Backup
          </Button>
          <Button variant="outline" onClick={onRequestRestoreDemo}>
            <RotateCcw className="w-4 h-4" strokeWidth={1.75} />
            Restore Starter Decks
          </Button>
          <Button variant="danger" onClick={onRequestClearAll}>
            <Trash2 className="w-4 h-4" strokeWidth={1.75} />
            Clear All Data
          </Button>
        </div>
      </section>
    </div>
  );
}
