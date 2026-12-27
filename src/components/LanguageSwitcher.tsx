import { Globe } from 'lucide-react';
import type { LangCode } from '../data/siteData';

interface LanguageSwitcherProps {
  lang: LangCode;
  onChange: (lang: LangCode) => void;
  variant?: 'dark' | 'light';
}

const LANG_OPTIONS: { code: LangCode; label: string; aria: string }[] = [
  { code: 'en', label: 'EN', aria: 'English' },
  { code: 'ar', label: 'عربي', aria: 'Arabic' },
  { code: 'bn', label: 'বাংলা', aria: 'Bengali' },
];

export function LanguageSwitcher({
  lang,
  onChange,
  variant = 'dark',
}: LanguageSwitcherProps) {
  const isDark = variant === 'dark';

  return (
    <div
      className={`inline-flex min-h-[36px] items-center gap-0.5 rounded-md border p-0.5 ${
        isDark
          ? 'border-white/25 bg-white/10 text-white'
          : 'border-hairline bg-ivory text-navy-900'
      }`}
      role="group"
      aria-label="Select Language"
    >
      <Globe
        className={`mx-1.5 h-3.5 w-3.5 shrink-0 ${
          isDark ? 'text-champagne-300' : 'text-champagne-600'
        }`}
        aria-hidden="true"
      />
      {LANG_OPTIONS.map((opt) => {
        const active = opt.code === lang;
        return (
          <button
            key={opt.code}
            type="button"
            onClick={() => onChange(opt.code)}
            aria-pressed={active}
            aria-label={opt.aria}
            className={`min-h-[30px] rounded px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              active
                ? isDark
                  ? 'bg-champagne-500 text-navy-950'
                  : 'bg-navy-900 text-white'
                : isDark
                  ? 'text-white/85 hover:bg-white/15 hover:text-white'
                  : 'text-ink/75 hover:bg-cream hover:text-navy-900'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
