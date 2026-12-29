import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import zlib from 'node:zlib';
import express, { type NextFunction, type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import {
  buildSyncEventFromRaw,
  type NormalizedTastabitEvent,
  type TastabitSyncStatus,
} from './src/lib/tastabitSync.ts';

const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';
const BOOTSTRAP_ADMIN_EMAIL = 'monoar884884@gmail.com';
const MAX_QUEUE_EVENTS = 250;
const ALLOWED_DEFAULT_HOSTS = new Set(['acc.tastabit.com', 'staging.tastabit.com']);

interface FirebaseAppletConfig {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId?: string;
}

function loadFirebaseConfig(): FirebaseAppletConfig | null {
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (!fs.existsSync(cfgPath)) return null;
    const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as Partial<FirebaseAppletConfig>;
    if (!raw.projectId || !raw.apiKey) return null;
    return {
      projectId: raw.projectId,
      apiKey: raw.apiKey,
      firestoreDatabaseId: raw.firestoreDatabaseId || '(default)',
    };
  } catch {
    return null;
  }
}

const FIREBASE_CONFIG = loadFirebaseConfig();

const ALLOWED_OCR_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);
const MAX_OCR_BASE64_LENGTH = 11_000_000; // ~8 MB binary limit

let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  if (!key) return null;
  if (!geminiClient) {
    geminiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return geminiClient;
}

function toTitleCase(raw: string): string {
  return raw
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .replace(/\b([a-z])/g, (m) => m.toUpperCase());
}

function computeAgeFromDob(dob: string): number | null {
  if (!dob) return null;
  const parsed = new Date(dob);
  if (Number.isNaN(parsed.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - parsed.getFullYear();
  const monthDiff = now.getMonth() - parsed.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < parsed.getDate())) {
    age -= 1;
  }
  return age >= 18 && age <= 65 ? age : null;
}

function formatReadableDate(raw: string): string {
  if (!raw) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw.trim();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${String(d.getDate()).padStart(2, '0')} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

function extractYear(raw: string): string {
  const m = String(raw || '').match(/\b(20\d{2}|19\d{2})\b/);
  return m ? m[1] : '';
}

// Persistent local queue confined strictly inside project ./data directory
const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const QUEUE_FILE = path.resolve(DATA_DIR, 'tastabit-sync-queue.json');
if (!QUEUE_FILE.startsWith(DATA_DIR + path.sep) || !UPLOADS_DIR.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid data path configuration.');
}

const ALLOWED_MEDIA_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};
const EXT_TO_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};
const mediaMemoryCache = new Map<string, { buf: Buffer; mimeType: string }>();

