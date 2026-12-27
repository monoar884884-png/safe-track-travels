import type { CandidateCV, LangCode } from './siteData';

export interface PdfDossierLabels {
  brandName: string;
  gamcaCleared: string;
  gamcaScheduled: string;
  bmetApproved: string;
  bmetQueue: string;
  yearsWord: string;
}

export const PDF_DOSSIER_LABELS: Record<LangCode, PdfDossierLabels> = {
  en: {
    brandName: 'Safe Track Travels',
    gamcaCleared: 'FIT / Cleared',
    gamcaScheduled: 'Scheduled',
    bmetApproved: 'Approved',
    bmetQueue: 'In Queue',
    yearsWord: 'Years',
  },
  ar: {
    brandName: 'سيف تراك ترافلز',
    gamcaCleared: 'لائقة / مجتازة',
    gamcaScheduled: 'مجدول',
    bmetApproved: 'معتمد',
    bmetQueue: 'قيد الإجراء',
    yearsWord: 'سنة',
  },
  bn: {
    brandName: 'সেফ ট্র্যাক ট্রাভেলস',
    gamcaCleared: 'ফিট / উত্তীর্ণ',
    gamcaScheduled: 'নির্ধারিত',
    bmetApproved: 'অনুমোদিত',
    bmetQueue: 'অপেক্ষমাণ',
    yearsWord: 'বছর',
  },
};

export interface LocalizedCandidateFields {
  name: string;
  ageText: string;
  experienceYears: string;
  priorCountry: string;
  nationality: string;
  maritalStatus: string;
  education: string;
  languages: string[];
  skills: string[];
  summary: string;
  contractPeriod: string;
  salaryExpectation: string;
  videoTopic: string;
  videoNote: string;
}

export function getCandidateLocalized(
  cv: CandidateCV,
  lang: LangCode
): LocalizedCandidateFields {
  if (lang === 'ar') {
    return {
      name: cv.name,
      ageText: String(cv.age),
      experienceYears: cv.experienceYearsAr || cv.experienceYears,
      priorCountry: cv.priorCountryAr || cv.priorCountry,
      nationality: cv.nationalityAr || cv.nationality,
      maritalStatus: cv.maritalStatusAr || cv.maritalStatus,
      education: cv.educationAr || cv.education,
      languages: cv.languages,
      skills: cv.skillsAr?.length ? cv.skillsAr : cv.skills,
      summary: cv.summaryAr || cv.summary,
      contractPeriod: cv.contractPeriod,
      salaryExpectation: cv.salaryExpectation,
      videoTopic: cv.videoTopicAr || cv.videoTopic || 'مقدمة فيديو للمرشحة',
      videoNote: cv.videoNoteAr || cv.videoNote || 'معاينة استوديو موثقة.',
    };
  }

  if (lang === 'bn') {
    return {
      name: cv.name,
      ageText: String(cv.age),
      experienceYears: cv.experienceYearsBn || cv.experienceYears,
      priorCountry: cv.priorCountryBn || cv.priorCountry,
      nationality: cv.nationalityBn || 'বাংলাদেশি',
      maritalStatus: cv.maritalStatusBn || cv.maritalStatus,
      education: cv.educationBn || cv.education,
      languages: cv.languages,
      skills: cv.skillsBn?.length ? cv.skillsBn : cv.skills,
      summary: cv.summaryBn || cv.summary,
      contractPeriod: cv.contractPeriod,
      salaryExpectation: cv.salaryExpectation,
      videoTopic: cv.videoTopicBn || cv.videoTopic || 'প্রার্থীর ভিডিও পরিচিতি',
      videoNote: cv.videoNoteBn || cv.videoNote || 'যাচাইকৃত স্টুডিও প্রিভিউ।',
    };
  }

  return {
    name: cv.name,
    ageText: String(cv.age),
    experienceYears: cv.experienceYears,
    priorCountry: cv.priorCountry,
    nationality: cv.nationality,
    maritalStatus: cv.maritalStatus,
    education: cv.education,
    languages: cv.languages,
    skills: cv.skills,
    summary: cv.summary,
    contractPeriod: cv.contractPeriod,
    salaryExpectation: cv.salaryExpectation,
    videoTopic: cv.videoTopic || 'Candidate Video Introduction',
    videoNote: cv.videoNote || 'Verified studio preview.',
  };
}
