import React from 'react';
import { AlertCircle, Info, RotateCw } from 'lucide-react';
import { Button } from './Button';

export interface AlertBannerProps {
  mode?: 'neutral' | 'danger' | 'retry';
  title?: string;
  children: React.ReactNode;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export function AlertBanner({
  mode = 'neutral',
  title,
  children,
  onRetry,
  retryLabel = 'Retry',
  className = '',
}: AlertBannerProps) {
  if (mode === 'danger') {
    return (
      <div
        role="alert"
        className={[
          'rounded-[12px] bg-danger border border-danger-line px-4 py-3 flex items-start gap-3',
          className,
        ].join(' ')}
      >
        <AlertCircle
          className="w-4 h-4 text-danger-icon shrink-0 mt-0.5"
          strokeWidth={1.75}
        />
        <div className="min-w-0 flex-1 text-sm text-danger-ink">
          {title && <p className="font-medium mb-0.5">{title}</p>}
          <div className="text-xs leading-relaxed text-danger-muted">
            {children}
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'retry') {
    return (
      <div
        className={[
          'rounded-[12px] bg-faint border border-line px-4 py-3 flex items-center justify-between gap-4',
          className,
        ].join(' ')}
      >
        <div className="min-w-0 text-sm text-ink-secondary">
          {title && <p className="font-medium text-ink-strong">{title}</p>}
          <div className="text-xs text-ink-subtle">{children}</div>
        </div>
        {onRetry && (
          <Button variant="outline" size="compact" onClick={onRetry}>
            <RotateCw className="w-3.5 h-3.5" strokeWidth={1.75} />
            {retryLabel}
          </Button>
        )}
      </div>
    );
  }

  return (
    <div
      className={[
        'rounded-[12px] bg-muted border border-line-subtle px-4 py-3 flex items-start gap-3',
        className,
      ].join(' ')}
    >
      <Info
        className="w-4 h-4 text-ink-muted shrink-0 mt-0.5"
        strokeWidth={1.75}
      />
      <div className="min-w-0 flex-1 text-xs leading-relaxed text-ink-secondary">
        {title && (
          <p className="font-medium text-ink-strong text-sm mb-0.5">{title}</p>
        )}
        {children}
      </div>
    </div>
  );
}
