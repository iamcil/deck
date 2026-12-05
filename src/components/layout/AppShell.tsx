import React from 'react';
import { Keyboard, Maximize2, Minimize2, Settings } from 'lucide-react';
import { NAV_ITEMS } from '../../lib/constants';
import type { ViewId } from '../../types/deck';
import { IconButton } from '../ui/IconButton';

interface AppShellProps {
  activeView: ViewId;
  onSelectView: (view: ViewId) => void;
  zoom: number;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  children: React.ReactNode;
}

export function AppShell({
  activeView,
  onSelectView,
  zoom,
  isFullscreen,
  onToggleFullscreen,
  children,
}: AppShellProps) {
  const inverseScale = 100 / zoom;
  const primaryNavItems = NAV_ITEMS.filter((item) => item.section === 'primary');

  const isNavItemActive = (id: ViewId) => {
    if (id === 'decks' && (activeView === 'cards' || activeView === 'import')) {
      return true;
    }
    return activeView === id;
  };

  return (
    <div className="h-screen w-screen overflow-hidden bg-canvas">
      <div
        className="flex flex-col overflow-hidden bg-canvas relative"
        style={{
          width: `${inverseScale}%`,
          height: `${inverseScale}%`,
          transform: `scale(${zoom})`,
          transformOrigin: 'top left',
        }}
      >
        {!isFullscreen ? (
          <header className="w-full border-b border-line-subtle bg-canvas/95 shrink-0">
            <div className="max-w-3xl mx-auto px-6 h-14 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
              <button
                type="button"
                onClick={() => onSelectView('home')}
                className="justify-self-start font-display text-lg font-bold tracking-tight text-ink-strong whitespace-nowrap shrink-0 cursor-pointer"
              >
                Deck
              </button>

              <nav
                aria-label="Primary navigation"
                className="justify-self-center flex items-center gap-6 sm:gap-8 text-sm"
              >
                {primaryNavItems.map((item) => {
                  const active = isNavItemActive(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectView(item.id)}
                      className={[
                        'whitespace-nowrap shrink-0 py-1 transition-colors duration-150 cursor-pointer',
                        active
                          ? 'text-ink-strong font-medium underline underline-offset-8 decoration-1'
                          : 'text-ink-muted hover:text-ink-strong',
                      ].join(' ')}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </nav>

              <div className="justify-self-end flex items-center gap-1 shrink-0">
                <IconButton
                  variant="ghost"
                  size="md"
                  label="Enter full screen mode (F)"
                  onClick={onToggleFullscreen}
                >
                  <Maximize2 className="w-4 h-4" strokeWidth={1.75} />
                </IconButton>

                <IconButton
                  variant={activeView === 'keybinds' ? 'surface' : 'ghost'}
                  size="md"
                  label="Keybinds"
                  aria-current={activeView === 'keybinds' ? 'page' : undefined}
                  className={
                    activeView === 'keybinds' ? 'text-ink-strong' : undefined
                  }
                  onClick={() => onSelectView('keybinds')}
                >
                  <Keyboard className="w-4 h-4" strokeWidth={1.75} />
                </IconButton>

                <IconButton
                  variant={activeView === 'settings' ? 'surface' : 'ghost'}
                  size="md"
                  label="Settings"
                  aria-current={activeView === 'settings' ? 'page' : undefined}
                  className={
                    activeView === 'settings' ? 'text-ink-strong' : undefined
                  }
                  onClick={() => onSelectView('settings')}
                >
                  <Settings className="w-4 h-4" strokeWidth={1.75} />
                </IconButton>
              </div>
            </div>
          </header>
        ) : (
          <div className="fixed top-4 right-4 z-30">
            <IconButton
              variant="surface"
              size="md"
              label="Exit full screen mode (Esc)"
              onClick={onToggleFullscreen}
            >
              <Minimize2 className="w-4 h-4" strokeWidth={1.75} />
            </IconButton>
          </div>
        )}

        <main className="flex-1 min-h-0 overflow-y-auto bg-canvas flex flex-col">
          {children}
        </main>
      </div>
    </div>
  );
}
