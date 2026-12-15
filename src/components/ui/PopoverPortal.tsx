import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../lib/cn.ts';

export interface PopoverPortalProps {
  open: boolean;
  anchorRef: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  align?: 'start' | 'end' | 'match-width';
  minWidth?: number;
  offset?: number;
  id?: string;
  role?: React.AriaRole;
  ariaLabel?: string;
  className?: string;
  children: React.ReactNode;
}

interface Coords {
  top: number;
  left: number;
  minWidth?: number;
  maxHeight: number;
  ready: boolean;
}

export const PopoverPortal: React.FC<PopoverPortalProps> = ({
  open,
  anchorRef,
  onClose,
  align = 'start',
  minWidth,
  offset = 6,
  id,
  role,
  ariaLabel,
  className,
  children,
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<Coords>({
    top: -9999,
    left: -9999,
    minWidth,
    maxHeight: 420,
    ready: false,
  });

  const updatePosition = useCallback(() => {
    const anchor = anchorRef.current;
    const panel = panelRef.current;
    if (!anchor || !panel) return;

    const rect = anchor.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 8;

    const measuredWidth =
      align === 'match-width'
        ? Math.max(rect.width, minWidth ?? 0)
        : Math.max(panel.offsetWidth || 0, minWidth ?? 0);
    const panelWidth = Math.min(measuredWidth, vw - margin * 2);
    const panelHeight = panel.offsetHeight || 280;

    const isRtl = document.documentElement.dir === 'rtl';
    let left: number;
    if (align === 'match-width') {
      left = rect.left;
    } else {
      const alignRightEdge = (align === 'end' && !isRtl) || (align === 'start' && isRtl);
      left = alignRightEdge ? rect.right - panelWidth : rect.left;
    }

    left = Math.max(margin, Math.min(left, vw - panelWidth - margin));

    const spaceBelow = vh - rect.bottom - margin - offset;
    const spaceAbove = rect.top - margin - offset;
    const placeAbove = spaceBelow < Math.min(panelHeight, 260) && spaceAbove > spaceBelow;

    const availableVertical = Math.max(180, placeAbove ? spaceAbove : spaceBelow);
    const clampedHeight = Math.min(panelHeight, availableVertical);
    const top = placeAbove
      ? Math.max(margin, rect.top - clampedHeight - offset)
      : Math.max(margin, Math.min(rect.bottom + offset, vh - clampedHeight - margin));

    const maxVwWidth = Math.max(180, vw - margin * 2);
    setCoords({
      top,
      left,
      minWidth:
        align === 'match-width'
          ? Math.min(rect.width, maxVwWidth)
          : minWidth
          ? Math.min(minWidth, maxVwWidth)
          : undefined,
      maxHeight: availableVertical,
      ready: true,
    });
  }, [anchorRef, align, minWidth, offset]);

  useLayoutEffect(() => {
    if (!open) {
      setCoords((prev) => ({ ...prev, ready: false }));
      return;
    }
    updatePosition();
    const raf = requestAnimationFrame(updatePosition);
    return () => cancelAnimationFrame(raf);
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (
        anchorRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return;
      }
      onClose();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onViewportChange = () => updatePosition();

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown, { passive: true });
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);

    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
    };
  }, [open, anchorRef, onClose, updatePosition]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={panelRef}
      id={id}
      role={role}
      aria-label={ariaLabel}
      style={{
        position: 'fixed',
        top: `${coords.top}px`,
        left: `${coords.left}px`,
        minWidth: coords.minWidth ? `${coords.minWidth}px` : undefined,
        maxWidth: 'calc(100vw - 16px)',
        maxHeight: `${coords.maxHeight}px`,
        visibility: coords.ready ? 'visible' : 'hidden',
      }}
      className={cn(
        'z-[70] overflow-y-auto scroll-area rounded-xl border border-border bg-popover text-popover-foreground shadow-xl',
        className,
      )}
    >
      {children}
    </div>,
    document.body,
  );
};
