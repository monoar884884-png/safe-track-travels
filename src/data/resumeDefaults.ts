import type { CandidateCV, LangCode } from './siteData';

export type CapabilityKey =
  | 'infants_care'
  | 'elder_care'
  | 'help_cooking'
  | 'cleaning'
  | 'cooking'
  | 'washing_ironing';

export interface EmploymentHistoryRow {
  country: string;
  position: string;
  duration: string;
}

export interface ExperienceEntry {
  country: string;
  countryAr?: string;
  years: string;
  yearsAr?: string;
}

export function parseExperienceHistory(raw?: string): ExperienceEntry[] {
  if (!raw || typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is Record<string, unknown> =>
          Boolean(item) && typeof item === 'object' && !Array.isArray(item)
      )
      .map((item) => ({
        country: typeof item.country === 'string' ? item.country.trim() : '',
        countryAr: typeof item.countryAr === 'string' ? item.countryAr.trim() : '',
        years: typeof item.years === 'string' ? item.years.trim() : '',
        yearsAr: typeof item.yearsAr === 'string' ? item.yearsAr.trim() : '',
      }))
      .filter((entry) => entry.country.length > 0 || entry.years.length > 0)
      .slice(0, 6);
  } catch {
    return [];
  }
}

export interface CandidateResumeData {
  refCode: string;
  resumeDate: string;
  passportNo: string;
  passportExpiryDate: string;
  gender: Record<LangCode, string>;
  noOfKids: string;
  weightKg: string;
  heightInch: string;
  mobileNo: string;
  arabicLevel: string;
  englishLevel: string;
  employmentRows: EmploymentHistoryRow[];
  capabilities: Record<CapabilityKey, boolean>;
}

export const RESUME_LABELS: Record<
  LangCode,
  {
    countryBanner: string;
    resumeSubtitle: string;
    scanForDetails: string;
    refLabel: string;
    cvCodeLabel: string;
    categoryLabel: string;
    salaryLabel: string;
    availabilityLabel: string;
    gamcaLabel: string;
    bmetLabel: string;
    personalHeading: string;
    fullName: string;
    passportNo: string;
    dateOfExpired: string;
    nationality: string;
    gender: string;
    age: string;
    religion: string;
    maritalStatus: string;
    noOfKids: string;
    weightKg: string;
    heightInch: string;
    mobileNo: string;
    education: string;
    contractPeriod: string;
    empHeading: string;
    colCountry: string;
    colPosition: string;
    colDuration: string;
    langHeading: string;
    arabicLabel: string;
    englishLabel: string;
    spokenLanguagesHeading: string;
    summaryHeading: string;
    passportPhoto: string;
    fullBodyPhoto: string;
    skillsHeading: string;
    extraSkillsHeading: string;
    footerTagline: string;
    footerSub: string;
    capLabels: Record<CapabilityKey, { primary: string; secondary: string }>;
  }
