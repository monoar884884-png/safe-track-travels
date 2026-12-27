import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  FileDown,
  Loader2,
  Mail,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import {
  HQ_OFFICE,
  type CountryCode,
  type LangCode,
  type WorkerRole,
} from '../data/siteData';
import { pickCountryName, pickRoleLabel } from '../data/bnContent';
import { UI_COPY } from '../data/i18n';
import { submitInquiry } from '../lib/firestoreService';
import { InquiryReceiptPdf, type InquiryReceiptData } from './InquiryReceiptPdf';

export type InquiryTab = 'employer' | 'b2b' | 'candidate';

interface InquirySectionProps {
  lang: LangCode;
  activeCountry: CountryCode;
  activeTab: InquiryTab;
  prefillCvCode: string;
  onChangeTab: (tab: InquiryTab) => void;
}

interface SubmittedSummary {
  tab: InquiryTab;
  referenceId?: string;
  savedToDb: boolean;
  title: string;
  bodyText: string;
  waUrl: string;
  mailUrl: string;
  userCopyMailUrl?: string;
  userEmail?: string;
  receiptData: InquiryReceiptData;
}

const ROLES: WorkerRole[] = [
  'Housemaid',
  'Nanny & Babysitter',
  'Cook & Housekeeper',
  'Elderly Caregiver',
  'General Domestic Worker',
];

