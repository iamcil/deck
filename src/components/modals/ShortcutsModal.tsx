import React from 'react';
import { SHORTCUT_GROUPS } from '../../lib/constants';
import { Button } from '../ui/Button';
import { Kbd } from '../ui/Kbd';
import { Modal } from '../ui/Modal';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

export function ShortcutsModal({ open, onClose }: ShortcutsModalProps) {
  const scopes = ['Home', 'Navigation', 'Decks', 'Global'] as const;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="2xl"
      title="Keyboard Shortcuts"
      subtitle="Navigate, flip, and rate without leaving the keyboard."
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="space-y-6">
        {scopes.map((scope) => {
          const items = SHORTCUT_GROUPS.filter((s) => s.scope === scope);
          return (
            <section key={scope}>
              <h3 className="text-xs font-medium text-ink-muted mb-2.5">
                {scope}
              </h3>
              <div className="border border-line rounded-[12px] divide-y divide-line-subtle overflow-hidden">
                {items.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-4 px-4 py-2.5 bg-surface text-sm"
                  >
                    <span className="text-ink-secondary">{item.action}</span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      {item.keys.map((k, kIdx) => (
                        <React.Fragment key={kIdx}>
                          {kIdx > 0 && scope === 'Navigation' && (
                            <span className="text-ink-faint text-2xs font-mono">
                              then
                            </span>
                          )}
                          {kIdx > 0 &&
                            scope !== 'Navigation' &&
                            k !== '+' &&
                            k !== '-' &&
                            k !== '0' && (
                              <span className="text-ink-faint text-2xs font-mono">
                                /
                              </span>
                            )}
                          <Kbd>{k}</Kbd>
                        </React.Fragment>
                      ))}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </Modal>
  );
}
