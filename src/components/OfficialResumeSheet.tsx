import {
  Baby,
  Check,
  ChefHat,
  HeartHandshake,
  Minus,
  Shirt,
  Sparkles,
  Utensils,
} from 'lucide-react';
import {
  HQ_OFFICE,
  type CandidateCV,
  type LangCode,
} from '../data/siteData';
import {
  pickCountryName,
  pickExpLabel,
  pickReligionLabel,
  pickRoleLabel,
  pickStatusLabel,
} from '../data/bnContent';
import { getCandidateLocalized, PDF_DOSSIER_LABELS } from '../data/bnCandidateContent';
import { getCandidateMedia } from '../data/candidateMedia';
import {
  getCandidateResumeData,
  localizeProficiency,
  RESUME_LABELS,
  type CapabilityKey,
} from '../data/resumeDefaults';
import { OFFICIAL_LOGO_URL } from './BrandMark';
import { FlagIcon } from './FlagIcon';

const CAP_ORDER: CapabilityKey[] = [
  'infants_care',
  'elder_care',
  'help_cooking',
  'cleaning',
  'cooking',
  'washing_ironing',
];

function CapIcon({ type, active }: { type: CapabilityKey; active: boolean }) {
  const cls = `h-4 w-4 shrink-0 ${active ? 'text-[#0d3b8c]' : 'text-slate-400'}`;
  switch (type) {
    case 'infants_care':
      return <Baby className={cls} aria-hidden="true" />;
    case 'elder_care':
      return <HeartHandshake className={cls} aria-hidden="true" />;
    case 'help_cooking':
      return <Utensils className={cls} aria-hidden="true" />;
    case 'cleaning':
      return <Sparkles className={cls} aria-hidden="true" />;
    case 'cooking':
      return <ChefHat className={cls} aria-hidden="true" />;
    case 'washing_ironing':
      return <Shirt className={cls} aria-hidden="true" />;
  }
}

interface OfficialResumeSheetProps {
  candidate: CandidateCV;
  lang: LangCode;
  qrDataUrl: string;
  compactForPrint?: boolean;
}

/**
 * Official Safe Track Travels GCC Candidate Resume Sheet (A4 794×1122px calibrated).
 * Uses rock-solid table-fixed & explicit grid layout (zero fragile flex-wrap collisions
 * or truncated skill labels) so live preview and exported PDF render crisply in EN / AR / BN.
 */
