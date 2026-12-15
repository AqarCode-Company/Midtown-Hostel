import React from 'react';
import { useApp } from '../context/AppContext.tsx';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'md', showWordmark = true }) => {
  const { t } = useApp();
  const dim = size === 'sm' ? 28 : size === 'lg' ? 40 : 32;

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1.5"
          y="1.5"
          width="37"
          height="37"
          rx="6"
          stroke="currentColor"
          strokeOpacity="0.35"
          strokeWidth="1.5"
        />
        <path
          d="M9 28V12H12.5L18.5 22.5V12H21.5V28H18L12 17.5V28H9Z"
          fill="currentColor"
        />
        <path
          d="M23.5 28V12H26.5L29 20.5L31.5 12H34.5V28H31.8V18.2L29.7 25.2H28.3L26.2 18.2V28H23.5Z"
          fill="var(--brass)"
        />
      </svg>
      {showWordmark && (
        <span className="font-display text-xl tracking-tight text-foreground whitespace-nowrap shrink-0">
          {t.brand.name}
        </span>
      )}
    </span>
  );
};
