import { CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';
import { HQ_OFFICE, type LangCode } from '../data/siteData';
import { OFFICIAL_LOGO_URL } from './BrandMark';

export interface ReceiptDetailRow {
  label: string;
  value: string;
  ltr?: boolean;
}

export interface InquiryReceiptData {
  referenceId: string;
  inquiryType: 'employer' | 'b2b' | 'candidate';
  submittedAt: string;
  name: string;
  phone: string;
  email?: string;
  countryLabel: string;
  subject: string;
  rows: ReceiptDetailRow[];
  notes?: string;
  savedToDb: boolean;
}

interface InquiryReceiptPdfProps {
  data: InquiryReceiptData;
  lang: LangCode;
  qrDataUrl: string;
}

const LABELS: Record<
  LangCode,
  {
    receiptTitle: string;
    receiptSubtitle: string;
    refLabel: string;
    dateLabel: string;
    statusLabel: string;
    statusSaved: string;
    statusPending: string;
    sectionApplicant: string;
    nameLabel: string;
    phoneLabel: string;
    emailLabel: string;
    countryLabel: string;
    sectionDetails: string;
    notesLabel: string;
    sectionNextSteps: string;
    nextSteps: Record<'employer' | 'b2b' | 'candidate', string[]>;
    scanLabel: string;
    footerNote: string;
    typeNames: Record<'employer' | 'b2b' | 'candidate', string>;
    hoursLabel: string;
    officeLabel: string;
  }
> = {
  en: {
    receiptTitle: 'Official Submission Receipt',
    receiptSubtitle: 'Dhaka Desk Confirmation Summary',
    refLabel: 'Reference No.',
    dateLabel: 'Submitted On',
    statusLabel: 'Record Status',
    statusSaved: 'Received — Dhaka Desk Queue',
    statusPending: 'Ready for WhatsApp / Email Dispatch',
    sectionApplicant: 'Applicant / Contact Information',
    nameLabel: 'Full Name / Organization',
    phoneLabel: 'Phone / WhatsApp',
    emailLabel: 'Email Address',
    countryLabel: 'Country',
    sectionDetails: 'Request Details',
    notesLabel: 'Additional Notes & Requirements',
    sectionNextSteps: 'What Happens Next',
    nextSteps: {
      employer: [
        'Our Dhaka coordination desk reviews your household requirements and shortlisted CV code.',
        'You will receive verified candidate video intros and availability confirmation via WhatsApp.',
        'Keep your Reference No. handy for all follow-ups and live visa & deployment tracking.',
      ],
      b2b: [
        'Our B2B partnership desk reviews your agency volume and destination license details.',
        'A dedicated account coordinator will share current CV batches, processing schedules, and ticketing terms.',
        'Quote your Reference No. when replying on WhatsApp or official email.',
      ],
      candidate: [
        'Our screening desk will review your experience, languages, and target GCC country.',
        'Shortlisted candidates are contacted via phone/WhatsApp for studio orientation and passport verification.',
        'Please keep your original passport and medical documents ready if called for an interview.',
      ],
    },
    scanLabel: 'Scan to message our Dhaka desk',
    footerNote:
      'This receipt confirms your inquiry was formatted and logged by Safe Track Travels (PV Overseas Pvt Ltd · Govt. Approved RL: 2875 Associate Desk). No payment is requested online.',
    typeNames: {
      employer: 'Employer Consultation',
      b2b: 'B2B Agency Partnership',
      candidate: 'Candidate Application',
    },
    hoursLabel: HQ_OFFICE.hours,
    officeLabel: HQ_OFFICE.address,
  },
  ar: {
    receiptTitle: 'إيصال استلام رسمي',
    receiptSubtitle: 'ملخص تأكيد مكتب دكا',
    refLabel: 'رقم المرجع',
    dateLabel: 'تاريخ الإرسال',
    statusLabel: 'حالة الطلب',
    statusSaved: 'تم التسجيل — قائمة مكتب دكا',
    statusPending: 'جاهز للإرسال عبر واتساب أو البريد',
    sectionApplicant: 'بيانات مقدم الطلب / التواصل',
    nameLabel: 'الاسم الكامل / الجهة',
    phoneLabel: 'الهاتف / واتساب',
    emailLabel: 'البريد الإلكتروني',
    countryLabel: 'الدولة',
    sectionDetails: 'تفاصيل الطلب',
    notesLabel: 'الملاحظات والمتطلبات الإضافية',
    sectionNextSteps: 'الخطوات القادمة',
    nextSteps: {
      employer: [
        'سيقوم فريق مكتب دكا بمراجعة متطلبات الأسرة ورمز السيرة الذاتية المختارة.',
        'سنرسل لكم مقاطع الفيديو التعريفية وتأكيد الجاهزية عبر واتساب.',
        'يرجى الاحتفاظ برقم المرجع للمتابعة وتتبع حالة التأشيرة والسفر.',
      ],
      b2b: [
        'سيقوم قسم شراكات الوكالات بمراجعة حجم الطلب وتفاصيل الترخيص.',
        'سيتواصل معكم منسق الحساب لمشاركة قوائم السير الذاتية وجدول الإجراءات والتذاكر.',
        'يرجى ذكر رقم المرجع عند التواصل عبر واتساب أو البريد الإلكتروني.',
      ],
      candidate: [
        'سيقوم فريق التقييم بمراجعة الخبرة واللغات والدولة المطلوبة.',
        'سيتم التواصل مع المرشحات المؤهلات هاتفياً أو عبر واتساب للمقابلة والتحقق من الجواز.',
        'يرجى تجهيز جواز السفر الأصلي والأوراق الطبية عند الدعوة للمقابلة.',
      ],
    },
    scanLabel: 'امسح الرمز لمراسلة مكتب دكا',
    footerNote:
      'يؤكد هذا الإيصال تسجيل طلبكم لدى سيف تراك ترافلز (PV Overseas Pvt Ltd · ترخيص حكومي معتمد RL: 2875). لا يتم طلب أي دفعات إلكترونية.',
    typeNames: {
      employer: 'استشارة صاحب عمل',
      b2b: 'شراكة وكالات B2B',
      candidate: 'طلب مرشحة للعمل',
    },
    hoursLabel: HQ_OFFICE.hoursAr,
    officeLabel: HQ_OFFICE.addressAr,
  },
  bn: {
    receiptTitle: 'অফিসিয়াল কনফার্মেশন রসিদ',
    receiptSubtitle: 'ঢাকা ডেস্ক আবেদন প্রাপ্তি সারসংক্ষেপ',
    refLabel: 'রেফারেন্স নম্বর',
    dateLabel: 'জমা দেওয়ার সময়',
    statusLabel: 'আবেদনের অবস্থা',
    statusSaved: 'সংরক্ষিত — ঢাকা ডেস্ক কিউ',
    statusPending: 'হোয়াটসঅ্যাপ / ইমেইলে পাঠানোর জন্য প্রস্তুত',
    sectionApplicant: 'আবেদনকারী / যোগাযোগের তথ্য',
    nameLabel: 'পূর্ণ নাম / প্রতিষ্ঠানের নাম',
    phoneLabel: 'ফোন / হোয়াটসঅ্যাপ',
    emailLabel: 'ইমেইল ঠিকানা',
    countryLabel: 'দেশ',
    sectionDetails: 'আবেদনের বিস্তারিত',
    notesLabel: 'অতিরিক্ত নোট ও চাহিদা',
    sectionNextSteps: 'পরবর্তী ধাপসমূহ',
    nextSteps: {
      employer: [
        'আমাদের ঢাকা কো-অর্ডিনেশন ডেস্ক আপনার চাহিদা ও পছন্দের সিভি কোড যাচাই করবে।',
        'যাচাইকৃত প্রার্থীর ভিডিও ইন্ট্রো এবং প্রাপ্যতার তথ্য হোয়াটসঅ্যাপে পাঠানো হবে।',
        'ভবিষ্যৎ যোগাযোগ ও ভিসা ট্র্যাকিংয়ের জন্য আপনার রেফারেন্স নম্বরটি সংরক্ষণ করুন।',
      ],
      b2b: [
        'আমাদের বিটুবি পার্টনারশিপ ডেস্ক আপনার এজেন্সির চাহিদা ও লাইসেন্স তথ্য পর্যালোচনা করবে।',
        'একজন নির্ধারিত কো-অর্ডিনেটর সর্বশেষ সিভি তালিকা, প্রসেসিং সময় ও টিকেটিং শর্তাবলী পাঠাবেন।',
        'হোয়াটসঅ্যাপ বা ইমেইলে যোগাযোগের সময় রেফারেন্স নম্বরটি উল্লেখ করুন।',
      ],
      candidate: [
        'আমাদের স্ক্রিনিং ডেস্ক আপনার অভিজ্ঞতা, ভাষা ও পছন্দের দেশ যাচাই করবে।',
        'যোগ্য প্রার্থীদের সাথে ফোন বা হোয়াটসঅ্যাপে যোগাযোগ করে সাক্ষাৎকারের সময় জানানো হবে।',
        'সাক্ষাৎকারের জন্য ডাকলে মূল পাসপোর্ট ও প্রয়োজনীয় কাগজপত্র সাথে রাখুন।',
      ],
    },
    scanLabel: 'ঢাকা ডেস্কে মেসেজ করতে স্ক্যান করুন',
    footerNote:
      'এই রসিদটি নিশ্চিত করে যে আপনার অনুরোধটি Safe Track Travels (PV Overseas Pvt Ltd · Govt. Approved RL: 2875 Associate Desk)-এ নথিভুক্ত হয়েছে। অনলাইনে কোনো অগ্রিম পেমেন্ট চাওয়া হয় না।',
    typeNames: {
      employer: 'নিয়োগকর্তা কনসালটেশন',
      b2b: 'বিটুবি এজেন্সি পার্টনারশিপ',
      candidate: 'প্রার্থীর চাকরির আবেদন',
    },
    hoursLabel: HQ_OFFICE.hours,
    officeLabel: HQ_OFFICE.address,
  },
};

export function InquiryReceiptPdf({ data, lang, qrDataUrl }: InquiryReceiptPdfProps) {
  const isAr = lang === 'ar';
  const l = LABELS[lang];

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      style={{
        width: '794px',
        minHeight: '1122px',
        backgroundColor: '#ffffff',
        color: '#1a2130',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        boxSizing: 'border-box',
      }}
    >
      <div>
        {/* Official Sovereign Midnight Navy & Antique Brass Header Band */}
        <div
          style={{
            background: 'linear-gradient(120deg, #050f24 0%, #0b1f44 58%, #132d5e 100%)',
            color: '#ffffff',
            padding: '28px 40px',
            borderBottom: '3px solid #c19a49',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '20px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '10px',
                padding: '6px 10px',
                border: '1px solid rgba(236, 219, 168, 0.7)',
                boxShadow: '0 4px 12px rgba(3, 10, 26, 0.45)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '56px',
              }}
            >
              <img
                src={OFFICIAL_LOGO_URL}
                alt="Safe Track Travels"
                style={{
                  height: '42px',
                  width: 'auto',
                  maxWidth: '124px',
                  objectFit: 'contain',
                  display: 'block',
                }}
              />
            </div>
            <div
              style={{
                width: '1px',
                height: '44px',
                background:
                  'linear-gradient(180deg, rgba(216,187,116,0) 0%, rgba(216,187,116,0.75) 50%, rgba(216,187,116,0) 100%)',
              }}
            />
            <div>
              <div
                style={{
                  fontFamily: "'Cormorant Garamond', Georgia, serif",
                  fontSize: '28px',
                  fontWeight: 700,
                  letterSpacing: '0.03em',
                  lineHeight: 1.1,
                  color: '#ffffff',
                }}
              >
                Safe Track Travels
              </div>
              <div
                style={{
                  fontSize: '11px',
                  color: '#ecdba8',
                  marginTop: '4px',
                  letterSpacing: '0.03em',
                }}
              >
                {isAr ? HQ_OFFICE.subtitleAr : HQ_OFFICE.subtitle}
              </div>
            </div>
          </div>

          <div style={{ textAlign: isAr ? 'left' : 'right' }}>
            <div
              style={{
                display: 'inline-block',
                border: '1px solid rgba(230, 213, 167, 0.55)',
                backgroundColor: 'rgba(197, 165, 90, 0.16)',
                color: '#e6d5a7',
                fontSize: '11px',
                fontWeight: 700,
                padding: '5px 12px',
                borderRadius: '4px',
                letterSpacing: '0.04em',
              }}
            >
              {l.typeNames[data.inquiryType]}
            </div>
            <div
              style={{
                fontSize: '16px',
                fontWeight: 700,
                color: '#ffffff',
                marginTop: '8px',
              }}
            >
              {l.receiptTitle}
            </div>
            <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.78)', marginTop: '2px' }}>
              {l.receiptSubtitle}
            </div>
          </div>
        </div>

        {/* Body Content */}
        <div style={{ padding: '32px 40px 24px 40px' }}>
          {/* Reference Summary Strip */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1.1fr 1fr 1.2fr',
              gap: '14px',
              backgroundColor: '#faf9f6',
              border: '1px solid #e4dfd3',
              borderRadius: '8px',
              padding: '16px 20px',
              marginBottom: '26px',
            }}
          >
            <div>
              <div style={{ fontSize: '10px', fontWeight: 700, color: '#5a6270', textTransform: 'uppercase' }}>
                {l.refLabel}
              </div>
              <div
                dir="ltr"
                style={{
                  fontSize: '17px',
                  fontWeight: 700,
                  color: '#002060',
                  marginTop: '4px',
                  fontVariantNumeric: 'tabular-nums',
                  textAlign: isAr ? 'right' : 'left',
                }}
              >
                {data.referenceId}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '10px', fontWeight: 700, color: '#5a6270', textTransform: 'uppercase' }}>
                {l.dateLabel}
              </div>
              <div
                dir="ltr"
                style={{
                  fontSize: '13px',
                  fontWeight: 600,
                  color: '#1a2130',
                  marginTop: '6px',
                  fontVariantNumeric: 'tabular-nums',
                  textAlign: isAr ? 'right' : 'left',
                }}
              >
                {data.submittedAt}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '10px', fontWeight: 700, color: '#5a6270', textTransform: 'uppercase' }}>
                {l.statusLabel}
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '12px',
                  fontWeight: 700,
                  color: '#047857',
                  marginTop: '6px',
                }}
              >
                <CheckCircle2 size={14} color="#047857" />
                <span>{data.savedToDb ? l.statusSaved : l.statusPending}</span>
              </div>
            </div>
          </div>

          {/* Applicant Info Section */}
          <div style={{ marginBottom: '24px' }}>
            <div
              style={{
                fontSize: '12px',
                fontWeight: 700,
                color: '#002060',
                paddingBottom: '8px',
                borderBottom: '2px solid #002060',
                marginBottom: '12px',
                letterSpacing: '0.02em',
              }}
            >
              {l.sectionApplicant}
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <tbody>
                <tr style={{ borderBottom: '1px solid #ebe5d8' }}>
                  <td style={{ padding: '10px 8px', width: '34%', color: '#5a6270', fontWeight: 600 }}>
                    {l.nameLabel}
                  </td>
                  <td style={{ padding: '10px 8px', color: '#1a2130', fontWeight: 700 }}>
                    {data.name}
                  </td>
                </tr>
                <tr style={{ borderBottom: '1px solid #ebe5d8' }}>
                  <td style={{ padding: '10px 8px', color: '#5a6270', fontWeight: 600 }}>
                    {l.phoneLabel}
                  </td>
                  <td
                    dir="ltr"
                    style={{
                      padding: '10px 8px',
                      color: '#002060',
                      fontWeight: 700,
                      fontVariantNumeric: 'tabular-nums',
                      textAlign: isAr ? 'right' : 'left',
                    }}
                  >
                    {data.phone}
                  </td>
                </tr>
                {data.email && (
                  <tr style={{ borderBottom: '1px solid #ebe5d8' }}>
                    <td style={{ padding: '10px 8px', color: '#5a6270', fontWeight: 600 }}>
                      {l.emailLabel}
                    </td>
                    <td
                      dir="ltr"
                      style={{
                        padding: '10px 8px',
                        color: '#1a2130',
                        fontWeight: 500,
                        textAlign: isAr ? 'right' : 'left',
                      }}
                    >
                      {data.email}
                    </td>
                  </tr>
                )}
                <tr style={{ borderBottom: '1px solid #ebe5d8' }}>
                  <td style={{ padding: '10px 8px', color: '#5a6270', fontWeight: 600 }}>
                    {l.countryLabel}
                  </td>
                  <td style={{ padding: '10px 8px', color: '#1a2130', fontWeight: 600 }}>
                    {data.countryLabel}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Request Details Table */}
          {data.rows.length > 0 && (
            <div style={{ marginBottom: '24px' }}>
              <div
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  color: '#002060',
                  paddingBottom: '8px',
                  borderBottom: '2px solid #002060',
                  marginBottom: '12px',
                  letterSpacing: '0.02em',
                }}
              >
                {l.sectionDetails}
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <tbody>
                  {data.rows.map((row, idx) => (
                    <tr
                      key={`${row.label}-${idx}`}
                      style={{
                        borderBottom: '1px solid #ebe5d8',
                        backgroundColor: idx % 2 === 1 ? '#faf9f6' : '#ffffff',
                      }}
                    >
                      <td style={{ padding: '10px 8px', width: '34%', color: '#5a6270', fontWeight: 600 }}>
                        {row.label}
                      </td>
                      <td
                        dir={row.ltr ? 'ltr' : undefined}
                        style={{
                          padding: '10px 8px',
                          color: '#1a2130',
                          fontWeight: 600,
                          textAlign: row.ltr && isAr ? 'right' : undefined,
                        }}
                      >
                        {row.value}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Notes */}
          {data.notes && data.notes.trim().length > 0 && (
            <div style={{ marginBottom: '26px' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: '#002060', marginBottom: '6px' }}>
                {l.notesLabel}
              </div>
              <div
                style={{
                  backgroundColor: '#f5f2eb',
                  border: '1px solid #e4dfd3',
                  borderRadius: '6px',
                  padding: '12px 14px',
                  fontSize: '12.5px',
                  lineHeight: 1.6,
                  color: '#1a2130',
                  whiteSpace: 'pre-wrap',
                }}
              >
                {data.notes}
              </div>
            </div>
          )}

          {/* Next Steps + QR Row */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 150px',
              gap: '20px',
              alignItems: 'center',
              backgroundColor: '#faf9f6',
              border: '1px solid #c5a55a',
              borderRadius: '8px',
              padding: '18px 20px',
            }}
          >
            <div>
              <div
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  color: '#002060',
                  marginBottom: '10px',
                }}
              >
                {l.sectionNextSteps}
              </div>
              <ol
                style={{
                  margin: 0,
                  paddingInlineStart: '18px',
                  fontSize: '12px',
                  lineHeight: 1.65,
                  color: '#1a2130',
                }}
              >
                {l.nextSteps[data.inquiryType].map((step, i) => (
                  <li key={i} style={{ marginBottom: '5px' }}>
                    {step}
                  </li>
                ))}
              </ol>
            </div>
            {qrDataUrl && (
              <div style={{ textAlign: 'center' }}>
                <div
                  style={{
                    display: 'inline-block',
                    padding: '6px',
                    backgroundColor: '#ffffff',
                    border: '1px solid #e4dfd3',
                    borderRadius: '6px',
                  }}
                >
                  <img
                    src={qrDataUrl}
                    alt="WhatsApp Desk QR"
                    style={{ width: '98px', height: '98px', display: 'block' }}
                  />
                </div>
                <div style={{ fontSize: '9.5px', color: '#5a6270', marginTop: '6px', lineHeight: 1.35 }}>
                  {l.scanLabel}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer Contact Band */}
      <div
        style={{
          backgroundColor: '#f5f2eb',
          borderTop: '1px solid #e4dfd3',
          padding: '18px 40px 24px 40px',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            fontSize: '11.5px',
            color: '#002060',
            fontWeight: 600,
            marginBottom: '10px',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <Phone size={13} color="#a6873e" />
            <span dir="ltr">{HQ_OFFICE.phone}</span>
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <Mail size={13} color="#a6873e" />
            <span dir="ltr">{HQ_OFFICE.email}</span>
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <MapPin size={13} color="#a6873e" />
            <span>{l.officeLabel}</span>
          </span>
        </div>
        <div
          style={{
            fontSize: '10px',
            color: '#5a6270',
            lineHeight: 1.5,
            borderTop: '1px solid #e4dfd3',
            paddingTop: '8px',
          }}
        >
          {l.footerNote} · {l.hoursLabel}
        </div>
      </div>
    </div>
  );
}
