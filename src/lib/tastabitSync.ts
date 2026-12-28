import type {
  AvailabilityStatus,
  CountryCode,
  ExperienceLevel,
  ReligionType,
  WorkerRole,
} from '../data/siteData';
import type {
  CandidatePayloadInput,
  DeploymentPayloadInput,
  DeploymentStage,
} from './firestoreService';
import {
  clipString,
  isValidPhotoUrl,
  sanitizeCode,
  sanitizeId,
  sanitizeList,
  SCHEMA_LIMITS,
} from './validation.ts';
import { isValidHttpsVideoUrl } from './videoUtils.ts';

export type TastabitEventAction = 'upsert' | 'stage_updated' | 'delete';

export interface TastabitPassengerRecord {
  externalId: string;
  code: string;
  name: string;
  country: CountryCode;
  role: WorkerRole;
  status: AvailabilityStatus;
  stage: DeploymentStage;
  experienceLevel: ExperienceLevel;
  experienceYears: string;
  priorCountry: string;
  employmentExperiences: Array<{ country: string; position?: string; duration: string }>;
  arabicLevel: string;
  englishLevel: string;
  resumeDate: string;
  religion: ReligionType;
  age: number;
  nationality: string;
  maritalStatus: string;
  education: string;
  languages: string[];
  skills: string[];
  summary: string;
  gamcaStatus: 'Cleared' | 'Scheduled';
  bmetStatus: 'Approved' | 'In Queue';
  contractPeriod: string;
  salaryExpectation: string;
  passportValidUntil: string;
  photoUrl: string;
  fullBodyPhotoUrl: string;
  videoUrl: string;
  videoDuration: string;
  passportNo: string;
  passportExpiryDate: string;
  gender: string;
  noOfKids: string;
  weightKg: string;
  heightInch: string;
  mobileNo: string;
  homeAddress: string;
  trackingCode: string;
  cvSelectedDate: string;
  medicalDate: string;
  visaDate: string;
  ticketDate: string;
  departureDate: string;
  flightNumber: string;
  departureAirport: string;
  arrivalAirport: string;
  employerLabel: string;
  noteEn: string;
  noteAr: string;
  noteBn: string;
  published: boolean;
}

export interface NormalizedTastabitEvent {
  eventId: string;
  action: TastabitEventAction;
  source: 'webhook' | 'pull' | 'manual_json';
  receivedAt: string;
  externalId: string;
  candidateId: string;
  code: string;
  trackingCode: string;
  passengerName: string;
  country: CountryCode;
  stage?: DeploymentStage;
  candidate?: CandidatePayloadInput;
  deployment?: DeploymentPayloadInput;
  status: 'pending' | 'applied' | 'failed';
  appliedAt?: string;
  error?: string;
}

export interface TastabitSyncStatus {
  webhookSecretConfigured: boolean;
  apiPullConfigured: boolean;
  apiBaseHost: string | null;
  pendingCount: number;
  appliedCount: number;
  failedCount: number;
  lastWebhookAt: string | null;
  lastPullAt: string | null;
  lastPulledCount: number;
}

function asString(val: unknown): string {
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'number' && Number.isFinite(val)) return String(val);
  return '';
}

function pickFirst(obj: Record<string, unknown>, keys: string[]): string {
  for (const k of keys) {
    const v = asString(obj[k]);
    if (v) return v;
  }
  return '';
}

function pickList(obj: Record<string, unknown>, keys: string[]): string[] {
  for (const k of keys) {
    const v = obj[k];
    if (Array.isArray(v)) {
      const cleaned = sanitizeList(
        v.map((item) => asString(item)).filter(Boolean),
        SCHEMA_LIMITS.MAX_SKILLS
      );
      if (cleaned.length > 0) return cleaned;
    } else if (typeof v === 'string' && v.trim()) {
      const cleaned = sanitizeList(
        v.split(/[,;|/\n]+/).map((s) => s.trim()).filter(Boolean),
        SCHEMA_LIMITS.MAX_SKILLS
      );
      if (cleaned.length > 0) return cleaned;
    }
  }
  return [];
}

