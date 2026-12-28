import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertCircle,
  Bookmark,
  BriefcaseBusiness,
  Check,
  Download,
  FileText,
  Loader2,
  Mail,
  Maximize2,
  MessageCircle,
  Play,
  Printer,
  Share2,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  COUNTRIES,
  type CandidateCV,
  type LangCode,
} from '../data/siteData';
import {
  pickCountryName,
  pickExpLabel,
  pickReligionLabel,
  pickRoleLabel,
  pickStatusLabel,
} from '../data/bnContent';
import {
  getCandidateLocalized,
  PDF_DOSSIER_LABELS,
} from '../data/bnCandidateContent';
import { getCandidateMedia } from '../data/candidateMedia';
import { UI_COPY } from '../data/i18n';
import { buildCandidateShareUrl } from '../lib/videoUtils';
import {
  canNativeSharePdf,
  exportSheetToPdf,
  generateSheetPdfFile,
} from '../lib/cvPdfGenerator';
import {
  getCandidateResumeData,
  localizeProficiency,
} from '../data/resumeDefaults';
import { OfficialResumeSheet } from './OfficialResumeSheet';
import { FlagIcon } from './FlagIcon';

const LANG_OPTIONS: { code: LangCode; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'ar', label: 'العربية' },
  { code: 'bn', label: 'বাংলা' },
];

const MODAL_ACTION_COPY: Record<
  LangCode,
  {
    langLabel: string;
    downloadPdf: string;
    generatingPdf: string;
    pdfSaved: string;
    pdfError: string;
    saveShortlist: string;
    removeShortlist: string;
    closeModal: string;
    emailInquiry: string;
    printBtnTitle: string;
    passportLabel: string;
    sharePdfWa: string;
    preparingWaPdf: string;
    sharedWaSuccess: string;
    waFallbackNote: string;
    openWaNow: string;
    fullSheetToggle: string;
    summaryViewToggle: string;
  }
> = {
  en: {
    langLabel: 'Language / PDF',
    downloadPdf: 'Download PDF',
    generatingPdf: 'Generating PDF...',
    pdfSaved: 'PDF downloaded!',
    pdfError: 'Could not generate PDF. Please try again.',
    saveShortlist: 'Save to shortlist',
    removeShortlist: 'Remove from shortlist',
    closeModal: 'Close modal',
    emailInquiry: 'Email inquiry',
    printBtnTitle: 'Download printable A4 PDF (Full Official Format)',
    passportLabel: 'Passport Valid Until',
    sharePdfWa: 'Share PDF via WhatsApp',
    preparingWaPdf: 'Preparing PDF...',
    sharedWaSuccess: 'PDF ready to send!',
    waFallbackNote:
      'Your device browser does not support automatic PDF attachment. The PDF has been downloaded — open WhatsApp below and attach the saved file.',
    openWaNow: 'Open WhatsApp',
    fullSheetToggle: 'Full CV Sheet',
    summaryViewToggle: 'Compact View',
  },
  ar: {
    langLabel: 'اللغة / PDF',
    downloadPdf: 'تحميل PDF',
    generatingPdf: 'جارٍ تجهيز PDF...',
    pdfSaved: 'تم تحميل PDF بنجاح!',
    pdfError: 'تعذر إنشاء ملف PDF. يرجى المحاولة مرة أخرى.',
    saveShortlist: 'إضافة إلى القائمة المختارة',
    removeShortlist: 'إزالة من القائمة المختارة',
    closeModal: 'إغلاق النافذة',
    emailInquiry: 'استفسار عبر البريد',
    printBtnTitle: 'تحميل ملف PDF الرسمي للطباعة',
    passportLabel: 'صلاحية الجواز',
    sharePdfWa: 'مشاركة PDF عبر واتساب',
    preparingWaPdf: 'جارٍ تجهيز الملف...',
    sharedWaSuccess: 'ملف PDF جاهز للإرسال!',
    waFallbackNote:
      'المتصفح الحالي لا يدعم إرفاق PDF تلقائياً. تم تحميل الملف على جهازك — اضغط فتح واتساب أدناه وأرفق الملف المحفوظ.',
    openWaNow: 'فتح واتساب',
    fullSheetToggle: 'معاينة كاملة',
    summaryViewToggle: 'عرض مبسط',
  },
  bn: {
    langLabel: 'ভাষা / PDF',
    downloadPdf: 'PDF ডাউনলোড',
    generatingPdf: 'PDF তৈরি হচ্ছে...',
    pdfSaved: 'PDF ডাউনলোড হয়েছে!',
    pdfError: 'PDF তৈরি করা যায়নি। আবার চেষ্টা করুন।',
    saveShortlist: 'শর্টলিস্টে সেভ করুন',
    removeShortlist: 'শর্টলিস্ট থেকে সরান',
    closeModal: 'বন্ধ করুন',
    emailInquiry: 'ইমেইল করুন',
    printBtnTitle: 'পূর্ণ অফিসিয়াল ফরম্যাটে A4 PDF ডাউনলোড করুন',
    passportLabel: 'পাসপোর্টের মেয়াদ',
    sharePdfWa: 'হোয়াটসঅ্যাপে PDF শেয়ার',
    preparingWaPdf: 'PDF প্রস্তুত হচ্ছে...',
    sharedWaSuccess: 'PDF পাঠানোর জন্য প্রস্তুত!',
    waFallbackNote:
      'এই ব্রাউজারে অটোমেটিক PDF অ্যাটাচমেন্ট সমর্থিত নয়। PDF ফাইলটি ডাউনলোড করা হয়েছে—নিচের বাটনে ক্লিক করে হোয়াটসঅ্যাপ খুলে ফাইলটি সংযুক্ত করে পাঠান।',
    openWaNow: 'হোয়াটসঅ্যাপ খুলুন',
    fullSheetToggle: 'পূর্ণ সিভি ভিউ',
    summaryViewToggle: 'সংক্ষিপ্ত ভিউ',
  },
};

