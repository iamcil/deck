import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { IconButton } from './IconButton';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'lg' | '2xl';
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  size = 'lg',
  children,
  footer,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [open, onClose]);

  if (!open) return null;

  const widthClass = size === '2xl' ? 'max-w-2xl' : 'max-w-lg';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-backdrop backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={[
          'w-full bg-surface border border-line rounded-[16px] p-6 max-h-[85vh] flex flex-col',
          widthClass,
        ].join(' ')}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-line-subtle">
          <div className="min-w-0">
            <h2
              id="modal-title"
              className="font-display text-lg font-semibold tracking-tight text-ink-strong"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 text-xs text-ink-subtle">{subtitle}</p>
            )}
          </div>
          <IconButton
            variant="ghost"
            size="md"
            label="Close dialog"
            onClick={onClose}
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </IconButton>
        </div>

        <div className="py-5 overflow-y-auto flex-1 min-h-0">{children}</div>

        {footer && (
          <div className="pt-4 border-t border-line-subtle flex items-center justify-end gap-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