function mapCountry(raw: string): CountryCode {
  const s = raw.toLowerCase();
  if (s.includes('saudi') || s === 'sa' || s === 'ksa' || s.includes('riyadh') || s.includes('jeddah')) {
    return 'SA';
  }
  if (s.includes('kuwait') || s === 'kw') return 'KW';
  if (s.includes('jordan') || s === 'jo' || s.includes('amman')) return 'JO';
  return 'QA';
}

function mapRole(raw: string): WorkerRole {
  const s = raw.toLowerCase();
  if (s.includes('nanny') || s.includes('baby') || s.includes('child')) return 'Nanny & Babysitter';
  if (s.includes('cook') || s.includes('chef') || s.includes('kitchen')) return 'Cook & Housekeeper';
  if (s.includes('elder') || s.includes('care') || s.includes('nurse')) return 'Elderly Caregiver';
  if (s.includes('general') || s.includes('domestic')) return 'General Domestic Worker';
  return 'Housemaid';
}

export function mapTastabitStage(raw: string): DeploymentStage {
  const s = raw.toLowerCase().trim();
  if (!s) return 'cv_selected';
  if (
    s.includes('depart') ||
    s.includes('flew') ||
    s.includes('flight_complete') ||
    s.includes('arrived') ||
    s.includes('travelled') ||
    s.includes('traveled')
  ) {
    return 'departed';
  }
  if (
    s.includes('ticket') ||
    s.includes('flight') ||
    s.includes('manpower') ||
    s.includes('bmet') ||
    s.includes('ready_to_fly')
  ) {
    return 'ticket_confirmed';
  }
  if (
    s.includes('visa') ||
    s.includes('mofa') ||
    s.includes('stamp') ||
    s.includes('embassy') ||
    s.includes('enjaz') ||
    s.includes('wakala')
  ) {
    return 'visa_processing';
  }
  if (
    s.includes('medical') ||
    s.includes('gamca') ||
    s.includes('fit') ||
    s.includes('health')
  ) {
    return 'medical_cleared';
  }
  return 'cv_selected';
}

function stageToAvailability(stage: DeploymentStage): AvailabilityStatus {
  if (stage === 'visa_processing' || stage === 'medical_cleared') return 'Visa Processing';
  if (stage === 'ticket_confirmed' || stage === 'departed') return 'CV Sent';
  return 'Ready to Travel';
}

function mapAction(rawEvent: string, obj: Record<string, unknown>): TastabitEventAction {
  const ev = rawEvent.toLowerCase().trim();
  if (
    ev.includes('delete') ||
    ev.includes('remove') ||
    ev.includes('archive') ||
    obj.deleted === true ||
    obj.is_deleted === true ||
    asString(obj.status).toLowerCase() === 'deleted'
  ) {
    return 'delete';
  }
  if (
    ev.includes('stage') ||
    ev.includes('progress') ||
    ev.includes('status') ||
    ev.includes('step')
  ) {
    return 'stage_updated';
  }
  return 'upsert';
}

function safeHttpsUrl(raw: string, kind: 'photo' | 'video'): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (kind === 'photo') {
    return trimmed.startsWith('https://') && isValidPhotoUrl(trimmed) ? trimmed : '';
  }
  return isValidHttpsVideoUrl(trimmed) ? trimmed : '';
}

function defaultSalaryForCountry(country: CountryCode): string {
  switch (country) {
    case 'SA':
      return 'SAR 1,000 / mo';
    case 'KW':
      return 'KWD 100 / mo';
    case 'JO':
      return 'USD 225 / mo';
    default:
      return 'QAR 1,000 / mo';
  }
}

