import type {
  AvailabilityStatus,
  CountryCode,
  ExperienceLevel,
  LangCode,
  ReligionType,
  WorkerRole,
} from './siteData';

export const HQ_OFFICE_BN = {
  name: 'সেফ ট্র্যাক ট্রাভেলস — ঢাকা প্রধান কার্যালয়',
  subtitle: 'পিভি ওভারসিজ প্রাঃ লিঃ · সরকার অনুমোদিত RL: 2875 অ্যাসোসিয়েট ডেস্ক',
  address: '৩২, নয়াপল্টন, ঢাকা-১০০০, বাংলাদেশ',
  hours: 'শনি – বৃহঃ · সকাল ১০:০০ – সন্ধ্যা ৬:০০',
};

export const COUNTRY_BN: Record<
  CountryCode,
  {
    name: string;
    city: string;
    deskLabel: string;
    heroTitle: string;
    heroSubtitle: string;
    address: string;
    hours: string;
    typicalSalary: string;
    avgTimeline: string;
  }
> = {
  QA: {
    name: 'কাতার',
    city: 'দোহা',
    deskLabel: 'দোহা রেসিডেন্স ডেস্ক',
    heroTitle: 'কাতারের পরিবারের জন্য যাচাইকৃত ডোমেস্টিক স্টাফিং',
    heroSubtitle:
      'দোহা, আল-ওয়াকরা ও আল-রাইয়ান পরিবারের জন্য ঢাকা থেকে গ্যামকা মেডিকেল সম্পন্ন হাউসমেড, ন্যানি, রাঁধুনি ও কেয়ারগিভার সরবরাহ।',
    address: 'আল-মুনতাজাহ পার্টনার ডেস্ক, দোহা, কাতার',
    hours: 'রবি – বৃহঃ · সকাল ১০:০০ – সন্ধ্যা ৬:০০',
    typicalSalary: 'নিউ: ১,০০০ কাতার রিয়াল · এক্সপেরিয়েন্স: ১,২০০ কাতার রিয়াল / মাস',
    avgTimeline: '৩৫ – ৫৫ দিন',
  },
  SA: {
    name: 'সৌদি আরব',
    city: 'রিয়াদ',
    deskLabel: 'রিয়াদ ফ্যামিলি ডেস্ক',
    heroTitle: 'সৌদি আরবের জন্য লাইসেন্সপ্রাপ্ত ডোমেস্টিক স্টাফিং',
    heroSubtitle:
      'রিয়াদ, জেদ্দা ও পূর্বাঞ্চলীয় পরিবারের জন্য টিটিসি প্রশিক্ষিত ও গাল্ফ-অভিজ্ঞ গৃহকর্মী সরবরাহ।',
    address: 'আল-ওলাইয়া কোঅর্ডিনেশন ডেস্ক, রিয়াদ, সৌদি আরব',
    hours: 'রবি – বৃহঃ · সকাল ১০:০০ – সন্ধ্যা ৬:০০',
    typicalSalary: 'নিউ: ১,০০০ সৌদি রিয়াল · গাল্ফ এক্সপেরিয়েন্স: ১,২০০ সৌদি রিয়াল / মাস',
    avgTimeline: '৪০ – ৬৫ দিন',
  },
  KW: {
    name: 'কুয়েত',
    city: 'কুয়েত সিটি',
    deskLabel: 'কুয়েত ভিলা ডেস্ক',
    heroTitle: 'কুয়েতের পরিবারের জন্য প্রাইভেট ডোমেস্টিক স্টাফিং',
    heroSubtitle:
      'কুয়েতি পরিবারের আদবকেতা, আরবি রান্না, শিশু পরিচর্যা ও বয়স্ক সেবায় প্রশিক্ষিত এবং গাল্ফ-অভিজ্ঞ প্রার্থীদের সরাসরি নির্বাচন।',
    address: 'আল-জাহরা ও হাওয়ালি পার্টনার ডেস্ক, কুয়েত',
    hours: 'রবি – বৃহঃ · সকাল ১০:০০ – সন্ধ্যা ৬:০০',
    typicalSalary: 'নিউ: ১০০ কুয়েতী দিনার · গাল্ফ এক্সপেরিয়েন্স: ১৩০ কুয়েতী দিনার / মাস',
    avgTimeline: '৪০ – ৬০ দিন',
  },
  JO: {
    name: 'জর্ডান',
    city: 'আম্মান',
    deskLabel: 'আম্মান হাউসহোল্ড ডেস্ক',
    heroTitle: 'জর্ডানের পরিবারের জন্য বিশ্বস্ত ডোমেস্টিক স্টাফিং',
    heroSubtitle:
      'আম্মানের পরিবারের জন্য আরবি ও ইংরেজি ভাষায় সক্ষম যাচাইকৃত গৃহকর্মী, ন্যানি ও বয়স্ক কেয়ারগিভার।',
    address: 'আবদালি পার্টনার ডেস্ক, আম্মান, জর্ডান',
    hours: 'রবি – বৃহঃ · সকাল ১০:০০ – সন্ধ্যা ৬:০০',
    typicalSalary: 'নিউ: ২২৫ ডলার · গাল্ফ এক্সপেরিয়েন্স: ২৫০ ডলার / মাস',
    avgTimeline: '৩৫ – ৫০ দিন',
  },
};

