import React from 'react';
import { Layers } from 'lucide-react';

interface FindingRootsLogoProps {
  size?: 'sm' | 'md' | 'lg';
  subtitle?: string;
  showTagline?: boolean;
}

export const FindingRootsLogo: React.FC<FindingRootsLogoProps> = ({
  size = 'md',
  subtitle,
  showTagline = true,
}) => {
  const iconSizes = {
    sm: 'h-7 w-7',
    md: 'h-9 w-9',
    lg: 'h-12 w-12',
  };

  const textSizes = {
    sm: 'text-base',
    md: 'text-xl',
    lg: 'text-2xl',
  };

  return (
    <div className="flex items-center space-x-3 select-none">
      <div
        className={`${iconSizes[size]} rounded-xl bg-gradient-to-tr from-emerald-500 via-teal-500 to-blue-600 flex items-center justify-center text-white shadow-md shadow-emerald-500/20 ring-2 ring-emerald-500/10`}
      >
        <Layers className={size === 'sm' ? 'h-4 w-4' : size === 'md' ? 'h-5 w-5' : 'h-7 w-7'} />
      </div>
      <div className="flex flex-col">
        <div className="flex items-center space-x-1">
          <span className={`${textSizes[size]} font-extrabold tracking-tight text-slate-900`}>
            FR <span className="text-emerald-600">DAILY</span>
          </span>
          {subtitle && (
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600 ml-1.5 border border-slate-200">
              {subtitle}
            </span>
          )}
        </div>
        {showTagline && (
          <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400">
            By Finding Roots
          </span>
        )}
      </div>
    </div>
  );
};

