import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Baby,
  BriefcaseBusiness,
  Check,
  ChevronDown,
  FileCheck2,
  FileText,
  Globe,
  HeartHandshake,
  Home,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  Phone,
  Plane,
  SearchCheck,
  Users,
  UtensilsCrossed,
  Video,
} from 'lucide-react';
import {
  APPROACH_ITEMS,
  CANDIDATE_CVS,
  COUNTRIES,
  DIRECTORY_COLUMNS,
  FAQ_ITEMS,
  HQ_OFFICE,
  PROCESS_STEPS,
  SERVICE_CARDS,
  TESTIMONIALS,
  type CandidateCV,
  type CountryCode,
  type LangCode,
  type ServiceCardItem,
  type WorkerRole,
} from './data/siteData';
import {
  APPROACH_BN,
  COUNTRY_BN,
  DIRECTORY_BN,
  FAQ_BN,
  HQ_OFFICE_BN,
  PROCESS_STEPS_BN,
  SERVICE_CARDS_BN,
  TESTIMONIALS_BN,
  pickCountryCity,
  pickCountryName,
} from './data/bnContent';
import { UI_COPY } from './data/i18n';
import { FlagIcon } from './components/FlagIcon';
import { HeroGlobeCanvas } from './components/HeroGlobeCanvas';
import type { CvsPortalTab } from './components/AvailableCvsPage';
import type { InquiryTab } from './components/InquirySection';
import { LanguageSwitcher } from './components/LanguageSwitcher';
import { LiveDeskStrip } from './components/LiveDeskStrip';
import { BrandMark, OFFICIAL_LOGO_URL } from './components/BrandMark';
import { Reveal, ScrollProgressBar } from './components/MotionReveal';

const InquirySection = lazy(() =>
  import('./components/InquirySection').then((m) => ({ default: m.InquirySection }))
);

const AvailableCvsPage = lazy(() =>
  import('./components/AvailableCvsPage').then((m) => ({ default: m.AvailableCvsPage }))
);
const DeploymentTrackerPage = lazy(() =>
  import('./components/DeploymentTrackerPage').then((m) => ({ default: m.DeploymentTrackerPage }))
);
const AdminPortalPage = lazy(() =>
  import('./components/AdminPortalPage').then((m) => ({ default: m.AdminPortalPage }))
);
const CvModal = lazy(() =>
  import('./components/CvModal').then((m) => ({ default: m.CvModal }))
);
const VideoSessionModal = lazy(() =>
  import('./components/VideoSessionModal').then((m) => ({ default: m.VideoSessionModal }))
);
const NavOverlay = lazy(() =>
  import('./components/NavOverlay').then((m) => ({ default: m.NavOverlay }))
);
const ShortlistDrawer = lazy(() =>
  import('./components/ShortlistDrawer').then((m) => ({ default: m.ShortlistDrawer }))
);
const ClientAuthModal = lazy(() =>
  import('./components/ClientAuthModal').then((m) => ({ default: m.ClientAuthModal }))
);
import type { ClientSession } from './components/ClientAuthModal';

function getInitialClientSession(): ClientSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem('st_client_session');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ClientSession>;
    if (parsed?.clientId && parsed?.sessionToken && parsed?.email) {
      return parsed as ClientSession;
    }
    return null;
  } catch {
    return null;
  }
}

function RouteFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-ivory">
      <div className="flex items-center gap-3 rounded-xl border border-hairline bg-white px-5 py-3 text-sm font-medium text-navy-900 shadow-sm">
        <Loader2 className="h-4 w-4 animate-spin text-champagne-600" aria-hidden="true" />
        <span>Loading...</span>
      </div>
    </div>
  );
}

const ASSET_HERO = '/src/assets/images/hero_gcc_residence_1797667301842.jpg';
const ASSET_TRAINING = '/src/assets/images/training_center_arch_1797667301340.jpg';
const ASSET_DESK = '/src/assets/images/gcc_desk_arch_1797667303665.jpg';

const COUNTRY_ORDER: CountryCode[] = ['QA', 'SA', 'KW', 'JO'];

type PageView = 'home' | 'cvs' | 'track' | 'services' | 'about' | 'contact' | 'admin';

function getInitialCountry(): CountryCode {
  if (typeof window === 'undefined') return 'QA';
  const param = new URLSearchParams(window.location.search).get('country')?.toUpperCase();
  if (param && COUNTRY_ORDER.includes(param as CountryCode)) {
    return param as CountryCode;
  }
  const saved = window.localStorage.getItem('st_country')?.toUpperCase();
  if (saved && COUNTRY_ORDER.includes(saved as CountryCode)) {
    return saved as CountryCode;
  }
  return 'QA';
}

function getInitialLang(): LangCode {
  if (typeof window === 'undefined') return 'en';
  const param = new URLSearchParams(window.location.search).get('lang')?.toLowerCase();
  if (param === 'ar' || param === 'bn' || param === 'en') return param;
  const saved = window.localStorage.getItem('st_lang');
  if (saved === 'ar' || saved === 'bn' || saved === 'en') return saved;
  return 'en';
}

function getInitialView(): PageView {
  if (typeof window === 'undefined') return 'home';
  const v = new URLSearchParams(window.location.search).get('view');
  if (v === 'cvs') return 'cvs';
  if (v === 'track') return 'track';
  if (v === 'services') return 'services';
  if (v === 'about') return 'about';
  if (v === 'contact') return 'contact';
  if (v === 'admin') return 'admin';
  return 'home';
}

function getInitialCvCode(): string {
  if (typeof window === 'undefined') return '';
  return (new URLSearchParams(window.location.search).get('cv') || '').trim().toUpperCase();
}

function getInitialTrackCode(): string {
  if (typeof window === 'undefined') return '';
  return (new URLSearchParams(window.location.search).get('code') || '').trim().toUpperCase();
}