export const APPROACH_BN: Record<string, { title: string; description: string }> = {
  '01': {
    title: 'ঢাকায় সরাসরি সাক্ষাৎকার ও যাচাই',
    description:
      'তালিকায় তোলার আগে প্রতিটি প্রার্থীর সরাসরি সাক্ষাৎকার, মূল পাসপোর্ট যাচাই এবং কাজের সক্ষমতা পরীক্ষা করা হয়।',
  },
  '02': {
    title: 'স্টুডিও ভিডিও ও লাইভ কল',
    description:
      'সিদ্ধান্ত নেওয়ার আগেই প্রার্থীর স্টুডিও ভিডিও দেখুন অথবা হোয়াটসঅ্যাপে সরাসরি ভিডিও ইন্টারভিউ বুক করুন।',
  },
  '03': {
    title: 'প্রতিটি দেশের জন্য আলাদা তালিকা',
    description:
      'কাতার, সৌদি আরব, কুয়েত ও জর্ডানের সিভি তালিকা আলাদা রাখা হয় যাতে ডাবল বুকিং না হয়।',
  },
  '04': {
    title: 'গ্যামকা ও বিএমইটি কমপ্লায়েন্স',
    description:
      'মেডিকেল ক্লিয়ারেন্স, প্রশিক্ষণ সনদ, দূতাবাস সত্যায়ন ও বিএমইটি কার্ড স্বচ্ছভাবে সম্পন্ন করা হয়।',
  },
  '05': {
    title: 'লাইভ ডিপ্লয়মেন্ট ট্র্যাকিং',
    description:
      'একটি নিরাপদ রেফারেন্স কোড দিয়ে মেডিকেল, ভিসা, টিকেট ও ফ্লাইটের প্রতিটি ধাপ সরাসরি দেখুন।',
  },
  '06': {
    title: 'পৌঁছানোর পরও সহায়তা',
    description:
      'ইংরেজি, আরবি ও বাংলা—তিন ভাষাতেই আমাদের ঢাকা ডেস্ক নিয়মিত যোগাযোগ ও সহায়তা দেয়।',
  },
};

