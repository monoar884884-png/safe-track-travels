import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  BriefcaseBusiness,
  Globe,
  Loader2,
  Mail,
  Phone,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import type { CountryCode, LangCode } from '../data/siteData';

export interface ClientSession {
  clientId: string;
  name: string;
  email: string;
  phone: string;
  countryCode: string;
  countryName: string;
  city?: string;
  selectedDesk: CountryCode;
  sessionToken: string;
}

interface ClientAuthModalProps {
  open: boolean;
  lang: LangCode;
  activeCountry: CountryCode;
  pendingCvCode: string;
  existingShortlist: string[];
  onClose: () => void;
  onAuthenticated: (session: ClientSession) => void;
}

const COPY: Record<
  LangCode,
  {
    title: string;
    subtitle: (code: string) => string;
    note: string;
    nameLabel: string;
    namePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    submitBtn: string;
    submittingBtn: string;
    invalidName: string;
    invalidEmail: string;
    invalidPhone: string;
    serverError: string;
    privacyHint: string;
  }
> = {
  en: {
    title: 'Create Your Quick Client ID',
    subtitle: (code) =>
      code
        ? `Register in 10 seconds to save ${code} to your Selection Bag.`
        : 'Register in 10 seconds to shortlist CVs into your Selection Bag.',
    note: 'Anyone can browse all CVs freely. A quick ID lets our desk save your shortlist and assist you faster.',
    nameLabel: 'Full Name',
    namePlaceholder: 'e.g. Abdullah Al-Mansoor',
    emailLabel: 'Email Address',
    emailPlaceholder: 'you@example.com',
    phoneLabel: 'Phone / WhatsApp Number',
    phonePlaceholder: '+965 / +974 / +966 / +880 ...',
    submitBtn: 'Create ID & Add to Bag',
    submittingBtn: 'Creating ID...',
    invalidName: 'Please enter your full name (at least 2 characters).',
    invalidEmail: 'Please enter a valid email address.',
    invalidPhone: 'Please enter a valid phone or WhatsApp number (7–25 digits).',
    serverError: 'Could not create your ID right now. Please try again.',
    privacyHint: 'Your country is detected automatically for accurate desk assignment.',
  },
  ar: {
    title: 'أنشئ رقم حسابك السريع',
    subtitle: (code) =>
      code
        ? `سجل خلال 10 ثوانٍ لإضافة ${code} إلى قائمة الاختيار.`
        : 'سجل خلال 10 ثوانٍ لحفظ السير الذاتية في قائمة الاختيار.',
    note: 'يمكن للجميع تصفح السير الذاتية مجاناً. إنشاء حساب سريع يساعد مكتبنا على حفظ اختياراتك والتواصل معك.',
    nameLabel: 'الاسم الكامل',
    namePlaceholder: 'مثال: عبدالله المنصور',
    emailLabel: 'البريد الإلكتروني',
    emailPlaceholder: 'you@example.com',
    phoneLabel: 'رقم الهاتف / واتساب',
    phonePlaceholder: '+965 / +974 / +966 ...',
    submitBtn: 'إنشاء الحساب والإضافة للقائمة',
    submittingBtn: 'جارٍ إنشاء الحساب...',
    invalidName: 'يرجى إدخال الاسم الكامل (حرفين على الأقل).',
    invalidEmail: 'يرجى إدخال بريد إلكتروني صحيح.',
    invalidPhone: 'يرجى إدخال رقم هاتف أو واتساب صحيح.',
    serverError: 'تعذر إنشاء الحساب حالياً. يرجى المحاولة مرة أخرى.',
    privacyHint: 'يتم تحديد دولتك تلقائياً لتوجيه طلبك للمكتب المختص.',
  },
  bn: {
    title: 'দ্রুত আপনার ক্লায়েন্ট আইডি তৈরি করুন',
    subtitle: (code) =>
      code
        ? `${code} সিভিটি ব্যাগে যোগ করতে মাত্র ১০ সেকেন্ডে আপনার আইডি তৈরি করুন।`
        : 'সিভি ব্যাগে যোগ করতে মাত্র ১০ সেকেন্ডে আপনার আইডি তৈরি করুন।',
    note: 'সবাই যেকোনো সিভি ফ্রিতে দেখতে পারবেন। শুধু ব্যাগে যোগ করতে একটি সহজ আইডি লাগবে।',
    nameLabel: 'পূর্ণ নাম',
    namePlaceholder: 'যেমন: আব্দুল্লাহ আল-মনসুর',
    emailLabel: 'ইমেইল অ্যাড্রেস',
    emailPlaceholder: 'you@example.com',
    phoneLabel: 'ফোন / হোয়াটসঅ্যাপ নম্বর',
    phonePlaceholder: '+965 / +974 / +966 / +880 ...',
    submitBtn: 'আইডি তৈরি করে ব্যাগে যোগ করুন',
    submittingBtn: 'আইডি তৈরি হচ্ছে...',
    invalidName: 'আপনার পূর্ণ নাম লিখুন (কমপক্ষে ২ অক্ষর)।',
    invalidEmail: 'একটি সঠিক ইমেইল অ্যাড্রেস লিখুন।',
    invalidPhone: 'একটি সঠিক ফোন বা হোয়াটসঅ্যাপ নম্বর লিখুন।',
    serverError: 'এই মুহূর্তে আইডি তৈরি করা যায়নি। আবার চেষ্টা করুন।',
    privacyHint: 'আপনার দেশ স্বয়ংক্রিয়ভাবে শনাক্ত করে ব্যাকএন্ডে সংরক্ষণ করা হবে।',
  },
};

