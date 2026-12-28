import { useEffect, useMemo, useState } from 'react';
import {
  BriefcaseBusiness,
  Check,
  Copy,
  FileText,
  MessageCircle,
  Play,
  Trash2,
  X,
} from 'lucide-react';
import {
  COUNTRIES,
  HQ_OFFICE,
  type CandidateCV,
  type LangCode,
} from '../data/siteData';
import {
  pickCountryName,
  pickExpLabel,
  pickRoleLabel,
} from '../data/bnContent';
import { getCandidateLocalized } from '../data/bnCandidateContent';
import { getCandidateMedia } from '../data/candidateMedia';
import { FlagIcon } from './FlagIcon';
import type { ClientSession } from './ClientAuthModal';

interface ShortlistDrawerProps {
  open: boolean;
  candidates: CandidateCV[];
  shortlist: string[];
  lang: LangCode;
  clientSession?: ClientSession | null;
  onSwitchClient?: () => void;
  onClose: () => void;
  onRemove: (code: string) => void;
  onClearAll: () => void;
  onOpenCv: (cv: CandidateCV) => void;
  onOpenVideo: (cv: CandidateCV) => void;
  onSubmitAll?: (codesCsv: string) => void;
  onBrowseCvs: () => void;
}

const COPY: Record<
  LangCode,
  {
    title: string;
    subtitle: string;
    selectedCount: (n: number) => string;
    countriesLabel: (n: number) => string;
    emptyTitle: string;
    emptyDesc: string;
    browseBtn: string;
    viewCv: string;
    watchVideo: string;
    removeItem: string;
    clearAll: string;
    sendWa: string;
    copyList: string;
    copied: string;
    directNote: string;
    closeLabel: string;
  }
> = {
  en: {
    title: 'Selection Bag',
    subtitle: 'Your shortlisted candidates ready for interview & consultation',
    selectedCount: (n) => `${n} ${n === 1 ? 'Candidate' : 'Candidates'} Selected`,
    countriesLabel: (n) => `${n} ${n === 1 ? 'Country' : 'Countries'}`,
    emptyTitle: 'Your selection bag is empty',
    emptyDesc:
      'Browse verified profiles and tap "Add" on any candidate to build your shortlist for fast WhatsApp submission.',
    browseBtn: 'Browse Available CVs',
    viewCv: 'Full CV',
    watchVideo: 'Video',
    removeItem: 'Remove',
    clearAll: 'Clear all',
    sendWa: 'Send Selection on WhatsApp',
    copyList: 'Copy Selection List',
    copied: 'Copied',
    directNote: 'Messages go directly to our official WhatsApp desk — no page redirect.',
    closeLabel: 'Close selection bag',
  },
  ar: {
    title: 'قائمة الاختيار',
    subtitle: 'المرشحات المختارات جاهزات للمقابلة والتأكيد',
    selectedCount: (n) => `${n} ${n === 1 ? 'مرشحة مختارة' : 'مرشحات مختارات'}`,
    countriesLabel: (n) => `${n} ${n === 1 ? 'دولة' : 'دول'}`,
    emptyTitle: 'قائمة الاختيار فارغة حالياً',
    emptyDesc:
      'تصفح الملفات الموثقة واضغط "إضافة" على أي مرشحة لجمع اختياراتك وإرسالها دفعة واحدة عبر واتساب.',
    browseBtn: 'تصفح السير الذاتية',
    viewCv: 'عرض السيرة',
    watchVideo: 'فيديو',
    removeItem: 'إزالة',
    clearAll: 'مسح الكل',
    sendWa: 'إرسال الاختيارات عبر واتساب',
    copyList: 'نسخ قائمة الاختيار',
    copied: 'تم النسخ',
    directNote: 'تصل الرسائل مباشرة إلى واتساب المكتب الرسمي بدون مغادرة الصفحة.',
    closeLabel: 'إغلاق قائمة الاختيار',
  },
  bn: {
    title: 'সিলেকশন ব্যাগ',
    subtitle: 'ইন্টারভিউ ও কনফার্মেশনের জন্য আপনার বাছাইকৃত প্রার্থীরা',
    selectedCount: (n) => `${n} জন প্রার্থী নির্বাচিত`,
    countriesLabel: (n) => `${n}টি দেশ`,
    emptyTitle: 'আপনার সিলেকশন ব্যাগ এখনো খালি',
    emptyDesc:
      'যেকোনো প্রার্থীর পাশে "যোগ করুন" বাটনে ক্লিক করে তালিকা তৈরি করুন এবং এক ক্লিকে সরাসরি হোয়াটসঅ্যাপে পাঠান।',
    browseBtn: 'উপলব্ধ সিভি দেখুন',
    viewCv: 'পূর্ণ সিভি',
    watchVideo: 'ভিডিও',
    removeItem: 'সরান',
    clearAll: 'সব মুছুন',
    sendWa: 'হোয়াটসঅ্যাপে তালিকা পাঠান',
    copyList: 'তালিকা কপি করুন',
    copied: 'কপি হয়েছে',
    directNote: 'কোনো অন্য পেজে না গিয়েই সরাসরি অফিসের হোয়াটসঅ্যাপে পাঠানো হবে।',
    closeLabel: 'সিলেকশন ব্যাগ বন্ধ করুন',
  },
};