interface CvModalProps {
  candidate: CandidateCV | null;
  lang: LangCode;
  isShortlisted: boolean;
  onChangeLang: (lang: LangCode) => void;
  onClose: () => void;
  onToggleShortlist: (code: string) => void;
  onRequestCandidate: (candidate: CandidateCV) => void;
  onOpenVideo: (candidate: CandidateCV) => void;
  onOpenBag?: () => void;
}

export function CvModal({
  candidate,
  lang,
  isShortlisted,
  onChangeLang,
  onClose,
  onToggleShortlist,
  onRequestCandidate,
  onOpenVideo,
  onOpenBag,
}: CvModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [pdfStatus, setPdfStatus] = useState<'idle' | 'generating' | 'done' | 'error'>('idle');
  const [waShareStatus, setWaShareStatus] = useState<'idle' | 'preparing' | 'shared' | 'fallback' | 'error'>('idle');
  const [lastPdfFileName, setLastPdfFileName] = useState('');
  const [showFullSheet, setShowFullSheet] = useState(false);
  const [photoLightbox, setPhotoLightbox] = useState<'passport' | 'fullbody' | null>(null);
  const [sheetScale, setSheetScale] = useState(1);
  const [sheetHeight, setSheetHeight] = useState(1120);
  const scrollAreaRef = useRef<HTMLDivElement | null>(null);
  const sheetStageRef = useRef<HTMLDivElement | null>(null);
  const sheetMeasureRef = useRef<HTMLDivElement | null>(null);
  const printSheetRef = useRef<HTMLDivElement | null>(null);
  const statusTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setShowFullSheet(false);
    setPhotoLightbox(null);
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = 0;
    }
  }, [candidate?.id]);

  useEffect(() => {
    if (!showFullSheet) return;
    const updateScale = () => {
      const stage = sheetStageRef.current;
      const inner = sheetMeasureRef.current;
      if (!stage || !inner) return;
      const availableW = Math.max(240, stage.clientWidth - 4);
      const nextScale = Math.min(1, availableW / 794);
      setSheetScale(nextScale);
      setSheetHeight(Math.ceil((inner.scrollHeight || 1122) * nextScale));
    };
    updateScale();
    const raf = window.requestAnimationFrame(updateScale);
    const timer = window.setTimeout(updateScale, 150);
    window.addEventListener('resize', updateScale, { passive: true });
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      window.removeEventListener('resize', updateScale);
    };
  }, [showFullSheet, lang, qrDataUrl, candidate?.id]);

  const shareUrl = candidate
    ? buildCandidateShareUrl(candidate.country, candidate.code)
    : '';

  useEffect(() => {
    setCopiedLink(false);
    setPdfStatus('idle');
    setWaShareStatus('idle');
    setLastPdfFileName('');
    if (statusTimerRef.current) {
      window.clearTimeout(statusTimerRef.current);
      statusTimerRef.current = null;
    }
    if (!candidate || !shareUrl) {
      setQrDataUrl('');
      return;
    }
    let active = true;
    QRCode.toDataURL(shareUrl, {
      width: 160,
      margin: 1,
      color: { dark: '#002060', light: '#ffffff' },
    })
      .then((dataUrl) => {
        if (active) setQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [candidate, shareUrl]);

  useEffect(() => {
    if (!candidate) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (photoLightbox) {
          setPhotoLightbox(null);
        } else {
          onClose();
        }
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [candidate, onClose, photoLightbox]);

  useEffect(() => {
    return () => {
      if (statusTimerRef.current) window.clearTimeout(statusTimerRef.current);
    };
  }, []);

  if (!candidate) return null;

  const t = UI_COPY[lang];
  const ac = MODAL_ACTION_COPY[lang];
  const country = COUNTRIES[candidate.country];
  const fallbackMedia = getCandidateMedia(candidate.id);
  const photoUrl = candidate.photoUrl || fallbackMedia.photoUrl;
  const fullBodyPhotoUrl = candidate.fullBodyPhotoUrl || fallbackMedia.fullBodyPhotoUrl || '';
  const hasDistinctFullBody = Boolean(fullBodyPhotoUrl && fullBodyPhotoUrl !== photoUrl);
  const videoDuration = candidate.videoDuration || fallbackMedia.videoDuration;
  const isAr = lang === 'ar';
  const isBn = lang === 'bn';

  const loc = getCandidateLocalized(candidate, lang);
  const roleText = pickRoleLabel(candidate.role, lang);
  const statusText = pickStatusLabel(candidate.status, lang);
  const expText = pickExpLabel(candidate.experienceLevel, lang);
  const religionText = pickReligionLabel(candidate.religion, lang);
  const countryName = pickCountryName(candidate.country, lang);
  const pdfLabels = PDF_DOSSIER_LABELS[lang];
  const resumeMeta = getCandidateResumeData(candidate, lang);
  const gamcaLabel =
    candidate.gamcaStatus === 'Cleared' ? pdfLabels.gamcaCleared : pdfLabels.gamcaScheduled;
  const bmetLabel =
    candidate.bmetStatus === 'Approved' ? pdfLabels.bmetApproved : pdfLabels.bmetQueue;
  const activeLangOption = LANG_OPTIONS.find((o) => o.code === lang)?.label ?? 'EN';

  const waMessage = encodeURIComponent(
    isAr
      ? `مرحباً سيف تراك ترافلز، أود الاستفسار عن المرشحة ${loc.name} (${candidate.code}) لوظيفة ${roleText} في ${country.nameAr}.`
      : isBn
        ? `হ্যালো সেফ ট্র্যাক ট্রাভেলস, আমি ${countryName}-এর জন্য প্রার্থী ${loc.name} (${candidate.code}) — ${roleText} সম্পর্কে জানতে চাই।`
        : `Hello Safe Track Travels, I would like to inquire about candidate ${candidate.name} (${candidate.code}) — ${candidate.role} for ${country.name}.`
  );
  const mailSubject = encodeURIComponent(`CV Inquiry: ${candidate.code} (${country.name})`);
  const mailBody = encodeURIComponent(
    `Hello Safe Track Travels,\n\nI would like to request full documents and schedule an interview for:\nCandidate: ${candidate.name}\nCV Code: ${candidate.code}\nRole: ${candidate.role}\nCountry: ${country.name}\n\nThank you.`
  );

  const waShareMessage =
    isAr
      ? `سيرة ذاتية رسمية — سيف تراك ترافلز\nالاسم: ${loc.name} (${candidate.code})\nالوظيفة: ${roleText} | ${countryName}\nالخبرة: ${loc.experienceYears} · الراتب: ${loc.salaryExpectation}\nالرابط المباشر: ${shareUrl}`
      : isBn
        ? `অফিসিয়াল সিভি ডসিয়ার — সেফ ট্র্যাক ট্রাভেলস\nনাম: ${loc.name} (${candidate.code})\nপদবী: ${roleText} | ${countryName}\nঅভিজ্ঞতা: ${loc.experienceYears} · বেতন: ${loc.salaryExpectation}\nসরাসরি লিংক: ${shareUrl}`
        : `Official CV Dossier — Safe Track Travels\nCandidate: ${candidate.name} (${candidate.code})\nRole: ${candidate.role} | ${country.name}\nExperience: ${candidate.experienceYears} · Salary: ${candidate.salaryExpectation}\nLive Profile: ${shareUrl}`;

  const waShareHref = `https://api.whatsapp.com/send?phone=${country.whatsapp}&text=${encodeURIComponent(waShareMessage)}`;

  const handleDownloadPdf = async () => {
    const node = printSheetRef.current;
    if (!node || pdfStatus === 'generating' || waShareStatus === 'preparing') return;
    if (statusTimerRef.current) {
      window.clearTimeout(statusTimerRef.current);
      statusTimerRef.current = null;
    }
    setPdfStatus('generating');
    try {
      await exportSheetToPdf(node, `SafeTrack-${candidate.code}-${lang}.pdf`);
      setPdfStatus('done');
      statusTimerRef.current = window.setTimeout(() => setPdfStatus('idle'), 3200);
    } catch {
      setPdfStatus('error');
      statusTimerRef.current = window.setTimeout(() => setPdfStatus('idle'), 4500);
    }
  };

  const handleSharePdfWhatsApp = async () => {
    const node = printSheetRef.current;
    if (!node || waShareStatus === 'preparing' || pdfStatus === 'generating') return;
    if (statusTimerRef.current) {
      window.clearTimeout(statusTimerRef.current);
      statusTimerRef.current = null;
    }
    setWaShareStatus('preparing');
    try {
      const { pdf, file, safeFileName } = await generateSheetPdfFile(
        node,
        `SafeTrack-${candidate.code}-${lang}.pdf`
      );
      setLastPdfFileName(safeFileName);

      if (canNativeSharePdf(file)) {
        try {
          await navigator.share({
            title: `${loc.name} (${candidate.code}) — Safe Track Travels`,
            text: waShareMessage,
            files: [file],
          });
          setWaShareStatus('shared');
          statusTimerRef.current = window.setTimeout(() => setWaShareStatus('idle'), 3200);
          return;
        } catch (err) {
          // User canceled share sheet — return quietly
          if (err instanceof DOMException && err.name === 'AbortError') {
            setWaShareStatus('idle');
            return;
          }
          // Fall through to download + WhatsApp handoff if share call fails
        }
      }

      // Reliable fallback for desktop & embedded iframes: download PDF and offer 1-tap WhatsApp link
      pdf.save(safeFileName);
      setWaShareStatus('fallback');
    } catch {
      setWaShareStatus('error');
      statusTimerRef.current = window.setTimeout(() => setWaShareStatus('idle'), 4500);
    }
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // Clipboard API unavailable in restricted iframe
    }
  };

  const modalFontStyle = isAr
    ? 'font-[family-name:var(--font-sans-ar)]'
    : isBn
      ? 'font-[family-name:var(--font-sans-bn)]'
      : '';

  return (
    <>
      {/* Full-View Responsive CV Modal (100dvh fluid sheet on mobile, crisp max-w-2xl dialog on desktop) */}
      <div
        className="animate-backdrop-in fixed inset-0 z-50 flex items-stretch justify-center bg-navy-950/75 p-0 backdrop-blur-[3px] sm:items-center sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cv-modal-title"
        dir={isAr ? 'rtl' : 'ltr'}
        onClick={onClose}
      >
        <div
          className={`animate-modal-in relative flex h-[100dvh] w-full flex-col overflow-hidden bg-white shadow-2xl sm:h-auto sm:max-h-[92vh] sm:max-w-2xl sm:rounded-xl sm:border sm:border-champagne-400/25 ${modalFontStyle}`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Compact Sticky Midnight Navy Top Bar — ensures Close & Bookmark are ALWAYS visible on mobile */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-champagne-400/25 bg-gradient-to-r from-[#050f24] via-navy-900 to-[#0d224c] px-4 py-3 text-white sm:px-6">
            <div className="flex min-w-0 items-center gap-2 text-xs tabular-nums">
              <FlagIcon code={candidate.country} className="h-3.5 w-5 shrink-0" />
              <span className="shrink-0 font-semibold text-champagne-300" dir="ltr">
                {candidate.code}
              </span>
              <span className="text-white/40" aria-hidden="true">·</span>
              <span className="truncate font-medium text-white/90">{loc.name}</span>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowFullSheet((prev) => !prev)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  showFullSheet
                    ? 'border-champagne-400 bg-champagne-400 text-navy-950'
                    : 'border-champagne-400/35 bg-white/[0.08] text-champagne-300 hover:bg-white/[0.15]'
                }`}
              >
                {showFullSheet ? (
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{showFullSheet ? ac.summaryViewToggle : ac.fullSheetToggle}</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleShortlist(candidate.code)}
                aria-label={isShortlisted ? ac.removeShortlist : ac.saveShortlist}
                title={isShortlisted ? ac.removeShortlist : ac.saveShortlist}
                className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                  isShortlisted
                    ? 'border-champagne-400 bg-champagne-400/20 text-champagne-300'
                    : 'border-white/20 bg-white/[0.06] text-white/85 hover:bg-white/[0.14]'
                }`}
              >
                <Bookmark className="h-4 w-4" fill={isShortlisted ? 'currentColor' : 'none'} />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label={ac.closeModal}
                title={ac.closeModal}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-champagne-400/35 bg-white/[0.08] text-white transition-colors hover:bg-white/[0.16]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Single Smooth Scrollable Content Area (min-h-0 guarantees top of photo is never clipped!) */}
          <div ref={scrollAreaRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {/* Candidate Hero Header */}
            <div className="border-b border-hairline bg-ivory px-4 py-5 sm:px-8 sm:py-6">
              <div className="flex flex-wrap items-start gap-4 sm:flex-nowrap">
                {/* Clickable Passport + Full-Body Photo Thumbnails (opens full uncropped lightbox!) */}
                <div className="flex shrink-0 items-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPhotoLightbox('passport')}
                    aria-label={
                      isAr
                        ? 'عرض صورة الجواز كاملة'
                        : isBn
                          ? 'পাসপোর্ট ছবি ফুল ভিউ করুন'
                          : 'View full passport photo'
                    }
                    title={
                      isAr
                        ? 'اضغط لعرض الصورة كاملة'
                        : isBn
                          ? 'ফুল ছবি দেখতে ক্লিক করুন'
                          : 'Click to view full photo'
                    }
                    className="group relative h-[104px] w-20 shrink-0 overflow-hidden rounded-xl border-2 border-champagne-400/80 bg-white p-0.5 shadow-sm transition-transform hover:scale-[1.03] sm:h-[116px] sm:w-[92px]"
                  >
                    <img
                      src={photoUrl}
                      alt={loc.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full rounded-[8px] bg-[#f4f6f9] object-contain object-center"
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-navy-950/75 py-0.5 text-center text-[9px] font-semibold text-champagne-300">
                      {isAr ? 'جواز' : isBn ? 'পাসপোর্ট' : 'Passport'}
                    </span>
                    <span className="absolute right-1 top-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-navy-950/70 text-champagne-300 opacity-85 group-hover:opacity-100">
                      <Maximize2 className="h-2.5 w-2.5" aria-hidden="true" />
                    </span>
                  </button>

                  {hasDistinctFullBody && (
                    <button
                      type="button"
                      onClick={() => setPhotoLightbox('fullbody')}
                      aria-label={
                        isAr
                          ? 'عرض الصورة الكاملة'
                          : isBn
                            ? 'ফুল বডি ছবি দেখুন'
                            : 'View full body photo'
                      }
                      title={
                        isAr
                          ? 'اضغط لعرض الصورة الكاملة'
                          : isBn
                            ? 'ফুল বডি ছবি দেখতে ক্লিক করুন'
                            : 'Click to view full body photo'
                      }
                      className="group relative h-[104px] w-20 shrink-0 overflow-hidden rounded-xl border-2 border-emerald-600/60 bg-white p-0.5 shadow-sm transition-transform hover:scale-[1.03] sm:h-[116px] sm:w-[92px]"
                    >
                      <img
                        src={fullBodyPhotoUrl}
                        alt={`${loc.name} — Full Photo`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full rounded-[8px] bg-[#f4f6f9] object-contain object-center"
                      />
                      <span className="absolute inset-x-0 bottom-0 bg-emerald-900/80 py-0.5 text-center text-[9px] font-semibold text-white">
                        {isAr ? 'كاملة' : isBn ? 'ফুল ছবি' : 'Full Photo'}
                      </span>
                      <span className="absolute right-1 top-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-emerald-900/75 text-white opacity-85 group-hover:opacity-100">
                        <Maximize2 className="h-2.5 w-2.5" aria-hidden="true" />
                      </span>
                    </button>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted sm:text-xs">
                    <span>{countryName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-navy-900">{statusText}</span>
                  </div>
                  <h3
                    id="cv-modal-title"
                    className="mt-0.5 text-xl font-semibold leading-tight text-navy-900 sm:text-3xl"
                  >
                    {loc.name}
                  </h3>
                  <p className="text-xs text-muted sm:text-sm">
                    {roleText} · {expText}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onOpenVideo(candidate)}
                      className="btn-sheen inline-flex min-h-[38px] items-center gap-2 rounded-lg bg-gradient-to-r from-[#b91c1c] via-[#dc2626] to-[#991b1b] px-4 py-1.5 text-xs font-bold tracking-wide text-white shadow-[0_8px_20px_-8px_rgba(185,28,28,0.65)] transition-transform hover:scale-[1.02] hover:opacity-95 active:scale-[0.98]"
                    >
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20">
                        <Play className="ms-0.5 h-3 w-3 fill-current" aria-hidden="true" />
                      </span>
                      <span>{t.watchVideoIntro}</span>
                      <span
                        dir="ltr"
                        className="rounded-full bg-black/25 px-2 py-0.5 text-[10.5px] font-semibold tabular-nums"
                      >
                        {videoDuration}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopyShareLink()}
                      className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                        copiedLink
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                          : 'border-hairline bg-white text-navy-900 hover:border-emerald-600/50 hover:text-emerald-700'
                      }`}
                    >
                      {copiedLink ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t.linkCopied}</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t.copyShareLink}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Language Switcher & PDF Actions Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-cream/70 px-4 py-2.5 sm:px-8">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-navy-900">{ac.langLabel}:</span>
                <div
                  className="inline-flex rounded-md border border-hairline bg-white p-0.5"
                  role="group"
                  aria-label={ac.langLabel}
                >
                  {LANG_OPTIONS.map((opt) => (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => onChangeLang(opt.code)}
                      aria-pressed={lang === opt.code}
                      className={`rounded px-2 py-1 text-xs font-semibold transition-colors sm:px-2.5 ${
                        lang === opt.code
                          ? 'bg-navy-900 text-white'
                          : 'text-navy-900 hover:bg-ivory'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleSharePdfWhatsApp()}
                  disabled={waShareStatus === 'preparing' || pdfStatus === 'generating'}
                  className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold transition-colors disabled:opacity-70 sm:px-3 ${
                    waShareStatus === 'shared'
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                      : waShareStatus === 'error'
                        ? 'border-rose-300 bg-rose-50 text-rose-800'
                        : 'border-[#128C7E]/40 bg-[#128C7E] text-white hover:bg-[#0e7468]'
                  }`}
                >
                  {waShareStatus === 'preparing' ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      <span>{ac.preparingWaPdf}</span>
                    </>
                  ) : waShareStatus === 'shared' ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{ac.sharedWaSuccess}</span>
                    </>
                  ) : waShareStatus === 'error' ? (
                    <>
                      <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{ac.pdfError}</span>
                    </>
                  ) : (
                    <>
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {ac.sharePdfWa} ({activeLangOption})
                      </span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => void handleDownloadPdf()}
                  disabled={pdfStatus === 'generating' || waShareStatus === 'preparing'}
                  className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold transition-colors disabled:opacity-70 sm:px-3 ${
                    pdfStatus === 'done'
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                      : pdfStatus === 'error'
                        ? 'border-rose-300 bg-rose-50 text-rose-800'
                        : 'border-navy-900/25 bg-white text-navy-900 hover:border-navy-900 hover:bg-ivory'
                  }`}
                >
                  {pdfStatus === 'generating' ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-champagne-600" aria-hidden="true" />
                      <span>{ac.generatingPdf}</span>
                    </>
                  ) : pdfStatus === 'done' ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{ac.pdfSaved}</span>
                    </>
                  ) : pdfStatus === 'error' ? (
                    <>
                      <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{ac.pdfError}</span>
                    </>
                  ) : (
                    <>
                      <Download className="h-3.5 w-3.5 text-champagne-600" aria-hidden="true" />
                      <span>
                        {ac.downloadPdf} ({activeLangOption})
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {waShareStatus === 'fallback' && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-950 sm:px-8">
                <p className="flex-1 leading-relaxed">
                  {ac.waFallbackNote}{' '}
                  {lastPdfFileName && (
                    <strong dir="ltr" className="font-semibold">
                      ({lastPdfFileName})
                    </strong>
                  )}
                </p>
                <div className="flex shrink-0 items-center gap-2">
                  <a
                    href={waShareHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md bg-[#128C7E] px-3 py-1 font-semibold text-white transition-colors hover:bg-[#0e7468] whitespace-nowrap"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{ac.openWaNow}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setWaShareStatus('idle')}
                    aria-label={ac.closeModal}
                    className="rounded p-1 text-emerald-900/70 hover:bg-emerald-100 hover:text-emerald-950"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {/* Toggle between Responsive Full Official A4 Preview and Clean Structured CV View */}
            {showFullSheet ? (
              <div className="bg-cream px-3 py-4 sm:px-6 sm:py-5">
                <div
                  ref={sheetStageRef}
                  className="mx-auto w-full overflow-hidden rounded-lg border border-hairline bg-white shadow-md"
                  style={{ height: `${sheetHeight}px` }}
                >
                  <div
                    ref={sheetMeasureRef}
                    style={{
                      width: '794px',
                      transform: `scale(${sheetScale})`,
                      transformOrigin: isAr ? 'top right' : 'top left',
                    }}
                  >
                    <OfficialResumeSheet
                      candidate={candidate}
                      lang={lang}
                      qrDataUrl={qrDataUrl}
                      compactForPrint
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="px-4 py-5 sm:px-8 sm:py-6">
            <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-hairline pb-4 text-sm">
              <span className="inline-flex items-center gap-2 font-medium text-navy-900">
                <ShieldCheck className="h-4 w-4 text-champagne-600" aria-hidden="true" />
                {t.modalGamca}: {gamcaLabel}
              </span>
              <span className="inline-flex items-center gap-2 font-medium text-navy-900">
                <Check className="h-4 w-4 text-champagne-600" aria-hidden="true" />
                {t.modalBmet}: {bmetLabel}
              </span>
              <span className="text-muted tabular-nums">
                {ac.passportLabel}:{' '}
                <span dir="ltr">{candidate.passportValidUntil}</span>
              </span>
            </div>

            <p className="mb-6 text-[15px] leading-relaxed text-ink/90">
              {loc.summary}
            </p>

            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-y border-hairline py-5 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs text-muted">{t.modalAge}</dt>
                <dd className="mt-0.5 font-medium text-navy-900 tabular-nums">
                  {loc.ageText} {t.yearsWord}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">{t.modalReligion}</dt>
                <dd className="mt-0.5 font-medium text-navy-900">{religionText}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">{t.modalMarital}</dt>
                <dd className="mt-0.5 font-medium text-navy-900">{loc.maritalStatus}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">{t.modalEducation}</dt>
                <dd className="mt-0.5 font-medium text-navy-900">{loc.education}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">{t.modalPriorExp}</dt>
                <dd className="mt-0.5 font-medium text-navy-900">
                  {loc.experienceYears} · {loc.priorCountry}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">{t.modalSalary}</dt>
                <dd className="mt-0.5 font-medium text-navy-900 tabular-nums">
                  {loc.salaryExpectation}
                </dd>
              </div>
            </dl>

            {/* Detailed Previous Work Experience Breakdown (Country + Years per entry) */}
            {((candidate.employmentExperiences && candidate.employmentExperiences.length > 0) ||
              (candidate.experienceLevel === 'Experienced' && loc.priorCountry)) && (
              <div className="mt-6 rounded-xl border border-emerald-700/20 bg-gradient-to-br from-emerald-50/70 to-ivory p-4">
                <h4 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-900">
                  <BriefcaseBusiness className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                  <span>
                    {isAr
                      ? 'تفاصيل الخبرات السابقة حسب الدولة'
                      : isBn
                        ? 'পূর্ববর্তী কাজের অভিজ্ঞতা (দেশ ও সময়কাল)'
                        : 'Previous Work Experience (By Country)'}
                  </span>
                </h4>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(candidate.employmentExperiences && candidate.employmentExperiences.length > 0
                    ? candidate.employmentExperiences
                    : [
                        {
                          country: loc.priorCountry,
                          position: roleText,
                          duration: loc.experienceYears,
                        },
                      ]
                  ).map((exp, idx) => (
                    <div
                      key={`${exp.country}-${exp.duration}-${idx}`}
                      className="flex items-center justify-between gap-3 rounded-lg border border-hairline bg-white px-3 py-2.5 shadow-sm"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-navy-900">
                          {idx + 1}. {exp.country}
                        </div>
                        {exp.position && (
                          <div className="truncate text-[11px] text-muted">{exp.position}</div>
                        )}
                      </div>
                      {exp.duration && (
                        <span className="shrink-0 rounded-full border border-champagne-400/50 bg-champagne-300/25 px-2.5 py-0.5 text-[11px] font-bold text-navy-900 tabular-nums whitespace-nowrap">
                          {exp.duration}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <h4 className="mb-2 text-xs font-semibold tracking-wide text-muted">
                  {t.modalSkills}
                </h4>
                <ul className="space-y-1.5 text-sm text-ink">
                  {loc.skills.map((skill) => (
                    <li key={skill} className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 shrink-0 text-champagne-600" aria-hidden="true" />
                      <span>{skill}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="mb-2 text-xs font-semibold tracking-wide text-muted">
                  {t.modalLanguages}
                </h4>
                <div className="mb-3 flex flex-wrap gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold ${
                      resumeMeta.arabicLevel === 'NO'
                        ? 'border-rose-200 bg-rose-50 text-rose-700'
                        : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    }`}
                  >
                    <span>{isAr ? 'العربية:' : isBn ? 'আরবি:' : 'Arabic:'}</span>
                    <span>{localizeProficiency(resumeMeta.arabicLevel, lang)}</span>
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold ${
                      resumeMeta.englishLevel === 'NO'
                        ? 'border-rose-200 bg-rose-50 text-rose-700'
                        : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    }`}
                  >
                    <span>{isAr ? 'الإنجليزية:' : isBn ? 'ইংরেজি:' : 'English:'}</span>
                    <span>{localizeProficiency(resumeMeta.englishLevel, lang)}</span>
                  </span>
                </div>
                <ul className="space-y-1.5 text-sm text-ink">
                  {loc.languages.map((language) => (
                    <li key={language} className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 shrink-0 text-champagne-600" aria-hidden="true" />
                      <span>{language}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-xs text-muted tabular-nums">
                  {t.modalContract}: {loc.contractPeriod}
                </p>
              </div>
            </div>
            </div>
            )}
          </div>

          {/* Compact Sticky Action Footer */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-hairline bg-ivory px-4 py-3 sm:px-8 sm:py-3.5">
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <a
                href={`https://api.whatsapp.com/send?phone=${country.whatsapp}&text=${waMessage}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#128C7E] px-3 py-2 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-95 whitespace-nowrap sm:px-4 sm:text-sm"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">{t.modalWhatsapp}</span>
                <span className="sm:hidden">WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() => void handleDownloadPdf()}
                disabled={pdfStatus === 'generating'}
                aria-label={ac.printBtnTitle}
                title={ac.printBtnTitle}
                className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-lg border border-hairline bg-white text-navy-900 transition-colors hover:border-navy-900 hover:bg-cream disabled:opacity-60"
              >
                {pdfStatus === 'generating' ? (
                  <Loader2 className="h-4 w-4 animate-spin text-champagne-600" aria-hidden="true" />
                ) : pdfStatus === 'done' ? (
                  <Check className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                ) : (
                  <Printer className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
              <a
                href={`mailto:${country.email}?subject=${mailSubject}&body=${mailBody}`}
                aria-label={ac.emailInquiry}
                title={ac.emailInquiry}
                className="hidden h-[40px] w-[40px] items-center justify-center rounded-lg border border-hairline bg-white text-navy-900 transition-colors hover:border-navy-900 hover:bg-cream sm:inline-flex"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
            <button
              type="button"
              onClick={() => {
                if (isShortlisted) {
                  if (onOpenBag) onOpenBag();
                  else onRequestCandidate(candidate);
                } else {
                  onToggleShortlist(candidate.code);
                }
              }}
              className={`btn-sheen inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-all whitespace-nowrap sm:flex-initial sm:px-6 sm:text-sm ${
                isShortlisted
                  ? 'bg-gradient-to-b from-champagne-300 via-champagne-400 to-champagne-500 text-navy-950 shadow-sm hover:opacity-95'
                  : 'bg-navy-900 text-white hover:bg-navy-800'
              }`}
            >
              {isShortlisted ? (
                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <BriefcaseBusiness className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>
                {isShortlisted
                  ? isAr
                    ? 'في القائمة · عرض'
                    : isBn
                      ? 'ব্যাগে আছে · দেখুন'
                      : 'In Bag · View Bag'
                  : isAr
                    ? 'أضف إلى قائمة الاختيار'
                    : isBn
                      ? 'ব্যাগে যোগ করুন'
                      : 'Select & Add to Bag'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Full-Screen Uncropped Photo Lightbox Viewer */}
      {photoLightbox && (
        <div
          className="animate-backdrop-in fixed inset-0 z-[70] flex flex-col items-center justify-between bg-navy-950/92 p-4 backdrop-blur-md sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={isAr ? 'عرض الصورة كاملة' : isBn ? 'ফুল ছবি ভিউ' : 'Full Photo View'}
          onClick={() => setPhotoLightbox(null)}
        >
          <div
            className="flex w-full max-w-4xl items-center justify-between gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPhotoLightbox('passport')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  photoLightbox === 'passport'
                    ? 'bg-champagne-400 text-navy-950'
                    : 'border border-white/25 bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {isAr ? 'صورة الجواز' : isBn ? 'পাসপোর্ট ছবি' : 'Passport Photo'}
              </button>
              {hasDistinctFullBody && (
                <button
                  type="button"
                  onClick={() => setPhotoLightbox('fullbody')}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    photoLightbox === 'fullbody'
                      ? 'bg-emerald-500 text-white'
                      : 'border border-white/25 bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  {isAr ? 'الصورة الكاملة' : isBn ? 'ফুল ছবি' : 'Full Body Photo'}
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <a
                href={photoLightbox === 'fullbody' && hasDistinctFullBody ? fullBodyPhotoUrl : photoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 text-xs font-semibold text-white transition-colors hover:bg-white/20 whitespace-nowrap"
              >
                <span>{isAr ? 'فتح الأصل' : isBn ? 'মূল ছবি' : 'Open Full'}</span>
              </a>
              <button
                type="button"
                onClick={() => setPhotoLightbox(null)}
                aria-label={ac.closeModal}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-champagne-400/40 bg-white/10 text-white transition-colors hover:bg-white/25"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div
            className="flex min-h-0 flex-1 items-center justify-center py-4"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={photoLightbox === 'fullbody' && hasDistinctFullBody ? fullBodyPhotoUrl : photoUrl}
              alt={loc.name}
              referrerPolicy="no-referrer"
              className="max-h-[78vh] max-w-[92vw] rounded-xl border-2 border-champagne-400/50 bg-white p-1.5 object-contain shadow-2xl"
            />
          </div>

          <div className="text-center text-xs font-medium text-white/80">
            {candidate.code} · {loc.name}
          </div>
        </div>
      )}

      {/* Offscreen Full Official GCC Resume Sheet (exported ONLY when downloading PDF!) */}
      <div
        ref={printSheetRef}
        className="cv-print-sheet bg-white text-ink"
        data-pdf-lang={lang}
        lang={lang}
        dir={isAr ? 'rtl' : 'ltr'}
        aria-hidden="true"
        style={{ padding: 0 }}
      >
        <OfficialResumeSheet
          candidate={candidate}
          lang={lang}
          qrDataUrl={qrDataUrl}
          compactForPrint
        />
      </div>
    </>
  );
}