export const DIRECTORY_BN: { title: string; items: string[] }[] = [
  {
    title: 'গাল্ফ ও জর্ডান গন্তব্য',
    items: [
      'কাতার — দোহা ও আল-রাইয়ান',
      'সৌদি আরব — রিয়াদ ও জেদ্দা',
      'কুয়েত — হাওয়ালি ও আল-জাহরা',
      'জর্ডান — আম্মান রেসিডেন্স',
    ],
  },
  {
    title: 'কাজের ধরন',
    items: [
      'অল-রাউন্ড হাউসমেড',
      'ন্যানি ও শিশু পরিচর্যা',
      'ফ্যামিলি কুক ও রান্নায় সহায়তা',
      'বয়স্ক কেয়ারগিভার',
    ],
  },
  {
    title: 'যাচাই ও ভ্রমণ প্রক্রিয়া',
    items: [
      'গ্যামকা মেডিকেল ক্লিয়ারেন্স',
      'বিএমইটি স্মার্ট কার্ড অনুমোদন',
      'দূতাবাস ডকুমেন্টেশন',
      'আইয়াটা ফ্লাইট সমন্বয়',
    ],
  },
];

export const SERVICE_CARDS_BN: Record<string, { title: string; description: string }> = {
  housemaid: {
    title: 'হাউসমেড / গৃহকর্মী',
    description:
      'ডিপ ক্লিনিং, লন্ড্রি, ইস্ত্রি এবং আধুনিক ভিলার দৈনন্দিন পরিচর্যায় প্রশিক্ষিত দক্ষ কর্মী।',
  },
  nanny: {
    title: 'ন্যানি ও বেবিসিটার',
    description:
      'শিশুর যত্ন, পরিচ্ছন্নতা, স্কুল প্রস্তুতি ও নিরাপত্তায় অভিজ্ঞ ও ধৈর্যশীল ন্যানি।',
  },
  cook: {
    title: 'কুক ও হাউসকিপার',
    description:
      'গাল্ফ রান্না, কাবসা, দৈনন্দিন খাবার প্রস্তুতি ও কিচেন হাইজিনে পারদর্শী রাঁধুনি।',
  },
  caregiver: {
    title: 'বয়স্ক কেয়ারগিভার',
    description:
      'বয়স্ক সদস্যদের দৈনন্দিন সেবা, চলাফেরায় সহায়তা ও শান্ত সঙ্গ প্রদানে প্রশিক্ষিত কর্মী।',
  },
  worker: {
    title: 'সাধারণ গৃহস্থালি কর্মী',
    description:
      'বড় পরিবারের জন্য একাধিক কাজে দক্ষ ও নির্ভরযোগ্য ডোমেস্টিক ওয়ার্কার।',
  },
  ticketing: {
    title: 'B2B পার্টনার সাপ্লাই',
    description:
      'গাল্ফ এজেন্সিগুলোর জন্য কোটা বরাদ্দ, যাচাইকৃত ডসিয়ার, ভিসা ও ফ্লাইট সমন্বয়।',
  },
};

export const PROCESS_STEPS_BN: Record<string, { title: string; description: string }> = {
  '01': {
    title: 'যাচাইকৃত সিভি বাছাই',
    description: 'কাতার, সৌদি, কুয়েত বা জর্ডানের আলাদা তালিকা থেকে যাচাইকৃত প্রার্থী শর্টলিস্ট করুন।',
  },
  '02': {
    title: 'লাইভ ভিডিও ইন্টারভিউ',
    description: 'স্টুডিও ভিডিও দেখুন অথবা হোয়াটসঅ্যাপে সরাসরি কথা বলে প্রার্থী নিশ্চিত করুন।',
  },
  '03': {
    title: 'মেডিকেল ও চুক্তি',
    description: 'প্রার্থী গ্যামকা মেডিকেল সম্পন্ন করে এবং অনুমোদিত কর্মসংস্থান চুক্তিতে স্বাক্ষর করে।',
  },
  '04': {
    title: 'ভিসা ও বিএমইটি অনুমোদন',
    description: 'ঢাকা থেকে দূতাবাস স্ট্যাম্পিং, প্রশিক্ষণ সনদ ও বিএমইটি কার্ড সম্পন্ন করা হয়।',
  },
  '05': {
    title: 'ফ্লাইট ও আগমন',
    description: 'ট্র্যাকিং কোডের মাধ্যমে টিকেট ও ফ্লাইটের তথ্য শেয়ার করা হয় আগমন পর্যন্ত।',
  },
};

