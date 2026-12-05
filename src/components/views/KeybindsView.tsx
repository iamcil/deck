import React from 'react';
import { SHORTCUT_GROUPS } from '../../lib/constants';
import { Kbd } from '../ui/Kbd';

export function KeybindsView() {
  const scopes = ['Home', 'Navigation', 'Decks', 'Global'] as const;

  return (
    <div className="w-full max-w-3xl mx-auto my-auto px-6 py-8 space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink-strong">
          Keybinds
        </h1>
        <p className="mt-1.5 text-sm text-ink-subtle">
          Every workflow in Deck is designed for uninterrupted keyboard control.
        </p>
      </div>

      <div className="space-y-8">
        {scopes.map((scope) => {
          const items = SHORTCUT_GROUPS.filter((s) => s.scope === scope);
          return (
            <section key={scope} className="space-y-3">
              <h2 className="font-display text-base font-semibold text-ink-strong">
                {scope}
              </h2>
              <div className="bg-surface border border-line rounded-[12px] divide-y divide-line-subtle overflow-hidden">
                {items.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-4 px-5 py-3 text-sm"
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
    </div>
  );
}
