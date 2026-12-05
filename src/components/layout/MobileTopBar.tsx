import { Menu } from 'lucide-react';
import { IconButton } from '../ui/IconButton';

interface MobileTopBarProps {
  onOpenMenu: () => void;
}

export function MobileTopBar({ onOpenMenu }: MobileTopBarProps) {
  return (
    <div className="lg:hidden h-12 px-4 bg-sidebar border-b border-line flex items-center justify-between shrink-0">
      <div className="flex items-center gap-3">
        <IconButton
          variant="outline"
          size="md"
          label="Open navigation menu"
          onClick={onOpenMenu}
        >
          <Menu className="w-4 h-4" strokeWidth={1.75} />
        </IconButton>
        <span className="font-display text-base font-bold tracking-tight text-ink-strong whitespace-nowrap">
          Deck
        </span>
      </div>
    </div>
  );
}