export function InquirySection({
  lang,
  activeCountry,
  activeTab,
  prefillCvCode,
  onChangeTab,
}: InquirySectionProps) {
  const t = UI_COPY[lang];
  const isAr = lang === 'ar';
  const isBn = lang === 'bn';

  const pick = (en: string, ar: string, bn: string) =>
    isAr ? ar : isBn ? bn : en;

  // Employer state
  const [reqName, setReqName] = useState('');
  const [reqPhone, setReqPhone] = useState('');
  const [reqEmail, setReqEmail] = useState('');
  const [reqCountry, setReqCountry] = useState<CountryCode>(activeCountry);
  const [reqRole, setReqRole] = useState<WorkerRole>('Housemaid');
  const [reqCvCode, setReqCvCode] = useState(prefillCvCode);
  const [reqNotes, setReqNotes] = useState('');

  // B2B state
  const [b2bAgencyName, setB2bAgencyName] = useState('');
  const [b2bPhone, setB2bPhone] = useState('');
  const [b2bEmail, setB2bEmail] = useState('');
  const [b2bCountry, setB2bCountry] = useState<CountryCode | 'OTHER'>(activeCountry);
  const [b2bVolume, setB2bVolume] = useState('5-10 Workers');
  const [b2bNotes, setB2bNotes] = useState('');

  // Candidate state
  const [candName, setCandName] = useState('');
  const [candPhone, setCandPhone] = useState('');
  const [candEmail, setCandEmail] = useState('');
  const [candCountry, setCandCountry] = useState<CountryCode>(activeCountry);
  const [candRole, setCandRole] = useState<WorkerRole>('Housemaid');
  const [candExp, setCandExp] = useState('');
  const [candNotes, setCandNotes] = useState('');

  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<SubmittedSummary | null>(null);
  const [copied, setCopied] = useState(false);

  // Automatic PDF Confirmation Receipt state
  const receiptSheetRef = useRef<HTMLDivElement | null>(null);
  const autoDownloadedRefId = useRef<string | null>(null);
  const [receiptQrUrl, setReceiptQrUrl] = useState('');
  const [receiptStatus, setReceiptStatus] = useState<'idle' | 'generating' | 'done' | 'error'>('idle');

  // "I'm not a robot" verification state
  const [robotVerified, setRobotVerified] = useState(false);
  const [isVerifyingRobot, setIsVerifyingRobot] = useState(false);
  const [robotHighlightError, setRobotHighlightError] = useState(false);

  useEffect(() => {
    setRobotVerified(false);
    setIsVerifyingRobot(false);
    setRobotHighlightError(false);
  }, [activeTab]);

  const handleToggleRobot = () => {
    if (isVerifyingRobot) return;
    if (robotVerified) {
      setRobotVerified(false);
      return;
    }
    setRobotHighlightError(false);
    setErrorMsg('');
    setIsVerifyingRobot(true);
    window.setTimeout(() => {
      setIsVerifyingRobot(false);
      setRobotVerified(true);
    }, 450);
  };

  const ensureRobotVerified = () => {
    if (!robotVerified) {
      setRobotHighlightError(true);
      setErrorMsg(
        pick(
          'Please check "I\'m not a robot" to verify before submitting your request.',
          'يرجى النقر على مربع «أنا لست برنامج روبوت» قبل إرسال الطلب.',
          'অনুরোধ জমা দেওয়ার আগে অনুগ্রহ করে "আমি রোবট নই" বক্সে টিক দিন।'
        )
      );
      return false;
    }
    return true;
  };

  useEffect(() => {
    setReqCountry(activeCountry);
    setCandCountry(activeCountry);
    setB2bCountry(activeCountry);
  }, [activeCountry]);

  useEffect(() => {
    if (prefillCvCode) {
      setReqCvCode(prefillCvCode);
      setSubmitted(null);
    }
  }, [prefillCvCode]);

  const validatePhone = (phone: string) => phone.replace(/[^\d]/g, '').length >= 7;
  const validateOptionalEmail = (email: string) => {
    const trimmed = email.trim();
    if (!trimmed) return true;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
  };

  const makeLocalRef = () => {
    const now = new Date();
    const stamp = `${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
    return `ST-REQ-${stamp}-${rand}`;
  };

  const buildSummary = (
    tab: InquiryTab,
    subject: string,
    lines: string[],
    savedToDb: boolean,
    receiptInput: Omit<InquiryReceiptData, 'referenceId' | 'savedToDb' | 'submittedAt' | 'subject'>,
    referenceId?: string
  ): SubmittedSummary => {
    const bodyText = lines.join('\n');
    const resolvedRef = referenceId || makeLocalRef();
    const submittedAt = new Date().toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    const cleanUserEmail = receiptInput.email?.trim() || '';
    const receiptData: InquiryReceiptData = {
      ...receiptInput,
      email: cleanUserEmail || undefined,
      referenceId: resolvedRef,
      submittedAt,
      subject,
      savedToDb,
    };
    const fullSubject = `${subject} [${resolvedRef}]`;
    const mailBody = `${bodyText}\n\nReference No.: ${resolvedRef}\nSubmitted On: ${submittedAt}\nSafe Track Travels — Dhaka Desk (${HQ_OFFICE.phone})`;
    return {
      tab,
      referenceId: resolvedRef,
      savedToDb,
      title: subject,
      bodyText,
      waUrl: `https://api.whatsapp.com/send?phone=${HQ_OFFICE.whatsapp}&text=${encodeURIComponent(
        `${subject} (Ref: ${resolvedRef})\n\n${bodyText}`
      )}`,
      mailUrl: `mailto:${HQ_OFFICE.email}?subject=${encodeURIComponent(
        fullSubject
      )}&body=${encodeURIComponent(mailBody)}`,
      userCopyMailUrl: cleanUserEmail
        ? `mailto:${cleanUserEmail}?subject=${encodeURIComponent(
            `Confirmation Copy — ${fullSubject}`
          )}&body=${encodeURIComponent(mailBody)}`
        : undefined,
      userEmail: cleanUserEmail || undefined,
      receiptData,
    };
  };

  const downloadReceiptPdf = useCallback(async (summary: SubmittedSummary) => {
    const node = receiptSheetRef.current;
    if (!node) return;
    setReceiptStatus('generating');
    try {
      const { exportSheetToPdf } = await import('../lib/cvPdfGenerator');
      const ref = summary.receiptData.referenceId;
      await exportSheetToPdf(node, `SafeTrack-Receipt-${ref}.pdf`);
      setReceiptStatus('done');
    } catch {
      setReceiptStatus('error');
    }
  }, []);

  // Build QR code and auto-download Confirmation Receipt PDF once per submission
  useEffect(() => {
    if (!submitted) {
      setReceiptQrUrl('');
      setReceiptStatus('idle');
      return;
    }
    let cancelled = false;
    const refId = submitted.receiptData.referenceId;

    const run = async () => {
      try {
        const QRCode = (await import('qrcode')).default;
        const qrData = await QRCode.toDataURL(submitted.waUrl, {
          width: 240,
          margin: 1,
          color: { dark: '#0b1f44', light: '#FFFFFF' },
        });
        if (!cancelled) setReceiptQrUrl(qrData);
      } catch {
        if (!cancelled) setReceiptQrUrl('');
      }

      if (autoDownloadedRefId.current === refId) return;
      autoDownloadedRefId.current = refId;

      window.setTimeout(() => {
        if (!cancelled && receiptSheetRef.current) {
          void downloadReceiptPdf(submitted);
        }
      }, 280);
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [submitted, downloadReceiptPdf]);

  const handleEmployerSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!reqName.trim() || !validatePhone(reqPhone)) {
      setErrorMsg(
        pick(
          'Please enter your full name and a valid phone or WhatsApp number.',
          'يرجى إدخال الاسم الكامل ورقم هاتف أو واتساب صحيح.',
          'অনুগ্রহ করে আপনার পূর্ণ নাম এবং সঠিক ফোন বা হোয়াটসঅ্যাপ নম্বর দিন।'
        )
      );
      return;
    }
    if (!validateOptionalEmail(reqEmail)) {
      setErrorMsg(
        pick(
          'Please enter a valid email address or leave the email field empty.',
          'يرجى إدخال بريد إلكتروني صحيح أو ترك الحقل فارغاً.',
          'অনুগ্রহ করে সঠিক ইমেইল ঠিকানা দিন অথবা ঘরটি ফাঁকা রাখুন।'
        )
      );
      return;
    }
    if (!ensureRobotVerified()) return;
    setErrorMsg('');
    setIsSubmitting(true);

    const cName = pickCountryName(reqCountry, 'en');
    const cleanEmail = reqEmail.trim();
    const lines = [
      `Client Name: ${reqName.trim()}`,
      `Phone / WhatsApp: ${reqPhone.trim()}`,
      ...(cleanEmail ? [`Email: ${cleanEmail}`] : []),
      `Destination Country: ${cName}`,
      `Staff Category: ${reqRole}`,
      reqCvCode.trim()
        ? `Preferred CV Code(s): ${reqCvCode.trim()}`
        : 'Preferred CV Code: Open to recommendations',
      reqNotes.trim()
        ? `Requirements: ${reqNotes.trim()}`
        : 'Requirements: Not specified',
    ];

    const receiptPayload = {
      inquiryType: 'employer' as const,
      name: reqName.trim(),
      phone: reqPhone.trim(),
      email: cleanEmail || undefined,
      countryLabel: pickCountryName(reqCountry, lang),
      rows: [
        { label: pick('Staff Category', 'فئة العاملة', 'কর্মীর ধরন'), value: pickRoleLabel(reqRole, lang) },
        {
          label: pick('Preferred CV Code', 'رمز السيرة الذاتية', 'পছন্দের সিভি কোড'),
          value: reqCvCode.trim() || pick('Open to recommendations', 'حسب الترشيح', 'সুপারিশ অনুযায়ী'),
          ltr: Boolean(reqCvCode.trim()),
        },
      ],
      notes: reqNotes.trim(),
    };

    try {
      const refId = await submitInquiry({
        type: 'employer',
        name: reqName.trim(),
        phone: reqPhone.trim(),
        email: cleanEmail || undefined,
        country: reqCountry,
        role: reqRole,
        cvCode: reqCvCode.trim(),
        notes: reqNotes.trim(),
      });
      setSubmitted(buildSummary('employer', `Employer Consultation — ${cName}`, lines, true, receiptPayload, refId));
      setReqNotes('');
    } catch {
      setSubmitted(buildSummary('employer', `Employer Consultation — ${cName}`, lines, false, receiptPayload));
    } finally {
      setIsSubmitting(false);
      setRobotVerified(false);
    }
  };

  const handleB2bSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!b2bAgencyName.trim() || !validatePhone(b2bPhone)) {
      setErrorMsg(
        pick(
          'Please enter your agency name and a valid direct phone or WhatsApp number.',
          'يرجى إدخال اسم الوكالة ورقم تواصل صحيح.',
          'অনুগ্রহ করে এজেন্সির নাম এবং সঠিক ফোন বা হোয়াটসঅ্যাপ নম্বর দিন।'
        )
      );
      return;
    }
    if (!validateOptionalEmail(b2bEmail)) {
      setErrorMsg(
        pick(
          'Please enter a valid email address or leave the email field empty.',
          'يرجى إدخال بريد إلكتروني صحيح أو ترك الحقل فارغاً.',
          'অনুগ্রহ করে সঠিক ইমেইল ঠিকানা দিন অথবা ঘরটি ফাঁকা রাখুন।'
        )
      );
      return;
    }
    if (!ensureRobotVerified()) return;
    setErrorMsg('');
    setIsSubmitting(true);

    const cName = b2bCountry === 'OTHER' ? 'Other Country' : pickCountryName(b2bCountry, 'en');
    const cleanEmail = b2bEmail.trim();
    const lines = [
      `Agency / Company: ${b2bAgencyName.trim()}`,
      `Direct Phone / WhatsApp: ${b2bPhone.trim()}`,
      ...(cleanEmail ? [`Email: ${cleanEmail}`] : []),
      `Country of Operation: ${cName}`,
      `Monthly Requirement: ${b2bVolume}`,
      b2bNotes.trim()
        ? `Details: ${b2bNotes.trim()}`
        : 'Details: General manpower & ticketing inquiry',
    ];

    const receiptPayload = {
      inquiryType: 'b2b' as const,
      name: b2bAgencyName.trim(),
      phone: b2bPhone.trim(),
      email: cleanEmail || undefined,
      countryLabel: b2bCountry === 'OTHER' ? pick('Other Country', 'دولة أخرى', 'অন্যান্য দেশ') : pickCountryName(b2bCountry, lang),
      rows: [
        { label: pick('Estimated Monthly Requirement', 'الاحتياج الشهري', 'মাসিক চাহিদা'), value: b2bVolume },
      ],
      notes: b2bNotes.trim(),
    };

    try {
      const refId = await submitInquiry({
        type: 'b2b',
        name: b2bAgencyName.trim(),
        phone: b2bPhone.trim(),
        email: cleanEmail || undefined,
        country: b2bCountry,
        volume: b2bVolume,
        notes: b2bNotes.trim(),
      });
      setSubmitted(buildSummary('b2b', `B2B Partnership Inquiry — ${cName}`, lines, true, receiptPayload, refId));
      setB2bNotes('');
    } catch {
      setSubmitted(buildSummary('b2b', `B2B Partnership Inquiry — ${cName}`, lines, false, receiptPayload));
    } finally {
      setIsSubmitting(false);
      setRobotVerified(false);
    }
  };

  const handleCandidateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!candName.trim() || !validatePhone(candPhone)) {
      setErrorMsg(
        pick(
          'Please enter your full name and a valid phone or WhatsApp number.',
          'يرجى إدخال الاسم الكامل ورقم تواصل صحيح.',
          'অনুগ্রহ করে আপনার পূর্ণ নাম এবং সঠিক ফোন বা হোয়াটসঅ্যাপ নম্বর দিন।'
        )
      );
      return;
    }
    if (!validateOptionalEmail(candEmail)) {
      setErrorMsg(
        pick(
          'Please enter a valid email address or leave the email field empty.',
          'يرجى إدخال بريد إلكتروني صحيح أو ترك الحقل فارغاً.',
          'অনুগ্রহ করে সঠিক ইমেইল ঠিকানা দিন অথবা ঘরটি ফাঁকা রাখুন।'
        )
      );
      return;
    }
    if (!ensureRobotVerified()) return;
    setErrorMsg('');
    setIsSubmitting(true);

    const cName = pickCountryName(candCountry, 'en');
    const cleanEmail = candEmail.trim();
    const lines = [
      `Candidate Name: ${candName.trim()}`,
      `Phone / WhatsApp: ${candPhone.trim()}`,
      ...(cleanEmail ? [`Email: ${cleanEmail}`] : []),
      `Preferred Country: ${cName}`,
      `Primary Role: ${candRole}`,
      candExp.trim()
        ? `Experience: ${candExp.trim()}`
        : 'Experience: First time / Not specified',
      candNotes.trim()
        ? `Skills & Languages: ${candNotes.trim()}`
        : 'Skills & Languages: Not specified',
    ];

    const receiptPayload = {
      inquiryType: 'candidate' as const,
      name: candName.trim(),
      phone: candPhone.trim(),
      email: cleanEmail || undefined,
      countryLabel: pickCountryName(candCountry, lang),
      rows: [
        { label: pick('Primary Role', 'الوظيفة الأساسية', 'মূল কাজের বিভাগ'), value: pickRoleLabel(candRole, lang) },
        {
          label: pick('Experience', 'الخبرة السابقة', 'অভিজ্ঞতা'),
          value: candExp.trim() || pick('First time / Not specified', 'لأول مرة / غير محدد', 'প্রথমবার / উল্লেখ করা হয়নি'),
        },
      ],
      notes: candNotes.trim(),
    };

    try {
      const refId = await submitInquiry({
        type: 'candidate',
        name: candName.trim(),
        phone: candPhone.trim(),
        email: cleanEmail || undefined,
        country: candCountry,
        role: candRole,
        experience: candExp.trim(),
        notes: candNotes.trim(),
      });
      setSubmitted(buildSummary('candidate', `Candidate Application — ${cName}`, lines, true, receiptPayload, refId));
      setCandNotes('');
    } catch {
      setSubmitted(buildSummary('candidate', `Candidate Application — ${cName}`, lines, false, receiptPayload));
    } finally {
      setIsSubmitting(false);
      setRobotVerified(false);
    }
  };

  const handleCopy = async () => {
    if (!submitted) return;
    try {
      await navigator.clipboard.writeText(`${submitted.title}\n\n${submitted.bodyText}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback ignored safely
    }
  };

  const inputClass =
    'w-full min-h-[44px] rounded-lg border border-hairline bg-ivory px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-navy-900 focus:bg-white focus:outline-none';
  const labelClass = 'mb-1.5 block text-xs font-semibold text-navy-900';

  const renderRobotCheck = () => (
    <div
      className={`mt-5 flex max-w-xs items-center justify-between gap-4 rounded-lg border px-4 py-3 transition-colors ${
        robotHighlightError
          ? 'border-red-400 bg-red-50/70'
          : robotVerified
            ? 'border-emerald-600/50 bg-emerald-50/40'
            : 'border-hairline bg-ivory'
      }`}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={robotVerified}
        onClick={handleToggleRobot}
        className="flex min-h-[36px] items-center gap-3 text-start focus-visible:outline-none"
      >
        <span
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded border-2 transition-colors ${
            robotVerified
              ? 'border-emerald-600 bg-emerald-600 text-white'
              : isVerifyingRobot
                ? 'border-navy-900/40 bg-white text-navy-900'
                : 'border-muted/60 bg-white hover:border-navy-900'
          }`}
        >
          {isVerifyingRobot ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : robotVerified ? (
            <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
          ) : null}
        </span>
        <span className="text-sm font-medium text-navy-900">
          {pick("I'm not a robot", 'أنا لست برنامج روبوت', 'আমি রোবট নই')}
        </span>
      </button>
      <div className="flex shrink-0 flex-col items-center text-[10px] leading-tight text-muted">
        <ShieldCheck
          className={`h-5 w-5 ${robotVerified ? 'text-emerald-700' : 'text-navy-900/70'}`}
          aria-hidden="true"
        />
        <span className="mt-0.5 font-medium">
          {pick('Verified', 'تحقق', 'যাচাই')}
        </span>
      </div>
    </div>
  );

  return (
    <section id="request-worker" className="bg-cream py-20 sm:py-24">
      <div className="mx-auto max-w-4xl px-5 sm:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold text-navy-900 sm:text-4xl">{t.formTitle}</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-muted">{t.formSubtitle}</p>
        </div>

        {/* Interactive Triple-Tab Switcher */}
        <div
          className="mt-10 flex flex-wrap justify-center gap-1 rounded-xl border border-hairline bg-white p-1.5 sm:inline-flex sm:w-full"
          role="tablist"
          aria-label="Inquiry Type"
        >
          {(
            [
              { id: 'employer', label: t.tabEmployer },
              { id: 'b2b', label: t.tabB2b },
              { id: 'candidate', label: t.tabCandidate },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  onChangeTab(tab.id);
                  setErrorMsg('');
                  setSubmitted(null);
                }}
                className={`min-h-[42px] flex-1 rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  active ? 'bg-navy-900 text-white' : 'text-navy-900 hover:bg-ivory'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Form Surface */}
        <div className="mt-5 rounded-xl border border-hairline bg-white p-6 sm:p-9">
          {errorMsg && (
            <div
              role="alert"
              className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
            >
              {errorMsg}
            </div>
          )}

          {activeTab === 'employer' && (
            <form onSubmit={handleEmployerSubmit} noValidate>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="reqName" className={labelClass}>
                    {pick('Full Name', 'الاسم الكامل', 'পূর্ণ নাম')}
                  </label>
                  <input
                    id="reqName"
                    type="text"
                    required
                    value={reqName}
                    onChange={(e) => setReqName(e.target.value)}
                    placeholder={pick(
                      'e.g. Abdullah Al-Mansoor',
                      'مثال: عبدالله المنصور',
                      'যেমন: আব্দুল্লাহ আল-মনসুর'
                    )}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="reqPhone" className={labelClass}>
                    {pick('Phone / WhatsApp Number', 'رقم الهاتف / واتساب', 'ফোন / হোয়াটসঅ্যাপ নম্বর')}
                  </label>
                  <input
                    id="reqPhone"
                    type="tel"
                    required
                    dir="ltr"
                    value={reqPhone}
                    onChange={(e) => setReqPhone(e.target.value)}
                    placeholder="+974 / +966 / +965 / +962 ..."
                    className={`${inputClass} tabular-nums`}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="reqEmail" className={labelClass}>
                    {pick(
                      'Email Address (Optional — for confirmation copy)',
                      'البريد الإلكتروني (اختياري — لنسخة التأكيد)',
                      'ইমেইল ঠিকানা (ঐচ্ছিক — কনফার্মেশন কপির জন্য)'
                    )}
                  </label>
                  <input
                    id="reqEmail"
                    type="email"
                    dir="ltr"
                    value={reqEmail}
                    onChange={(e) => setReqEmail(e.target.value)}
                    placeholder="name@example.com"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="reqCountry" className={labelClass}>
                    {pick('Destination Country', 'الدولة المطلوبة', 'গন্তব্য দেশ')}
                  </label>
                  <select
                    id="reqCountry"
                    value={reqCountry}
                    onChange={(e) => setReqCountry(e.target.value as CountryCode)}
                    className={inputClass}
                  >
                    {(['QA', 'SA', 'KW', 'JO'] as CountryCode[]).map((code) => (
                      <option key={code} value={code}>
                        {pickCountryName(code, lang)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="reqRole" className={labelClass}>
                    {pick('Staff Category', 'فئة العاملة المطلوبة', 'কর্মীর ধরন')}
                  </label>
                  <select
                    id="reqRole"
                    value={reqRole}
                    onChange={(e) => setReqRole(e.target.value as WorkerRole)}
                    className={inputClass}
                  >
                    {ROLES.map((role) => (
                      <option key={role} value={role}>
                        {pickRoleLabel(role, lang)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="reqCvCode" className={labelClass}>
                    {pick(
                      'Preferred CV Code (Optional)',
                      'رمز السيرة الذاتية المفضلة (اختياري)',
                      'পছন্দের সিভি কোড (ঐচ্ছিক)'
                    )}
                  </label>
                  <input
                    id="reqCvCode"
                    type="text"
                    dir="ltr"
                    value={reqCvCode}
                    onChange={(e) => setReqCvCode(e.target.value)}
                    placeholder="e.g. ST-QA-101, ST-QA-103"
                    className={`${inputClass} tabular-nums`}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="reqNotes" className={labelClass}>
                    {pick(
                      'Household Requirements (Language, Cooking, Childcare, Start Date)',
                      'متطلبات المنزل (اللغة، الطبخ، رعاية الأطفال، موعد البدء)',
                      'পরিবারের চাহিদা (ভাষা, রান্না, শিশু পরিচর্যা, শুরুর সময়)'
                    )}
                  </label>
                  <textarea
                    id="reqNotes"
                    rows={3}
                    value={reqNotes}
                    onChange={(e) => setReqNotes(e.target.value)}
                    placeholder={pick(
                      'Share preferred language, family size, or target arrival date...',
                      'اذكر عدد أفراد الأسرة أو اللغة المفضلة أو موعد البدء...',
                      'পছন্দের ভাষা, পরিবারের সদস্য সংখ্যা বা সম্ভাব্য তারিখ লিখুন...'
                    )}
                    className={inputClass}
                  />
                </div>
              </div>
              {renderRobotCheck()}
              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-5 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-navy-900 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-navy-800 disabled:opacity-60"
              >
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {pick('Submit Request', 'تجهيز وإرسال الطلب', 'অনুরোধ জমা দিন')}
              </button>
            </form>
          )}

          {activeTab === 'b2b' && (
            <form onSubmit={handleB2bSubmit} noValidate>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="b2bAgencyName" className={labelClass}>
                    {pick('Agency / Company Name', 'اسم المكتب / الشركة', 'এজেন্সি / কোম্পানির নাম')}
                  </label>
                  <input
                    id="b2bAgencyName"
                    type="text"
                    required
                    value={b2bAgencyName}
                    onChange={(e) => setB2bAgencyName(e.target.value)}
                    placeholder={pick(
                      'e.g. Al-Noor Manpower Office',
                      'مثال: مكتب النور للاستقدام',
                      'যেমন: আল-নূর ম্যানপাওয়ার অফিস'
                    )}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="b2bPhone" className={labelClass}>
                    {pick('WhatsApp / Direct Phone', 'واتساب / رقم التواصل المباشر', 'হোয়াটসঅ্যাপ / সরাসরি ফোন')}
                  </label>
                  <input
                    id="b2bPhone"
                    type="tel"
                    required
                    dir="ltr"
                    value={b2bPhone}
                    onChange={(e) => setB2bPhone(e.target.value)}
                    placeholder="+974 / +966 / +965 / +962 ..."
                    className={`${inputClass} tabular-nums`}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="b2bEmail" className={labelClass}>
                    {pick(
                      'Agency Email Address (Optional — for confirmation copy)',
                      'البريد الإلكتروني للمكتب (اختياري — لنسخة التأكيد)',
                      'এজেন্সির ইমেইল ঠিকানা (ঐচ্ছিক — কনফার্মেশন কপির জন্য)'
                    )}
                  </label>
                  <input
                    id="b2bEmail"
                    type="email"
                    dir="ltr"
                    value={b2bEmail}
                    onChange={(e) => setB2bEmail(e.target.value)}
                    placeholder="partner@agency.com"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="b2bCountry" className={labelClass}>
                    {pick('Country of Operation', 'دولة العمل', 'কাজের দেশ')}
                  </label>
                  <select
                    id="b2bCountry"
                    value={b2bCountry}
                    onChange={(e) => setB2bCountry(e.target.value as CountryCode | 'OTHER')}
                    className={inputClass}
                  >
                    {(['QA', 'SA', 'KW', 'JO'] as CountryCode[]).map((code) => (
                      <option key={code} value={code}>
                        {pickCountryName(code, lang)}
                      </option>
                    ))}
                    <option value="OTHER">
                      {pick('Other Country', 'دولة أخرى', 'অন্যান্য দেশ')}
                    </option>
                  </select>
                </div>
                <div>
                  <label htmlFor="b2bVolume" className={labelClass}>
                    {pick('Estimated Monthly Requirement', 'الاحتياج الشهري المتوقع', 'মাসিক সম্ভাব্য চাহিদা')}
                  </label>
                  <select
                    id="b2bVolume"
                    value={b2bVolume}
                    onChange={(e) => setB2bVolume(e.target.value)}
                    className={inputClass}
                  >
                    <option value="5-10 Workers">
                      {pick('5–10 Workers / Month', '5–10 عاملات / شهرياً', '৫–১০ জন কর্মী / মাস')}
                    </option>
                    <option value="10-30 Workers">
                      {pick('10–30 Workers / Month', '10–30 عاملة / شهرياً', '১০–৩০ জন কর্মী / মাস')}
                    </option>
                    <option value="30+ Workers">
                      {pick('30+ Workers / Bulk Demand', 'أكثر من 30 عاملة (طلبات كبرى)', '৩০+ জন কর্মী / বাল্ক চাহিদা')}
                    </option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="b2bNotes" className={labelClass}>
                    {pick(
                      'Categories Needed (Housemaids, Visa Quota, Ticketing Support)',
                      'الفئات المطلوبة والتفاصيل (عاملات، تذاكر طيران، حصص تأشيرات)',
                      'প্রয়োজনীয় বিভাগ ও বিবরণ (হাউসমেড, ভিসা কোটা, টিকেটিং সহায়তা)'
                    )}
                  </label>
                  <textarea
                    id="b2bNotes"
                    rows={3}
                    value={b2bNotes}
                    onChange={(e) => setB2bNotes(e.target.value)}
                    placeholder={pick(
                      'Share license details, visa quota, or air ticketing partnership needs...',
                      'اذكر تفاصيل الترخيص أو حصة التأشيرات أو احتياجات حجز التذاكر...',
                      'লাইসেন্সের তথ্য, ভিসা কোটা বা এয়ার টিকেটিং প্রয়োজনের কথা লিখুন...'
                    )}
                    className={inputClass}
                  />
                </div>
              </div>
              {renderRobotCheck()}
              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-5 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-navy-900 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-navy-800 disabled:opacity-60"
              >
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {pick(
                  'Submit B2B Partnership Inquiry',
                  'إرسال طلب الشراكة B2B',
                  'বিটুবি পার্টনারশিপ অনুরোধ জমা দিন'
                )}
              </button>
            </form>
          )}

          {activeTab === 'candidate' && (
            <form onSubmit={handleCandidateSubmit} noValidate>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="candName" className={labelClass}>
                    {pick('Candidate Full Name', 'الاسم الكامل للمرشحة', 'প্রার্থীর পূর্ণ নাম')}
                  </label>
                  <input
                    id="candName"
                    type="text"
                    required
                    value={candName}
                    onChange={(e) => setCandName(e.target.value)}
                    placeholder={pick(
                      'e.g. Rahima Begum',
                      'مثال: رحيمة بيجوم',
                      'যেমন: রহিমা বেগম'
                    )}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="candPhone" className={labelClass}>
                    {pick('Phone / WhatsApp Number', 'رقم الهاتف / واتساب', 'ফোন / হোয়াটসঅ্যাপ নম্বর')}
                  </label>
                  <input
                    id="candPhone"
                    type="tel"
                    required
                    dir="ltr"
                    value={candPhone}
                    onChange={(e) => setCandPhone(e.target.value)}
                    placeholder="+880 1XXX-XXXXXX"
                    className={`${inputClass} tabular-nums`}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="candEmail" className={labelClass}>
                    {pick(
                      'Email Address (Optional — for confirmation copy)',
                      'البريد الإلكتروني (اختياري — لنسخة التأكيد)',
                      'ইমেইল ঠিকানা (ঐচ্ছিক — কনফার্মেশন কপির জন্য)'
                    )}
                  </label>
                  <input
                    id="candEmail"
                    type="email"
                    dir="ltr"
                    value={candEmail}
                    onChange={(e) => setCandEmail(e.target.value)}
                    placeholder="you@example.com"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="candCountry" className={labelClass}>
                    {pick('Preferred Work Country', 'الدولة المفضلة للعمل', 'কাজের পছন্দের দেশ')}
                  </label>
                  <select
                    id="candCountry"
                    value={candCountry}
                    onChange={(e) => setCandCountry(e.target.value as CountryCode)}
                    className={inputClass}
                  >
                    {(['QA', 'SA', 'KW', 'JO'] as CountryCode[]).map((code) => (
                      <option key={code} value={code}>
                        {pickCountryName(code, lang)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="candRole" className={labelClass}>
                    {pick('Primary Role', 'الوظيفة الأساسية', 'মূল কাজের বিভাগ')}
                  </label>
                  <select
                    id="candRole"
                    value={candRole}
                    onChange={(e) => setCandRole(e.target.value as WorkerRole)}
                    className={inputClass}
                  >
                    {ROLES.map((role) => (
                      <option key={role} value={role}>
                        {pickRoleLabel(role, lang)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="candExp" className={labelClass}>
                    {pick('Years of Experience', 'سنوات الخبرة السابقة', 'পূর্বের অভিজ্ঞতা (বছর)')}
                  </label>
                  <input
                    id="candExp"
                    type="text"
                    value={candExp}
                    onChange={(e) => setCandExp(e.target.value)}
                    placeholder={pick(
                      'e.g. 3 Years in Riyadh / First Time',
                      'مثال: 3 سنوات في الرياض / لأول مرة',
                      'যেমন: রিয়াদে ৩ বছর / প্রথমবার'
                    )}
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="candNotes" className={labelClass}>
                    {pick(
                      'Languages, Previous Gulf Experience & Skills',
                      'اللغات، الخبرات السابقة، وحالة الجواز',
                      'ভাষা, পূর্বের গাল্ফ অভিজ্ঞতা ও পাসপোর্টের অবস্থা'
                    )}
                  </label>
                  <textarea
                    id="candNotes"
                    rows={3}
                    value={candNotes}
                    onChange={(e) => setCandNotes(e.target.value)}
                    placeholder={pick(
                      'Arabic, English, cooking, infant care, passport status...',
                      'العربية، الإنجليزية، الطبخ، رعاية الأطفال، حالة جواز السفر...',
                      'আরবি, ইংরেজি, রান্না, শিশু পরিচর্যা, পাসপোর্টের মেয়াদ...'
                    )}
                    className={inputClass}
                  />
                </div>
              </div>
              {renderRobotCheck()}
              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-5 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-champagne-500 px-6 py-3 text-sm font-semibold text-navy-950 transition-colors hover:bg-champagne-400 disabled:opacity-60"
              >
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {pick(
                  'Submit Candidate Application',
                  'تقديم طلب المرشحة',
                  'প্রার্থীর আবেদন জমা দিন'
                )}
              </button>
            </form>
          )}

          {/* Confirmation & Direct Dispatch */}
          {submitted && (
            <div className="mt-6 rounded-xl border border-champagne-500/40 bg-ivory p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-navy-900" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <h3 className="font-serif-editorial text-xl font-semibold text-navy-900">
                    {submitted.savedToDb
                      ? pick(
                          'Saved & Ready for Direct Dispatch',
                          'تم حفظ الطلب وجاهز للإرسال المباشر',
                          'সংরক্ষিত হয়েছে ও সরাসরি পাঠানোর জন্য প্রস্তুত'
                        )
                      : pick(
                          'Request Ready for Direct Dispatch',
                          'الطلب جاهز للإرسال المباشر',
                          'সরাসরি পাঠানোর জন্য প্রস্তুত'
                        )}
                  </h3>
                  <p className="mt-1 text-sm text-muted">
                    {submitted.savedToDb && submitted.referenceId
                      ? pick(
                          `Recorded securely in our Dhaka desk queue (Ref: ${submitted.referenceId}). You can also send this summary straight on WhatsApp or Email.`,
                          `تم حفظ طلبك بنجاح في مكتبنا بدكا (المرجع: ${submitted.referenceId}). يمكنك أيضاً إرسال الملخص مباشرة عبر واتساب أو البريد.`,
                          `আপনার অনুরোধটি আমাদের ঢাকা ডেস্কের ডাটাবেসে সংরক্ষিত হয়েছে (রেফারেন্স: ${submitted.referenceId})। চাইলে সরাসরি হোয়াটসঅ্যাপ বা ইমেইলেও পাঠাতে পারেন।`
                        )
                      : pick(
                          'Your summary is formatted and ready to send straight to Safe Track Travels via WhatsApp (+8801819467954) or Email (info@safetracktravels.com).',
                          'تم تنسيق تفاصيل طلبك لإرسالها مباشرة إلى مكتب سيف تراك ترافلز عبر واتساب (+8801819467954) أو البريد الإلكتروني.',
                          'আপনার অনুরোধের সারসংক্ষেপ তৈরি হয়েছে। সরাসরি হোয়াটসঅ্যাপ (+8801819467954) বা ইমেইলে পাঠিয়ে দিন।'
                        )}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                    {receiptStatus === 'generating' && (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-navy-900/20 bg-white px-2.5 py-1 font-medium text-navy-900">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        {pick(
                          'Preparing your PDF receipt…',
                          'جاري تجهيز إيصال PDF…',
                          'আপনার পিডিএফ রসিদ তৈরি হচ্ছে…'
                        )}
                      </span>
                    )}
                    {receiptStatus === 'done' && (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-medium text-emerald-800">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        {pick(
                          `PDF receipt downloaded (${submitted.receiptData.referenceId})`,
                          `تم تنزيل إيصال PDF (${submitted.receiptData.referenceId})`,
                          `পিডিএফ রসিদ ডাউনলোড হয়েছে (${submitted.receiptData.referenceId})`
                        )}
                      </span>
                    )}
                    {receiptStatus === 'error' && (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 font-medium text-amber-800">
                        {pick(
                          'Auto-download was blocked. Tap "Download PDF Receipt" below.',
                          'تم حظر التنزيل التلقائي. اضغط «تنزيل إيصال PDF» أدناه.',
                          'অটো-ডাউনলোড ব্লক হয়েছে। নিচের "পিডিএফ রসিদ ডাউনলোড" বাটনে ক্লিক করুন।'
                        )}
                      </span>
                    )}
                  </div>

                  <pre className="mt-3 whitespace-pre-wrap rounded-lg border border-hairline bg-white p-3 font-sans text-xs leading-relaxed text-ink tabular-nums">
                    {submitted.bodyText}
                  </pre>
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => void downloadReceiptPdf(submitted)}
                      disabled={receiptStatus === 'generating'}
                      className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-champagne-500 px-4 py-2 text-sm font-semibold text-navy-950 transition-colors hover:bg-champagne-400 disabled:opacity-60 whitespace-nowrap"
                    >
                      {receiptStatus === 'generating' ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <FileDown className="h-4 w-4" aria-hidden="true" />
                      )}
                      {pick(
                        'Download PDF Receipt',
                        'تنزيل إيصال PDF',
                        'পিডিএফ রসিদ ডাউনলোড'
                      )}
                    </button>
                    <a
                      href={submitted.waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-navy-800 whitespace-nowrap"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      {pick('Send via WhatsApp', 'إرسال عبر واتساب', 'হোয়াটসঅ্যাপে পাঠান')}
                    </a>
                    <a
                      href={submitted.mailUrl}
                      className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-navy-900/25 bg-white px-4 py-2 text-sm font-medium text-navy-900 transition-colors hover:bg-cream whitespace-nowrap"
                    >
                      <Mail className="h-4 w-4" aria-hidden="true" />
                      {pick('Send via Email', 'إرسال عبر البريد', 'ইমেইলে পাঠান')}
                    </a>
                    {submitted.userCopyMailUrl && (
                      <a
                        href={submitted.userCopyMailUrl}
                        className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-navy-900/25 bg-white px-4 py-2 text-sm font-medium text-navy-900 transition-colors hover:bg-cream whitespace-nowrap"
                      >
                        <Mail className="h-4 w-4 text-champagne-600" aria-hidden="true" />
                        {pick(
                          'Email Copy to Me',
                          'إرسال نسخة لبريدي',
                          'আমার ইমেইলে কপি পাঠান'
                        )}
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-hairline bg-white px-4 py-2 text-sm font-medium text-muted transition-colors hover:text-navy-900 whitespace-nowrap"
                    >
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      {copied
                        ? pick('Copied', 'تم النسخ', 'কপি হয়েছে')
                        : pick('Copy Summary', 'نسخ الملخص', 'সারসংক্ষেপ কপি')}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Offscreen Branded A4 Confirmation Receipt for reliable EN/AR/BN PDF export */}
      {submitted && (
        <div
          ref={receiptSheetRef}
          aria-hidden="true"
          className="cv-print-sheet"
          data-pdf-lang={lang}
          style={{ padding: 0 }}
        >
          <InquiryReceiptPdf
            data={submitted.receiptData}
            lang={lang}
            qrDataUrl={receiptQrUrl}
          />
        </div>
      )}
    </section>
  );
}
