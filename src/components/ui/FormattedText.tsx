import React from 'react';

/**
 * Safely renders card text with inline `code` spans and preserved line breaks
 * without raw HTML injection.
 */
export function FormattedText({
  text,
  className = '',
}: {
  text: string;
  className?: string;
}) {
  const lines = text.split('\n');

  return (
    <div className={['space-y-2', className].join(' ')}>
      {lines.map((line, lineIdx) => {
        const parts = line.split(/(`[^`]+`)/g);
        return (
          <p key={lineIdx} className="leading-relaxed">
            {parts.map((part, idx) => {
              if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
                return (
                  <code
                    key={idx}
                    className="font-mono text-[0.88em] bg-subtle border border-line-subtle rounded-[4px] px-1.5 py-0.5 text-ink-strong"
                  >
                    {part.slice(1, -1)}
                  </code>
                );
              }
              return <React.Fragment key={idx}>{part}</React.Fragment>;
            })}
          </p>
        );
      })}
    </div>
  );
}
