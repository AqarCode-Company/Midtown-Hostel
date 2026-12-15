import React, { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '../../lib/cn.ts';

export interface SelectOption {
  value: string;
  label: string;
  hint?: string;
  disabled?: boolean;
}

export interface SelectProps {
  id?: string;
  value: string;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  ariaLabel?: string;
  size?: 'sm' | 'md';
  disabled?: boolean;
  className?: string;
}

export const Select: React.FC<SelectProps> = ({
  id,
  value,
  onValueChange,
  options,
  placeholder = 'Select...',
  ariaLabel,
  size = 'md',
  disabled = false,
  className,
}) => {
  const [open, setOpen] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState<number>(() =>
    Math.max(0, options.findIndex((o) => o.value === value)),
  );
  const rootRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlightIndex((i) => Math.min(options.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlightIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter') {
        const opt = options[highlightIndex];
        if (opt && !opt.disabled) {
          e.preventDefault();
          onValueChange(opt.value);
          setOpen(false);
        }
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, highlightIndex, options, onValueChange]);

  const selected = options.find((o) => o.value === value);

  return (
    <div ref={rootRef} className={cn('relative inline-block w-full', className)}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        data-state={open ? 'open' : 'closed'}
        onClick={() => {
          const idx = options.findIndex((o) => o.value === value);
          setHighlightIndex(idx >= 0 ? idx : 0);
          setOpen((v) => !v);
        }}
        className={cn(
          'w-full flex items-center justify-between gap-2 rounded-lg border border-input bg-card text-foreground text-start transition-colors cursor-pointer',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          size === 'sm' ? 'min-h-[38px] px-2.5 text-xs' : 'min-h-[44px] px-3 text-sm',
        )}
      >
        <span className={cn('truncate', !selected && 'text-muted-foreground')}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={cn('w-4 h-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute z-50 mt-1.5 w-full min-w-[160px] max-h-64 overflow-y-auto scroll-area rounded-xl border border-border bg-popover text-popover-foreground p-1.5 shadow-lg"
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isHighlighted = idx === highlightIndex;
            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  disabled={opt.disabled}
                  onMouseEnter={() => setHighlightIndex(idx)}
                  onClick={() => {
                    onValueChange(opt.value);
                    setOpen(false);
                  }}
                  className={cn(
                    'w-full min-h-[36px] px-2.5 py-1.5 rounded-lg text-start flex items-center justify-between gap-2 text-xs sm:text-sm transition-colors cursor-pointer',
                    isSelected && 'bg-secondary font-medium text-foreground',
                    !isSelected && isHighlighted && 'bg-secondary/70 text-foreground',
                    !isSelected && !isHighlighted && 'text-popover-foreground hover:bg-secondary/60',
                    opt.disabled && 'opacity-40 pointer-events-none',
                  )}
                >
                  <span className="truncate">
                    {opt.label}
                    {opt.hint && (
                      <span className="block text-[11px] text-muted-foreground">{opt.hint}</span>
                    )}
                  </span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-brass shrink-0" aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export interface DropdownItem {
  id: string;
  label: string;
  hint?: string;
  icon?: React.ReactNode;
  active?: boolean;
  destructive?: boolean;
  onSelect: () => void;
}

export interface DropdownMenuProps {
  trigger: React.ReactNode;
  items: DropdownItem[];
  align?: 'start' | 'end';
  ariaLabel: string;
  className?: string;
}

export const DropdownMenu: React.FC<DropdownMenuProps> = ({
  trigger,
  items,
  align = 'end',
  ariaLabel,
  className,
}) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={ref} className={cn('relative inline-block', className)}>
      <div
        role="button"
        tabIndex={0}
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        data-state={open ? 'open' : 'closed'}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setOpen((v) => !v);
          }
        }}
        className="inline-flex cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {trigger}
      </div>

      {open && (
        <div
          role="menu"
          className={cn(
            'absolute z-50 mt-1.5 min-w-[190px] rounded-xl border border-border bg-popover text-popover-foreground p-1.5 shadow-lg',
            align === 'end' ? 'end-0' : 'start-0',
          )}
        >
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              onClick={() => {
                item.onSelect();
                setOpen(false);
              }}
              className={cn(
                'w-full min-h-[38px] px-3 py-1.5 rounded-lg text-start flex items-center justify-between gap-3 text-xs sm:text-sm transition-colors cursor-pointer',
                item.destructive
                  ? 'text-destructive hover:bg-destructive/10'
                  : item.active
                  ? 'bg-secondary font-medium text-foreground'
                  : 'text-popover-foreground hover:bg-secondary/70',
              )}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                {item.icon && <span className="text-muted-foreground shrink-0">{item.icon}</span>}
                <span className="truncate">
                  {item.label}
                  {item.hint && (
                    <span className="block text-[11px] text-muted-foreground">{item.hint}</span>
                  )}
                </span>
              </span>
              {item.active && <Check className="w-3.5 h-3.5 text-brass shrink-0" aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
