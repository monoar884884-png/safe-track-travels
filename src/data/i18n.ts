import type { LangCode } from './siteData';

export interface UiCopy {
  brandName: string;
  navHome: string;
  navCvs: string;
  navTrack: string;
  navServices: string;
  navLocations: string;
  navAbout: string;
  navCompliance: string;
  navProcess: string;
  navFaq: string;
  navContact: string;
  navPrimaryCta: string;
  heroCtaPrimary: string;
  heroCtaSecondary: string;
  trustLicense: string;
  trustGamca: string;
  trustCoverage: string;
  countryLabel: string;
  salaryBandLabel: string;
  avgTimelineLabel: string;
  hqTag: string;
  activeDeskTag: string;
  adminPortalLink: string;
  homePortalHeading: string;
  homePortalDesc: string;
  portalCardTitle: string;
  portalCardDesc: string;
  homeTrackHeading: string;
  homeTrackDesc: string;
  homeTrackBtn: string;
  aboutTitle: string;
  dropcapText: string;
  aboutBody1: string;
  aboutBody2: string;
  aboutBody3: string;
  aboutCardTitle: string;
  aboutCardDesc: string;
  btnMoreAbout: string;
  approachTitle: string;
  approachSubtitle: string;
  guarantee2Title: string;
  guarantee2Desc: string;
  guarantee3Title: string;
  guarantee3Desc: string;
  guarantee4Title: string;
  guarantee4Desc: string;
  split1Title: string;
  split1Heading: string;
  split1Subheading: string;
  split1Body1: string;
  split1Body2: string;
  split1Body3: string;
  split1CardDesc: string;
  servicesTitle: string;
  servicesSubtitle: string;
  processTitle: string;
  processSubtitle: string;
  btnCandidateApp: string;
  btnB2bPartner: string;
  officesTitle: string;
  officesSubtitle: string;
  reviewsTitle: string;
  reviewsSubtitle: string;
  faqTitle: string;
  faqSubtitle: string;
  formTitle: string;
  formSubtitle: string;
  tabEmployer: string;
  tabB2b: string;
  tabCandidate: string;
  footerRights: string;
  backToHome: string;
  cvSectionTitle: string;
  cvSectionSubtitle: string;
  tabCvFormat: string;
  tabVideoSession: string;
  videoSectionNote: string;
  strictPrefix: string;
  strictBody: string;
  cvVerifiedSuffix: string;
  syncBtn: string;
  syncedToast: string;
  shortlistBtn: string;
  searchPlaceholder: string;
  sortByLabel: string;
  sortDefault: string;
  sortExpDesc: string;
  sortExpAsc: string;
  sortGccFirst: string;
  sortNonGccFirst: string;
  allRoles: string;
  allStatus: string;
  allExperience: string;
  expExperienced: string;
  expFresher: string;
  allReligions: string;
  relMuslim: string;
  relNonMuslim: string;
  clearShortlist: string;
  sendShortlistWa: string;
  noCvsTitle: string;
  noCvsDesc: string;
  resetFilters: string;
  yrsSuffix: string;
  yearsWord: string;
  priorWorkLabel: string;
  modalSalary: string;
  viewFullCv: string;
  copyShareLink: string;
  linkCopied: string;
  watchVideoIntro: string;
  bookLiveSession: string;
  videoReadyLabel: string;
  studioPreviewLabel: string;
  videoPreviewNotice: string;
  modalAge: string;
  modalReligion: string;
  modalMarital: string;
  modalEducation: string;
  modalPriorExp: string;
  modalContract: string;
  modalGamca: string;
  modalBmet: string;
  modalSkills: string;
  modalLanguages: string;
  modalWhatsapp: string;
}