export function ShortlistDrawer({
  open,
  candidates,
  shortlist,
  lang,
  clientSession,
  onSwitchClient,
  onClose,
  onRemove,
  onClearAll,
  onOpenCv,
  onOpenVideo,
  onBrowseCvs,
}: ShortlistDrawerProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCopied(false);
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

  const isAr = lang === 'ar';
  const copy = COPY[lang];

  const items = useMemo(() => {
    const byCode = new Map(candidates.map((c) => [c.code, c]));
    return shortlist
      .map((code) => byCode.get(code))
      .filter((c): c is CandidateCV => Boolean(c));
  }, [candidates, shortlist]);

  const countryCodes = useMemo(
    () => Array.from(new Set(items.map((c) => c.country))),
    [items]
  );
  const uniqueCountries = countryCodes.length;

  if (!open) return null;

  const targetDesk =
    countryCodes.length === 1 ? COUNTRIES[countryCodes[0]] : null;
  const targetWhatsapp = targetDesk?.whatsapp || HQ_OFFICE.whatsapp;

  const plainMessage = [
    isAr
      ? 'مرحباً سيف تراك ترافلز، أرغب في الاستفسار وجدولة مقابلات للمرشحات المختارات:'
      : lang === 'bn'
        ? 'আসসালামু আলাইকুম সেফ ট্র্যাক ট্রাভেলস, আমি আমার সিলেকশন ব্যাগের নিচের প্রার্থীদের বিষয়ে জানতে ও ইন্টারভিউ শিডিউল করতে চাই:'
        : 'Hello Safe Track Travels, I would like details and video interviews for my selected candidates:',
    ...(clientSession
      ? [
          `Client: ${clientSession.name} (${clientSession.clientId}) | ${clientSession.phone} | ${clientSession.email} | ${clientSession.countryName}`,
        ]
      : []),
    '',
    ...items.map((cv, idx) => {
      const loc = getCandidateLocalized(cv, lang);
      return `${idx + 1}. ${loc.name} (${cv.code}) — ${pickCountryName(cv.country, lang)} · ${pickRoleLabel(cv.role, lang)} · ${loc.salaryExpectation}`;
    }),
  ].join('\n');

  const waMessage = encodeURIComponent(plainMessage);

  const handleCopyList = async () => {
    try {
      await navigator.clipboard.writeText(plainMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard blocked in restricted iframe
    }
  };

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex justify-end bg-navy-950/70 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-label={copy.title}
      dir={isAr ? 'rtl' : 'ltr'}
      onClick={onClose}
    >
      <aside
        className={`relative flex h-[100dvh] w-full max-w-md flex-col bg-white shadow-2xl ${
          isAr ? 'drawer-in-rtl' : 'drawer-in-ltr'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Midnight Navy & Antique Brass Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-champagne-400/25 bg-gradient-to-r from-[#040d21] via-navy-900 to-[#0c2046] px-5 py-4 text-white">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-champagne-400/35 bg-white/[0.08] text-champagne-300">
              <BriefcaseBusiness className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="font-serif-editorial text-xl font-semibold leading-tight text-white">
                {copy.title}
              </h2>
              <p className="truncate text-[11px] text-champagne-300/85 tabular-nums">
                {copy.selectedCount(items.length)}
                {uniqueCountries > 0 ? ` · ${copy.countriesLabel(uniqueCountries)}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={copy.closeLabel}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-champagne-400/35 bg-white/[0.07] text-white transition-colors hover:bg-white/[0.15]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Active Client ID Bar */}
        {clientSession && (
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-emerald-700/15 bg-emerald-50/80 px-4 py-2 text-[11px] text-emerald-950">
            <div className="min-w-0 truncate">
              <strong className="font-semibold">{clientSession.name}</strong>{' '}
              <span className="font-mono text-emerald-800">({clientSession.clientId})</span>{' '}
              <span className="text-muted">· {clientSession.countryName}</span>
            </div>
            {onSwitchClient && (
              <button
                type="button"
                onClick={onSwitchClient}
                className="shrink-0 font-semibold text-emerald-800 underline underline-offset-2 hover:text-navy-900 whitespace-nowrap"
              >
                {isAr ? 'تبديل' : lang === 'bn' ? 'আইডি পরিবর্তন' : 'Switch'}
              </button>
            )}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto bg-ivory px-4 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-4 py-12 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-champagne-400/40 bg-white text-champagne-600 shadow-sm">
                <BriefcaseBusiness className="h-7 w-7" aria-hidden="true" />
              </div>
              <h3 className="mt-5 font-serif-editorial text-2xl font-semibold text-navy-900">
                {copy.emptyTitle}
              </h3>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">
                {copy.emptyDesc}
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onBrowseCvs();
                }}
                className="btn-sheen mt-6 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-navy-900 px-6 text-sm font-semibold text-white transition-colors hover:bg-navy-800"
              >
                {copy.browseBtn}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1 text-xs">
                <span className="text-muted">{copy.subtitle}</span>
                <button
                  type="button"
                  onClick={onClearAll}
                  className="shrink-0 font-medium text-rose-700 underline underline-offset-4 hover:text-rose-800"
                >
                  {copy.clearAll}
                </button>
              </div>

              {items.map((cv) => {
                const media = getCandidateMedia(cv.id);
                const loc = getCandidateLocalized(cv, lang);
                const photoUrl = cv.photoUrl || media.photoUrl;

                return (
                  <div
                    key={cv.code}
                    className="flex gap-3.5 rounded-xl border border-hairline bg-white p-3 shadow-sm transition-colors hover:border-champagne-400/60"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenCv(cv);
                      }}
                      className="h-24 w-20 shrink-0 overflow-hidden rounded-lg border border-hairline bg-sand"
                      aria-label={`${copy.viewCv}: ${loc.name}`}
                    >
                      <img
                        src={photoUrl}
                        alt={loc.name}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-top"
                      />
                    </button>

                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="flex items-center gap-1.5 text-[11px] font-medium text-muted tabular-nums">
                              <FlagIcon code={cv.country} className="h-2.5 w-4 shrink-0" />
                              <span dir="ltr" className="font-semibold text-navy-900">
                                {cv.code}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">{pickCountryName(cv.country, lang)}</span>
                            </p>
                            <h4 className="mt-0.5 truncate text-base font-semibold text-navy-900">
                              {loc.name}
                            </h4>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemove(cv.code)}
                            aria-label={`${copy.removeItem}: ${loc.name}`}
                            title={copy.removeItem}
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-rose-50 hover:text-rose-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                        <p className="mt-0.5 text-xs text-muted">
                          {pickRoleLabel(cv.role, lang)} · {pickExpLabel(cv.experienceLevel, lang)}
                        </p>
                        <p className="mt-1 text-xs font-semibold text-navy-900 tabular-nums">
                          {loc.salaryExpectation}
                        </p>
                      </div>

                      <div className="mt-2 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenCv(cv);
                          }}
                          className="inline-flex min-h-[30px] flex-1 items-center justify-center gap-1 rounded-md border border-navy-900/20 bg-ivory px-2 text-[11px] font-semibold text-navy-900 transition-colors hover:bg-cream"
                        >
                          <FileText className="h-3 w-3" aria-hidden="true" />
                          <span>{copy.viewCv}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenVideo(cv);
                          }}
                          className="inline-flex min-h-[30px] flex-1 items-center justify-center gap-1 rounded-md border border-hairline bg-white px-2 text-[11px] font-semibold text-navy-900 transition-colors hover:border-navy-900/35 hover:bg-ivory"
                        >
                          <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                          <span>{copy.watchVideo}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Sticky Footer Actions — Direct WhatsApp Dispatch (Email option removed per client request for upcoming external website integration) */}
        {items.length > 0 && (
          <div className="shrink-0 space-y-2.5 border-t border-hairline bg-white px-5 py-4">
            <a
              href={`https://api.whatsapp.com/send?phone=${targetWhatsapp}&text=${waMessage}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-sheen flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#128C7E] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0e7468]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>{copy.sendWa}</span>
            </a>
            <button
              type="button"
              onClick={() => void handleCopyList()}
              aria-label={copied ? copy.copied : copy.copyList}
              className={`flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border px-4 text-sm font-semibold transition-colors ${
                copied
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'border-hairline bg-ivory text-navy-900 hover:border-navy-900 hover:bg-cream'
              }`}
            >
              {copied ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{copied ? copy.copied : copy.copyList}</span>
            </button>
            <p className="text-center text-[11px] text-muted">{copy.directNote}</p>
          </div>
        )}
      </aside>
    </div>
  );
}