export function normalizeTastabitPassenger(
  rawInput: unknown
): { ok: true; record: TastabitPassengerRecord } | { ok: false; error: string } {
  if (!rawInput || typeof rawInput !== 'object' || Array.isArray(rawInput)) {
    return { ok: false, error: 'Passenger item must be a JSON object.' };
  }
  const obj = rawInput as Record<string, unknown>;

  const rawCode = pickFirst(obj, ['cvCode', 'cv_code', 'code', 'passenger_code', 'ref_code']);
  const rawExtId = pickFirst(obj, ['externalId', 'external_id', 'passenger_id', 'id', 'passportNo', 'passport_no']);
  const name = pickFirst(obj, ['name', 'full_name', 'passenger_name', 'candidate_name']);

  if (!rawCode && !rawExtId) {
    return { ok: false, error: 'Missing passenger id or CV code.' };
  }

  const country = mapCountry(pickFirst(obj, ['country', 'destination', 'destination_country', 'country_code']));
  const code = sanitizeCode(rawCode || `TB-${country}-${rawExtId}`) || `TB-${country}-001`;
  const externalId = sanitizeId(rawExtId || code) || sanitizeId(code);
  const trackingCode = sanitizeCode(
    pickFirst(obj, ['trackingCode', 'tracking_code', 'reference_code', 'ref']) || code
  );

  const rawStage = pickFirst(obj, [
    'currentStage',
    'current_stage',
    'stage',
    'progress',
    'progress_stage',
    'deployment_stage',
    'process_status',
  ]);
  const stage = mapTastabitStage(rawStage);
  const rawStatus = pickFirst(obj, ['availability_status', 'cv_status']);
  const status: AvailabilityStatus =
    rawStatus === 'CV Sent' || rawStatus === 'Ready to Travel' || rawStatus === 'Visa Processing'
      ? rawStatus
      : stageToAvailability(stage);

  const rawAge = Number(pickFirst(obj, ['age']));
  const age =
    Number.isFinite(rawAge) && rawAge >= SCHEMA_LIMITS.AGE_MIN && rawAge <= SCHEMA_LIMITS.AGE_MAX
      ? Math.round(rawAge)
      : 28;

  const rawReligion = pickFirst(obj, ['religion']).toLowerCase();
  const religion: ReligionType =
    rawReligion.includes('non') ||
    rawReligion.includes('christian') ||
    rawReligion.includes('hindu') ||
    rawReligion.includes('buddhist')
      ? 'Non-Muslim'
      : 'Muslim';

  const rawExpArr = obj.employment_experiences ?? obj.employmentExperiences;
  const employmentExperiences: Array<{ country: string; position?: string; duration: string }> = [];
  if (Array.isArray(rawExpArr)) {
    for (const entry of rawExpArr.slice(0, 12)) {
      if (!entry || typeof entry !== 'object') continue;
      const eObj = entry as Record<string, unknown>;
      const ec = clipString(asString(eObj.country), 80);
      const ep = clipString(asString(eObj.position), 80);
      const ed = clipString(asString(eObj.duration), 60);
      if (ec || ed) {
        employmentExperiences.push({
          country: ec || 'Abroad',
          position: ep || undefined,
          duration: ed,
        });
      }
    }
  }

  const rawExpYears = pickFirst(obj, ['experienceYears', 'experience_years', 'experience']);
  const rawExpLevel = pickFirst(obj, ['experienceLevel', 'experience_level']).toLowerCase();
  const hasRealExpFromData =
    employmentExperiences.length > 0 ||
    (rawExpYears !== '' && !/^(fresh|fresher|no|none|n\/a|0)$/i.test(rawExpYears.trim()));
  const experienceLevel: ExperienceLevel = rawExpLevel.includes('fresh')
    ? 'Fresher'
    : hasRealExpFromData
      ? 'Experienced'
      : 'Fresher';
  const expYears = rawExpYears || (experienceLevel === 'Fresher' ? 'No Experience' : 'Experienced');

  const rawGamca = pickFirst(obj, ['gamcaStatus', 'gamca_status', 'medical_status']).toLowerCase();
  const gamcaStatus: 'Cleared' | 'Scheduled' =
    stage === 'medical_cleared' ||
    stage === 'visa_processing' ||
    stage === 'ticket_confirmed' ||
    stage === 'departed' ||
    rawGamca.includes('fit') ||
    rawGamca.includes('clear') ||
    rawGamca.includes('pass')
      ? 'Cleared'
      : 'Scheduled';

  const rawBmet = pickFirst(obj, ['bmetStatus', 'bmet_status', 'manpower_status']).toLowerCase();
  const bmetStatus: 'Approved' | 'In Queue' =
    stage === 'ticket_confirmed' ||
    stage === 'departed' ||
    rawBmet.includes('approv') ||
    rawBmet.includes('clear') ||
    rawBmet.includes('done')
      ? 'Approved'
      : 'In Queue';

  const passportExpiryRaw = pickFirst(obj, ['passportExpiryDate', 'passport_expiry_date', 'passport_expiry', 'passportValidUntil', 'passport_valid_until']);
  const yearMatch = passportExpiryRaw.match(/\b(20\d{2})\b/);
  const passportValidUntil = yearMatch ? yearMatch[1] : '2030';

  const photoUrl = safeHttpsUrl(
    pickFirst(obj, ['photoUrl', 'photo_url', 'passport_photo', 'passport_photo_url', 'photo', 'avatar']),
    'photo'
  );
  const fullBodyPhotoUrl = safeHttpsUrl(
    pickFirst(obj, ['fullBodyPhotoUrl', 'full_body_photo_url', 'full_body_photo', 'full_photo']),
    'photo'
  );
  const videoUrl = safeHttpsUrl(
    pickFirst(obj, ['videoUrl', 'video_url', 'intro_video', 'intro_video_url', 'video']),
    'video'
  );

  const skills = pickList(obj, ['skills', 'capabilities']);
  const languages = pickList(obj, ['languages', 'language']);

  const rawArabic = pickFirst(obj, ['arabicLevel', 'arabic_level', 'arabic_proficiency']).toUpperCase();
  const rawEnglish = pickFirst(obj, ['englishLevel', 'english_level', 'english_proficiency']).toUpperCase();
  const arabicLevel =
    rawArabic === 'YES' || rawArabic === 'NO'
      ? rawArabic
      : experienceLevel === 'Experienced'
        ? 'YES'
        : 'NO';
  const englishLevel =
    rawEnglish === 'YES' || rawEnglish === 'NO' ? rawEnglish : 'NO';
  const resumeDate = clipString(pickFirst(obj, ['resumeDate', 'resume_date']), 32);

  return {
    ok: true,
    record: {
      externalId,
      code,
      name: clipString(name || `Passenger ${code}`, SCHEMA_LIMITS.NAME_MAX),
      country,
      role: mapRole(pickFirst(obj, ['role', 'category', 'position', 'job_title', 'profession'])),
      status,
      stage,
      experienceLevel,
      experienceYears: clipString(expYears, SCHEMA_LIMITS.EXP_YEARS_MAX),
      priorCountry: clipString(
        pickFirst(obj, ['priorCountry', 'prior_country', 'previous_country']) || 'Bangladesh',
        SCHEMA_LIMITS.PRIOR_COUNTRY_MAX
      ),
      employmentExperiences,
      arabicLevel,
      englishLevel,
      resumeDate,
      religion,
      age,
      nationality: clipString(
        pickFirst(obj, ['nationality']) || 'Bangladeshi',
        SCHEMA_LIMITS.NATIONALITY_MAX
      ),
      maritalStatus: clipString(
        pickFirst(obj, ['maritalStatus', 'marital_status']) || 'Married',
        SCHEMA_LIMITS.MARITAL_MAX
      ),
      education: clipString(
        pickFirst(obj, ['education', 'qualification']) || 'Secondary School',
        SCHEMA_LIMITS.EDUCATION_MAX
      ),
      languages: languages.length > 0 ? languages : ['Bengali', 'Arabic (Basic)'],
      skills: skills.length > 0 ? skills : ['Housekeeping', 'Cleaning', 'Laundry'],
      summary: clipString(
        pickFirst(obj, ['summary', 'bio', 'description', 'remarks']) ||
          'Synced from Safe Track / Tastabit passenger desk.',
        SCHEMA_LIMITS.SUMMARY_MAX
      ),
      gamcaStatus,
      bmetStatus,
      contractPeriod: clipString(
        pickFirst(obj, ['contractPeriod', 'contract_period', 'contract']) || '2 Years',
        SCHEMA_LIMITS.CONTRACT_MAX
      ),
      salaryExpectation: clipString(
        pickFirst(obj, ['salaryExpectation', 'salary_expectation', 'salary']) ||
          defaultSalaryForCountry(country),
        SCHEMA_LIMITS.SALARY_MAX
      ),
      passportValidUntil: clipString(passportValidUntil, SCHEMA_LIMITS.PASSPORT_MAX),
      photoUrl,
      fullBodyPhotoUrl,
      videoUrl,
      videoDuration: clipString(
        pickFirst(obj, ['videoDuration', 'video_duration']) || '',
        SCHEMA_LIMITS.VIDEO_DURATION_MAX
      ),
      passportNo: clipString(
        pickFirst(obj, ['passportNo', 'passport_no', 'passport_number']),
        40
      ),
      passportExpiryDate: clipString(passportExpiryRaw, 40),
      gender: clipString(pickFirst(obj, ['gender', 'sex']) || 'FEMALE', 20),
      noOfKids: clipString(pickFirst(obj, ['noOfKids', 'no_of_kids', 'children']), 20),
      weightKg: clipString(pickFirst(obj, ['weightKg', 'weight_kg', 'weight']), 20),
      heightInch: clipString(pickFirst(obj, ['heightInch', 'height_inch', 'height']), 20),
      mobileNo: clipString(pickFirst(obj, ['mobileNo', 'mobile_no', 'phone', 'mobile']), 32),
      homeAddress: clipString(pickFirst(obj, ['homeAddress', 'home_address', 'address']), 160),
      trackingCode,
      cvSelectedDate: clipString(pickFirst(obj, ['cvSelectedDate', 'cv_selected_date', 'selected_date']), 30),
      medicalDate: clipString(pickFirst(obj, ['medicalDate', 'medical_date', 'gamca_date']), 30),
      visaDate: clipString(pickFirst(obj, ['visaDate', 'visa_date', 'mofa_date']), 30),
      ticketDate: clipString(pickFirst(obj, ['ticketDate', 'ticket_date', 'flight_issue_date']), 30),
      departureDate: clipString(pickFirst(obj, ['departureDate', 'departure_date', 'flight_date']), 30),
      flightNumber: clipString(pickFirst(obj, ['flightNumber', 'flight_number', 'flight_no']), 30),
      departureAirport: clipString(pickFirst(obj, ['departureAirport', 'departure_airport']) || 'DAC', 16),
      arrivalAirport: clipString(pickFirst(obj, ['arrivalAirport', 'arrival_airport']), 16),
      employerLabel: clipString(pickFirst(obj, ['employerLabel', 'employer_label', 'sponsor_name', 'agent_name']), 120),
      noteEn: clipString(pickFirst(obj, ['noteEn', 'note_en', 'note', 'status_note']), 400),
      noteAr: clipString(pickFirst(obj, ['noteAr', 'note_ar']), 400),
      noteBn: clipString(pickFirst(obj, ['noteBn', 'note_bn']), 400),
      published: obj.published === false || obj.is_published === false ? false : true,
    },
  };
}

