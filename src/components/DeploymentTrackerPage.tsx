import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileCheck2,
  Loader2,
  MessageCircle,
  Plane,
  PlaneTakeoff,
  Search,
  Share2,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import {
  HQ_OFFICE,
  type LangCode,
} from '../data/siteData';
import { pickCountryName, pickRoleLabel } from '../data/bnContent';
import { UI_COPY } from '../data/i18n';
import {
  DEPLOYMENT_STAGES,
  lookupDeploymentByCode,
  normalizeTrackingCode,
  type DeploymentStage,
  type StoredDeployment,
} from '../lib/firestoreService';
import { BrandMark } from './BrandMark';
import { FlagIcon } from './FlagIcon';
import { LanguageSwitcher } from './LanguageSwitcher';

const TRACKER_COPY: Record<
  LangCode,
  {
    pageEyebrow: string;
    pageTitle: string;
    pageSubtitle: string;
    inputPlaceholder: string;
    searchBtn: string;
    checking: string;
    notFoundTitle: string;
    notFoundDesc: string;
    invalidCode: string;
    lookupError: string;
    copyLink: string;
    linkCopied: string;
    referenceLabel: string;
    candidateLabel: string;
    destinationLabel: string;
    currentStageLabel: string;
    flightHeading: string;
    flightNoLabel: string;
    routeLabel: string;
    latestNoteHeading: string;
    askWhatsapp: string;
    privacyHint: string;
    lastUpdated: string;
    pendingLabel: string;
    completedLabel: string;
    inProgressLabel: string;
    stages: Record<DeploymentStage, { title: string; desc: string }>;
  }
