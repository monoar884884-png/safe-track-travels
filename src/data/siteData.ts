import { getCandidateMedia } from './candidateMedia';

export type CountryCode = 'QA' | 'SA' | 'KW' | 'JO';
export type LangCode = 'en' | 'ar' | 'bn';

export type WorkerRole =
  | 'Housemaid'
  | 'Nanny & Babysitter'
  | 'Cook & Housekeeper'
  | 'Elderly Caregiver'
  | 'General Domestic Worker';

export type AvailabilityStatus = 'CV Sent' | 'Ready to Travel' | 'Visa Processing';
export type ExperienceLevel = 'Experienced' | 'Fresher';
export type ReligionType = 'Muslim' | 'Non-Muslim';

export interface CountryProfile {
  code: CountryCode;
  name: string;
  nameAr: string;
  deskLabel: string;
  deskLabelAr: string;
  heroTitle: string;
  heroTitleAr: string;
  heroSubtitle: string;
  heroSubtitleAr: string;
  address: string;
  addressAr: string;
  hours: string;
  hoursAr: string;
  whatsapp: string;
  email: string;
  typicalSalary: string;
  typicalSalaryAr: string;
  avgTimeline: string;
  avgTimelineAr: string;
}

export interface HQOfficeProfile {
  name: string;
  nameAr: string;
  subtitle: string;
  subtitleAr: string;
  address: string;
  addressAr: string;
  hours: string;
  hoursAr: string;
  phone: string;
  whatsapp: string;
  email: string;
}

export interface CandidateCV {
  id: string;
  code: string;
  name: string;
  initials?: string;
  country: CountryCode;
  role: WorkerRole;
  status: AvailabilityStatus;
  experienceLevel: ExperienceLevel;
  experienceYears: string;
  experienceYearsAr: string;
  experienceYearsBn?: string;
  priorCountry: string;
  priorCountryAr: string;
  priorCountryBn?: string;
  employmentExperiences?: Array<{ country: string; position?: string; duration: string }>;
  religion: ReligionType;
  age: number;
  nationality: string;
  nationalityAr: string;
  nationalityBn?: string;
  maritalStatus: string;
  maritalStatusAr: string;
  maritalStatusBn?: string;
  education: string;
  educationAr: string;
  educationBn?: string;
  languages: string[];
  skills: string[];
  skillsAr: string[];
  skillsBn?: string[];
  summary: string;
  summaryAr: string;
  summaryBn?: string;
  gamcaStatus: 'Cleared' | 'Scheduled';
  bmetStatus: 'Approved' | 'In Queue';
  contractPeriod: string;
  salaryExpectation: string;
  passportValidUntil: string;
  photoUrl?: string;
  fullBodyPhotoUrl?: string;
  passportNo?: string;
  passportExpiryDate?: string;
  resumeDate?: string;
  gender?: string;
  noOfKids?: string;
  weightKg?: string;
  heightInch?: string;
  mobileNo?: string;
  arabicLevel?: string;
  englishLevel?: string;
  experienceHistory?: string;
  videoUrl?: string;
  videoDuration?: string;
  videoTopic?: string;
  videoTopicAr?: string;
  videoTopicBn?: string;
  videoNote?: string;
  videoNoteAr?: string;
  videoNoteBn?: string;
}

export interface ApproachItem {
  number: string;
  title: string;
  titleAr: string;
  description: string;
  descriptionAr: string;
}

export interface ServiceCardItem {
  key: 'housemaid' | 'nanny' | 'cook' | 'caregiver' | 'worker' | 'ticketing';
  title: string;
  titleAr: string;
  description: string;
  descriptionAr: string;
  roleFilter?: WorkerRole;
}

export interface ProcessStepItem {
  step: string;
  title: string;
  titleAr: string;
  description: string;
  descriptionAr: string;
}

export interface TestimonialItem {
  id: string;
  quote: string;
  quoteAr: string;
  author: string;
  authorAr: string;
  location: string;
  locationAr: string;
  service: string;
  serviceAr: string;
  country: CountryCode;
}

export interface FaqItem {
  id: string;
  question: string;
  questionAr: string;
  answer: string;
  answerAr: string;
}

export interface DirectoryColumn {
  title: string;
  titleAr: string;
  items: { en: string; ar: string }[];
}

export const HQ_OFFICE: HQOfficeProfile = {
  name: 'Safe Track Travels — Dhaka HQ',
  nameAr: 'سيف تراك ترافلز — المقر الرئيسي دكا',
  subtitle: 'PV Overseas Pvt Ltd · Govt. Approved RL: 2875 Associate Desk',
  subtitleAr: 'مكتب شريك معتمد — ترخيص حكومي RL: 2875',
  address: '32, Nayapaltan, Dhaka-1000, Bangladesh',
  addressAr: '32 نايابالتان، دكا-1000، بنغلاديش',
  hours: 'Sat – Thu · 10:00 AM – 6:00 PM (BST)',
  hoursAr: 'السبت – الخميس · 10:00 ص – 6:00 م',
  phone: '+8801819467954',
  whatsapp: '8801819467954',
  email: 'info@safetracktravels.com',
};