export const TESTIMONIALS_BN: Record<
  string,
  { quote: string; author: string; location: string; service: string }
> = {
  'rev-1': {
    quote:
      'হোয়াটসঅ্যাপ ভিডিও ইন্টারভিউয়ের সাথে বাস্তবের পুরো মিল ছিল। কাগজপত্র একদম গুছানো ছিল এবং আমাদের গৃহকর্মী দোহায় খুব সুন্দরভাবে কাজ শুরু করেছেন।',
    author: 'আল-থানি পরিবার',
    location: 'দোহা, কাতার',
    service: 'হাউসমেড নিয়োগ',
  },
  'rev-2': {
    quote:
      'রিয়াদের পার্টনার অফিস হিসেবে আমরা প্রতিটি দেশের আলাদা সিভি তালিকা ও স্বচ্ছ ট্র্যাকিং সিস্টেমকে খুবই গুরুত্ব দিই।',
    author: 'আল-হারবি রিক্রুটমেন্ট ডেস্ক',
    location: 'রিয়াদ, সৌদি আরব',
    service: 'B2B পার্টনার সাপ্লাই',
  },
  'rev-3': {
    quote:
      'আম্মান-রিটার্ন তালিকা থেকে পাওয়া কেয়ারগিভার স্পষ্ট আরবি বলতে পারেন এবং গ্যামকা ও বিএমইটি কাগজপত্রসহ এসেছেন।',
    author: 'নাসার পরিবার',
    location: 'আম্মান, জর্ডান',
    service: 'বয়স্ক কেয়ারগিভার',
  },
};

export const FAQ_BN: Record<string, { question: string; answer: string }> = {
  'faq-1': {
    question: 'ভিসা ইস্যুর আগে প্রার্থীকে কীভাবে যাচাই করব?',
    answer:
      'প্রতিটি প্রোফাইলে পাসপোর্ট ও ফুল-বডি ছবিসহ অফিশিয়াল ডাউনলোডযোগ্য PDF সিভি, লাইভ QR কোড এবং রেকর্ডকৃত ভিডিও বা সরাসরি হোয়াটসঅ্যাপ ইন্টারভিউ সুবিধা রয়েছে।',
  },
  'faq-2': {
    question: 'দেশভেদে মাসিক বেতন কি নির্ধারিত?',
    answer:
      'হ্যাঁ। কাতার: নিউ ১,০০০ / এক্সপেরিয়েন্স ১,২০০ রিয়াল · সৌদি আরব: নিউ ১,০০০ / গাল্ফ এক্সপেরিয়েন্স ১,২০০ রিয়াল · কুয়েত: নিউ ১০০ / গাল্ফ এক্সপেরিয়েন্স ১৩০ দিনার · জর্ডান: নিউ ২২৫ / গাল্ফ এক্সপেরিয়েন্স ২৫০ ডলার।',
  },
  'faq-3': {
    question: 'প্রতিটি দেশের সিভি তালিকা আলাদা রাখা হয় কেন?',
    answer:
      'কাতার, সৌদি আরব, কুয়েত ও জর্ডানের তালিকা আলাদা থাকলে ডাবল বুকিং হয় না এবং বাছাইকৃত প্রতিটি সিভি সংশ্লিষ্ট দেশের জন্য সত্যিই উপলব্ধ থাকে।',
  },
  'faq-4': {
    question: 'নির্বাচনের পর পৌঁছাতে সাধারণত কত সময় লাগে?',
    answer:
      'ভিসা পাওয়ার পর গ্যামকা মেডিকেল, দূতাবাস স্ট্যাম্পিং, বিএমইটি অনুমোদন ও টিকেট মিলিয়ে সাধারণত ৩৫ থেকে ৬০ দিন সময় লাগে।',
  },
};