export function OfficialResumeSheet({
  candidate,
  lang,
  qrDataUrl,
  compactForPrint = false,
}: OfficialResumeSheetProps) {
  const isAr = lang === 'ar';
  const loc = getCandidateLocalized(candidate, lang);
  const res = getCandidateResumeData(candidate, lang);
  const rl = RESUME_LABELS[lang];
  const pdfLabels = PDF_DOSSIER_LABELS[lang];
  const media = getCandidateMedia(candidate.id);
  const photoUrl = candidate.photoUrl || media.photoUrl;
  const fullBodyPhotoUrl = candidate.fullBodyPhotoUrl || media.fullBodyPhotoUrl || photoUrl;

  const roleText = pickRoleLabel(candidate.role, lang);
  const statusText = pickStatusLabel(candidate.status, lang);
  const expText = pickExpLabel(candidate.experienceLevel, lang);
  const religionText = pickReligionLabel(candidate.religion, lang);
  const countryName = pickCountryName(candidate.country, lang);
  const gamcaLabel =
    candidate.gamcaStatus === 'Cleared' ? pdfLabels.gamcaCleared : pdfLabels.gamcaScheduled;
  const bmetLabel =
    candidate.bmetStatus === 'Approved' ? pdfLabels.bmetApproved : pdfLabels.bmetQueue;

  const personalRows: { left: string; value: string; right: string; ltrValue?: boolean }[] = [
    { left: rl.fullName, value: loc.name, right: isAr ? 'FULL NAME' : 'الاسم' },
    { left: rl.passportNo, value: res.passportNo, right: isAr ? 'PASSPORT NO.' : 'رقم الجواز', ltrValue: true },
    { left: rl.dateOfExpired, value: res.passportExpiryDate, right: isAr ? 'DATE OF EXPIRED' : 'تاريخ الانتهاء', ltrValue: true },
    { left: rl.nationality, value: loc.nationality, right: isAr ? 'NATIONALITY' : 'الجنسية' },
    { left: rl.gender, value: res.gender[lang], right: isAr ? 'GENDER' : 'الجنس' },
    { left: rl.age, value: `${loc.ageText} ${pdfLabels.yearsWord}`, right: isAr ? 'AGE' : 'العمر' },
    { left: rl.religion, value: religionText, right: isAr ? 'RELIGION' : 'الديانة' },
    { left: rl.maritalStatus, value: loc.maritalStatus, right: isAr ? 'MARITAL STATUS' : 'الحالة الاجتماعية' },
    { left: rl.noOfKids, value: res.noOfKids, right: isAr ? 'NO. OF KIDS' : 'عدد الأطفال', ltrValue: true },
    { left: rl.weightKg, value: res.weightKg, right: isAr ? 'WEIGHT (KG)' : 'الوزن (كيلو)', ltrValue: true },
    { left: rl.heightInch, value: res.heightInch, right: isAr ? 'HEIGHT (FT / IN)' : 'الطول (قدم / بوصة)', ltrValue: true },
    { left: rl.mobileNo, value: res.mobileNo, right: isAr ? 'CONTACT NO.' : 'رقم الجوال', ltrValue: true },
    { left: rl.education, value: loc.education, right: isAr ? 'EDUCATION' : 'التعليم' },
    { left: rl.contractPeriod, value: loc.contractPeriod, right: isAr ? 'CONTRACT' : 'مدة العقد' },
  ];

  const sheetFont = isAr
    ? 'var(--font-sans-ar)'
    : lang === 'bn'
      ? 'var(--font-sans-bn)'
      : 'var(--font-sans)';

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      lang={lang}
      className={`bg-white text-[#1a2130] ${
        compactForPrint ? 'flex min-h-[1122px] w-[794px] flex-col justify-between' : 'w-full'
      }`}
      style={{ fontFamily: sheetFont, boxSizing: 'border-box' }}
    >
      <div>
        {/* ═══ TOP BRANDED HEADER BANNER ═══ */}
        <div
          className="text-white"
          style={{
            background: 'linear-gradient(105deg, #041333 0%, #0b2b6b 56%, #14469c 100%)',
            padding: '18px 26px 16px 26px',
            borderBottom: '3px solid #c19a49',
          }}
        >
          <table className="w-full table-fixed border-collapse">
            <tbody>
              <tr>
                {/* QR Block */}
                {qrDataUrl ? (
                  <td style={{ width: '92px', verticalAlign: 'middle' }}>
                    <div className="inline-block text-center">
                      <div className="inline-block rounded-md bg-white p-1 shadow-sm">
                        <img
                          src={qrDataUrl}
                          alt={`QR ${candidate.code}`}
                          style={{ width: '60px', height: '60px', display: 'block' }}
                        />
                      </div>
                      <div
                        className="mt-1 text-center font-semibold text-white/90 whitespace-nowrap"
                        style={{ fontSize: '8.5px', lineHeight: '1.3' }}
                      >
                        {rl.scanForDetails}
                      </div>
                    </div>
                  </td>
                ) : null}

                {/* Brand Crest + Title Block */}
                <td style={{ verticalAlign: 'middle', paddingInlineStart: qrDataUrl ? '10px' : '0px', paddingInlineEnd: '12px' }}>
                  <div className="mb-1.5 flex items-center gap-2.5 whitespace-nowrap">
                    <span
                      className="inline-flex shrink-0 items-center justify-center rounded-md bg-white px-2 py-0.5 shadow-sm"
                      style={{ height: '30px', border: '1px solid rgba(216,187,116,0.55)' }}
                    >
                      <img
                        src={OFFICIAL_LOGO_URL}
                        alt="Safe Track Travels"
                        referrerPolicy="no-referrer"
                        style={{ height: '22px', width: 'auto', maxWidth: '82px', objectFit: 'contain', display: 'block' }}
                      />
                    </span>
                    <span
                      aria-hidden="true"
                      style={{
                        display: 'inline-block',
                        width: '1px',
                        height: '20px',
                        backgroundColor: 'rgba(216,187,116,0.7)',
                      }}
                    />
                    <span
                      className="font-serif-editorial font-semibold tracking-wide text-white whitespace-nowrap"
                      style={{ fontSize: '18px', lineHeight: '1.25' }}
                    >
                      {pdfLabels.brandName}
                    </span>
                  </div>

                  <div
                    className="font-extrabold tracking-[0.06em] text-white"
                    style={{ fontSize: '21px', lineHeight: '1.25' }}
                  >
                    {rl.countryBanner}
                  </div>
                  <div
                    className="mt-0.5 font-medium text-white/85"
                    style={{ fontSize: '11px', lineHeight: '1.35' }}
                  >
                    {rl.resumeSubtitle}
                  </div>
                </td>

                {/* Date / Reference / Code Block */}
                <td style={{ width: '198px', verticalAlign: 'middle', textAlign: isAr ? 'left' : 'right' }}>
                  <div
                    dir="ltr"
                    className="inline-block rounded-full font-bold text-[#071633] whitespace-nowrap tabular-nums"
                    style={{
                      background: 'linear-gradient(180deg, #e7d19b 0%, #c19a49 100%)',
                      fontSize: '11px',
                      lineHeight: '1.2',
                      padding: '5px 14px',
                    }}
                  >
                    {res.resumeDate}
                  </div>
                  <div
                    className="mt-2 font-semibold text-white/95 whitespace-nowrap tabular-nums"
                    style={{ fontSize: '11px', lineHeight: '1.45' }}
                  >
                    {rl.refLabel}:{' '}
                    <span dir="ltr" className="font-bold text-[#e7d19b]">
                      {res.refCode}
                    </span>
                  </div>
                  <div
                    className="font-medium text-white/85 whitespace-nowrap tabular-nums"
                    style={{ fontSize: '10.5px', lineHeight: '1.45' }}
                  >
                    {rl.cvCodeLabel}:{' '}
                    <span dir="ltr" className="font-semibold text-white">
                      {candidate.code}
                    </span>{' '}
                    · {countryName}
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* ═══ SUMMARY BAR (Strict 5-column non-overlapping table) ═══ */}
        <div
          style={{
            backgroundColor: '#f6f3ec',
            borderBottom: '1px solid #dfd7c6',
            padding: '11px 26px',
          }}
        >
          <table className="w-full table-fixed border-collapse">
            <tbody>
              <tr>
                {/* Position */}
                <td
                  style={{
                    width: '27%',
                    verticalAlign: 'top',
                    borderInlineStart: '3px solid #0b2b6b',
                    paddingInlineStart: '10px',
                    paddingInlineEnd: '8px',
                  }}
                >
                  <div
                    className="font-bold uppercase tracking-wider text-slate-500"
                    style={{ fontSize: '9px', lineHeight: '1.35', marginBottom: '3px' }}
                  >
                    {rl.categoryLabel}
                  </div>
                  <div
                    className="font-bold text-[#0b1f44]"
                    style={{ fontSize: '12.5px', lineHeight: '1.35' }}
                  >
                    {roleText}
                  </div>
                  <div
                    className="font-medium text-slate-600"
                    style={{ fontSize: '10px', lineHeight: '1.35' }}
                  >
                    ({expText})
                  </div>
                </td>

                {/* Monthly Salary */}
                <td
                  style={{
                    width: '21%',
                    verticalAlign: 'top',
                    borderInlineStart: '3px solid #c19a49',
                    paddingInlineStart: '10px',
                    paddingInlineEnd: '8px',
                  }}
                >
                  <div
                    className="font-bold uppercase tracking-wider text-slate-500"
                    style={{ fontSize: '9px', lineHeight: '1.35', marginBottom: '3px' }}
                  >
                    {rl.salaryLabel}
                  </div>
                  <div
                    className="font-extrabold text-[#0b1f44] tabular-nums"
                    style={{ fontSize: '13px', lineHeight: '1.35' }}
                  >
                    {loc.salaryExpectation}
                  </div>
                </td>

                {/* Status */}
                <td
                  style={{
                    width: '19%',
                    verticalAlign: 'top',
                    borderInlineStart: '1px solid #d5ccb8',
                    paddingInlineStart: '10px',
                    paddingInlineEnd: '6px',
                  }}
                >
                  <div
                    className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-slate-500"
                    style={{ fontSize: '9px', lineHeight: '1.35', marginBottom: '3px' }}
                  >
                    <FlagIcon code={candidate.country} className="h-2.5 w-3.5 shrink-0" />
                    <span>{rl.availabilityLabel}</span>
                  </div>
                  <div
                    className="font-bold text-emerald-700"
                    style={{ fontSize: '11.5px', lineHeight: '1.35' }}
                  >
                    {statusText}
                  </div>
                </td>

                {/* GAMCA */}
                <td
                  style={{
                    width: '17%',
                    verticalAlign: 'top',
                    borderInlineStart: '1px solid #d5ccb8',
                    paddingInlineStart: '10px',
                    paddingInlineEnd: '6px',
                  }}
                >
                  <div
                    className="font-bold uppercase tracking-wider text-slate-500"
                    style={{ fontSize: '9px', lineHeight: '1.35', marginBottom: '3px' }}
                  >
                    {rl.gamcaLabel}
                  </div>
                  <div
                    className="font-bold text-emerald-700"
                    style={{ fontSize: '11.5px', lineHeight: '1.35' }}
                  >
                    {gamcaLabel}
                  </div>
                </td>

                {/* BMET */}
                <td
                  style={{
                    width: '16%',
                    verticalAlign: 'top',
                    borderInlineStart: '1px solid #d5ccb8',
                    paddingInlineStart: '10px',
                  }}
                >
                  <div
                    className="font-bold uppercase tracking-wider text-slate-500"
                    style={{ fontSize: '9px', lineHeight: '1.35', marginBottom: '3px' }}
                  >
                    {rl.bmetLabel}
                  </div>
                  <div
                    className="font-bold text-emerald-700"
                    style={{ fontSize: '11.5px', lineHeight: '1.35' }}
                  >
                    {bmetLabel}
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* ═══ MAIN 2-COLUMN BODY (Table-based for rock-solid PDF/A4 column lock) ═══ */}
        <div style={{ padding: '18px 26px 16px 26px' }}>
          <table className="w-full table-fixed border-collapse">
            <tbody>
              <tr>
                {/* LEFT COLUMN (~58%): Personal Info + Employment + Language + Summary */}
                <td style={{ width: '58%', verticalAlign: 'top', paddingInlineEnd: '14px' }}>
                  {/* 1. Personal Information Table */}
                  <div style={{ marginBottom: '14px' }}>
                    <div
                      className="font-bold text-[#0b2b6b]"
                      style={{ fontSize: '13.5px', lineHeight: '1.35', marginBottom: '6px' }}
                    >
                      {rl.personalHeading}
                    </div>
                    <div
                      className="overflow-hidden rounded-lg"
                      style={{ border: '2px solid #0d3b8c' }}
                    >
                      <table className="w-full table-fixed border-collapse" style={{ fontSize: '11px', lineHeight: '1.4' }}>
                        <tbody>
                          {personalRows.map((row, idx) => (
                            <tr
                              key={row.left}
                              style={{
                                borderBottom:
                                  idx < personalRows.length - 1
                                    ? '1px solid rgba(13,59,140,0.22)'
                                    : 'none',
                              }}
                            >
                              <td
                                style={{
                                  width: '34%',
                                  backgroundColor: '#114196',
                                  color: '#ffffff',
                                  fontWeight: 700,
                                  padding: '6.5px 9px',
                                  verticalAlign: 'middle',
                                }}
                              >
                                {row.left}
                              </td>
                              <td
                                dir={row.ltrValue ? 'ltr' : undefined}
                                style={{
                                  width: '39%',
                                  backgroundColor: idx % 2 === 1 ? '#f8fafc' : '#ffffff',
                                  color: '#0b1f44',
                                  fontWeight: 700,
                                  padding: '6.5px 8px',
                                  textAlign: 'center',
                                  verticalAlign: 'middle',
                                  wordBreak: 'break-word',
                                }}
                                className="tabular-nums"
                              >
                                {row.value}
                              </td>
                              <td
                                style={{
                                  width: '27%',
                                  backgroundColor: '#114196',
                                  color: '#ffffff',
                                  fontWeight: 600,
                                  padding: '6.5px 9px',
                                  textAlign: isAr ? 'left' : 'right',
                                  verticalAlign: 'middle',
                                }}
                              >
                                {row.right}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* 2. Employment Experience Table */}
                  <div style={{ marginBottom: '14px' }}>
                    <div
                      className="overflow-hidden rounded-lg"
                      style={{ border: '2px solid #0d3b8c' }}
                    >
                      <div
                        className="text-center font-bold tracking-wide text-white"
                        style={{
                          backgroundColor: '#0b2b6b',
                          fontSize: '11px',
                          lineHeight: '1.35',
                          padding: '7px 10px',
                        }}
                      >
                        {rl.empHeading}
                      </div>
                      <table className="w-full table-fixed border-collapse" style={{ fontSize: '11px', lineHeight: '1.4' }}>
                        <thead>
                          <tr style={{ backgroundColor: '#194a9e', color: '#ffffff' }}>
                            <th
                              style={{
                                width: '36%',
                                padding: '6px 8px',
                                fontWeight: 600,
                                borderInlineEnd: '1px solid rgba(255,255,255,0.22)',
                              }}
                            >
                              {rl.colCountry}
                            </th>
                            <th
                              style={{
                                width: '38%',
                                padding: '6px 8px',
                                fontWeight: 600,
                                borderInlineEnd: '1px solid rgba(255,255,255,0.22)',
                              }}
                            >
                              {rl.colPosition}
                            </th>
                            <th style={{ width: '26%', padding: '6px 8px', fontWeight: 600 }}>
                              {rl.colDuration}
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {res.employmentRows.map((er, idx) => (
                            <tr
                              key={`${er.country}-${idx}`}
                              style={{ borderTop: '1px solid rgba(13,59,140,0.2)', backgroundColor: '#ffffff' }}
                            >
                              <td
                                style={{
                                  padding: '8px 6px',
                                  textAlign: 'center',
                                  fontWeight: 700,
                                  color: '#0b1f44',
                                  borderInlineEnd: '1px solid rgba(13,59,140,0.18)',
                                }}
                              >
                                {er.country}
                              </td>
                              <td
                                style={{
                                  padding: '8px 6px',
                                  textAlign: 'center',
                                  fontWeight: 700,
                                  color: '#0b1f44',
                                  borderInlineEnd: '1px solid rgba(13,59,140,0.18)',
                                }}
                              >
                                {er.position}
                              </td>
                              <td
                                className="tabular-nums"
                                style={{
                                  padding: '8px 6px',
                                  textAlign: 'center',
                                  fontWeight: 700,
                                  color: '#0b1f44',
                                }}
                              >
                                {er.duration}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* 3. Language Proficiency Table */}
                  <div style={{ marginBottom: '14px' }}>
                    <div
                      className="font-bold text-[#0b2b6b]"
                      style={{ fontSize: '13.5px', lineHeight: '1.35', marginBottom: '6px' }}
                    >
                      {rl.langHeading}
                    </div>
                    <div
                      className="overflow-hidden rounded-lg"
                      style={{ border: '2px solid #0d3b8c' }}
                    >
                      <table className="w-full table-fixed border-collapse" style={{ fontSize: '11px', lineHeight: '1.4' }}>
                        <tbody>
                          <tr style={{ borderBottom: '1px solid rgba(13,59,140,0.22)' }}>
                            <td
                              style={{
                                width: '34%',
                                backgroundColor: '#114196',
                                color: '#ffffff',
                                fontWeight: 700,
                                padding: '6.5px 9px',
                              }}
                            >
                              {rl.arabicLabel}
                            </td>
                            <td
                              style={{
                                width: '39%',
                                backgroundColor: '#ffffff',
                                color: res.arabicLevel === 'NO' ? '#be123c' : '#047857',
                                fontWeight: 800,
                                padding: '6.5px 8px',
                                textAlign: 'center',
                              }}
                            >
                              {localizeProficiency(res.arabicLevel, lang)}
                            </td>
                            <td
                              style={{
                                width: '27%',
                                backgroundColor: '#114196',
                                color: '#ffffff',
                                fontWeight: 600,
                                padding: '6.5px 9px',
                                textAlign: isAr ? 'left' : 'right',
                              }}
                            >
                              {isAr ? 'ARABIC' : 'العربية'}
                            </td>
                          </tr>
                          <tr>
                            <td
                              style={{
                                backgroundColor: '#114196',
                                color: '#ffffff',
                                fontWeight: 700,
                                padding: '6.5px 9px',
                              }}
                            >
                              {rl.englishLabel}
                            </td>
                            <td
                              style={{
                                backgroundColor: '#f8fafc',
                                color: res.englishLevel === 'NO' ? '#be123c' : '#047857',
                                fontWeight: 800,
                                padding: '6.5px 8px',
                                textAlign: 'center',
                              }}
                            >
                              {localizeProficiency(res.englishLevel, lang)}
                            </td>
                            <td
                              style={{
                                backgroundColor: '#114196',
                                color: '#ffffff',
                                fontWeight: 600,
                                padding: '6.5px 9px',
                                textAlign: isAr ? 'left' : 'right',
                              }}
                            >
                              {isAr ? 'ENGLISH' : 'الإنجليزية'}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    <div
                      className="text-slate-600"
                      style={{ fontSize: '10.5px', lineHeight: '1.45', marginTop: '6px' }}
                    >
                      <strong className="text-[#0b1f44]">{rl.spokenLanguagesHeading}:</strong>{' '}
                      {loc.languages.join(' · ')}
                    </div>
                  </div>

                  {/* 4. Candidate Profile Summary */}
                  <div
                    className="rounded-lg"
                    style={{
                      backgroundColor: '#f6f3ec',
                      border: '1px solid #ded5c3',
                      borderInlineStart: '3px solid #c19a49',
                      padding: '10px 12px',
                    }}
                  >
                    <div
                      className="font-bold uppercase tracking-wider text-[#0b2b6b]"
                      style={{ fontSize: '9.5px', lineHeight: '1.35', marginBottom: '4px' }}
                    >
                      {rl.summaryHeading}
                    </div>
                    <div
                      className="text-[#1e293b]"
                      style={{ fontSize: '11px', lineHeight: '1.5' }}
                    >
                      {loc.summary}
                    </div>
                  </div>
                </td>

                {/* RIGHT COLUMN (~42%): Passport Photo + Full Body Photo + Full-Label Skills List */}
                <td style={{ width: '42%', verticalAlign: 'top' }}>
                  {/* 1. Passport Photo Card (Header strip completely separated from photo frame!) */}
                  <div
                    className="overflow-hidden rounded-lg bg-white"
                    style={{ border: '2px solid #0d3b8c', marginBottom: '12px' }}
                  >
                    <div
                      className="text-center font-bold uppercase tracking-wider text-[#0b2b6b]"
                      style={{
                        backgroundColor: '#edf2fa',
                        borderBottom: '1px solid rgba(13,59,140,0.2)',
                        fontSize: '10px',
                        lineHeight: '1.4',
                        padding: '6px 8px',
                      }}
                    >
                      {rl.passportPhoto}
                    </div>
                    <div style={{ padding: '10px', textAlign: 'center', backgroundColor: '#ffffff' }}>
                      <div
                        className="mx-auto overflow-hidden rounded-md bg-slate-50"
                        style={{
                          width: '120px',
                          height: '138px',
                          border: '1.5px solid #cbd5e1',
                          padding: '2px',
                        }}
                      >
                        <img
                          src={photoUrl}
                          alt={`${loc.name} — ${rl.passportPhoto}`}
                          referrerPolicy="no-referrer"
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            objectPosition: 'top center',
                            display: 'block',
                            borderRadius: '4px',
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* 2. Full Body Photo Card (Header strip completely separated from photo frame!) */}
                  <div
                    className="overflow-hidden rounded-lg bg-white"
                    style={{ border: '2px solid #0d3b8c', marginBottom: '12px' }}
                  >
                    <div
                      className="text-center font-bold uppercase tracking-wider text-[#0b2b6b]"
                      style={{
                        backgroundColor: '#edf2fa',
                        borderBottom: '1px solid rgba(13,59,140,0.2)',
                        fontSize: '10px',
                        lineHeight: '1.4',
                        padding: '6px 8px',
                      }}
                    >
                      {rl.fullBodyPhoto}
                    </div>
                    <div style={{ padding: '10px', textAlign: 'center', backgroundColor: '#ffffff' }}>
                      <div
                        className="mx-auto overflow-hidden rounded-md bg-white"
                        style={{
                          width: '100%',
                          height: '252px',
                          border: '1.5px solid #cbd5e1',
                          padding: '3px',
                        }}
                      >
                        <img
                          src={fullBodyPhotoUrl}
                          alt={`${loc.name} — ${rl.fullBodyPhoto}`}
                          referrerPolicy="no-referrer"
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'contain',
                            objectPosition: 'top center',
                            display: 'block',
                            backgroundColor: '#ffffff',
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* 3. Skills & Capabilities Full-Width Checklist (ZERO truncation/ellipsis!) */}
                  <div
                    className="overflow-hidden rounded-lg bg-white"
                    style={{ border: '2px solid #0d3b8c' }}
                  >
                    <div
                      className="text-center font-bold tracking-wide text-white"
                      style={{
                        backgroundColor: '#0b2b6b',
                        fontSize: '11px',
                        lineHeight: '1.35',
                        padding: '7px 10px',
                      }}
                    >
                      {rl.skillsHeading}
                    </div>
                    <table className="w-full table-fixed border-collapse">
                      <tbody>
                        {CAP_ORDER.map((key, idx) => {
                          const hasSkill = res.capabilities[key];
                          const labels = rl.capLabels[key];
                          return (
                            <tr
                              key={key}
                              style={{
                                borderBottom:
                                  idx < CAP_ORDER.length - 1
                                    ? '1px solid #e2e8f0'
                                    : 'none',
                                backgroundColor: hasSkill ? '#f4f7fc' : '#ffffff',
                              }}
                            >
                              <td style={{ width: '32px', paddingTop: '7px', paddingBottom: '7px', paddingInlineStart: '10px', paddingInlineEnd: '4px', verticalAlign: 'middle' }}>
                                <CapIcon type={key} active={hasSkill} />
                              </td>
                              <td style={{ padding: '7px 6px', verticalAlign: 'middle' }}>
                                <div
                                  className="font-bold"
                                  style={{
                                    fontSize: '11px',
                                    lineHeight: '1.3',
                                    color: hasSkill ? '#0b1f44' : '#64748b',
                                  }}
                                >
                                  {labels.primary}
                                </div>
                                <div
                                  style={{
                                    fontSize: '9.5px',
                                    lineHeight: '1.3',
                                    color: '#64748b',
                                  }}
                                >
                                  {labels.secondary}
                                </div>
                              </td>
                              <td
                                style={{
                                  width: '32px',
                                  paddingTop: '7px',
                                  paddingBottom: '7px',
                                  paddingInlineStart: '4px',
                                  paddingInlineEnd: '10px',
                                  textAlign: isAr ? 'left' : 'right',
                                  verticalAlign: 'middle',
                                }}
                              >
                                {hasSkill ? (
                                  <Check
                                    className="inline-block h-4 w-4 text-[#0d3b8c]"
                                    strokeWidth={2.75}
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Minus
                                    className="inline-block h-3.5 w-3.5 text-slate-300"
                                    aria-hidden="true"
                                  />
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>

                    {loc.skills.length > 0 && (
                      <div
                        style={{
                          backgroundColor: '#f6f3ec',
                          borderTop: '1px solid #dfd7c6',
                          padding: '8px 10px',
                        }}
                      >
                        <div
                          className="font-bold uppercase tracking-wider text-[#0b2b6b]"
                          style={{ fontSize: '9px', lineHeight: '1.35', marginBottom: '3px' }}
                        >
                          {rl.extraSkillsHeading}
                        </div>
                        <div
                          className="text-[#1e293b]"
                          style={{ fontSize: '10px', lineHeight: '1.45' }}
                        >
                          {loc.skills.join(' · ')}
                        </div>
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* ═══ BOTTOM BRANDED FOOTER BANNER (Anchored cleanly to A4 bottom) ═══ */}
      <div
        className="text-center text-white"
        style={{
          background: 'linear-gradient(105deg, #041333 0%, #0b2b6b 100%)',
          borderTop: '3px solid #c19a49',
          padding: '12px 26px',
        }}
      >
        <div
          className="font-semibold text-[#e7d19b]"
          style={{ fontSize: '11.5px', lineHeight: '1.4' }}
        >
          {rl.footerTagline}
        </div>
        <div
          className="mt-0.5 text-white/85"
          style={{ fontSize: '10px', lineHeight: '1.4' }}
        >
          {rl.footerSub} · <span dir="ltr">{HQ_OFFICE.phone} · {HQ_OFFICE.email}</span>
        </div>
      </div>
    </div>
  );
}
