import React from 'react';

export function Kbd({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <kbd
      className={[
        'inline-flex items-center justify-center font-mono text-2xs tabular-nums border border-line-strong bg-subtle text-ink-secondary rounded-[6px] px-1.5 py-0.5 leading-none min-w-[22px] h-[22px] select-none',
        className,
      ].join(' ')}
    >
      {children}
    </kbd>
  );
}