export const UI_COPY: Record<LangCode, UiCopy> = {
  en: {
    brandName: 'Safe Track Travels',
    navHome: 'Home',
    navCvs: 'Available CVs',
    navTrack: 'Track Visa',
    navServices: 'Services',
    navLocations: 'Offices',
    navAbout: 'About',
    navCompliance: 'Compliance',
    navProcess: 'Process',
    navFaq: 'FAQ',
    navContact: 'Contact',
    navPrimaryCta: 'Request a Worker',
    heroCtaPrimary: 'Browse Available CVs',
    heroCtaSecondary: 'Request a Worker',
    trustLicense: 'Govt. Approved RL: 2875',
    trustGamca: 'GAMCA & BMET Cleared',
    trustCoverage: 'QA · SA · KW · JO',
    countryLabel: 'Destination Desk',
    salaryBandLabel: 'Official Salary Band',
    avgTimelineLabel: 'Typical Timeline',
    hqTag: 'Headquarters',
    activeDeskTag: 'Active Desk',
    adminPortalLink: 'Admin Portal',
    homePortalHeading: 'Dedicated Available CVs Portal',
    homePortalDesc:
      'Explore country-separated candidate photos, downloadable A4 PDF resumes, and studio video introductions.',
    portalCardTitle: 'Private Client CV Catalog',
    portalCardDesc: 'Filter by role, experience, religion, and availability — never mixed across countries.',
    homeTrackHeading: 'Live Visa & Deployment Tracker',
    homeTrackDesc:
      'Already selected a candidate? Enter the reference code issued by our Dhaka desk to view medical, visa, and flight progress.',
    homeTrackBtn: 'Open Live Tracker',
    aboutTitle: 'About Safe Track Travels',
    dropcapText: 'R',
    aboutBody1:
      'eliable placement begins with honest alignment. Before any profile enters our Qatar, Saudi Arabia, Kuwait, or Jordan catalog, our Dhaka team interviews each candidate face to face.',
    aboutBody2:
      'Operating as an associate desk under PV Overseas Pvt Ltd (Govt. Approved RL: 2875), we coordinate medical screening, training certification, embassy documentation, and flight dispatch transparently.',
    aboutBody3:
      'Every family and partner agency receives direct multilingual coordination in English, Arabic, and Bengali from shortlist through arrival.',
    aboutCardTitle: 'Verified Screening Desk',
    aboutCardDesc: 'Original passport check, face-to-face interview, and studio introduction recorded in Dhaka.',
    btnMoreAbout: 'View Compliance Standards',
    approachTitle: 'Our Approach',
    approachSubtitle: 'Six operational standards protecting families and partner agencies from selection to arrival.',
    guarantee2Title: 'GAMCA Medical Fitness',
    guarantee2Desc: 'Authorized medical centers verify full health fitness before visa processing.',
    guarantee3Title: 'BMET Smart Clearance',
    guarantee3Desc: 'Govt. emigration registration and airport clearance completed transparently.',
    guarantee4Title: 'Zero Double-Allocation',
    guarantee4Desc: 'Strict separation across Qatar, Saudi Arabia, Kuwait, and Jordan catalogs.',
    split1Title: 'Verification & Readiness',
    split1Heading: 'Built for Trust & Embassy Compliance',
    split1Subheading: 'Dhaka Screening Studio & Training Coordination',
    split1Body1:
      'Candidates complete practical household orientation, safety awareness, and basic Arabic/English communication refreshers prior to deployment.',
    split1Body2:
      'Official PDF dossiers include passport and full-body photography plus a live QR link to confirm availability in real time.',
    split1Body3:
      'Partner agencies receive clean documentation packs ready for embassy submission and flight booking.',
    split1CardDesc: 'Licensed associate operations · 32 Nayapaltan, Dhaka-1000',
    servicesTitle: 'Our Services',
    servicesSubtitle: 'Specialized household recruitment categories plus dedicated B2B partner supply.',
    processTitle: 'Deployment Process',
    processSubtitle: 'Five clear milestones from CV selection to safe arrival.',
    btnCandidateApp: 'Apply as Candidate',
    btnB2bPartner: 'B2B Agency Partnership',
    officesTitle: 'Global Coordination Desks',
    officesSubtitle: 'Dhaka headquarters connected with dedicated GCC and Jordan partner desks.',
    reviewsTitle: 'Client & Partner Trust',
    reviewsSubtitle: 'Feedback from families and licensed recruitment offices across the region.',
    faqTitle: 'Frequently Asked Questions',
    faqSubtitle: 'Clear answers on candidate verification, official salaries, timelines, and partnerships.',
    formTitle: 'Submit an Inquiry',
    formSubtitle: 'Request a worker, explore B2B agency cooperation, or apply as a candidate.',
    tabEmployer: 'Hire for Home',
    tabB2b: 'B2B Partner',
    tabCandidate: 'Candidate Application',
    footerRights: 'All rights reserved.',
    backToHome: 'Back to Home',
    cvSectionTitle: 'Available CVs & Video Sessions',
    cvSectionSubtitle: 'Browse verified profiles strictly filtered by destination country.',
    tabCvFormat: 'CV Format',
    tabVideoSession: 'Video Session',
    videoSectionNote: 'Preview studio introductions and book direct WhatsApp video interviews.',
    strictPrefix: 'Active Catalog:',
    strictBody: 'Showing verified profiles exclusively for',
    cvVerifiedSuffix: 'verified profiles',
    syncBtn: 'Refresh',
    syncedToast: 'Updated',
    shortlistBtn: 'Shortlist',
    searchPlaceholder: 'Search by name, code, skill, or prior country...',
    sortByLabel: 'Sort',
    sortDefault: 'Recommended',
    sortExpDesc: 'Most Experience',
    sortExpAsc: 'Least Experience',
    sortGccFirst: 'GCC Return First',
    sortNonGccFirst: 'Fresher / Non-GCC First',
    allRoles: 'All Categories',
    allStatus: 'All Availability',
    allExperience: 'All Experience Levels',
    expExperienced: 'Experienced',
    expFresher: 'Fresher / Trained',
    allReligions: 'All Religions',
    relMuslim: 'Muslim',
    relNonMuslim: 'Non-Muslim',
    clearShortlist: 'Clear shortlist',
    sendShortlistWa: 'Send via WhatsApp',
    noCvsTitle: 'No matching profiles found',
    noCvsDesc: 'Try adjusting your search or filters, or submit your household requirements directly to our Dhaka desk.',
    resetFilters: 'Reset Filters',
    yrsSuffix: 'yrs',
    yearsWord: 'years',
    priorWorkLabel: 'Prior Experience',
    modalSalary: 'Monthly Salary',
    viewFullCv: 'View Full CV',
    copyShareLink: 'Copy Share Link',
    linkCopied: 'Link Copied',
    watchVideoIntro: 'Watch Video Intro',
    bookLiveSession: 'Live WhatsApp Call',
    videoReadyLabel: 'Video Ready',
    studioPreviewLabel: 'Studio Preview',
    videoPreviewNotice: 'Studio photo preview shown below. Contact our desk on WhatsApp for a live video interview.',
    modalAge: 'Age',
    modalReligion: 'Religion',
    modalMarital: 'Marital Status',
    modalEducation: 'Education',
    modalPriorExp: 'Prior Work',
    modalContract: 'Contract',
    modalGamca: 'GAMCA Medical',
    modalBmet: 'BMET Status',
    modalSkills: 'Key Skills',
    modalLanguages: 'Languages',
    modalWhatsapp: 'Direct WhatsApp',
  },
  ar: {
    brandName: 'سيف تراك ترافلز',
    navHome: 'الرئيسية',
    navCvs: 'السير المتاحة',
    navTrack: 'تتبع التأشيرة',
    navServices: 'الخدمات',
    navLocations: 'المكاتب',
    navAbout: 'من نحن',
    navCompliance: 'الامتثال',
    navProcess: 'المراحل',
    navFaq: 'الأسئلة',
    navContact: 'تواصل معنا',
    navPrimaryCta: 'اطلب عاملة',
    heroCtaPrimary: 'تصفح السير المتاحة',
    heroCtaSecondary: 'اطلب عاملة الآن',
    trustLicense: 'معتمد حكومياً RL: 2875',
    trustGamca: 'جامكا وتصريح BMET',
    trustCoverage: 'قطر · السعودية · الكويت · الأردن',
    countryLabel: 'مكتب الدولة',
    salaryBandLabel: 'الراتب الرسمي',
    avgTimelineLabel: 'المدة المتوقعة',
    hqTag: 'المقر الرئيسي',
    activeDeskTag: 'المكتب النشط',
    adminPortalLink: 'لوحة الإدارة',
    homePortalHeading: 'بوابة السير الذاتية المتاحة',
    homePortalDesc: 'تصفح صور المرشحات حسب كل دولة مع سير ذاتية رسمية PDF ومقاطع فيديو تعريفية.',
    portalCardTitle: 'كتالوج السير الذاتية الموثق',
    portalCardDesc: 'فلترة حسب الوظيفة والخبرة والديانة والحالة — مع فصل تام بين الدول.',
    homeTrackHeading: 'تتبع التأشيرة والسفر مباشرة',
    homeTrackDesc: 'اخترت مرشحة بالفعل؟ أدخل الرقم المرجعي لمتابعة الفحص الطبي والتأشيرة والتذكرة.',
    homeTrackBtn: 'فتح التتبع المباشر',
    aboutTitle: 'عن سيف تراك ترافلز',
    dropcapText: 'ي',
    aboutBody1:
      'بدأ التوظيف الناجح بمطابقة دقيقة وصادقة. يجري فريقنا في دكا مقابلة شخصية مباشرة مع كل مرشحة قبل إدراج ملفها.',
    aboutBody2:
      'نعمل كمكتب شريك معتمد تحت ترخيص PV Overseas Pvt Ltd (RL: 2875) لإدارة الفحوصات الطبية والتوثيق وتصريح السفر.',
    aboutBody3:
      'نوفر تواصلاً مباشراً بالعربية والإنجليزية والبنغالية منذ الاختيار وحتى الوصول.',
    aboutCardTitle: 'مكتب الفحص والاعتماد',
    aboutCardDesc: 'تدقيق الجواز الأصلي ومقابلة شخصية وفيديو استوديو من دكا.',
    btnMoreAbout: 'عرض معايير الامتثال',
    approachTitle: 'منهجيتنا',
    approachSubtitle: 'ستة معايير تحمي العائلات والوكالات الشريكة من الاختيار حتى الوصول.',
    guarantee2Title: 'فحص جامكا الطبي',
    guarantee2Desc: 'مراكز معتمدة تتأكد من اللياقة الصحية قبل إجراءات التأشيرة.',
    guarantee3Title: 'تصريح السفر BMET',
    guarantee3Desc: 'إتمام تسجيل الهجرة والتصريح الرسمي بشفافية كاملة.',
    guarantee4Title: 'منع الحجز المزدوج',
    guarantee4Desc: 'فصل كامل بين قوائم قطر والسعودية والكويت والأردن.',
    split1Title: 'التحقق والجاهزية',
    split1Heading: 'مصمم للثقة والامتثال الرسمي',
    split1Subheading: 'استوديو الفحص وتنسيق التدريب في دكا',
    split1Body1:
      'تُكمل المرشحات التوجيه المنزلي العملي وأساسيات التواصل العربي والإنجليزي قبل السفر.',
    split1Body2:
      'تتضمن ملفات PDF صور الجواز وصورة كاملة ورمز QR مباشر للتحقق من الجاهزية.',
    split1Body3:
      'تحصل الوكالات الشريكة على ملفات منظمة جاهزة للتقديم للسفارة والحجز.',
    split1CardDesc: 'عمليات مرخصة · 32 نايابالتان، دكا-1000',
    servicesTitle: 'خدماتنا',
    servicesSubtitle: 'فئات العمالة المنزلية المتخصصة بالإضافة إلى توريد الوكالات الشريكة.',
    processTitle: 'خطوات الاستقدام',
    processSubtitle: 'خمس مراحل واضحة من اختيار السيرة الذاتية حتى الوصول الآمن.',
    btnCandidateApp: 'التقديم كمرشحة',
    btnB2bPartner: 'شراكة الوكالات B2B',
    officesTitle: 'مكاتب التنسيق',
    officesSubtitle: 'مقر دكا الرئيسي متصل بمكاتب الشركاء في الخليج والأردن.',
    reviewsTitle: 'ثقة العائلات والشركاء',
    reviewsSubtitle: 'آراء العملاء ومكاتب الاستقدام المعتمدة في المنطقة.',
    faqTitle: 'الأسئلة الشائعة',
    faqSubtitle: 'إجابات واضحة حول التحقق والرواتب الرسمية والمدد الزمنية.',
    formTitle: 'إرسال طلب جديد',
    formSubtitle: 'اطلب عاملة منزلية أو تواصل للشراكة أو قدّم كمرشحة.',
    tabEmployer: 'توظيف لمنزلك',
    tabB2b: 'شراكة وكالات',
    tabCandidate: 'تقديم مرشحة',
    footerRights: 'جميع الحقوق محفوظة.',
    backToHome: 'العودة للرئيسية',
    cvSectionTitle: 'السير الذاتية وجلسات الفيديو',
    cvSectionSubtitle: 'ملفات موثقة مفصولة بالكامل حسب الدولة المختارة.',
    tabCvFormat: 'عرض السير الذاتية',
    tabVideoSession: 'جلسات الفيديو',
    videoSectionNote: 'شاهد الفيديوهات التعريفية واحجز مقابلة مباشرة عبر واتساب.',
    strictPrefix: 'القائمة النشطة:',
    strictBody: 'عرض المرشحات الموثقات حصرياً لـ',
    cvVerifiedSuffix: 'ملفات موثقة',
    syncBtn: 'تحديث',
    syncedToast: 'تم التحديث',
    shortlistBtn: 'المختارة',
    searchPlaceholder: 'ابحث بالاسم أو الرمز أو المهارة أو الخبرة...',
    sortByLabel: 'الترتيب',
    sortDefault: 'الموصى به',
    sortExpDesc: 'الأكثر خبرة',
    sortExpAsc: 'الأقل خبرة',
    sortGccFirst: 'ذوات الخبرة الخليجية أولاً',
    sortNonGccFirst: 'لأول مرة أولاً',
    allRoles: 'جميع الفئات',
    allStatus: 'جميع الحالات',
    allExperience: 'جميع مستويات الخبرة',
    expExperienced: 'ذات خبرة',
    expFresher: 'لأول مرة / مدربة',
    allReligions: 'جميع الديانات',
    relMuslim: 'مسلمة',
    relNonMuslim: 'غير مسلمة',
    clearShortlist: 'مسح القائمة',
    sendShortlistWa: 'إرسال عبر واتساب',
    noCvsTitle: 'لم يتم العثور على مرشحات مطابقة',
    noCvsDesc: 'جرّب تعديل خيارات البحث أو أرسل متطلباتك مباشرة إلى مكتب دكا.',
    resetFilters: 'إعادة ضبط الفلاتر',
    yrsSuffix: 'سنة',
    yearsWord: 'سنة',
    priorWorkLabel: 'الخبرة السابقة',
    modalSalary: 'الراتب الشهري',
    viewFullCv: 'عرض السيرة الكاملة',
    copyShareLink: 'نسخ رابط المشاركة',
    linkCopied: 'تم النسخ',
    watchVideoIntro: 'مشاهدة الفيديو',
    bookLiveSession: 'اتصال واتساب مباشر',
    videoReadyLabel: 'فيديو جاهز',
    studioPreviewLabel: 'معاينة استوديو',
    videoPreviewNotice: 'يُعرض أدناه معاينة الاستوديو. تواصل معنا عبر واتساب لمقابلة مباشرة.',
    modalAge: 'العمر',
    modalReligion: 'الديانة',
    modalMarital: 'الحالة الاجتماعية',
    modalEducation: 'التعليم',
    modalPriorExp: 'الخبرة السابقة',
    modalContract: 'العقد',
    modalGamca: 'جامكا',
    modalBmet: 'تصريح BMET',
    modalSkills: 'المهارات الأساسية',
    modalLanguages: 'اللغات',
    modalWhatsapp: 'واتساب مباشر',
  },
  bn: {
    brandName: 'সেফ ট্র্যাক ট্রাভেলস',
    navHome: 'হোম',
    navCvs: 'উপলব্ধ সিভি',
    navTrack: 'ভিসা ট্র্যাক',
    navServices: 'সেবাসমূহ',
    navLocations: 'অফিসসমূহ',
    navAbout: 'আমাদের সম্পর্কে',
    navCompliance: 'কমপ্লায়েন্স',
    navProcess: 'প্রক্রিয়া',
    navFaq: 'প্রশ্নোত্তর',
    navContact: 'যোগাযোগ',
    navPrimaryCta: 'কর্মী রিকোয়েস্ট',
    heroCtaPrimary: 'উপলব্ধ সিভি দেখুন',
    heroCtaSecondary: 'কর্মী রিকোয়েস্ট করুন',
    trustLicense: 'সরকার অনুমোদিত RL: 2875',
    trustGamca: 'গ্যামকা ও বিএমইটি সম্পন্ন',
    trustCoverage: 'কাতার · সৌদি · কুয়েত · জর্ডান',
    countryLabel: 'গন্তব্য ডেস্ক',
    salaryBandLabel: 'অফিশিয়াল বেতন কাঠামো',
    avgTimelineLabel: 'আনুমানিক সময়',
    hqTag: 'প্রধান কার্যালয়',
    activeDeskTag: 'সক্রিয় ডেস্ক',
    adminPortalLink: 'অ্যাডমিন পোর্টাল',
    homePortalHeading: 'উপলব্ধ সিভি ও ভিডিও পোর্টাল',
    homePortalDesc:
      'প্রতিটি দেশের আলাদা তালিকা থেকে যাচাইকৃত প্রার্থীর ছবি, ডাউনলোডযোগ্য A4 PDF সিভি ও ভিডিও পরিচিতি দেখুন।',
    portalCardTitle: 'প্রাইভেট ক্লায়েন্ট সিভি ক্যাটালগ',
    portalCardDesc: 'কাজ, অভিজ্ঞতা, ধর্ম ও স্ট্যাটাস অনুযায়ী সহজে ফিল্টার করুন।',
    homeTrackHeading: 'লাইভ ভিসা ও ফ্লাইট ট্র্যাকার',
    homeTrackDesc:
      'ইতিমধ্যে কোনো প্রার্থী নির্বাচন করেছেন? ঢাকা ডেস্ক থেকে দেওয়া রেফারেন্স কোড লিখে মেডিকেল, ভিসা ও টিকেটের অগ্রগতি দেখুন।',
    homeTrackBtn: 'লাইভ ট্র্যাকার খুলুন',
    aboutTitle: 'সেফ ট্র্যাক ট্রাভেলস সম্পর্কে',
    dropcapText: 'প্র',
    aboutBody1:
      'ত্যাশা ও বাস্তবতার মিল থাকলেই সঠিক নিয়োগ হয়। কাতার, সৌদি আরব, কুয়েত বা জর্ডানের তালিকায় তোলার আগে আমাদের ঢাকা টিম প্রতিটি প্রার্থীর মুখোমুখি সাক্ষাৎকার নেয়।',
    aboutBody2:
      'পিভি ওভারসিজ প্রাঃ লিঃ (RL: 2875) এর অনুমোদিত অ্যাসোসিয়েট ডেস্ক হিসেবে আমরা মেডিকেল, প্রশিক্ষণ, দূতাবাস ডকুমেন্ট ও বিএমইটি ক্লিয়ারেন্স স্বচ্ছভাবে পরিচালনা করি।',
    aboutBody3:
      'ইংরেজি, আরবি ও বাংলা—তিন ভাষাতেই পরিবার ও পার্টনার এজেন্সির সাথে সরাসরি সমন্বয় করা হয়।',
    aboutCardTitle: 'যাচাইকৃত স্ক্রিনিং ডেস্ক',
    aboutCardDesc: 'মূল পাসপোর্ট যাচাই, সরাসরি সাক্ষাৎকার এবং ঢাকার স্টুডিও থেকে ধারণকৃত পরিচিতি।',
    btnMoreAbout: 'কমপ্লায়েন্স মানদণ্ড দেখুন',
    approachTitle: 'আমাদের কর্মপদ্ধতি',
    approachSubtitle: 'প্রার্থী নির্বাচন থেকে আগমন পর্যন্ত পরিবার ও পার্টনার এজেন্সির সুরক্ষায় আমাদের ছয়টি মানদণ্ড।',
    guarantee2Title: 'গ্যামকা মেডিকেল ফিটনেস',
    guarantee2Desc: 'অনুমোদিত মেডিকেল সেন্টারে সম্পূর্ণ স্বাস্থ্য পরীক্ষা নিশ্চিত করা হয়।',
    guarantee3Title: 'বিএমইটি স্মার্ট ক্লিয়ারেন্স',
    guarantee3Desc: 'সরকারি ইমিগ্রেশন নিবন্ধন ও বিমানবন্দর ছাড়পত্র স্বচ্ছভাবে সম্পন্ন হয়।',
    guarantee4Title: 'ডাবল-অ্যালোকেশন মুক্ত',
    guarantee4Desc: 'কাতার, সৌদি, কুয়েত ও জর্ডানের প্রতিটি তালিকা সম্পূর্ণ আলাদা রাখা হয়।',
    split1Title: 'যাচাই ও প্রস্তুতি',
    split1Heading: 'আস্থা ও দূতাবাস মানদণ্ডে তৈরি',
    split1Subheading: 'ঢাকা স্ক্রিনিং স্টুডিও ও প্রশিক্ষণ সমন্বয়',
    split1Body1:
      'প্রার্থীরা যাত্রার আগে গৃহস্থালি কাজ, নিরাপত্তা সচেতনতা ও মৌলিক আরবি/ইংরেজি যোগাযোগের প্রশিক্ষণ সম্পন্ন করেন।',
    split1Body2:
      'প্রতিটি অফিশিয়াল PDF সিভিতে পাসপোর্ট ও ফুল-বডি ছবির পাশাপাশি লাইভ QR ভেরিফিকেশন লিংক যুক্ত থাকে।',
    split1Body3:
      'পার্টনার এজেন্সিগুলো ভিসা ও টিকেটের জন্য একদম গুছানো ডকুমেন্ট প্যাক পেয়ে থাকে।',
    split1CardDesc: 'লাইসেন্সপ্রাপ্ত অ্যাসোসিয়েট অফিস · ৩২ নয়াপল্টন, ঢাকা-১০০০',
    servicesTitle: 'আমাদের সেবাসমূহ',
    servicesSubtitle: 'গৃহস্থালি কর্মীর সব ক্যাটাগরি এবং এজেন্সির জন্য B2B পার্টনার সাপ্লাই।',
    processTitle: 'নিয়োগ প্রক্রিয়া',
    processSubtitle: 'সিভি বাছাই থেকে নিরাপদ আগমন পর্যন্ত পাঁচটি স্পষ্ট ধাপ।',
    btnCandidateApp: 'প্রার্থী হিসেবে আবেদন',
    btnB2bPartner: 'B2B পার্টনারশিপ',
    officesTitle: 'সমন্বয় অফিসসমূহ',
    officesSubtitle: 'ঢাকা প্রধান কার্যালয়ের সাথে গাল্ফ ও জর্ডানের পার্টনার ডেস্ক সংযুক্ত।',
    reviewsTitle: 'ক্লায়েন্ট ও পার্টনার আস্থা',
    reviewsSubtitle: 'পরিবার ও লাইসেন্সপ্রাপ্ত রিক্রুটমেন্ট অফিসগুলোর অভিজ্ঞতা।',
    faqTitle: 'সাধারণ প্রশ্নোত্তর',
    faqSubtitle: 'প্রার্থী যাচাই, আলাদা তালিকা, সময়সীমা ও B2B পার্টনারশিপ সংক্রান্ত স্পষ্ট উত্তর।',
    formTitle: 'রিকোয়েস্ট পাঠান',
    formSubtitle: 'পরিবারের জন্য কর্মী চান, এজেন্সি পার্টনার হতে চান অথবা প্রার্থী হিসেবে আবেদন করুন।',
    tabEmployer: 'পরিবারের জন্য নিয়োগ',
    tabB2b: 'B2B পার্টনার',
    tabCandidate: 'প্রার্থীর আবেদন',
    footerRights: 'সর্বস্বত্ব সংরক্ষিত।',
    backToHome: 'হোমে ফিরে যান',
    cvSectionTitle: 'উপলব্ধ সিভি ও ভিডিও সেশন',
    cvSectionSubtitle: 'নির্বাচিত দেশের জন্য আলাদাভাবে যাচাইকৃত প্রার্থীদের তালিকা।',
    tabCvFormat: 'সিভি ফরম্যাট',
    tabVideoSession: 'ভিডিও সেশন',
    videoSectionNote:
      'প্রার্থীর স্টুডিও ভিডিও পরিচিতি দেখুন এবং ঢাকা ডেস্কের মাধ্যমে সরাসরি হোয়াটসঅ্যাপ কল নির্ধারণ করুন।',
    strictPrefix: 'সক্রিয় তালিকা:',
    strictBody: 'শুধুমাত্র অনুমোদিত প্রার্থী দেখানো হচ্ছে:',
    cvVerifiedSuffix: 'টি যাচাইকৃত প্রোফাইল',
    syncBtn: 'রিফ্রেশ',
    syncedToast: 'আপডেট হয়েছে',
    shortlistBtn: 'শর্টলিস্ট',
    searchPlaceholder: 'নাম, কোড, দক্ষতা বা পূর্বের দেশ লিখুন...',
    sortByLabel: 'সাজান',
    sortDefault: 'সুপারিশকৃত',
    sortExpDesc: 'বেশি অভিজ্ঞতা',
    sortExpAsc: 'কম অভিজ্ঞতা',
    sortGccFirst: 'গাল্ফ অভিজ্ঞতা আগে',
    sortNonGccFirst: 'নতুন / নন-গাল্ফ আগে',
    allRoles: 'সকল বিভাগ',
    allStatus: 'সকল অবস্থা',
    allExperience: 'সকল অভিজ্ঞতা',
    expExperienced: 'অভিজ্ঞ',
    expFresher: 'নতুন / প্রশিক্ষিত',
    allReligions: 'সকল ধর্ম',
    relMuslim: 'মুসলিম',
    relNonMuslim: 'অ-মুসলিম',
    clearShortlist: 'শর্টলিস্ট মুছুন',
    sendShortlistWa: 'হোয়াটসঅ্যাপে পাঠান',
    noCvsTitle: 'কোনো মিল পাওয়া যায়নি',
    noCvsDesc: 'সার্চ বা ফিল্টার পরিবর্তন করে দেখুন অথবা সরাসরি ঢাকা ডেস্কে আপনার চাহিদা পাঠান।',
    resetFilters: 'ফিল্টার রিসেট',
    yrsSuffix: 'বছর',
    yearsWord: 'বছর',
    priorWorkLabel: 'পূর্বের অভিজ্ঞতা',
    modalSalary: 'মাসিক বেতন',
    viewFullCv: 'সম্পূর্ণ সিভি',
    copyShareLink: 'লিংক কপি করুন',
    linkCopied: 'কপি হয়েছে',
    watchVideoIntro: 'ভিডিও দেখুন',
    bookLiveSession: 'সরাসরি হোয়াটসঅ্যাপ কল',
    videoReadyLabel: 'ভিডিও প্রস্তুত',
    studioPreviewLabel: 'স্টুডিও প্রিভিউ',
    videoPreviewNotice: 'নিচে স্টুডিও ছবির প্রিভিউ দেখানো হয়েছে। সরাসরি ভিডিও কলের জন্য হোয়াটসঅ্যাপে যোগাযোগ করুন।',
    modalAge: 'বয়স',
    modalReligion: 'ধর্ম',
    modalMarital: 'বৈবাহিক অবস্থা',
    modalEducation: 'শিক্ষাগত যোগ্যতা',
    modalPriorExp: 'পূর্বের কাজ',
    modalContract: 'চুক্তি',
    modalGamca: 'গ্যামকা মেডিকেল',
    modalBmet: 'বিএমইটি অবস্থা',
    modalSkills: 'মূল দক্ষতা',
    modalLanguages: 'ভাষা',
    modalWhatsapp: 'সরাসরি হোয়াটসঅ্যাপ',
  },
};