export const COUNTRIES: Record<CountryCode, CountryProfile> = {
  QA: {
    code: 'QA',
    name: 'Qatar',
    nameAr: 'قطر',
    deskLabel: 'Doha Residence Desk',
    deskLabelAr: 'مكتب الدوحة للمنازل',
    heroTitle: 'Verified Domestic Staffing for Qatar Residences',
    heroTitleAr: 'توظيف منزلي موثق لمنازل قطر',
    heroSubtitle:
      'GAMCA-cleared housemaids, nannies, family cooks, and caregivers prepared in Dhaka for Doha, Al-Wakrah, and Al-Rayyan households.',
    heroSubtitleAr:
      'عاملات منزل ومربيات وطاهيات ومقدمات رعاية مفحوصات ومجهزات من دكا لعائلات الدوحة والوكرة والريان.',
    address: 'Al-Muntazah Partner Desk, Doha, Qatar',
    addressAr: 'مكتب الشريك بالمنتزه، الدوحة، قطر',
    hours: 'Sun – Thu · 10:00 AM – 6:00 PM (AST)',
    hoursAr: 'الأحد – الخميس · 10:00 ص – 6:00 م',
    whatsapp: '8801819467954',
    email: 'info@safetracktravels.com',
    typicalSalary: 'New: QAR 1,000 · Experienced: QAR 1,200 / mo',
    typicalSalaryAr: 'جديدة: 1,000 ر.ق · خبرة: 1,200 ر.ق / شهرياً',
    avgTimeline: '35 – 55 Days',
    avgTimelineAr: '35 – 55 يوماً',
  },
  SA: {
    code: 'SA',
    name: 'Saudi Arabia',
    nameAr: 'المملكة العربية السعودية',
    deskLabel: 'Riyadh Family Desk',
    deskLabelAr: 'مكتب الرياض للعائلات',
    heroTitle: 'Licensed Domestic Staffing for Saudi Arabia',
    heroTitleAr: 'توظيف منزلي مرخص للمملكة العربية السعودية',
    heroSubtitle:
      'Screened TTC-trained and GCC-return domestic workers aligned with Musaned compliance for Riyadh, Jeddah, and Eastern Province homes.',
    heroSubtitleAr:
      'عاملات مدربات وذوات خبرة خليجية متوافقات مع إجراءات مساند لعائلات الرياض وجدة والمنطقة الشرقية.',
    address: 'Al-Olaya Coordination Desk, Riyadh, KSA',
    addressAr: 'مكتب التنسيق بالعليا، الرياض، السعودية',
    hours: 'Sun – Thu · 10:00 AM – 6:00 PM (AST)',
    hoursAr: 'الأحد – الخميس · 10:00 ص – 6:00 م',
    whatsapp: '8801819467954',
    email: 'info@safetracktravels.com',
    typicalSalary: 'New: SAR 1,000 · GCC Exp: SAR 1,200 / mo',
    typicalSalaryAr: 'جديدة: 1,000 ر.س · خبرة خليجية: 1,200 ر.س / شهرياً',
    avgTimeline: '40 – 65 Days',
    avgTimelineAr: '40 – 65 يوماً',
  },
  KW: {
    code: 'KW',
    name: 'Kuwait',
    nameAr: 'الكويت',
    deskLabel: 'Kuwait Villa Desk',
    deskLabelAr: 'مكتب الكويت للفلل',
    heroTitle: 'Private Domestic Staffing for Kuwait Residences',
    heroTitleAr: 'كوادر منزلية خاصة لمنازل الكويت',
    heroSubtitle:
      'Experienced GCC-return and TTC-trained candidates screened for Kuwaiti household etiquette, family cooking, childcare, and elderly assistance.',
    heroSubtitleAr:
      'مرشحات ذوات خبرة خليجية ومدربات على آداب البيت الكويتي والطبخ العائلي ورعاية الأطفال وكبار السن.',
    address: 'Al-Jahra & Hawalli Partner Desk, Kuwait',
    addressAr: 'مكتب الشريك بالجهراء وحولي، الكويت',
    hours: 'Sun – Thu · 10:00 AM – 6:00 PM (AST)',
    hoursAr: 'الأحد – الخميس · 10:00 ص – 6:00 م',
    whatsapp: '8801819467954',
    email: 'info@safetracktravels.com',
    typicalSalary: 'New: KWD 100 · GCC Exp: KWD 130 / mo',
    typicalSalaryAr: 'جديدة: 100 د.ك · خبرة خليجية: 130 د.ك / شهرياً',
    avgTimeline: '40 – 60 Days',
    avgTimelineAr: '40 – 60 يوماً',
  },
  JO: {
    code: 'JO',
    name: 'Jordan',
    nameAr: 'الأردن',
    deskLabel: 'Amman Household Desk',
    deskLabelAr: 'مكتب عمّان للمنازل',
    heroTitle: 'Trusted Household Staffing for Jordan Homes',
    heroTitleAr: 'كوادر منزلية موثوقة لمنازل الأردن',
    heroSubtitle:
      'Verified English- and Arabic-capable domestic helpers, nannies, and senior caregivers cleared in Dhaka for Amman residences.',
    heroSubtitleAr:
      'عاملات منزل ومربيات ومقدمات رعاية مسنين بمستوى جيد في الإنجليزية والعربية لمنازل عمّان.',
    address: 'Abdali Partner Coordination Desk, Amman, Jordan',
    addressAr: 'مكتب التنسيق بالعبدلي، عمّان، الأردن',
    hours: 'Sun – Thu · 10:00 AM – 6:00 PM (EET)',
    hoursAr: 'الأحد – الخميس · 10:00 ص – 6:00 م',
    whatsapp: '8801819467954',
    email: 'info@safetracktravels.com',
    typicalSalary: 'New: USD 225 · GCC Exp: USD 250 / mo',
    typicalSalaryAr: 'جديدة: 225 دولار · خبرة خليجية: 250 دولار / شهرياً',
    avgTimeline: '35 – 50 Days',
    avgTimelineAr: '35 – 50 يوماً',
  },
};