export function ClientAuthModal({
  open,
  lang,
  activeCountry,
  pendingCvCode,
  existingShortlist,
  onClose,
  onAuthenticated,
}: ClientAuthModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const isAr = lang === 'ar';
  const c = COPY[lang];

  useEffect(() => {
    if (!open) {
      setErrorMsg('');
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, submitting, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();
    const phoneDigits = cleanPhone.replace(/\D/g, '');

    if (cleanName.length < 2) {
      setErrorMsg(c.invalidName);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg(c.invalidEmail);
      return;
    }
    if (phoneDigits.length < 7 || cleanPhone.length > 32) {
      setErrorMsg(c.invalidPhone);
      return;
    }

    setSubmitting(true);
    try {
      const timezone = (() => {
        try {
          return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
        } catch {
          return '';
        }
      })();
      const initialBag = pendingCvCode
        ? Array.from(new Set([...existingShortlist, pendingCvCode]))
        : existingShortlist;

      const res = await fetch('/api/clients/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          selectedDesk: activeCountry,
          timezone,
          shortlistedCodes: initialBag,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        sessionToken?: string;
        client?: {
          clientId: string;
          name: string;
          email: string;
          phone: string;
          countryCode: string;
          countryName: string;
          city?: string;
          selectedDesk: CountryCode;
        };
      };

      if (!res.ok || !data?.ok || !data.client || !data.sessionToken) {
        setErrorMsg(data?.error || c.serverError);
        return;
      }

      // Mirror a permanent backup record into Firestore `inquiries` (survives Render restarts!)
      try {
        const { submitInquiry } = await import('../lib/firestoreService');
        const safeCountry: 'QA' | 'SA' | 'KW' | 'JO' | 'OTHER' =
          data.client.countryCode === 'QA' ||
          data.client.countryCode === 'SA' ||
          data.client.countryCode === 'KW' ||
          data.client.countryCode === 'JO'
            ? data.client.countryCode
            : activeCountry;
        const notesParts = [
          `[CLIENT ID: ${data.client.clientId}]`,
          `Country: ${data.client.countryName} (${data.client.countryCode})`,
          data.client.city ? `City: ${data.client.city}` : '',
          timezone ? `TZ: ${timezone}` : '',
          `Desk: ${activeCountry}`,
          initialBag.length > 0 ? `Bag: ${initialBag.join(', ')}` : '',
        ].filter(Boolean);
        await submitInquiry({
          type: 'employer',
          name: data.client.name,
          phone: data.client.phone,
          email: data.client.email,
          country: safeCountry,
          cvCode: pendingCvCode || undefined,
          notes: notesParts.join(' | ').slice(0, 900),
        });
      } catch {
        // Non-blocking: backend clients.json already stored the registration
      }

      onAuthenticated({
        ...data.client,
        sessionToken: data.sessionToken,
      });
    } catch {
      setErrorMsg(c.serverError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-[80] flex items-center justify-center bg-navy-950/78 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="client-auth-title"
      dir={isAr ? 'rtl' : 'ltr'}
      onClick={() => !submitting && onClose()}
    >
      <div
        className="animate-modal-in relative w-full max-w-md overflow-hidden rounded-2xl border border-champagne-400/35 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="royal-banner px-6 py-5 text-white">
          <div className="relative z-10 flex items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-champagne-400/40 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-champagne-300 backdrop-blur-sm">
                <BriefcaseBusiness className="h-3 w-3" aria-hidden="true" />
                <span>{pendingCvCode || 'Selection Bag'}</span>
              </div>
              <h2
                id="client-auth-title"
                className="mt-2.5 font-serif-editorial text-2xl font-semibold text-white"
              >
                {c.title}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-white/80">
                {c.subtitle(pendingCvCode)}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              aria-label="Close"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/20 disabled:opacity-50"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 p-6">
          <div className="rounded-xl border border-emerald-700/20 bg-emerald-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-emerald-950">
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {c.note}
            </span>
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label htmlFor="clt-name" className="mb-1 block text-xs font-semibold text-navy-900">
              {c.nameLabel} *
            </label>
            <div className="relative">
              <User
                className={`pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-muted ${
                  isAr ? 'right-3' : 'left-3'
                }`}
                aria-hidden="true"
              />
              <input
                id="clt-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={c.namePlaceholder}
                autoComplete="name"
                className={`min-h-[44px] w-full rounded-lg border border-hairline bg-ivory text-sm text-ink placeholder:text-muted/70 focus:border-emerald-600 focus:bg-white focus:outline-none ${
                  isAr ? 'pl-3 pr-10' : 'pl-10 pr-3'
                }`}
              />
            </div>
          </div>

          <div>
            <label htmlFor="clt-email" className="mb-1 block text-xs font-semibold text-navy-900">
              {c.emailLabel} *
            </label>
            <div className="relative">
              <Mail
                className={`pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-muted ${
                  isAr ? 'right-3' : 'left-3'
                }`}
                aria-hidden="true"
              />
              <input
                id="clt-email"
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={c.emailPlaceholder}
                autoComplete="email"
                className={`min-h-[44px] w-full rounded-lg border border-hairline bg-ivory text-sm text-ink placeholder:text-muted/70 focus:border-emerald-600 focus:bg-white focus:outline-none ${
                  isAr ? 'pl-3 pr-10' : 'pl-10 pr-3'
                }`}
              />
            </div>
          </div>

          <div>
            <label htmlFor="clt-phone" className="mb-1 block text-xs font-semibold text-navy-900">
              {c.phoneLabel} *
            </label>
            <div className="relative">
              <Phone
                className={`pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-muted ${
                  isAr ? 'right-3' : 'left-3'
                }`}
                aria-hidden="true"
              />
              <input
                id="clt-phone"
                type="tel"
                required
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={c.phonePlaceholder}
                autoComplete="tel"
                className={`min-h-[44px] w-full rounded-lg border border-hairline bg-ivory text-sm text-ink placeholder:text-muted/70 focus:border-emerald-600 focus:bg-white focus:outline-none ${
                  isAr ? 'pl-3 pr-10' : 'pl-10 pr-3'
                }`}
              />
            </div>
          </div>

          <p className="flex items-center gap-1.5 text-[11px] text-muted">
            <Globe className="h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
            <span>{c.privacyHint}</span>
          </p>

          <button
            type="submit"
            disabled={submitting}
            className="btn-sheen inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-600 disabled:opacity-70"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>{c.submittingBtn}</span>
              </>
            ) : (
              <>
                <BriefcaseBusiness className="h-4 w-4" aria-hidden="true" />
                <span>{c.submitBtn}</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
