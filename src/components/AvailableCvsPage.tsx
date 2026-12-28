import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Bookmark,
  BriefcaseBusiness,
  Check,
  FileText,
  MessageCircle,
  Play,
  RefreshCw,
  Search,
  Share2,
  Video,
} from 'lucide-react';
import {
  COUNTRIES,
  HQ_OFFICE,
  type AvailabilityStatus,
  type CandidateCV,
  type CountryCode,
  type ExperienceLevel,
  type LangCode,
  type ReligionType,
  type WorkerRole,
} from '../data/siteData';
import {
  COUNTRY_BN,
  pickCountryName,
  pickExpLabel,
  pickReligionLabel,
  pickRoleLabel,
  pickStatusLabel,
} from '../data/bnContent';
import { getCandidateMedia } from '../data/candidateMedia';
import { getCandidateLocalized } from '../data/bnCandidateContent';
import { UI_COPY } from '../data/i18n';
import { buildCandidateShareUrl, parseVideoUrl } from '../lib/videoUtils';
import { BrandMark } from './BrandMark';
import { FlagIcon } from './FlagIcon';
import { LanguageSwitcher } from './LanguageSwitcher';
import { LiveDeskStrip } from './LiveDeskStrip';

export type CvsPortalTab = 'cv' | 'video';
export type SortOption = 'default' | 'exp-desc' | 'exp-asc' | 'gcc-first' | 'non-gcc-first';

const GCC_HISTORY_PATTERN = /\b(qatar|doha|wakrah|rayyan|ksa|saudi|riyadh|jeddah|dammam|khobar|kuwait|hawalli|salmiya|jahra|uae|dubai|abu dhabi|bahrain|oman)\b/i;

function getExperienceYears(cv: CandidateCV): number {
  const match = cv.experienceYears.match(/\d+(\.\d+)?/);
  return match ? parseFloat(match[0]) : 0;
}

function getWorkHistoryRank(cv: CandidateCV): number {
  if (GCC_HISTORY_PATTERN.test(cv.priorCountry)) return 2;
  if (cv.experienceLevel === 'Experienced') return 1;
  return 0;
}

interface AvailableCvsPageProps {
  candidates: CandidateCV[];
  country: CountryCode;
  lang: LangCode;
  activeTab: CvsPortalTab;
  roleFilter: 'ALL' | WorkerRole;
  shortlist: string[];
  onChangeCountry: (code: CountryCode) => void;
  onChangeLang: (lang: LangCode) => void;
  onChangeTab: (tab: CvsPortalTab) => void;
  onChangeRoleFilter: (role: 'ALL' | WorkerRole) => void;
  onToggleShortlist: (code: string) => void;
  onClearCountryShortlist: (codes: string[]) => void;
  onRefreshCatalog: () => Promise<void> | void;
  onBackHome: () => void;
  onOpenCv: (cv: CandidateCV) => void;
  onOpenVideo: (cv: CandidateCV) => void;
  onRequestProfile: (cvCode: string) => void;
  onOpenDrawer?: () => void;
}

const COUNTRY_ORDER: CountryCode[] = ['QA', 'SA', 'KW', 'JO'];

