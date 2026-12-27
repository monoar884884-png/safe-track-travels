export const OFFICIAL_LOGO_URL = '/assets/aistudio/SAFE_TRACK_LOGO_0ac1a395.jpg';

interface BrandMarkProps {
  /** Wordmark text (already localized via UI_COPY). */
  name: string;
  /** Visual surface context: 'dark' (Midnight Navy), 'light' (White/Ivory), or 'crest' (centered editorial seal). */
  variant?: 'dark' | 'light' | 'crest';
  /** Proportional sizing preset. */
  size?: 'sm' | 'md' | 'lg';
  /** Wraps dark lockup inside a subtle brass-trimmed smoked plaque (use on hero/banner/footer, not inside top bar). */
  plaque?: boolean;
  /** Optional quiet line rendered below the lockup (strictly avoid inside <header>). */
  subtitle?: string;
  /** Optional extra classes on wrapper. */
  className?: string;
  /** Hint browser to preload eager/high for above-the-fold header logo. */
  priority?: boolean;
}

const SIZE_MAP = {
  sm: {
    crestBox: 'h-8 px-1.5 py-0.5 rounded-md',
    img: 'h-6 max-w-[88px]',
    divider: 'h-5',
    wordmark: 'text-[15px]',
    gap: 'gap-2',
    plaquePad: 'px-2.5 py-1.5 rounded-lg',
  },
  md: {
    crestBox: 'h-9 sm:h-10 px-1.5 sm:px-2 py-0.5 rounded-lg',
    img: 'h-7 sm:h-9 max-w-[72px] sm:max-w-[112px]',
    divider: 'h-5 sm:h-6',
    wordmark: 'text-[15px] sm:text-[22px]',
    gap: 'gap-2 sm:gap-3',
    plaquePad: 'px-3 sm:px-3.5 py-2 rounded-xl',
  },
  lg: {
    crestBox: 'h-12 px-2.5 py-1 rounded-lg',
    img: 'h-9 sm:h-10 max-w-[126px]',
    divider: 'h-7',
    wordmark: 'text-[22px] sm:text-[24px]',
    gap: 'gap-3.5',
    plaquePad: 'px-4 py-2.5 rounded-xl',
  },
} as const;

export function BrandMark({
  name,
  variant = 'dark',
  size = 'md',
  plaque = false,
  subtitle,
  className = '',
  priority = false,
}: BrandMarkProps) {
  const s = SIZE_MAP[size];

  if (variant === 'crest') {
    return (
      <div className={`flex flex-col items-center ${className}`}>
        <div className="flex w-full items-center justify-center gap-3">
          <span
            className="h-px flex-1 max-w-[54px] bg-gradient-to-r from-transparent to-champagne-500/65"
            aria-hidden="true"
          />
          <span className="inline-flex h-12 items-center justify-center rounded-xl bg-white px-3 py-1 shadow-[0_6px_20px_-8px_rgba(11,31,68,0.22)] ring-1 ring-champagne-400/50">
            <img
              src={OFFICIAL_LOGO_URL}
              alt="Safe Track Travels"
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-9 w-auto max-w-[120px] object-contain"
            />
          </span>
          <span
            className="h-px flex-1 max-w-[54px] bg-gradient-to-l from-transparent to-champagne-500/65"
            aria-hidden="true"
          />
        </div>
        <span className="mt-2 font-serif-editorial text-sm font-semibold tracking-[0.06em] text-navy-900">
          {name}
        </span>
      </div>
    );
  }

  const isDark = variant === 'dark';

  const lockup = (
    <span className={`inline-flex shrink-0 items-center whitespace-nowrap ${s.gap}`}>
      <span
        className={`inline-flex shrink-0 items-center justify-center bg-white transition-transform duration-200 group-hover:scale-[1.02] ${s.crestBox} ${
          isDark
            ? 'shadow-[0_2px_10px_-3px_rgba(3,10,26,0.55)] ring-1 ring-champagne-300/50'
            : 'shadow-[0_3px_12px_-5px_rgba(11,31,68,0.2)] ring-1 ring-champagne-500/35'
        }`}
      >
        <img
          src={OFFICIAL_LOGO_URL}
          alt="Safe Track Travels"
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : undefined}
          referrerPolicy="no-referrer"
          className={`w-auto object-contain ${s.img}`}
        />
      </span>

      <span
        className={`w-px shrink-0 bg-gradient-to-b from-transparent ${
          isDark ? 'via-champagne-400/60' : 'via-champagne-500/70'
        } to-transparent ${s.divider}`}
        aria-hidden="true"
      />

      <span
        className={`font-serif-editorial font-semibold tracking-[0.025em] transition-colors duration-200 ${s.wordmark} ${
          isDark ? 'text-white group-hover:text-champagne-300' : 'text-navy-900'
        }`}
      >
        {name}
      </span>
    </span>
  );

  if (plaque && isDark) {
    return (
      <div className={`inline-flex flex-col items-start gap-2 ${className}`}>
        <div
          className={`inline-flex items-center border border-champagne-400/30 bg-[#071633]/75 shadow-[0_12px_32px_-16px_rgba(3,10,26,0.75)] ${s.plaquePad}`}
        >
          {lockup}
        </div>
        {subtitle ? (
          <span className="text-xs font-medium tracking-wide text-champagne-300/80">
            {subtitle}
          </span>
        ) : null}
      </div>
    );
  }

  if (subtitle) {
    return (
      <div className={`inline-flex flex-col items-start gap-1.5 ${className}`}>
        {lockup}
        <span
          className={`text-xs font-medium tracking-wide ${
            isDark ? 'text-champagne-300/80' : 'text-muted'
          }`}
        >
          {subtitle}
        </span>
      </div>
    );
  }

  return <span className={`inline-flex items-center ${className}`}>{lockup}</span>;
}