> = {
  en: {
    pageEyebrow: 'Self-Service Employer & B2B Portal',
    pageTitle: 'Visa & Deployment Tracker',
    pageSubtitle:
      'Enter the reference code issued by our Dhaka desk to view live progress from CV selection to medical, visa, air ticket, and departure.',
    inputPlaceholder: 'Enter reference code (e.g. ST-TRK-QA-101)',
    searchBtn: 'Check Status',
    checking: 'Checking live status...',
    notFoundTitle: 'No tracking record found for this code',
    notFoundDesc:
      'Please verify the spelling of your reference code or contact our Dhaka desk on WhatsApp for your updated deployment status.',
    invalidCode: 'Please enter a valid reference code (at least 4 characters).',
    lookupError: 'Unable to check status right now. Please try again shortly.',
    copyLink: 'Copy Tracking Link',
    linkCopied: 'Link Copied',
    referenceLabel: 'Reference Code',
    candidateLabel: 'Candidate',
    destinationLabel: 'Destination Desk',
    currentStageLabel: 'Current Stage',
    flightHeading: 'Flight & Mobilization Details',
    flightNoLabel: 'Flight Number',
    routeLabel: 'Route',
    latestNoteHeading: 'Latest Update from Dhaka Desk',
    askWhatsapp: 'Ask Dhaka Desk on WhatsApp',
    privacyHint: 'Private lookup: records are accessible only with the exact reference code.',
    lastUpdated: 'Last Updated',
    pendingLabel: 'Upcoming',
    completedLabel: 'Completed',
    inProgressLabel: 'Current Step',
    stages: {
      cv_selected: {
        title: 'CV Selected',
        desc: 'Candidate confirmed by employer or partner agency.',
      },
      medical_cleared: {
        title: 'Medical Cleared',
        desc: 'GAMCA medical fitness screening completed as FIT.',
      },
      visa_processing: {
        title: 'Visa Processing',
        desc: 'Embassy stamping, Wakala & BMET clearance underway.',
      },
      ticket_confirmed: {
        title: 'Ticket Confirmed',
        desc: 'Air ticket issued & pre-departure briefing scheduled.',
      },
      departed: {
        title: 'Flight Departed',
        desc: 'Candidate departed Dhaka for destination airport.',
      },
    },
  },
  ar: {
    pageEyebrow: 'بوابة الخدمة الذاتية لأصحاب العمل والوكالات',
    pageTitle: 'تتبع حالة التأشيرة والسفر',
    pageSubtitle:
      'أدخل رمز المرجع الصادر من مكتبنا في دكا لمتابعة التقدم المباشر من اختيار السيرة والفحص الطبي حتى التأشيرة والتذكرة والمغادرة.',
    inputPlaceholder: 'أدخل رمز المرجع (مثال: ST-TRK-QA-101)',
    searchBtn: 'التحقق من الحالة',
    checking: 'جارٍ التحقق من الحالة المباشرة...',
    notFoundTitle: 'لم يتم العثور على سجل لهذا الرمز',
    notFoundDesc:
      'يرجى التأكد من صحة رمز المرجع أو التواصل مباشرة مع مكتب دكا عبر واتساب للحصول على آخر تحديث.',
    invalidCode: 'يرجى إدخال رمز مرجع صحيح (4 أحرف على الأقل).',
    lookupError: 'تعذّر التحقق من الحالة الآن. يرجى المحاولة بعد قليل.',
    copyLink: 'نسخ رابط التتبع',
    linkCopied: 'تم نسخ الرابط',
    referenceLabel: 'رمز المرجع',
    candidateLabel: 'المرشحة',
    destinationLabel: 'مكتب الوجهة',
    currentStageLabel: 'المرحلة الحالية',
    flightHeading: 'تفاصيل الرحلة والسفر',
    flightNoLabel: 'رقم الرحلة',
    routeLabel: 'المسار',
    latestNoteHeading: 'آخر تحديث من مكتب دكا',
    askWhatsapp: 'استفسر عبر واتساب مكتب دكا',
    privacyHint: 'بحث خاص: لا يمكن عرض أي ملف إلا باستخدام رمز المرجع الدقيق.',
    lastUpdated: 'آخر تحديث',
    pendingLabel: 'قادم',
    completedLabel: 'مكتمل',
    inProgressLabel: 'المرحلة الحالية',
    stages: {
      cv_selected: {
        title: 'تم اختيار السيرة',
        desc: 'تأكيد اختيار المرشحة من صاحب العمل أو الوكالة الشريكة.',
      },
      medical_cleared: {
        title: 'اكتمل الفحص الطبي',
        desc: 'اجتياز الفحص الطبي جامكا بنتيجة لائق طبياً.',
      },
      visa_processing: {
        title: 'التأشيرة قيد الإجراء',
        desc: 'إجراءات السفارة والوكالة وتصريح السفر الرسمي جارية.',
      },
      ticket_confirmed: {
        title: 'تم تأكيد التذكرة',
        desc: 'إصدار تذكرة السفر وتحديد جلسة التوجيه قبل المغادرة.',
      },
      departed: {
        title: 'تمت المغادرة',
        desc: 'غادرت المرشحة من دكا باتجاه مطار الوجهة.',
      },
    },
  },
  bn: {
    pageEyebrow: 'নিয়োগকর্তা ও B2B পার্টনার সেলফ-সার্ভিস পোর্টাল',
    pageTitle: 'ভিসা ও ডিপ্লয়মেন্ট ট্র্যাকার',
    pageSubtitle:
      'ঢাকা ডেস্ক থেকে দেওয়া রেফারেন্স কোড লিখে সিভি নির্বাচন, মেডিকেল, ভিসা, এয়ার টিকেট ও ফ্লাইটের লাইভ অবস্থা দেখুন।',
    inputPlaceholder: 'রেফারেন্স কোড লিখুন (যেমন: ST-TRK-QA-101)',
    searchBtn: 'স্ট্যাটাস দেখুন',
    checking: 'লাইভ স্ট্যাটাস যাচাই হচ্ছে...',
    notFoundTitle: 'এই রেফারেন্স কোডে কোনো তথ্য পাওয়া যায়নি',
    notFoundDesc:
      'অনুগ্রহ করে রেফারেন্স কোডটি ঠিক আছে কিনা যাচাই করুন অথবা সর্বশেষ তথ্যের জন্য সরাসরি হোয়াটসঅ্যাপে ঢাকা ডেস্কে যোগাযোগ করুন।',
    invalidCode: 'সঠিক রেফারেন্স কোড লিখুন (কমপক্ষে ৪টি অক্ষর বা সংখ্যা)।',
    lookupError: 'এই মুহূর্তে স্ট্যাটাস দেখা যাচ্ছে না। কিছুক্ষণ পর আবার চেষ্টা করুন।',
    copyLink: 'ট্র্যাকিং লিংক কপি',
    linkCopied: 'লিংক কপি হয়েছে',
    referenceLabel: 'রেফারেন্স কোড',
    candidateLabel: 'প্রার্থী',
    destinationLabel: 'গন্তব্য ডেস্ক',
    currentStageLabel: 'বর্তমান ধাপ',
    flightHeading: 'ফ্লাইট ও যাত্রার বিবরণ',
    flightNoLabel: 'ফ্লাইট নম্বর',
    routeLabel: 'রুট',
    latestNoteHeading: 'ঢাকা ডেস্কের সর্বশেষ আপডেট',
    askWhatsapp: 'হোয়াটসঅ্যাপে ঢাকা ডেস্কে জিজ্ঞাসা করুন',
    privacyHint: 'গোপনীয় অনুসন্ধান: শুধুমাত্র সঠিক রেফারেন্স কোড দিয়েই ফাইল দেখা যাবে।',
    lastUpdated: 'সর্বশেষ আপডেট',
    pendingLabel: 'পরবর্তী ধাপ',
    completedLabel: 'সম্পন্ন',
    inProgressLabel: 'চলমান ধাপ',
    stages: {
      cv_selected: {
        title: 'সিভি নির্বাচিত',
        desc: 'নিয়োগকর্তা বা পার্টনার এজেন্সি কর্তৃক প্রার্থী চূড়ান্ত করা হয়েছে।',
      },
      medical_cleared: {
        title: 'মেডিকেল সম্পন্ন',
        desc: 'গ্যামকা মেডিকেল পরীক্ষায় প্রার্থী ফিট হিসেবে উত্তীর্ণ হয়েছেন।',
      },
      visa_processing: {
        title: 'ভিসা প্রক্রিয়াধীন',
        desc: 'দূতাবাস স্ট্যাম্পিং, ওয়াকালা ও বিএমইটি ক্লিয়ারেন্স চলছে।',
      },
      ticket_confirmed: {
        title: 'টিকেট কনফার্ম',
        desc: 'এয়ার টিকেট ইস্যু ও প্রি-ডিপার্চার ব্রিফিং নির্ধারিত হয়েছে।',
      },
      departed: {
        title: 'ফ্লাইট সম্পন্ন',
        desc: 'প্রার্থী ঢাকা থেকে গন্তব্য বিমানবন্দরের উদ্দেশ্যে যাত্রা করেছেন।',
      },
    },
  },
};

