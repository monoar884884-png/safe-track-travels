import { useEffect } from 'react';
import { ArrowRight, Lock, Mail, Phone, X } from 'lucide-react';
import { COUNTRIES, HQ_OFFICE, type CountryCode, type LangCode } from '../data/siteData';
import { pickCountryName } from '../data/bnContent';
import { UI_COPY } from '../data/i18n';
import { BrandMark } from './BrandMark';
import { FlagIcon } from './FlagIcon';
import { LanguageSwitcher } from './LanguageSwitcher';

interface NavOverlayProps {
  open: boolean;
  lang: LangCode;
  activeCountry: CountryCode;
  logoSrc: string;
  onClose: () => void;
  onSelectCountry: (code: CountryCode) => void;
  onChangeLang: (lang: LangCode) => void;
  onNavigateHome: (sectionId?: string) => void;
  onNavigateCvs: (tab?: 'cv' | 'video') => void;
  onNavigateTrack: () => void;
  onNavigateAdmin: () => void;
}

export function NavOverlay({
  open,
  lang,
  activeCountry,
  logoSrc,
  onClose,
  onSelectCountry,
  onChangeLang,
  onNavigateHome,
  onNavigateCvs,
  onNavigateTrack,
  onNavigateAdmin,
}: NavOverlayProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const t = UI_COPY[lang];
  const isAr = lang === 'ar';
  const desk = COUNTRIES[activeCountry];

  const items: { label: string; onClick: () => void }[] = [
    { label: t.navHome, onClick: () => onNavigateHome() },
    { label: t.navCvs, onClick: () => onNavigateCvs('cv') },
    { label: t.tabVideoSession, onClick: () => onNavigateCvs('video') },
    { label: t.navTrack, onClick: () => onNavigateTrack() },
    { label: t.navCompliance, onClick: () => onNavigateHome('trust-guarantee') },
    {
      label: isAr ? 'نهجنا' : lang === 'bn' ? 'আমাদের পদ্ধতি' : 'Our Approach',
      onClick: () => onNavigateHome('approach'),
    },
    { label: t.navServices, onClick: () => onNavigateHome('services') },
    { label: t.navProcess, onClick: () => onNavigateHome('process') },
    { label: t.navAbout, onClick: () => onNavigateHome('about') },
    { label: t.navFaq, onClick: () => onNavigateHome('faq') },
    { label: t.navLocations, onClick: () => onNavigateHome('offices') },
    { label: t.navContact, onClick: () => onNavigateHome('request-worker') },
  ];

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto bg-gradient-to-br from-[#040c1e] via-navy-950 to-[#0d224c] px-6 py-6 text-white sm:px-10 sm:py-8"
      role="dialog"
      aria-modal="true"
      aria-label="Site Navigation"
    >
      <div className="mx-auto w-full max-w-6xl">
        <div className="flex items-center justify-between gap-3 border-b border-champagne-400/20 pb-4">
          <div className="min-w-0 shrink">
            <BrandMark name={t.brandName} variant="dark" size="md" />
          </div>
          <div className="flex shrink-0 items-center gap-2.5">
            <div className="hidden sm:block">
              <LanguageSwitcher lang={lang} onChange={onChangeLang} variant="dark" />
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-champagne-400/35 bg-white/[0.06] text-champagne-300 transition-colors hover:border-champagne-300/60 hover:bg-white/[0.12]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Dedicated mobile language row so brand, language pills, and close button never overlap */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 py-3.5 sm:hidden">
          <span className="text-xs font-medium tracking-wide text-champagne-300/85">
            {isAr ? 'اللغة' : lang === 'bn' ? 'ভাষা' : 'Language'}
          </span>
          <LanguageSwitcher lang={lang} onChange={onChangeLang} variant="dark" />
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 items-center gap-12 py-10 md:grid-cols-12">
        <nav className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:col-span-7" aria-label="Overlay Navigation">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                onClose();
                item.onClick();
              }}
              className="group flex items-center justify-between border-b border-white/10 py-3 text-start font-serif-editorial text-2xl font-medium text-white/90 transition-colors hover:border-champagne-400/40 hover:text-champagne-300 sm:text-3xl"
            >
              <span>{item.label}</span>
              <ArrowRight
                className={`h-4 w-4 text-champagne-300 opacity-0 transition-all group-hover:opacity-100 ${
                  isAr ? 'rotate-180 group-hover:-translate-x-1' : 'group-hover:translate-x-1'
                }`}
                aria-hidden="true"
              />
            </button>
          ))}
        </nav>

        <div className="rounded-xl border border-champagne-400/20 bg-white/[0.04] p-7 backdrop-blur-sm md:col-span-5">
          <p className="text-xs font-medium text-champagne-300/90">{t.activeDeskTag}</p>
          <h3 className="mt-1 flex items-center gap-2.5 text-2xl font-semibold text-white">
            <FlagIcon code={activeCountry} className="h-4 w-6" />
            <span>{pickCountryName(activeCountry, lang)}</span>
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-white/70">
            {isAr ? desk.addressAr : desk.address}
          </p>

          <div className="mt-5 space-y-2.5 border-y border-white/12 py-4 text-sm">
            <a
              href={`tel:${HQ_OFFICE.phone}`}
              className="flex items-center gap-2.5 font-medium text-white/90 transition-colors hover:text-champagne-300 tabular-nums"
            >
              <Phone className="h-4 w-4 text-champagne-400" aria-hidden="true" />
              <span dir="ltr">{HQ_OFFICE.phone}</span>
            </a>
            <a
              href={`mailto:${HQ_OFFICE.email}`}
              className="flex items-center gap-2.5 font-medium text-white/90 transition-colors hover:text-champagne-300"
            >
              <Mail className="h-4 w-4 text-champagne-400" aria-hidden="true" />
              <span dir="ltr">{HQ_OFFICE.email}</span>
            </a>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2">
            {(['QA', 'SA', 'KW', 'JO'] as CountryCode[]).map((code) => {
              const active = code === activeCountry;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => {
                    onSelectCountry(code);
                    onClose();
                  }}
                  className={`flex min-h-[42px] items-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'border-champagne-400 bg-champagne-400 text-navy-950 font-semibold'
                      : 'border-white/15 bg-white/[0.05] text-white/90 hover:border-champagne-400/40 hover:bg-white/[0.1]'
                  }`}
                >
                  <FlagIcon code={code} />
                  <span className="truncate">{pickCountryName(code, lang)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-white/12 pt-4 text-xs text-white/60">
        <span>PV Overseas Pvt Ltd (RL: 2875) · Bangladesh HQ · Qatar · Saudi Arabia · Kuwait · Jordan</span>
        <button
          type="button"
          onClick={() => {
            onClose();
            onNavigateAdmin();
          }}
          className="inline-flex items-center gap-1.5 font-medium text-champagne-300 transition-colors hover:text-white"
        >
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.adminPortalLink}</span>
        </button>
      </div>
    </div>
  );
}
