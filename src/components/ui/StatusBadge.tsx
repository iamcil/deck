import React from 'react';

export interface StatusBadgeProps {
  children: React.ReactNode;
  variant?: 'plain' | 'bordered';
  className?: string;
}

export function StatusBadge({
  children,
  variant = 'bordered',
  className = '',
}: StatusBadgeProps) {
  const variantClasses =
    variant === 'bordered'
      ? 'bg-muted border border-line text-ink-secondary px-2 py-0.5 rounded-[6px]'
      : 'text-ink-subtle';

  return (
    <span
      className={[
        'inline-flex items-center font-mono text-2xs tabular-nums whitespace-nowrap shrink-0',
        variantClasses,
        className,
      ].join(' ')}
    >
      {children}
    </span>
  );
}
