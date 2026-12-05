import { Search, X } from 'lucide-react';

export interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  surface?: 'subtle' | 'surface';
  className?: string;
  ariaLabel?: string;
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search...',
  surface = 'subtle',
  className = '',
  ariaLabel = 'Search',
}: SearchInputProps) {
  const bgClass = surface === 'surface' ? 'bg-surface' : 'bg-subtle';

  return (
    <div
      className={[
        'relative flex items-center rounded-[12px] border border-line transition-colors duration-150 focus-within:border-line-focus',
        bgClass,
        className,
      ].join(' ')}
    >
      <Search
        className="w-4 h-4 text-ink-faint ml-3 shrink-0 pointer-events-none"
        strokeWidth={1.75}
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        data-search-input="true"
        className="w-full bg-transparent px-2.5 py-2 text-sm text-ink-primary placeholder:text-ink-faint focus:outline-none"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="mr-2 p-1 rounded-[6px] text-ink-muted hover:text-ink-strong hover:bg-hover transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" strokeWidth={1.75} />
        </button>
      ) : (
        <span className="mr-3 font-mono text-2xs tabular-nums text-ink-faint border border-line rounded-[4px] px-1.5 py-0.5 select-none pointer-events-none">
          /
        </span>
      )}
    </div>
  );
}
