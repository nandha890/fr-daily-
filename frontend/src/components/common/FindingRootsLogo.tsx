import React from 'react';

export interface FindingRootsLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'dark' | 'white' | 'auto';
  subtitle?: string;
  showSubtitle?: boolean;
  showTagline?: boolean;
  className?: string;
  markOnly?: boolean;
}

export const FindingRootsLogo: React.FC<FindingRootsLogoProps> = ({
  size = 'md',
  variant = 'dark',
  subtitle,
  showSubtitle = true,
  className = '',
  markOnly = false,
}) => {
  // Height definitions for proportional aspect ratio (natural aspect ratio ~2.18:1)
  const imgSizes = {
    xs: 'h-6',
    sm: 'h-8',
    md: 'h-9 sm:h-10',
    lg: 'h-11 sm:h-12',
    xl: 'h-14 sm:h-16',
  };

  const markSizes = {
    xs: 'h-6 w-6',
    sm: 'h-8 w-8',
    md: 'h-10 w-10',
    lg: 'h-12 w-12',
    xl: 'h-16 w-16',
  };

  const primaryLogo =
    markOnly
      ? '/fr-mark.png'
      : variant === 'white'
      ? '/fr-logo-white.png'
      : '/fr-logo-dark.png';

  const fallbackLogo = '/fr-logo.png';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {/* Official Finding Roots Brand Logo */}
      <img
        src={primaryLogo}
        alt="Finding Roots"
        className={`${
          markOnly ? `${markSizes[size]} object-contain` : `${imgSizes[size]} w-auto object-contain`
        } shrink-0 transition-opacity hover:opacity-95`}
        onError={(e) => {
          const target = e.target as HTMLImageElement;
          if (!target.src.endsWith(fallbackLogo)) {
            target.src = fallbackLogo;
          }
        }}
      />

      {/* Optional Context Subtitle Badge */}
      {subtitle && showSubtitle && (
        <span
          className={`shrink-0 text-[9px] font-extrabold tracking-wider px-2 py-0.5 rounded-md uppercase border leading-normal transition-colors ${
            variant === 'white'
              ? 'bg-white/15 text-white border-white/25 backdrop-blur-xs'
              : 'bg-blue-50 text-blue-700 border-blue-200/80 shadow-2xs'
          }`}
        >
          {subtitle}
        </span>
      )}
    </div>
  );
};