export const APPROACH_ITEMS: ApproachItem[] = [
  {
    number: '01',
    title: 'Face-to-Face Dhaka Screening',
    titleAr: 'مقابلة شخصية مباشرة في دكا',
    description:
      'Every candidate completes an in-person interview, original passport verification, and practical household skill check before listing.',
    descriptionAr:
      'تجتاز كل مرشحة مقابلة شخصية وفحص جواز السفر الأصلي وتقييم المهارات المنزلية قبل إدراجها.',
  },
  {
    number: '02',
    title: 'Studio Video & Live Calls',
    titleAr: 'فيديو تعريفي ومكالمة مباشرة',
    description:
      'Preview studio introductions or schedule a direct WhatsApp video interview with the candidate before issuing any visa.',
    descriptionAr:
      'شاهد الفيديو التعريفي أو احجز مقابلة فيديو مباشرة عبر واتساب قبل إصدار التأشيرة.',
  },
  {
    number: '03',
    title: 'Country-Dedicated Allocation',
    titleAr: 'تخصيص حصري لكل دولة',
    description:
      'Qatar, Saudi Arabia, Kuwait, and Jordan profiles remain strictly separated to eliminate double-booking and speed up processing.',
    descriptionAr:
      'تبقى ملفات قطر والسعودية والكويت والأردن مفصولة تماماً لمنع الحجز المزدوج وتسريع الإجراءات.',
  },
  {
    number: '04',
    title: 'GAMCA & BMET Compliance',
    titleAr: 'امتثال جامكا وتصريح السفر',
    description:
      'Medical clearance, training certificates, embassy attestation, and BMET smart cards are managed transparently end to end.',
    descriptionAr:
      'نُدير الفحص الطبي وشهادات التدريب والتصديقات وتصريح السفر بشفافية كاملة حتى المغادرة.',
  },
  {
    number: '05',
    title: 'Live Deployment Tracking',
    titleAr: 'تتبع مباشر لحالة السفر',
    description:
      'Families and partner agencies monitor medical, visa, flight ticket, and departure milestones using one secure reference code.',
    descriptionAr:
      'تتابع العائلات والوكالات الشريكة مراحل الفحص الطبي والتأشيرة والتذكرة والمغادرة برمز مرجعي واحد.',
  },
  {
    number: '06',
    title: 'Post-Arrival Coordination',
    titleAr: 'متابعة بعد الوصول',
    description:
      'Our Dhaka desk stays reachable in English, Arabic, and Bengali for smooth communication and onboarding support.',
    descriptionAr:
      'يبقى مكتبنا متاحاً بالعربية والإنجليزية والبنغالية لدعم التواصل السلس بعد وصول العاملة.',
  },
];

export const DIRECTORY_COLUMNS: DirectoryColumn[] = [
  {
    title: 'GCC Destinations',
    titleAr: 'وجهات الخليج والأردن',
    items: [
      { en: 'Qatar — Doha & Al-Rayyan', ar: 'قطر — الدوحة والريان' },
      { en: 'Saudi Arabia — Riyadh & Jeddah', ar: 'السعودية — الرياض وجدة' },
      { en: 'Kuwait — Hawalli & Al-Jahra', ar: 'الكويت — حولي والجهراء' },
      { en: 'Jordan — Amman Residences', ar: 'الأردن — منازل عمّان' },
    ],
  },
  {
    title: 'Household Roles',
    titleAr: 'الوظائف المنزلية',
    items: [
      { en: 'All-Round Housemaids', ar: 'عاملات منزل شاملات' },
      { en: 'Nannies & Newborn Care', ar: 'مربيات ورعاية رضع' },
      { en: 'Family Cooks & Kitchen Help', ar: 'طاهيات ومساعدة مطبخ' },
      { en: 'Elderly Caregivers', ar: 'مقدمات رعاية كبار السن' },
    ],
  },
  {
    title: 'Verification & Travel',
    titleAr: 'التحقق والسفر',
    items: [
      { en: 'GAMCA Medical Clearance', ar: 'الفحص الطبي جامكا' },
      { en: 'BMET Smart Card Approval', ar: 'تصريح وبطاقة BMET' },
      { en: 'Embassy Documentation', ar: 'توثيق السفارات' },
      { en: 'IATA Flight Coordination', ar: 'تنسيق تذاكر الطيران' },
    ],
  },
];

