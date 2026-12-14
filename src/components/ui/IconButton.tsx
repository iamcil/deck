import React from 'react';

export type IconButtonVariant = 'outline' | 'surface' | 'ghost' | 'solid';
export type IconButtonSize = 'sm' | 'md' | 'lg';

export interface IconButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  label: string;
}

const VARIANT_CLASSES: Record<IconButtonVariant, string> = {
  outline:
    'bg-transparent border border-line text-ink-muted hover:bg-hover hover:text-ink-strong',
  surface:
    'bg-surface border border-line text-ink-muted hover:bg-hover hover:text-ink-strong',
  ghost:
    'bg-transparent border border-transparent text-ink-muted hover:bg-hover hover:text-ink-strong',
  solid:
    'bg-accent border border-transparent text-accent-fg hover:bg-accent-hover',
};

const SIZE_CLASSES: Record<IconButtonSize, string> = {
  sm: 'w-6 h-6 rounded-[6px]',
  md: 'w-8 h-8 rounded-[8px]',
  lg: 'w-9 h-9 rounded-[8px]',
};

export function IconButton({
  variant = 'outline',
  size = 'md',
  label,
  className = '',
  type = 'button',
  children,
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={[
        'inline-flex items-center justify-center shrink-0 transition-colors duration-150 cursor-pointer disabled:opacity-45 disabled:pointer-events-none',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      ].join(' ')}
      {...rest}
    >
      {children}
    </button>
  );
}
