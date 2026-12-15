import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, ChevronDown, Info } from 'lucide-react';
import { cn } from '../../lib/cn.ts';

export const Card: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, ...props }) => (
  <div
    className={cn('rounded-xl border border-border bg-card text-card-foreground', className)}
    {...props}
  />
);

export const Separator: React.FC<{ className?: string }> = ({ className }) => (
  <hr className={cn('border-0 border-t border-border', className)} />
);

export const Skeleton: React.FC<{ className?: string }> = ({ className }) => (
  <div className={cn('animate-pulse rounded-lg bg-muted', className)} aria-hidden="true" />
);

export interface AlertProps {
  variant?: 'info' | 'success' | 'destructive';
  title?: string;
  children: React.ReactNode;
  className?: string;
}

export const Alert: React.FC<AlertProps> = ({
  variant = 'info',
  title,
  children,
  className,
}) => {
  const Icon = variant === 'success' ? CheckCircle2 : variant === 'destructive' ? AlertCircle : Info;
  return (
    <div
      role={variant === 'destructive' ? 'alert' : 'status'}
      className={cn(
        'rounded-xl border p-4 flex items-start gap-3 text-sm',
        variant === 'destructive'
          ? 'border-destructive/40 bg-destructive/10 text-foreground'
          : variant === 'success'
          ? 'border-primary/40 bg-primary/10 text-foreground'
          : 'border-brass/40 bg-card text-foreground',
        className,
      )}
    >
      <Icon
        className={cn(
          'w-4 h-4 mt-0.5 shrink-0',
          variant === 'destructive'
            ? 'text-destructive'
            : variant === 'success'
            ? 'text-primary'
            : 'text-brass',
        )}
        aria-hidden="true"
      />
      <div className="space-y-1">
        {title && <p className="font-semibold text-foreground">{title}</p>}
        <div className="text-muted-foreground leading-relaxed">{children}</div>
      </div>
    </div>
  );
};

export interface SegmentedTabItem<T extends string> {
  value: T;
  label: string;
}

export function SegmentedTabs<T extends string>({
  value,
  onValueChange,
  items,
  className,
}: {
  value: T;
  onValueChange: (val: T) => void;
  items: Array<SegmentedTabItem<T>>;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={cn('inline-flex flex-wrap sm:flex-nowrap max-w-full items-center gap-1 p-1 rounded-lg bg-secondary', className)}
    >
      {items.map((item) => {
        const active = value === item.value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            data-state={active ? 'active' : 'inactive'}
            onClick={() => onValueChange(item.value)}
            className={cn(
              'min-h-[36px] px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              active
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

export interface AccordionItemData {
  id: string;
  question: string;
  answer: string;
}

export const Accordion: React.FC<{
  items: AccordionItemData[];
  defaultOpenIndex?: number | null;
}> = ({ items, defaultOpenIndex = 0 }) => {
  const [openIdx, setOpenIdx] = useState<number | null>(defaultOpenIndex);

  return (
    <div className="divide-y divide-border border-b border-border">
      {items.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div key={item.id} data-state={isOpen ? 'open' : 'closed'}>
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className="w-full py-4 flex items-center justify-between gap-4 text-start text-sm sm:text-base font-medium text-foreground hover:text-brass transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
            >
              <span>{item.question}</span>
              <ChevronDown
                className={cn('w-4 h-4 shrink-0 transition-transform', isOpen && 'rotate-180')}
                aria-hidden="true"
              />
            </button>
            {isOpen && (
              <p className="pb-4 text-sm text-muted-foreground leading-relaxed">{item.answer}</p>
            )}
          </div>
        );
      })}
    </div>
  );
};

export const Progress: React.FC<{ value: number; max?: number; className?: string }> = ({
  value,
  max = 100,
  className,
}) => {
  const pct = Math.max(0, Math.min(100, Math.round((value / max) * 100)));
  return (
    <div
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-muted', className)}
    >
      <div
        className="h-full bg-primary transition-all duration-300"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
};
