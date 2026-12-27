import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { auth, storage } from './firebase';

const MAX_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB raw limit before compression
const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB direct intro video limit

const ALLOWED_IMAGE_EXT_RE = /\.(jpe?g|png|webp|heic|heif|bmp|avif)$/i;
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];

function isSupportedImageFile(file: File): boolean {
  const mime = (file.type || '').toLowerCase().trim();
  if (mime.startsWith('image/')) return true;
  if (!mime || mime === 'application/octet-stream') {
    return ALLOWED_IMAGE_EXT_RE.test(file.name || '');
  }
  return false;
}

function safeSegment(raw: string): string {
  return (
    raw
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 40) || 'candidate'
  );
}

/**
 * Resizes and compresses mobile camera/gallery photos cleanly before uploading
 * so portrait & full-body CVs load fast and persist cleanly in Firestore.
 */
async function compressImageToBase64(
  file: File,
  maxWidth: number,
  maxHeight: number,
  quality = 0.8
): Promise<{ mimeType: string; dataBase64: string }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
      width = Math.max(1, Math.round(width * ratio));
      height = Math.max(1, Math.round(height * ratio));

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Could not process this photo. Please try a JPG or PNG image.'));
        return;
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      // Step down quality and then dimensions if needed so image always persists in Firestore (<420KB base64)
      let currentQuality = quality;
      let dataUrl = canvas.toDataURL('image/jpeg', currentQuality);
      while (dataUrl.length > 420_000 && currentQuality > 0.45) {
        currentQuality -= 0.1;
        dataUrl = canvas.toDataURL('image/jpeg', currentQuality);
      }
      if (dataUrl.length > 420_000) {
        const shrinkRatio = Math.max(0.5, Math.sqrt(360_000 / dataUrl.length));
        const smallCanvas = document.createElement('canvas');
        smallCanvas.width = Math.max(1, Math.round(width * shrinkRatio));
        smallCanvas.height = Math.max(1, Math.round(height * shrinkRatio));
        const sCtx = smallCanvas.getContext('2d');
        if (sCtx) {
          sCtx.fillStyle = '#ffffff';
          sCtx.fillRect(0, 0, smallCanvas.width, smallCanvas.height);
          sCtx.drawImage(canvas, 0, 0, smallCanvas.width, smallCanvas.height);
          dataUrl = smallCanvas.toDataURL('image/jpeg', 0.72);
        }
      }
      const commaIdx = dataUrl.indexOf(',');
      resolve({
        mimeType: 'image/jpeg',
        dataBase64: commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read the selected image file. Please choose a JPG, PNG, or WebP photo.'));
    };
    img.src = objectUrl;
  });
}

function formatUploadError(err: unknown): Error {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  if (
    code === 'storage/unknown' ||
    code === 'storage/bucket-not-found' ||
    code === 'storage/project-not-found'
  ) {
    return new Error(
      'Direct video storage is not enabled in Firebase Console yet. Please paste a YouTube, Vimeo, or HTTPS MP4 link instead.'
    );
  }
  if (code === 'storage/unauthorized' || code === 'storage/unauthenticated') {
    return new Error(
      'Firebase Storage upload permission denied. Please publish storage.rules in Firebase Console or paste an HTTPS link.'
    );
  }
  if (code === 'storage/canceled') {
    return new Error('Upload canceled.');
  }
  if (err instanceof Error && err.message) {
    return err;
  }
  return new Error('Upload failed. Please check your connection or use an HTTPS URL.');
}

function runResumableUpload(
  storagePath: string,
  data: Blob | File,
  contentType: string,
  onProgress?: (percent: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    const fileRef = ref(storage, storagePath);
    const task = uploadBytesResumable(fileRef, data, { contentType });
    task.on(
      'state_changed',
      (snap) => {
        if (snap.totalBytes > 0 && onProgress) {
          onProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
        }
      },
      (error) => {
        reject(formatUploadError(error));
      },
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve(url);
        } catch (err) {
          reject(formatUploadError(err));
        }
      }
    );
  });
}

export async function uploadCandidateImage(
  file: File,
  folder: 'photos' | 'fullbody',
  candidateCode: string,
  onProgress?: (percent: number) => void
): Promise<string> {
  if (!isSupportedImageFile(file)) {
    throw new Error('Please choose a valid image photo (JPG, PNG, or WebP).');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Image file must be smaller than 15 MB.');
  }
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in as an admin to upload photos.');
  }

  onProgress?.(20);
  const maxW = folder === 'fullbody' ? 760 : 680;
  const maxH = folder === 'fullbody' ? 1140 : 900;
  const compressed = await compressImageToBase64(file, maxW, maxH, 0.8);
  onProgress?.(55);

  const idToken = await user.getIdToken();
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 30_000);
  let res: Response;
  try {
    res = await fetch('/api/admin/upload-media', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        folder,
        candidateCode: safeSegment(candidateCode),
        mimeType: compressed.mimeType,
        dataBase64: compressed.dataBase64,
      }),
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Photo upload timed out. Please check your internet and try again.');
    }
    throw new Error('Network error while uploading photo. Please try again.');
  } finally {
    window.clearTimeout(timer);
  }

  const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!res.ok || !data.url) {
    throw new Error(data.error || 'Could not upload photo. Please try again.');
  }

  onProgress?.(100);
  return data.url;
}

export async function uploadCandidateVideo(
  file: File,
  candidateCode: string,
  onProgress?: (percent: number) => void
): Promise<string> {
  if (!ALLOWED_VIDEO_TYPES.includes(file.type)) {
    throw new Error('Please choose an MP4, WebM, or MOV intro video file.');
  }
  if (file.size > MAX_VIDEO_BYTES) {
    throw new Error('Video file must be smaller than 50 MB.');
  }

  const ext = file.type === 'video/webm' ? 'webm' : file.type === 'video/quicktime' ? 'mov' : 'mp4';
  const path = `candidates/videos/${safeSegment(candidateCode)}-${Date.now()}.${ext}`;
  return runResumableUpload(path, file, file.type, onProgress);
}