export const SERVICE_CARDS: ServiceCardItem[] = [
  {
    key: 'housemaid',
    title: 'Housemaids',
    titleAr: 'عاملات منزل',
    description:
      'Trained all-round housekeepers skilled in deep cleaning, laundry, ironing, and structured villa routines.',
    descriptionAr:
      'عاملات مدربات على التنظيف العميق والغسيل والكي وتنظيم الفلل باحترافية.',
    roleFilter: 'Housemaid',
  },
  {
    key: 'nanny',
    title: 'Nannies & Babysitters',
    titleAr: 'مربيات وجليسات أطفال',
    description:
      'Warm, patient childcare specialists experienced in infant routines, hygiene, school prep, and safety.',
    descriptionAr:
      'مربيات صبورات وذوات خبرة في رعاية الرضع والنظافة والتجهيز للمدرسة وسلامة الأطفال.',
    roleFilter: 'Nanny & Babysitter',
  },
  {
    key: 'cook',
    title: 'Cooks & Housekeepers',
    titleAr: 'طاهيات ومدبرات منزل',
    description:
      'Family cooks familiar with Gulf rice dishes, light continental meals, food hygiene, and kitchen care.',
    descriptionAr:
      'طاهيات متمرسات في الأكلات الخليجية والوجبات اليومية ونظافة المطبخ.',
    roleFilter: 'Cook & Housekeeper',
  },
  {
    key: 'caregiver',
    title: 'Elderly Caregivers',
    titleAr: 'رعاية كبار السن',
    description:
      'Compassionate attendants trained for daily senior assistance, mobility support, and calm companionship.',
    descriptionAr:
      'مقدمات رعاية مؤهلات لمساعدة كبار السن يومياً ودعم الحركة والمرافقة الهادئة.',
    roleFilter: 'Elderly Caregiver',
  },
  {
    key: 'worker',
    title: 'General Domestic Staff',
    titleAr: 'عمالة منزلية عامة',
    description:
      'Reliable multi-role domestic workers tailored for larger family compounds and hospitality households.',
    descriptionAr:
      'كوادر منزلية موثوقة متعددة المهام للعائلات الكبيرة والمنازل الواسعة.',
    roleFilter: 'General Domestic Worker',
  },
  {
    key: 'ticketing',
    title: 'B2B Partner Supply',
    titleAr: 'توريد للوكالات الشريكة',
    description:
      'Dedicated bulk quota allocation, verified dossiers, visa stamping, and departure coordination for GCC agencies.',
    descriptionAr:
      'تخصيص حصص للوكالات والمكاتب المعتمدة مع ملفات موثقة وتنسيق التأشيرات والمغادرة.',
  },
];

export const PROCESS_STEPS: ProcessStepItem[] = [
  {
    step: '01',
    title: 'Select Verified CVs',
    titleAr: 'اختيار السير الموثقة',
    description: 'Shortlist candidates from the dedicated Qatar, Saudi Arabia, Kuwait, or Jordan catalog.',
    descriptionAr: 'اختر المرشحات من القائمة المخصصة لقطر أو السعودية أو الكويت أو الأردن.',
  },
  {
    step: '02',
    title: 'Live Video Interview',
    titleAr: 'مقابلة فيديو مباشرة',
    description: 'Review studio recordings or speak directly with the candidate on WhatsApp.',
    descriptionAr: 'شاهد الفيديو التعريفي أو تحدث مباشرة مع المرشحة عبر واتساب.',
  },
  {
    step: '03',
    title: 'Medical & Contract',
    titleAr: 'الفحص الطبي والعقد',
    description: 'Candidate completes GAMCA medical fitness screening and signs the approved contract.',
    descriptionAr: 'تُكمل المرشحة الفحص الطبي جامكا وتوقّع عقد العمل المعتمد.',
  },
  {
    step: '04',
    title: 'Visa & BMET Clearance',
    titleAr: 'التأشيرة وتصريح السفر',
    description: 'Embassy stamping, training certificate attestation, and BMET approval completed in Dhaka.',
    descriptionAr: 'إنهاء توثيق السفارة وشهادات التدريب وتصريح السفر من مكتبنا في دكا.',
  },
  {
    step: '05',
    title: 'Flight & Arrival',
    titleAr: 'التذكرة والوصول',
    description: 'Confirmed flight itinerary shared via your live deployment tracking code until arrival.',
    descriptionAr: 'مشاركة تفاصيل الرحلة عبر رمز التتبع المباشر حتى وصول المرشحة.',
  },
];

