export const SCHEMA_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  CODE_PATTERN: /^[A-Z0-9_-]+$/,
  CANDIDATE_ID_MAX: 64,
  CANDIDATE_CODE_MAX: 32,
  NAME_MAX: 100,
  INITIALS_MAX: 4,
  EXP_YEARS_MAX: 40,
  EXP_YEARS_AR_MAX: 60,
  PRIOR_COUNTRY_MAX: 80,
  PRIOR_COUNTRY_AR_MAX: 100,
  NATIONALITY_MAX: 50,
  NATIONALITY_AR_MAX: 60,
  MARITAL_MAX: 30,
  MARITAL_AR_MAX: 40,
  EDUCATION_MAX: 60,
  EDUCATION_AR_MAX: 80,
  SUMMARY_MAX: 600,
  SUMMARY_AR_MAX: 700,
  CONTRACT_MAX: 30,
  SALARY_MAX: 40,
  PASSPORT_MAX: 20,
  PHOTO_URL_MAX: 500,
  VIDEO_URL_MAX: 500,
  VIDEO_DURATION_MAX: 16,
  VIDEO_TOPIC_MAX: 120,
  VIDEO_TOPIC_AR_MAX: 160,
  VIDEO_NOTE_MAX: 400,
  VIDEO_NOTE_AR_MAX: 500,
  MAX_LANGUAGES: 8,
  MAX_SKILLS: 10,
  INQUIRY_NAME_MAX: 120,
  INQUIRY_PHONE_MAX: 32,
  INQUIRY_ROLE_MAX: 60,
  INQUIRY_CV_CODE_MAX: 200,
  INQUIRY_VOLUME_MAX: 40,
  INQUIRY_EXP_MAX: 120,
  INQUIRY_NOTES_MAX: 1000,
  INQUIRY_ADMIN_NOTE_MAX: 600,
  AGE_MIN: 18,
  AGE_MAX: 65,
} as const;

export function clipString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function sanitizeId(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, SCHEMA_LIMITS.CANDIDATE_ID_MAX);
}

export function sanitizeCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, SCHEMA_LIMITS.CANDIDATE_CODE_MAX);
}

export function isValidPhotoUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.length > SCHEMA_LIMITS.PHOTO_URL_MAX) return false;
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/assets/')
  );
}

export function sanitizeList(items: string[], maxItems: number): string[] {
  return items
    .map((item) => item.trim().slice(0, 100))
    .filter(Boolean)
    .slice(0, maxItems);
}

export function deriveInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase().slice(0, 4);
}
