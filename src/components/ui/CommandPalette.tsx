import React, { useEffect, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '../../lib/cn.ts';

export interface CommandEntry {
  id: string;
  group: string;
  label: string;
  hint?: string;
  onSelect: () => void;
}

export const CommandPalette: React.FC<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entries: CommandEntry[];
  placeholder?: string;
}> = ({ open, onOpenChange, entries, placeholder = 'Jump to reservation, room, or screen...' }) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      } else if (e.key === 'Escape' && open) {
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [open, onOpenChange]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries.slice(0, 12);
    return entries
      .filter(
        (e) =>
          e.label.toLowerCase().includes(q) ||
          (e.hint && e.hint.toLowerCase().includes(q)) ||
          e.group.toLowerCase().includes(q),
      )
      .slice(0, 14);
  }, [entries, query]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-xs pt-20 px-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onOpenChange(false);
      }}
    >
      <div className="w-full max-w-lg rounded-2xl border border-border bg-popover text-popover-foreground shadow-2xl overflow-hidden">
        <div className="flex items-center gap-2.5 px-4 border-b border-border">
          <Search className="w-4 h-4 text-muted-foreground shrink-0" aria-hidden="true" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            className="w-full min-h-[48px] bg-transparent text-sm text-foreground focus:outline-none"
          />
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Close"
            className="p-1.5 rounded-md hover:bg-secondary"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto scroll-area p-2 space-y-1">
          {filtered.length === 0 ? (
            <p className="p-6 text-center text-xs text-muted-foreground">No matching results.</p>
          ) : (
            filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  item.onSelect();
                  onOpenChange(false);
                  setQuery('');
                }}
                className={cn(
                  'w-full min-h-[40px] px-3 py-2 rounded-lg text-start flex items-center justify-between gap-3 text-xs hover:bg-secondary transition-colors cursor-pointer',
                )}
              >
                <span className="font-medium text-foreground truncate">{item.label}</span>
                <span className="text-muted-foreground shrink-0">
                  {item.hint ? `${item.group} · ${item.hint}` : item.group}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
