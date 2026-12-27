export type FlagCode = 'QA' | 'SA' | 'KW' | 'JO' | 'BD';

interface FlagIconProps {
  code: FlagCode;
  className?: string;
}

export function FlagIcon({ code, className = 'w-4 h-3' }: FlagIconProps) {
  const base = `${className} inline-block shrink-0 rounded-[2px] overflow-hidden ring-1 ring-black/15`;

  switch (code) {
    case 'QA':
      return (
        <svg viewBox="0 0 24 16" className={base} aria-hidden="true">
          <rect width="24" height="16" fill="#8A1538" />
          <path
            d="M0 0h7.2l2 .89-2 .89 2 .89-2 .89 2 .89-2 .89 2 .89-2 .89 2 .89-2 .89 2 .89-2 .89 2 .89-2 .89 2 .89-2 .89 2 .89-2 .89H0z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'SA':
      return (
        <svg viewBox="0 0 24 16" className={base} aria-hidden="true">
          <rect width="24" height="16" fill="#006C35" />
          <rect x="6" y="10.2" width="12" height="1.1" rx="0.55" fill="#FFFFFF" />
          <path d="M5.6 10.75l1.5-.85v1.7l-1.5-.85z" fill="#FFFFFF" />
          <path
            d="M6.5 5.4h11M7.5 7.4h9"
            stroke="#FFFFFF"
            strokeWidth="1.25"
            strokeLinecap="round"
            opacity="0.95"
          />
        </svg>
      );
    case 'KW':
      return (
        <svg viewBox="0 0 24 16" className={base} aria-hidden="true">
          <rect width="24" height="5.34" y="0" fill="#007A3D" />
          <rect width="24" height="5.34" y="5.33" fill="#FFFFFF" />
          <rect width="24" height="5.34" y="10.66" fill="#CE1126" />
          <polygon points="0,0 6.5,5.33 6.5,10.66 0,16" fill="#000000" />
        </svg>
      );
    case 'JO':
      return (
        <svg viewBox="0 0 24 16" className={base} aria-hidden="true">
          <rect width="24" height="5.34" y="0" fill="#000000" />
          <rect width="24" height="5.34" y="5.33" fill="#FFFFFF" />
          <rect width="24" height="5.34" y="10.66" fill="#007A3D" />
          <polygon points="0,0 10.5,8 0,16" fill="#CE1126" />
          <circle cx="3.3" cy="8" r="1.1" fill="#FFFFFF" />
        </svg>
      );
    case 'BD':
      return (
        <svg viewBox="0 0 24 16" className={base} aria-hidden="true">
          <rect width="24" height="16" fill="#006A4E" />
          <circle cx="10.8" cy="8" r="4.2" fill="#F42A41" />
        </svg>
      );
  }
}