> = {
  en: {
    countryBanner: 'BANGLADESH',
    resumeSubtitle: 'Official GCC Domestic Worker Resume & Verification Dossier',
    scanForDetails: 'Scan for Live CV',
    refLabel: 'Ref No',
    cvCodeLabel: 'CV Code',
    categoryLabel: 'Category / Position',
    salaryLabel: 'Monthly Salary',
    availabilityLabel: 'Status',
    gamcaLabel: 'GAMCA',
    bmetLabel: 'BMET',
    personalHeading: 'Personal Information',
    fullName: 'FULL NAME',
    passportNo: 'PASSPORT NO.',
    dateOfExpired: 'DATE OF EXPIRED',
    nationality: 'NATIONALITY',
    gender: 'GENDER',
    age: 'AGE',
    religion: 'RELIGION',
    maritalStatus: 'MARITAL STATUS',
    noOfKids: 'NO. OF KIDS',
    weightKg: 'WEIGHT (KG)',
    heightInch: 'HEIGHT (FT / IN)',
    mobileNo: 'CONTACT NO.',
    education: 'EDUCATION',
    contractPeriod: 'CONTRACT PERIOD',
    empHeading: 'EMPLOYMENT EXPERIENCE',
    colCountry: 'COUNTRY',
    colPosition: 'POSITION',
    colDuration: 'DURATION',
    langHeading: 'Language Proficiency',
    arabicLabel: 'ARABIC',
    englishLabel: 'ENGLISH',
    spokenLanguagesHeading: 'Languages Spoken',
    summaryHeading: 'Candidate Profile Summary',
    passportPhoto: 'Passport Photo',
    fullBodyPhoto: 'Full Body Photo',
    skillsHeading: 'SKILLS & CAPABILITIES',
    extraSkillsHeading: 'Verified Specialties',
    footerTagline: 'Safe Track Travels — Govt. Approved RL: 2875 Associate Desk',
    footerSub: '32, Nayapaltan, Dhaka-1000, Bangladesh',
    capLabels: {
      infants_care: { primary: 'Infant Care', secondary: 'رعاية الرضع' },
      elder_care: { primary: 'Elderly Care', secondary: 'رعاية كبار السن' },
      help_cooking: { primary: 'Help Cooking', secondary: 'مساعدة بالطبخ' },
      cleaning: { primary: 'Cleaning', secondary: 'التنظيف' },
      cooking: { primary: 'Cooking', secondary: 'الطبخ' },
      washing_ironing: { primary: 'Wash & Iron', secondary: 'غسيل وكي' },
    },
  },
  ar: {
    countryBanner: 'بنغلاديش',
    resumeSubtitle: 'السيرة الذاتية الرسمية وملف التحقق لعاملات المنزل',
    scanForDetails: 'امسح للملف المباشر',
    refLabel: 'رقم المرجع',
    cvCodeLabel: 'رمز السيرة',
    categoryLabel: 'الفئة / الوظيفة',
    salaryLabel: 'الراتب الشهري',
    availabilityLabel: 'الحالة',
    gamcaLabel: 'جامكا',
    bmetLabel: 'التصريح',
    personalHeading: 'المعلومات الشخصية',
    fullName: 'الاسم الكامل',
    passportNo: 'رقم الجواز',
    dateOfExpired: 'تاريخ الانتهاء',
    nationality: 'الجنسية',
    gender: 'الجنس',
    age: 'العمر',
    religion: 'الديانة',
    maritalStatus: 'الحالة الاجتماعية',
    noOfKids: 'عدد الأطفال',
    weightKg: 'الوزن (كجم)',
    heightInch: 'الطول (قدم / بوصة)',
    mobileNo: 'رقم التواصل',
    education: 'المؤهل التعليمي',
    contractPeriod: 'مدة العقد',
    empHeading: 'الخبرة العملية السابقة',
    colCountry: 'الدولة',
    colPosition: 'الوظيفة',
    colDuration: 'المدة',
    langHeading: 'إتقان اللغات',
    arabicLabel: 'العربية',
    englishLabel: 'الإنجليزية',
    spokenLanguagesHeading: 'اللغات المنطوقة',
    summaryHeading: 'نبذة عن المرشحة',
    passportPhoto: 'صورة الجواز',
    fullBodyPhoto: 'صورة كاملة',
    skillsHeading: 'المهارات والقدرات',
    extraSkillsHeading: 'تخصصات موثقة إضافية',
    footerTagline: 'سيف تراك ترافلز — مكتب معتمد RL: 2875',
    footerSub: '32 نايابالتان، دكا-1000، بنغلاديش',
    capLabels: {
      infants_care: { primary: 'رعاية الرضع', secondary: 'Infant Care' },
      elder_care: { primary: 'رعاية كبار السن', secondary: 'Elderly Care' },
      help_cooking: { primary: 'مساعدة بالطبخ', secondary: 'Help Cooking' },
      cleaning: { primary: 'التنظيف', secondary: 'Cleaning' },
      cooking: { primary: 'الطبخ', secondary: 'Cooking' },
      washing_ironing: { primary: 'غسيل وكي', secondary: 'Wash & Iron' },
    },
  },
  bn: {
    countryBanner: 'বাংলাদেশ',
    resumeSubtitle: 'অফিসিয়াল গাল্ফ ডোমেস্টিক ওয়ার্কার সিভি ও ভেরিফিকেশন ডসিয়ার',
    scanForDetails: 'লাইভ সিভির জন্য স্ক্যান',
    refLabel: 'রেফারেন্স নং',
    cvCodeLabel: 'সিভি কোড',
    categoryLabel: 'পদবী / বিভাগ',
    salaryLabel: 'মাসিক বেতন',
    availabilityLabel: 'অবস্থা',
    gamcaLabel: 'গ্যামকা',
    bmetLabel: 'বিএমইটি',
    personalHeading: 'ব্যক্তিগত তথ্য',
    fullName: 'পূর্ণ নাম',
    passportNo: 'পাসপোর্ট নম্বর',
    dateOfExpired: 'মেয়াদ উত্তীর্ণের তারিখ',
    nationality: 'জাতীয়তা',
    gender: 'লিঙ্গ',
    age: 'বয়স',
    religion: 'ধর্ম',
    maritalStatus: 'বৈবাহিক অবস্থা',
    noOfKids: 'সন্তান সংখ্যা',
    weightKg: 'ওজন (কেজি)',
    heightInch: 'উচ্চতা (ফুট / ইঞ্চি)',
    mobileNo: 'যোগাযোগ নম্বর',
    education: 'শিক্ষাগত যোগ্যতা',
    contractPeriod: 'চুক্তির মেয়াদ',
    empHeading: 'পূর্ববর্তী কাজের অভিজ্ঞতা',
    colCountry: 'দেশ',
    colPosition: 'পদবী',
    colDuration: 'সময়কাল',
    langHeading: 'ভাষা দক্ষতা',
    arabicLabel: 'আরবি',
    englishLabel: 'ইংরেজি',
    spokenLanguagesHeading: 'কথ্য ভাষা',
    summaryHeading: 'প্রার্থীর সংক্ষিপ্ত বিবরণ',
    passportPhoto: 'পাসপোর্ট সাইজ ছবি',
    fullBodyPhoto: 'পূর্ণাঙ্গ ছবি',
    skillsHeading: 'দক্ষতা ও সক্ষমতা',
    extraSkillsHeading: 'যাচাইকৃত বিশেষ দক্ষতা',
    footerTagline: 'সেফ ট্র্যাক ট্রাভেলস — সরকার অনুমোদিত RL: 2875 অ্যাসোসিয়েট ডেস্ক',
    footerSub: '৩২, নয়াপল্টন, ঢাকা-১০০০, বাংলাদেশ',
    capLabels: {
      infants_care: { primary: 'শিশু পরিচর্যা', secondary: 'Infant Care' },
      elder_care: { primary: 'বয়স্ক সেবা', secondary: 'Elderly Care' },
      help_cooking: { primary: 'রান্নায় সহায়তা', secondary: 'Help Cooking' },
      cleaning: { primary: 'পরিচ্ছন্নতা', secondary: 'Cleaning' },
      cooking: { primary: 'রান্না', secondary: 'Cooking' },
      washing_ironing: { primary: 'ধোয়া ও ইস্ত্রি', secondary: 'Wash & Iron' },
    },
  },
};

