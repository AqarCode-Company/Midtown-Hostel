import React from 'react';
import { Check } from 'lucide-react';
import { cn } from '../../lib/cn.ts';

export const Label: React.FC<React.LabelHTMLAttributes<HTMLLabelElement>> = ({
  className,
  ...props
}) => (
  <label
    className={cn('block text-xs font-medium text-muted-foreground mb-1.5', className)}
    {...props}
  />
);

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  startIcon?: React.ReactNode;
  error?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, startIcon, error, ...props }, ref) => {
    const inputEl = (
      <input
        ref={ref}
        aria-invalid={error || undefined}
        className={cn(
          'w-full min-h-[44px] px-3 rounded-lg border bg-background text-sm text-foreground placeholder:text-muted-foreground/70 transition-colors',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          error ? 'border-destructive' : 'border-input',
          startIcon ? 'ps-9' : '',
          className,
        )}
        {...props}
      />
    );

    if (!startIcon) return inputEl;

    return (
      <div className="relative w-full">
        <span className="absolute top-1/2 -translate-y-1/2 start-3 text-muted-foreground pointer-events-none">
          {startIcon}
        </span>
        {inputEl}
      </div>
    );
  },
);
Input.displayName = 'Input';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error, ...props }, ref) => (
    <textarea
      ref={ref}
      aria-invalid={error || undefined}
      className={cn(
        'w-full p-3 rounded-lg border bg-background text-sm text-foreground placeholder:text-muted-foreground/70 transition-colors scroll-area',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        error ? 'border-destructive' : 'border-input',
        className,
      )}
      {...props}
    />
  ),
);
Textarea.displayName = 'Textarea';

export interface CheckboxProps {
  id?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: React.ReactNode;
  disabled?: boolean;
  className?: string;
}

export const Checkbox: React.FC<CheckboxProps> = ({
  id,
  checked,
  onCheckedChange,
  label,
  disabled,
  className,
}) => {
  return (
    <label
      htmlFor={id}
      data-state={checked ? 'checked' : 'unchecked'}
      className={cn(
        'inline-flex items-center gap-3 min-h-[44px] cursor-pointer select-none text-sm text-foreground',
        disabled && 'opacity-50 pointer-events-none',
        className,
      )}
    >
      <button
        id={id}
        type="button"
        role="checkbox"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onCheckedChange(!checked)}
        className={cn(
          'w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          checked
            ? 'bg-primary border-primary text-primary-foreground'
            : 'border-input bg-background',
        )}
      >
        {checked && <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />}
      </button>
      <span>{label}</span>
    </label>
  );
};

export interface RadioOptionProps {
  name: string;
  checked: boolean;
  onSelect: () => void;
  label: React.ReactNode;
  description?: string;
  className?: string;
}

export const RadioOption: React.FC<RadioOptionProps> = ({
  checked,
  onSelect,
  label,
  description,
  className,
}) => (
  <button
    type="button"
    role="radio"
    aria-checked={checked}
    data-state={checked ? 'checked' : 'unchecked'}
    onClick={onSelect}
    className={cn(
      'w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border text-start flex items-start gap-3 transition-colors cursor-pointer',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
      checked ? 'border-brass bg-card' : 'border-border bg-background/60 hover:bg-secondary/50',
      className,
    )}
  >
    <span
      aria-hidden="true"
      className={cn(
        'mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0',
        checked ? 'border-brass' : 'border-input',
      )}
    >
      {checked && <span className="w-2 h-2 rounded-full bg-brass" />}
    </span>
    <span className="space-y-0.5">
      <span className="block text-sm font-medium text-foreground">{label}</span>
      {description && <span className="block text-xs text-muted-foreground">{description}</span>}
    </span>
  </button>
);

export interface SwitchProps {
  id?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label?: string;
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
}

export const Switch: React.FC<SwitchProps> = ({
  id,
  checked,
  onCheckedChange,
  label,
  ariaLabel,
  disabled,
  className,
}) => (
  <div className={cn('inline-flex items-center gap-3 min-h-[40px]', className)}>
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel || label}
      disabled={disabled}
      data-state={checked ? 'checked' : 'unchecked'}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-transparent transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        checked ? 'bg-primary' : 'bg-input',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none block h-5 w-5 rounded-full bg-background shadow-sm transition-transform',
          checked ? 'translate-x-5 rtl:-translate-x-5' : 'translate-x-0.5 rtl:-translate-x-0.5',
        )}
      />
    </button>
    {label && (
      <label htmlFor={id} className="text-sm text-foreground cursor-pointer select-none">
        {label}
      </label>
    )}
  </div>
);
