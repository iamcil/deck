import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  meta?: string;
}

export interface SelectDropdownProps<T extends string = string> {
  value: T;
  onChange: (value: T) => void;
  options: SelectOption<T>[];
  label?: string;
  className?: string;
}

export function SelectDropdown<T extends string = string>({
  value,
  onChange,
  options,
  label,
  className = '',
}: SelectDropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;

    const handleMouseDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={['relative inline-block', className].join(' ')}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label ?? 'Select option'}
        onClick={() => setOpen((prev) => !prev)}
        className="w-full inline-flex items-center justify-between gap-2 px-3 py-2 text-sm rounded-[12px] bg-surface border border-line text-ink-primary hover:bg-hover transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]"
      >
        <span className="truncate">
          {label ? (
            <span className="text-ink-subtle mr-1.5">{label}:</span>
          ) : null}
          <span className="font-medium text-ink-strong">
            {selected?.label ?? ''}
          </span>
        </span>
        <ChevronDown
          className={[
            'w-4 h-4 text-ink-subtle shrink-0 transition-transform duration-150',
            open ? 'rotate-180' : '',
          ].join(' ')}
          strokeWidth={1.75}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute right-0 mt-1.5 min-w-[200px] w-full z-40 rounded-[12px] bg-surface-glass backdrop-blur-md border border-line p-1 max-h-64 overflow-y-auto"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={[
                  'flex items-center justify-between gap-2 px-2.5 py-2 rounded-[8px] text-xs cursor-pointer transition-colors',
                  isSelected
                    ? 'bg-hover-strong text-ink-strong font-medium'
                    : 'text-ink-muted hover:bg-hover hover:text-ink-strong',
                ].join(' ')}
              >
                <span className="truncate">{opt.label}</span>
                <span className="flex items-center gap-2 shrink-0">
                  {opt.meta && (
                    <span className="font-mono text-2xs tabular-nums text-ink-subtle">
                      {opt.meta}
                    </span>
                  )}
                  {isSelected && (
                    <Check className="w-3.5 h-3.5 text-ink-strong" strokeWidth={1.75} />
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