export function AvailableCvsPage({
  candidates,
  country,
  lang,
  activeTab,
  roleFilter,
  shortlist,
  onChangeCountry,
  onChangeLang,
  onChangeTab,
  onChangeRoleFilter,
  onToggleShortlist,
  onClearCountryShortlist,
  onRefreshCatalog,
  onBackHome,
  onOpenCv,
  onOpenVideo,
  onRequestProfile,
  onOpenDrawer,
}: AvailableCvsPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | AvailabilityStatus>('ALL');
  const [expFilter, setExpFilter] = useState<'ALL' | ExperienceLevel>('ALL');
  const [religionFilter, setReligionFilter] = useState<'ALL' | ReligionType>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [showShortlistOnly, setShowShortlistOnly] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedLabel, setLastSyncedLabel] = useState('');
  const [copiedCode, setCopiedCode] = useState('');
  const [focusedCardId, setFocusedCardId] = useState<string>('');
  const gridRef = useRef<HTMLDivElement | null>(null);

  // Mobile/touch spotlight: whichever CV card enters the center of the viewport smoothly enlarges & comes forward
  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return;
    const isTouch = window.matchMedia('(hover: none)').matches || window.innerWidth < 768;
    if (!isTouch) {
      setFocusedCardId('');
      return;
    }

    const container = gridRef.current;
    if (!container) return;
    const cards = Array.from(container.querySelectorAll<HTMLElement>('[data-cv-card-id]'));
    if (cards.length === 0) return;

    const ratios = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = (entry.target as HTMLElement).dataset.cvCardId || '';
          if (!id) continue;
          if (entry.isIntersecting) ratios.set(id, entry.intersectionRatio);
          else ratios.delete(id);
        }
        let bestId = '';
        let bestRatio = 0.25;
        ratios.forEach((ratio, id) => {
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestId = id;
          }
        });
        setFocusedCardId(bestId);
      },
      {
        rootMargin: '-22% 0px -22% 0px',
        threshold: [0.15, 0.35, 0.55, 0.75, 0.95],
      }
    );

    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [activeTab, country, roleFilter, statusFilter, expFilter, religionFilter, sortBy, showShortlistOnly, searchQuery, candidates]);

  const handleCopyShareLink = async (cv: CandidateCV) => {
    const shareUrl = buildCandidateShareUrl(cv.country, cv.code);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedCode(cv.code);
      window.setTimeout(() => setCopiedCode((prev) => (prev === cv.code ? '' : prev)), 2000);
    } catch {
      // Clipboard API unavailable in restricted iframe
    }
  };

  const isAr = lang === 'ar';
  const t = UI_COPY[lang];
  const activeDesk = COUNTRIES[country];
  const activeCountryName = pickCountryName(country, lang);
  const activeDeskLabel = isAr
    ? activeDesk.deskLabelAr
    : lang === 'bn'
      ? COUNTRY_BN[country].deskLabel
      : activeDesk.deskLabel;
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const countryCvs = useMemo(
    () => candidates.filter((cv) => cv.country === country),
    [candidates, country]
  );

  const filteredCvs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = countryCvs.filter((cv) => {
      if (showShortlistOnly && !shortlist.includes(cv.code)) return false;
      if (roleFilter !== 'ALL' && cv.role !== roleFilter) return false;
      if (statusFilter !== 'ALL' && cv.status !== statusFilter) return false;
      if (expFilter !== 'ALL' && cv.experienceLevel !== expFilter) return false;
      if (religionFilter !== 'ALL' && cv.religion !== religionFilter) return false;
      if (q) {
        const haystack = [
          cv.name,
          cv.code,
          cv.role,
          cv.priorCountry,
          ...cv.skills,
          ...cv.skillsAr,
          ...cv.languages,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'default') return list;

    return [...list].sort((a, b) => {
      const yearsDiff = getExperienceYears(b) - getExperienceYears(a);
      const historyDiff = getWorkHistoryRank(b) - getWorkHistoryRank(a);

      switch (sortBy) {
        case 'exp-desc':
          return yearsDiff !== 0 ? yearsDiff : historyDiff;
        case 'exp-asc':
          return yearsDiff !== 0 ? -yearsDiff : -historyDiff;
        case 'gcc-first':
          return historyDiff !== 0 ? historyDiff : yearsDiff;
        case 'non-gcc-first':
          return historyDiff !== 0 ? -historyDiff : -yearsDiff;
        default:
          return 0;
      }
    });
  }, [countryCvs, searchQuery, roleFilter, statusFilter, expFilter, religionFilter, sortBy, showShortlistOnly, shortlist]);

  const shortlistedCandidates = useMemo(
    () => countryCvs.filter((cv) => shortlist.includes(cv.code)),
    [countryCvs, shortlist]
  );
  const activeShortlistCount = shortlistedCandidates.length;

  const buildCandidateWaUrl = (cv: CandidateCV, candidateName: string, roleLabel: string, isVideo = false) => {
    const desk = COUNTRIES[cv.country];
    const message = isAr
      ? isVideo
        ? `السلام عليكم سيف تراك ترافلز، أود حجز جلسة فيديو مباشرة على واتساب للمرشحة ${candidateName} (${cv.code} - ${roleLabel}).`
        : `السلام عليكم سيف تراك ترافلز، أرغب في الاستفسار عن المرشحة ${candidateName} (${cv.code} - ${roleLabel}).`
      : lang === 'bn'
        ? isVideo
          ? `আসসালামু আলাইকুম সেফ ট্র্যাক ট্রাভেলস, আমি প্রার্থী ${candidateName} (${cv.code} - ${roleLabel})-এর সাথে সরাসরি হোয়াটসঅ্যাপ ভিডিও ইন্টারভিউ বুক করতে চাই।`
          : `আসসালামু আলাইকুম সেফ ট্র্যাক ট্রাভেলস, আমি প্রার্থী ${candidateName} (${cv.code} - ${roleLabel}) সম্পর্কে বিস্তারিত জানতে চাই।`
        : isVideo
          ? `Hello Safe Track Travels, I would like to book a live WhatsApp video session for ${candidateName} (${cv.code} - ${roleLabel}).`
          : `Hello Safe Track Travels, I would like to inquire about ${candidateName} (${cv.code} - ${roleLabel}).`;
    return `https://api.whatsapp.com/send?phone=${desk.whatsapp}&text=${encodeURIComponent(message)}`;
  };

  const whatsappShortlistUrl = useMemo(() => {
    if (shortlistedCandidates.length === 0) return '';
    const header = isAr
      ? `مرحباً سيف تراك ترافلز، أود طلب استشارة وترتيب مقابلات للقائمة المختارة (${activeDesk.nameAr}):`
      : lang === 'bn'
        ? `হ্যালো সেফ ট্র্যাক ট্রাভেলস, আমি ${activeCountryName}-এর জন্য নিচের শর্টলিস্টকৃত প্রার্থীদের ব্যাপারে পরামর্শ ও ইন্টারভিউ চাই:`
        : `Hello Safe Track Travels, I would like a consultation and interviews for my shortlisted candidates (${activeDesk.name}):`;
    const lines = shortlistedCandidates.map(
      (cv, idx) =>
        `${idx + 1}. ${cv.name} (${cv.code}) — ${cv.role} | ${cv.experienceYears} | ${cv.priorCountry} | ${cv.salaryExpectation}`
    );
    const message = `${header}\n\n${lines.join('\n')}\n\nTotal: ${shortlistedCandidates.length}`;
    return `https://api.whatsapp.com/send?phone=${HQ_OFFICE.whatsapp}&text=${encodeURIComponent(message)}`;
  }, [shortlistedCandidates, isAr, lang, activeDesk.nameAr, activeDesk.name, activeCountryName]);

  const handleResetFilters = () => {
    setSearchQuery('');
    onChangeRoleFilter('ALL');
    setStatusFilter('ALL');
    setExpFilter('ALL');
    setReligionFilter('ALL');
    setSortBy('default');
    setShowShortlistOnly(false);
  };

  const handleSync = async () => {
    setIsSyncing(true);
    try {
      await onRefreshCatalog();
      setLastSyncedLabel(t.syncedToast);
      window.setTimeout(() => setLastSyncedLabel(''), 2500);
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="min-h-screen bg-ivory">
      {/* Top Portal Banner */}
      <section className="bg-navy-950 text-white">
        <div className="mx-auto max-w-6xl px-5 pb-12 pt-8 sm:px-8 sm:pb-14 sm:pt-10">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-5">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex min-h-[36px] items-center gap-2 text-xs font-medium text-white/85 transition-colors hover:text-champagne-300"
            >
              <BackIcon className="h-4 w-4" aria-hidden="true" />
              <span>{t.backToHome}</span>
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="group"
                aria-label="Select destination country"
              >
                {COUNTRY_ORDER.map((code) => {
                  const active = code === country;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => {
                        onChangeCountry(code);
                        setShowShortlistOnly(false);
                      }}
                      className={`inline-flex min-h-[36px] items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'border-champagne-400 bg-champagne-500 text-navy-950'
                          : 'border-white/20 bg-white/5 text-white/90 hover:bg-white/10'
                      }`}
                    >
                      <FlagIcon code={code} />
                      <span>{pickCountryName(code, lang)}</span>
                    </button>
                  );
                })}
              </div>

              <LanguageSwitcher lang={lang} onChange={onChangeLang} variant="dark" />
            </div>
          </div>

          <LiveDeskStrip country={country} lang={lang} className="mt-5" />

          <div className="mt-7 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <BrandMark
                name={t.brandName}
                variant="dark"
                size="md"
                plaque
                className="mb-4"
              />
              <p className="flex items-center gap-2 text-xs font-medium text-champagne-300">
                <FlagIcon code={country} className="h-3.5 w-5" />
                <span>{activeDeskLabel}</span>
              </p>
              <h1 className="mt-3 text-4xl font-semibold leading-tight text-white sm:text-5xl">
                {t.cvSectionTitle}
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-[15px]">
                {activeTab === 'video' ? t.videoSectionNote : t.cvSectionSubtitle}
              </p>
            </div>

            {/* Distinct Format Tabs: CV Format vs Video Session */}
            <div
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-white/20 bg-white/10 p-1.5 backdrop-blur-sm"
              role="tablist"
              aria-label="Applicant View Format"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'cv'}
                onClick={() => onChangeTab('cv')}
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-5 text-sm font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'cv'
                    ? 'bg-white text-navy-900 shadow-sm'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span>{t.tabCvFormat}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'video'}
                onClick={() => onChangeTab('video')}
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-5 text-sm font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'video'
                    ? 'bg-champagne-500 text-navy-950 shadow-sm'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Video className="h-4 w-4" aria-hidden="true" />
                <span>{t.tabVideoSession}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Main Directory Content */}
      <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
        {/* Status & Shortlist Control Bar */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-hairline pb-4">
          <div className="flex flex-wrap items-center gap-2 text-sm text-ink">
            <span className="font-semibold text-navy-900">{t.strictPrefix}</span>
            <span className="text-muted">{t.strictBody}</span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-navy-900">
              <FlagIcon code={country} />
              {activeCountryName}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium text-muted tabular-nums">
              {filteredCvs.length} / {countryCvs.length} {t.cvVerifiedSuffix}
            </span>
            {activeShortlistCount > 0 && (
              <button
                type="button"
                onClick={() => setShowShortlistOnly((prev) => !prev)}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md border px-3 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                  showShortlistOnly
                    ? 'border-navy-900 bg-navy-900 text-white'
                    : 'border-champagne-500/60 bg-white text-navy-900 hover:bg-cream'
                }`}
              >
                <Bookmark
                  className="h-3.5 w-3.5"
                  fill={showShortlistOnly ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
                {t.shortlistBtn} ({activeShortlistCount})
              </button>
            )}
            <button
              type="button"
              onClick={handleSync}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-hairline bg-white px-3 text-xs font-medium text-navy-900 transition-colors hover:bg-cream whitespace-nowrap"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-champagne-600 ${isSyncing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{lastSyncedLabel || t.syncBtn}</span>
            </button>
          </div>
        </div>

        {/* Filters & Sort Toolbar */}
        <div className="space-y-3 rounded-xl border border-hairline bg-white p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className={`pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-muted ${
                  isAr ? 'right-3.5' : 'left-3.5'
                }`}
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                aria-label={t.searchPlaceholder}
                className={`min-h-[42px] w-full rounded-lg border border-hairline bg-ivory py-2 text-sm text-ink placeholder:text-muted/80 focus:border-navy-900 focus:bg-white focus:outline-none ${
                  isAr ? 'pl-3 pr-10' : 'pl-10 pr-3'
                }`}
              />
            </div>

            <div className="relative shrink-0 sm:w-64">
              <ArrowUpDown
                className={`pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-champagne-600 ${
                  isAr ? 'right-3.5' : 'left-3.5'
                }`}
                aria-hidden="true"
              />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label={t.sortByLabel}
                className={`min-h-[42px] w-full rounded-lg border border-navy-900/20 bg-cream py-2 text-sm font-medium text-navy-900 focus:border-navy-900 focus:bg-white focus:outline-none ${
                  isAr ? 'pl-3 pr-10' : 'pl-10 pr-3'
                }`}
              >
                <option value="default">{t.sortDefault}</option>
                <option value="exp-desc">{t.sortExpDesc}</option>
                <option value="exp-asc">{t.sortExpAsc}</option>
                <option value="gcc-first">{t.sortGccFirst}</option>
                <option value="non-gcc-first">{t.sortNonGccFirst}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <select
              value={roleFilter}
              onChange={(e) => onChangeRoleFilter(e.target.value as 'ALL' | WorkerRole)}
              aria-label={t.allRoles}
              className="min-h-[42px] rounded-lg border border-hairline bg-ivory px-3 text-sm text-ink focus:border-navy-900 focus:bg-white focus:outline-none"
            >
              <option value="ALL">{t.allRoles}</option>
              {(
                [
                  'Housemaid',
                  'Nanny & Babysitter',
                  'Cook & Housekeeper',
                  'Elderly Caregiver',
                  'General Domestic Worker',
                ] as WorkerRole[]
              ).map((role) => (
                <option key={role} value={role}>
                  {pickRoleLabel(role, lang)}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | AvailabilityStatus)}
              aria-label={t.allStatus}
              className="min-h-[42px] rounded-lg border border-hairline bg-ivory px-3 text-sm text-ink focus:border-navy-900 focus:bg-white focus:outline-none"
            >
              <option value="ALL">{t.allStatus}</option>
              {(['CV Sent', 'Ready to Travel', 'Visa Processing'] as AvailabilityStatus[]).map(
                (status) => (
                  <option key={status} value={status}>
                    {pickStatusLabel(status, lang)}
                  </option>
                )
              )}
            </select>

            <select
              value={expFilter}
              onChange={(e) => setExpFilter(e.target.value as 'ALL' | ExperienceLevel)}
              aria-label={t.allExperience}
              className="min-h-[42px] rounded-lg border border-hairline bg-ivory px-3 text-sm text-ink focus:border-navy-900 focus:bg-white focus:outline-none"
            >
              <option value="ALL">{t.allExperience}</option>
              <option value="Experienced">{t.expExperienced}</option>
              <option value="Fresher">{t.expFresher}</option>
            </select>

            <select
              value={religionFilter}
              onChange={(e) => setReligionFilter(e.target.value as 'ALL' | ReligionType)}
              aria-label={t.allReligions}
              className="min-h-[42px] rounded-lg border border-hairline bg-ivory px-3 text-sm text-ink focus:border-navy-900 focus:bg-white focus:outline-none"
            >
              <option value="ALL">{t.allReligions}</option>
              <option value="Muslim">{t.relMuslim}</option>
              <option value="Non-Muslim">{t.relNonMuslim}</option>
            </select>
          </div>
        </div>

        {/* Shortlist Banner with Direct WhatsApp Summary Button */}
        {activeShortlistCount > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-champagne-500/40 bg-cream px-4 py-3 text-sm">
            <span className="font-medium text-navy-900">
              {isAr
                ? `تم اختيار ${activeShortlistCount} مرشحات من ${activeDesk.nameAr}.`
                : lang === 'bn'
                  ? `${activeCountryName}-এর জন্য ${activeShortlistCount} জন প্রার্থী শর্টলিস্ট করা হয়েছে।`
                  : `${activeShortlistCount} candidate${activeShortlistCount > 1 ? 's' : ''} shortlisted for ${activeDesk.name}.`}
            </span>
            <div className="flex flex-wrap items-center gap-2.5">
              {onOpenDrawer && (
                <button
                  type="button"
                  onClick={onOpenDrawer}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-champagne-500/60 bg-white px-3.5 text-xs font-semibold text-navy-900 transition-colors hover:bg-ivory whitespace-nowrap"
                >
                  <Bookmark className="h-3.5 w-3.5 fill-current text-champagne-600" aria-hidden="true" />
                  {isAr ? 'فتح القائمة' : lang === 'bn' ? 'সিলেকশন ব্যাগ খুলুন' : 'Open Selection Bag'}
                </button>
              )}
              <button
                type="button"
                onClick={() => onClearCountryShortlist(countryCvs.map((c) => c.code))}
                className="text-xs font-medium text-muted underline-offset-4 hover:text-navy-900 hover:underline"
              >
                {t.clearShortlist}
              </button>
              <a
                href={whatsappShortlistUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-[#128C7E] px-3.5 text-xs font-semibold text-white transition-opacity hover:opacity-95 whitespace-nowrap"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                {t.sendShortlistWa}
              </a>
            </div>
          </div>
        )}

        {/* Empty State */}
        {filteredCvs.length === 0 ? (
          <div className="mt-10 rounded-xl border border-hairline bg-white px-6 py-14 text-center">
            <h3 className="text-2xl font-semibold text-navy-900">{t.noCvsTitle}</h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">{t.noCvsDesc}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex min-h-[42px] items-center rounded-lg border border-hairline bg-ivory px-5 text-sm font-medium text-navy-900 hover:bg-cream"
              >
                {t.resetFilters}
              </button>
              <button
                type="button"
                onClick={() => onRequestProfile('')}
                className="inline-flex min-h-[42px] items-center rounded-lg bg-navy-900 px-5 text-sm font-semibold text-white hover:bg-navy-800"
              >
                {t.heroCtaSecondary}
              </button>
            </div>
          </div>
        ) : activeTab === 'cv' ? (
          /* TAB 1: CV FORMAT WITH CRYSTAL-CLEAR STUDIO PASSPORT PORTRAITS */
          <div ref={gridRef} className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredCvs.map((cv) => {
              const fallbackMedia = getCandidateMedia(cv.id);
              const backupPhoto = cv.fullBodyPhotoUrl || fallbackMedia.photoUrl;
              const passportPhoto = cv.photoUrl || backupPhoto;
              const saved = shortlist.includes(cv.code);
              const roleText = pickRoleLabel(cv.role, lang);
              const statusText = pickStatusLabel(cv.status, lang);
              const expText = pickExpLabel(cv.experienceLevel, lang);
              const relText = pickReligionLabel(cv.religion, lang);
              const loc = getCandidateLocalized(cv, lang);
              const isFocused = focusedCardId === cv.id;

              return (
                <article
                  key={cv.id}
                  data-cv-card-id={cv.id}
                  className={`cv-card-zoom group flex flex-col overflow-hidden rounded-2xl border border-hairline bg-white shadow-[0_14px_34px_-18px_rgba(5,21,46,0.22)] transition-all duration-300 hover:-translate-y-1 hover:border-champagne-400/70 hover:shadow-[0_24px_48px_-20px_rgba(14,124,107,0.28)] ${
                    isFocused ? 'cv-card-focus' : ''
                  }`}
                >
                  {/* Royal Studio Passport Header (keeps native passport resolution razor-sharp!) */}
                  <div className="relative bg-gradient-to-b from-ivory to-white pb-3">
                    <div className={`desk-theme-${cv.country} h-[96px] w-full px-3 pt-2.5`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-navy-950/35 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm tabular-nums">
                          <FlagIcon code={cv.country} className="h-2.5 w-3.5" />
                          {cv.code}
                        </span>
                        <button
                          type="button"
                          onClick={() => onToggleShortlist(cv.code)}
                          aria-label={saved ? 'Remove from selection bag' : 'Add to selection bag'}
                          className={`inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-[10.5px] font-semibold backdrop-blur-md transition-all duration-200 active:scale-[0.96] ${
                            saved
                              ? 'border-champagne-300 bg-champagne-400 text-navy-950 shadow-sm'
                              : 'border-white/60 bg-white/95 text-navy-900 shadow-sm hover:border-champagne-300 hover:bg-white'
                          }`}
                        >
                          {saved ? (
                            <>
                              <Check className="h-3 w-3" aria-hidden="true" />
                              <span>{isAr ? 'تمت الإضافة' : lang === 'bn' ? 'যুক্ত' : 'Added'}</span>
                            </>
                          ) : (
                            <>
                              <Bookmark className="h-3 w-3 text-emerald-700" aria-hidden="true" />
                              <span>{isAr ? 'إضافة' : lang === 'bn' ? 'যোগ' : 'Add'}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Crisp Native Passport-Size Frame (140x175px = 4:5 ratio, zero blur!) */}
                    <button
                      type="button"
                      onClick={() => onOpenCv(cv)}
                      className="mx-auto -mt-12 block w-[144px] rounded-xl border-2 border-champagne-400/75 bg-white p-1.5 shadow-[0_14px_30px_-14px_rgba(5,21,46,0.45)] transition-transform duration-300 group-hover:scale-[1.03] focus-visible:outline-offset-2"
                      aria-label={`${t.viewFullCv}: ${loc.name}`}
                    >
                      <div className="aspect-[4/5] w-full overflow-hidden rounded-lg bg-[#f4f6f9]">
                        <img
                          src={passportPhoto}
                          alt={loc.name}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            if (e.currentTarget.src !== backupPhoto) {
                              e.currentTarget.src = backupPhoto;
                            }
                          }}
                          className="h-full w-full object-cover object-top contrast-[1.04] brightness-[1.02] saturate-[1.05]"
                        />
                      </div>
                    </button>
                    <div className="mt-2.5 flex justify-center">
                      <span className="inline-flex items-center gap-1 rounded-full border border-champagne-400/45 bg-champagne-300/25 px-2.5 py-0.5 text-[10.5px] font-semibold text-navy-900 tabular-nums">
                        {loc.ageText} {t.yrsSuffix}
                      </span>
                    </div>
                  </div>

                  {/* Structured CV Body */}
                  <div className="flex flex-1 flex-col px-4 pb-4 pt-1">
                    <h3 className="text-center text-lg font-semibold leading-tight text-navy-900">
                      <button
                        type="button"
                        onClick={() => onOpenCv(cv)}
                        className="transition-colors hover:text-emerald-700"
                      >
                        {loc.name}
                      </button>
                    </h3>

                    <div className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 border-y border-hairline py-2 text-[11px] text-muted">
                      <span className="font-semibold text-emerald-800">{roleText}</span>
                      <span aria-hidden="true">·</span>
                      <span>{statusText}</span>
                      <span aria-hidden="true">·</span>
                      <span>{relText}</span>
                    </div>

                    <p className="mt-2.5 line-clamp-2 flex-1 text-xs leading-relaxed text-ink/80">
                      {loc.summary}
                    </p>

                    <dl className="mt-3 grid grid-cols-2 gap-2.5 text-[11px]">
                      <div>
                        <dt className="text-muted">
                          {isAr ? 'الخبرة' : lang === 'bn' ? 'অভিজ্ঞতা' : 'Experience'}
                        </dt>
                        <dd className="mt-0.5 font-medium text-navy-900">
                          {loc.experienceYears} · {expText}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted">{t.priorWorkLabel}</dt>
                        <dd className="mt-0.5 truncate font-medium text-navy-900">
                          {loc.priorCountry}
                        </dd>
                      </div>
                      <div className="col-span-2 flex items-center justify-between border-t border-hairline pt-2">
                        <dt className="text-muted">{t.modalSalary}</dt>
                        <dd className="font-bold text-emerald-800 tabular-nums">
                          {loc.salaryExpectation}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-4 flex flex-col gap-2">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenCv(cv)}
                          className="inline-flex min-h-[38px] items-center justify-center rounded-lg border border-emerald-700/25 bg-emerald-50/70 px-2 text-[11px] font-semibold text-emerald-800 transition-colors hover:border-emerald-700 hover:bg-emerald-50 whitespace-nowrap"
                        >
                          {t.viewFullCv}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (saved) {
                              onOpenDrawer?.();
                            } else {
                              onToggleShortlist(cv.code);
                            }
                          }}
                          className={`inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg px-2 text-[11px] font-semibold transition-all whitespace-nowrap ${
                            saved
                              ? 'bg-gradient-to-b from-champagne-300 via-champagne-400 to-champagne-500 text-navy-950 shadow-sm hover:opacity-95'
                              : 'bg-emerald-700 text-white hover:bg-emerald-600'
                          }`}
                        >
                          {saved ? (
                            <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          ) : (
                            <BriefcaseBusiness className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          )}
                          <span>
                            {saved
                              ? isAr
                                ? 'في القائمة'
                                : lang === 'bn'
                                  ? 'ব্যাগে আছে'
                                  : 'In Bag'
                              : isAr
                                ? 'أضف للقائمة'
                                : lang === 'bn'
                                  ? 'ব্যাগে যোগ'
                                  : 'Add to Bag'}
                          </span>
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <a
                          href={buildCandidateWaUrl(cv, loc.name, roleText, false)}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={isAr ? 'واتساب المكتب' : lang === 'bn' ? 'সরাসরি হোয়াটসঅ্যাপ' : 'Direct Office WhatsApp'}
                          title={isAr ? 'واتساب المكتب' : lang === 'bn' ? 'সরাসরি অফিসের হোয়াটসঅ্যাপ' : 'Direct Office WhatsApp'}
                          className="inline-flex h-[36px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#128C7E]/30 bg-[#128C7E]/10 px-2.5 text-[11px] font-semibold text-[#0d6e63] transition-colors hover:bg-[#128C7E] hover:text-white whitespace-nowrap"
                        >
                          <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{isAr ? 'واتساب' : lang === 'bn' ? 'হোয়াটসঅ্যাপ' : 'WhatsApp'}</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => void handleCopyShareLink(cv)}
                          aria-label={copiedCode === cv.code ? t.linkCopied : t.copyShareLink}
                          title={copiedCode === cv.code ? t.linkCopied : t.copyShareLink}
                          className={`inline-flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-lg border transition-colors ${
                            copiedCode === cv.code
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                              : 'border-hairline bg-ivory text-navy-900 hover:border-navy-900 hover:bg-cream'
                          }`}
                        >
                          {copiedCode === cv.code ? (
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          /* TAB 2: VIDEO SESSION WITH CRISP STUDIO PASSPORT THUMBNAILS */
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredCvs.map((cv) => {
              const fallbackMedia = getCandidateMedia(cv.id);
              const backupPhoto = cv.fullBodyPhotoUrl || fallbackMedia.photoUrl;
              const passportPhoto = cv.photoUrl || backupPhoto;
              const videoDuration = cv.videoDuration || fallbackMedia.videoDuration;
              const videoTopic = isAr
                ? cv.videoTopicAr || fallbackMedia.videoTopicAr
                : cv.videoTopic || fallbackMedia.videoTopic;
              const videoNote = isAr
                ? cv.videoNoteAr || fallbackMedia.videoNoteAr
                : cv.videoNote || fallbackMedia.videoNote;
              const saved = shortlist.includes(cv.code);
              const roleText = pickRoleLabel(cv.role, lang);
              const hasRealVideo = parseVideoUrl(cv.videoUrl).kind !== 'none';
              const loc = getCandidateLocalized(cv, lang);

              return (
                <article
                  key={cv.id}
                  data-cv-card-id={cv.id}
                  className={`cv-card-zoom flex flex-col overflow-hidden rounded-xl border border-hairline bg-white shadow-sm ${
                    focusedCardId === cv.id ? 'cv-card-focus' : ''
                  }`}
                >
                  {/* Studio Video Header with Crisp Native Passport Frame & Play Trigger */}
                  <button
                    type="button"
                    onClick={() => onOpenVideo(cv)}
                    className={`royal-banner group relative flex h-[220px] w-full flex-col items-center justify-center px-4 text-start`}
                    aria-label={`${t.watchVideoIntro}: ${loc.name}`}
                  >
                    <div className="relative z-10 w-[124px] rounded-xl border-2 border-champagne-400/75 bg-white p-1.5 shadow-[0_16px_34px_-12px_rgba(0,0,0,0.65)] transition-transform duration-300 group-hover:scale-[1.04]">
                      <div className="aspect-[4/5] w-full overflow-hidden rounded-lg bg-[#f4f6f9]">
                        <img
                          src={passportPhoto}
                          alt={loc.name}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            if (e.currentTarget.src !== backupPhoto) {
                              e.currentTarget.src = backupPhoto;
                            }
                          }}
                          className="h-full w-full object-cover object-top contrast-[1.04] brightness-[1.02] saturate-[1.05]"
                        />
                      </div>
                      <span className="absolute -bottom-3 -right-3 flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-gradient-to-b from-champagne-300 via-champagne-400 to-champagne-500 text-navy-950 shadow-lg transition-transform group-hover:scale-110">
                        <Play className="ms-0.5 h-4 w-4 fill-current" aria-hidden="true" />
                      </span>
                    </div>
                    <div className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-between px-4 pb-2.5 text-xs text-white">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-navy-950/50 px-2.5 py-0.5 font-semibold backdrop-blur-sm tabular-nums">
                        <FlagIcon code={cv.country} className="h-2.5 w-4" />
                        {cv.code}
                      </span>
                      <span className="rounded-full border border-champagne-300/30 bg-navy-950/50 px-2.5 py-0.5 font-medium text-champagne-200 backdrop-blur-sm tabular-nums">
                        {videoDuration}
                      </span>
                    </div>
                  </button>

                  {/* Video Session Metadata & Actions */}
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-2xl font-semibold leading-tight text-navy-900">
                          {loc.name}
                        </h3>
                        <p className="mt-0.5 text-xs text-muted">{roleText}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleShortlist(cv.code)}
                        aria-label={saved ? 'Remove from shortlist' : 'Shortlist candidate'}
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md border transition-colors ${
                          saved
                            ? 'border-champagne-500 bg-champagne-300/25 text-navy-900'
                            : 'border-hairline text-muted hover:border-navy-900/40 hover:text-navy-900'
                        }`}
                      >
                        <Bookmark
                          className="h-4 w-4"
                          fill={saved ? 'currentColor' : 'none'}
                          aria-hidden="true"
                        />
                      </button>
                    </div>

                    <h4 className="mt-3 border-t border-hairline pt-3 text-sm font-semibold text-navy-900">
                      {videoTopic}
                    </h4>
                    <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-muted">
                      {videoNote}
                    </p>
                    <div className="mt-3 flex items-center justify-between gap-2 text-xs">
                      <span className="text-ink/80">
                        {loc.experienceYears} · {loc.priorCountry}
                      </span>
                      <span
                        className={`shrink-0 font-semibold ${
                          hasRealVideo ? 'text-emerald-700' : 'text-champagne-600'
                        }`}
                      >
                        {hasRealVideo ? t.videoReadyLabel : t.studioPreviewLabel}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      {loc.languages.join(' · ')}
                    </p>

                    <div className="mt-5 flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenVideo(cv)}
                        className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-700/25 bg-emerald-50/70 px-3 text-xs font-semibold text-emerald-800 transition-colors hover:border-emerald-700 hover:bg-emerald-50 whitespace-nowrap"
                      >
                        <Play className="h-3.5 w-3.5 fill-current shrink-0" aria-hidden="true" />
                        <span>{t.watchVideoIntro}</span>
                      </button>
                      <div className="flex items-center gap-2">
                        <a
                          href={buildCandidateWaUrl(cv, loc.name, roleText, true)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#128C7E] px-3 text-xs font-semibold text-white transition-opacity hover:opacity-95 whitespace-nowrap"
                        >
                          <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{t.bookLiveSession}</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => void handleCopyShareLink(cv)}
                          aria-label={copiedCode === cv.code ? t.linkCopied : t.copyShareLink}
                          title={copiedCode === cv.code ? t.linkCopied : t.copyShareLink}
                          className={`inline-flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-lg border transition-colors ${
                            copiedCode === cv.code
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                              : 'border-hairline bg-ivory text-navy-900 hover:border-navy-900 hover:bg-cream'
                          }`}
                        >
                          {copiedCode === cv.code ? (
                            <Check className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Share2 className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