function StageIcon({ stage, className }: { stage: DeploymentStage; className?: string }) {
  switch (stage) {
    case 'cv_selected':
      return <FileCheck2 className={className} aria-hidden="true" />;
    case 'medical_cleared':
      return <ShieldCheck className={className} aria-hidden="true" />;
    case 'visa_processing':
      return <Plane className={className} aria-hidden="true" />;
    case 'ticket_confirmed':
      return <Ticket className={className} aria-hidden="true" />;
    case 'departed':
      return <PlaneTakeoff className={className} aria-hidden="true" />;
  }
}

function getStageDate(record: StoredDeployment, stage: DeploymentStage): string {
  switch (stage) {
    case 'cv_selected':
      return record.cvSelectedDate || '';
    case 'medical_cleared':
      return record.medicalDate || '';
    case 'visa_processing':
      return record.visaDate || '';
    case 'ticket_confirmed':
      return record.ticketDate || '';
    case 'departed':
      return record.departureDate || '';
  }
}

interface DeploymentTrackerPageProps {
  lang: LangCode;
  initialCode?: string;
  onChangeLang: (lang: LangCode) => void;
  onBackHome: () => void;
  onSyncCodeUrl?: (code: string) => void;
}

export function DeploymentTrackerPage({
  lang,
  initialCode = '',
  onChangeLang,
  onBackHome,
  onSyncCodeUrl,
}: DeploymentTrackerPageProps) {
  const [queryCode, setQueryCode] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [searchedCode, setSearchedCode] = useState('');
  const [record, setRecord] = useState<StoredDeployment | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const isAr = lang === 'ar';
  const tc = TRACKER_COPY[lang];
  const t = UI_COPY[lang];
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const runLookup = useCallback(
    async (raw: string, silent = false) => {
      const normalized = normalizeTrackingCode(raw);
      if (!silent) {
        setErrorMsg('');
        setNotFound(false);
        setCopiedLink(false);
      }

      if (normalized.length < 4) {
        if (!silent) {
          setRecord(null);
          setSearchedCode('');
          setErrorMsg(tc.invalidCode);
        }
        return;
      }

      if (!silent) {
        setLoading(true);
        setSearchedCode(normalized);
        onSyncCodeUrl?.(normalized);
      }

      try {
        // 1. Live lookup directly from acc.tastabit.com via /api/live/track/:code
        try {
          const liveRes = await fetch(`/api/live/track/${encodeURIComponent(normalized)}`, {
            cache: 'no-store',
          });
          if (liveRes.ok) {
            const payload = (await liveRes.json()) as {
              ok?: boolean;
              fetchedAt?: string;
              deployment?: StoredDeployment;
            };
            if (payload?.ok && payload.deployment) {
              const updatedDate = payload.fetchedAt ? new Date(payload.fetchedAt) : new Date();
              setRecord({
                ...payload.deployment,
                updatedAt: {
                  toDate: () => updatedDate,
                } as unknown as StoredDeployment['updatedAt'],
              });
              setNotFound(false);
              setErrorMsg('');
              return;
            }
          }
        } catch {
          // Fall back to Firestore below if live bridge is momentarily unreachable
        }

        // 2. Fallback lookup in Firestore (covers manually added non-Tastabit records)
        const result = await lookupDeploymentByCode(normalized);
        if (!result) {
          setRecord(null);
          setNotFound(true);
        } else {
          setRecord(result);
        }
      } catch {
        if (!silent) {
          setRecord(null);
          setErrorMsg(tc.lookupError);
        }
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [tc.invalidCode, tc.lookupError, onSyncCodeUrl]
  );

  useEffect(() => {
    if (initialCode && initialCode.trim().length >= 4) {
      setQueryCode(initialCode.trim().toUpperCase());
      void runLookup(initialCode);
    }
    // Run only when initialCode prop arrives
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCode]);

  useEffect(() => {
    if (!searchedCode || searchedCode.length < 4) return;
    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        void runLookup(searchedCode, true);
      }
    };
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void runLookup(searchedCode, true);
      }
    }, 5000);
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [searchedCode, runLookup]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runLookup(queryCode);
  };

  const handleCopyTrackingLink = async () => {
    if (!record) return;
    try {
      const url = new URL(window.location.href);
      url.search = '';
      url.hash = '';
      url.searchParams.set('view', 'track');
      url.searchParams.set('code', record.trackingCode);
      await navigator.clipboard.writeText(url.toString());
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // Clipboard API unavailable
    }
  };

  const activeStageIndex = record
    ? Math.max(0, DEPLOYMENT_STAGES.indexOf(record.currentStage))
    : -1;
  const progressPct =
    activeStageIndex >= 0
      ? Math.round(((activeStageIndex + 1) / DEPLOYMENT_STAGES.length) * 100)
      : 0;

  const localizedNote = record
    ? isAr
      ? record.noteAr || record.noteEn || ''
      : lang === 'bn'
        ? record.noteBn || record.noteEn || ''
        : record.noteEn || ''
    : '';

  const waQueryCode = record?.trackingCode || searchedCode || queryCode.trim().toUpperCase();
  const waHref = `https://api.whatsapp.com/send?phone=${HQ_OFFICE.whatsapp}&text=${encodeURIComponent(
    isAr
      ? `مرحباً سيف تراك ترافلز، أود الاستفسار عن حالة الملف رقم المرجع: ${waQueryCode}`
      : lang === 'bn'
        ? `হ্যালো সেফ ট্র্যাক ট্রাভেলস, আমি রেফারেন্স কোড ${waQueryCode}-এর সর্বশেষ ভিসা ও ফ্লাইট স্ট্যাটাস জানতে চাই।`
        : `Hello Safe Track Travels, I would like an update on deployment reference code: ${waQueryCode}`
  )}`;

  const updatedStr = record?.updatedAt?.toDate
    ? record.updatedAt.toDate().toLocaleDateString(
        isAr ? 'ar-QA' : lang === 'bn' ? 'bn-BD' : 'en-GB',
        { year: 'numeric', month: 'short', day: 'numeric' }
      )
    : '';

  return (
    <div className="min-h-screen bg-ivory">
      {/* Top Banner */}
      <section className="bg-navy-950 text-white">
        <div className="mx-auto max-w-5xl px-5 pb-14 pt-8 sm:px-8 sm:pb-16 sm:pt-10">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-5">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex min-h-[36px] items-center gap-2 text-xs font-medium text-white/85 transition-colors hover:text-champagne-300"
            >
              <BackIcon className="h-4 w-4" aria-hidden="true" />
              <span>{t.backToHome}</span>
            </button>

            <LanguageSwitcher lang={lang} onChange={onChangeLang} variant="dark" />
          </div>

          <div className="mt-8">
            <BrandMark
              name={t.brandName}
              variant="dark"
              size="md"
              plaque
              className="mb-4"
            />
            <p className="text-xs font-medium text-champagne-300">{tc.pageEyebrow}</p>
            <h1 className="mt-2.5 text-4xl font-semibold leading-tight text-white sm:text-5xl">
              {tc.pageTitle}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-[15px]">
              {tc.pageSubtitle}
            </p>

            {/* Reference Lookup Form */}
            <form
              onSubmit={handleSubmit}
              className="mt-8 flex max-w-2xl flex-col gap-3 rounded-xl border border-white/20 bg-white p-2.5 shadow-xl sm:flex-row"
            >
              <div className="relative flex-1">
                <Search
                  className={`pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-muted ${
                    isAr ? 'right-3.5' : 'left-3.5'
                  }`}
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={queryCode}
                  onChange={(e) => setQueryCode(e.target.value.toUpperCase())}
                  placeholder={tc.inputPlaceholder}
                  aria-label={tc.inputPlaceholder}
                  dir="ltr"
                  className={`min-h-[46px] w-full rounded-lg bg-ivory py-2 text-sm font-semibold tracking-wide text-navy-900 placeholder:font-normal placeholder:tracking-normal placeholder:text-muted/80 focus:bg-white focus:outline-none ${
                    isAr ? 'pl-3 pr-10 text-end' : 'pl-10 pr-3'
                  }`}
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-lg bg-navy-900 px-6 text-sm font-semibold text-white transition-colors hover:bg-navy-800 disabled:opacity-60 whitespace-nowrap"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>{tc.searchBtn}</span>
              </button>
            </form>

            <p className="mt-3 text-xs text-white/65">{tc.privacyHint}</p>
          </div>
        </div>
      </section>

      {/* Results Area */}
      <section className="mx-auto max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
        {loading && (
          <div className="flex items-center justify-center gap-3 rounded-xl border border-hairline bg-white px-6 py-14 text-sm font-medium text-navy-900">
            <Loader2 className="h-5 w-5 animate-spin text-champagne-600" aria-hidden="true" />
            <span>{tc.checking}</span>
          </div>
        )}

        {!loading && errorMsg && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-6 py-5 text-sm font-medium text-red-800">
            {errorMsg}
          </div>
        )}

        {!loading && notFound && (
          <div className="rounded-xl border border-hairline bg-white px-6 py-14 text-center shadow-sm">
            <h2 className="text-2xl font-semibold text-navy-900">{tc.notFoundTitle}</h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-muted">
              {tc.notFoundDesc}
            </p>
            <p className="mt-3 text-xs font-semibold text-navy-900 tabular-nums" dir="ltr">
              {searchedCode}
            </p>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#128C7E] px-5 text-sm font-semibold text-white transition-opacity hover:opacity-95"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>{tc.askWhatsapp}</span>
            </a>
          </div>
        )}

        {!loading && record && (
          <div className="space-y-6">
            {/* Summary Card */}
            <div className="rounded-xl border border-hairline bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-col justify-between gap-4 border-b border-hairline pb-6 sm:flex-row sm:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                    <FlagIcon code={record.country} />
                    <span className="font-semibold text-navy-900">
                      {pickCountryName(record.country, lang)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span dir="ltr" className="tabular-nums font-medium">
                      {record.trackingCode}
                    </span>
                  </div>
                  <h2 className="mt-2 text-3xl font-semibold text-navy-900">
                    {record.candidateName}
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    {pickRoleLabel(record.role, lang)}
                    {record.candidateCode ? ` · ${record.candidateCode}` : ''}
                    {record.employerLabel ? ` · ${record.employerLabel}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopyTrackingLink()}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      copiedLink
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                        : 'border-hairline bg-ivory text-navy-900 hover:bg-cream'
                    }`}
                  >
                    {copiedLink ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{tc.linkCopied}</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{tc.copyLink}</span>
                      </>
                    )}
                  </button>
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#128C7E] px-3.5 text-xs font-semibold text-white transition-opacity hover:opacity-95 whitespace-nowrap"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{tc.askWhatsapp}</span>
                  </a>
                </div>
              </div>

              {/* Overall Progress Bar */}
              <div className="mt-6">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-navy-900">
                    {tc.currentStageLabel}:{' '}
                    <span className="text-champagne-600">
                      {tc.stages[record.currentStage].title}
                    </span>
                  </span>
                  <span className="font-medium text-muted tabular-nums">
                    {progressPct}%
                    {updatedStr ? ` · ${tc.lastUpdated}: ${updatedStr}` : ''}
                  </span>
                </div>
                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-sand">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-navy-900 to-champagne-500 transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              {/* 5-Stage Milestone Timeline */}
              <ol className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-5">
                {DEPLOYMENT_STAGES.map((stage, idx) => {
                  const isDone = idx < activeStageIndex;
                  const isCurrent = idx === activeStageIndex;
                  const stageDate = getStageDate(record, stage);
                  const copy = tc.stages[stage];

                  return (
                    <li
                      key={stage}
                      className={`relative flex flex-col rounded-xl border p-4 transition-colors ${
                        isCurrent
                          ? 'border-champagne-500 bg-cream shadow-sm'
                          : isDone
                            ? 'border-navy-900/25 bg-ivory'
                            : 'border-hairline bg-white opacity-70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`flex h-9 w-9 items-center justify-center rounded-full border ${
                            isCurrent
                              ? 'border-navy-900 bg-navy-900 text-champagne-300'
                              : isDone
                                ? 'border-emerald-700 bg-emerald-700 text-white'
                                : 'border-hairline bg-ivory text-muted'
                          }`}
                        >
                          {isDone ? (
                            <Check className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <StageIcon stage={stage} className="h-4 w-4" />
                          )}
                        </span>
                        <span className="text-[11px] font-semibold tabular-nums text-muted">
                          0{idx + 1}
                        </span>
                      </div>

                      <h3 className="mt-3 font-sans text-sm font-semibold text-navy-900">
                        {copy.title}
                      </h3>
                      <p className="mt-1 flex-1 text-xs leading-relaxed text-muted">
                        {copy.desc}
                      </p>

                      <div className="mt-3 border-t border-hairline/70 pt-2 text-[11px] font-medium">
                        {stageDate ? (
                          <span className="text-navy-900 tabular-nums" dir="ltr">
                            {stageDate}
                          </span>
                        ) : isCurrent ? (
                          <span className="text-champagne-600">{tc.inProgressLabel}</span>
                        ) : isDone ? (
                          <span className="text-emerald-700">{tc.completedLabel}</span>
                        ) : (
                          <span className="text-muted">{tc.pendingLabel}</span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Flight Info & Dhaka Desk Note */}
            {(localizedNote || record.flightNumber || record.departureAirport || record.arrivalAirport) && (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {localizedNote && (
                  <div className="rounded-xl border border-hairline bg-white p-6">
                    <h3 className="font-sans text-xs font-semibold uppercase tracking-wide text-champagne-600">
                      {tc.latestNoteHeading}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-ink">{localizedNote}</p>
                  </div>
                )}

                {(record.flightNumber || record.departureAirport || record.arrivalAirport) && (
                  <div className="rounded-xl border border-hairline bg-white p-6">
                    <h3 className="font-sans text-xs font-semibold uppercase tracking-wide text-champagne-600">
                      {tc.flightHeading}
                    </h3>
                    <dl className="mt-3 grid grid-cols-2 gap-4 text-sm">
                      {record.flightNumber && (
                        <div>
                          <dt className="text-xs text-muted">{tc.flightNoLabel}</dt>
                          <dd className="mt-0.5 font-semibold text-navy-900 tabular-nums" dir="ltr">
                            {record.flightNumber}
                          </dd>
                        </div>
                      )}
                      {(record.departureAirport || record.arrivalAirport) && (
                        <div>
                          <dt className="text-xs text-muted">{tc.routeLabel}</dt>
                          <dd className="mt-0.5 font-semibold text-navy-900" dir="ltr">
                            {[record.departureAirport, record.arrivalAirport]
                              .filter(Boolean)
                              .join(' → ')}
                          </dd>
                        </div>
                      )}
                    </dl>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Quiet 5-Step Preview When No Lookup Has Run Yet */}
        {!loading && !record && !notFound && !errorMsg && (
          <div className="rounded-xl border border-hairline bg-white p-6 sm:p-8">
            <h2 className="text-2xl font-semibold text-navy-900">
              {isAr
                ? 'مراحل التتبع الخمس'
                : lang === 'bn'
                  ? 'ট্র্যাকিংয়ের ৫টি ধাপ'
                  : 'Five Clear Tracking Milestones'}
            </h2>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {DEPLOYMENT_STAGES.map((stage, idx) => (
                <div key={stage} className="rounded-lg border border-hairline bg-ivory p-4">
                  <div className="flex items-center justify-between text-champagne-600">
                    <StageIcon stage={stage} className="h-5 w-5" />
                    <span className="text-xs font-semibold tabular-nums text-muted">
                      0{idx + 1}
                    </span>
                  </div>
                  <h3 className="mt-3 font-sans text-sm font-semibold text-navy-900">
                    {tc.stages[stage].title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    {tc.stages[stage].desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
