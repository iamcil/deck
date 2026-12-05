import React, { useEffect } from 'react';
import {
  Home,
  Keyboard,
  Layers,
  PanelLeftClose,
  Settings,
  X,
} from 'lucide-react';
import { NAV_ITEMS } from '../../lib/constants';
import type { ViewId } from '../../types/deck';
import { IconButton } from '../ui/IconButton';

interface SidebarProps {
  activeView: ViewId;
  onSelectView: (view: ViewId) => void;
  sidebarHidden: boolean;
  onHideSidebar: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const VIEW_ICONS: Record<
  'home' | 'decks' | 'keybinds' | 'settings',
  React.ComponentType<{ className?: string; strokeWidth?: number }>
> = {
  home: Home,
  decks: Layers,
  keybinds: Keyboard,
  settings: Settings,
};

export function Sidebar({
  activeView,
  onSelectView,
  sidebarHidden,
  onHideSidebar,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseMobile();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [mobileOpen, onCloseMobile]);

  const primaryItems = NAV_ITEMS.filter((i) => i.section === 'primary');
  const footerItems = NAV_ITEMS.filter((i) => i.section === 'footer');

  const isNavItemActive = (id: ViewId) => {
    if (id === 'decks' && (activeView === 'cards' || activeView === 'import')) {
      return true;
    }
    return activeView === id;
  };

  const renderNavContent = (isMobileDrawer = false) => (
    <div className="flex flex-col h-full bg-sidebar w-[260px] border-r border-line">
      <div className="h-14 px-5 flex items-center justify-between border-b border-line shrink-0">
        <span className="font-display text-lg font-bold tracking-tight text-ink-strong whitespace-nowrap">
          Deck
        </span>

        {isMobileDrawer ? (
          <IconButton
            variant="ghost"
            size="sm"
            label="Close navigation"
            onClick={onCloseMobile}
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </IconButton>
        ) : (
          <IconButton
            variant="ghost"
            size="sm"
            label="Hide navigation sidebar"
            onClick={onHideSidebar}
          >
            <PanelLeftClose className="w-4 h-4" strokeWidth={1.75} />
          </IconButton>
        )}
      </div>

      <nav
        className="flex-1 overflow-y-auto px-3 py-4 space-y-1"
        aria-label="Primary navigation"
      >
        {primaryItems.map((item) => {
          const Icon =
            VIEW_ICONS[item.id as keyof typeof VIEW_ICONS] ?? Home;
          const isActive = isNavItemActive(item.id);

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectView(item.id);
                if (isMobileDrawer) onCloseMobile();
              }}
              className={[
                'w-full flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-sm transition-colors duration-150 whitespace-nowrap cursor-pointer',
                isActive
                  ? 'bg-hover-strong text-ink-strong font-medium'
                  : 'text-ink-muted hover:bg-hover hover:text-ink-strong',
              ].join(' ')}
            >
              <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="px-3 py-3 border-t border-line space-y-1 shrink-0">
        {footerItems.map((item) => {
          const Icon =
            VIEW_ICONS[item.id as keyof typeof VIEW_ICONS] ?? Settings;
          const isActive = isNavItemActive(item.id);

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectView(item.id);
                if (isMobileDrawer) onCloseMobile();
              }}
              className={[
                'w-full flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-sm transition-colors duration-150 whitespace-nowrap cursor-pointer',
                isActive
                  ? 'bg-hover-strong text-ink-strong font-medium'
                  : 'text-ink-muted hover:bg-hover hover:text-ink-strong',
              ].join(' ')}
            >
              <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <>
      {!sidebarHidden && (
        <aside className="hidden lg:flex shrink-0 h-full">
          {renderNavContent(false)}
        </aside>
      )}

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-backdrop backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              onCloseMobile();
            }
          }}
        >
          <div className="h-full shrink-0">{renderNavContent(true)}</div>
        </div>
      )}
    </>
  );
}
