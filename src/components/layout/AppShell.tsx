import React from 'react';
import { PanelLeftOpen } from 'lucide-react';
import type { ViewId } from '../../types/deck';
import { IconButton } from '../ui/IconButton';
import { MobileTopBar } from './MobileTopBar';
import { Sidebar } from './Sidebar';

interface AppShellProps {
  activeView: ViewId;
  onSelectView: (view: ViewId) => void;
  zoom: number;
  sidebarHidden: boolean;
  onToggleSidebarHidden: () => void;
  mobileOpen: boolean;
  onOpenMobile: () => void;
  onCloseMobile: () => void;
  children: React.ReactNode;
}

export function AppShell({
  activeView,
  onSelectView,
  zoom,
  sidebarHidden,
  onToggleSidebarHidden,
  mobileOpen,
  onOpenMobile,
  onCloseMobile,
  children,
}: AppShellProps) {
  const inverseScale = 100 / zoom;

  return (
    <div className="h-screen w-screen overflow-hidden bg-canvas">
      <div
        className="flex flex-col overflow-hidden bg-canvas"
        style={{
          width: `${inverseScale}%`,
          height: `${inverseScale}%`,
          transform: `scale(${zoom})`,
          transformOrigin: 'top left',
        }}
      >
        <MobileTopBar onOpenMenu={onOpenMobile} />

        <div className="flex flex-1 min-h-0 overflow-hidden relative">
          <Sidebar
            activeView={activeView}
            onSelectView={onSelectView}
            sidebarHidden={sidebarHidden}
            onHideSidebar={onToggleSidebarHidden}
            mobileOpen={mobileOpen}
            onCloseMobile={onCloseMobile}
          />

          {sidebarHidden && (
            <div className="hidden lg:block fixed top-4 left-4 z-30">
              <IconButton
                variant="surface"
                size="md"
                label="Show navigation sidebar"
                onClick={onToggleSidebarHidden}
              >
                <PanelLeftOpen className="w-4 h-4" strokeWidth={1.75} />
              </IconButton>
            </div>
          )}

          <main className="flex-1 min-w-0 overflow-y-auto bg-canvas">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
