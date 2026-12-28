import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  db,
  BOOTSTRAP_ADMIN_EMAIL,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  clipString,
  deriveInitials,
  isValidPhotoUrl,
  sanitizeCode,
  sanitizeId,
  sanitizeList,
  SCHEMA_LIMITS,
} from './validation';
import type { CandidateCV, CountryCode } from '../data/siteData';
import { getCandidateMedia } from '../data/candidateMedia';
import { isValidHttpsVideoUrl } from './videoUtils';

export interface StoredCandidate extends CandidateCV {
  published: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type DeploymentStage =
  | 'cv_selected'
  | 'medical_cleared'
  | 'visa_processing'
  | 'ticket_confirmed'
  | 'departed';

export const DEPLOYMENT_STAGES: DeploymentStage[] = [
  'cv_selected',
  'medical_cleared',
  'visa_processing',
  'ticket_confirmed',
  'departed',
];

export interface StoredDeployment {
  trackingCode: string;
  candidateCode: string;
  candidateName: string;
  country: CountryCode;
  role: CandidateCV['role'];
  currentStage: DeploymentStage;
  cvSelectedDate?: string;
  medicalDate?: string;
  visaDate?: string;
  ticketDate?: string;
  departureDate?: string;
  flightNumber?: string;
  departureAirport?: string;
  arrivalAirport?: string;
  employerLabel?: string;
  noteEn?: string;
  noteAr?: string;
  noteBn?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type InquiryType = 'employer' | 'b2b' | 'candidate';
export type InquiryStatus = 'new' | 'contacted' | 'closed';

export interface StoredInquiry {
  id: string;
  type: InquiryType;
  status: InquiryStatus;
  name: string;
  phone: string;
  email?: string;
  country: CountryCode | 'OTHER';
  role?: string;
  cvCode?: string;
  volume?: string;
  experience?: string;
  notes: string;
  adminNote?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface StoredAdminUser {
  uid: string;
  email: string;
  displayName?: string;
  active: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export async function checkIsAdminUser(uid: string, email?: string | null, emailVerified?: boolean): Promise<boolean> {
  if (!emailVerified) return false;
  if (email && email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists() && snap.data()?.active === true;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchPublishedCandidates(): Promise<StoredCandidate[]> {
  const path = 'candidates';
  try {
    const q = query(
      collection(db, path),
      where('published', '==', true),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as StoredCandidate),
      id: d.id,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllCandidatesAdmin(): Promise<StoredCandidate[]> {
  const path = 'candidates';
  try {
    const q = query(collection(db, path), limit(150));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        ...(d.data() as StoredCandidate),
        id: d.id,
      }))
      .sort((a, b) => a.code.localeCompare(b.code));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface CandidatePayloadInput {
  id?: string;
  code: string;
  name: string;
  country: CountryCode;
  role: CandidateCV['role'];
  status: CandidateCV['status'];
  experienceLevel: CandidateCV['experienceLevel'];
  experienceYears: string;
  experienceYearsAr: string;
  experienceYearsBn?: string;
  priorCountry: string;
  priorCountryAr: string;
  priorCountryBn?: string;
  religion: CandidateCV['religion'];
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
  gamcaStatus: CandidateCV['gamcaStatus'];
  bmetStatus: CandidateCV['bmetStatus'];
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
  employmentExperiences?: Array<{ country: string; position?: string; duration: string }>;
  videoUrl?: string;
  videoDuration?: string;
  videoTopic?: string;
  videoTopicAr?: string;
  videoTopicBn?: string;
  videoNote?: string;
  videoNoteAr?: string;
  videoNoteBn?: string;
  published: boolean;
}

function buildSanitizedCandidateDoc(input: CandidatePayloadInput, docId: string) {
  const safeCode = sanitizeCode(input.code);
  const safeName = clipString(input.name, SCHEMA_LIMITS.NAME_MAX);
  const safeAge = Math.min(
    SCHEMA_LIMITS.AGE_MAX,
    Math.max(SCHEMA_LIMITS.AGE_MIN, Math.round(Number(input.age) || 26))
  );
  const safePhoto = input.photoUrl && isValidPhotoUrl(input.photoUrl)
    ? clipString(input.photoUrl, SCHEMA_LIMITS.PHOTO_URL_MAX)
    : '';
  const safeFullBodyPhoto = input.fullBodyPhotoUrl && isValidPhotoUrl(input.fullBodyPhotoUrl)
    ? clipString(input.fullBodyPhotoUrl, SCHEMA_LIMITS.PHOTO_URL_MAX)
    : '';
  const safeVideoUrl = input.videoUrl && isValidHttpsVideoUrl(input.videoUrl)
    ? clipString(input.videoUrl, SCHEMA_LIMITS.VIDEO_URL_MAX)
    : '';

  const docData: Record<string, unknown> = {
    id: docId,
    code: safeCode,
    name: safeName,
    initials: deriveInitials(safeName),
    country: input.country,
    role: input.role,
    status: input.status,
    experienceLevel: input.experienceLevel,
    experienceYears: clipString(input.experienceYears || 'Trained (TTC)', SCHEMA_LIMITS.EXP_YEARS_MAX),
    experienceYearsAr: clipString(input.experienceYearsAr || input.experienceYears || 'مدربة', SCHEMA_LIMITS.EXP_YEARS_AR_MAX),
    experienceYearsBn: clipString(input.experienceYearsBn || '', 60),
    priorCountry: clipString(input.priorCountry || 'Dhaka Certified', SCHEMA_LIMITS.PRIOR_COUNTRY_MAX),
    priorCountryAr: clipString(input.priorCountryAr || input.priorCountry || 'مؤهلة من دكا', SCHEMA_LIMITS.PRIOR_COUNTRY_AR_MAX),
    priorCountryBn: clipString(input.priorCountryBn || '', 100),
    religion: input.religion,
    age: safeAge,
    nationality: clipString(input.nationality || 'Bangladeshi', SCHEMA_LIMITS.NATIONALITY_MAX),
    nationalityAr: clipString(input.nationalityAr || 'بنغلاديشية', SCHEMA_LIMITS.NATIONALITY_AR_MAX),
    nationalityBn: clipString(input.nationalityBn || '', 60),
    maritalStatus: clipString(input.maritalStatus || 'Married', SCHEMA_LIMITS.MARITAL_MAX),
    maritalStatusAr: clipString(input.maritalStatusAr || input.maritalStatus || 'متزوجة', SCHEMA_LIMITS.MARITAL_AR_MAX),
    maritalStatusBn: clipString(input.maritalStatusBn || '', 40),
    education: clipString(input.education || 'Secondary School', SCHEMA_LIMITS.EDUCATION_MAX),
    educationAr: clipString(input.educationAr || input.education || 'الثانوية العامة', SCHEMA_LIMITS.EDUCATION_AR_MAX),
    educationBn: clipString(input.educationBn || '', 80),
    languages: sanitizeList(input.languages, SCHEMA_LIMITS.MAX_LANGUAGES),
    skills: sanitizeList(input.skills, SCHEMA_LIMITS.MAX_SKILLS),
    skillsAr: sanitizeList(input.skillsAr.length ? input.skillsAr : input.skills, SCHEMA_LIMITS.MAX_SKILLS),
    skillsBn: sanitizeList(input.skillsBn || [], SCHEMA_LIMITS.MAX_SKILLS),
    summary: clipString(input.summary || `${safeName} — Ready for placement`, SCHEMA_LIMITS.SUMMARY_MAX),
    summaryAr: clipString(input.summaryAr || input.summary || `${safeName} — جاهزة للعمل`, SCHEMA_LIMITS.SUMMARY_AR_MAX),
    summaryBn: clipString(input.summaryBn || '', SCHEMA_LIMITS.SUMMARY_AR_MAX),
    gamcaStatus: input.gamcaStatus,
    bmetStatus: input.bmetStatus,
    contractPeriod: clipString(input.contractPeriod || '2 Years', SCHEMA_LIMITS.CONTRACT_MAX),
    salaryExpectation: clipString(input.salaryExpectation || 'Negotiable', SCHEMA_LIMITS.SALARY_MAX),
    passportValidUntil: clipString(input.passportValidUntil || '2030', SCHEMA_LIMITS.PASSPORT_MAX),
    photoUrl: safePhoto,
    fullBodyPhotoUrl: safeFullBodyPhoto,
    passportNo: clipString(input.passportNo || '', 32),
    passportExpiryDate: clipString(input.passportExpiryDate || '', 32),
    resumeDate: clipString(input.resumeDate || '', 32),
    gender: clipString(input.gender || '', 24),
    noOfKids: clipString(input.noOfKids || '', 12),
    weightKg: clipString(input.weightKg || '', 20),
    heightInch: clipString(input.heightInch || '', 20),
    mobileNo: clipString(input.mobileNo || '', 32),
    arabicLevel: clipString(input.arabicLevel || '', 24),
    englishLevel: clipString(input.englishLevel || 'NO', 24),
    experienceHistory: clipString(input.experienceHistory || '', 1500),
    videoUrl: safeVideoUrl,
    videoDuration: clipString(input.videoDuration || '01:45', SCHEMA_LIMITS.VIDEO_DURATION_MAX),
    videoTopic: clipString(input.videoTopic || '', SCHEMA_LIMITS.VIDEO_TOPIC_MAX),
    videoTopicAr: clipString(input.videoTopicAr || '', SCHEMA_LIMITS.VIDEO_TOPIC_AR_MAX),
    videoTopicBn: clipString(input.videoTopicBn || '', SCHEMA_LIMITS.VIDEO_TOPIC_AR_MAX),
    videoNote: clipString(input.videoNote || '', SCHEMA_LIMITS.VIDEO_NOTE_MAX),
    videoNoteAr: clipString(input.videoNoteAr || '', SCHEMA_LIMITS.VIDEO_NOTE_AR_MAX),
    videoNoteBn: clipString(input.videoNoteBn || '', SCHEMA_LIMITS.VIDEO_NOTE_AR_MAX),
    published: Boolean(input.published),
  };

  return docData;
}

export async function saveCandidate(input: CandidatePayloadInput, isNew: boolean): Promise<string> {
  const docId = sanitizeId(input.id || input.code || `cand-${Date.now()}`);
  const path = `candidates/${docId}`;
  const data = buildSanitizedCandidateDoc(input, docId);

  try {
    if (isNew) {
      await setDoc(doc(db, 'candidates', docId), {
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const { id: _ignored, ...updateFields } = data;
      void _ignored;
      await updateDoc(doc(db, 'candidates', docId), {
        ...updateFields,
        updatedAt: serverTimestamp(),
      });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      path
    );
  }
}

export async function updateCandidateQuickStatus(
  id: string,
  patch: Partial<Pick<StoredCandidate, 'status' | 'published'>>
): Promise<void> {
  const path = `candidates/${id}`;
  try {
    await updateDoc(doc(db, 'candidates', id), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCandidateDoc(id: string): Promise<void> {
  const path = `candidates/${id}`;
  try {
    await deleteDoc(doc(db, 'candidates', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedInitialCandidates(items: CandidateCV[]): Promise<number> {
  const path = 'candidates';
  try {
    const batch = writeBatch(db);
    let count = 0;
    for (const cv of items) {
      const media = getCandidateMedia(cv.id);
      const docId = sanitizeId(cv.id);
      const payload = buildSanitizedCandidateDoc(
        {
          ...cv,
          photoUrl: cv.photoUrl || media.photoUrl,
          videoDuration: cv.videoDuration || media.videoDuration,
          videoTopic: cv.videoTopic || media.videoTopic,
          videoTopicAr: cv.videoTopicAr || media.videoTopicAr,
          videoNote: cv.videoNote || media.videoNote,
          videoNoteAr: cv.videoNoteAr || media.videoNoteAr,
          published: true,
        },
        docId
      );
      batch.set(doc(db, 'candidates', docId), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count += 1;
    }
    batch.set(doc(db, 'meta', 'seed_status'), {
      seeded: true,
      count,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return count;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface InquiryCreateInput {
  type: InquiryType;
  name: string;
  phone: string;
  email?: string;
  country: CountryCode | 'OTHER';
  role?: string;
  cvCode?: string;
  volume?: string;
  experience?: string;
  notes: string;
}

export async function submitInquiry(input: InquiryCreateInput): Promise<string> {
  const randomSuffix = Math.random().toString(36).slice(2, 8);
  const docId = sanitizeId(`inq-${Date.now()}-${randomSuffix}`);
  const path = `inquiries/${docId}`;

  const payload: Record<string, unknown> = {
    type: input.type,
    status: 'new',
    name: clipString(input.name, SCHEMA_LIMITS.INQUIRY_NAME_MAX),
    phone: clipString(input.phone, SCHEMA_LIMITS.INQUIRY_PHONE_MAX),
    country: input.country,
    notes: clipString(input.notes || '', SCHEMA_LIMITS.INQUIRY_NOTES_MAX),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.email && input.email.trim()) payload.email = clipString(input.email, 160);
  if (input.role) payload.role = clipString(input.role, SCHEMA_LIMITS.INQUIRY_ROLE_MAX);
  if (input.cvCode) payload.cvCode = clipString(input.cvCode, SCHEMA_LIMITS.INQUIRY_CV_CODE_MAX);
  if (input.volume) payload.volume = clipString(input.volume, SCHEMA_LIMITS.INQUIRY_VOLUME_MAX);
  if (input.experience) payload.experience = clipString(input.experience, SCHEMA_LIMITS.INQUIRY_EXP_MAX);

  try {
    await setDoc(doc(db, 'inquiries', docId), payload);
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchInquiriesAdmin(): Promise<StoredInquiry[]> {
  const path = 'inquiries';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<StoredInquiry, 'id'>),
      id: d.id,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Real-time listener for Dhaka desk Admin Portal instant alerts when new
 * Employer, B2B, or Candidate submissions arrive.
 */
export function subscribeInquiriesAdmin(
  onList: (items: StoredInquiry[]) => void,
  onNewInquiry: (item: StoredInquiry) => void
): () => void {
  let initialized = false;
  const seenIds = new Set<string>();
  const q = query(
    collection(db, 'inquiries'),
    orderBy('createdAt', 'desc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({
        ...(d.data() as Omit<StoredInquiry, 'id'>),
        id: d.id,
      }));
      if (!initialized) {
        items.forEach((it) => seenIds.add(it.id));
        initialized = true;
      } else {
        for (const change of snap.docChanges()) {
          if (change.type === 'added' && !seenIds.has(change.doc.id)) {
            seenIds.add(change.doc.id);
            const addedItem: StoredInquiry = {
              ...(change.doc.data() as Omit<StoredInquiry, 'id'>),
              id: change.doc.id,
            };
            onNewInquiry(addedItem);
          }
        }
      }
      onList(items);
    },
    () => {
      // Ignore transient listener disconnect; manual refresh remains available
    }
  );
}

export async function updateInquiryAdmin(
  id: string,
  status: InquiryStatus,
  adminNote: string
): Promise<void> {
  const path = `inquiries/${id}`;
  try {
    await updateDoc(doc(db, 'inquiries', id), {
      status,
      adminNote: clipString(adminNote, SCHEMA_LIMITS.INQUIRY_ADMIN_NOTE_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInquiryDoc(id: string): Promise<void> {
  const path = `inquiries/${id}`;
  try {
    await deleteDoc(doc(db, 'inquiries', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAdminsList(): Promise<StoredAdminUser[]> {
  const path = 'admins';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as StoredAdminUser),
      uid: d.id,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAdminUser(uid: string, email: string, displayName: string, active: boolean): Promise<void> {
  const safeUid = uid.trim();
  if (!safeUid || !SCHEMA_LIMITS.ID_PATTERN.test(safeUid)) {
    throw new Error('Invalid Firebase Auth UID format.');
  }
  const path = `admins/${safeUid}`;
  try {
    const existing = await getDoc(doc(db, 'admins', safeUid));
    if (existing.exists()) {
      await updateDoc(doc(db, 'admins', safeUid), {
        email: clipString(email, 160),
        displayName: clipString(displayName, 100),
        active,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'admins', safeUid), {
        uid: safeUid,
        email: clipString(email, 160),
        displayName: clipString(displayName, 100),
        active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface DeploymentPayloadInput {
  trackingCode: string;
  candidateCode: string;
  candidateName: string;
  country: CountryCode;
  role: CandidateCV['role'];
  currentStage: DeploymentStage;
  cvSelectedDate?: string;
  medicalDate?: string;
  visaDate?: string;
  ticketDate?: string;
  departureDate?: string;
  flightNumber?: string;
  departureAirport?: string;
  arrivalAirport?: string;
  employerLabel?: string;
  noteEn?: string;
  noteAr?: string;
  noteBn?: string;
}

export function normalizeTrackingCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
}

export async function lookupDeploymentByCode(rawCode: string): Promise<StoredDeployment | null> {
  const code = normalizeTrackingCode(rawCode);
  if (code.length < 4) return null;
  const path = `deployments/${code}`;
  try {
    const snap = await getDoc(doc(db, 'deployments', code));
    if (!snap.exists()) return null;
    return {
      ...(snap.data() as StoredDeployment),
      trackingCode: snap.id,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchAllDeploymentsAdmin(): Promise<StoredDeployment[]> {
  const path = 'deployments';
  try {
    const q = query(collection(db, path), limit(150));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        ...(d.data() as StoredDeployment),
        trackingCode: d.id,
      }))
      .sort((a, b) => {
        const at = a.updatedAt?.toMillis?.() ?? 0;
        const bt = b.updatedAt?.toMillis?.() ?? 0;
        return bt - at;
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveDeployment(input: DeploymentPayloadInput, isNew: boolean): Promise<string> {
  const code = normalizeTrackingCode(input.trackingCode);
  if (code.length < 4) {
    throw new Error('Tracking reference code must be at least 4 characters (A-Z, 0-9, -).');
  }
  const path = `deployments/${code}`;
  const docData: Record<string, unknown> = {
    trackingCode: code,
    candidateCode: sanitizeCode(input.candidateCode || 'ST-CV'),
    candidateName: clipString(input.candidateName, SCHEMA_LIMITS.NAME_MAX),
    country: input.country,
    role: input.role,
    currentStage: input.currentStage,
    cvSelectedDate: clipString(input.cvSelectedDate || '', 24),
    medicalDate: clipString(input.medicalDate || '', 24),
    visaDate: clipString(input.visaDate || '', 24),
    ticketDate: clipString(input.ticketDate || '', 24),
    departureDate: clipString(input.departureDate || '', 24),
    flightNumber: clipString(input.flightNumber || '', 32),
    departureAirport: clipString(input.departureAirport || '', 60),
    arrivalAirport: clipString(input.arrivalAirport || '', 60),
    employerLabel: clipString(input.employerLabel || '', 80),
    noteEn: clipString(input.noteEn || '', 400),
    noteAr: clipString(input.noteAr || '', 500),
    noteBn: clipString(input.noteBn || '', 500),
  };
  try {
    if (isNew) {
      await setDoc(doc(db, 'deployments', code), {
        ...docData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const { trackingCode: _ignored, ...updateFields } = docData;
      void _ignored;
      await updateDoc(doc(db, 'deployments', code), {
        ...updateFields,
        updatedAt: serverTimestamp(),
      });
    }
    return code;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function updateDeploymentStage(
  trackingCode: string,
  stage: DeploymentStage
): Promise<void> {
  const code = normalizeTrackingCode(trackingCode);
  const path = `deployments/${code}`;
  const today = new Date().toISOString().slice(0, 10);
  const patch: Record<string, unknown> = {
    currentStage: stage,
    updatedAt: serverTimestamp(),
  };
  if (stage === 'cv_selected') patch.cvSelectedDate = today;
  if (stage === 'medical_cleared') patch.medicalDate = today;
  if (stage === 'visa_processing') patch.visaDate = today;
  if (stage === 'ticket_confirmed') patch.ticketDate = today;
  if (stage === 'departed') patch.departureDate = today;

  try {
    await updateDoc(doc(db, 'deployments', code), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteDeploymentDoc(trackingCode: string): Promise<void> {
  const code = normalizeTrackingCode(trackingCode);
  const path = `deployments/${code}`;
  try {
    await deleteDoc(doc(db, 'deployments', code));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedSampleDeployments(): Promise<number> {
  const samples: DeploymentPayloadInput[] = [
    {
      trackingCode: 'ST-TRK-QA-101',
      candidateCode: 'ST-QA-101',
      candidateName: 'Fatima Begum',
      country: 'QA',
      role: 'Housemaid',
      currentStage: 'ticket_confirmed',
      cvSelectedDate: '2026-11-12',
      medicalDate: '2026-11-20',
      visaDate: '2026-12-05',
      ticketDate: '2026-12-18',
      flightNumber: 'QR 639',
      departureAirport: 'Dhaka (DAC)',
      arrivalAirport: 'Doha (DOH)',
      employerLabel: 'Private Villa, Al Rayyan',
      noteEn: 'Air ticket confirmed and pre-departure briefing scheduled at Dhaka HQ.',
      noteAr: 'تم تأكيد تذكرة السفر وجدولة جلسة التوجيه قبل المغادرة في مكتب دكا.',
      noteBn: 'এয়ার টিকেট কনফার্ম হয়েছে এবং ঢাকা হেড অফিসে প্রি-ডিপার্চার ব্রিফিং নির্ধারিত রয়েছে।',
    },
    {
      trackingCode: 'ST-TRK-SA-201',
      candidateCode: 'ST-SA-201',
      candidateName: 'Halima Sultana',
      country: 'SA',
      role: 'Housemaid',
      currentStage: 'visa_processing',
      cvSelectedDate: '2026-11-22',
      medicalDate: '2026-12-01',
      visaDate: '2026-12-12',
      departureAirport: 'Dhaka (DAC)',
      arrivalAirport: 'Riyadh (RUH)',
      employerLabel: 'Al Olaya Residence, Riyadh',
      noteEn: 'GAMCA medical fit & BMET approved. Visa stamping in embassy queue.',
      noteAr: 'لائقة طبياً ومعتمدة رسمياً. ملف التأشيرة قيد الإجراء لدى السفارة.',
      noteBn: 'গ্যামকা মেডিকেল ফিট ও বিএমইটি অনুমোদিত। বর্তমানে দূতাবাসে ভিসা স্ট্যাম্পিং প্রক্রিয়াধীন।',
    },
    {
      trackingCode: 'ST-TRK-KW-302',
      candidateCode: 'ST-KW-302',
      candidateName: 'Parveen Akter',
      country: 'KW',
      role: 'Cook & Housekeeper',
      currentStage: 'medical_cleared',
      cvSelectedDate: '2026-12-06',
      medicalDate: '2026-12-15',
      departureAirport: 'Dhaka (DAC)',
      arrivalAirport: 'Kuwait City (KWI)',
      employerLabel: 'Salmiya Family Residence',
      noteEn: 'GAMCA medical report cleared as FIT. Preparing Wakala and visa file.',
      noteAr: 'اجتازت الفحص الطبي جامكا بنجاح. جارٍ تجهيز الوكالة وملف التأشيرة.',
      noteBn: 'গ্যামকা মেডিকেল রিপোর্ট ফিট হয়েছে। ওয়াকালা ও ভিসা ফাইল প্রস্তুত করা হচ্ছে।',
    },
  ];

  const path = 'deployments';
  try {
    const batch = writeBatch(db);
    for (const s of samples) {
      batch.set(doc(db, 'deployments', s.trackingCode), {
        ...s,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return samples.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
