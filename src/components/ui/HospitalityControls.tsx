import React, { useState } from 'react';
import { Check, Copy, Minus, Plus } from 'lucide-react';
import { cn } from '../../lib/cn.ts';
import { Button } from './Button.tsx';
import { Dialog, useToast } from './Overlays.tsx';

export interface NumberStepperProps {
  id?: string;
  value: number;
  onValueChange: (val: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
  ariaLabel?: string;
  className?: string;
}

export const NumberStepper: React.FC<NumberStepperProps> = ({
  id,
  value,
  onValueChange,
  min = 0,
  max = 99,
  step = 1,
  suffix,
  ariaLabel,
  className,
}) => {
  const clamp = (n: number) => Math.max(min, Math.min(max, n));
  return (
    <div
      id={id}
      role="group"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex items-center justify-between min-h-[44px] w-full rounded-lg border border-input bg-background px-1.5',
        className,
      )}
    >
      <button
        type="button"
        disabled={value <= min}
        onClick={() => onValueChange(clamp(value - step))}
        aria-label="Decrease"
        className="h-8 w-8 rounded-md flex items-center justify-center text-foreground hover:bg-secondary disabled:opacity-35 disabled:pointer-events-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
      <span className="text-sm font-medium text-foreground ltr-digits px-2 select-none">
        {value}
        {suffix ? <span className="text-muted-foreground ms-1 text-xs">{suffix}</span> : null}
      </span>
      <button
        type="button"
        disabled={value >= max}
        onClick={() => onValueChange(clamp(value + step))}
        aria-label="Increase"
        className="h-8 w-8 rounded-md flex items-center justify-center text-foreground hover:bg-secondary disabled:opacity-35 disabled:pointer-events-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
};

export interface CopyButtonProps {
  value: string;
  label?: string;
  copiedLabel?: string;
  variant?: 'outline' | 'secondary' | 'ghost';
  size?: 'sm' | 'md';
  className?: string;
}

export const CopyButton: React.FC<CopyButtonProps> = ({
  value,
  label,
  copiedLabel,
  variant = 'outline',
  size = 'sm',
  className,
}) => {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(copiedLabel || `Copied: ${value}`);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Copy unavailable');
    }
  };

  return (
    <Button type="button" variant={variant} size={size} onClick={handleCopy} className={className}>
      {copied ? (
        <Check className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
      ) : (
        <Copy className="w-3.5 h-3.5 text-brass shrink-0" aria-hidden="true" />
      )}
      {label && <span>{copied && copiedLabel ? copiedLabel : label}</span>}
    </Button>
  );
};

export type StatusTone = 'neutral' | 'brass' | 'success' | 'destructive';

const STATUS_DOT: Record<StatusTone, string> = {
  neutral: 'bg-muted-foreground',
  brass: 'bg-brass',
  success: 'bg-primary',
  destructive: 'bg-destructive',
};

export const StatusBadge: React.FC<{
  label: string;
  tone?: StatusTone;
  className?: string;
}> = ({ label, tone = 'neutral', className }) => (
  <span
    className={cn(
      'inline-flex items-center gap-1.5 text-xs font-medium text-foreground whitespace-nowrap',
      className,
    )}
  >
    <span className={cn('w-2 h-2 rounded-full shrink-0', STATUS_DOT[tone])} aria-hidden="true" />
    <span>{label}</span>
  </span>
);

export function toneForStatus(status: string): StatusTone {
  const s = status.toUpperCase();
  if (['CONFIRMED', 'CHECKED_IN', 'CLEAN', 'DONE', 'PAID'].includes(s)) return 'success';
  if (['CANCELLED', 'NO_SHOW', 'OOO', 'DIRTY', 'FAILED'].includes(s)) return 'destructive';
  if (['HOLD', 'PENDING', 'IN_PROGRESS', 'INSPECT', 'NEW', 'PARTIAL'].includes(s)) return 'brass';
  return 'neutral';
}

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}> = ({ icon, title, description, action, className }) => (
  <div
    className={cn(
      'rounded-xl border border-dashed border-border bg-card/40 p-8 text-center flex flex-col items-center justify-center gap-2',
      className,
    )}
  >
    {icon && <div className="text-brass mb-1">{icon}</div>}
    <p className="text-sm font-semibold text-foreground">{title}</p>
    {description && <p className="text-xs text-muted-foreground max-w-sm">{description}</p>}
    {action && <div className="mt-2">{action}</div>}
  </div>
);

export const StatCard: React.FC<{
  label: string;
  value: React.ReactNode;
  hint?: string;
  className?: string;
}> = ({ label, value, hint, className }) => (
  <div className={cn('rounded-xl border border-border bg-card p-4 space-y-1', className)}>
    <span className="text-xs text-muted-foreground block">{label}</span>
    <div className="font-display text-3xl text-foreground ltr-digits">{value}</div>
    {hint && <span className="text-[11px] text-muted-foreground block">{hint}</span>}
  </div>
);

export const Stepper: React.FC<{
  steps: readonly string[];
  currentStep: number; // 1-indexed
  onStepSelect?: (stepNumber: number) => void;
  className?: string;
}> = ({ steps, currentStep, onStepSelect, className }) => (
  <ol className={cn('grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs', className)}>
    {steps.map((label, idx) => {
      const stepNum = idx + 1;
      const active = currentStep === stepNum;
      const done = currentStep > stepNum;
      const clickable = done && onStepSelect;
      return (
        <li key={label}>
          <button
            type="button"
            disabled={!clickable}
            onClick={() => clickable && onStepSelect(stepNum)}
            className={cn(
              'w-full rounded-lg border p-3 text-start transition-colors',
              clickable ? 'cursor-pointer hover:border-brass' : 'cursor-default',
              active
                ? 'border-brass bg-card text-foreground font-semibold'
                : done
                ? 'border-primary/40 bg-primary/10 text-foreground'
                : 'border-border bg-card/40 text-muted-foreground',
            )}
          >
            <span className="flex items-start gap-1.5">
              <span className="ltr-digits shrink-0">0{stepNum}.</span>
              <span className="min-w-0">{label}</span>
            </span>
          </button>
        </li>
      );
    })}
  </ol>
);

export const Tooltip: React.FC<{
  content: string;
  children: React.ReactNode;
  className?: string;
}> = ({ content, children, className }) => (
  <span className={cn('relative inline-flex group', className)}>
    {children}
    <span
      role="tooltip"
      className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity absolute bottom-full start-1/2 -translate-x-1/2 rtl:translate-x-1/2 mb-2 z-50 whitespace-nowrap rounded-lg border border-border bg-popover px-2.5 py-1 text-[11px] font-medium text-popover-foreground shadow-md"
    >
      {content}
    </span>
  </span>
);

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  loading = false,
  onConfirm,
}) => (
  <Dialog open={open} onOpenChange={onOpenChange} title={title} maxWidthClass="max-w-md">
    <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
    <div className="flex items-center justify-end gap-2 pt-2">
      <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
        {cancelLabel}
      </Button>
      <Button
        variant={destructive ? 'destructive' : 'primary'}
        loading={loading}
        onClick={onConfirm}
      >
        {confirmLabel}
      </Button>
    </div>
  </Dialog>
);