export function passengerToCandidatePayload(rec: TastabitPassengerRecord): CandidatePayloadInput {
  return {
    id: sanitizeId(rec.code.toLowerCase()),
    code: rec.code,
    name: rec.name,
    country: rec.country,
    role: rec.role,
    status: rec.status,
    experienceLevel: rec.experienceLevel,
    experienceYears: rec.experienceYears,
    experienceYearsAr: rec.experienceYears,
    priorCountry: rec.priorCountry,
    priorCountryAr: rec.priorCountry,
    employmentExperiences: rec.employmentExperiences.length > 0 ? rec.employmentExperiences : undefined,
    arabicLevel: rec.arabicLevel,
    englishLevel: rec.englishLevel,
    resumeDate: rec.resumeDate || undefined,
    religion: rec.religion,
    age: rec.age,
    nationality: rec.nationality,
    nationalityAr: rec.nationality === 'Bangladeshi' ? 'بنغلاديشية' : rec.nationality,
    maritalStatus: rec.maritalStatus,
    maritalStatusAr: rec.maritalStatus,
    education: rec.education,
    educationAr: rec.education,
    languages: rec.languages,
    skills: rec.skills,
    skillsAr: rec.skills,
    summary: rec.summary,
    summaryAr: rec.summary,
    gamcaStatus: rec.gamcaStatus,
    bmetStatus: rec.bmetStatus,
    contractPeriod: rec.contractPeriod,
    salaryExpectation: rec.salaryExpectation,
    passportValidUntil: rec.passportValidUntil,
    photoUrl: rec.photoUrl || undefined,
    fullBodyPhotoUrl: rec.fullBodyPhotoUrl || undefined,
    videoUrl: rec.videoUrl || undefined,
    videoDuration: rec.videoDuration || undefined,
    passportNo: rec.passportNo || undefined,
    passportExpiryDate: rec.passportExpiryDate || undefined,
    gender: rec.gender || undefined,
    noOfKids: rec.noOfKids || undefined,
    weightKg: rec.weightKg || undefined,
    heightInch: rec.heightInch || undefined,
    mobileNo: rec.mobileNo || undefined,
    published: rec.published,
  };
}

