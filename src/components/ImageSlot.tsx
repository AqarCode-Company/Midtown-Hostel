import React, { useState } from 'react';
import { Camera } from 'lucide-react';
import type { MediaSlot } from '../content/canonical.ts';
import { useApp } from '../context/AppContext.tsx';

interface ImageSlotProps {
  slot: MediaSlot;
  className?: string;
  priority?: boolean;
  showSlotTag?: boolean;
}

const ASPECT_CLASS: Record<MediaSlot['aspect'], string> = {
  '16:9': 'aspect-video',
  '21:9': 'aspect-[21/9]',
  '4:3': 'aspect-[4/3]',
  '3:4': 'aspect-[3/4]',
  '3:2': 'aspect-[3/2]',
  '1:1': 'aspect-square',
};

export const ImageSlot: React.FC<ImageSlotProps> = ({
  slot,
  className = '',
  priority = false,
  showSlotTag = false,
}) => {
  const { locale } = useApp();
  const [failed, setFailed] = useState(false);

  const altText = locale === 'ar' ? slot.altAr : slot.altEn;
  const labelText = locale === 'ar' ? slot.labelAr : slot.labelEn;
  const aspectCls = ASPECT_CLASS[slot.aspect];

  if (!slot.src || failed) {
    return (
      <div
        className={`relative overflow-hidden rounded-xl border border-border bg-muted/60 flex flex-col items-center justify-center p-6 text-center ${aspectCls} ${className}`}
        role="img"
        aria-label={altText}
      >
        <Camera className="w-6 h-6 text-brass mb-2" aria-hidden="true" />
        <p className="text-sm font-medium text-foreground">{labelText}</p>
        <p className="mt-1 text-xs text-muted-foreground ltr-digits">
          {slot.id} · {slot.aspect}
        </p>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden rounded-xl bg-muted ${aspectCls} ${className}`}>
      <img
        src={slot.src}
        alt={altText}
        referrerPolicy="no-referrer"
        loading={priority ? 'eager' : 'lazy'}
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      />
      {showSlotTag && (
        <div className="absolute bottom-2 start-2 bg-background/85 backdrop-blur-sm border border-border rounded-md px-2.5 py-1 text-[11px] text-muted-foreground">
          {slot.id} · {slot.aspect}
        </div>
      )}
    </div>
  );
};
