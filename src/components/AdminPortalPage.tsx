import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  ArrowLeft,
  Bell,
  BellOff,
  Check,
  Database,
  Download,
  Eye,
  EyeOff,
  Inbox,
  Link2,
  Loader2,
  LogOut,
  Mail,
  MessageCircle,
  Pencil,
  Phone,
  Plane,
  Plus,
  RefreshCw,
  ScanText,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  CANDIDATE_CVS,
  type AvailabilityStatus,
  type CandidateCV,
  type CountryCode,
  type ExperienceLevel,
  type LangCode,
  type ReligionType,
  type WorkerRole,
} from '../data/siteData';
import { getCandidateMedia } from '../data/candidateMedia';
import { parseExperienceHistory, type ExperienceEntry } from '../data/resumeDefaults';
import { auth, BOOTSTRAP_ADMIN_EMAIL, googleProvider } from '../lib/firebase';
import {
  checkIsAdminUser,
  deleteCandidateDoc,
  deleteInquiryDoc,
  fetchAdminsList,
  fetchAllCandidatesAdmin,
  fetchAllDeploymentsAdmin,
  fetchInquiriesAdmin,
  saveAdminUser,
  saveCandidate,
  seedInitialCandidates,
  subscribeInquiriesAdmin,
  updateCandidateQuickStatus,
  updateInquiryAdmin,
  type CandidatePayloadInput,
  type InquiryStatus,
  type InquiryType,
  type StoredAdminUser,
  type StoredCandidate,
  type StoredDeployment,
  type StoredInquiry,
} from '../lib/firestoreService';
import { isValidPhotoUrl } from '../lib/validation';
import { uploadCandidateImage, uploadCandidateVideo } from '../lib/mediaUpload';
import { scanPassportForOcr } from '../lib/passportOcr';
import {
  buildCandidateShareUrl,
  isValidHttpsVideoUrl,
  parseVideoUrl,
} from '../lib/videoUtils';
import { downloadCsvFile } from '../lib/csvExport';
import { BrandMark } from './BrandMark';
import { FlagIcon } from './FlagIcon';
import { AdminClientsTab } from './AdminClientsTab';
import { AdminDeploymentsTab } from './AdminDeploymentsTab';
import { AdminTastabitTab } from './AdminTastabitTab';
import { CvModal } from './CvModal';
import { VideoSessionModal } from './VideoSessionModal';

const PORTRAIT_PRESETS = [
  { label: 'Studio 1', url: '/src/assets/images/applicant_portrait_1_1797667848980.jpg' },
  { label: 'Studio 2', url: '/src/assets/images/applicant_portrait_2_1797667849394.jpg' },
  { label: 'Studio 3', url: '/src/assets/images/applicant_portrait_3_1797667849562.jpg' },
  { label: 'Studio 4', url: '/src/assets/images/applicant_portrait_4_1797667849416.jpg' },
  { label: 'Studio 5', url: '/src/assets/images/applicant_portrait_5_1797667849531.jpg' },
  { label: 'Studio 6', url: '/src/assets/images/applicant_portrait_6_1797667850957.jpg' },
];

const FULL_BODY_PRESETS = [
  { label: 'Full Body 1', url: '/src/assets/images/fullbody_portrait_1_1797839544752.jpg' },
  { label: 'Full Body 2', url: '/src/assets/images/fullbody_portrait_2_1797839545437.jpg' },
  { label: 'Full Body 3', url: '/src/assets/images/fullbody_portrait_3_1797839546821.jpg' },
];

const ROLES: WorkerRole[] = [
  'Housemaid',
  'Nanny & Babysitter',
  'Cook & Housekeeper',
  'Elderly Caregiver',
  'General Domestic Worker',
];

const STATUSES: AvailabilityStatus[] = ['CV Sent', 'Ready to Travel', 'Visa Processing'];
const COUNTRIES_LIST: CountryCode[] = ['QA', 'SA', 'KW', 'JO'];
const AGE_OPTIONS: number[] = Array.from({ length: 48 }, (_, i) => 18 + i); // 18–65
const WEIGHT_OPTIONS: string[] = Array.from({ length: 76 }, (_, i) => `${35 + i} KG`); // 35–110 KG
const HEIGHT_OPTIONS: { value: string; label: string; totalInches: number }[] = Array.from(
  { length: 21 },
  (_, i) => {
    const totalInches = 54 + i; // 4'6" (54 INCH) to 6'2" (74 INCH)
    const ft = Math.floor(totalInches / 12);
    const inch = totalInches % 12;
    const label = `${ft}'${inch}" (${totalInches} INCH)`;
    return { value: label, label, totalInches };
  }
);
const EXPERIENCE_YEARS_OPTIONS: { en: string; ar: string }[] = [
  { en: 'Fresher (0 Years)', ar: 'حديثة (بدون خبرة)' },
  { en: '1 Year', ar: 'سنة واحدة' },
  { en: '2 Years', ar: 'سنتان' },
  { en: '3 Years', ar: '3 سنوات' },
  { en: '4 Years', ar: '4 سنوات' },
  { en: '5 Years', ar: '5 سنوات' },
  { en: '6 Years', ar: '6 سنوات' },
  { en: '7 Years', ar: '7 سنوات' },
  { en: '8 Years', ar: '8 سنوات' },
  { en: '9 Years', ar: '9 سنوات' },
  { en: '10+ Years', ar: '10+ سنوات' },
];
const PRIOR_LOCATION_OPTIONS: { en: string; ar: string }[] = [
  { en: 'Qatar', ar: 'قطر' },
  { en: 'Saudi Arabia', ar: 'السعودية' },
  { en: 'Kuwait', ar: 'الكويت' },
  { en: 'Jordan', ar: 'الأردن' },
  { en: 'UAE', ar: 'الإمارات' },
  { en: 'Oman', ar: 'عُمان' },
  { en: 'Bahrain', ar: 'البحرين' },
  { en: 'Lebanon', ar: 'لبنان' },
];

function normalizeCountryOnly(raw?: string): { en: string; ar?: string } {
  const clean = (raw || '').trim();
  if (!clean) return { en: 'Qatar', ar: 'قطر' };
  const exact = PRIOR_LOCATION_OPTIONS.find(
    (opt) => opt.en.toLowerCase() === clean.toLowerCase()
  );
  if (exact) return exact;
  // Convert legacy "City, Country" (e.g. "Doha, Qatar") to "Country"
  const afterComma = clean.includes(',') ? clean.split(',').pop()?.trim() || clean : clean;
  const byCountry = PRIOR_LOCATION_OPTIONS.find(
    (opt) => opt.en.toLowerCase() === afterComma.toLowerCase()
  );
  if (byCountry) return byCountry;
  return { en: afterComma };
}

