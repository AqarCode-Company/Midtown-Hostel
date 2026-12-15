import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { cn } from '../../lib/cn.ts';

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d);
}

function addDaysIso(iso: string, days: number): string {
  const dt = parseIsoDate(iso);
  dt.setDate(dt.getDate() + days);
  return toIsoDate(dt);
}

function diffNights(fromIso: string, toIso: string): number {
  if (!fromIso || !toIso) return 0;
  const ms = parseIsoDate(toIso).getTime() - parseIsoDate(fromIso).getTime();
  return Math.max(0, Math.round(ms / 86_400_000));
}

function buildMonthGrid(year: number, month: number): Array<{ iso: string; day: number; inMonth: boolean }> {
  const firstDay = new Date(year, month, 1);
  const startWeekday = firstDay.getDay(); // 0=Sun
  const startDate = new Date(year, month, 1 - startWeekday);
  const cells: Array<{ iso: string; day: number; inMonth: boolean }> = [];
  for (let i = 0; i < 42; i++) {
    const cellDate = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
    cells.push({
      iso: toIsoDate(cellDate),
      day: cellDate.getDate(),
      inMonth: cellDate.getMonth() === month,
    });
  }
  return cells;
}

function formatDisplayDate(iso: string, locale: 'en' | 'ar'): string {
  if (!iso) return '';
  const dt = parseIsoDate(iso);
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(dt);
}

function getWeekdayLabels(locale: 'en' | 'ar'): string[] {
  const base = new Date(2026, 10, 1); // Sunday
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-US', {
      weekday: 'short',
    }).format(d);
  });
}

export interface DatePickerProps {
  id?: string;
  value: string;
  onValueChange: (iso: string) => void;
  minDate?: string;
  maxDate?: string;
  locale?: 'en' | 'ar';
  placeholder?: string;
  ariaLabel?: string;
  size?: 'sm' | 'md';
  disabled?: boolean;
  className?: string;
}