export const TESTIMONIALS: TestimonialItem[] = [
  {
    id: 'rev-1',
    quote:
      'The WhatsApp video interview matched reality completely. Documents arrived organized, medical clearance stayed on schedule, and our housekeeper settled smoothly in Doha.',
    quoteAr:
      'كانت مقابلة الفيديو مطابقة للواقع تماماً. وصلت الأوراق منظمة والفحص الطبي في موعده، واستقرت العاملة بسلاسة في الدوحة.',
    author: 'Al-Thani Household',
    authorAr: 'عائلة آل ثاني',
    location: 'Doha, Qatar',
    locationAr: 'الدوحة، قطر',
    service: 'Housemaid Placement',
    serviceAr: 'توظيف عاملة منزلية',
    country: 'QA',
  },
  {
    id: 'rev-2',
    quote:
      'As a partner office in Riyadh, we value the strict country-separated CV pool and transparent deployment tracker. Zero duplicate profiles across months of cooperation.',
    quoteAr:
      'كمكتب شريك في الرياض، نُقدّر الفصل الصارم لقوائم السير الذاتية ونظام التتبع الشفاف بدون أي ملفات مكررة.',
    author: 'Al-Harbi Recruitment Desk',
    authorAr: 'مكتب الحربي للاستقدام',
    location: 'Riyadh, Saudi Arabia',
    locationAr: 'الرياض، السعودية',
    service: 'B2B Partner Supply',
    serviceAr: 'توريد للوكالات',
    country: 'SA',
  },
  {
    id: 'rev-3',
    quote:
      'Our elderly caregiver from Amman-return list speaks clear Arabic, keeps calm routines, and arrived with verified GAMCA and BMET papers.',
    quoteAr:
      'مقدمة الرعاية من قائمة الخبرة السابقة في عمّان تتحدث العربية بوضوح ووصلت بكافة أوراق جامكا والتصريح الموثقة.',
    author: 'Nassar Family',
    authorAr: 'عائلة نصار',
    location: 'Amman, Jordan',
    locationAr: 'عمّان، الأردن',
    service: 'Elderly Caregiver',
    serviceAr: 'رعاية كبار السن',
    country: 'JO',
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-1',
    question: 'How can I verify a candidate before issuing a visa?',
    questionAr: 'كيف أتحقق من المرشحة قبل إصدار التأشيرة؟',
    answer:
      'Every profile includes an official downloadable A4 PDF resume with passport and full-body photos, a live QR verification code, and studio video or live WhatsApp interview access.',
    answerAr:
      'يتضمن كل ملف سيرة ذاتية رسمية PDF مع صور الجواز وصورة كاملة ورمز QR للتحقق وإمكانية مقابلة فيديو مباشرة عبر واتساب.',
  },
  {
    id: 'faq-2',
    question: 'Are salaries fixed per destination country?',
    questionAr: 'هل الرواتب محددة حسب كل دولة؟',
    answer:
      'Yes. Official monthly bands are Qatar: New QAR 1,000 / Experienced QAR 1,200 · Saudi Arabia: New SAR 1,000 / GCC Experienced SAR 1,200 · Kuwait: New KWD 100 / GCC Experienced KWD 130 · Jordan: New USD 225 / GCC Experienced USD 250.',
    answerAr:
      'نعم. الرواتب الرسمية الشهرية: قطر 1,000 / 1,200 ر.ق · السعودية 1,000 / 1,200 ر.س · الكويت 100 / 130 د.ك · الأردن 225 / 250 دولار.',
  },
  {
    id: 'faq-3',
    question: 'Why are country CV lists kept strictly separate?',
    questionAr: 'لماذا تُفصل قوائم كل دولة عن الأخرى؟',
    answer:
      'Separating Qatar, Saudi Arabia, Kuwait, and Jordan prevents double-allocation and ensures every shortlisted CV is genuinely available for that destination desk.',
    answerAr:
      'فصل قوائم قطر والسعودية والكويت والأردن يمنع الحجز المزدوج ويضمن جاهزية كل مرشحة للدولة المختارة فعلياً.',
  },
  {
    id: 'faq-4',
    question: 'What is the typical deployment timeline from selection to arrival?',
    questionAr: 'كم تستغرق إجراءات السفر بعد اختيار المرشحة؟',
    answer:
      'Once visa authorization is received, GAMCA medical, embassy stamping, BMET approval, and ticketing normally complete within 35 to 60 days depending on the destination desk.',
    answerAr:
      'بعد استلام تفويض التأشيرة، تستغرق الإجراءات عادة من 35 إلى 60 يوماً حسب الدولة.',
  },
];

function makeCandidate(
  data: Omit<CandidateCV, 'photoUrl' | 'fullBodyPhotoUrl' | 'videoDuration' | 'videoTopic' | 'videoTopicAr' | 'videoNote' | 'videoNoteAr'>
): CandidateCV {
  const media = getCandidateMedia(data.id);
  return {
    ...data,
    photoUrl: media.photoUrl,
    fullBodyPhotoUrl: media.fullBodyPhotoUrl,
    videoDuration: media.videoDuration,
    videoTopic: media.videoTopic,
    videoTopicAr: media.videoTopicAr,
    videoNote: media.videoNote,
    videoNoteAr: media.videoNoteAr,
  };
}