export function localizeProficiency(level: string, lang: LangCode): string {
  const norm = level.trim().toUpperCase();
  const map: Record<string, Record<LangCode, string>> = {
    YES: { en: 'YES', ar: 'نعم', bn: 'হ্যাঁ' },
    EXCELLENT: { en: 'EXCELLENT', ar: 'ممتازة', bn: 'চমৎকার' },
    FLUENT: { en: 'FLUENT', ar: 'طلاقة', bn: 'সাবলীল' },
    GOOD: { en: 'GOOD', ar: 'جيدة', bn: 'ভালো' },
    BASIC: { en: 'BASIC', ar: 'أساسيات', bn: 'প্রাথমিক' },
    NO: { en: 'NO', ar: 'لا', bn: 'না' },
  };
  return map[norm]?.[lang] ?? (level || (lang === 'ar' ? 'نعم' : lang === 'bn' ? 'হ্যাঁ' : 'YES'));
}

function inferProficiency(languages: string[], keyword: string): string {
  const hit = languages.find((l) => l.toLowerCase().includes(keyword.toLowerCase())) || '';
  if (!hit) return 'NO';
  if (/\byes\b/i.test(hit)) return 'YES';
  if (/fluent|excellent/i.test(hit)) return 'FLUENT';
  if (/good|conversational/i.test(hit)) return 'GOOD';
  if (/\bno\b/i.test(hit)) return 'NO';
  return 'BASIC';
}