const COUNTRY_META: Record<CountryCode, { en: string; ar: string; cityEn: string; cityAr: string }> = {
  QA: { en: 'Qatar', ar: 'قطر', cityEn: 'Doha', cityAr: 'الدوحة' },
  SA: { en: 'Saudi Arabia', ar: 'السعودية', cityEn: 'Riyadh', cityAr: 'الرياض' },
  KW: { en: 'Kuwait', ar: 'الكويت', cityEn: 'Kuwait City', cityAr: 'الكويت' },
  JO: { en: 'Jordan', ar: 'الأردن', cityEn: 'Amman', cityAr: 'عمّان' },
};

export function pickCountryName(code: CountryCode, lang: LangCode): string {
  if (lang === 'ar') return COUNTRY_META[code].ar;
  if (lang === 'bn') return COUNTRY_BN[code].name;
  return COUNTRY_META[code].en;
}

export function pickCountryCity(code: CountryCode, lang: LangCode): string {
  if (lang === 'ar') return COUNTRY_META[code].cityAr;
  if (lang === 'bn') return COUNTRY_BN[code].city;
  return COUNTRY_META[code].cityEn;
}

export function pickRoleLabel(role: WorkerRole, lang: LangCode): string {
  const map: Record<WorkerRole, Record<LangCode, string>> = {
    Housemaid: { en: 'Housemaid', ar: 'عاملة منزلية', bn: 'হাউসমেড' },
    'Nanny & Babysitter': { en: 'Nanny & Babysitter', ar: 'مربية أطفال', bn: 'ন্যানি ও বেবিসিটার' },
    'Cook & Housekeeper': { en: 'Cook & Housekeeper', ar: 'طاهية ومدبرة منزل', bn: 'কুক ও হাউসকিপার' },
    'Elderly Caregiver': { en: 'Elderly Caregiver', ar: 'مقدمة رعاية مسنين', bn: 'বয়স্ক কেয়ারগিভার' },
    'General Domestic Worker': {
      en: 'General Domestic Worker',
      ar: 'عاملة منزلية شاملة',
      bn: 'সাধারণ গৃহকর্মী',
    },
  };
  return map[role]?.[lang] ?? role;
}

export function pickStatusLabel(status: AvailabilityStatus, lang: LangCode): string {
  const map: Record<AvailabilityStatus, Record<LangCode, string>> = {
    'CV Sent': { en: 'CV Sent', ar: 'تم إرسال السيرة', bn: 'সিভি প্রেরিত' },
    'Ready to Travel': { en: 'Ready to Travel', ar: 'جاهزة للسفر', bn: 'যাত্রার জন্য প্রস্তুত' },
    'Visa Processing': { en: 'Visa Processing', ar: 'جاري إصدار التأشيرة', bn: 'ভিসা প্রক্রিয়াধীন' },
  };
  return map[status]?.[lang] ?? status;
}

export function pickExpLabel(level: ExperienceLevel, lang: LangCode): string {
  const map: Record<ExperienceLevel, Record<LangCode, string>> = {
    Experienced: { en: 'Experienced', ar: 'ذات خبرة', bn: 'অভিজ্ঞ' },
    Fresher: { en: 'Fresher', ar: 'جديدة / مدربة', bn: 'নতুন / প্রশিক্ষিত' },
  };
  return map[level]?.[lang] ?? level;
}

export function pickReligionLabel(religion: ReligionType, lang: LangCode): string {
  const map: Record<ReligionType, Record<LangCode, string>> = {
    Muslim: { en: 'Muslim', ar: 'مسلمة', bn: 'মুসলিম' },
    'Non-Muslim': { en: 'Non-Muslim', ar: 'غير مسلمة', bn: 'অ-মুসলিম' },
  };
  return map[religion]?.[lang] ?? religion;
}
