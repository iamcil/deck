import {
  Download,
  Minus,
  Plus,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MAX_ZOOM, MIN_ZOOM, ZOOM_STEP } from '../../lib/constants';
import { exportLibraryJson } from '../../lib/importExport';
import { playFlipSound } from '../../lib/sound';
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
    <div className="w-full max-w-3xl mx-auto my-auto px-6 py-8 space-y-8">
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

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-ink-primary">
              Sound effects
            </p>
            <p className="text-xs text-ink-subtle">
              Adjust volume or mute audio cues when flipping cards, rating recall, and hitting streaks.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto">
            <IconButton
              variant={settings.soundMuted ? 'outline' : 'surface'}
              size="md"
              label={settings.soundMuted ? 'Unmute sound effects' : 'Mute sound effects'}
              aria-pressed={settings.soundMuted}
              onClick={() => {
                const nextMuted = !settings.soundMuted;
                const nextVolume =
                  !nextMuted && settings.soundVolume === 0
                    ? 0.85
                    : settings.soundVolume;
                onUpdateSettings({
                  soundMuted: nextMuted,
                  soundVolume: nextVolume,
                });
                if (!nextMuted) {
                  playFlipSound(false, nextVolume);
                }
              }}
            >
              {settings.soundMuted || settings.soundVolume === 0 ? (
                <VolumeX className="w-4 h-4" strokeWidth={1.75} />
              ) : (
                <Volume2 className="w-4 h-4" strokeWidth={1.75} />
              )}
            </IconButton>

            <input
              type="range"
              min={0}
              max={100}
              step={1}
              aria-label="Sound effects volume"
              value={settings.soundMuted ? 0 : Math.round(settings.soundVolume * 100)}
              onChange={(e) => {
                const pct = Number(e.target.value);
                const nextVolume = Number((pct / 100).toFixed(2));
                onUpdateSettings({
                  soundVolume: nextVolume,
                  soundMuted: pct === 0,
                });
              }}
              onPointerUp={() => {
                if (!settings.soundMuted && settings.soundVolume > 0) {
                  playFlipSound(false, settings.soundVolume);
                }
              }}
              onKeyUp={(e) => {
                if (
                  (e.key === 'ArrowLeft' ||
                    e.key === 'ArrowRight' ||
                    e.key === 'ArrowUp' ||
                    e.key === 'ArrowDown') &&
                  !settings.soundMuted &&
                  settings.soundVolume > 0
                ) {
                  playFlipSound(false, settings.soundVolume);
                }
              }}
              className="w-32 sm:w-36 accent-neutral-900 dark:accent-white cursor-pointer"
            />

            <span className="font-mono text-xs tabular-nums text-ink-strong w-11 text-right">
              {settings.soundMuted
                ? 'Muted'
                : `${Math.round(settings.soundVolume * 100)}%`}
            </span>
          </div>
        </div>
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
          <Button variant="danger" onClick={onRequestClearAll}>
            <Trash2 className="w-4 h-4" strokeWidth={1.75} />
            Clear All Data
          </Button>
        </div>
      </section>
    </div>
  );
}