function matchesImageMagicBytes(buf: Buffer, mimeType: string): boolean {
  if (buf.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

interface SyncStoreState {
  events: NormalizedTastabitEvent[];
  lastSnapshot: Record<string, string>; // candidateId -> hash of last pulled record
  lastWebhookAt: string | null;
  lastPullAt: string | null;
  lastPulledCount: number;
}

function emptyStore(): SyncStoreState {
  return {
    events: [],
    lastSnapshot: {},
    lastWebhookAt: null,
    lastPullAt: null,
    lastPulledCount: 0,
  };
}

function readStore(): SyncStoreState {
  try {
    if (!fs.existsSync(QUEUE_FILE)) return emptyStore();
    const parsed = JSON.parse(fs.readFileSync(QUEUE_FILE, 'utf8')) as Partial<SyncStoreState>;
    return {
      events: Array.isArray(parsed.events) ? parsed.events.slice(-MAX_QUEUE_EVENTS) : [],
      lastSnapshot:
        parsed.lastSnapshot && typeof parsed.lastSnapshot === 'object' ? parsed.lastSnapshot : {},
      lastWebhookAt: typeof parsed.lastWebhookAt === 'string' ? parsed.lastWebhookAt : null,
      lastPullAt: typeof parsed.lastPullAt === 'string' ? parsed.lastPullAt : null,
      lastPulledCount: typeof parsed.lastPulledCount === 'number' ? parsed.lastPulledCount : 0,
    };
  } catch {
    return emptyStore();
  }
}

let store: SyncStoreState = readStore();

function persistStore(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (store.events.length > MAX_QUEUE_EVENTS) {
      store.events = store.events.slice(-MAX_QUEUE_EVENTS);
    }
    fs.writeFileSync(QUEUE_FILE, JSON.stringify(store, null, 2), 'utf8');
  } catch {
    // Keep operating cleanly in memory if filesystem is read-only
  }
}

function safeDigestEqual(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  const a = crypto.createHash('sha256').update(provided).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function extractBearer(req: Request): string {
  const header = req.header('authorization') || '';
  if (header.toLowerCase().startsWith('bearer ')) {
    return header.slice(7).trim();
  }
  return '';
}

function isPrivateOrLocalIp(host: string): boolean {
  const normalized = host.toLowerCase().trim();
  if (
    normalized === 'localhost' ||
    normalized === '::1' ||
    normalized.endsWith('.local') ||
    normalized.endsWith('.internal')
  ) {
    return true;
  }
  const ipType = net.isIP(normalized);
  if (ipType === 4) {
    const parts = normalized.split('.').map(Number);
    if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
  }
  if (ipType === 6) {
    if (normalized.startsWith('fc') || normalized.startsWith('fd') || normalized.startsWith('fe80')) {
      return true;
    }
  }
  return false;
}

function resolveTastabitPullUrl(): { ok: true; url: URL } | { ok: false; error: string } {
  const raw = (process.env.TASTABIT_API_BASE_URL || '').trim();
  if (!raw) {
    return { ok: false, error: 'TASTABIT_API_BASE_URL is not configured in server secrets.' };
  }
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return { ok: false, error: 'TASTABIT_API_BASE_URL is not a valid URL.' };
  }
  if (parsed.protocol !== 'https:') {
    return { ok: false, error: 'TASTABIT_API_BASE_URL must use HTTPS.' };
  }
  if (isPrivateOrLocalIp(parsed.hostname)) {
    return { ok: false, error: 'Disallowed target host for API sync.' };
  }
  const extraAllowed = (process.env.TASTABIT_ALLOWED_HOST || '').trim().toLowerCase();
  const hostLower = parsed.hostname.toLowerCase();
  if (
    !ALLOWED_DEFAULT_HOSTS.has(hostLower) &&
    !(extraAllowed && hostLower === extraAllowed)
  ) {
    return {
      ok: false,
      error: `Host "${parsed.hostname}" is not allowlisted. Use acc.tastabit.com or set TASTABIT_ALLOWED_HOST.`,
    };
  }
  return { ok: true, url: parsed };
}

function buildStatus(): TastabitSyncStatus {
  const webhookSecretConfigured = Boolean((process.env.TASTABIT_WEBHOOK_SECRET || '').trim());
  const apiUrlCheck = resolveTastabitPullUrl();
  const apiKeyConfigured = Boolean((process.env.TASTABIT_API_KEY || '').trim());

  let pendingCount = 0;
  let appliedCount = 0;
  let failedCount = 0;
  for (const ev of store.events) {
    if (ev.status === 'pending') pendingCount += 1;
    else if (ev.status === 'applied') appliedCount += 1;
    else if (ev.status === 'failed') failedCount += 1;
  }

  return {
    webhookSecretConfigured,
    apiPullConfigured: apiUrlCheck.ok && apiKeyConfigured,
    apiBaseHost: apiUrlCheck.ok ? apiUrlCheck.url.hostname : null,
    pendingCount,
    appliedCount,
    failedCount,
    lastWebhookAt: store.lastWebhookAt,
    lastPullAt: store.lastPullAt,
    lastPulledCount: store.lastPulledCount,
  };
}

interface AuthenticatedAdmin {
  uid: string;
  email: string;
}

interface AuthedRequest extends Request {
  admin?: AuthenticatedAdmin;
}

async function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  if (!FIREBASE_CONFIG) {
    res.status(503).json({ error: 'Firebase configuration is unavailable on the server.' });
    return;
  }
  const idToken = extractBearer(req);
  if (!idToken) {
    res.status(401).json({ error: 'Missing Authorization Bearer token.' });
    return;
  }

  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_CONFIG.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!lookupRes.ok) {
      res.status(401).json({ error: 'Invalid or expired sign-in token.' });
      return;
    }
    const lookupData = (await lookupRes.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const user = lookupData.users?.[0];
    if (!user?.localId || !user.email || !user.emailVerified) {
      res.status(403).json({ error: 'A verified Google admin account is required.' });
      return;
    }

    const emailLower = user.email.toLowerCase();
    if (emailLower !== BOOTSTRAP_ADMIN_EMAIL.toLowerCase()) {
      const dbId = FIREBASE_CONFIG.firestoreDatabaseId || '(default)';
      const adminDocUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(FIREBASE_CONFIG.projectId)}/databases/${encodeURIComponent(dbId)}/documents/admins/${encodeURIComponent(user.localId)}`;
      const adminRes = await fetch(adminDocUrl, {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (!adminRes.ok) {
        res.status(403).json({ error: 'This account is not authorized as a Dhaka desk admin.' });
        return;
      }
      const adminDoc = (await adminRes.json()) as {
        fields?: { active?: { booleanValue?: boolean } };
      };
      if (adminDoc.fields?.active?.booleanValue !== true) {
        res.status(403).json({ error: 'Admin access is currently inactive.' });
        return;
      }
    }

    req.admin = { uid: user.localId, email: user.email };
    next();
  } catch {
    res.status(502).json({ error: 'Could not verify admin session right now.' });
  }
}

function hashEventPayload(ev: NormalizedTastabitEvent): string {
  return crypto
    .createHash('sha256')
    .update(JSON.stringify({ candidate: ev.candidate, deployment: ev.deployment, stage: ev.stage }))
    .digest('hex');
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.path === '/api/admin/passport-ocr' || req.path === '/api/admin/upload-media') {
      next();
      return;
    }
    express.json({ limit: '1mb' })(req, res, next);
  });

  // 1. Authenticated Webhook Receiver for real-time updates from acc.tastabit.com
  app.post('/api/integrations/tastabit/webhook', (req: Request, res: Response) => {
    const expectedSecret = (process.env.TASTABIT_WEBHOOK_SECRET || '').trim();
    if (!expectedSecret) {
      res.status(503).json({
        error: 'Webhook receiver is not enabled yet. Set TASTABIT_WEBHOOK_SECRET in server secrets.',
      });
      return;
    }

    const providedSecret =
      extractBearer(req) || (req.header('x-webhook-secret') || '').trim();
    if (!safeDigestEqual(providedSecret, expectedSecret)) {
      res.status(401).json({ error: 'Unauthorized webhook request.' });
      return;
    }

    const body = req.body as unknown;
    const explicitTopAction =
      body && typeof body === 'object' && !Array.isArray(body) && typeof (body as Record<string, unknown>).event === 'string'
        ? String((body as Record<string, unknown>).event)
        : undefined;

    let rawItems: unknown[] = [];
    if (Array.isArray(body)) {
      rawItems = body;
    } else if (body && typeof body === 'object') {
      const obj = body as Record<string, unknown>;
      if (Array.isArray(obj.events)) rawItems = obj.events;
      else if (Array.isArray(obj.passengers)) rawItems = obj.passengers;
      else rawItems = [obj];
    }

    if (rawItems.length === 0) {
      res.status(400).json({ error: 'No passenger event payload provided.' });
      return;
    }
    if (rawItems.length > 100) {
      res.status(400).json({ error: 'Batch size exceeds 100 events per request.' });
      return;
    }

    const accepted: string[] = [];
    const errors: string[] = [];
    for (const item of rawItems) {
      const result = buildSyncEventFromRaw(item, explicitTopAction, 'webhook');
      if (!result.ok) {
        errors.push(result.error);
        continue;
      }
      store.events.push(result.event);
      accepted.push(result.event.eventId);
    }

    if (accepted.length > 0) {
      store.lastWebhookAt = new Date().toISOString();
      persistStore();
    }

    res.status(accepted.length > 0 ? 202 : 400).json({
      acceptedCount: accepted.length,
      rejectedCount: errors.length,
      eventIds: accepted,
      errors,
      status: buildStatus(),
    });
  });

  // 2. Admin-protected Sync Status (never exposes secret values)
  app.get('/api/integrations/tastabit/status', requireAdmin, (_req: AuthedRequest, res: Response) => {
    res.json(buildStatus());
  });

  // 3. Admin-protected Sync Event Queue
  app.get('/api/integrations/tastabit/events', requireAdmin, (_req: AuthedRequest, res: Response) => {
    const events = [...store.events].reverse().slice(0, 120);
    res.json({ events, status: buildStatus() });
  });

  // 4. Admin-protected Acknowledge Applied / Failed Events
  app.post('/api/integrations/tastabit/events/ack', requireAdmin, (req: AuthedRequest, res: Response) => {
    const body = req.body as {
      appliedIds?: unknown;
      failed?: unknown;
    };
    const appliedSet = new Set(
      Array.isArray(body?.appliedIds)
        ? body.appliedIds.filter((x): x is string => typeof x === 'string')
        : []
    );
    const failedMap = new Map<string, string>();
    if (Array.isArray(body?.failed)) {
      for (const item of body.failed) {
        if (
          item &&
          typeof item === 'object' &&
          typeof (item as { eventId?: unknown }).eventId === 'string'
        ) {
          failedMap.set(
            (item as { eventId: string }).eventId,
            String((item as { error?: unknown }).error || 'Sync failed').slice(0, 240)
          );
        }
      }
    }

    const now = new Date().toISOString();
    let updated = 0;
    for (const ev of store.events) {
      if (appliedSet.has(ev.eventId)) {
        ev.status = 'applied';
        ev.appliedAt = now;
        ev.error = undefined;
        updated += 1;
      } else if (failedMap.has(ev.eventId)) {
        ev.status = 'failed';
        ev.error = failedMap.get(ev.eventId);
        updated += 1;
      }
    }

    if (updated > 0) persistStore();
    res.json({ updated, status: buildStatus() });
  });

  // 5. Admin-protected Pull Sync from configured acc.tastabit.com HTTPS API endpoint
  app.post('/api/integrations/tastabit/pull', requireAdmin, async (_req: AuthedRequest, res: Response) => {
    const urlCheck = resolveTastabitPullUrl();
    if (!urlCheck.ok) {
      res.status(503).json({ error: urlCheck.error });
      return;
    }
    const apiKey = (process.env.TASTABIT_API_KEY || '').trim();
    if (!apiKey) {
      res.status(503).json({ error: 'TASTABIT_API_KEY is not configured in server secrets.' });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(urlCheck.url.toString(), {
        method: 'GET',
        redirect: 'error',
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${apiKey}`,
          'x-api-key': apiKey,
        },
      });
      if (!response.ok) {
        res.status(502).json({
          error: `acc.tastabit.com API returned HTTP ${response.status}. Verify API URL and key.`,
        });
        return;
      }
      const rawJson = (await response.json()) as unknown;
      let items: unknown[] = [];
      if (Array.isArray(rawJson)) {
        items = rawJson;
      } else if (rawJson && typeof rawJson === 'object') {
        const obj = rawJson as Record<string, unknown>;
        if (Array.isArray(obj.passengers)) items = obj.passengers;
        else if (Array.isArray(obj.data)) items = obj.data;
        else if (Array.isArray(obj.items)) items = obj.items;
      }

      const nextSnapshot: Record<string, string> = {};
      let queuedUpserts = 0;
      let queuedDeletes = 0;
      const errors: string[] = [];

      for (const item of items.slice(0, 200)) {
        const built = buildSyncEventFromRaw(item, 'passenger.upsert', 'pull');
        if (!built.ok) {
          errors.push(built.error);
          continue;
        }
        const ev = built.event;
        const hash = hashEventPayload(ev);
        nextSnapshot[ev.candidateId] = hash;
        if (store.lastSnapshot[ev.candidateId] !== hash) {
          store.events.push(ev);
          queuedUpserts += 1;
        }
      }

      // Detect deletions compared to previous full API snapshot
      for (const prevId of Object.keys(store.lastSnapshot)) {
        if (!(prevId in nextSnapshot)) {
          store.events.push({
            eventId: `tb-del-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            action: 'delete',
            source: 'pull',
            receivedAt: new Date().toISOString(),
            externalId: prevId,
            candidateId: prevId,
            code: prevId.toUpperCase(),
            trackingCode: prevId.toUpperCase(),
            passengerName: prevId.toUpperCase(),
            country: 'QA',
            status: 'pending',
          });
          queuedDeletes += 1;
        }
      }

      store.lastSnapshot = nextSnapshot;
      store.lastPullAt = new Date().toISOString();
      store.lastPulledCount = items.length;
      persistStore();

      res.json({
        fetchedCount: items.length,
        queuedUpserts,
        queuedDeletes,
        errors: errors.slice(0, 10),
        status: buildStatus(),
      });
    } catch (err) {
      res.status(502).json({
        error:
          err instanceof Error && err.name === 'AbortError'
            ? 'Connection to acc.tastabit.com timed out after 10 seconds.'
            : 'Could not reach acc.tastabit.com API endpoint.',
      });
    } finally {
      clearTimeout(timer);
    }
  });

  // 6. Admin-protected Passport / ID OCR Auto-Fill (server-side Gemini Interactions API, store: false)
  app.post(
    '/api/admin/passport-ocr',
    express.json({ limit: '12mb' }),
    requireAdmin,
    async (req: AuthedRequest, res: Response) => {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Passport OCR service is not configured yet. Please check GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const body = req.body as { mimeType?: unknown; dataBase64?: unknown };
      const mimeType = typeof body?.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
      const rawBase64 = typeof body?.dataBase64 === 'string' ? body.dataBase64.trim() : '';

      if (!ALLOWED_OCR_MIMES.has(mimeType)) {
        res.status(400).json({ error: 'Please upload a JPG, PNG, WebP image or PDF passport scan.' });
        return;
      }
      if (!rawBase64 || rawBase64.length > MAX_OCR_BASE64_LENGTH) {
        res.status(400).json({ error: 'Passport file must be smaller than 8 MB.' });
        return;
      }

      const cleanBase64 = rawBase64.replace(/^data:[^;]+;base64,/, '');
      if (!/^[A-Za-z0-9+/=]+$/.test(cleanBase64.slice(0, 200))) {
        res.status(400).json({ error: 'Invalid uploaded file encoding.' });
        return;
      }

      try {
        const contentBlock =
          mimeType === 'application/pdf'
            ? { type: 'document' as const, mime_type: 'application/pdf', data: cleanBase64 }
            : { type: 'image' as const, mime_type: mimeType, data: cleanBase64 };

        const interactionPromise = ai.interactions.create({
          model: 'gemini-3.5-flash-lite',
          system_instruction:
            'Extract Bangladesh passport bio/MRZ fields as JSON. Combine given name + surname into fullName. Dates YYYY-MM-DD. Return "" for any field not clearly printed. Never guess.',
          input: [
            contentBlock,
            {
              type: 'text',
              text: 'Extract passport details JSON.',
            },
          ],
          generation_config: { thinking_level: 'minimal' },
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                fullName: { type: 'string' },
                passportNo: { type: 'string' },
                dateOfBirth: { type: 'string' },
                passportExpiryDate: { type: 'string' },
                nationality: { type: 'string' },
                gender: { type: 'string' },
                mobileNo: { type: 'string' },
                maritalStatus: { type: 'string' },
                education: { type: 'string' },
                religion: { type: 'string' },
              },
              required: [
                'fullName',
                'passportNo',
                'dateOfBirth',
                'passportExpiryDate',
                'nationality',
                'gender',
                'mobileNo',
                'maritalStatus',
                'education',
                'religion',
              ],
            },
          },
        });

        let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
        const timeoutPromise = new Promise<never>((_, reject) => {
          timeoutHandle = setTimeout(() => {
            reject(new Error('OCR_TIMEOUT'));
          }, 20_000);
        });

        const interaction = await Promise.race([interactionPromise, timeoutPromise]).finally(() => {
          if (timeoutHandle) clearTimeout(timeoutHandle);
        });

        const rawText = (interaction.output_text || '').trim();
        if (!rawText) {
          res.status(502).json({ error: 'Could not read text from this passport image. Please try a clearer photo.' });
          return;
        }

        const parsed = JSON.parse(rawText) as Record<string, unknown>;
        const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

        const rawName = str(parsed.fullName);
        const rawPassportNo = str(parsed.passportNo).toUpperCase().replace(/[^A-Z0-9]/g, '');
        const rawDob = str(parsed.dateOfBirth);
        const rawExpiry = str(parsed.passportExpiryDate);
        const rawNat = str(parsed.nationality);
        const rawGender = str(parsed.gender).toUpperCase();
        const rawMobile = str(parsed.mobileNo).replace(/[^+\d\s-]/g, '').trim();
        const rawMarital = str(parsed.maritalStatus);
        const rawEdu = str(parsed.education);
        const rawReligion = str(parsed.religion);

        const gender = rawGender === 'MALE' || rawGender === 'M' ? 'MALE' : rawGender === 'FEMALE' || rawGender === 'F' ? 'FEMALE' : '';
        const computedAge = computeAgeFromDob(rawDob);
        const expiryFormatted = formatReadableDate(rawExpiry);
        const expiryYear = extractYear(rawExpiry);

        const nationality = /banglad|bgd/i.test(rawNat) ? 'Bangladeshi' : rawNat ? toTitleCase(rawNat) : '';
        const nationalityAr = nationality === 'Bangladeshi' ? 'بنغلاديشية' : '';

        let maritalStatus = '';
        let maritalStatusAr = '';
        if (/married/i.test(rawMarital)) {
          maritalStatus = 'Married';
          maritalStatusAr = 'متزوجة';
        } else if (/single|unmarried/i.test(rawMarital)) {
          maritalStatus = 'Single';
          maritalStatusAr = 'عزباء';
        } else if (/divorc/i.test(rawMarital)) {
          maritalStatus = 'Divorced';
          maritalStatusAr = 'مطلقة';
        } else if (/widow/i.test(rawMarital)) {
          maritalStatus = 'Widowed';
          maritalStatusAr = 'أرملة';
        }

        const religion =
          /^muslim$|^islam$/i.test(rawReligion)
            ? 'Muslim'
            : rawReligion && /non-?muslim|hindu|christ|buddh/i.test(rawReligion)
              ? 'Non-Muslim'
              : '';

        const extracted = {
          name: rawName ? toTitleCase(rawName) : '',
          passportNo: rawPassportNo,
          dateOfBirth: rawDob,
          age: computedAge,
          passportExpiryDate: expiryFormatted,
          passportValidUntil: expiryYear,
          nationality,
          nationalityAr,
          gender,
          mobileNo: rawMobile,
          maritalStatus,
          maritalStatusAr,
          education: rawEdu,
          religion,
          englishLevel: 'NO' as const,
        };

        res.json({ extracted });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        if (message === 'OCR_TIMEOUT') {
          res.status(504).json({
            error: 'Passport scan timed out. Please upload a smaller, clearer crop of the passport bio page.',
          });
          return;
        }
        if (/403|PERMISSION_DENIED|API_KEY_INVALID/i.test(message)) {
          res.status(403).json({
            error: 'Gemini API key issue detected. Please check your key in Settings > Secrets.',
          });
          return;
        }
        if (/429|RESOURCE_EXHAUSTED/i.test(message)) {
          res.status(429).json({
            error: 'OCR quota limit reached momentarily. Please retry in a few seconds.',
          });
          return;
        }
        res.status(502).json({
          error: 'Could not scan passport right now. Please upload a clearer photo or fill manually.',
        });
      }
    }
  );

  // 7. Admin-protected Candidate Image Upload (works without Firebase Storage bucket!)
  app.post(
    '/api/admin/upload-media',
    express.json({ limit: '4mb' }),
    requireAdmin,
    async (req: AuthedRequest, res: Response) => {
      const body = req.body as {
        folder?: unknown;
        candidateCode?: unknown;
        mimeType?: unknown;
        dataBase64?: unknown;
      };
      const folder = body?.folder === 'fullbody' ? 'fullbody' : body?.folder === 'photos' ? 'photos' : '';
      const mimeType = typeof body?.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
      const ext = ALLOWED_MEDIA_EXT[mimeType];
      const rawBase64 = typeof body?.dataBase64 === 'string' ? body.dataBase64.trim() : '';
      const safeCode =
        String(body?.candidateCode || 'cand')
          .toLowerCase()
          .replace(/[^a-z0-9_-]/g, '-')
          .replace(/-+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 28) || 'cand';

      if (!folder || !ext) {
        res.status(400).json({ error: 'Please upload a valid JPG, PNG, or WebP image file.' });
        return;
      }
      const cleanBase64 = rawBase64.replace(/^data:[^;]+;base64,/, '');
      if (!cleanBase64 || cleanBase64.length > 2_800_000) {
        res.status(400).json({ error: 'Image must be smaller than 2 MB after compression.' });
        return;
      }

      const buf = Buffer.from(cleanBase64, 'base64');
      if (!matchesImageMagicBytes(buf, mimeType)) {
        res.status(400).json({ error: 'Uploaded file does not appear to be a valid image.' });
        return;
      }

      const rand = crypto.randomBytes(3).toString('hex');
      const mediaId = `${folder}-${safeCode}-${Date.now()}-${rand}`;
      const filename = `${mediaId}.${ext}`;
      const targetPath = path.resolve(UPLOADS_DIR, filename);
      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload destination.' });
        return;
      }

      try {
        if (!fs.existsSync(UPLOADS_DIR)) {
          fs.mkdirSync(UPLOADS_DIR, { recursive: true });
        }
        fs.writeFileSync(targetPath, buf);
      } catch {
        // Still proceed to Firestore persistence if local disk is read-only
      }

      if (mediaMemoryCache.size > 120) {
        const firstKey = mediaMemoryCache.keys().next().value;
        if (firstKey) mediaMemoryCache.delete(firstKey);
      }
      mediaMemoryCache.set(filename, { buf, mimeType });

      // Persist in Firestore so uploaded images survive server restarts & redeploys
      let persistedInFirestore = false;
      if (FIREBASE_CONFIG && cleanBase64.length <= 440_000) {
        const idToken = extractBearer(req);
        try {
          const dbId = FIREBASE_CONFIG.firestoreDatabaseId || '(default)';
          const docPath = `projects/${FIREBASE_CONFIG.projectId}/databases/${dbId}/documents/candidateMedia/${mediaId}`;
          const commitUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(FIREBASE_CONFIG.projectId)}/databases/${encodeURIComponent(dbId)}/documents:commit`;
          const fsRes = await fetch(commitUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify({
              writes: [
                {
                  update: {
                    name: docPath,
                    fields: {
                      mimeType: { stringValue: mimeType },
                      folder: { stringValue: folder },
                      dataBase64: { stringValue: cleanBase64 },
                    },
                  },
                  updateTransforms: [
                    { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
                  ],
                },
              ],
            }),
          });
          persistedInFirestore = fsRes.ok;
        } catch {
          persistedInFirestore = false;
        }
      }

      res.status(201).json({
        url: `/assets/media/${filename}`,
        persistedInFirestore,
      });
    }
  );

  // Serve uploaded candidate media (works identically in dev & production, zero CORS issues for PDF)
  app.get('/assets/media/:filename', async (req: Request, res: Response) => {
    const filename = String(req.params.filename || '').toLowerCase();
    if (!/^[a-z0-9_-]{4,80}\.(jpg|png|webp)$/.test(filename)) {
      res.status(404).end();
      return;
    }

    const sendImage = (buf: Buffer, mimeType: string) => {
      res.setHeader('Content-Type', mimeType);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Length', String(buf.length));
      res.end(buf);
    };

    const cached = mediaMemoryCache.get(filename);
    if (cached) {
      sendImage(cached.buf, cached.mimeType);
      return;
    }

    const dotIdx = filename.lastIndexOf('.');
    const mediaId = filename.slice(0, dotIdx);
    const ext = filename.slice(dotIdx + 1);
    const mimeType = EXT_TO_MIME[ext] || 'image/jpeg';

    const diskPath = path.resolve(UPLOADS_DIR, filename);
    if (diskPath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(diskPath)) {
      try {
        const buf = fs.readFileSync(diskPath);
        mediaMemoryCache.set(filename, { buf, mimeType });
        sendImage(buf, mimeType);
        return;
      } catch {
        // Fall through to Firestore lookup
      }
    }

    if (FIREBASE_CONFIG) {
      try {
        const dbId = FIREBASE_CONFIG.firestoreDatabaseId || '(default)';
        const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(FIREBASE_CONFIG.projectId)}/databases/${encodeURIComponent(dbId)}/documents/candidateMedia/${encodeURIComponent(mediaId)}`;
        const fsRes = await fetch(docUrl);
        if (fsRes.ok) {
          const docJson = (await fsRes.json()) as {
            fields?: {
              dataBase64?: { stringValue?: string };
              mimeType?: { stringValue?: string };
            };
          };
          const b64 = docJson.fields?.dataBase64?.stringValue || '';
          const storedMime = docJson.fields?.mimeType?.stringValue || mimeType;
          if (b64) {
            const buf = Buffer.from(b64, 'base64');
            mediaMemoryCache.set(filename, { buf, mimeType: storedMime });
            try {
              if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
              if (diskPath.startsWith(UPLOADS_DIR + path.sep)) fs.writeFileSync(diskPath, buf);
            } catch {
              // Ignore disk cache write errors
            }
            sendImage(buf, storedMime);
            return;
          }
        }
      } catch {
        // Fall through to 404
      }
    }

    res.status(404).end();
  });

  // 5b. Public read-only live pass-through from acc.tastabit.com (zero manual sync required)
  const LIVE_CACHE_TTL_MS = 2000;
  let liveCache: { at: number; fetchedAt: string; events: NormalizedTastabitEvent[] } | null = null;
  let liveInFlight: Promise<{ fetchedAt: string; events: NormalizedTastabitEvent[] }> | null = null;

  async function fetchLiveTastabitEvents(): Promise<{
    fetchedAt: string;
    events: NormalizedTastabitEvent[];
  }> {
    if (liveCache && Date.now() - liveCache.at < LIVE_CACHE_TTL_MS) {
      return { fetchedAt: liveCache.fetchedAt, events: liveCache.events };
    }
    if (liveInFlight) {
      return liveInFlight;
    }

    const urlCheck = resolveTastabitPullUrl();
    if (!urlCheck.ok) {
      throw Object.assign(new Error(urlCheck.error), { statusCode: 503 });
    }
    const apiKey = (process.env.TASTABIT_API_KEY || '').trim();
    if (!apiKey) {
      throw Object.assign(new Error('TASTABIT_API_KEY is not configured in server secrets.'), {
        statusCode: 503,
      });
    }

    liveInFlight = (async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10000);
      try {
        const response = await fetch(urlCheck.url.toString(), {
          method: 'GET',
          redirect: 'error',
          signal: controller.signal,
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${apiKey}`,
            'x-api-key': apiKey,
          },
        });
        if (!response.ok) {
          throw Object.assign(
            new Error(`acc.tastabit.com API returned HTTP ${response.status}.`),
            { statusCode: 502 }
          );
        }
        const rawJson = (await response.json()) as unknown;
        let items: unknown[] = [];
        if (Array.isArray(rawJson)) {
          items = rawJson;
        } else if (rawJson && typeof rawJson === 'object') {
          const obj = rawJson as Record<string, unknown>;
          if (Array.isArray(obj.passengers)) items = obj.passengers;
          else if (Array.isArray(obj.data)) items = obj.data;
          else if (Array.isArray(obj.items)) items = obj.items;
        }

        const events: NormalizedTastabitEvent[] = [];
        for (const item of items.slice(0, 200)) {
          const built = buildSyncEventFromRaw(item, 'passenger.upsert', 'pull');
          if (built.ok) {
            events.push(built.event);
          }
        }
        const fetchedAt = new Date().toISOString();
        liveCache = { at: Date.now(), fetchedAt, events };
        return { fetchedAt, events };
      } finally {
        clearTimeout(timer);
        liveInFlight = null;
      }
    })();

    return liveInFlight;
  }

  app.get('/api/live/candidates', async (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    try {
      const { fetchedAt, events } = await fetchLiveTastabitEvents();
      const candidates = events
        .map((ev) => ev.candidate)
        .filter(
          (c): c is NonNullable<typeof c> => c !== undefined && c !== null && c.published === true
        );
      res.json({
        ok: true,
        source: 'acc.tastabit.com',
        fetchedAt,
        count: candidates.length,
        candidates,
      });
    } catch (err) {
      const statusCode =
        err && typeof err === 'object' && 'statusCode' in err && typeof err.statusCode === 'number'
          ? err.statusCode
          : 502;
      res.status(statusCode).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Could not load live candidates.',
      });
    }
  });

  app.get('/api/live/track/:code', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    const rawCode = String(req.params.code || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '');
    if (rawCode.length < 2) {
      res.status(400).json({ ok: false, error: 'Invalid tracking code.' });
      return;
    }
    try {
      const { fetchedAt, events } = await fetchLiveTastabitEvents();
      const match = events.find((ev) => {
        const tc = (ev.deployment?.trackingCode || '').trim().toUpperCase();
        const cc = (ev.deployment?.candidateCode || '').trim().toUpperCase();
        const ec = (ev.code || '').trim().toUpperCase();
        return tc === rawCode || cc === rawCode || ec === rawCode;
      });
      if (!match?.deployment) {
        res.status(404).json({ ok: false, error: 'Tracking code not found.' });
        return;
      }
      res.json({
        ok: true,
        source: 'acc.tastabit.com',
        fetchedAt,
        deployment: match.deployment,
      });
    } catch (err) {
      const statusCode =
        err && typeof err === 'object' && 'statusCode' in err && typeof err.statusCode === 'number'
          ? err.statusCode
          : 502;
      res.status(statusCode).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Could not load live tracking record.',
      });
    }
  });

  // Same-origin CORS-safe image proxy for PDF generation & WhatsApp PDF share
  app.get('/api/live/media', async (req: Request, res: Response) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    if (!rawUrl || rawUrl.length > 800 || rawUrl.includes('..')) {
      res.status(400).json({ error: 'Invalid media URL.' });
      return;
    }
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      res.status(400).json({ error: 'Malformed media URL.' });
      return;
    }
    const allowedHosts = new Set(['acc.tastabit.com', 'staging.tastabit.com']);
    if (
      parsed.protocol !== 'https:' ||
      !allowedHosts.has(parsed.hostname.toLowerCase()) ||
      !parsed.pathname.startsWith('/uploads/')
    ) {
      res.status(403).json({ error: 'Media host or path not allowed.' });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const upstream = await fetch(parsed.toString(), {
        method: 'GET',
        redirect: 'error',
        signal: controller.signal,
      });
      if (!upstream.ok) {
        res.status(502).end();
        return;
      }
      const ct = (upstream.headers.get('content-type') || '').toLowerCase();
      if (!ct.startsWith('image/')) {
        res.status(415).end();
        return;
      }
      const arr = await upstream.arrayBuffer();
      const buf = Buffer.from(arr);
      if (buf.length > 8 * 1024 * 1024) {
        res.status(413).end();
        return;
      }
      res.setHeader('Content-Type', ct);
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.end(buf);
    } catch {
      res.status(502).end();
    } finally {
      clearTimeout(timer);
    }
  });

  // Registered Visitor / Client ID Registry (persists in ./data/clients.json; mirrored to Firestore `inquiries`)
  interface StoredClientInternal {
    clientId: string;
    name: string;
    email: string;
    phone: string;
    countryCode: string;
    countryName: string;
    city: string;
    ipAddress: string;
    selectedDesk: string;
    timezone: string;
    shortlistedCodes: string[];
    sessionTokenHash: string;
    createdAt: string;
    lastActiveAt: string;
  }

  const CLIENTS_FILE = path.resolve(process.cwd(), 'data', 'clients.json');
  let clientsStore: StoredClientInternal[] = [];
  try {
    if (fs.existsSync(CLIENTS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(CLIENTS_FILE, 'utf8'));
      if (Array.isArray(parsed)) clientsStore = parsed;
    }
  } catch {
    clientsStore = [];
  }

  function persistClientsStore(): void {
    try {
      const dir = path.dirname(CLIENTS_FILE);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(CLIENTS_FILE, JSON.stringify(clientsStore, null, 2), 'utf8');
    } catch {
      // Non-fatal in read-only filesystem; in-memory store stays active
    }
  }

  function hashToken(raw: string): string {
    return crypto.createHash('sha256').update(raw).digest('hex');
  }

  function countryNameFromCode(code: string): string {
    const clean = code.trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(clean)) return '';
    try {
      const dn = new Intl.DisplayNames(['en'], { type: 'region' });
      return dn.of(clean) || clean;
    } catch {
      return clean;
    }
  }

  function isPrivateOrLocalIp(ip: string): boolean {
    const clean = ip.replace(/^::ffff:/, '').trim();
    if (!clean || clean === '127.0.0.1' || clean === '::1' || clean === 'localhost') return true;
    if (clean.startsWith('10.') || clean.startsWith('192.168.') || clean.startsWith('169.254.')) {
      return true;
    }
    if (/^172\.(1[6-9]|2\d|3[01])\./.test(clean)) return true;
    return false;
  }

  async function detectClientGeo(
    req: Request,
    fallbackDesk: string
  ): Promise<{ ipAddress: string; countryCode: string; countryName: string; city: string }> {
    const cfIp = String(req.headers['cf-connecting-ip'] || '').trim();
    const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    const ipAddress = cfIp || fwd || String(req.socket?.remoteAddress || '').trim();

    const headerCountry = String(
      req.headers['cf-ipcountry'] ||
        req.headers['x-vercel-ip-country'] ||
        req.headers['x-country-code'] ||
        req.headers['x-geo-country'] ||
        ''
    )
      .trim()
      .toUpperCase();

    if (/^[A-Z]{2}$/.test(headerCountry) && headerCountry !== 'XX' && headerCountry !== 'T1') {
      return {
        ipAddress,
        countryCode: headerCountry,
        countryName: countryNameFromCode(headerCountry),
        city: String(req.headers['cf-ipcity'] || req.headers['x-vercel-ip-city'] || '').trim(),
      };
    }

    if (ipAddress && !isPrivateOrLocalIp(ipAddress)) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3000);
      try {
        const geoRes = await fetch(`https://ipwho.is/${encodeURIComponent(ipAddress.replace(/^::ffff:/, ''))}`, {
          signal: controller.signal,
        });
        if (geoRes.ok) {
          const geo = (await geoRes.json()) as {
            success?: boolean;
            country_code?: string;
            country?: string;
            city?: string;
          };
          if (geo?.success && geo.country_code) {
            const cc = geo.country_code.toUpperCase();
            return {
              ipAddress,
              countryCode: cc,
              countryName: geo.country || countryNameFromCode(cc),
              city: String(geo.city || '').trim(),
            };
          }
        }
      } catch {
        // Fallback below
      } finally {
        clearTimeout(timer);
      }
    }

    const deskCode = /^[A-Z]{2}$/.test(fallbackDesk) ? fallbackDesk : 'QA';
    return {
      ipAddress,
      countryCode: deskCode,
      countryName: countryNameFromCode(deskCode) || deskCode,
      city: '',
    };
  }

  function publicClientView(c: StoredClientInternal) {
    return {
      clientId: c.clientId,
      name: c.name,
      email: c.email,
      phone: c.phone,
      countryCode: c.countryCode,
      countryName: c.countryName,
      city: c.city,
      selectedDesk: c.selectedDesk,
      timezone: c.timezone,
      shortlistedCodes: c.shortlistedCodes,
      createdAt: c.createdAt,
      lastActiveAt: c.lastActiveAt,
    };
  }

  app.post('/api/clients/register', async (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const name = String(body.name || '').trim().slice(0, 120);
    const email = String(body.email || '').trim().toLowerCase().slice(0, 160);
    const phone = String(body.phone || '').trim().slice(0, 32);
    const selectedDesk = String(body.selectedDesk || 'QA').trim().toUpperCase().slice(0, 8);
    const timezone = String(body.timezone || '').trim().slice(0, 64);
    const rawBag = Array.isArray(body.shortlistedCodes) ? body.shortlistedCodes : [];
    const shortlistedCodes = Array.from(
      new Set(
        rawBag
          .filter((x): x is string => typeof x === 'string')
          .map((x) => x.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32))
          .filter(Boolean)
      )
    ).slice(0, 50);

    if (name.length < 2) {
      res.status(400).json({ ok: false, error: 'Please enter your full name.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
      return;
    }
    if (phone.replace(/\D/g, '').length < 7) {
      res.status(400).json({ ok: false, error: 'Please enter a valid phone or WhatsApp number.' });
      return;
    }

    const geo = await detectClientGeo(req, selectedDesk);
    const now = new Date().toISOString();
    const sessionToken = crypto.randomBytes(24).toString('hex');
    const tokenHash = hashToken(sessionToken);

    let existing = clientsStore.find((c) => c.email === email);
    if (existing) {
      existing.name = name;
      existing.phone = phone;
      existing.countryCode = geo.countryCode;
      existing.countryName = geo.countryName;
      existing.city = geo.city || existing.city;
      existing.ipAddress = geo.ipAddress;
      existing.selectedDesk = selectedDesk;
      if (timezone) existing.timezone = timezone;
      existing.shortlistedCodes = Array.from(
        new Set([...existing.shortlistedCodes, ...shortlistedCodes])
      ).slice(0, 50);
      existing.sessionTokenHash = tokenHash;
      existing.lastActiveAt = now;
    } else {
      const clientId = `CLT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      existing = {
        clientId,
        name,
        email,
        phone,
        countryCode: geo.countryCode,
        countryName: geo.countryName,
        city: geo.city,
        ipAddress: geo.ipAddress,
        selectedDesk,
        timezone,
        shortlistedCodes,
        sessionTokenHash: tokenHash,
        createdAt: now,
        lastActiveAt: now,
      };
      clientsStore.unshift(existing);
      if (clientsStore.length > 2000) clientsStore = clientsStore.slice(0, 2000);
    }

    persistClientsStore();
    res.status(201).json({
      ok: true,
      sessionToken,
      client: publicClientView(existing),
    });
  });

  app.post('/api/clients/bag', (req: Request, res: Response) => {
    const token = String(req.headers['x-client-token'] || '').trim();
    if (!token || token.length < 16) {
      res.status(401).json({ ok: false, error: 'Missing client token.' });
      return;
    }
    const providedBuf = Buffer.from(hashToken(token), 'hex');
    const client = clientsStore.find((c) => {
      if (!c.sessionTokenHash) return false;
      const storedBuf = Buffer.from(c.sessionTokenHash, 'hex');
      if (storedBuf.length !== providedBuf.length) return false;
      return crypto.timingSafeEqual(storedBuf, providedBuf);
    });
    if (!client) {
      res.status(401).json({ ok: false, error: 'Invalid client session.' });
      return;
    }
    const rawBag = Array.isArray(req.body?.shortlistedCodes) ? req.body.shortlistedCodes : [];
    client.shortlistedCodes = Array.from(
      new Set(
        rawBag
          .filter((x: unknown): x is string => typeof x === 'string')
          .map((x: string) => x.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32))
          .filter(Boolean)
      )
    ).slice(0, 50);
    client.lastActiveAt = new Date().toISOString();
    persistClientsStore();
    res.json({ ok: true, shortlistedCodes: client.shortlistedCodes });
  });

  app.get('/api/admin/clients', requireAdmin, (_req: AuthedRequest, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    const sorted = [...clientsStore]
      .sort((a, b) => new Date(b.lastActiveAt).getTime() - new Date(a.lastActiveAt).getTime())
      .map(publicClientView);
    res.json({ ok: true, clients: sorted });
  });

  app.delete('/api/admin/clients/:clientId', requireAdmin, (req: AuthedRequest, res: Response) => {
    const id = String(req.params.clientId || '').trim().toUpperCase();
    const before = clientsStore.length;
    clientsStore = clientsStore.filter((c) => c.clientId.toUpperCase() !== id);
    if (clientsStore.length !== before) {
      persistClientsStore();
    }
    res.json({ ok: true, deleted: before - clientsStore.length });
  });

  // Unknown API route returns JSON 404 instead of SPA HTML
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  // Mount Vite middleware in dev, static dist/ in production
  if (process.env.NODE_ENV !== 'production') {
    const hmrEnabled = process.env.DISABLE_HMR === 'false';
    if (!hmrEnabled) {
      // Prevent @vite/client from opening failing HMR WebSockets in sandboxed proxies
      // while keeping CSS injection (updateStyle / removeStyle) working cleanly.
      app.get('/@vite/client', (_req: Request, res: Response) => {
        res.type('application/javascript').send(`
const sheets = new Map();
export function updateStyle(id, content) {
  let style = sheets.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    document.head.appendChild(style);
    sheets.set(id, style);
  }
  style.textContent = content;
}
export function removeStyle(id) {
  const style = sheets.get(id);
  if (style) {
    document.head.removeChild(style);
    sheets.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) { return url; }
export class ErrorOverlay {}
`);
      });
    }

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrEnabled,
        ws: hmrEnabled ? undefined : false,
        watch: hmrEnabled ? {} : null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const MIME_TYPES: Record<string, string> = {
      '.js': 'application/javascript; charset=utf-8',
      '.mjs': 'application/javascript; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.html': 'text/html; charset=utf-8',
      '.json': 'application/json; charset=utf-8',
      '.svg': 'image/svg+xml',
      '.xml': 'application/xml; charset=utf-8',
      '.txt': 'text/plain; charset=utf-8',
    };
    const gzipCache = new Map<string, { mtimeMs: number; buf: Buffer; cacheControl: string }>();

    const getCacheHeader = (filePath: string): string => {
      if (
        filePath.includes(`${path.sep}assets${path.sep}aistudio${path.sep}`) ||
        filePath.includes(`${path.sep}src${path.sep}assets${path.sep}`)
      ) {
        return 'public, max-age=604800, stale-while-revalidate=86400';
      }
      if (
        filePath.includes(`${path.sep}assets${path.sep}`) &&
        /\.[a-zA-Z0-9_-]{8,}\.(js|css|jpg|png|webp|svg|woff2)$/.test(filePath)
      ) {
        return 'public, max-age=31536000, immutable';
      }
      if (filePath.endsWith('index.html')) {
        return 'no-cache';
      }
      return 'public, max-age=3600';
    };

    const tryServeGzip = (req: Request, res: Response, filePath: string): boolean => {
      if (!String(req.header('accept-encoding') || '').includes('gzip')) return false;
      const resolved = path.resolve(filePath);
      if (!resolved.startsWith(distDir + path.sep) && resolved !== path.join(distDir, 'index.html')) {
        return false;
      }
      const ext = path.extname(resolved).toLowerCase();
      const contentType = MIME_TYPES[ext];
      if (!contentType) return false;
      try {
        const stat = fs.statSync(resolved);
        if (!stat.isFile() || stat.size < 1024) return false;
        let entry = gzipCache.get(resolved);
        if (!entry || entry.mtimeMs !== stat.mtimeMs) {
          entry = {
            mtimeMs: stat.mtimeMs,
            buf: zlib.gzipSync(fs.readFileSync(resolved), { level: 6 }),
            cacheControl: getCacheHeader(resolved),
          };
          gzipCache.set(resolved, entry);
        }
        res.setHeader('Content-Type', contentType);
        res.setHeader('Content-Encoding', 'gzip');
        res.setHeader('Vary', 'Accept-Encoding');
        res.setHeader('Cache-Control', entry.cacheControl);
        res.setHeader('Content-Length', String(entry.buf.length));
        res.end(entry.buf);
        return true;
      } catch {
        return false;
      }
    };

    const escapeHtmlAttr = (val: string): string =>
      val
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    const COUNTRY_META: Record<string, { name: string; ar: string }> = {
      KW: { name: 'Kuwait', ar: 'الكويت' },
      QA: { name: 'Qatar', ar: 'قطر' },
      SA: { name: 'Saudi Arabia', ar: 'السعودية' },
      JO: { name: 'Jordan', ar: 'الأردن' },
    };

    const STAGE_LABELS: Record<string, string> = {
      cv_selected: 'CV Selected',
      medical_cleared: 'Medical Cleared',
      visa_processing: 'Visa Processing',
      ticket_confirmed: 'Ticket Confirmed',
      departed: 'Departed',
    };

    const DEFAULT_OG_IMAGE =
      'https://safetracktravels.com/assets/aistudio/SAFE_TRACK_LOGO_0ac1a395.jpg';

    let baseIndexCache: { mtimeMs: number; html: string } | null = null;
    const loadBaseIndexHtml = (indexFile: string): string => {
      const stat = fs.statSync(indexFile);
      if (!baseIndexCache || baseIndexCache.mtimeMs !== stat.mtimeMs) {
        baseIndexCache = {
          mtimeMs: stat.mtimeMs,
          html: fs.readFileSync(indexFile, 'utf8'),
        };
      }
      return baseIndexCache.html;
    };

    const replaceMetaTag = (html: string, pattern: RegExp, replacement: string): string =>
      pattern.test(html) ? html.replace(pattern, replacement) : html;

    const renderDynamicIndexHtml = async (req: Request, indexFile: string): Promise<string> => {
      let html = loadBaseIndexHtml(indexFile);
      const rawView = String(req.query.view || 'home').trim().toLowerCase();
      const rawCountry = String(req.query.country || '').trim().toUpperCase();
      const rawLang = String(req.query.lang || '').trim().toLowerCase();
      const isArLang = rawLang === 'ar';
      const isBnLang = rawLang === 'bn';
      const langParamSuffix = rawLang === 'ar' || rawLang === 'en' || rawLang === 'bn' ? `&lang=${rawLang}` : '';
      const countryInfo = COUNTRY_META[rawCountry] || null;
      const rawCv = String(req.query.cv || '')
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, '');
      const rawCode = String(req.query.code || '')
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, '');

      if (isArLang) {
        html = html.replace(/<html\s+lang="[^"]*"\s+dir="[^"]*">/i, '<html lang="ar" dir="rtl">');
      } else if (isBnLang) {
        html = html.replace(/<html\s+lang="[^"]*"\s+dir="[^"]*">/i, '<html lang="bn" dir="ltr">');
      }

      let title = '';
      let description = '';
      let canonical = 'https://safetracktravels.com/';
      let ogImage = DEFAULT_OG_IMAGE;
      let robots = 'index, follow, max-image-preview:large, max-snippet:-1';

      if (rawView === 'admin') {
        title = 'Staff Admin | Safe Track Travels';
        description = 'Authorized staff administration portal for Safe Track Travels.';
        canonical = 'https://safetracktravels.com/?view=admin';
        robots = 'noindex, nofollow';
      } else if (rawView === 'cvs') {
        const cCode = countryInfo ? rawCountry : 'KW';
        const cMeta = COUNTRY_META[cCode];
        canonical = `https://safetracktravels.com/?view=cvs&country=${cCode}`;

        try {
          const { events } = await fetchLiveTastabitEvents();
          const published = events
            .map((ev) => ev.candidate)
            .filter((c): c is NonNullable<typeof c> => c !== undefined && c !== null && c.published === true);

          if (rawCv) {
            const match = published.find((c) => c.code.toUpperCase() === rawCv);
            if (match) {
              const mc = COUNTRY_META[match.country] || cMeta;
              title = `${match.name} (${match.code}) — ${match.role} for ${mc.name} | Safe Track Travels`;
              description = `Verified ${match.experienceLevel} Bangladeshi ${match.role} (${match.age} yrs, ${match.religion}, Arabic: ${match.arabicLevel || 'YES'}) for ${mc.name} (${mc.ar}). View full CV, intro video and download PDF.`;
              canonical = `https://safetracktravels.com/?view=cvs&country=${match.country}&cv=${encodeURIComponent(match.code)}`;
              if (match.photoUrl && match.photoUrl.startsWith('https://acc.tastabit.com/uploads/')) {
                ogImage = `https://safetracktravels.com/api/live/media?url=${encodeURIComponent(match.photoUrl)}`;
              }
            }
          }

          if (!title) {
            const countForCountry = published.filter((c) => c.country === cCode).length;
            canonical = `https://safetracktravels.com/?view=cvs&country=${cCode}${langParamSuffix}`;
            if (isArLang) {
              title =
                countForCountry > 0
                  ? `السير الذاتية المتاحة لـ ${cMeta.ar} — ${countForCountry} ملف موثق | سيف تراك ترافلز`
                  : `السير الذاتية المتاحة لـ ${cMeta.ar} — ملفات موثقة | سيف تراك ترافلز`;
              description =
                countForCountry > 0
                  ? `تصفح ${countForCountry} سيرة ذاتية موثقة لعاملات منزلية من بنغلاديش لـ ${cMeta.ar} مع الفحص الطبي (جامكا)، صور الجواز، ومقاطع الفيديو التعريفية.`
                  : `تصفح السير الذاتية الموثقة لعاملات منزلية من بنغلاديش لـ ${cMeta.ar} مع الفحص الطبي (جامكا)، صور الجواز، ومقاطع الفيديو التعريفية.`;
            } else {
              const profileLabel =
                countForCountry === 1 ? '1 Verified Profile' : `${countForCountry} Verified Profiles`;
              title =
                countForCountry > 0
                  ? `Available CVs for ${cMeta.name} (${cMeta.ar}) — ${profileLabel} | Safe Track Travels`
                  : `Available CVs for ${cMeta.name} (${cMeta.ar}) - Verified Profiles | Safe Track Travels`;
              description =
                countForCountry > 0
                  ? `Browse ${countForCountry} live verified Bangladeshi housemaid and domestic worker CVs for ${cMeta.name} (${cMeta.ar}). GAMCA-cleared profiles with passport photos, intro videos and instant PDF download.`
                  : `Browse live verified Bangladeshi housemaid and domestic worker CVs for ${cMeta.name} (${cMeta.ar}). GAMCA-cleared profiles with passport photos, intro videos and instant PDF download.`;
            }
          }
        } catch {
          canonical = `https://safetracktravels.com/?view=cvs&country=${cCode}${langParamSuffix}`;
          if (isArLang) {
            title = `السير الذاتية المتاحة لـ ${cMeta.ar} | سيف تراك ترافلز`;
            description = `تصفح السير الذاتية الموثقة لعاملات منزلية من بنغلاديش لـ ${cMeta.ar} مع صور الجواز ومقاطع الفيديو التعريفية.`;
          } else {
            title = `Available CVs for ${cMeta.name} (${cMeta.ar}) | Safe Track Travels`;
            description = `Browse live verified Bangladeshi housemaid and domestic worker CVs for ${cMeta.name} (${cMeta.ar}). GAMCA-cleared profiles with intro videos and PDF download.`;
          }
        }
      } else if (rawView === 'services') {
        title = 'Services and 5-Step Recruitment Process | Safe Track Travels';
        description =
          'Licensed domestic staffing services from Bangladesh (RL-0819): housemaids, nannies, cooks, elderly caregivers, GAMCA medical, BMET approval and deployment for Kuwait, Qatar, Saudi Arabia and Jordan.';
        canonical = 'https://safetracktravels.com/?view=services';
      } else if (rawView === 'about') {
        title = 'About Safe Track Travels and GCC Offices (RL-0819) | Dhaka HQ';
        description =
          'Learn about Safe Track Travels (Al Hasib Overseas · RL-0819 Associate Desk), our Dhaka headquarters at 32 Nayapaltan, screening standards and partner desks across Kuwait, Qatar, Saudi Arabia and Jordan.';
        canonical = 'https://safetracktravels.com/?view=about';
      } else if (rawView === 'track') {
        canonical = rawCode
          ? `https://safetracktravels.com/?view=track&code=${encodeURIComponent(rawCode)}`
          : 'https://safetracktravels.com/?view=track';
        if (rawCode) {
          try {
            const { events } = await fetchLiveTastabitEvents();
            const hit = events.find(
              (ev) =>
                (ev.deployment?.trackingCode || '').toUpperCase() === rawCode ||
                (ev.code || '').toUpperCase() === rawCode
            );
            if (hit?.deployment) {
              const stLabel = STAGE_LABELS[hit.deployment.currentStage] || hit.deployment.currentStage;
              title = `Track ${hit.deployment.trackingCode} — ${stLabel} | Safe Track Travels`;
              description = `Live visa and deployment status for reference ${hit.deployment.trackingCode}: ${stLabel}. ${hit.deployment.noteEn || ''}`.trim();
            }
          } catch {
            // Fall through to generic tracker meta
          }
        }
        if (!title) {
          title = 'Track Visa and Deployment Status | Safe Track Travels';
          description =
            'Check live visa processing, medical clearance, BMET approval, and flight ticket status using your Safe Track Travels tracking code (e.g. TB-77).';
        }
      } else if (rawView === 'contact') {
        title = 'Contact and FAQ — Safe Track Travels (RL-0819) | Dhaka HQ';
        description =
          'Contact Safe Track Travels for domestic worker hiring, B2B agency partnerships, or candidate applications. Call/WhatsApp +8801819467954 or email info@safetracktravels.com.';
        canonical = 'https://safetracktravels.com/?view=contact';
      } else if (countryInfo) {
        canonical = `https://safetracktravels.com/?country=${rawCountry}${langParamSuffix}`;
        if (isArLang) {
          title = `سيف تراك ترافلز | استقدام عاملات منزلية من بنغلاديش إلى ${countryInfo.ar}`;
          description = `مكتب سيف تراك ترافلز لاستقدام العاملات المنزلية ومربيات الأطفال والطباخات من بنغلاديش إلى ${countryInfo.ar}. سير ذاتية موثقة وفيديو تعريفي وتتبع مباشر للتأشيرة.`;
        } else {
          title = `Safe Track Travels | ${countryInfo.name} (${countryInfo.ar}) Domestic Staffing Desk`;
          description = `Verified Bangladeshi housemaids, nannies, cooks and caregivers for ${countryInfo.name} (${countryInfo.ar}). Live CVs, intro videos, GAMCA medical and visa tracking. سيف تراك ترافلز.`;
        }
      }

      if (title) {
        const safeTitle = escapeHtmlAttr(title);
        html = replaceMetaTag(html, /<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
        html = replaceMetaTag(
          html,
          /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
          `<meta property="og:title" content="${safeTitle}" />`
        );
        html = replaceMetaTag(
          html,
          /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
          `<meta name="twitter:title" content="${safeTitle}" />`
        );
      }
      if (description) {
        const safeDesc = escapeHtmlAttr(description);
        html = replaceMetaTag(
          html,
          /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
          `<meta name="description" content="${safeDesc}" />`
        );
        html = replaceMetaTag(
          html,
          /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
          `<meta property="og:description" content="${safeDesc}" />`
        );
        html = replaceMetaTag(
          html,
          /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
          `<meta name="twitter:description" content="${safeDesc}" />`
        );
      }
      if (canonical) {
        const safeCanon = escapeHtmlAttr(canonical);
        html = replaceMetaTag(
          html,
          /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
          `<link rel="canonical" href="${safeCanon}" />`
        );
        html = replaceMetaTag(
          html,
          /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
          `<meta property="og:url" content="${safeCanon}" />`
        );
      }
      if (ogImage) {
        const safeImg = escapeHtmlAttr(ogImage);
        html = replaceMetaTag(
          html,
          /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
          `<meta property="og:image" content="${safeImg}" />`
        );
        html = replaceMetaTag(
          html,
          /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
          `<meta name="twitter:image" content="${safeImg}" />`
        );
      }
      html = replaceMetaTag(
        html,
        /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
        `<meta name="robots" content="${escapeHtmlAttr(robots)}" />`
      );
      return html;
    };

    const sendDynamicHtml = async (req: Request, res: Response, indexFile: string): Promise<void> => {
      try {
        const html = await renderDynamicIndexHtml(req, indexFile);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        if (String(req.header('accept-encoding') || '').includes('gzip')) {
          const gz = zlib.gzipSync(Buffer.from(html, 'utf8'), { level: 6 });
          res.setHeader('Content-Encoding', 'gzip');
          res.setHeader('Vary', 'Accept-Encoding');
          res.setHeader('Content-Length', String(gz.length));
          res.end(gz);
          return;
        }
        res.send(html);
      } catch {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(indexFile);
      }
    };

    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.method !== 'GET') {
        next();
        return;
      }
      const safeRel = path.normalize(req.path).replace(/^(\.\.(\/|\\|$))+/, '');
      if (safeRel === '/' || safeRel === '\\' || safeRel === `${path.sep}index.html` || safeRel === '/index.html') {
        next();
        return;
      }
      const candidate = path.join(distDir, safeRel);
      if (tryServeGzip(req, res, candidate)) return;
      next();
    });

    app.use(
      express.static(distDir, {
        index: false,
        etag: true,
        lastModified: true,
        setHeaders(res, filePath) {
          res.setHeader('Cache-Control', getCacheHeader(filePath));
        },
      })
    );

    app.get('*', (req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      void sendDynamicHtml(req, res, indexFile);
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Safe Track Travels server listening on http://${HOST}:${PORT}`);
  });
}

void startServer();