export function getCandidateResumeData(cv: CandidateCV, lang: LangCode): CandidateResumeData {
  const lowerSkills = cv.skills.map((s) => s.trim().toLowerCase());
  const hasExplicitSkills = lowerSkills.length > 0;
  const joinedSkills = `${cv.role} ${cv.skills.join(' ')} ${cv.summary}`.toLowerCase();

  // Match acc.tastabit.com public_country_cv.php rule:
  // If arabicLevel is not explicitly YES/NO, experienced candidates default to YES.
  const isExperienced =
    cv.experienceLevel === 'Experienced' ||
    (Array.isArray(cv.employmentExperiences) && cv.employmentExperiences.length > 0);
  const rawArabic = (cv.arabicLevel || '').trim().toUpperCase();
  const inferredArabic = inferProficiency(cv.languages, 'arabic');
  const hasArabic =
    rawArabic === 'YES' || rawArabic === 'NO' || rawArabic === 'GOOD' || rawArabic === 'FLUENT' || rawArabic === 'EXCELLENT' || rawArabic === 'BASIC'
      ? rawArabic
      : inferredArabic !== 'NO'
        ? inferredArabic
        : isExperienced
          ? 'YES'
          : 'NO';

  const rawEnglish = (cv.englishLevel || '').trim().toUpperCase();
  const inferredEnglish = inferProficiency(cv.languages, 'english');
  const hasEnglish =
    rawEnglish === 'YES' || rawEnglish === 'NO' || rawEnglish === 'GOOD' || rawEnglish === 'FLUENT' || rawEnglish === 'EXCELLENT' || rawEnglish === 'BASIC'
      ? rawEnglish
      : inferredEnglish;

  const today = new Date();
  const formattedDate = `${String(today.getDate()).padStart(2, '0')}-${String(today.getMonth() + 1).padStart(2, '0')}-${today.getFullYear()}`;

  const genderLabel = (cv.gender || 'Female').toLowerCase() === 'male'
    ? { en: 'Male', ar: 'ذكر', bn: 'পুরুষ' }
    : { en: 'Female', ar: 'أنثى', bn: 'মহিলা' };

  const expDuration =
    lang === 'ar'
      ? cv.experienceYearsAr || cv.experienceYears
      : lang === 'bn'
        ? cv.experienceYearsBn || cv.experienceYears
        : cv.experienceYears;

  const priorCountry =
    lang === 'ar'
      ? cv.priorCountryAr || cv.priorCountry
      : lang === 'bn'
        ? cv.priorCountryBn || cv.priorCountry
        : cv.priorCountry;

  const historyEntries = parseExperienceHistory(cv.experienceHistory);
  const structuredEntries = Array.isArray(cv.employmentExperiences)
    ? cv.employmentExperiences
    : [];
  const employmentRows: EmploymentHistoryRow[] =
    structuredEntries.length > 0
      ? structuredEntries.map((entry) => ({
          country: entry.country || 'N/A',
          position: entry.position || cv.role,
          duration: entry.duration || 'N/A',
        }))
      : historyEntries.length > 0
        ? historyEntries.map((entry) => ({
            country: lang === 'ar' ? entry.countryAr || entry.country : entry.country,
            position: cv.role,
            duration: lang === 'ar' ? entry.yearsAr || entry.years : entry.years,
          }))
        : [
            {
              country: priorCountry,
              position: cv.role,
              duration: expDuration,
            },
          ];

  const hasSkillLabel = (patterns: RegExp[]): boolean =>
    lowerSkills.some((s) => patterns.some((p) => p.test(s)));

  const capabilities: Record<CapabilityKey, boolean> = hasExplicitSkills
    ? {
        infants_care: hasSkillLabel([/infant/, /baby/, /child/, /nanny/]),
        elder_care: hasSkillLabel([/elder/, /senior/, /old/]),
        help_cooking: hasSkillLabel([/help.*cook/, /assist.*cook/]),
        cleaning: hasSkillLabel([/clean/, /housekeep/]),
        cooking: hasSkillLabel([/^cooking$/, /^(?!.*help).*cook/]),
        washing_ironing: hasSkillLabel([/wash/, /iron/, /laundry/]),
      }
    : {
        infants_care: /nanny|babysit|infant|child|baby/.test(joinedSkills),
        elder_care: /elder|senior|caregiver|companion/.test(joinedSkills),
        help_cooking: /cook|kitchen|meal|tea|housemaid|domestic/.test(joinedSkills),
        cleaning: true,
        cooking: /cook|kabsa|rice|meal|kitchen/.test(joinedSkills),
        washing_ironing: true,
      };

  return {
    refCode: `STT-${cv.code}`,
    resumeDate: cv.resumeDate || formattedDate,
    passportNo: cv.passportNo || 'On Request (Dhaka)',
    passportExpiryDate: cv.passportExpiryDate || cv.passportValidUntil || '2031',
    gender: genderLabel,
    noOfKids: cv.noOfKids || '0',
    weightKg: cv.weightKg || '54 KG',
    heightInch: cv.heightInch || '61 INCH',
    mobileNo: cv.mobileNo || '+8801819467954',
    arabicLevel: hasArabic,
    englishLevel: hasEnglish,
    employmentRows,
    capabilities,
  };
}