function getInitialShortlist(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem('st_shortlist');
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function ServiceIcon({ type }: { type: ServiceCardItem['key'] }) {
  const cls = 'h-5 w-5 text-emerald-700';
  switch (type) {
    case 'housemaid':
      return <Home className={cls} aria-hidden="true" />;
    case 'nanny':
      return <Baby className={cls} aria-hidden="true" />;
    case 'cook':
      return <UtensilsCrossed className={cls} aria-hidden="true" />;
    case 'caregiver':
      return <HeartHandshake className={cls} aria-hidden="true" />;
    case 'worker':
      return <Users className={cls} aria-hidden="true" />;
    case 'ticketing':
      return <Plane className={cls} aria-hidden="true" />;
  }
}

export default function App() {
  const [pageView, setPageView] = useState<PageView>(getInitialView);
  const [cvsTab, setCvsTab] = useState<CvsPortalTab>('cv');
  const [country, setCountry] = useState<CountryCode>(getInitialCountry);
  const [lang, setLang] = useState<LangCode>(getInitialLang);
  const [navOpen, setNavOpen] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [showBackTop, setShowBackTop] = useState(false);
  const [toast, setToast] = useState<{ code: string; added: boolean } | null>(null);

  // Live candidates from acc.tastabit.com (real-time via /api/live/candidates; Firestore fallback)
  const [candidates, setCandidates] = useState<CandidateCV[]>([]);

  const [roleFilter, setRoleFilter] = useState<'ALL' | WorkerRole>('ALL');
  const [shortlist, setShortlist] = useState<string[]>(getInitialShortlist);
  const [clientSession, setClientSession] = useState<ClientSession | null>(getInitialClientSession);
  const [clientAuthOpen, setClientAuthOpen] = useState(false);
  const [pendingAddCode, setPendingAddCode] = useState('');

  // Modals
  const [selectedCv, setSelectedCv] = useState<CandidateCV | null>(null);
  const [selectedVideoCv, setSelectedVideoCv] = useState<CandidateCV | null>(null);
  const [pendingCvCode, setPendingCvCode] = useState<string>(getInitialCvCode);
  const [trackCodeParam, setTrackCodeParam] = useState<string>(getInitialTrackCode);

  // Home sections
  const [testimonialIdx, setTestimonialIdx] = useState(0);
  const [openFaqId, setOpenFaqId] = useState<string>(FAQ_ITEMS[0].id);

  // Inquiry state
  const [inquiryTab, setInquiryTab] = useState<InquiryTab>('employer');
  const [prefillCvCode, setPrefillCvCode] = useState('');

  const isAr = lang === 'ar';
  const isBn = lang === 'bn';
  const t = UI_COPY[lang];
  const activeDesk = COUNTRIES[country];
  const activeDeskBn = COUNTRY_BN[country];

  const refreshCandidates = useCallback(async () => {
    try {
      const liveRes = await fetch('/api/live/candidates', { cache: 'no-store' });
      if (liveRes.ok) {
        const payload = (await liveRes.json()) as {
          ok?: boolean;
          candidates?: CandidateCV[];
        };
        if (payload?.ok && Array.isArray(payload.candidates)) {
          setCandidates(payload.candidates);
          return;
        }
      }
    } catch {
      // Fall back to Firestore below if live bridge is momentarily unreachable
    }
    try {
      const { fetchPublishedCandidates } = await import('./lib/firestoreService');
      const dbRows = await fetchPublishedCandidates();
      if (dbRows.length > 0) {
        setCandidates(dbRows);
      } else {
        setCandidates(CANDIDATE_CVS);
      }
    } catch {
      // Keep current candidates safely on transient network/permission error
    }
  }, []);

  useEffect(() => {
    void refreshCandidates();
    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        void refreshCandidates();
      }
    };
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refreshCandidates();
      }
    }, 5000);
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [pageView, refreshCandidates]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isAr ? 'rtl' : 'ltr';
    window.localStorage.setItem('st_lang', lang);
  }, [lang, isAr]);

  useEffect(() => {
    window.localStorage.setItem('st_country', country);
    const desk = COUNTRIES[country];
    const hasExplicitCountryParam =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).has('country');
    if (pageView === 'home' && !hasExplicitCountryParam) {
      document.title = isAr
        ? 'سيف تراك ترافلز | استقدام العاملات المنزلية للكويت وقطر والخليج'
        : isBn
          ? 'সেফ ট্র্যাক ট্রাভেলস | কুয়েত, কাতার ও জিসিসি হাউসমেড রিক্রুটমেন্ট'
          : 'Safe Track Travels | Kuwait, Qatar & GCC Housemaid Recruitment';
    } else if (pageView === 'home') {
      document.title = isAr
        ? `سيف تراك ترافلز | ${desk.nameAr}`
        : isBn
          ? `সেফ ট্র্যাক ট্রাভেলস | ${COUNTRY_BN[country].name}`
          : `Safe Track Travels | ${desk.name} Desk`;
    } else if (pageView === 'cvs') {
      document.title = isAr
        ? `السير الذاتية المتاحة — ${desk.nameAr} | سيف تراك ترافلز`
        : isBn
          ? `উপলব্ধ সিভি — ${COUNTRY_BN[country].name} | সেফ ট্র্যাক ট্রাভেলস`
          : `Available CVs — ${desk.name} | Safe Track Travels`;
    } else if (pageView === 'track') {
      document.title = isAr
        ? 'تتبع التأشيرة والسفر | سيف تراك ترافلز'
        : isBn
          ? 'ভিসা ও ডিপ্লয়মেন্ট ট্র্যাকার | সেফ ট্র্যাক ট্রাভেলস'
          : 'Visa & Deployment Tracker | Safe Track Travels';
    } else if (pageView === 'services') {
      document.title = isAr
        ? 'الخدمات والإجراءات | سيف تراك ترافلز'
        : isBn
          ? 'সার্ভিস ও প্রসেস | সেফ ট্র্যাক ট্রাভেলস'
          : 'Services & Process | Safe Track Travels';
    } else if (pageView === 'about') {
      document.title = isAr
        ? 'عن الشركة والمكاتب | سيف تراك ترافلز'
        : isBn
          ? 'আমাদের সম্পর্কে | সেফ ট্র্যাক ট্রাভেলস'
          : 'About & Offices | Safe Track Travels';
    } else if (pageView === 'contact') {
      document.title = isAr
        ? 'اتصل بنا | سيف تراك ترافلز'
        : isBn
          ? 'যোগাযোগ ও প্রশ্নোত্তর | সেফ ট্র্যাক ট্রাভেলস'
          : 'Contact & FAQ | Safe Track Travels';
    } else if (pageView === 'admin') {
      document.title = 'Staff Admin | Safe Track Travels';
    } else {
      document.title = isAr
        ? 'سيف تراك ترافلز'
        : isBn
          ? 'সেফ ট্র্যাক ট্রাভেলস'
          : 'Safe Track Travels';
    }

    const matchIdx = TESTIMONIALS.findIndex((item) => item.country === country);
    if (matchIdx >= 0) setTestimonialIdx(matchIdx);
  }, [country, isAr, isBn, pageView]);

  useEffect(() => {
    window.localStorage.setItem('st_shortlist', JSON.stringify(shortlist));
  }, [shortlist]);

  useEffect(() => {
    const onScroll = () => {
      setShowBackTop(window.scrollY > 520);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(id);
  }, [toast]);

  const syncUrlParams = useCallback(
    (nextView: PageView, nextCountry: CountryCode, cvCode = '', trackCode = '') => {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('country', nextCountry);
        if (nextView === 'home') {
          url.searchParams.delete('view');
        } else {
          url.searchParams.set('view', nextView);
        }
        if (nextView === 'cvs' && cvCode) {
          url.searchParams.set('cv', cvCode);
        } else {
          url.searchParams.delete('cv');
        }
        if (nextView === 'track' && trackCode) {
          url.searchParams.set('code', trackCode);
        } else if (nextView !== 'track') {
          url.searchParams.delete('code');
        }
        window.history.replaceState({}, '', url.toString());
      } catch {
        // Safe fallback inside restricted iframes
      }
    },
    []
  );

  const handleSyncTrackCodeUrl = useCallback(
    (code: string) => {
      syncUrlParams('track', country, '', code);
    },
    [country, syncUrlParams]
  );

  // One-shot deep-link resolution for ?cv=ST-QA-101 shareable URLs
  useEffect(() => {
    if (!pendingCvCode || candidates.length === 0) return;
    const match = candidates.find((cv) => cv.code.toUpperCase() === pendingCvCode);
    if (match) {
      setCountry(match.country);
      setCvsTab('cv');
      setPageView('cvs');
      setSelectedVideoCv(null);
      setSelectedCv(match);
      syncUrlParams('cvs', match.country, match.code);
      setPendingCvCode('');
    }
  }, [pendingCvCode, candidates, syncUrlParams]);

  const openAdminPortal = () => {
    setPendingCvCode('');
    setSelectedCv(null);
    setSelectedVideoCv(null);
    setPageView('admin');
    syncUrlParams('admin', country);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openTrackerPage = (code = '') => {
    const cleanCode = code.trim().toUpperCase();
    setPendingCvCode('');
    setSelectedCv(null);
    setSelectedVideoCv(null);
    setTrackCodeParam(cleanCode);
    setPageView('track');
    syncUrlParams('track', country, '', cleanCode);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCountry = (code: CountryCode) => {
    setCountry(code);
    syncUrlParams(
      pageView,
      code,
      pageView === 'cvs' && selectedCv ? selectedCv.code : '',
      pageView === 'track' ? trackCodeParam : ''
    );
  };

  const openAvailableCvs = (tab: CvsPortalTab = 'cv', role: 'ALL' | WorkerRole = 'ALL', targetCountry?: CountryCode) => {
    const nextCountry = targetCountry ?? country;
    if (targetCountry) setCountry(targetCountry);
    setCvsTab(tab);
    setRoleFilter(role);
    setPageView('cvs');
    syncUrlParams('cvs', nextCountry);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openPage = (view: 'services' | 'about' | 'contact', sectionId?: string) => {
    const changed = pageView !== view;
    setPendingCvCode('');
    setSelectedCv(null);
    setSelectedVideoCv(null);
    setPageView(view);
    syncUrlParams(view, country);

    if (!sectionId) {
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    const delay = changed ? 80 : 0;
    window.setTimeout(() => {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, delay);
  };

  const goHomeAndScroll = (sectionId?: string) => {
    if (sectionId === 'services' || sectionId === 'process') {
      openPage('services', sectionId);
      return;
    }
    if (sectionId === 'about' || sectionId === 'offices' || sectionId === 'approach') {
      openPage('about', sectionId);
      return;
    }
    if (sectionId === 'faq' || sectionId === 'request-worker') {
      openPage('contact', sectionId);
      return;
    }
    const wasCvs = pageView !== 'home';
    setPendingCvCode('');
    setSelectedCv(null);
    setSelectedVideoCv(null);
    setPageView('home');
    syncUrlParams('home', country);

    if (!sectionId) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const delay = wasCvs ? 80 : 0;
    window.setTimeout(() => {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, delay);
  };

  const syncClientBagToServer = useCallback(
    async (codes: string[], sessionOverride?: ClientSession | null) => {
      const sess = sessionOverride ?? clientSession;
      if (!sess?.sessionToken) return;
      try {
        await fetch('/api/clients/bag', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-client-token': sess.sessionToken,
          },
          body: JSON.stringify({ shortlistedCodes: codes }),
        });
      } catch {
        // Non-blocking sync
      }
    },
    [clientSession]
  );

  const handleToggleShortlist = (code: string) => {
    const exists = shortlist.includes(code);
    if (!exists && !clientSession) {
      setPendingAddCode(code);
      setClientAuthOpen(true);
      return;
    }
    setShortlist((prev) => {
      const next = prev.includes(code)
        ? prev.filter((item) => item !== code)
        : [...prev, code];
      setToast({ code, added: !prev.includes(code) });
      void syncClientBagToServer(next);
      return next;
    });
  };

  const handleClientAuthenticated = (session: ClientSession) => {
    setClientSession(session);
    try {
      window.localStorage.setItem('st_client_session', JSON.stringify(session));
    } catch {
      // Ignore storage quota issues
    }
    setClientAuthOpen(false);
    const codeToAdd = pendingAddCode;
    setPendingAddCode('');
    if (codeToAdd) {
      setShortlist((prev) => {
        const next = prev.includes(codeToAdd) ? prev : [...prev, codeToAdd];
        setToast({ code: codeToAdd, added: true });
        void syncClientBagToServer(next, session);
        return next;
      });
    }
  };

  const handleSwitchClient = () => {
    setClientSession(null);
    try {
      window.localStorage.removeItem('st_client_session');
    } catch {
      // Ignore
    }
    setBagOpen(false);
    setPendingAddCode('');
    setClientAuthOpen(true);
  };

  const handleClearCountryShortlist = (codes: string[]) => {
    setShortlist((prev) => {
      const next = prev.filter((code) => !codes.includes(code));
      void syncClientBagToServer(next);
      return next;
    });
  };

  const handleClearAllShortlist = () => {
    setShortlist([]);
    void syncClientBagToServer([]);
  };

  const scrollToForm = (tab: InquiryTab, cvCode = '') => {
    setInquiryTab(tab);
    if (cvCode) setPrefillCvCode(cvCode);
    setSelectedCv(null);
    setSelectedVideoCv(null);
    openPage('contact', 'request-worker');
  };

  const handleServiceCardClick = (service: ServiceCardItem) => {
    if (service.roleFilter) {
      openAvailableCvs('cv', service.roleFilter);
    } else {
      scrollToForm('b2b');
    }
  };

  const activeTestimonial = TESTIMONIALS[testimonialIdx % TESTIMONIALS.length];
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  return (
    <div id="top" className="min-h-screen bg-ivory text-ink">
      {/* Top Bar (Gulf Royal Luxury — Deep Navy, Emerald & Royal Gold) */}
      <header className="sticky top-0 z-40 border-b border-champagne-400/25 bg-gradient-to-r from-[#041126]/95 via-navy-900/95 to-[#063830]/95 shadow-[0_12px_34px_-18px_rgba(3,14,28,0.88)] backdrop-blur-md">
        <div
          className="h-[2.5px] w-full bg-gradient-to-r from-emerald-500/80 via-champagne-400 to-emerald-500/80"
          aria-hidden="true"
        />
        <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-2 px-3.5 sm:gap-6 sm:px-8">
          {/* Zone 1: Porcelain Logo Crest + Brass Divider + Luminous Wordmark */}
          <button
            type="button"
            onClick={() => goHomeAndScroll()}
            aria-label={t.brandName}
            className="group flex shrink-0 items-center whitespace-nowrap rounded-lg py-1 text-white transition-opacity hover:opacity-95"
          >
            <BrandMark name={t.brandName} variant="dark" size="md" priority />
          </button>

          {/* Zone 2: Clean 6-page navigation */}
          <nav className="hidden items-center gap-6 md:flex" aria-label="Primary Navigation">
            <button
              type="button"
              onClick={() => goHomeAndScroll()}
              className={`shrink-0 whitespace-nowrap text-sm font-medium transition-colors duration-150 ${
                pageView === 'home'
                  ? 'text-champagne-300 underline decoration-champagne-400 decoration-[2px] underline-offset-[10px]'
                  : 'text-white/80 hover:text-champagne-300'
              }`}
            >
              {t.navHome}
            </button>
            <button
              type="button"
              onClick={() => openAvailableCvs('cv')}
              className={`shrink-0 whitespace-nowrap text-sm font-medium transition-colors duration-150 ${
                pageView === 'cvs'
                  ? 'text-champagne-300 underline decoration-champagne-400 decoration-[2px] underline-offset-[10px]'
                  : 'text-white/80 hover:text-champagne-300'
              }`}
            >
              {t.navCvs}
            </button>
            <button
              type="button"
              onClick={() => openPage('services')}
              className={`shrink-0 whitespace-nowrap text-sm font-medium transition-colors duration-150 ${
                pageView === 'services'
                  ? 'text-champagne-300 underline decoration-champagne-400 decoration-[2px] underline-offset-[10px]'
                  : 'text-white/80 hover:text-champagne-300'
              }`}
            >
              {t.navServices}
            </button>
            <button
              type="button"
              onClick={() => openPage('about')}
              className={`shrink-0 whitespace-nowrap text-sm font-medium transition-colors duration-150 ${
                pageView === 'about'
                  ? 'text-champagne-300 underline decoration-champagne-400 decoration-[2px] underline-offset-[10px]'
                  : 'text-white/80 hover:text-champagne-300'
              }`}
            >
              {t.navAbout}
            </button>
            <button
              type="button"
              onClick={() => openTrackerPage()}
              className={`shrink-0 whitespace-nowrap text-sm font-medium transition-colors duration-150 ${
                pageView === 'track'
                  ? 'text-champagne-300 underline decoration-champagne-400 decoration-[2px] underline-offset-[10px]'
                  : 'text-white/80 hover:text-champagne-300'
              }`}
            >
              {t.navTrack}
            </button>
            <button
              type="button"
              onClick={() => openPage('contact')}
              className={`shrink-0 whitespace-nowrap text-sm font-medium transition-colors duration-150 ${
                pageView === 'contact'
                  ? 'text-champagne-300 underline decoration-champagne-400 decoration-[2px] underline-offset-[10px]'
                  : 'text-white/80 hover:text-champagne-300'
              }`}
            >
              {t.navContact}
            </button>
          </nav>

          {/* Zone 3: Selection Bag + 1 primary action + luxury mobile menu trigger */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setBagOpen(true)}
              aria-label={
                isAr
                  ? `قائمة الاختيار (${shortlist.length})`
                  : isBn
                    ? `সিলেকশন ব্যাগ (${shortlist.length})`
                    : `Selection Bag (${shortlist.length})`
              }
              title={isAr ? 'قائمة الاختيار' : isBn ? 'সিলেকশন ব্যাগ' : 'Selection Bag'}
              className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-champagne-400/35 bg-white/[0.06] text-champagne-300 transition-colors duration-150 hover:border-champagne-300/65 hover:bg-white/[0.12]"
            >
              <BriefcaseBusiness className="h-[18px] w-[18px]" aria-hidden="true" />
              {shortlist.length > 0 && (
                <span className="absolute -right-1.5 -top-1.5 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-gradient-to-b from-champagne-300 to-champagne-500 px-1 text-[10px] font-bold leading-none text-navy-950 shadow-sm ring-2 ring-[#071633] tabular-nums">
                  {shortlist.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => scrollToForm('employer')}
              className="btn-sheen hidden min-h-[40px] shrink-0 items-center justify-center rounded-lg bg-gradient-to-b from-champagne-300 via-champagne-400 to-champagne-500 px-5 py-2 text-xs font-semibold tracking-wide text-navy-950 shadow-sm transition-opacity duration-150 hover:opacity-95 whitespace-nowrap sm:inline-flex"
            >
              {t.navPrimaryCta}
            </button>
            <button
              type="button"
              onClick={() => setNavOpen(true)}
              aria-label="Open navigation menu"
              className="group inline-flex h-10 w-10 shrink-0 flex-col items-end justify-center gap-[5px] rounded-lg border border-champagne-400/35 bg-white/[0.06] px-2.5 text-champagne-300 transition-colors duration-150 hover:border-champagne-300/60 hover:bg-white/[0.12] md:hidden"
            >
              <span className="h-[1.5px] w-full rounded-full bg-champagne-300 transition-transform duration-200 group-hover:scale-x-95" />
              <span className="h-[1.5px] w-3.5 rounded-full bg-white/85 transition-all duration-200 group-hover:w-full" />
              <span className="h-[1.5px] w-full rounded-full bg-champagne-300 transition-transform duration-200 group-hover:scale-x-95" />
            </button>
          </div>
        </div>
        <ScrollProgressBar />
      </header>

      <main>
        {pageView === 'admin' ? (
          <Suspense fallback={<RouteFallback />}>
            <AdminPortalPage
              lang={lang}
              onBackHome={() => goHomeAndScroll()}
              onCatalogUpdated={refreshCandidates}
            />
          </Suspense>
        ) : pageView === 'track' ? (
          <Suspense fallback={<RouteFallback />}>
            <DeploymentTrackerPage
              lang={lang}
              initialCode={trackCodeParam}
              onChangeLang={setLang}
              onBackHome={() => goHomeAndScroll()}
              onSyncCodeUrl={handleSyncTrackCodeUrl}
            />
          </Suspense>
        ) : pageView === 'cvs' ? (
          /* DEDICATED AVAILABLE CVS TAB (Photos + CV Format & Video Session Tabs) */
          <Suspense fallback={<RouteFallback />}>
            <AvailableCvsPage
              candidates={candidates}
              country={country}
              lang={lang}
              activeTab={cvsTab}
              roleFilter={roleFilter}
              shortlist={shortlist}
              onChangeCountry={handleSelectCountry}
              onChangeLang={setLang}
              onChangeTab={setCvsTab}
              onChangeRoleFilter={setRoleFilter}
              onToggleShortlist={handleToggleShortlist}
              onClearCountryShortlist={handleClearCountryShortlist}
              onRefreshCatalog={refreshCandidates}
              onBackHome={() => goHomeAndScroll()}
              onOpenCv={(cv) => {
                setSelectedVideoCv(null);
                setSelectedCv(cv);
                syncUrlParams('cvs', cv.country, cv.code);
              }}
              onOpenVideo={(cv) => {
                setSelectedCv(null);
                setSelectedVideoCv(cv);
                syncUrlParams('cvs', cv.country);
              }}
              onRequestProfile={(code) => scrollToForm('employer', code)}
              onOpenDrawer={() => setBagOpen(true)}
            />
          </Suspense>
        ) : pageView === 'home' ? (
          /* HOME PAGE — CLEAN, COLORFUL, ZERO CVS DISPLAYED HERE */
          <>
            {/* Full-Bleed Architectural Hero */}
            <section className="relative overflow-hidden bg-navy-950 text-white">
              <img
                src={ASSET_HERO}
                alt="Luxury modern residence in Doha Qatar"
                loading="eager"
                decoding="async"
                fetchPriority="high"
                referrerPolicy="no-referrer"
                className="hero-ken-burns absolute inset-0 h-full w-full object-cover opacity-30"
              />
              <div
                className="absolute inset-0 bg-gradient-to-br from-[#041126]/95 via-navy-950/88 to-[#07443B]/80"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute -top-24 right-0 h-[440px] w-[440px] rounded-full bg-champagne-500/18 blur-3xl"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute -bottom-24 left-0 h-[360px] w-[360px] rounded-full bg-emerald-500/20 blur-3xl"
                aria-hidden="true"
              />
              <HeroGlobeCanvas activeCountry={country} />

              <div className="relative mx-auto max-w-6xl px-5 pb-16 pt-10 sm:px-8 sm:pb-24 sm:pt-12">
                {/* Country Switcher & Language Utility Row */}
                <div className="hero-enter mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-5">
                  <div
                    className="flex flex-wrap items-center gap-1.5"
                    role="group"
                    aria-label="Select destination country"
                  >
                    <span className="me-1.5 text-xs font-medium text-white/70">
                      {t.countryLabel}:
                    </span>
                    {COUNTRY_ORDER.map((code) => {
                      const active = code === country;
                      return (
                        <button
                          key={code}
                          type="button"
                          onClick={() => handleSelectCountry(code)}
                          className={`inline-flex min-h-[36px] items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium transition-[background-color,border-color,color,transform] duration-200 whitespace-nowrap active:scale-[0.97] ${
                            active
                              ? 'border-champagne-400 bg-champagne-500 text-navy-950 shadow-sm'
                              : 'border-white/20 bg-white/5 text-white/90 hover:border-white/40 hover:bg-white/10'
                          }`}
                        >
                          <FlagIcon code={code} />
                          <span>{pickCountryName(code, lang)}</span>
                        </button>
                      );
                    })}
                  </div>

                  <LanguageSwitcher lang={lang} onChange={setLang} variant="dark" />
                </div>

                {/* Live Dual-Desk Time (AM/PM) & Weather (°C): Bangladesh HQ + Active GCC Country */}
                <div className="hero-enter mb-6" style={{ animationDelay: '55ms' }}>
                  <LiveDeskStrip country={country} lang={lang} />
                </div>

                {/* Hero Split Grid */}
                <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
                  <div className="lg:col-span-7">
                    <p
                      className="hero-enter flex items-center gap-2.5 text-xs font-medium tracking-wide text-champagne-300"
                      style={{ animationDelay: '70ms' }}
                    >
                      <FlagIcon code={country} className="h-3.5 w-5" />
                      <span>
                        {isAr ? activeDesk.deskLabelAr : isBn ? activeDeskBn.deskLabel : activeDesk.deskLabel}
                      </span>
                    </p>

                    <h1
                      className="hero-enter mt-4 max-w-2xl text-[clamp(2.35rem,4.4vw,3.85rem)] font-semibold leading-[1.08] tracking-tight text-white"
                      style={{ animationDelay: '130ms' }}
                    >
                      {isAr ? activeDesk.heroTitleAr : isBn ? activeDeskBn.heroTitle : activeDesk.heroTitle}
                    </h1>

                    <p
                      className="hero-enter mt-5 max-w-xl text-base leading-relaxed text-white/80"
                      style={{ animationDelay: '200ms' }}
                    >
                      {isAr ? activeDesk.heroSubtitleAr : isBn ? activeDeskBn.heroSubtitle : activeDesk.heroSubtitle}
                    </p>

                    <div
                      className="hero-enter mt-8 flex flex-wrap items-center gap-3.5"
                      style={{ animationDelay: '270ms' }}
                    >
                      <button
                        type="button"
                        onClick={() => openAvailableCvs('cv')}
                        className="btn-sheen inline-flex min-h-[46px] items-center justify-center rounded-lg bg-champagne-500 px-6 py-3 text-sm font-semibold text-navy-950 shadow-sm transition-colors duration-150 hover:bg-champagne-400 active:scale-[0.98] whitespace-nowrap"
                      >
                        {t.heroCtaPrimary}
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollToForm('employer')}
                        className="inline-flex min-h-[46px] items-center justify-center rounded-lg border border-white/35 bg-transparent px-6 py-3 text-sm font-medium text-white transition-colors duration-150 hover:bg-white/10 active:scale-[0.98] whitespace-nowrap"
                      >
                        {t.heroCtaSecondary}
                      </button>
                    </div>

                    <div
                      className="hero-enter mt-9 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/15 pt-5 text-xs text-white/80"
                      style={{ animationDelay: '340ms' }}
                    >
                      <span className="inline-flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-champagne-400" aria-hidden="true" />
                        <span>{t.trustLicense}</span>
                      </span>
                      <span className="inline-flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-champagne-400" aria-hidden="true" />
                        <span>{t.trustGamca}</span>
                      </span>
                      <span className="inline-flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-champagne-400" aria-hidden="true" />
                        <span>{t.trustCoverage}</span>
                      </span>
                    </div>
                  </div>

                  {/* Dedicated Country Portals Card */}
                  <aside
                    className="hero-enter-card rounded-2xl border border-white/20 bg-white p-7 text-navy-900 shadow-[0_28px_64px_-22px_rgba(3,10,26,0.65)] lg:col-span-5"
                    style={{ animationDelay: '220ms' }}
                  >
                    <div className="border-b border-hairline pb-4">
                      <BrandMark name={t.brandName} variant="light" size="md" />
                      <h2 className="mt-3.5 text-2xl font-semibold leading-tight text-navy-900">
                        {t.portalCardTitle}
                      </h2>
                      <p className="mt-0.5 text-xs font-medium text-muted tabular-nums">
                        Al Hasib Overseas · RL-0819
                      </p>
                    </div>
                    <p className="mt-4 text-sm leading-relaxed text-muted">
                      {t.portalCardDesc}
                    </p>

                    <div className="mt-5 divide-y divide-hairline border-y border-hairline">
                      {COUNTRY_ORDER.map((code) => {
                        const active = code === country;
                        const count = candidates.filter((cv) => cv.country === code).length;
                        return (
                          <button
                            key={code}
                            type="button"
                            onClick={() => openAvailableCvs('cv', 'ALL', code)}
                            className={`group flex w-full min-h-[50px] items-center justify-between gap-3 px-2.5 py-2.5 text-sm transition-colors duration-150 ${
                              active
                                ? 'bg-cream font-semibold text-navy-900'
                                : 'text-ink hover:bg-ivory'
                            }`}
                          >
                            <span className="flex items-center gap-2.5">
                              <FlagIcon code={code} className="h-3.5 w-5" />
                              <span>{pickCountryName(code, lang)}</span>
                            </span>
                            <span className="flex items-center gap-2 text-xs font-medium text-muted tabular-nums">
                              <span>
                                {count} {isAr ? 'سيرة' : isBn ? 'টি সিভি' : 'CVs'}
                              </span>
                              <ArrowIcon
                                className={`h-3.5 w-3.5 text-champagne-600 transition-transform duration-150 ${
                                  isAr ? 'group-hover:-translate-x-0.5' : 'group-hover:translate-x-0.5'
                                }`}
                                aria-hidden="true"
                              />
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </aside>
                </div>
              </div>
            </section>

            {/* 3-Column Trust & Compliance Bar */}
            <section id="trust-guarantee" className="cv-section border-b border-hairline bg-white py-12">
              <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-5 sm:grid-cols-3 sm:divide-x sm:divide-hairline sm:px-8 rtl:sm:divide-x-reverse">
                {[
                  { icon: FileCheck2, title: t.guarantee2Title, desc: t.guarantee2Desc },
                  { icon: Plane, title: t.guarantee3Title, desc: t.guarantee3Desc },
                  { icon: Globe, title: t.guarantee4Title, desc: t.guarantee4Desc },
                ].map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <Reveal key={item.title} delay={idx * 90}>
                      <div className={`flex items-start gap-3.5 ${idx > 0 ? 'sm:ps-8' : ''}`}>
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-600/20 bg-gradient-to-br from-emerald-50 to-champagne-300/35 text-emerald-700 shadow-sm">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div>
                          <h3 className="font-sans text-sm font-semibold text-navy-900">
                            {item.title}
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-muted">{item.desc}</p>
                        </div>
                      </div>
                    </Reveal>
                  );
                })}
              </div>
            </section>

            {/* Colorful Country Live Desks Grid */}
            <section className="cv-section bg-ivory py-16 sm:py-20">
              <div className="mx-auto max-w-6xl px-5 sm:px-8">
                <Reveal>
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">
                        {isAr ? 'البوابات المباشرة لدول الخليج' : isBn ? 'লাইভ গালফ ডেস্ক' : 'Live GCC Desks'}
                      </p>
                      <h2 className="mt-2 text-3xl font-semibold text-navy-900 sm:text-4xl">
                        {t.homePortalHeading}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => openAvailableCvs('cv')}
                      className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-lg border border-emerald-600/30 bg-emerald-50 px-4 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-600 hover:text-white whitespace-nowrap"
                    >
                      <span>{t.tabCvFormat}</span>
                      <ArrowIcon className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </Reveal>

                <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {COUNTRY_ORDER.map((code, idx) => {
                    const count = candidates.filter((cv) => cv.country === code).length;
                    const deskInfo = COUNTRIES[code];
                    return (
                      <Reveal key={code} delay={idx * 70}>
                        <button
                          type="button"
                          onClick={() => openAvailableCvs('cv', 'ALL', code)}
                          className={`luxury-card desk-theme-${code} group relative flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl border border-champagne-400/25 p-6 text-start text-white shadow-[0_20px_44px_-22px_rgba(5,21,46,0.55)]`}
                        >
                          <div
                            className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-champagne-400/15 blur-xl transition-transform duration-500 group-hover:scale-125"
                            aria-hidden="true"
                          />
                          <div>
                            <div className="flex items-center justify-between gap-3">
                              <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-medium backdrop-blur-sm">
                                <FlagIcon code={code} className="h-3.5 w-5" />
                                <span>{pickCountryCity(code, lang)}</span>
                              </span>
                              <span className="font-serif-editorial text-2xl font-bold text-champagne-300 tabular-nums">
                                {count}
                              </span>
                            </div>
                            <h3 className="mt-5 font-serif-editorial text-2xl font-semibold text-white">
                              {pickCountryName(code, lang)}
                            </h3>
                            <p className="mt-1 text-xs text-white/75">
                              {isAr ? deskInfo.avgTimelineAr : isBn ? COUNTRY_BN[code].avgTimeline : deskInfo.avgTimeline}
                            </p>
                          </div>
                          <div className="mt-6 flex items-center justify-between border-t border-white/15 pt-4 text-xs font-semibold text-champagne-300">
                            <span className="tabular-nums">
                              {count} {isAr ? 'سيرة متاحة' : isBn ? 'টি সিভি উপলব্ধ' : 'Live CVs'}
                            </span>
                            <ArrowIcon
                              className={`h-4 w-4 transition-transform duration-200 ${
                                isAr ? 'group-hover:-translate-x-1' : 'group-hover:translate-x-1'
                              }`}
                              aria-hidden="true"
                            />
                          </div>
                        </button>
                      </Reveal>
                    );
                  })}
                </div>

                {/* Live Visa & Deployment Self-Service Tracker Strip */}
                <Reveal delay={110} variant="scale">
                  <div className="royal-banner relative mt-8 flex flex-col justify-between gap-5 rounded-2xl border border-champagne-400/30 p-6 text-white shadow-[0_22px_48px_-22px_rgba(5,21,46,0.55)] sm:flex-row sm:items-center sm:p-8">
                    <div className="relative z-10 flex items-start gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-champagne-400/40 bg-emerald-600/30 backdrop-blur-sm">
                        <SearchCheck className="h-5 w-5 text-champagne-300" aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="font-serif-editorial text-2xl font-semibold text-white">
                          {t.homeTrackHeading}
                        </h3>
                        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-white/80">
                          {t.homeTrackDesc}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openTrackerPage()}
                      className="btn-sheen relative z-10 inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-lg bg-gradient-to-b from-champagne-300 via-champagne-400 to-champagne-500 px-6 text-sm font-semibold text-navy-950 shadow-sm transition-opacity hover:opacity-95 whitespace-nowrap"
                    >
                      <span>{t.homeTrackBtn}</span>
                      <ArrowIcon className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </Reveal>
              </div>
            </section>

            {/* Featured Services Preview (Links to dedicated Services & Process page) */}
            <section className="cv-section bg-white py-16 sm:py-20">
              <div className="mx-auto max-w-6xl px-5 sm:px-8">
                <Reveal>
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div className="max-w-2xl">
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-champagne-600">
                        {isAr ? 'خدماتنا المميزة' : isBn ? 'প্রধান সেবাসমূহ' : 'Core Expertise'}
                      </p>
                      <h2 className="mt-2 text-3xl font-semibold text-navy-900 sm:text-4xl">
                        {t.servicesTitle}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => openPage('services')}
                      className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-lg bg-navy-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap"
                    >
                      <span>
                        {isAr ? 'كل الخدمات والإجراءات' : isBn ? 'সব সার্ভিস ও প্রসেস' : 'View Services & Process'}
                      </span>
                      <ArrowIcon className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </Reveal>

                <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-3">
                  {SERVICE_CARDS.slice(0, 3).map((card, idx) => (
                    <Reveal key={card.key} delay={idx * 70}>
                      <button
                        type="button"
                        onClick={() => handleServiceCardClick(card)}
                        className="luxury-card group flex h-full w-full flex-col items-start rounded-2xl border border-hairline bg-gradient-to-b from-ivory to-white p-6 text-start transition-all hover:border-emerald-600/45 hover:shadow-[0_20px_40px_-20px_rgba(14,124,107,0.28)]"
                      >
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-600/20 bg-emerald-50 transition-transform duration-300 group-hover:scale-105">
                          <ServiceIcon type={card.key} />
                        </div>
                        <h3 className="mt-4 text-2xl font-semibold text-navy-900">
                          {isAr ? card.titleAr : isBn ? SERVICE_CARDS_BN[card.key]?.title ?? card.title : card.title}
                        </h3>
                        <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                          {isAr
                            ? card.descriptionAr
                            : isBn
                              ? SERVICE_CARDS_BN[card.key]?.description ?? card.description
                              : card.description}
                        </p>
                      </button>
                    </Reveal>
                  ))}
                </div>
              </div>
            </section>

            {/* Testimonials Carousel */}
            <section id="testimonials" className="cv-section bg-cream py-20 sm:py-24">
              <div className="mx-auto max-w-4xl px-5 text-center sm:px-8">
                <Reveal>
                  <h2 className="text-3xl font-semibold text-navy-900 sm:text-4xl">
                    {t.reviewsTitle}
                  </h2>
                  <p className="mt-3 text-[15px] text-muted">{t.reviewsSubtitle}</p>
                </Reveal>

                <Reveal variant="scale" delay={80}>
                  <div className="mt-10 rounded-2xl border border-hairline bg-white px-6 py-10 shadow-[0_14px_34px_-22px_rgba(11,31,68,0.16)] sm:px-12 sm:py-12">
                    <div key={activeTestimonial.id} className="animate-fade-swap">
                      <p className="font-serif-editorial text-2xl leading-relaxed text-navy-900 sm:text-3xl">
                        “{isAr
                          ? activeTestimonial.quoteAr
                          : isBn
                            ? TESTIMONIALS_BN[activeTestimonial.id]?.quote ?? activeTestimonial.quote
                            : activeTestimonial.quote}”
                      </p>

                      <div className="mt-7 flex flex-col items-center gap-1 text-sm">
                        <strong className="font-semibold text-navy-900">
                          {isAr
                            ? activeTestimonial.authorAr
                            : isBn
                              ? TESTIMONIALS_BN[activeTestimonial.id]?.author ?? activeTestimonial.author
                              : activeTestimonial.author}
                        </strong>
                        <span className="inline-flex items-center gap-2 text-xs text-muted">
                          <FlagIcon code={activeTestimonial.country} className="h-2.5 w-4" />
                          <span>
                            {isAr
                              ? activeTestimonial.locationAr
                              : isBn
                                ? TESTIMONIALS_BN[activeTestimonial.id]?.location ?? activeTestimonial.location
                                : activeTestimonial.location}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {isAr
                              ? activeTestimonial.serviceAr
                              : isBn
                                ? TESTIMONIALS_BN[activeTestimonial.id]?.service ?? activeTestimonial.service
                                : activeTestimonial.service}
                          </span>
                        </span>
                      </div>
                    </div>

                    <div className="mt-8 flex items-center justify-center gap-4">
                      <button
                        type="button"
                        onClick={() =>
                          setTestimonialIdx(
                            (prev) => (prev - 1 + TESTIMONIALS.length) % TESTIMONIALS.length
                          )
                        }
                        aria-label="Previous testimonial"
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-hairline text-navy-900 transition-colors hover:border-navy-900/40 hover:bg-ivory active:scale-95"
                      >
                        {isAr ? <ArrowRight className="h-4 w-4" /> : <ArrowLeft className="h-4 w-4" />}
                      </button>
                      <div className="flex items-center gap-2">
                        {TESTIMONIALS.map((item, idx) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setTestimonialIdx(idx)}
                            aria-label={`View testimonial from ${item.author}`}
                            className={`h-2 rounded-full transition-all duration-300 ${
                              idx === testimonialIdx
                                ? 'w-7 bg-navy-900'
                                : 'w-2 bg-hairline hover:bg-muted/50'
                            }`}
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setTestimonialIdx((prev) => (prev + 1) % TESTIMONIALS.length)}
                        aria-label="Next testimonial"
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-hairline text-navy-900 transition-colors hover:border-navy-900/40 hover:bg-ivory active:scale-95"
                      >
                        {isAr ? <ArrowLeft className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </Reveal>
              </div>
            </section>

            {/* Royal CTA Banner (Replaces removed Drop-Cap R section) */}
            <section className="royal-banner py-16 text-white sm:py-20">
              <div className="relative z-10 mx-auto flex max-w-5xl flex-col items-center px-5 text-center sm:px-8">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-champagne-300">
                  Al Hasib Overseas · RL-0819
                </p>
                <h2 className="mt-3 text-3xl font-semibold text-white sm:text-4xl">
                  {isAr
                    ? 'هل تبحث عن كوادر موثوقة لعائلتك أو مكتبك؟'
                    : isBn
                      ? 'আপনার পরিবার বা অফিসের জন্য বিশ্বস্ত কর্মী খুঁজছেন?'
                      : 'Ready to Connect with Verified Talent?'}
                </h2>
                <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-white/80">
                  {t.homePortalDesc}
                </p>
                <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => openAvailableCvs('cv')}
                    className="btn-sheen inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-gradient-to-b from-champagne-300 via-champagne-400 to-champagne-500 px-6 text-sm font-semibold text-navy-950 shadow-sm transition-opacity hover:opacity-95 whitespace-nowrap"
                  >
                    <FileText className="h-4 w-4" aria-hidden="true" />
                    <span>{t.tabCvFormat}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openPage('contact')}
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-champagne-300/45 bg-white/10 px-6 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20 whitespace-nowrap"
                  >
                    <span>{t.navContact}</span>
                    <ArrowIcon className="h-4 w-4 text-champagne-300" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </section>
          </>
        ) : null}

        {/* DEDICATED SERVICES & PROCESS PAGE */}
        {pageView === 'services' && (
          <>
            <section className="royal-banner py-16 text-white sm:py-20">
              <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-champagne-300">
                  {t.brandName} · RL-0819
                </p>
                <h1 className="mt-3 text-4xl font-semibold text-white sm:text-5xl">
                  {t.servicesTitle}
                </h1>
                <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-white/80">
                  {t.servicesSubtitle}
                </p>
              </div>
            </section>

            {/* Full Staffing Directory & 6 Service Cards */}
            <section id="services" className="cv-section bg-white py-16 sm:py-20">
              <div className="mx-auto max-w-6xl px-5 sm:px-8">
                <div className="grid grid-cols-1 gap-8 border-y border-hairline py-10 md:grid-cols-3">
                  {DIRECTORY_COLUMNS.map((col, idx) => (
                    <Reveal key={col.title} delay={idx * 80}>
                      <div>
                        <h3 className="text-xl font-semibold text-navy-900">
                          {isAr ? col.titleAr : isBn ? DIRECTORY_BN[idx]?.title ?? col.title : col.title}
                        </h3>
                        <ul className="mt-4 space-y-2.5 text-sm text-muted">
                          {col.items.map((item, itemIdx) => (
                            <li key={item.en} className="flex items-center gap-2.5">
                              <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                              <span>
                                {isAr
                                  ? item.ar
                                  : isBn
                                    ? DIRECTORY_BN[idx]?.items[itemIdx] ?? item.en
                                    : item.en}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </Reveal>
                  ))}
                </div>

                <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {SERVICE_CARDS.map((card, idx) => (
                    <Reveal key={card.key} delay={idx * 65}>
                      <button
                        type="button"
                        onClick={() => handleServiceCardClick(card)}
                        className="luxury-card group flex h-full w-full flex-col items-start rounded-2xl border border-hairline bg-ivory p-6 text-start transition-all hover:border-emerald-600/45 hover:bg-white hover:shadow-[0_20px_40px_-18px_rgba(14,124,107,0.25)]"
                      >
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-600/20 bg-emerald-50 transition-transform duration-300 group-hover:scale-105">
                          <ServiceIcon type={card.key} />
                        </div>
                        <h3 className="mt-4 text-2xl font-semibold text-navy-900">
                          {isAr ? card.titleAr : isBn ? SERVICE_CARDS_BN[card.key]?.title ?? card.title : card.title}
                        </h3>
                        <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                          {isAr
                            ? card.descriptionAr
                            : isBn
                              ? SERVICE_CARDS_BN[card.key]?.description ?? card.description
                              : card.description}
                        </p>
                        <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 transition-colors group-hover:text-champagne-600">
                          <span>
                            {card.roleFilter
                              ? isAr
                                ? 'تصفية السير الذاتية'
                                : isBn
                                  ? 'সিভি ফিল্টার করুন'
                                  : 'Browse Matching CVs'
                              : isAr
                                ? 'استفسار الشركاء'
                                : isBn
                                  ? 'পার্টনার ও টিকেটিং'
                                  : 'Partner & Ticketing Inquiry'}
                          </span>
                          <ArrowIcon
                            className={`h-3.5 w-3.5 transition-transform duration-200 ${
                              isAr ? 'group-hover:-translate-x-1' : 'group-hover:translate-x-1'
                            }`}
                            aria-hidden="true"
                          />
                        </span>
                      </button>
                    </Reveal>
                  ))}
                </div>
              </div>
            </section>

            {/* Training & Standards Split */}
            <section className="cv-section bg-cream">
              <div className="mx-auto grid max-w-6xl grid-cols-1 items-stretch gap-10 px-5 py-20 sm:px-8 lg:grid-cols-12 lg:gap-14 lg:py-24">
                <Reveal variant="scale" className="flex flex-col items-center justify-center lg:col-span-5">
                  <div className="luxury-card w-full max-w-sm overflow-hidden rounded-t-[180px] border border-champagne-400/35 bg-white shadow-[0_24px_54px_-24px_rgba(5,21,46,0.28)]">
                    <div className="aspect-[3/4] w-full overflow-hidden bg-sand">
                      <img
                        src={ASSET_TRAINING}
                        alt="Pristine domestic hospitality training suite in Dhaka"
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.03]"
                      />
                    </div>
                    <div className="p-6 text-center">
                      <BrandMark name={t.brandName} variant="crest" className="mb-3.5" />
                      <h3 className="text-xl font-semibold text-navy-900">{t.split1Title}</h3>
                      <p className="mt-2 text-xs leading-relaxed text-muted">{t.split1CardDesc}</p>
                    </div>
                  </div>
                </Reveal>

                <div className="flex flex-col justify-center lg:col-span-7">
                  <h2 className="text-3xl font-semibold leading-tight text-navy-900 sm:text-4xl">
                    {t.split1Heading}
                  </h2>
                  <p className="mt-5 text-[15px] leading-relaxed text-ink/85">{t.split1Body1}</p>
                  <p className="mt-4 text-[15px] leading-relaxed text-ink/85">{t.split1Body2}</p>
                  <h3 className="mt-7 text-2xl font-semibold text-navy-900">
                    {t.split1Subheading}
                  </h3>
                  <p className="mt-2.5 text-[15px] leading-relaxed text-ink/85">{t.split1Body3}</p>
                  <div className="mt-8">
                    <button
                      type="button"
                      onClick={() => openPage('about')}
                      className="btn-sheen inline-flex min-h-[44px] items-center justify-center rounded-lg bg-emerald-700 px-6 text-sm font-semibold text-white transition-colors hover:bg-emerald-600 whitespace-nowrap"
                    >
                      {t.btnMoreAbout}
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* 5-Step Process Grid */}
            <section id="process" className="royal-banner py-20 text-white sm:py-24">
              <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
                <div className="max-w-2xl">
                  <h2 className="text-3xl font-semibold text-white sm:text-4xl">
                    {t.processTitle}
                  </h2>
                  <p className="mt-3 text-[15px] leading-relaxed text-white/80">
                    {t.processSubtitle}
                  </p>
                </div>

                <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-5">
                  {PROCESS_STEPS.map((item) => (
                    <div
                      key={item.step}
                      className="flex h-full flex-col rounded-xl border border-champagne-400/35 bg-white/[0.08] p-5 backdrop-blur-sm transition-colors hover:border-champagne-300/80"
                    >
                      <span className="font-serif-editorial text-3xl font-semibold text-champagne-300 tabular-nums">
                        {item.step}
                      </span>
                      <h3 className="mt-3 text-xl font-semibold text-white">
                        {isAr ? item.titleAr : isBn ? PROCESS_STEPS_BN[item.step]?.title ?? item.title : item.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-white/80">
                        {isAr
                          ? item.descriptionAr
                          : isBn
                            ? PROCESS_STEPS_BN[item.step]?.description ?? item.description
                            : item.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}

        {/* DEDICATED ABOUT & OFFICES PAGE */}
        {pageView === 'about' && (
          <>
            <section className="royal-banner py-16 text-white sm:py-20">
              <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-champagne-300">
                  Al Hasib Overseas · RL-0819
                </p>
                <h1 className="mt-3 text-4xl font-semibold text-white sm:text-5xl">
                  {t.aboutTitle}
                </h1>
                <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-white/80">
                  {t.aboutCardDesc}
                </p>
              </div>
            </section>

            {/* About Split Section */}
            <section id="about" className="cv-section bg-cream">
              <div className="mx-auto grid max-w-6xl grid-cols-1 items-stretch gap-10 px-5 py-20 sm:px-8 lg:grid-cols-12 lg:gap-14 lg:py-24">
                <Reveal className="order-2 flex flex-col justify-center lg:order-1 lg:col-span-7">
                  <p className="text-[15px] leading-relaxed text-ink/85">{t.aboutBody1}</p>
                  <p className="mt-4 text-[15px] leading-relaxed text-ink/85">{t.aboutBody2}</p>
                  <p className="mt-4 text-[15px] leading-relaxed text-ink/85">{t.aboutBody3}</p>
                  <div className="mt-8 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => scrollToForm('candidate')}
                      className="btn-sheen inline-flex min-h-[44px] items-center justify-center rounded-lg bg-emerald-700 px-6 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-600 whitespace-nowrap"
                    >
                      {t.btnCandidateApp}
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToForm('b2b')}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-navy-900/25 bg-white px-6 text-sm font-semibold text-navy-900 transition-colors hover:bg-ivory whitespace-nowrap"
                    >
                      {t.btnB2bPartner}
                    </button>
                  </div>
                </Reveal>

                <Reveal variant="scale" delay={100} className="order-1 flex flex-col items-center justify-center lg:order-2 lg:col-span-5">
                  <div className="luxury-card w-full max-w-sm overflow-hidden rounded-t-[180px] border border-champagne-400/35 bg-white shadow-[0_24px_54px_-24px_rgba(5,21,46,0.28)]">
                    <div className="aspect-[3/4] w-full overflow-hidden bg-sand">
                      <img
                        src={ASSET_DESK}
                        alt="Safe Track Travels GCC client advisory desk overlooking skyline"
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.03]"
                      />
                    </div>
                    <div className="p-6 text-center">
                      <BrandMark name={t.brandName} variant="crest" className="mb-3.5" />
                      <h3 className="text-xl font-semibold text-navy-900">{t.aboutCardTitle}</h3>
                      <p className="mt-2 text-xs leading-relaxed text-muted">{t.aboutCardDesc}</p>
                    </div>
                  </div>
                </Reveal>
              </div>
            </section>

            {/* Our Approach Pillars */}
            <section id="approach" className="cv-section bg-white py-20 sm:py-24">
              <div className="mx-auto max-w-6xl px-5 sm:px-8">
                <Reveal>
                  <div className="max-w-2xl">
                    <h2 className="text-3xl font-semibold text-navy-900 sm:text-4xl">
                      {t.approachTitle}
                    </h2>
                    <p className="mt-3 text-[15px] leading-relaxed text-muted">
                      {t.approachSubtitle}
                    </p>
                  </div>
                </Reveal>

                <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
                  {APPROACH_ITEMS.map((item, idx) => (
                    <Reveal key={item.number} delay={idx * 65}>
                      <div className="flex h-full flex-col rounded-2xl border border-hairline bg-ivory p-6 transition-colors hover:border-emerald-600/40">
                        <span className="font-serif-editorial text-3xl font-semibold text-champagne-600 tabular-nums">
                          {item.number}
                        </span>
                        <h3 className="mt-2.5 text-2xl font-semibold text-navy-900">
                          {isAr ? item.titleAr : isBn ? APPROACH_BN[item.number]?.title ?? item.title : item.title}
                        </h3>
                        <p className="mt-2.5 text-[15px] leading-relaxed text-muted">
                          {isAr
                            ? item.descriptionAr
                            : isBn
                              ? APPROACH_BN[item.number]?.description ?? item.description
                              : item.description}
                        </p>
                      </div>
                    </Reveal>
                  ))}
                </div>
              </div>
            </section>

            {/* Locations & Branch Network */}
            <section id="offices" className="cv-section bg-ivory py-20 sm:py-24">
              <div className="mx-auto max-w-6xl px-5 sm:px-8">
                <div className="max-w-2xl">
                  <h2 className="text-3xl font-semibold text-navy-900 sm:text-4xl">
                    {t.officesTitle}
                  </h2>
                  <p className="mt-3 text-[15px] leading-relaxed text-muted">
                    {t.officesSubtitle}
                  </p>
                </div>

                <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <div className="rounded-2xl border border-hairline bg-white p-7 shadow-sm">
                    <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
                      <FlagIcon code="BD" />
                      <span>{t.hqTag}</span>
                    </div>
                    <h3 className="mt-2 text-3xl font-semibold text-navy-900">
                      {isAr ? HQ_OFFICE.nameAr : isBn ? HQ_OFFICE_BN.name : HQ_OFFICE.name}
                    </h3>
                    <p className="mt-1 text-sm font-medium text-navy-900/80">
                      {isAr ? HQ_OFFICE.subtitleAr : isBn ? HQ_OFFICE_BN.subtitle : HQ_OFFICE.subtitle}
                    </p>
                    <div className="mt-5 space-y-2 border-t border-hairline pt-4 text-sm text-ink/85">
                      <p>{isAr ? HQ_OFFICE.addressAr : isBn ? HQ_OFFICE_BN.address : HQ_OFFICE.address}</p>
                      <p className="text-xs text-muted">
                        {isAr ? HQ_OFFICE.hoursAr : isBn ? HQ_OFFICE_BN.hours : HQ_OFFICE.hours}
                      </p>
                    </div>
                    <div className="mt-5 flex flex-wrap gap-4 text-sm">
                      <a
                        href={`tel:${HQ_OFFICE.phone}`}
                        dir="ltr"
                        className="inline-flex items-center gap-1.5 font-semibold text-navy-900 hover:text-emerald-700 tabular-nums"
                      >
                        <Phone className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                        {HQ_OFFICE.phone}
                      </a>
                      <a
                        href={`mailto:${HQ_OFFICE.email}`}
                        dir="ltr"
                        className="inline-flex items-center gap-1.5 font-semibold text-navy-900 hover:text-emerald-700"
                      >
                        <Mail className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                        {HQ_OFFICE.email}
                      </a>
                    </div>
                  </div>

                  <div className={`desk-theme-${country} rounded-2xl border border-champagne-400/30 p-7 text-white shadow-[0_22px_48px_-22px_rgba(5,21,46,0.55)]`}>
                    <div className="flex items-center gap-2 text-xs font-medium text-champagne-300">
                      <FlagIcon code={country} />
                      <span>{t.activeDeskTag}</span>
                    </div>
                    <h3 className="mt-2 text-3xl font-semibold text-white">
                      {`${pickCountryCity(country, lang)} · ${pickCountryName(country, lang)}`}
                    </h3>
                    <p className="mt-1 text-sm font-medium text-white/80">
                      {isAr ? activeDesk.deskLabelAr : isBn ? activeDeskBn.deskLabel : activeDesk.deskLabel}
                    </p>
                    <div className="mt-5 space-y-2 border-t border-white/15 pt-4 text-sm text-white/90">
                      <p>{isAr ? activeDesk.addressAr : isBn ? activeDeskBn.address : activeDesk.address}</p>
                      <p className="text-xs text-white/70">
                        {isAr ? activeDesk.hoursAr : isBn ? activeDeskBn.hours : activeDesk.hours}
                      </p>
                    </div>
                    <dl className="mt-5 grid grid-cols-1 gap-3 border-t border-white/15 pt-4 text-xs sm:grid-cols-12 sm:gap-4">
                      <div className="sm:col-span-4">
                        <dt className="text-white/70">{t.avgTimelineLabel}</dt>
                        <dd className="mt-0.5 text-sm font-semibold text-champagne-300 tabular-nums">
                          {isAr ? activeDesk.avgTimelineAr : isBn ? activeDeskBn.avgTimeline : activeDesk.avgTimeline}
                        </dd>
                      </div>
                      <div className="sm:col-span-8">
                        <dt className="text-white/70">{t.salaryBandLabel}</dt>
                        <dd className="mt-0.5 text-[13px] font-semibold leading-snug text-champagne-300 tabular-nums sm:text-sm">
                          {isAr ? activeDesk.typicalSalaryAr : isBn ? activeDeskBn.typicalSalary : activeDesk.typicalSalary}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
                  {COUNTRY_ORDER.map((code) => {
                    const c = COUNTRIES[code];
                    const active = code === country;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => handleSelectCountry(code)}
                        className={`flex flex-col items-start rounded-xl border p-4 text-start transition-all ${
                          active
                            ? `desk-theme-${code} border-champagne-400/50 text-white shadow-md`
                            : 'border-hairline bg-white text-navy-900 hover:border-emerald-600/40'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <FlagIcon code={code} />
                          <span className="text-sm font-semibold">
                            {pickCountryName(code, lang)}
                          </span>
                        </div>
                        <span className={`mt-1 text-xs ${active ? 'text-white/80' : 'text-muted'}`}>
                          {pickCountryCity(code, lang)} ·{' '}
                          {isAr ? c.avgTimelineAr : isBn ? COUNTRY_BN[code].avgTimeline : c.avgTimeline}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          </>
        )}

        {/* DEDICATED CONTACT & FAQ PAGE */}
        {pageView === 'contact' && (
          <>
            <section className="royal-banner py-16 text-white sm:py-20">
              <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-champagne-300">
                  {t.hqTag} · {HQ_OFFICE.phone}
                </p>
                <h1 className="mt-3 text-4xl font-semibold text-white sm:text-5xl">
                  {t.navContact} & {t.navFaq}
                </h1>
                <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-white/80">
                  {t.officesSubtitle}
                </p>
              </div>
            </section>

            {/* Triple-Tab Inquiry Form */}
            <Suspense
              fallback={
                <section id="request-worker" className="cv-section bg-cream py-20">
                  <div className="mx-auto max-w-4xl px-5 sm:px-8">
                    <div className="h-[320px] rounded-2xl border border-hairline bg-white/70" />
                  </div>
                </section>
              }
            >
              <InquirySection
                lang={lang}
                activeCountry={country}
                activeTab={inquiryTab}
                prefillCvCode={prefillCvCode}
                onChangeTab={setInquiryTab}
              />
            </Suspense>

            {/* FAQ Accordion */}
            <section id="faq" className="cv-section bg-white py-20 sm:py-24">
              <div className="mx-auto max-w-4xl px-5 sm:px-8">
                <Reveal>
                  <div className="mx-auto max-w-2xl text-center">
                    <h2 className="text-3xl font-semibold text-navy-900 sm:text-4xl">
                      {t.faqTitle}
                    </h2>
                    <p className="mt-3 text-[15px] text-muted">{t.faqSubtitle}</p>
                  </div>
                </Reveal>

                <div className="mt-12 divide-y divide-hairline border-y border-hairline">
                  {FAQ_ITEMS.map((item) => {
                    const open = openFaqId === item.id;
                    return (
                      <div key={item.id}>
                        <button
                          type="button"
                          onClick={() => setOpenFaqId(open ? '' : item.id)}
                          aria-expanded={open}
                          className="flex w-full min-h-[60px] items-center justify-between gap-4 py-5 text-start transition-colors hover:text-emerald-700"
                        >
                          <span className="font-serif-editorial text-xl font-semibold text-navy-900 sm:text-2xl">
                            {isAr
                              ? item.questionAr
                              : isBn
                                ? FAQ_BN[item.id]?.question ?? item.question
                                : item.question}
                          </span>
                          <ChevronDown
                            className={`h-5 w-5 shrink-0 text-emerald-600 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                              open ? 'rotate-180' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                        <div className={`st-accordion-panel ${open ? 'is-open' : ''}`}>
                          <div className="st-accordion-inner">
                            <div className="pb-6 text-[15px] leading-relaxed text-muted">
                              {isAr
                                ? item.answerAr
                                : isBn
                                  ? FAQ_BN[item.id]?.answer ?? item.answer
                                  : item.answer}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Executive Gulf Royal Luxury Footer */}
      <footer className="border-t border-champagne-400/25 bg-gradient-to-br from-[#041126] via-navy-950 to-[#063830] py-14 text-white">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="flex flex-col items-start justify-between gap-8 border-b border-white/15 pb-9 lg:flex-row lg:items-center lg:gap-12">
            <div className="shrink-0">
              <BrandMark
                name={t.brandName}
                variant="dark"
                size="md"
                plaque
                subtitle="Al Hasib Overseas · Govt. Approved RL-0819"
              />
            </div>

            <nav
              className="flex flex-wrap items-center gap-x-6 gap-y-2.5 text-sm text-white/75"
              aria-label="Footer Navigation"
            >
              <button
                type="button"
                onClick={() => openPage('about')}
                className="transition-colors hover:text-champagne-300"
              >
                {t.navAbout}
              </button>
              <button
                type="button"
                onClick={() => openAvailableCvs('cv')}
                className="transition-colors hover:text-champagne-300"
              >
                {t.navCvs}
              </button>
              <button
                type="button"
                onClick={() => openAvailableCvs('video')}
                className="transition-colors hover:text-champagne-300"
              >
                {t.tabVideoSession}
              </button>
              <button
                type="button"
                onClick={() => openTrackerPage()}
                className="transition-colors hover:text-champagne-300"
              >
                {t.navTrack}
              </button>
              <button
                type="button"
                onClick={() => openPage('services')}
                className="transition-colors hover:text-champagne-300"
              >
                {t.navServices}
              </button>
              <button
                type="button"
                onClick={() => openPage('contact')}
                className="transition-colors hover:text-champagne-300"
              >
                {t.navContact}
              </button>
              {COUNTRY_ORDER.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => openAvailableCvs('cv', 'ALL', code)}
                  className="transition-colors hover:text-champagne-300"
                >
                  {pickCountryName(code, lang)}
                </button>
              ))}
              <button
                type="button"
                onClick={openAdminPortal}
                className="inline-flex items-center gap-1 font-medium text-champagne-300 transition-colors hover:text-champagne-400"
              >
                <Lock className="h-3 w-3" aria-hidden="true" />
                <span>{t.adminPortalLink}</span>
              </button>
            </nav>
          </div>

          <div className="mt-6 flex flex-col items-start justify-between gap-3 text-xs text-white/60 sm:flex-row sm:items-center">
            <div>© 2026 Safe Track Travels. {t.footerRights}</div>
            <div className="flex flex-wrap items-center gap-2 tabular-nums">
              <span>{isAr ? HQ_OFFICE.addressAr : isBn ? HQ_OFFICE_BN.address : '32, Nayapaltan, Dhaka-1000'}</span>
              <span aria-hidden="true">·</span>
              <a href={`tel:${HQ_OFFICE.phone}`} dir="ltr" className="transition-colors hover:text-champagne-300">
                {HQ_OFFICE.phone}
              </a>
              <span aria-hidden="true">·</span>
              <a href={`mailto:${HQ_OFFICE.email}`} dir="ltr" className="transition-colors hover:text-champagne-300">
                {HQ_OFFICE.email}
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* Compact Floating Scroll-to-Top, Call & WhatsApp Actions */}
      <div
        className={`fixed bottom-5 z-30 flex flex-col gap-2.5 ${isAr ? 'left-5' : 'right-5'}`}
        aria-label="Quick Contact Actions"
      >
        {showBackTop && (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label={isAr ? 'العودة للأعلى' : isBn ? 'উপরে যান' : 'Back to top'}
            title={isAr ? 'العودة للأعلى' : isBn ? 'উপরে যান' : 'Back to top'}
            className="animate-backdrop-in flex h-10 w-10 self-center items-center justify-center rounded-full border border-champagne-400/50 bg-[#071633]/90 text-champagne-300 shadow-lg backdrop-blur-sm transition-transform hover:scale-105 hover:bg-navy-900"
          >
            <ArrowUp className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
        <a
          href={`tel:${HQ_OFFICE.phone}`}
          aria-label="Call Safe Track Travels"
          title="Call Desk"
          className="flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-navy-900 text-white shadow-lg transition-transform hover:scale-105"
        >
          <Phone className="h-5 w-5" aria-hidden="true" />
        </a>
        <a
          href={`https://api.whatsapp.com/send?phone=${HQ_OFFICE.whatsapp}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp Safe Track Travels"
          title="WhatsApp Desk"
          className="wa-pulse-ring flex h-12 w-12 items-center justify-center rounded-full bg-[#128C7E] text-white shadow-lg transition-transform duration-200 hover:scale-105"
        >
          <MessageCircle className="h-5 w-5" aria-hidden="true" />
        </a>
      </div>

      {/* Live Selection Bag Confirmation Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="toast-in fixed bottom-6 left-1/2 z-50 flex items-center gap-3 rounded-xl border border-champagne-400/35 bg-gradient-to-r from-[#050f24] via-navy-900 to-[#0d224c] px-4 py-3 text-xs text-white shadow-[0_18px_40px_-14px_rgba(3,10,26,0.85)] backdrop-blur-md"
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-champagne-400/20 text-champagne-300">
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span className="whitespace-nowrap font-medium">
            <strong dir="ltr" className="text-champagne-300">
              {toast.code}
            </strong>{' '}
            {toast.added
              ? isAr
                ? 'أُضيف إلى قائمة الاختيار'
                : isBn
                  ? 'সিলেকশন ব্যাগে যুক্ত হয়েছে'
                  : 'added to your selection'
              : isAr
                ? 'أُزيل من قائمة الاختيار'
                : isBn
                  ? 'সিলেকশন ব্যাগ থেকে সরানো হয়েছে'
                  : 'removed from selection'}
          </span>
          {toast.added && (
            <button
              type="button"
              onClick={() => {
                setToast(null);
                setBagOpen(true);
              }}
              className="shrink-0 rounded-md bg-champagne-400 px-2.5 py-1 text-[11px] font-semibold text-navy-950 transition-opacity hover:opacity-90 whitespace-nowrap"
            >
              {isAr ? 'عرض القائمة' : isBn ? 'ব্যাগ দেখুন' : 'View Bag'}
            </button>
          )}
        </div>
      )}

      {/* Full-Screen Navigation Overlay (Lazy-loaded on open) */}
      {navOpen && (
        <Suspense fallback={null}>
          <NavOverlay
            open={navOpen}
            lang={lang}
            activeCountry={country}
            logoSrc={OFFICIAL_LOGO_URL}
            onClose={() => setNavOpen(false)}
            onSelectCountry={handleSelectCountry}
            onChangeLang={setLang}
            onNavigateHome={goHomeAndScroll}
            onNavigatePage={openPage}
            onNavigateCvs={(tab = 'cv') => openAvailableCvs(tab)}
            onNavigateTrack={() => openTrackerPage()}
            onNavigateAdmin={openAdminPortal}
          />
        </Suspense>
      )}

      {/* Full CV Modal (Lazy-loaded only when opened) */}
      {selectedCv && (
        <Suspense fallback={null}>
          <CvModal
            candidate={selectedCv}
            lang={lang}
            isShortlisted={shortlist.includes(selectedCv.code)}
            onChangeLang={setLang}
            onClose={() => {
              setSelectedCv(null);
              if (pageView === 'cvs') syncUrlParams('cvs', country);
            }}
            onToggleShortlist={handleToggleShortlist}
            onRequestCandidate={(cv) => {
              if (!shortlist.includes(cv.code)) handleToggleShortlist(cv.code);
              setSelectedCv(null);
              setBagOpen(true);
            }}
            onOpenBag={() => {
              setSelectedCv(null);
              setBagOpen(true);
            }}
            onOpenVideo={(cv) => {
              setSelectedCv(null);
              setSelectedVideoCv(cv);
              syncUrlParams('cvs', cv.country);
            }}
          />
        </Suspense>
      )}

      {/* Video Session Preview Modal (Lazy-loaded only when opened) */}
      {selectedVideoCv && (
        <Suspense fallback={null}>
          <VideoSessionModal
            candidate={selectedVideoCv}
            lang={lang}
            isShortlisted={shortlist.includes(selectedVideoCv.code)}
            onClose={() => setSelectedVideoCv(null)}
            onOpenCv={(cv) => {
              setSelectedVideoCv(null);
              setSelectedCv(cv);
              syncUrlParams('cvs', cv.country, cv.code);
            }}
            onToggleShortlist={handleToggleShortlist}
            onOpenBag={() => {
              setSelectedVideoCv(null);
              setBagOpen(true);
            }}
            onRequestInterview={(cv) => {
              if (!shortlist.includes(cv.code)) handleToggleShortlist(cv.code);
              setSelectedVideoCv(null);
              setBagOpen(true);
            }}
          />
        </Suspense>
      )}
      {/* Slide-Over Luxury Candidate Selection Bag Drawer (Lazy-loaded on open) */}
      {bagOpen && (
        <Suspense fallback={null}>
          <ShortlistDrawer
            open={bagOpen}
            candidates={candidates}
            shortlist={shortlist}
            lang={lang}
            clientSession={clientSession}
            onSwitchClient={handleSwitchClient}
            onClose={() => setBagOpen(false)}
            onRemove={handleToggleShortlist}
            onClearAll={handleClearAllShortlist}
            onOpenCv={(cv) => {
              setSelectedVideoCv(null);
              setSelectedCv(cv);
              syncUrlParams('cvs', cv.country, cv.code);
            }}
            onOpenVideo={(cv) => {
              setSelectedCv(null);
              setSelectedVideoCv(cv);
              syncUrlParams('cvs', cv.country);
            }}
            onSubmitAll={(codesCsv) => scrollToForm('employer', codesCsv)}
            onBrowseCvs={() => openAvailableCvs('cv')}
          />
        </Suspense>
      )}
      {/* Quick Client ID Registration Modal (gates Add to Bag; viewing stays public!) */}
      {clientAuthOpen && (
        <Suspense fallback={null}>
          <ClientAuthModal
            open={clientAuthOpen}
            lang={lang}
            activeCountry={country}
            pendingCvCode={pendingAddCode}
            existingShortlist={shortlist}
            onClose={() => {
              setClientAuthOpen(false);
              setPendingAddCode('');
            }}
            onAuthenticated={handleClientAuthenticated}
          />
        </Suspense>
      )}
    </div>
  );
}