export const DatePicker: React.FC<DatePickerProps> = ({
  id,
  value,
  onValueChange,
  minDate,
  maxDate,
  locale = 'en',
  placeholder,
  ariaLabel,
  size = 'md',
  disabled = false,
  className,
}) => {
  const [open, setOpen] = useState(false);
  const initialDate = value ? parseIsoDate(value) : new Date();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const rootRef = useRef<HTMLDivElement>(null);
  const dialogId = useId();
  const todayIso = toIsoDate(new Date());

  useEffect(() => {
    if (value) {
      const d = parseIsoDate(value);
      setViewYear(d.getFullYear());
      setViewMonth(d.getMonth());
    }
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const monthTitle = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-US', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(viewYear, viewMonth, 1));

  const weekdays = useMemo(() => getWeekdayLabels(locale), [locale]);
  const cells = useMemo(() => buildMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  return (
    <div ref={rootRef} className={cn('relative inline-block w-full', className)}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={dialogId}
        data-state={open ? 'open' : 'closed'}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'w-full flex items-center justify-between gap-2 rounded-lg border border-input bg-background text-foreground text-start transition-colors cursor-pointer',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          size === 'sm' ? 'min-h-[40px] px-2.5 text-xs sm:text-sm' : 'min-h-[44px] px-3 text-sm',
        )}
      >
        <span className={cn('truncate ltr-digits', !value && 'text-muted-foreground')}>
          {value ? formatDisplayDate(value, locale) : placeholder || (locale === 'ar' ? 'اختر التاريخ' : 'Pick a date')}
        </span>
        <CalendarIcon className="w-4 h-4 shrink-0 text-brass" aria-hidden="true" />
      </button>

      {open && (
        <div
          id={dialogId}
          role="dialog"
          aria-label={monthTitle}
          className="absolute z-50 mt-1.5 w-72 rounded-xl border border-border bg-popover text-popover-foreground p-3 shadow-xl start-0"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label={locale === 'ar' ? 'الشهر السابق' : 'Previous month'}
              className="min-h-[34px] min-w-[34px] rounded-lg flex items-center justify-center hover:bg-secondary cursor-pointer"
            >
              {locale === 'ar' ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
            <span className="text-xs font-semibold text-foreground">{monthTitle}</span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label={locale === 'ar' ? 'الشهر التالي' : 'Next month'}
              className="min-h-[34px] min-w-[34px] rounded-lg flex items-center justify-center hover:bg-secondary cursor-pointer"
            >
              {locale === 'ar' ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 mb-1">
            {weekdays.map((wd) => (
              <span key={wd} className="text-[10px] font-medium text-muted-foreground text-center py-1">
                {wd}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {cells.map((cell) => {
              const isSelected = cell.iso === value;
              const isToday = cell.iso === todayIso;
              const isDisabled =
                (minDate && cell.iso < minDate) || (maxDate && cell.iso > maxDate);
              return (
                <button
                  key={cell.iso}
                  type="button"
                  disabled={Boolean(isDisabled)}
                  onClick={() => {
                    onValueChange(cell.iso);
                    setOpen(false);
                  }}
                  className={cn(
                    'h-8 w-full rounded-md text-xs font-medium ltr-digits transition-colors cursor-pointer flex items-center justify-center',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isSelected
                      ? 'bg-primary text-primary-foreground'
                      : isToday
                      ? 'border border-brass text-foreground hover:bg-secondary'
                      : cell.inMonth
                      ? 'text-foreground hover:bg-secondary'
                      : 'text-muted-foreground/45 hover:bg-secondary/50',
                    isDisabled && 'opacity-30 pointer-events-none',
                  )}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export interface DateRangePickerProps {
  checkIn: string;
  checkOut: string;
  onChange: (range: { checkIn: string; checkOut: string }) => void;
  minDate?: string;
  locale?: 'en' | 'ar';
  checkInLabel?: string;
  checkOutLabel?: string;
  className?: string;
}

export const DateRangePicker: React.FC<DateRangePickerProps> = ({
  checkIn,
  checkOut,
  onChange,
  minDate,
  locale = 'en',
  checkInLabel,
  checkOutLabel,
  className,
}) => {
  const effectiveMin = minDate || toIsoDate(new Date());
  const [open, setOpen] = useState(false);
  const [selectingEnd, setSelectingEnd] = useState(false);
  const [hoverIso, setHoverIso] = useState<string | null>(null);
  const anchorDate = checkIn ? parseIsoDate(checkIn) : new Date();
  const [viewYear, setViewYear] = useState(anchorDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(anchorDate.getMonth());
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
        setSelectingEnd(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setSelectingEnd(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const monthTitle = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-US', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(viewYear, viewMonth, 1));
  const weekdays = useMemo(() => getWeekdayLabels(locale), [locale]);
  const cells = useMemo(() => buildMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);
  const nights = diffNights(checkIn, checkOut);

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const handleDayClick = (iso: string) => {
    if (!selectingEnd || iso <= checkIn) {
      const nextOut = checkOut > iso ? checkOut : addDaysIso(iso, 2);
      onChange({ checkIn: iso, checkOut: nextOut });
      setSelectingEnd(true);
    } else {
      onChange({ checkIn, checkOut: iso });
      setSelectingEnd(false);
      setOpen(false);
    }
  };

  const rangePreviewEnd = selectingEnd && hoverIso && hoverIso > checkIn ? hoverIso : checkOut;

  return (
    <div ref={rootRef} className={cn('relative w-full', className)}>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            setSelectingEnd(false);
            setOpen(true);
          }}
          className={cn(
            'min-h-[44px] px-3 py-1.5 rounded-lg border bg-background text-start flex flex-col justify-center cursor-pointer transition-colors',
            open && !selectingEnd ? 'border-brass ring-1 ring-brass' : 'border-input hover:border-brass/60',
          )}
        >
          <span className="text-[11px] text-muted-foreground leading-none mb-1">
            {checkInLabel || (locale === 'ar' ? 'تسجيل الوصول' : 'Check-in')}
          </span>
          <span className="text-xs sm:text-sm font-medium text-foreground ltr-digits truncate">
            {formatDisplayDate(checkIn, locale)}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setSelectingEnd(true);
            setOpen(true);
          }}
          className={cn(
            'min-h-[44px] px-3 py-1.5 rounded-lg border bg-background text-start flex flex-col justify-center cursor-pointer transition-colors',
            open && selectingEnd ? 'border-brass ring-1 ring-brass' : 'border-input hover:border-brass/60',
          )}
        >
          <span className="text-[11px] text-muted-foreground leading-none mb-1">
            {checkOutLabel || (locale === 'ar' ? 'تسجيل المغادرة' : 'Check-out')}
          </span>
          <span className="text-xs sm:text-sm font-medium text-foreground ltr-digits truncate">
            {formatDisplayDate(checkOut, locale)}
          </span>
        </button>
      </div>

      {open && (
        <div
          role="dialog"
          aria-label={monthTitle}
          className="absolute z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-popover text-popover-foreground p-4 shadow-xl start-0"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label={locale === 'ar' ? 'الشهر السابق' : 'Previous month'}
              className="min-h-[34px] min-w-[34px] rounded-lg flex items-center justify-center hover:bg-secondary cursor-pointer"
            >
              {locale === 'ar' ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
            <div className="text-center">
              <span className="text-xs font-semibold text-foreground block">{monthTitle}</span>
              <span className="text-[11px] text-brass ltr-digits">
                {selectingEnd
                  ? locale === 'ar'
                    ? 'اختر تاريخ المغادرة'
                    : 'Select check-out date'
                  : locale === 'ar'
                  ? `${nights} ليلة`
                  : `${nights} night(s)`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label={locale === 'ar' ? 'الشهر التالي' : 'Next month'}
              className="min-h-[34px] min-w-[34px] rounded-lg flex items-center justify-center hover:bg-secondary cursor-pointer"
            >
              {locale === 'ar' ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 mb-1">
            {weekdays.map((wd) => (
              <span key={wd} className="text-[10px] font-medium text-muted-foreground text-center py-1">
                {wd}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-0.5">
            {cells.map((cell) => {
              const isStart = cell.iso === checkIn;
              const isEnd = cell.iso === rangePreviewEnd;
              const inRange = cell.iso > checkIn && cell.iso < rangePreviewEnd;
              const isDisabled = cell.iso < effectiveMin;

              return (
                <button
                  key={cell.iso}
                  type="button"
                  disabled={isDisabled}
                  onMouseEnter={() => setHoverIso(cell.iso)}
                  onMouseLeave={() => setHoverIso(null)}
                  onClick={() => handleDayClick(cell.iso)}
                  className={cn(
                    'h-9 w-full text-xs font-medium ltr-digits transition-colors cursor-pointer flex items-center justify-center',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isStart || isEnd
                      ? 'rounded-lg bg-primary text-primary-foreground font-semibold'
                      : inRange
                      ? 'bg-brass/20 text-foreground rounded-none'
                      : cell.inMonth
                      ? 'rounded-lg text-foreground hover:bg-secondary'
                      : 'rounded-lg text-muted-foreground/45 hover:bg-secondary/50',
                    isDisabled && 'opacity-30 pointer-events-none',
                  )}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export interface TimePickerProps {
  id?: string;
  value: string;
  onValueChange: (val: string) => void;
  slots?: string[];
  highlightLabel?: string;
  ariaLabel?: string;
  className?: string;
}

const DEFAULT_BREAKFAST_SLOTS = [
  '07:00',
  '07:30',
  '08:00',
  '08:30',
  '09:00',
  '09:30',
  '10:00',
];

export const TimePicker: React.FC<TimePickerProps> = ({
  id,
  value,
  onValueChange,
  slots = DEFAULT_BREAKFAST_SLOTS,
  highlightLabel,
  ariaLabel,
  className,
}) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn('relative inline-block w-full', className)}>
      <button
        id={id}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="w-full min-h-[44px] px-3 rounded-lg border border-input bg-background text-sm text-foreground flex items-center justify-between gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="ltr-digits font-medium">{value}</span>
        <Clock className="w-4 h-4 text-brass shrink-0" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute z-50 mt-1.5 w-full min-w-[200px] rounded-xl border border-border bg-popover text-popover-foreground p-2.5 shadow-xl space-y-2 start-0"
        >
          {highlightLabel && (
            <p className="text-[11px] text-muted-foreground px-1">{highlightLabel}</p>
          )}
          <div className="grid grid-cols-3 gap-1.5">
            {slots.map((slot) => {
              const selected = value === slot;
              return (
                <button
                  key={slot}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onValueChange(slot);
                    setOpen(false);
                  }}
                  className={cn(
                    'min-h-[36px] rounded-lg text-xs font-medium ltr-digits transition-colors cursor-pointer',
                    selected
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-secondary/60 text-foreground hover:bg-secondary',
                  )}
                >
                  {slot}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