export const CANDIDATE_CVS: CandidateCV[] = [
  makeCandidate({
    id: 'qa-101',
    code: 'ST-QA-101',
    name: 'Rabeya Khatun',
    country: 'QA',
    role: 'Housemaid',
    status: 'Ready to Travel',
    experienceLevel: 'Experienced',
    experienceYears: '3 Years',
    experienceYearsAr: '3 سنوات',
    experienceYearsBn: '৩ বছর',
    priorCountry: 'Doha, Qatar',
    priorCountryAr: 'الدوحة، قطر',
    priorCountryBn: 'দোহা, কাতার',
    religion: 'Muslim',
    age: 31,
    nationality: 'Bangladeshi',
    nationalityAr: 'بنغلاديشية',
    nationalityBn: 'বাংলাদেশি',
    maritalStatus: 'Married',
    maritalStatusAr: 'متزوجة',
    maritalStatusBn: 'বিবাহিত',
    education: 'Secondary School (SSC)',
    educationAr: 'الثانوية العامة',
    educationBn: 'এসএসসি পাস',
    languages: ['Arabic (Good)', 'Bengali'],
    skills: ['Deep Cleaning', 'Laundry & Ironing', 'Gulf Kitchen Help', 'Villa Organization'],
    skillsAr: ['تنظيف عميق', 'غسيل وكي', 'مساعدة مطبخ خليجي', 'ترتيب الفلل'],
    skillsBn: ['ডিপ ক্লিনিং', 'লন্ড্রি ও ইস্ত্রি', 'রান্নায় সহায়তা', 'ভিলা গুছানো'],
    summary:
      'Polite Doha-return housekeeper with 3 years experience maintaining modern family villas, laundry care, and daily kitchen support.',
    summaryAr:
      'عاملة منزلية بخبرة 3 سنوات في الدوحة في إدارة الفلل الحديثة والعناية بالملابس ومساعدة المطبخ.',
    summaryBn:
      'দোহায় ৩ বছরের কাজের অভিজ্ঞতাসম্পন্ন ভদ্র ও দায়িত্বশীল গৃহকর্মী; আধুনিক ভিলা পরিচ্ছন্নতা ও লন্ড্রিতে দক্ষ।',
    gamcaStatus: 'Cleared',
    bmetStatus: 'Approved',
    contractPeriod: '2 Years',
    salaryExpectation: 'QAR 1,200 / mo',
    passportValidUntil: '2031',
    arabicLevel: 'GOOD',
    englishLevel: 'NO',
    noOfKids: '2',
    weightKg: '55 KG',
    heightInch: '61 INCH',
  }),
  makeCandidate({
    id: 'qa-102',
    code: 'ST-QA-102',
    name: 'Nasrin Akter',
    country: 'QA',
    role: 'Nanny & Babysitter',
    status: 'CV Sent',
    experienceLevel: 'Fresher',
    experienceYears: 'Trained (TTC)',
    experienceYearsAr: 'مدربة (TTC)',
    experienceYearsBn: 'প্রশিক্ষিত (টিটিসি)',
    priorCountry: 'Dhaka Certified',
    priorCountryAr: 'مؤهلة من دكا',
    priorCountryBn: 'ঢাকা টিটিসি সনদপ্রাপ্ত',
    religion: 'Muslim',
    age: 26,
    nationality: 'Bangladeshi',
    nationalityAr: 'بنغلاديشية',
    nationalityBn: 'বাংলাদেশি',
    maritalStatus: 'Single',
    maritalStatusAr: 'عزباء',
    maritalStatusBn: 'অবিবাহিত',
    education: 'Class 10 Pass',
    educationAr: 'الصف العاشر',
    educationBn: 'দশম শ্রেণি',
    languages: ['English (Basic)', 'Bengali'],
    skills: ['Infant Care', 'Baby Feeding', 'Light Cleaning', 'Nursery Hygiene'],
    skillsAr: ['رعاية الرضع', 'إطعام الأطفال', 'تنظيف خفيف', 'نظافة غرفة الطفل'],
    skillsBn: ['শিশু পরিচর্যা', 'খাবার প্রস্তুতি', 'হালকা পরিচ্ছন্নতা', 'নার্সারি হাইজিন'],
    summary:
      'Calm, TTC-certified fresher focused on infant care, hygiene routines, and supportive household help for young Doha families.',
    summaryAr:
      'مرشحة جديدة معتمدة من مركز التدريب، تركز على رعاية الرضع والنظافة اليومية ودعم العائلات الشابة في الدوحة.',
    summaryBn:
      'ঢাকা টিটিসি প্রশিক্ষিত শান্ত ও যত্নশীল নতুন প্রার্থী; শিশু পরিচর্যা ও ঘরের পরিচ্ছন্নতায় পারদর্শী।',
    gamcaStatus: 'Scheduled',
    bmetStatus: 'In Queue',
    contractPeriod: '2 Years',
    salaryExpectation: 'QAR 1,000 / mo',
    passportValidUntil: '2032',
    arabicLevel: 'BASIC',
    englishLevel: 'NO',
    noOfKids: '0',
    weightKg: '52 KG',
    heightInch: '60 INCH',
  }),
  makeCandidate({
    id: 'sa-201',
    code: 'ST-SA-201',
    name: 'Salma Begum',
    country: 'SA',
    role: 'Cook & Housekeeper',
    status: 'Ready to Travel',
    experienceLevel: 'Experienced',
    experienceYears: '4 Years',
    experienceYearsAr: '4 سنوات',
    experienceYearsBn: '৪ বছর',
    priorCountry: 'Riyadh, Saudi Arabia',
    priorCountryAr: 'الرياض، السعودية',
    priorCountryBn: 'রিয়াদ, সৌদি আরব',
    religion: 'Muslim',
    age: 35,
    nationality: 'Bangladeshi',
    nationalityAr: 'بنغلاديشية',
    nationalityBn: 'বাংলাদেশি',
    maritalStatus: 'Married',
    maritalStatusAr: 'متزوجة',
    maritalStatusBn: 'বিবাহিত',
    education: 'Class 8 Pass',
    educationAr: 'الصف الثامن',
    educationBn: 'অষ্টম শ্রেণি',
    languages: ['Arabic (Fluent)', 'Bengali'],
    skills: ['Gulf Cooking', 'Kabsa & Rice Dishes', 'Kitchen Hygiene', 'Laundry & Ironing'],
    skillsAr: ['طبخ خليجي', 'الكبسة والأرز', 'نظافة المطبخ', 'غسيل وكي'],
    skillsBn: ['গাল্ফ রান্না', 'কাবসা ও রাইস', 'কিচেন হাইজিন', 'ধোয়া ও ইস্ত্রি'],
    summary:
      'Riyadh-return family cook confident in Arabic meals, neat kitchen organization, and complete villa housekeeping.',
    summaryAr:
      'طاهية بخبرة سابقة في الرياض متقنة للأكلات الخليجية وتنظيم المطبخ والتنظيف الشامل.',
    summaryBn:
      'রিয়াদে ৪ বছরের অভিজ্ঞতাসম্পন্ন দক্ষ রাঁধুনি; আরবি খাবার, কাবসা ও ঘর ব্যবস্থাপনায় অত্যন্ত অভিজ্ঞ।',
    gamcaStatus: 'Cleared',
    bmetStatus: 'Approved',
    contractPeriod: '2 Years',
    salaryExpectation: 'SAR 1,200 / mo',
    passportValidUntil: '2030',
    arabicLevel: 'FLUENT',
    englishLevel: 'NO',
    noOfKids: '2',
    weightKg: '58 KG',
    heightInch: '62 INCH',
  }),
  makeCandidate({
    id: 'sa-202',
    code: 'ST-SA-202',
    name: 'Taslima Akter',
    country: 'SA',
    role: 'Housemaid',
    status: 'CV Sent',
    experienceLevel: 'Fresher',
    experienceYears: 'Trained (TTC)',
    experienceYearsAr: 'مدربة (TTC)',
    experienceYearsBn: 'প্রশিক্ষিত (টিটিসি)',
    priorCountry: 'Dhaka Certified',
    priorCountryAr: 'مؤهلة من دكا',
    priorCountryBn: 'ঢাকা টিটিসি সনদপ্রাপ্ত',
    religion: 'Muslim',
    age: 27,
    nationality: 'Bangladeshi',
    nationalityAr: 'بنغلاديشية',
    nationalityBn: 'বাংলাদেশি',
    maritalStatus: 'Married',
    maritalStatusAr: 'متزوجة',
    maritalStatusBn: 'বিবাহিত',
    education: 'Class 9 Pass',
    educationAr: 'الصف التاسع',
    educationBn: 'নবম শ্রেণি',
    languages: ['Arabic (Basic)', 'Bengali'],
    skills: ['Home Cleaning', 'Dishwashing', 'Laundry Care', 'Tea & Light Meals'],
    skillsAr: ['تنظيف المنزل', 'غسيل الأواني', 'العناية بالملابس', 'الشاي والوجبات الخفيفة'],
    skillsBn: ['ঘর পরিষ্কার', 'থালাবাসন ধোয়া', 'কাপড়ের যত্ন', 'চা ও হালকা নাস্তা'],
    summary:
      'Well-mannered TTC-trained candidate ready for structured household cleaning, laundry, and kitchen support in Saudi Arabia.',
    summaryAr:
      'مرشحة مهذبة ومدربة جاهزة لأعمال التنظيف والغسيل ومساعدة المطبخ في منازل السعودية.',
    summaryBn:
      'সৌদি পরিবারের জন্য উপযুক্ত ভদ্র ও টিটিসি প্রশিক্ষিত প্রার্থী; পরিচ্ছন্নতা ও রান্নায় সহায়তায় পারদর্শী।',
    gamcaStatus: 'Scheduled',
    bmetStatus: 'In Queue',
    contractPeriod: '2 Years',
    salaryExpectation: 'SAR 1,000 / mo',
    passportValidUntil: '2032',
    arabicLevel: 'BASIC',
    englishLevel: 'NO',
    noOfKids: '1',
    weightKg: '53 KG',
    heightInch: '60 INCH',
  }),
  makeCandidate({
    id: 'kw-301',
    code: 'ST-KW-301',
    name: 'Rina Begum',
    country: 'KW',
    role: 'General Domestic Worker',
    status: 'Visa Processing',
    experienceLevel: 'Experienced',
    experienceYears: '3.5 Years',
    experienceYearsAr: '3.5 سنوات',
    experienceYearsBn: '৩.৫ বছর',
    priorCountry: 'Salmiya, Kuwait',
    priorCountryAr: 'السالمية، الكويت',
    priorCountryBn: 'সালমিয়া, কুয়েত',
    religion: 'Muslim',
    age: 33,
    nationality: 'Bangladeshi',
    nationalityAr: 'بنغلاديشية',
    nationalityBn: 'বাংলাদেশি',
    maritalStatus: 'Married',
    maritalStatusAr: 'متزوجة',
    maritalStatusBn: 'বিবাহিত',
    education: 'Class 8 Pass',
    educationAr: 'الصف الثامن',
    educationBn: 'অষ্টম শ্রেণি',
    languages: ['Arabic (Good)', 'Bengali'],
    skills: ['Villa Housekeeping', 'Washing & Ironing', 'Guest Hospitality', 'Kitchen Support'],
    skillsAr: ['تنظيف الفلل', 'غسيل وكي', 'ضيافة الزوار', 'مساعدة المطبخ'],
    skillsBn: ['ভিলা হাউসকিপিং', 'ধোয়া ও ইস্ত্রি', 'অতিথি আপ্যায়ন', 'রান্নায় সহায়তা'],
    summary:
      'GCC-return domestic worker experienced in Kuwaiti family etiquette, garment ironing, hospitality, and daily housekeeping.',
    summaryAr:
      'عاملة بخبرة خليجية في الكويت متمرسة في آداب البيت الكويتي وكي الملابس والضيافة.',
    summaryBn:
      'কুয়েতের সালমিয়ায় কাজের অভিজ্ঞতাসম্পন্ন প্রার্থী; কাপড় ইস্ত্রি, অতিথি আপ্যায়ন ও ভিলা পরিচর্যায় দক্ষ।',
    gamcaStatus: 'Cleared',
    bmetStatus: 'Approved',
    contractPeriod: '2 Years',
    salaryExpectation: 'KWD 130 / mo',
    passportValidUntil: '2031',
    arabicLevel: 'GOOD',
    englishLevel: 'NO',
    noOfKids: '2',
    weightKg: '56 KG',
    heightInch: '61 INCH',
  }),
  makeCandidate({
    id: 'jo-401',
    code: 'ST-JO-401',
    name: 'Morsheda Begum',
    country: 'JO',
    role: 'Elderly Caregiver',
    status: 'Ready to Travel',
    experienceLevel: 'Experienced',
    experienceYears: '3 Years',
    experienceYearsAr: '3 سنوات',
    experienceYearsBn: '৩ বছর',
    priorCountry: 'Amman, Jordan',
    priorCountryAr: 'عمّان، الأردن',
    priorCountryBn: 'আম্মান, জর্ডান',
    religion: 'Muslim',
    age: 34,
    nationality: 'Bangladeshi',
    nationalityAr: 'بنغلاديشية',
    nationalityBn: 'বাংলাদেশি',
    maritalStatus: 'Married',
    maritalStatusAr: 'متزوجة',
    maritalStatusBn: 'বিবাহিত',
    education: 'Class 8 Pass',
    educationAr: 'الصف الثامن',
    educationBn: 'অষ্টম শ্রেণি',
    languages: ['Arabic (Conversational)', 'Bengali'],
    skills: ['Elderly Companionship', 'Gentle Personal Care', 'Home Tidiness', 'Tea & Light Meals'],
    skillsAr: ['مرافقة كبار السن', 'رعاية شخصية لطيفة', 'ترتيب المنزل', 'الشاي والوجبات الخفيفة'],
    skillsBn: ['বয়স্ক সঙ্গ', 'যত্নশীল সেবা', 'ঘর গোছানো', 'চা ও হালকা খাবার'],
    summary:
      'Calm, trustworthy caregiver returning with verified Amman reference. Experienced with daily senior assistance, light cooking, and quiet apartment care.',
    summaryAr:
      'مقدمة رعاية هادئة وموثوقة بخبرة سابقة في عمّان في مساعدة كبار السن والطبخ الخفيف وترتيب الشقة.',
    summaryBn:
      'আম্মানে কাজের যাচাইকৃত অভিজ্ঞতাসম্পন্ন শান্ত ও বিশ্বস্ত কেয়ারগিভার; বয়স্ক সেবা ও হালকা রান্নায় দক্ষ।',
    gamcaStatus: 'Cleared',
    bmetStatus: 'Approved',
    contractPeriod: '2 Years',
    salaryExpectation: 'USD 250 / mo',
    passportValidUntil: '2030',
    arabicLevel: 'GOOD',
    englishLevel: 'NO',
    noOfKids: '1',
    weightKg: '54 KG',
    heightInch: '62 INCH',
  }),
];