export function passengerToDeploymentPayload(rec: TastabitPassengerRecord): DeploymentPayloadInput {
  return {
    trackingCode: rec.trackingCode,
    candidateCode: rec.code,
    candidateName: rec.name,
    country: rec.country,
    role: rec.role,
    currentStage: rec.stage,
    cvSelectedDate: rec.cvSelectedDate || undefined,
    medicalDate: rec.medicalDate || undefined,
    visaDate: rec.visaDate || undefined,
    ticketDate: rec.ticketDate || undefined,
    departureDate: rec.departureDate || undefined,
    flightNumber: rec.flightNumber || undefined,
    departureAirport: rec.departureAirport || undefined,
    arrivalAirport: rec.arrivalAirport || undefined,
    employerLabel: rec.employerLabel || undefined,
    noteEn: rec.noteEn || undefined,
    noteAr: rec.noteAr || undefined,
    noteBn: rec.noteBn || undefined,
  };
}

export function buildSyncEventFromRaw(
  rawItem: unknown,
  explicitAction: string | undefined,
  source: 'webhook' | 'pull' | 'manual_json'
): { ok: true; event: NormalizedTastabitEvent } | { ok: false; error: string } {
  if (!rawItem || typeof rawItem !== 'object' || Array.isArray(rawItem)) {
    return { ok: false, error: 'Event payload must be a JSON object.' };
  }
  const obj = rawItem as Record<string, unknown>;
  const dataObj =
    obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data)
      ? (obj.data as Record<string, unknown>)
      : obj.passenger && typeof obj.passenger === 'object' && !Array.isArray(obj.passenger)
        ? (obj.passenger as Record<string, unknown>)
        : obj;

  const action = mapAction(explicitAction || pickFirst(obj, ['event', 'action', 'type']), obj);
  const norm = normalizeTastabitPassenger(dataObj);
  if (!norm.ok) return norm;
  const rec = norm.record;
  const candidateId = sanitizeId(rec.code.toLowerCase());
  const eventId = `tb-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  if (action === 'delete') {
    return {
      ok: true,
      event: {
        eventId,
        action: 'delete',
        source,
        receivedAt: new Date().toISOString(),
        externalId: rec.externalId,
        candidateId,
        code: rec.code,
        trackingCode: rec.trackingCode,
        passengerName: rec.name,
        country: rec.country,
        status: 'pending',
      },
    };
  }

  return {
    ok: true,
    event: {
      eventId,
      action,
      source,
      receivedAt: new Date().toISOString(),
      externalId: rec.externalId,
      candidateId,
      code: rec.code,
      trackingCode: rec.trackingCode,
      passengerName: rec.name,
      country: rec.country,
      stage: rec.stage,
      candidate: action === 'upsert' ? passengerToCandidatePayload(rec) : undefined,
      deployment: passengerToDeploymentPayload(rec),
      status: 'pending',
    },
  };
}
