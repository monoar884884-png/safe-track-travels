import { auth } from './firebase';

export interface PassportOcrResult {
  name: string;
  passportNo: string;
  dateOfBirth: string;
  age: number | null;
  passportExpiryDate: string;
  passportValidUntil: string;
  nationality: string;
  nationalityAr: string;
  gender: 'FEMALE' | 'MALE' | '';
  mobileNo: string;
  maritalStatus: string;
  maritalStatusAr: string;
  education: string;
  religion: 'Muslim' | 'Non-Muslim' | '';
  englishLevel: 'NO';
}

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);
const MAX_RAW_BYTES = 12 * 1024 * 1024;

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read the selected passport file.'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Downscales very large phone camera shots while preserving MRZ legibility
 * so passport OCR uploads stay fast over mobile connections.
 */
async function preparePassportPayload(
  file: File
): Promise<{ mimeType: string; dataBase64: string }> {
  if (file.type === 'application/pdf') {
    if (file.size > 8 * 1024 * 1024) {
      throw new Error('Passport PDF must be smaller than 8 MB.');
    }
    return { mimeType: 'application/pdf', dataBase64: await blobToBase64(file) };
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = async () => {
      try {
        URL.revokeObjectURL(objectUrl);
        let { width, height } = img;
        const maxSide = 1024;
        const ratio = Math.min(maxSide / Math.max(width, height), 1);
        width = Math.max(1, Math.round(width * ratio));
        height = Math.max(1, Math.round(height * ratio));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ mimeType: file.type, dataBase64: await blobToBase64(file) });
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        const commaIdx = dataUrl.indexOf(',');
        resolve({
          mimeType: 'image/jpeg',
          dataBase64: commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl,
        });
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not open this image. Please choose a JPG, PNG, WebP, or PDF file.'));
    };
    img.src = objectUrl;
  });
}

export async function scanPassportForOcr(file: File): Promise<PassportOcrResult> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error('Please upload a JPG, PNG, WebP passport photo or PDF scan.');
  }
  if (file.size > MAX_RAW_BYTES) {
    throw new Error('Passport file must be smaller than 12 MB.');
  }

  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in as an admin to scan passports.');
  }
  const idToken = await user.getIdToken();
  const payload = await preparePassportPayload(file);

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 22_000);
  let response: Response;
  try {
    response = await fetch('/api/admin/passport-ocr', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Passport scan timed out. Please try a smaller, clearer photo.');
    }
    throw err;
  } finally {
    window.clearTimeout(timeoutId);
  }

  const data = (await response.json().catch(() => ({}))) as {
    extracted?: PassportOcrResult;
    error?: string;
  };

  if (!response.ok || !data.extracted) {
    throw new Error(data.error || 'Could not scan passport. Please try a clearer photo.');
  }

  return { ...data.extracted, englishLevel: 'NO' };
}