function normalizeHeightOption(raw?: string): string {
  const clean = (raw || '').trim();
  if (!clean) return `5'1" (61 INCH)`;
  const exact = HEIGHT_OPTIONS.find((h) => h.value === clean);
  if (exact) return exact.value;
  // Convert legacy "61 INCH" or "61" to "5'1\" (61 INCH)"
  const inchOnly = clean.match(/^(\d{2})(?:\s*(?:in|inch|inches))?$/i);
  if (inchOnly) {
    const n = Number(inchOnly[1]);
    const match = HEIGHT_OPTIONS.find((h) => h.totalInches === n);
    if (match) return match.value;
  }
  // Convert "5'2\"" or "5 ft 2 in"
  const ftIn = clean.match(/^(\d)\s*(?:'|ft|feet)\s*(\d{1,2})\s*(?:"|in|inch)?$/i);
  if (ftIn) {
    const total = Number(ftIn[1]) * 12 + Number(ftIn[2]);
    const match = HEIGHT_OPTIONS.find((h) => h.totalInches === total);
    if (match) return match.value;
  }
  return clean;
}

const DEFAULT_EXPERIENCE_ROW: ExperienceEntry = {
  country: 'Qatar',
  countryAr: 'قطر',
  years: '3 Years',
  yearsAr: '3 سنوات',
};

function parseNumericYears(label?: string): number {
  if (!label) return 0;
  if (/fresher/i.test(label)) return 0;
  const match = label.match(/(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : 0;
}

function summarizeExperienceRows(rows: ExperienceEntry[]) {
  const validRows = rows
    .map((row) => ({
      country: row.country.trim(),
      countryAr: (row.countryAr || '').trim(),
      years: row.years.trim(),
      yearsAr: (row.yearsAr || '').trim(),
    }))
    .filter((row) => row.country.length > 0 && row.years.length > 0)
    .slice(0, 6);

  if (validRows.length === 0) {
    return {
      experienceHistory: '',
      priorCountry: 'Fresher',
      priorCountryAr: 'حديثة',
      experienceYears: 'Fresher (0 Years)',
      experienceYearsAr: 'حديثة (بدون خبرة)',
      experienceLevel: 'Fresher' as ExperienceLevel,
      totalYears: 0,
      count: 0,
    };
  }

  const totalYears = validRows.reduce((sum, r) => sum + parseNumericYears(r.years), 0);
  const hasPlus = validRows.some((r) => /\+/.test(r.years));

  const joinedEn = validRows.map((r) => r.country).join(' · ');
  const joinedAr = validRows.map((r) => r.countryAr || r.country).join(' · ');

  let yearsEn = validRows[0].years;
  let yearsAr = validRows[0].yearsAr || validRows[0].years;

  if (validRows.length > 1) {
    if (totalYears === 0) {
      yearsEn = 'Fresher (0 Years)';
      yearsAr = 'حديثة (بدون خبرة)';
    } else if (totalYears === 1 && !hasPlus) {
      yearsEn = '1 Year';
      yearsAr = 'سنة واحدة';
    } else {
      const formatted = Number.isInteger(totalYears) ? String(totalYears) : totalYears.toFixed(1);
      yearsEn = `${formatted}${hasPlus ? '+' : ''} Years`;
      yearsAr = `${formatted}${hasPlus ? '+' : ''} سنوات`;
    }
  }

  const clip = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1).trim()}…` : s);

  const compactRows = validRows.map((r) => ({
    country: r.country,
    ...(r.countryAr ? { countryAr: r.countryAr } : {}),
    years: r.years,
    ...(r.yearsAr ? { yearsAr: r.yearsAr } : {}),
  }));

  return {
    experienceHistory: JSON.stringify(compactRows),
    priorCountry: clip(joinedEn, 80),
    priorCountryAr: clip(joinedAr, 100),
    experienceYears: clip(yearsEn, 40),
    experienceYearsAr: clip(yearsAr, 60),
    experienceLevel: (totalYears === 0 ? 'Fresher' : 'Experienced') as ExperienceLevel,
    totalYears,
    count: validRows.length,
  };
}

interface AdminPortalPageProps {
  lang: LangCode;
  onBackHome: () => void;
  onCatalogUpdated: () => Promise<void> | void;
}

type AdminTab = 'candidates' | 'deployments' | 'inquiries' | 'clients' | 'sync' | 'staff';

function emptyCandidateForm(country: CountryCode = 'QA'): CandidatePayloadInput {
  return {
    code: `ST-${country}-`,
    name: '',
    country,
    role: 'Housemaid',
    status: 'Ready to Travel',
    experienceLevel: 'Experienced',
    experienceYears: '3 Years',
    experienceYearsAr: '3 سنوات',
    priorCountry: 'Qatar',
    priorCountryAr: 'قطر',
    religion: 'Muslim',
    age: 29,
    nationality: 'Bangladeshi',
    nationalityAr: 'بنغلاديشية',
    maritalStatus: 'Married',
    maritalStatusAr: 'متزوجة',
    education: 'Secondary School',
    educationAr: 'الثانوية العامة',
    languages: ['Bengali', 'Arabic (Conversational)'],
    skills: ['Deep Cleaning', 'Laundry & Ironing'],
    skillsAr: ['التنظيف العميق', 'الغسيل والكي'],
    skillsBn: [],
    summary: '',
    summaryAr: '',
    summaryBn: '',
    gamcaStatus: 'Cleared',
    bmetStatus: 'Approved',
    contractPeriod: '2 Years',
    salaryExpectation: 'QAR 1,000 / mo',
    passportValidUntil: '2030',
    photoUrl: PORTRAIT_PRESETS[0].url,
    fullBodyPhotoUrl: FULL_BODY_PRESETS[0].url,
    passportNo: '',
    passportExpiryDate: '',
    resumeDate: '15 Jun 2026',
    gender: 'FEMALE',
    noOfKids: '00',
    weightKg: '55 KG',
    heightInch: `5'1" (61 INCH)`,
    mobileNo: '',
    arabicLevel: 'BASIC',
    englishLevel: 'NO',
    videoUrl: '',
    videoDuration: '01:45',
    videoTopic: 'Self-Introduction & Household Experience',
    videoTopicAr: 'تعريف شخصي وخبرة منزلية',
    videoNote: 'Studio self-introduction recorded at Dhaka orientation desk.',
    videoNoteAr: 'فيديو تعريفي مسجل في مكتب دكا.',
    published: true,
  };
}

export function AdminPortalPage({
  lang,
  onBackHome,
  onCatalogUpdated,
}: AdminPortalPageProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [tab, setTab] = useState<AdminTab>('candidates');
  const [loadingData, setLoadingData] = useState(false);
  const [actionNotice, setActionNotice] = useState('');
  const [actionError, setActionError] = useState('');

  // Candidates state
  const [candidates, setCandidates] = useState<StoredCandidate[]>([]);
  const [candCountryFilter, setCandCountryFilter] = useState<'ALL' | CountryCode>('ALL');
  const [candSearch, setCandSearch] = useState('');
  const [editingCandidateId, setEditingCandidateId] = useState<string | null>(null);
  const [showCandidateForm, setShowCandidateForm] = useState(false);
  const [previewCandidate, setPreviewCandidate] = useState<CandidateCV | null>(null);
  const [previewVideoCandidate, setPreviewVideoCandidate] = useState<CandidateCV | null>(null);
  const [previewLang, setPreviewLang] = useState<LangCode>(lang);
  const [formState, setFormState] = useState<CandidatePayloadInput>(emptyCandidateForm('QA'));
  const [experienceRows, setExperienceRows] = useState<ExperienceEntry[]>([
    { ...DEFAULT_EXPERIENCE_ROW },
  ]);
  const [languagesText, setLanguagesText] = useState('Bengali, Arabic (Conversational)');
  const [skillsText, setSkillsText] = useState('Deep Cleaning, Laundry & Ironing');
  const [skillsArText, setSkillsArText] = useState('التنظيف العميق، الغسيل والكي');
  const [skillsBnText, setSkillsBnText] = useState('');
  const [savingCandidate, setSavingCandidate] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Deployments state
  const [deployments, setDeployments] = useState<StoredDeployment[]>([]);

  // Inquiries state
  const [inquiries, setInquiries] = useState<StoredInquiry[]>([]);
  const [inqTypeFilter, setInqTypeFilter] = useState<'ALL' | InquiryType>('ALL');
  const [inqStatusFilter, setInqStatusFilter] = useState<'ALL' | InquiryStatus>('ALL');
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});

  // Live instant inquiry notification state
  const [alertsEnabled, setAlertsEnabled] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('st_admin_alerts_enabled') === '1';
    } catch {
      return false;
    }
  });
  const [liveAlertInquiry, setLiveAlertInquiry] = useState<StoredInquiry | null>(null);

  // Direct Storage upload state for portrait, full-body photo, and intro video
  const [uploadProgress, setUploadProgress] = useState<{
    photo: number | null;
    fullbody: number | null;
    video: number | null;
  }>({ photo: null, fullbody: null, video: null });
  const [uploadError, setUploadError] = useState<{
    photo: string;
    fullbody: string;
    video: string;
  }>({ photo: '', fullbody: '', video: '' });
  const [uploadSuccess, setUploadSuccess] = useState<{
    photo: string;
    fullbody: string;
    video: string;
  }>({ photo: '', fullbody: '', video: '' });

  // Passport OCR auto-fill state
  const [ocrBusy, setOcrBusy] = useState(false);
  const [ocrError, setOcrError] = useState('');
  const [ocrSummary, setOcrSummary] = useState('');

  // Staff state
  const [adminsList, setAdminsList] = useState<StoredAdminUser[]>([]);
  const [newStaffUid, setNewStaffUid] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffName, setNewStaffName] = useState('');

  const showToast = (msg: string) => {
    setActionNotice(msg);
    window.setTimeout(() => setActionNotice(''), 3200);
  };

  const playAlertChime = useCallback(() => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now); // D5
      osc.frequency.setValueAtTime(880, now + 0.14); // A5
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.46);
    } catch {
      // Ignore audio restriction if browser blocks autoplay
    }
  }, []);

  const handleToggleAlerts = async () => {
    if (alertsEnabled) {
      setAlertsEnabled(false);
      try {
        window.localStorage.setItem('st_admin_alerts_enabled', '0');
      } catch {
        // Ignore storage errors
      }
      showToast('Instant browser alerts paused. Live banner remains active.');
      return;
    }

    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        if (Notification.permission === 'default') {
          await Notification.requestPermission();
        }
      } catch {
        // Proceed with in-app chime + banner even if Notification API is restricted
      }
    }

    setAlertsEnabled(true);
    try {
      window.localStorage.setItem('st_admin_alerts_enabled', '1');
    } catch {
      // Ignore storage errors
    }
    playAlertChime();
    showToast('Instant alerts enabled for new Employer, B2B & Candidate forms.');
  };

  const handleDirectUpload = async (
    kind: 'photo' | 'fullbody' | 'video',
    file: File | undefined
  ) => {
    if (!file) return;
    setUploadError((prev) => ({ ...prev, [kind]: '' }));
    setUploadSuccess((prev) => ({ ...prev, [kind]: '' }));
    setUploadProgress((prev) => ({ ...prev, [kind]: 0 }));
    const code = formState.code?.trim() || 'candidate';

    try {
      let url = '';
      if (kind === 'video') {
        url = await uploadCandidateVideo(file, code, (pct) =>
          setUploadProgress((prev) => ({ ...prev, video: pct }))
        );
        setFormState((prev) => ({ ...prev, videoUrl: url }));
        setUploadSuccess((prev) => ({ ...prev, video: 'Intro video uploaded.' }));
        showToast('Intro video uploaded directly.');
      } else {
        const folder = kind === 'fullbody' ? 'fullbody' : 'photos';
        url = await uploadCandidateImage(file, folder, code, (pct) =>
          setUploadProgress((prev) => ({ ...prev, [kind]: pct }))
        );
        setFormState((prev) =>
          kind === 'fullbody'
            ? { ...prev, fullBodyPhotoUrl: url }
            : { ...prev, photoUrl: url }
        );
        const okMsg =
          kind === 'fullbody'
            ? 'Full body photo uploaded ✓'
            : 'Portrait photo uploaded ✓';
        setUploadSuccess((prev) => ({ ...prev, [kind]: okMsg }));
        showToast(okMsg);
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Upload failed. Please check your connection or paste an HTTPS URL.';
      setUploadError((prev) => ({ ...prev, [kind]: msg }));
    } finally {
      setUploadProgress((prev) => ({ ...prev, [kind]: null }));
    }
  };

  const handlePassportOcrUpload = async (file: File | undefined) => {
    if (!file) return;
    setOcrBusy(true);
    setOcrError('');
    setOcrSummary('');
    try {
      const data = await scanPassportForOcr(file);
      const filledLabels: string[] = [];

      setFormState((prev) => {
        const next = { ...prev, englishLevel: prev.englishLevel || 'NO' };
        const isBlank = (v: string | undefined) => !v || !v.trim();

        if (data.name && isBlank(prev.name)) {
          next.name = data.name;
          filledLabels.push('Full Name');
        }
        if (data.passportNo && isBlank(prev.passportNo)) {
          next.passportNo = data.passportNo;
          filledLabels.push('Passport No.');
        }
        if (data.passportExpiryDate && isBlank(prev.passportExpiryDate)) {
          next.passportExpiryDate = data.passportExpiryDate;
          filledLabels.push('Expiry Date');
        }
        if (data.passportValidUntil && (isBlank(prev.passportValidUntil) || prev.passportValidUntil === '2030')) {
          next.passportValidUntil = data.passportValidUntil;
          if (!filledLabels.includes('Expiry Date')) filledLabels.push('Passport Year');
        }
        if (data.age && (!prev.age || prev.age === 29)) {
          next.age = data.age;
          filledLabels.push(`Age (${data.age})`);
        }
        if (data.gender) {
          next.gender = data.gender;
          filledLabels.push(`Gender (${data.gender})`);
        }
        if (data.nationality && (isBlank(prev.nationality) || prev.nationality === 'Bangladeshi')) {
          next.nationality = data.nationality;
          if (data.nationalityAr) next.nationalityAr = data.nationalityAr;
          filledLabels.push('Nationality');
        }
        if (data.maritalStatus && isBlank(prev.maritalStatus)) {
          next.maritalStatus = data.maritalStatus;
          if (data.maritalStatusAr) next.maritalStatusAr = data.maritalStatusAr;
          filledLabels.push('Marital Status');
        }
        if (data.religion) {
          next.religion = data.religion;
          filledLabels.push(`Religion (${data.religion})`);
        }
        if (data.education && isBlank(prev.education)) {
          next.education = data.education;
          filledLabels.push('Education');
        }
        if (data.mobileNo && isBlank(prev.mobileNo)) {
          next.mobileNo = data.mobileNo;
          filledLabels.push('Contact No.');
        }
        if (isBlank(prev.resumeDate)) {
          const now = new Date();
          const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
          next.resumeDate = `${String(now.getDate()).padStart(2, '0')} ${months[now.getMonth()]} ${now.getFullYear()}`;
        }

        // Auto-generate clean starter summaries only if left blank so required validation passes smoothly
        const resolvedName = next.name || 'Candidate';
        const resolvedNat = next.nationality || 'Bangladeshi';
        if (isBlank(prev.summary)) {
          next.summary = `${resolvedName} is a ${resolvedNat} ${next.role.toLowerCase()} applicant (${next.experienceLevel === 'Experienced' ? next.experienceYears : 'Fresher'}) ready for overseas household placement.`;
          filledLabels.push('Summary');
        }
        if (isBlank(prev.summaryAr)) {
          next.summaryAr = `المرشحة ${resolvedName} متقدمة لوظيفة منزلية وجاهزة للسفر والعمل وفق الأنظمة المعتمدة.`;
        }
        if (isBlank(prev.summaryBn)) {
          next.summaryBn = `${resolvedName} একজন ${resolvedNat === 'Bangladeshi' ? 'বাংলাদেশি' : resolvedNat} গৃহকর্মী প্রার্থী, যিনি বিদেশে কাজের জন্য প্রস্তুত।`;
        }

        // Generate a neat candidate code suffix when left at the prefix placeholder
        if (data.passportNo && /^ST-(QA|SA|KW|JO)-$/i.test(prev.code.trim())) {
          const suffix = data.passportNo.slice(-4);
          if (suffix.length >= 3) {
            next.code = `${prev.code.trim().toUpperCase()}${suffix}`;
            filledLabels.push('CV Code');
          }
        }

        return next;
      });

      const summary =
        filledLabels.length > 0
          ? `Passport scanned · Auto-filled: ${filledLabels.join(', ')}`
          : 'Passport scanned · All existing fields preserved';
      setOcrSummary(summary);
      showToast('Passport OCR auto-fill complete.');
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Could not read passport. Please upload a clearer photo.';
      setOcrError(msg);
    } finally {
      setOcrBusy(false);
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthError('');
      if (!currentUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }
      try {
        const ok = await checkIsAdminUser(
          currentUser.uid,
          currentUser.email,
          currentUser.emailVerified
        );
        setIsAdmin(ok);
      } catch {
        setIsAdmin(false);
        setAuthError('Could not verify staff permissions. Please check your account.');
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingData(true);
    setActionError('');
    try {
      const [candRows, deployRows, inqRows, adminRows] = await Promise.all([
        fetchAllCandidatesAdmin(),
        fetchAllDeploymentsAdmin(),
        fetchInquiriesAdmin(),
        fetchAdminsList(),
      ]);
      setCandidates(candRows);
      setDeployments(deployRows);
      setInquiries(inqRows);
      setAdminsList(adminRows);
      const initialNotes: Record<string, string> = {};
      inqRows.forEach((row) => {
        initialNotes[row.id] = row.adminNote || '';
      });
      setDraftNotes(initialNotes);
    } catch (err) {
      setActionError(
        err instanceof Error ? 'Unable to load admin records from database.' : 'Load failed.'
      );
    } finally {
      setLoadingData(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (authReady && isAdmin) {
      void loadAdminData();
    }
  }, [authReady, isAdmin, loadAdminData]);

  // Real-time instant alerts listener for incoming inquiries
  useEffect(() => {
    if (!authReady || !isAdmin) return;
    const unsub = subscribeInquiriesAdmin(
      (items) => {
        setInquiries(items);
        setDraftNotes((prev) => {
          const next = { ...prev };
          items.forEach((row) => {
            if (next[row.id] === undefined) {
              next[row.id] = row.adminNote || '';
            }
          });
          return next;
        });
      },
      (newItem) => {
        setLiveAlertInquiry(newItem);
        if (alertsEnabled) {
          playAlertChime();
          if (
            typeof window !== 'undefined' &&
            'Notification' in window &&
            Notification.permission === 'granted'
          ) {
            try {
              new Notification(`New ${newItem.type.toUpperCase()} Inquiry — ${newItem.country}`, {
                body: `${newItem.name} (${newItem.phone})`,
              });
            } catch {
              // Ignore browser notification failure
            }
          }
        }
      }
    );
    return unsub;
  }, [authReady, isAdmin, alertsEnabled, playAlertChime]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      setAuthError('Sign-in was cancelled or blocked. Please try again.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setCandidates([]);
    setInquiries([]);
    setAdminsList([]);
  };

  const openNewCandidate = () => {
    const preset = emptyCandidateForm('QA');
    setEditingCandidateId(null);
    setFormState(preset);
    setExperienceRows([{ ...DEFAULT_EXPERIENCE_ROW }]);
    setLanguagesText(preset.languages.join(', '));
    setSkillsText(preset.skills.join(', '));
    setSkillsArText(preset.skillsAr.join(', '));
    setSkillsBnText('');
    setActionError('');
    setUploadError({ photo: '', fullbody: '', video: '' });
    setUploadSuccess({ photo: '', fullbody: '', video: '' });
    setOcrError('');
    setOcrSummary('');
    setShowCandidateForm(true);
  };

  const openEditCandidate = (cv: StoredCandidate) => {
    const media = getCandidateMedia(cv.id);
    setEditingCandidateId(cv.id);
    setFormState({
      id: cv.id,
      code: cv.code,
      name: cv.name,
      country: cv.country,
      role: cv.role,
      status: cv.status,
      experienceLevel: cv.experienceLevel,
      experienceYears: cv.experienceYears,
      experienceYearsAr: cv.experienceYearsAr,
      priorCountry: cv.priorCountry,
      priorCountryAr: cv.priorCountryAr,
      religion: cv.religion,
      age: cv.age,
      nationality: cv.nationality,
      nationalityAr: cv.nationalityAr,
      maritalStatus: cv.maritalStatus,
      maritalStatusAr: cv.maritalStatusAr,
      education: cv.education,
      educationAr: cv.educationAr,
      languages: cv.languages,
      skills: cv.skills,
      skillsAr: cv.skillsAr,
      skillsBn: cv.skillsBn || [],
      summary: cv.summary,
      summaryAr: cv.summaryAr,
      summaryBn: cv.summaryBn || '',
      gamcaStatus: cv.gamcaStatus,
      bmetStatus: cv.bmetStatus,
      contractPeriod: cv.contractPeriod,
      salaryExpectation: cv.salaryExpectation,
      passportValidUntil: cv.passportValidUntil,
      photoUrl: cv.photoUrl || media.photoUrl,
      fullBodyPhotoUrl: cv.fullBodyPhotoUrl || media.fullBodyPhotoUrl || FULL_BODY_PRESETS[0].url,
      passportNo: cv.passportNo || '',
      passportExpiryDate: cv.passportExpiryDate || '',
      resumeDate: cv.resumeDate || '',
      gender: cv.gender || 'FEMALE',
      noOfKids: cv.noOfKids || '',
      weightKg: cv.weightKg || '55 KG',
      heightInch: normalizeHeightOption(cv.heightInch),
      mobileNo: cv.mobileNo || '',
      arabicLevel: cv.arabicLevel || 'BASIC',
      englishLevel: cv.englishLevel || 'NO',
      videoUrl: cv.videoUrl || '',
      videoDuration: cv.videoDuration || media.videoDuration,
      videoTopic: cv.videoTopic || media.videoTopic,
      videoTopicAr: cv.videoTopicAr || media.videoTopicAr,
      videoNote: cv.videoNote || media.videoNote,
      videoNoteAr: cv.videoNoteAr || media.videoNoteAr,
      published: cv.published,
    });
    const parsedRows = parseExperienceHistory(cv.experienceHistory);
    const hasLegacyExp =
      cv.experienceLevel === 'Experienced' &&
      Boolean(cv.priorCountry || cv.experienceYears);
    setExperienceRows(
      parsedRows.length > 0
        ? parsedRows.map((row) => {
            const norm = normalizeCountryOnly(row.country);
            return {
              ...row,
              country: norm.en,
              countryAr: norm.ar || row.countryAr || '',
            };
          })
        : hasLegacyExp
          ? [
              (() => {
                const norm = normalizeCountryOnly(cv.priorCountry);
                return {
                  country: norm.en,
                  countryAr: norm.ar || cv.priorCountryAr || '',
                  years: cv.experienceYears || '1 Year',
                  yearsAr: cv.experienceYearsAr || '',
                };
              })(),
            ]
          : [{ ...DEFAULT_EXPERIENCE_ROW }]
    );
    setLanguagesText(cv.languages.join(', '));
    setSkillsText(cv.skills.join(', '));
    setSkillsArText(cv.skillsAr.join(', '));
    setSkillsBnText((cv.skillsBn || []).join(', '));
    setActionError('');
    setUploadError({ photo: '', fullbody: '', video: '' });
    setUploadSuccess({ photo: '', fullbody: '', video: '' });
    setOcrError('');
    setOcrSummary('');
    setShowCandidateForm(true);
  };

  const handleSaveCandidate = async (e: FormEvent) => {
    e.preventDefault();
    const cleanCode = formState.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '-');
    const cleanName = formState.name.trim();
    if (!cleanCode || cleanCode.length < 3 || /^ST-(QA|SA|KW|JO)-$/i.test(cleanCode)) {
      setActionError('অনুগ্রহ করে সম্পূর্ণ CV Code লিখুন (যেমন: ST-QA-1104)।');
      return;
    }
    if (!cleanName) {
      setActionError('অনুগ্রহ করে প্রার্থীর Full Name লিখুন।');
      return;
    }
    const candidateId = (editingCandidateId || cleanCode.toLowerCase()).replace(/[^a-z0-9_-]/g, '-');
    if (!editingCandidateId && candidates.some((c) => c.id === candidateId)) {
      setActionError(
        `CV কোড ${cleanCode} আগে থেকেই আছে। অনুগ্রহ করে পুরোনোটি এডিট করুন অথবা নতুন কোড দিন।`
      );
      return;
    }
    if (formState.photoUrl && !isValidPhotoUrl(formState.photoUrl)) {
      setActionError('Photo URL must start with https:// or use an uploaded / preset photo.');
      return;
    }
    if (formState.fullBodyPhotoUrl && !isValidPhotoUrl(formState.fullBodyPhotoUrl)) {
      setActionError('Full body photo URL must start with https:// or use an uploaded / preset photo.');
      return;
    }
    if (formState.videoUrl && !isValidHttpsVideoUrl(formState.videoUrl)) {
      setActionError('Video URL must be a valid https:// link (YouTube, Vimeo, or direct MP4/WebM).');
      return;
    }

    setSavingCandidate(true);
    setActionError('');
    try {
      const isFresher = formState.experienceLevel === 'Fresher';
      const expSummary = isFresher
        ? {
            experienceHistory: '',
            priorCountry: 'Fresher',
            priorCountryAr: 'حديثة',
            experienceYears: 'Fresher (0 Years)',
            experienceYearsAr: 'حديثة (بدون خبرة)',
            experienceLevel: 'Fresher' as ExperienceLevel,
          }
        : summarizeExperienceRows(experienceRows);
      const resolvedNat = formState.nationality.trim() || 'Bangladeshi';
      const autoSummary = `${cleanName} is a ${resolvedNat} ${formState.role.toLowerCase()} applicant (${
        isFresher ? 'Fresher' : expSummary.experienceYears
      }) ready for overseas household placement.`;
      const autoSummaryAr = `المرشحة ${cleanName} متقدمة لوظيفة منزلية وجاهزة للسفر والعمل وفق الأنظمة المعتمدة.`;
      const autoSummaryBn = `${cleanName} একজন ${
        resolvedNat === 'Bangladeshi' ? 'বাংলাদেশি' : resolvedNat
      } গৃহকর্মী প্রার্থী, যিনি বিদেশে কাজের জন্য প্রস্তুত।`;

      const payload: CandidatePayloadInput = {
        ...formState,
        code: cleanCode,
        name: cleanName,
        summary: formState.summary.trim() || autoSummary,
        summaryAr: formState.summaryAr.trim() || autoSummaryAr,
        summaryBn: (formState.summaryBn || '').trim() || autoSummaryBn,
        passportValidUntil: formState.passportValidUntil.trim() || '2030',
        contractPeriod: formState.contractPeriod.trim() || '2 Years',
        salaryExpectation: formState.salaryExpectation.trim() || 'Negotiable',
        nationality: resolvedNat,
        nationalityAr: formState.nationalityAr.trim() || 'بنغلاديشية',
        maritalStatus: formState.maritalStatus.trim() || 'Married',
        maritalStatusAr: formState.maritalStatusAr.trim() || 'متزوجة',
        education: formState.education.trim() || 'Secondary School',
        educationAr: formState.educationAr.trim() || 'الثانوية العامة',
        experienceHistory: expSummary.experienceHistory,
        priorCountry: expSummary.priorCountry,
        priorCountryAr: expSummary.priorCountryAr,
        experienceYears: expSummary.experienceYears,
        experienceYearsAr: expSummary.experienceYearsAr,
        experienceLevel: expSummary.experienceLevel,
        englishLevel: formState.englishLevel || 'NO',
        id: candidateId,
        languages: languagesText.split(',').map((s) => s.trim()).filter(Boolean),
        skills: skillsText.split(',').map((s) => s.trim()).filter(Boolean),
        skillsAr: skillsArText.split(/[،,]/).map((s) => s.trim()).filter(Boolean),
        skillsBn: skillsBnText.split(/[।,]/).map((s) => s.trim()).filter(Boolean),
      };
      await saveCandidate(payload, !editingCandidateId);
      setShowCandidateForm(false);
      setEditingCandidateId(null);
      await loadAdminData();
      await onCatalogUpdated();
      showToast(editingCandidateId ? 'Candidate profile updated.' : 'New candidate published.');
    } catch (err) {
      let detail = 'Could not save candidate. Please refresh the page and sign in again.';
      if (err instanceof Error && err.message) {
        try {
          const parsed = JSON.parse(err.message) as { error?: string };
          if (parsed?.error) detail = `Save failed: ${parsed.error}`;
        } catch {
          detail = `Save failed: ${err.message}`;
        }
      }
      setActionError(detail);
    } finally {
      setSavingCandidate(false);
    }
  };

  const handleQuickStatus = async (cv: StoredCandidate, status: AvailabilityStatus) => {
    try {
      await updateCandidateQuickStatus(cv.id, { status });
      setCandidates((prev) => prev.map((row) => (row.id === cv.id ? { ...row, status } : row)));
      await onCatalogUpdated();
      showToast(`${cv.code} marked as ${status}.`);
    } catch {
      setActionError('Failed to update availability status.');
    }
  };

  const handleTogglePublish = async (cv: StoredCandidate) => {
    const next = !cv.published;
    try {
      await updateCandidateQuickStatus(cv.id, { published: next });
      setCandidates((prev) =>
        prev.map((row) => (row.id === cv.id ? { ...row, published: next } : row))
      );
      await onCatalogUpdated();
      showToast(next ? `${cv.code} published.` : `${cv.code} hidden from portal.`);
    } catch {
      setActionError('Failed to toggle visibility.');
    }
  };

  const handleDeleteCandidate = async (cv: StoredCandidate) => {
    try {
      await deleteCandidateDoc(cv.id);
      setCandidates((prev) => prev.filter((row) => row.id !== cv.id));
      await onCatalogUpdated();
      showToast(`${cv.code} deleted.`);
    } catch {
      setActionError('Failed to delete candidate.');
    }
  };

  const handleSeedCatalog = async () => {
    setSeeding(true);
    setActionError('');
    try {
      const count = await seedInitialCandidates(CANDIDATE_CVS);
      await loadAdminData();
      await onCatalogUpdated();
      showToast(`Imported ${count} starter candidate CVs into Firestore.`);
    } catch {
      setActionError('Could not import sample CVs. Please retry.');
    } finally {
      setSeeding(false);
    }
  };

  const handleUpdateInquiry = async (inq: StoredInquiry, nextStatus: InquiryStatus) => {
    try {
      const note = draftNotes[inq.id] ?? inq.adminNote ?? '';
      await updateInquiryAdmin(inq.id, nextStatus, note);
      setInquiries((prev) =>
        prev.map((row) =>
          row.id === inq.id ? { ...row, status: nextStatus, adminNote: note } : row
        )
      );
      showToast(`Inquiry updated to ${nextStatus}.`);
    } catch {
      setActionError('Failed to update inquiry.');
    }
  };

  const handleDeleteInquiry = async (id: string) => {
    try {
      await deleteInquiryDoc(id);
      setInquiries((prev) => prev.filter((row) => row.id !== id));
      showToast('Inquiry deleted.');
    } catch {
      setActionError('Failed to delete inquiry.');
    }
  };

  const handleAddStaffAdmin = async (e: FormEvent) => {
    e.preventDefault();
    if (!newStaffUid.trim() || !newStaffEmail.trim()) {
      setActionError('Enter both Firebase Auth UID and verified email.');
      return;
    }
    try {
      await saveAdminUser(newStaffUid.trim(), newStaffEmail.trim(), newStaffName.trim(), true);
      setNewStaffUid('');
      setNewStaffEmail('');
      setNewStaffName('');
      await loadAdminData();
      showToast('Staff admin access saved.');
    } catch {
      setActionError('Could not save staff account. Check UID format.');
    }
  };

  const handleToggleStaffActive = async (staff: StoredAdminUser) => {
    try {
      await saveAdminUser(staff.uid, staff.email, staff.displayName || '', !staff.active);
      setAdminsList((prev) =>
        prev.map((s) => (s.uid === staff.uid ? { ...s, active: !s.active } : s))
      );
      showToast(staff.active ? 'Staff access revoked.' : 'Staff access restored.');
    } catch {
      setActionError('Failed to update staff status.');
    }
  };

  const filteredCandidates = useMemo(() => {
    const q = candSearch.trim().toLowerCase();
    return candidates.filter((cv) => {
      if (candCountryFilter !== 'ALL' && cv.country !== candCountryFilter) return false;
      if (q) {
        return `${cv.name} ${cv.code} ${cv.role} ${cv.priorCountry}`.toLowerCase().includes(q);
      }
      return true;
    });
  }, [candidates, candCountryFilter, candSearch]);

  const filteredInquiries = useMemo(() => {
    return inquiries.filter((row) => {
      if (inqTypeFilter !== 'ALL' && row.type !== inqTypeFilter) return false;
      if (inqStatusFilter !== 'ALL' && row.status !== inqStatusFilter) return false;
      return true;
    });
  }, [inquiries, inqTypeFilter, inqStatusFilter]);

  const newInquiryCount = useMemo(
    () => inquiries.filter((i) => i.status === 'new').length,
    [inquiries]
  );

  const handleExportCandidatesCsv = () => {
    const headers = [
      'Code',
      'Name',
      'Country',
      'Role',
      'Status',
      'Experience Level',
      'Experience Years',
      'Prior Country',
      'Age',
      'Religion',
      'Salary',
      'GAMCA',
      'BMET',
      'Passport Valid Until',
      'Published',
      'Video URL',
      'Share Link',
    ];
    const rows = filteredCandidates.map((cv) => [
      cv.code,
      cv.name,
      cv.country,
      cv.role,
      cv.status,
      cv.experienceLevel,
      cv.experienceYears,
      cv.priorCountry,
      cv.age,
      cv.religion,
      cv.salaryExpectation,
      cv.gamcaStatus,
      cv.bmetStatus,
      cv.passportValidUntil,
      cv.published ? 'Yes' : 'No',
      cv.videoUrl || '',
      buildCandidateShareUrl(cv.country, cv.code),
    ]);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsvFile(`safe-track-candidates-${stamp}.csv`, headers, rows);
    showToast(`Exported ${rows.length} candidate row${rows.length === 1 ? '' : 's'} to CSV.`);
  };

  const handleExportInquiriesCsv = () => {
    const headers = [
      'Ref ID',
      'Created At',
      'Type',
      'Status',
      'Name',
      'Phone',
      'Email',
      'Country',
      'Role',
      'CV Code',
      'Volume',
      'Experience',
      'Notes',
      'Admin Note',
    ];
    const rows = filteredInquiries.map((inq) => [
      inq.id,
      inq.createdAt?.toDate ? inq.createdAt.toDate().toISOString() : '',
      inq.type,
      inq.status,
      inq.name,
      inq.phone,
      inq.email || '',
      inq.country,
      inq.role || '',
      inq.cvCode || '',
      inq.volume || '',
      inq.experience || '',
      inq.notes || '',
      draftNotes[inq.id] ?? inq.adminNote ?? '',
    ]);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsvFile(`safe-track-inquiries-${stamp}.csv`, headers, rows);
    showToast(`Exported ${rows.length} inquiry row${rows.length === 1 ? '' : 's'} to CSV.`);
  };

  const inputClass =
    'w-full min-h-[40px] rounded-lg border border-hairline bg-ivory px-3 py-2 text-sm text-ink focus:border-navy-900 focus:bg-white focus:outline-none';
  const labelClass = 'mb-1 block text-xs font-semibold text-navy-900';

  if (!authReady) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-ivory">
        <Loader2 className="h-6 w-6 animate-spin text-navy-900" aria-label="Loading admin portal" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ivory">
      {/* Header Banner */}
      <section className="bg-navy-950 text-white">
        <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/15 pb-5">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex min-h-[36px] items-center gap-2 text-xs font-medium text-white/85 hover:text-champagne-300"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{lang === 'bn' ? 'হোমে ফিরে যান' : lang === 'ar' ? 'العودة للرئيسية' : 'Back to Site'}</span>
            </button>

            <div className="flex items-center gap-3">
              {user && (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-white/25 bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              )}
            </div>
          </div>

          <div className="mt-6 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <BrandMark
                name="Safe Track Travels"
                variant="dark"
                size="sm"
                plaque
                className="mb-3"
              />
              <h1 className="text-3xl font-semibold text-white sm:text-4xl">
                Dhaka Desk Admin Portal
              </h1>
              <p className="mt-1.5 text-sm text-white/75">
                Manage published CVs, availability statuses, and incoming Employer / B2B / Candidate inquiries.
              </p>
            </div>

            {isAdmin && (
              <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
                <button
                  type="button"
                  onClick={() => void handleToggleAlerts()}
                  className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md border px-3 py-1.5 font-semibold transition-colors ${
                    alertsEnabled
                      ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/30'
                      : 'border-white/25 bg-white/10 text-white/90 hover:bg-white/20'
                  }`}
                >
                  {alertsEnabled ? (
                    <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <BellOff className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{alertsEnabled ? 'Instant Alerts On' : 'Enable Alerts'}</span>
                </button>
                <span className="rounded-md border border-white/20 bg-white/10 px-3 py-1.5">
                  {candidates.length} CVs in DB
                </span>
                <span className="rounded-md border border-champagne-400/50 bg-champagne-500/20 px-3 py-1.5 text-champagne-300">
                  {newInquiryCount} New Inquiries
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        {/* Unauthenticated Gate */}
        {!user ? (
          <div className="mx-auto max-w-md rounded-xl border border-hairline bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-cream text-navy-900">
              <ShieldCheck className="h-6 w-6 text-champagne-600" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-2xl font-semibold text-navy-900">
              Authorized Staff Sign-In
            </h2>
            <p className="mt-2 text-sm text-muted">
              Sign in with your verified Google account to manage candidate CVs and review private inquiries.
            </p>
            {authError && (
              <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {authError}
              </p>
            )}
            <button
              type="button"
              onClick={handleSignIn}
              disabled={signingIn}
              className="mt-6 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-navy-900 px-5 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
            >
              {signingIn && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>Sign in with Google</span>
            </button>
          </div>
        ) : !isAdmin ? (
          <div className="mx-auto max-w-lg rounded-xl border border-hairline bg-white p-8 text-center shadow-sm">
            <h2 className="text-2xl font-semibold text-navy-900">Access Restricted</h2>
            <p className="mt-2 text-sm text-muted">
              Signed in as <strong className="text-navy-900">{user.email}</strong>, which is not yet authorized as a Dhaka desk admin.
            </p>
            <p className="mt-2 text-xs text-muted">
              Primary admin email: <span dir="ltr">{BOOTSTRAP_ADMIN_EMAIL}</span>. Ask the primary admin to add your UID (<code className="rounded bg-ivory px-1.5 py-0.5 text-navy-900">{user.uid}</code>) under Staff Access.
            </p>
            <button
              type="button"
              onClick={handleSignOut}
              className="mt-6 inline-flex min-h-[40px] items-center justify-center rounded-lg border border-hairline bg-ivory px-5 text-sm font-medium text-navy-900 hover:bg-cream"
            >
              Switch Account
            </button>
          </div>
        ) : (
          <>
            {/* Instant Live Inquiry Alert Banner */}
            {liveAlertInquiry && (
              <div
                role="alert"
                className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-champagne-500 bg-navy-900 px-4 py-3.5 text-white shadow-md"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-champagne-500/20 text-champagne-300">
                    <Bell className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wider text-champagne-300">
                      New {liveAlertInquiry.type} Inquiry Received · {liveAlertInquiry.country}
                    </p>
                    <p className="mt-0.5 truncate text-sm font-semibold">
                      {liveAlertInquiry.name} ·{' '}
                      <span dir="ltr" className="tabular-nums text-white/85">
                        {liveAlertInquiry.phone}
                      </span>
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTab('inquiries');
                      setLiveAlertInquiry(null);
                    }}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md bg-champagne-500 px-3 text-xs font-semibold text-navy-950 hover:bg-champagne-400"
                  >
                    View Inquiry
                  </button>
                  {liveAlertInquiry.phone.replace(/[^\d]/g, '').length >= 7 && (
                    <a
                      href={`https://api.whatsapp.com/send?phone=${liveAlertInquiry.phone.replace(/[^\d]/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md bg-[#128C7E] px-3 text-xs font-semibold text-white hover:opacity-95"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      WhatsApp Reply
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setLiveAlertInquiry(null)}
                    aria-label="Dismiss alert"
                    className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-md border border-white/25 text-white/85 hover:bg-white/10"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {/* Notices */}
            {actionNotice && (
              <div className="mb-5 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>{actionNotice}</span>
              </div>
            )}
            {actionError && (
              <div className="mb-5 flex items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
                <span>{actionError}</span>
                <button type="button" onClick={() => setActionError('')} aria-label="Dismiss error">
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Admin Tabs */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
              <div className="inline-flex flex-wrap gap-1 rounded-lg border border-hairline bg-white p-1">
                <button
                  type="button"
                  onClick={() => setTab('candidates')}
                  className={`inline-flex min-h-[38px] items-center gap-2 rounded-md px-4 text-sm font-semibold transition-colors ${
                    tab === 'candidates'
                      ? 'bg-navy-900 text-white'
                      : 'text-navy-900 hover:bg-ivory'
                  }`}
                >
                  <Database className="h-4 w-4" aria-hidden="true" />
                  <span>Candidates ({candidates.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('deployments')}
                  className={`inline-flex min-h-[38px] items-center gap-2 rounded-md px-4 text-sm font-semibold transition-colors ${
                    tab === 'deployments'
                      ? 'bg-navy-900 text-white'
                      : 'text-navy-900 hover:bg-ivory'
                  }`}
                >
                  <Plane className="h-4 w-4" aria-hidden="true" />
                  <span>Deployments ({deployments.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('inquiries')}
                  className={`inline-flex min-h-[38px] items-center gap-2 rounded-md px-4 text-sm font-semibold transition-colors ${
                    tab === 'inquiries'
                      ? 'bg-navy-900 text-white'
                      : 'text-navy-900 hover:bg-ivory'
                  }`}
                >
                  <Inbox className="h-4 w-4" aria-hidden="true" />
                  <span>Inquiries ({inquiries.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('clients')}
                  className={`inline-flex min-h-[38px] items-center gap-2 rounded-md px-4 text-sm font-semibold transition-colors ${
                    tab === 'clients'
                      ? 'bg-emerald-700 text-white'
                      : 'text-navy-900 hover:bg-ivory'
                  }`}
                >
                  <Users className="h-4 w-4" aria-hidden="true" />
                  <span>Client IDs</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('sync')}
                  className={`inline-flex min-h-[38px] items-center gap-2 rounded-md px-4 text-sm font-semibold transition-colors ${
                    tab === 'sync'
                      ? 'bg-navy-900 text-white'
                      : 'text-navy-900 hover:bg-ivory'
                  }`}
                >
                  <Link2 className="h-4 w-4" aria-hidden="true" />
                  <span>Tastabit Sync</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('staff')}
                  className={`inline-flex min-h-[38px] items-center gap-2 rounded-md px-4 text-sm font-semibold transition-colors ${
                    tab === 'staff'
                      ? 'bg-navy-900 text-white'
                      : 'text-navy-900 hover:bg-ivory'
                  }`}
                >
                  <Users className="h-4 w-4" aria-hidden="true" />
                  <span>Staff Access</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => void loadAdminData()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-hairline bg-white px-3.5 text-xs font-semibold text-navy-900 hover:bg-cream"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>Refresh</span>
              </button>
            </div>

            {/* TAB 2: DEPLOYMENTS TRACKER */}
            {tab === 'deployments' && (
              <AdminDeploymentsTab
                deployments={deployments}
                onReload={loadAdminData}
                onToast={showToast}
                onError={setActionError}
              />
            )}

            {/* TAB: REGISTERED CLIENTS / BAGS */}
            {tab === 'clients' && (
              <AdminClientsTab
                inquiries={inquiries}
                onNotice={showToast}
                onError={setActionError}
              />
            )}

            {/* TAB: TASTABIT SYNC */}
            {tab === 'sync' && (
              <AdminTastabitTab
                lang={lang}
                candidates={candidates}
                deployments={deployments}
                onReload={loadAdminData}
                onNotice={showToast}
                onError={setActionError}
              />
            )}

            {/* TAB 1: CANDIDATES */}
            {tab === 'candidates' && (
              <div>
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      type="search"
                      value={candSearch}
                      onChange={(e) => setCandSearch(e.target.value)}
                      placeholder="Search name or CV code..."
                      className="min-h-[40px] w-60 rounded-lg border border-hairline bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
                    />
                    <select
                      value={candCountryFilter}
                      onChange={(e) => setCandCountryFilter(e.target.value as 'ALL' | CountryCode)}
                      className="min-h-[40px] rounded-lg border border-hairline bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
                    >
                      <option value="ALL">All Countries</option>
                      {COUNTRIES_LIST.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {filteredCandidates.length > 0 && (
                      <button
                        type="button"
                        onClick={handleExportCandidatesCsv}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-hairline bg-white px-3.5 text-xs font-semibold text-navy-900 hover:bg-cream"
                      >
                        <Download className="h-3.5 w-3.5 text-champagne-600" aria-hidden="true" />
                        <span>Export CSV</span>
                      </button>
                    )}
                    {candidates.length === 0 && (
                      <button
                        type="button"
                        onClick={handleSeedCatalog}
                        disabled={seeding}
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-champagne-500 bg-champagne-300/20 px-4 text-xs font-semibold text-navy-900 hover:bg-champagne-300/35 disabled:opacity-60"
                      >
                        {seeding && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                        <span>Import 24 Starter CVs</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={openNewCandidate}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-navy-900 px-4 text-xs font-semibold text-white hover:bg-navy-800"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>Add Candidate</span>
                    </button>
                  </div>
                </div>

                {candidates.length === 0 ? (
                  <div className="rounded-xl border border-hairline bg-white px-6 py-12 text-center">
                    <h3 className="text-xl font-semibold text-navy-900">
                      No candidates saved in database yet
                    </h3>
                    <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                      Click <strong>Import 24 Starter CVs</strong> to populate Qatar, Saudi Arabia, Kuwait, and Jordan profiles into Firestore once, or click <strong>Add Candidate</strong> to create a new record.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-hairline bg-white">
                    <table className="w-full min-w-[760px] border-collapse text-start text-sm">
                      <thead className="border-b border-hairline bg-ivory text-xs uppercase tracking-wide text-muted">
                        <tr>
                          <th className="px-4 py-3 text-start">Candidate</th>
                          <th className="px-4 py-3 text-start">Country</th>
                          <th className="px-4 py-3 text-start">Role</th>
                          <th className="px-4 py-3 text-start">Availability</th>
                          <th className="px-4 py-3 text-start">Visibility</th>
                          <th className="px-4 py-3 text-end">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-hairline">
                        {filteredCandidates.map((cv) => {
                          const photo = cv.photoUrl || getCandidateMedia(cv.id).photoUrl;
                          return (
                            <tr key={cv.id} className="hover:bg-ivory/60">
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-3">
                                  <img
                                    src={photo}
                                    alt={cv.name}
                                    referrerPolicy="no-referrer"
                                    className="h-11 w-9 rounded object-cover object-top"
                                  />
                                  <div>
                                    <p className="font-semibold text-navy-900">{cv.name}</p>
                                    <p className="flex items-center gap-1.5 text-xs text-muted tabular-nums">
                                      <span>
                                        {cv.code} · {cv.age} yrs · {cv.experienceYears}
                                      </span>
                                      {parseVideoUrl(cv.videoUrl).kind !== 'none' && (
                                        <span
                                          className="inline-flex items-center gap-0.5 font-semibold text-emerald-700"
                                          title="Video intro URL linked"
                                        >
                                          <Video className="h-3 w-3" aria-hidden="true" />
                                          Video
                                        </span>
                                      )}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-navy-900">
                                  <FlagIcon code={cv.country} />
                                  {cv.country}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-xs text-ink">{cv.role}</td>
                              <td className="px-4 py-3">
                                <select
                                  value={cv.status}
                                  onChange={(e) =>
                                    void handleQuickStatus(cv, e.target.value as AvailabilityStatus)
                                  }
                                  className="min-h-[34px] rounded-md border border-hairline bg-ivory px-2.5 text-xs font-medium text-navy-900 focus:border-navy-900 focus:outline-none"
                                >
                                  {STATUSES.map((s) => (
                                    <option key={s} value={s}>
                                      {s}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="px-4 py-3">
                                <button
                                  type="button"
                                  onClick={() => void handleTogglePublish(cv)}
                                  className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold ${
                                    cv.published
                                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                      : 'border-hairline bg-ivory text-muted'
                                  }`}
                                >
                                  {cv.published ? (
                                    <>
                                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                      Published
                                    </>
                                  ) : (
                                    <>
                                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                                      Hidden
                                    </>
                                  )}
                                </button>
                              </td>
                              <td className="px-4 py-3 text-end">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setPreviewLang(lang);
                                      setPreviewCandidate(cv);
                                    }}
                                    aria-label={`View CV ${cv.name}`}
                                    title="View CV"
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-navy-900/20 bg-navy-900/5 text-navy-900 transition-colors hover:bg-navy-900 hover:text-white cursor-pointer"
                                  >
                                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openEditCandidate(cv)}
                                    aria-label={`Edit ${cv.name}`}
                                    title="Edit"
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-hairline text-navy-900 hover:bg-cream"
                                  >
                                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteCandidate(cv)}
                                    aria-label={`Delete ${cv.name}`}
                                    title="Delete"
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-red-200 text-red-700 hover:bg-red-50"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: INQUIRIES */}
            {tab === 'inquiries' && (
              <div>
                <div className="mb-5 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <select
                      value={inqTypeFilter}
                      onChange={(e) => setInqTypeFilter(e.target.value as 'ALL' | InquiryType)}
                      className="min-h-[40px] rounded-lg border border-hairline bg-white px-3 text-sm"
                    >
                      <option value="ALL">All Types</option>
                      <option value="employer">Employer Consultation</option>
                      <option value="b2b">B2B Partner</option>
                      <option value="candidate">Candidate Application</option>
                    </select>
                    <select
                      value={inqStatusFilter}
                      onChange={(e) => setInqStatusFilter(e.target.value as 'ALL' | InquiryStatus)}
                      className="min-h-[40px] rounded-lg border border-hairline bg-white px-3 text-sm"
                    >
                      <option value="ALL">All Status</option>
                      <option value="new">New</option>
                      <option value="contacted">Contacted</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>

                  {filteredInquiries.length > 0 && (
                    <button
                      type="button"
                      onClick={handleExportInquiriesCsv}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-hairline bg-white px-3.5 text-xs font-semibold text-navy-900 hover:bg-cream"
                    >
                      <Download className="h-3.5 w-3.5 text-champagne-600" aria-hidden="true" />
                      <span>Export CSV</span>
                    </button>
                  )}
                </div>

                {filteredInquiries.length === 0 ? (
                  <div className="rounded-xl border border-hairline bg-white px-6 py-12 text-center text-sm text-muted">
                    No submitted inquiries match this filter yet.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredInquiries.map((inq) => {
                      const waDigits = inq.phone.replace(/[^\d]/g, '');
                      const createdStr = inq.createdAt?.toDate
                        ? inq.createdAt.toDate().toLocaleString()
                        : 'Just now';
                      return (
                        <article
                          key={inq.id}
                          className="rounded-xl border border-hairline bg-white p-5 shadow-sm"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="font-bold uppercase tracking-wide text-champagne-600">
                                  {inq.type}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-semibold text-navy-900">{inq.country}</span>
                                <span aria-hidden="true">·</span>
                                <span className="text-muted tabular-nums">{createdStr}</span>
                              </div>
                              <h3 className="mt-1 text-xl font-semibold text-navy-900">
                                {inq.name}
                              </h3>
                              <p className="text-xs text-muted tabular-nums">
                                Ref: {inq.id}
                                {inq.role ? ` · Role: ${inq.role}` : ''}
                                {inq.cvCode ? ` · CV: ${inq.cvCode}` : ''}
                                {inq.volume ? ` · Volume: ${inq.volume}` : ''}
                                {inq.experience ? ` · Exp: ${inq.experience}` : ''}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <a
                                href={`tel:${inq.phone}`}
                                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-hairline bg-ivory px-3 text-xs font-semibold text-navy-900 hover:bg-cream tabular-nums"
                              >
                                <Phone className="h-3.5 w-3.5 text-champagne-600" aria-hidden="true" />
                                {inq.phone}
                              </a>
                              {inq.email && (
                                <a
                                  href={`mailto:${inq.email}?subject=${encodeURIComponent(
                                    `Safe Track Travels — Follow-up [Ref: ${inq.id}]`
                                  )}`}
                                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-hairline bg-ivory px-3 text-xs font-semibold text-navy-900 hover:bg-cream"
                                >
                                  <Mail className="h-3.5 w-3.5 text-champagne-600" aria-hidden="true" />
                                  <span dir="ltr">{inq.email}</span>
                                </a>
                              )}
                              {waDigits.length >= 7 && (
                                <a
                                  href={`https://api.whatsapp.com/send?phone=${waDigits}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md bg-[#128C7E] px-3 text-xs font-semibold text-white hover:opacity-95"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                  WhatsApp
                                </a>
                              )}
                            </div>
                          </div>

                          {inq.notes && (
                            <p className="mt-3 text-sm leading-relaxed text-ink/90">{inq.notes}</p>
                          )}

                          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
                            <div className="flex-1">
                              <label className="mb-1 block text-xs font-semibold text-muted">
                                Internal Staff Note
                              </label>
                              <input
                                type="text"
                                value={draftNotes[inq.id] ?? ''}
                                onChange={(e) =>
                                  setDraftNotes((prev) => ({ ...prev, [inq.id]: e.target.value }))
                                }
                                placeholder="Add follow-up note..."
                                className={inputClass}
                              />
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              {(['new', 'contacted', 'closed'] as InquiryStatus[]).map((st) => (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => void handleUpdateInquiry(inq, st)}
                                  className={`min-h-[38px] rounded-md border px-3 text-xs font-semibold capitalize ${
                                    inq.status === st
                                      ? 'border-navy-900 bg-navy-900 text-white'
                                      : 'border-hairline bg-ivory text-navy-900 hover:bg-cream'
                                  }`}
                                >
                                  {st}
                                </button>
                              ))}
                              <button
                                type="button"
                                onClick={() => void handleDeleteInquiry(inq.id)}
                                aria-label="Delete inquiry"
                                className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-md border border-red-200 text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: STAFF ACCESS */}
            {tab === 'staff' && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <form
                  onSubmit={handleAddStaffAdmin}
                  className="rounded-xl border border-hairline bg-white p-6 lg:col-span-5"
                >
                  <h3 className="text-xl font-semibold text-navy-900">Authorize Staff Account</h3>
                  <p className="mt-1 text-xs text-muted">
                    Primary admin (<span dir="ltr">{BOOTSTRAP_ADMIN_EMAIL}</span>) always has access. Add additional Dhaka desk staff using their Firebase Auth UID.
                  </p>
                  <div className="mt-4 space-y-3">
                    <div>
                      <label className={labelClass}>Firebase Auth UID</label>
                      <input
                        type="text"
                        required
                        value={newStaffUid}
                        onChange={(e) => setNewStaffUid(e.target.value)}
                        placeholder="Paste user's UID"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Verified Google Email</label>
                      <input
                        type="email"
                        required
                        value={newStaffEmail}
                        onChange={(e) => setNewStaffEmail(e.target.value)}
                        placeholder="staff@example.com"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Display Name</label>
                      <input
                        type="text"
                        value={newStaffName}
                        onChange={(e) => setNewStaffName(e.target.value)}
                        placeholder="e.g. Dhaka Desk Coordinator"
                        className={inputClass}
                      />
                    </div>
                    <button
                      type="submit"
                      className="inline-flex min-h-[42px] w-full items-center justify-center rounded-lg bg-navy-900 text-sm font-semibold text-white hover:bg-navy-800"
                    >
                      Save Staff Access
                    </button>
                  </div>
                </form>

                <div className="rounded-xl border border-hairline bg-white p-6 lg:col-span-7">
                  <h3 className="text-xl font-semibold text-navy-900">Authorized Accounts</h3>
                  <div className="mt-4 space-y-3">
                    <div className="flex items-center justify-between rounded-lg border border-champagne-400/50 bg-cream px-4 py-3 text-sm">
                      <div>
                        <p className="font-semibold text-navy-900">{BOOTSTRAP_ADMIN_EMAIL}</p>
                        <p className="text-xs text-muted">Primary Owner Account (Always Active)</p>
                      </div>
                      <span className="text-xs font-semibold text-emerald-800">Active</span>
                    </div>
                    {adminsList.map((staff) => (
                      <div
                        key={staff.uid}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-hairline bg-ivory px-4 py-3 text-sm"
                      >
                        <div>
                          <p className="font-semibold text-navy-900">
                            {staff.displayName || staff.email}
                          </p>
                          <p className="text-xs text-muted">
                            {staff.email} · <span className="font-mono">{staff.uid}</span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleToggleStaffActive(staff)}
                          className={`min-h-[34px] rounded-md border px-3 text-xs font-semibold ${
                            staff.active
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-hairline bg-white text-muted'
                          }`}
                        >
                          {staff.active ? 'Active (Revoke)' : 'Inactive (Enable)'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {/* Add / Edit Candidate Modal */}
      {showCandidateForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#00133a]/70 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowCandidateForm(false)}
        >
          <form
            noValidate
            onSubmit={handleSaveCandidate}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-hairline bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-hairline bg-ivory px-6 py-4">
              <h2 className="font-serif-editorial text-2xl font-semibold text-navy-900">
                {editingCandidateId ? `Edit ${formState.code}` : 'Add New Candidate CV'}
              </h2>
              <button
                type="button"
                onClick={() => setShowCandidateForm(false)}
                aria-label="Close form"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-hairline bg-white hover:bg-cream"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              {/* Passport OCR Auto-Fill Scanner */}
              <div className="rounded-xl border border-champagne-400/45 bg-gradient-to-br from-[#050f24] via-navy-900 to-[#112c5e] p-4 text-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-champagne-400/35 bg-white/10 text-champagne-300">
                      <ScanText className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        Passport Auto-Fill (OCR)
                      </h3>
                      <p className="mt-0.5 text-xs text-white/75">
                        পাসপোর্ট ছবি বা PDF আপলোড করলে খালি ঘরগুলো অটো পূরণ হবে · English ডিফল্টভাবে NO থাকবে (চাইলে পরিবর্তন করা যাবে)।
                      </p>
                    </div>
                  </div>
                  <label
                    className={`inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-2 rounded-lg bg-gradient-to-b from-champagne-300 via-champagne-400 to-champagne-500 px-4 text-xs font-semibold text-navy-950 shadow-sm transition-opacity hover:opacity-95 ${
                      ocrBusy ? 'pointer-events-none opacity-75' : ''
                    }`}
                  >
                    {ocrBusy ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Upload className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>{ocrBusy ? 'Scanning Passport...' : 'Scan Passport'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      className="sr-only"
                      disabled={ocrBusy}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        void handlePassportOcrUpload(file);
                      }}
                    />
                  </label>
                </div>
                {ocrSummary && (
                  <p className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-3 py-2 text-xs font-medium text-emerald-100">
                    <Check className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />
                    <span>{ocrSummary}</span>
                  </p>
                )}
                {ocrError && (
                  <p className="mt-3 rounded-lg border border-red-300/40 bg-red-500/20 px-3 py-2 text-xs font-medium text-red-100">
                    {ocrError}
                  </p>
                )}
              </div>

              {/* Photo Picker + Direct Upload */}
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-navy-900">
                    Applicant Portrait Photo (Upload Directly, Preset, or HTTPS URL)
                  </label>
                  <label className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-md bg-navy-900 px-3 text-xs font-semibold text-white transition-colors hover:bg-navy-800">
                    {uploadProgress.photo !== null ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {uploadProgress.photo !== null
                        ? `Uploading ${uploadProgress.photo}%`
                        : 'Upload Portrait Photo'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      disabled={uploadProgress.photo !== null}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        void handleDirectUpload('photo', file);
                      }}
                    />
                  </label>
                </div>
                {uploadProgress.photo !== null && (
                  <div className="mb-2 h-1.5 w-full overflow-hidden rounded-full bg-cream">
                    <div
                      className="h-full bg-champagne-500 transition-all"
                      style={{ width: `${uploadProgress.photo}%` }}
                    />
                  </div>
                )}
                {uploadSuccess.photo && (
                  <p className="mb-2 flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800">
                    <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{uploadSuccess.photo}</span>
                  </p>
                )}
                {uploadError.photo && (
                  <p className="mb-2 rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-medium text-red-700">
                    {uploadError.photo}
                  </p>
                )}
                {formState.photoUrl && (
                  <div className="mb-2.5 flex items-center gap-3 rounded-lg border border-navy-900/15 bg-cream/60 p-2">
                    <img
                      src={formState.photoUrl}
                      alt="Selected portrait preview"
                      referrerPolicy="no-referrer"
                      className="h-20 w-16 shrink-0 rounded-md border border-navy-900/20 bg-white object-cover object-top"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-navy-900">
                        {PORTRAIT_PRESETS.some((p) => p.url === formState.photoUrl)
                          ? 'Selected Preset Portrait'
                          : 'Uploaded Portrait Photo'}
                      </p>
                      <p className="truncate text-[10px] text-navy-600">{formState.photoUrl}</p>
                    </div>
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  {PORTRAIT_PRESETS.map((preset) => {
                    const selected = formState.photoUrl === preset.url;
                    return (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => {
                          setUploadSuccess((prev) => ({ ...prev, photo: '' }));
                          setFormState((prev) => ({ ...prev, photoUrl: preset.url }));
                        }}
                        className={`overflow-hidden rounded-md border-2 transition-colors ${
                          selected ? 'border-navy-900' : 'border-transparent hover:border-champagne-400'
                        }`}
                      >
                        <img
                          src={preset.url}
                          alt={preset.label}
                          referrerPolicy="no-referrer"
                          className="h-14 w-11 object-cover object-top"
                        />
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={formState.photoUrl || ''}
                  onChange={(e) => setFormState((prev) => ({ ...prev, photoUrl: e.target.value }))}
                  placeholder="https://... or upload / select preset above"
                  className={`${inputClass} mt-2`}
                />
              </div>

              {/* Full Body Photo Picker + Direct Upload */}
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-navy-900">
                    Full Body Photo (Upload Directly, Preset, or HTTPS URL)
                  </label>
                  <label className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-md bg-navy-900 px-3 text-xs font-semibold text-white transition-colors hover:bg-navy-800">
                    {uploadProgress.fullbody !== null ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {uploadProgress.fullbody !== null
                        ? `Uploading ${uploadProgress.fullbody}%`
                        : 'Upload Full Body Photo'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      disabled={uploadProgress.fullbody !== null}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        void handleDirectUpload('fullbody', file);
                      }}
                    />
                  </label>
                </div>
                {uploadProgress.fullbody !== null && (
                  <div className="mb-2 h-1.5 w-full overflow-hidden rounded-full bg-cream">
                    <div
                      className="h-full bg-champagne-500 transition-all"
                      style={{ width: `${uploadProgress.fullbody}%` }}
                    />
                  </div>
                )}
                {uploadSuccess.fullbody && (
                  <p className="mb-2 flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800">
                    <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{uploadSuccess.fullbody}</span>
                  </p>
                )}
                {uploadError.fullbody && (
                  <p className="mb-2 rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-medium text-red-700">
                    {uploadError.fullbody}
                  </p>
                )}
                {formState.fullBodyPhotoUrl && (
                  <div className="mb-2.5 flex items-center gap-3 rounded-lg border border-navy-900/15 bg-cream/60 p-2">
                    <img
                      src={formState.fullBodyPhotoUrl}
                      alt="Selected full body preview"
                      referrerPolicy="no-referrer"
                      className="h-24 w-16 shrink-0 rounded-md border border-navy-900/20 bg-white object-contain"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-navy-900">
                        {FULL_BODY_PRESETS.some((p) => p.url === formState.fullBodyPhotoUrl)
                          ? 'Selected Preset Full Body Photo'
                          : 'Uploaded Full Body Photo'}
                      </p>
                      <p className="truncate text-[10px] text-navy-600">
                        {formState.fullBodyPhotoUrl}
                      </p>
                    </div>
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  {FULL_BODY_PRESETS.map((preset) => {
                    const selected = formState.fullBodyPhotoUrl === preset.url;
                    return (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => {
                          setUploadSuccess((prev) => ({ ...prev, fullbody: '' }));
                          setFormState((prev) => ({ ...prev, fullBodyPhotoUrl: preset.url }));
                        }}
                        className={`overflow-hidden rounded-md border-2 bg-white transition-colors ${
                          selected ? 'border-navy-900' : 'border-hairline hover:border-champagne-400'
                        }`}
                      >
                        <img
                          src={preset.url}
                          alt={preset.label}
                          referrerPolicy="no-referrer"
                          className="h-16 w-11 object-contain"
                        />
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={formState.fullBodyPhotoUrl || ''}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, fullBodyPhotoUrl: e.target.value }))
                  }
                  placeholder="https://... or upload / select full-body preset above"
                  className={`${inputClass} mt-2`}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className={labelClass}>CV Code *</label>
                  <input
                    type="text"
                    required
                    value={formState.code}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))
                    }
                    placeholder="ST-QA-107"
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formState.name}
                    onChange={(e) => setFormState((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="Candidate Full Name"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Destination Country</label>
                  <select
                    value={formState.country}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, country: e.target.value as CountryCode }))
                    }
                    className={inputClass}
                  >
                    {COUNTRIES_LIST.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Role</label>
                  <select
                    value={formState.role}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, role: e.target.value as WorkerRole }))
                    }
                    className={inputClass}
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Availability Status</label>
                  <select
                    value={formState.status}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        status: e.target.value as AvailabilityStatus,
                      }))
                    }
                    className={inputClass}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-[240px_1fr] gap-3 items-center">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-700 mb-1">
                        Experience Type
                      </label>
                      <select
                        value={formState.experienceLevel}
                        onChange={(e) => {
                          const next = e.target.value as ExperienceLevel;
                          setFormState((prev) => ({ ...prev, experienceLevel: next }));
                          if (next === 'Experienced' && experienceRows.length === 0) {
                            setExperienceRows([{ ...DEFAULT_EXPERIENCE_ROW }]);
                          }
                        }}
                        className={inputClass}
                      >
                        <option value="Experienced">Experienced</option>
                        <option value="Fresher">Fresher</option>
                      </select>
                    </div>
                    <p className="text-[11px] text-slate-500 sm:pt-4">
                      {formState.experienceLevel === 'Experienced'
                        ? 'একাধিক দেশের অভিজ্ঞতা থাকলে নিচের Add New Country দিয়ে একে একে দেশ ও বছর যোগ করুন।'
                        : 'ফ্রেশার সিলেক্ট করা আছে — তাই আলাদা Work Experience (Country & Years) ঘর লাগবে না।'}
                    </p>
                  </div>

                  {formState.experienceLevel === 'Experienced' && (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-700">
                          Work Experience (Country &amp; Years)
                        </label>
                        <span className="text-[11px] font-semibold text-[#0c2340] bg-white border border-slate-200 px-2.5 py-1 rounded-md">
                          {(() => {
                            const s = summarizeExperienceRows(experienceRows);
                            return s.count === 0
                              ? 'No experience selected'
                              : `${s.count} ${s.count === 1 ? 'Country' : 'Countries'} · ${s.experienceYears}`;
                          })()}
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        {experienceRows.map((row, idx) => (
                          <div
                            key={idx}
                            className={`grid gap-2 items-end bg-white border border-slate-200 rounded-lg p-2.5 ${
                              experienceRows.length > 1
                                ? 'grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_auto]'
                                : 'grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]'
                            }`}
                          >
                            <div>
                              <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                                Country {experienceRows.length > 1 ? `#${idx + 1}` : ''}
                              </label>
                              <select
                                value={row.country}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  const match = PRIOR_LOCATION_OPTIONS.find((opt) => opt.en === val);
                                  setExperienceRows((prev) =>
                                    prev.map((item, i) =>
                                      i === idx
                                        ? {
                                            ...item,
                                            country: val,
                                            countryAr: match ? match.ar : item.countryAr || '',
                                          }
                                        : item
                                    )
                                  );
                                }}
                                className={inputClass}
                              >
                                {row.country &&
                                  !PRIOR_LOCATION_OPTIONS.some((o) => o.en === row.country) && (
                                    <option value={row.country}>{row.country}</option>
                                  )}
                                {PRIOR_LOCATION_OPTIONS.map((opt) => (
                                  <option key={opt.en} value={opt.en}>
                                    {opt.en}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                                Years in Country
                              </label>
                              <select
                                value={row.years}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  const match = EXPERIENCE_YEARS_OPTIONS.find((opt) => opt.en === val);
                                  setExperienceRows((prev) =>
                                    prev.map((item, i) =>
                                      i === idx
                                        ? {
                                            ...item,
                                            years: val,
                                            yearsAr: match ? match.ar : item.yearsAr || '',
                                          }
                                        : item
                                    )
                                  );
                                }}
                                className={inputClass}
                              >
                                {row.years &&
                                  !EXPERIENCE_YEARS_OPTIONS.some((o) => o.en === row.years) && (
                                    <option value={row.years}>{row.years}</option>
                                  )}
                                {EXPERIENCE_YEARS_OPTIONS.map((opt) => (
                                  <option key={opt.en} value={opt.en}>
                                    {opt.en}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {experienceRows.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExperienceRows((prev) => prev.filter((_, i) => i !== idx))
                                }
                                aria-label={`Remove experience row ${idx + 1}`}
                                className="h-[38px] px-2.5 inline-flex items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>

                      {experienceRows.length < 6 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExperienceRows((prev) => [
                              ...prev,
                              {
                                country: 'Saudi Arabia',
                                countryAr: 'السعودية',
                                years: '2 Years',
                                yearsAr: 'سنتان',
                              },
                            ])
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#0c2340]/25 bg-white text-[#0c2340] hover:bg-[#0c2340] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Add New Country
                        </button>
                      )}
                    </>
                  )}
                </div>

                <div>
                  <label className={labelClass}>Age</label>
                  <select
                    value={formState.age || 29}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, age: Number(e.target.value) }))
                    }
                    className={inputClass}
                  >
                    {!AGE_OPTIONS.includes(formState.age) && formState.age ? (
                      <option value={formState.age}>{formState.age} Years</option>
                    ) : null}
                    {AGE_OPTIONS.map((age) => (
                      <option key={age} value={age}>
                        {age} Years
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Religion</label>
                  <select
                    value={formState.religion}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        religion: e.target.value as ReligionType,
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="Muslim">Muslim</option>
                    <option value="Non-Muslim">Non-Muslim</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Salary Expectation</label>
                  <input
                    type="text"
                    value={formState.salaryExpectation}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, salaryExpectation: e.target.value }))
                    }
                    placeholder="QAR 1,000 / mo (New) · QAR 1,200 / mo (Exp)"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>GAMCA Status</label>
                  <select
                    value={formState.gamcaStatus}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        gamcaStatus: e.target.value as 'Cleared' | 'Scheduled',
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="Cleared">Cleared</option>
                    <option value="Scheduled">Scheduled</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>BMET Status</label>
                  <select
                    value={formState.bmetStatus}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        bmetStatus: e.target.value as 'Approved' | 'In Queue',
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="Approved">Approved</option>
                    <option value="In Queue">In Queue</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Passport Valid Until</label>
                  <input
                    type="text"
                    value={formState.passportValidUntil}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, passportValidUntil: e.target.value }))
                    }
                    placeholder="2030"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className={labelClass}>Summary (English, auto-filled if blank)</label>
                  <textarea
                    rows={3}
                    value={formState.summary}
                    onChange={(e) => setFormState((prev) => ({ ...prev, summary: e.target.value }))}
                    placeholder="খালি রাখলে নাম ও অভিজ্ঞতা অনুযায়ী অটো তৈরি হবে..."
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Summary (Arabic, optional)</label>
                  <textarea
                    rows={3}
                    dir="rtl"
                    value={formState.summaryAr}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, summaryAr: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Summary (বাংলা, optional)</label>
                  <textarea
                    rows={3}
                    value={formState.summaryBn || ''}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, summaryBn: e.target.value }))
                    }
                    placeholder="বাংলায় প্রার্থীর সংক্ষিপ্ত বিবরণ..."
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Languages (comma-separated)</label>
                  <input
                    type="text"
                    value={languagesText}
                    onChange={(e) => setLanguagesText(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Skills EN (comma-separated)</label>
                  <input
                    type="text"
                    value={skillsText}
                    onChange={(e) => setSkillsText(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Skills AR (comma-separated)</label>
                  <input
                    type="text"
                    dir="rtl"
                    value={skillsArText}
                    onChange={(e) => setSkillsArText(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Skills বাংলা (comma-separated, optional)</label>
                  <input
                    type="text"
                    value={skillsBnText}
                    onChange={(e) => setSkillsBnText(e.target.value)}
                    placeholder="গভীর পরিচ্ছন্নতা, কাপড় ধোয়া ও ইস্ত্রি"
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Official GCC Resume Extended Details */}
              <div className="rounded-lg border border-hairline bg-ivory/70 p-4">
                <p className="mb-3 text-xs font-bold uppercase tracking-wide text-navy-900">
                  Official Resume Details (Optional — defaults auto-generated if blank)
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className={labelClass}>Passport No.</label>
                    <input
                      type="text"
                      value={formState.passportNo || ''}
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          passportNo: e.target.value.toUpperCase(),
                        }))
                      }
                      placeholder="A12001104"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Passport Expiry Date</label>
                    <input
                      type="text"
                      value={formState.passportExpiryDate || ''}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, passportExpiryDate: e.target.value }))
                      }
                      placeholder="29 Aug 2033"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Resume Date</label>
                    <input
                      type="text"
                      value={formState.resumeDate || ''}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, resumeDate: e.target.value }))
                      }
                      placeholder="15 Jun 2026"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Gender</label>
                    <select
                      value={formState.gender || 'FEMALE'}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, gender: e.target.value }))
                      }
                      className={inputClass}
                    >
                      <option value="FEMALE">FEMALE</option>
                      <option value="MALE">MALE</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>No. of Kids</label>
                    <input
                      type="text"
                      value={formState.noOfKids || ''}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, noOfKids: e.target.value }))
                      }
                      placeholder="01"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Weight (KG)</label>
                    <select
                      value={formState.weightKg || '55 KG'}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, weightKg: e.target.value }))
                      }
                      className={inputClass}
                    >
                      {formState.weightKg && !WEIGHT_OPTIONS.includes(formState.weightKg) && (
                        <option value={formState.weightKg}>{formState.weightKg}</option>
                      )}
                      {WEIGHT_OPTIONS.map((w) => (
                        <option key={w} value={w}>
                          {w}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>Height (Feet & Inch)</label>
                    <select
                      value={normalizeHeightOption(formState.heightInch)}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, heightInch: e.target.value }))
                      }
                      className={inputClass}
                    >
                      {formState.heightInch &&
                        !HEIGHT_OPTIONS.some(
                          (h) => h.value === normalizeHeightOption(formState.heightInch)
                        ) && (
                          <option value={formState.heightInch}>{formState.heightInch}</option>
                        )}
                      {HEIGHT_OPTIONS.map((h) => (
                        <option key={h.value} value={h.value}>
                          {h.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>Contact / Mobile No.</label>
                    <input
                      type="text"
                      value={formState.mobileNo || ''}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, mobileNo: e.target.value }))
                      }
                      placeholder="+8801819467954"
                      className={inputClass}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={labelClass}>Arabic</label>
                      <select
                        value={formState.arabicLevel || 'BASIC'}
                        onChange={(e) =>
                          setFormState((prev) => ({ ...prev, arabicLevel: e.target.value }))
                        }
                        className={inputClass}
                      >
                        <option value="YES">YES</option>
                        <option value="BASIC">BASIC</option>
                        <option value="NO">NO</option>
                      </select>
                    </div>
                    <div>
                      <label className={labelClass}>English</label>
                      <select
                        value={formState.englishLevel || 'NO'}
                        onChange={(e) =>
                          setFormState((prev) => ({ ...prev, englishLevel: e.target.value }))
                        }
                        className={inputClass}
                      >
                        <option value="NO">NO</option>
                        <option value="BASIC">BASIC</option>
                        <option value="YES">YES</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 border-t border-hairline pt-4 sm:grid-cols-3">
                <div className="sm:col-span-3">
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-navy-900">
                      Intro Video (Upload MP4/WebM/MOV Directly or Paste YouTube / Vimeo / HTTPS URL)
                    </label>
                    <label className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-md bg-navy-900 px-3 text-xs font-semibold text-white transition-colors hover:bg-navy-800">
                      {uploadProgress.video !== null ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {uploadProgress.video !== null
                          ? `Uploading ${uploadProgress.video}%`
                          : 'Upload Intro Video (max 50 MB)'}
                      </span>
                      <input
                        type="file"
                        accept="video/mp4,video/webm,video/quicktime"
                        className="sr-only"
                        disabled={uploadProgress.video !== null}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          void handleDirectUpload('video', file);
                        }}
                      />
                    </label>
                  </div>
                  {uploadProgress.video !== null && (
                    <div className="mb-2 h-1.5 w-full overflow-hidden rounded-full bg-cream">
                      <div
                        className="h-full bg-champagne-500 transition-all"
                        style={{ width: `${uploadProgress.video}%` }}
                      />
                    </div>
                  )}
                  {uploadError.video && (
                    <p className="mb-2 rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-medium text-red-700">
                      {uploadError.video}
                    </p>
                  )}
                  <input
                    type="url"
                    value={formState.videoUrl || ''}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, videoUrl: e.target.value }))
                    }
                    placeholder="https://youtube.com/watch?v=... or upload an intro video above"
                    className={inputClass}
                  />
                  <p className="mt-1 text-[11px] text-muted">
                    Upload directly from phone/computer (MP4, WebM, MOV up to 50 MB) or paste an HTTPS YouTube/Vimeo/MP4 link.
                  </p>
                </div>
                <div>
                  <label className={labelClass}>Video Intro Duration</label>
                  <input
                    type="text"
                    value={formState.videoDuration || ''}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, videoDuration: e.target.value }))
                    }
                    placeholder="01:45"
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Video Session Topic (EN)</label>
                  <input
                    type="text"
                    value={formState.videoTopic || ''}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, videoTopic: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-sm font-medium text-navy-900">
                <input
                  type="checkbox"
                  checked={formState.published}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, published: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-hairline accent-navy-900"
                />
                <span>Published on public Available CVs portal</span>
              </label>
            </div>

            {actionError && (
              <div className="mx-6 mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {actionError}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 border-t border-hairline bg-ivory px-6 py-4">
              <button
                type="button"
                onClick={() => setShowCandidateForm(false)}
                className="min-h-[40px] rounded-lg border border-hairline bg-white px-4 text-sm font-medium text-navy-900 hover:bg-cream"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingCandidate}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-navy-900 px-6 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
              >
                {savingCandidate && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>{editingCandidateId ? 'Save Changes' : 'Create Candidate'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Admin CV Preview Modal */}
      <CvModal
        candidate={previewCandidate}
        lang={previewLang}
        isShortlisted={false}
        onChangeLang={setPreviewLang}
        onClose={() => setPreviewCandidate(null)}
        onToggleShortlist={() => {}}
        onRequestCandidate={(cand) => {
          setPreviewCandidate(null);
          const stored = candidates.find((c) => c.id === cand.id || c.code === cand.code);
          if (stored) openEditCandidate(stored);
        }}
        onOpenVideo={(cand) => {
          setPreviewCandidate(null);
          setPreviewVideoCandidate(cand);
        }}
      />

      <VideoSessionModal
        candidate={previewVideoCandidate}
        lang={previewLang}
        onClose={() => setPreviewVideoCandidate(null)}
        onOpenCv={(cand) => {
          setPreviewVideoCandidate(null);
          setPreviewCandidate(cand);
        }}
        onRequestInterview={(cand) => {
          setPreviewVideoCandidate(null);
          const stored = candidates.find((c) => c.id === cand.id || c.code === cand.code);
          if (stored) openEditCandidate(stored);
        }}
      />
    </div>
  );
}
