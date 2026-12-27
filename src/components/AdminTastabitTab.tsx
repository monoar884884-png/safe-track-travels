import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileJson,
  FileSpreadsheet,
  Link2,
  Loader2,
  MessageCircle,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import type { LangCode } from '../data/siteData';
import { auth } from '../lib/firebase';
import {
  deleteCandidateDoc,
  deleteDeploymentDoc,
  saveCandidate,
  saveDeployment,
  type StoredCandidate,
  type StoredDeployment,
} from '../lib/firestoreService';
import {
  buildSyncEventFromRaw,
  type NormalizedTastabitEvent,
  type TastabitSyncStatus,
} from '../lib/tastabitSync';

interface AdminTastabitTabProps {
  lang: LangCode;
  candidates: StoredCandidate[];
  deployments: StoredDeployment[];
  onReload: () => Promise<void>;
  onNotice: (msg: string) => void;
  onError: (msg: string) => void;
}

const SAMPLE_PAYLOAD_UPSERT = JSON.stringify(
  {
    event: 'passenger.upsert',
    data: {
      cv_code: 'ST-QA-205',
      name: 'Nasrin Akter',
      country: 'QA',
      role: 'Housemaid',
      age: 29,
      religion: 'Muslim',
      experience_years: '3 Years',
      passport_no: 'A12345678',
      passport_expiry: '2030-05-12',
      photo_url: 'https://acc.tastabit.com/uploads/nasrin-portrait.jpg',
      full_body_photo_url: 'https://acc.tastabit.com/uploads/nasrin-fullbody.jpg',
      video_url: 'https://acc.tastabit.com/uploads/nasrin-intro.mp4',
      stage: 'medical_cleared',
      medical_date: '2026-12-20',
      skills: ['Deep Cleaning', 'Laundry & Ironing', 'Arabic Cooking'],
      languages: ['Bengali', 'Arabic (Conversational)'],
    },
  },
  null,
  2
);

const SAMPLE_PAYLOAD_STAGE = JSON.stringify(
  {
    event: 'passenger.stage_updated',
    data: {
      cv_code: 'ST-QA-205',
      tracking_code: 'ST-QA-205',
      name: 'Nasrin Akter',
      country: 'QA',
      stage: 'visa_processing',
      visa_date: '2026-12-24',
      note_en: 'Visa submitted to embassy desk.',
      note_bn: 'ভিসা অ্যাম্বাসিতে জমা দেওয়া হয়েছে।',
    },
  },
  null,
  2
);

const SAMPLE_PAYLOAD_DELETE = JSON.stringify(
  {
    event: 'passenger.deleted',
    data: {
      cv_code: 'ST-QA-205',
      tracking_code: 'ST-QA-205',
    },
  },
  null,
  2
);

const SAMPLE_CSV_CONTENT = [
  'cv_code,name,country,role,age,religion,experience_years,passport_no,passport_expiry,stage,action,photo_url,full_body_photo_url,video_url,skills,languages',
  'ST-QA-205,Nasrin Akter,QA,Housemaid,29,Muslim,3 Years,A12345678,2030-05-12,medical_cleared,upsert,,,,"Deep Cleaning; Laundry & Ironing","Bengali; Arabic (Basic)"',
  'ST-SA-206,Jannat Begum,SA,Nanny & Babysitter,27,Muslim,2 Years,A87654321,2031-02-18,visa_processing,upsert,,,,"Childcare; Cooking","Bengali; English"',
  'ST-QA-999,Old Entry,QA,Housemaid,30,Muslim,1 Year,,,cv_selected,delete,,,,,',
].join('\n');

/**
 * Pure RFC-4180 CSV parser (handles UTF-8 BOM, quoted values with commas, CRLF/LF).
 * Converts spreadsheet rows into normalized objects so non-technical staff can upload
 * Excel/Google Sheets exports directly without touching JSON or code.
 */
function parseCsvToObjects(text: string): Record<string, string>[] {
  const clean = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    const next = clean[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && next === '\n') i += 1;
      row.push(cell.trim());
      if (row.some((v) => v.length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((v) => v.length > 0)) rows.push(row);

  if (rows.length < 2) return [];

  const headers = rows[0].map((h) =>
    h
      .trim()
      .toLowerCase()
      .replace(/[\s-]+/g, '_')
  );

  // Friendly aliases for Bengali / Excel headers commonly seen in travel agency sheets
  const aliasMap: Record<string, string> = {
    'নাম': 'name',
    'পাসপোর্ট': 'passport_no',
    'পাসপোর্ট_নম্বর': 'passport_no',
    'দেশ': 'country',
    'কাজ': 'role',
    'বয়স': 'age',
    'ধর্ম': 'religion',
    'অভিজ্ঞতা': 'experience_years',
    'অবস্থা': 'stage',
    'স্টেজ': 'stage',
    'ছবি': 'photo_url',
    'ভিডিও': 'video_url',
    'পূর্ণ_নাম': 'name',
    'রেফারেন্স': 'cv_code',
    'কোড': 'cv_code',
    'sl': 'external_id',
    'passport': 'passport_no',
    'passport_number': 'passport_no',
    'full_name': 'name',
    'passenger_name': 'name',
    'candidate_name': 'name',
    'mobile': 'mobile_no',
    'phone': 'mobile_no',
    'status': 'stage',
    'progress': 'stage',
    'destination': 'country',
    'category': 'role',
    'photo': 'photo_url',
    'video': 'video_url',
  };

  return rows.slice(1).map((cols) => {
    const obj: Record<string, string> = {};
    headers.forEach((rawKey, idx) => {
      const key = aliasMap[rawKey] || rawKey;
      const val = cols[idx] ?? '';
      if (val !== '') obj[key] = val;
    });
    return obj;
  });
}

export function AdminTastabitTab({
  lang,
  candidates,
  deployments,
  onReload,
  onNotice,
  onError,
}: AdminTastabitTabProps) {
  const isBn = lang === 'bn';
  const isAr = lang === 'ar';
  const pick = (en: string, ar: string, bn: string) =>
    isAr ? ar : isBn ? bn : en;

  const [status, setStatus] = useState<TastabitSyncStatus | null>(null);
  const [events, setEvents] = useState<NormalizedTastabitEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [pulling, setPulling] = useState(false);
  const [applying, setApplying] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string>('');
  const [serverOfflineMsg, setServerOfflineMsg] = useState('');
  const [showTechSection, setShowTechSection] = useState(false);

  const [autoApply, setAutoApply] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('st_tastabit_auto_apply') === '1';
    } catch {
      return false;
    }
  });

  // Preview state shared by CSV upload (no-code) & JSON import (developer)
  const [previewEvents, setPreviewEvents] = useState<NormalizedTastabitEvent[]>([]);
  const [previewErrors, setPreviewErrors] = useState<string[]>([]);
  const [importingFile, setImportingFile] = useState(false);
  const [manualJson, setManualJson] = useState('');

  const webhookUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/integrations/tastabit/webhook`
      : '/api/integrations/tastabit/webhook';

  const developerMessage = pick(
    `Hello,\nWe want our Safe Track Travels website to automatically sync with https://acc.tastabit.com/passengers whenever a passenger CV, photo, video, deployment stage, or deletion changes.\n\nPlease configure a webhook sending POST JSON requests to:\n${webhookUrl}\n\nHeader:\nAuthorization: Bearer <SHARED_SECRET>\n\nEvents to send:\n1. passenger.upsert (when created or CV/photo/video updated)\n2. passenger.stage_updated (cv_selected, medical_cleared, visa_processing, ticket_confirmed, departed)\n3. passenger.deleted (when a passenger is removed)\n\nOnce you share the Secret Key (or an API endpoint + API key), we will save it in Settings -> Secrets and auto-sync will run automatically.\nThank you!`,
    `مرحباً،\nنريد ربط موقع Safe Track Travels تلقائياً مع https://acc.tastabit.com/passengers عند إضافة أو تحديث سيرة ذاتية أو صورة أو فيديو أو مرحلة سفر أو حذف أي مسافر.\n\nيرجى إعداد Webhook يرسل طلبات POST JSON إلى:\n${webhookUrl}\n\nالترويسة:\nAuthorization: Bearer <SHARED_SECRET>\n\nالأحداث المطلوبة:\n1. passenger.upsert\n2. passenger.stage_updated\n3. passenger.deleted\n\nشكراً لكم!`,
    `আসসালামু আলাইকুম,\nআমরা চাই https://acc.tastabit.com/passengers সাইটে কোনো যাত্রীর সিভি, ছবি, ভিডিও, স্টেজ প্রগ্রেস পরিবর্তন অথবা ডিলিট হলেই তা আমাদের Safe Track Travels ওয়েবসাইটে অটোমেটিক আপডেট হয়ে যাক।\n\nঅনুগ্রহ করে নিচের Webhook লিংকে POST JSON পাঠানোর ব্যবস্থা করে দিন:\n${webhookUrl}\n\nHeader:\nAuthorization: Bearer <SHARED_SECRET>\n\n৩টি ইভেন্ট পাঠাতে হবে:\n1. passenger.upsert (নতুন সিভি বা ছবি/ভিডিও আপডেট)\n2. passenger.stage_updated (স্টেজ পরিবর্তন: cv_selected, medical_cleared, visa_processing, ticket_confirmed, departed)\n3. passenger.deleted (যাত্রী ডিলিট হলে)\n\nআপনি শুধু একটি Secret Key তৈরি করে আমাকে দিলেই (অথবা API লিংক ও API Key দিলে) বাকি কাজ অটোমেটিক চালু হয়ে যাবে। ধন্যবাদ!`
  );

  const developerWaUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(developerMessage)}`;

  const getIdToken = useCallback(async () => {
    const user = auth.currentUser;
    if (!user) throw new Error('Please sign in again.');
    return user.getIdToken();
  }, []);

  const fetchQueue = useCallback(async () => {
    setLoading(true);
    setServerOfflineMsg('');
    try {
      const token = await getIdToken();
      const res = await fetch('/api/integrations/tastabit/events', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || `Sync endpoint returned HTTP ${res.status}`);
      }
      const data = (await res.json()) as {
        events: NormalizedTastabitEvent[];
        status: TastabitSyncStatus;
      };
      setEvents(data.events || []);
      setStatus(data.status || null);
    } catch (err) {
      setServerOfflineMsg(
        err instanceof Error
          ? err.message
          : 'Could not reach the sync server endpoint right now.'
      );
    } finally {
      setLoading(false);
    }
  }, [getIdToken]);

  useEffect(() => {
    void fetchQueue();
  }, [fetchQueue]);

  const applySingleEventToFirestore = useCallback(
    async (ev: NormalizedTastabitEvent) => {
      const existingCandidate = candidates.find(
        (c) => c.id === ev.candidateId || c.code.toUpperCase() === ev.code.toUpperCase()
      );
      const existingDeployment = deployments.find(
        (d) =>
          d.trackingCode.toUpperCase() === ev.trackingCode.toUpperCase() ||
          d.candidateCode.toUpperCase() === ev.code.toUpperCase()
      );

      if (ev.action === 'delete') {
        if (existingCandidate) await deleteCandidateDoc(existingCandidate.id);
        if (existingDeployment) await deleteDeploymentDoc(existingDeployment.trackingCode);
        return;
      }

      if (ev.action === 'upsert' && ev.candidate) {
        const targetId = existingCandidate ? existingCandidate.id : ev.candidateId;
        await saveCandidate({ ...ev.candidate, id: targetId }, !existingCandidate);
      }

      if (ev.deployment) {
        await saveDeployment(
          {
            ...ev.deployment,
            trackingCode: existingDeployment?.trackingCode || ev.deployment.trackingCode,
          },
          !existingDeployment
        );
      }
    },
    [candidates, deployments]
  );

  const handleApplyPending = useCallback(
    async (silent = false) => {
      const pending = events.filter((ev) => ev.status === 'pending');
      if (pending.length === 0) {
        if (!silent) {
          onNotice(pick('No pending sync events in queue.', 'لا توجد تحديثات معلقة.', 'কোনো পেন্ডিং আপডেট নেই।'));
        }
        return;
      }
      setApplying(true);
      const appliedIds: string[] = [];
      const failed: Array<{ eventId: string; error: string }> = [];

      const chronological = [...pending].reverse();
      for (const ev of chronological) {
        try {
          await applySingleEventToFirestore(ev);
          appliedIds.push(ev.eventId);
        } catch (err) {
          failed.push({
            eventId: ev.eventId,
            error: err instanceof Error ? err.message : 'Firestore sync failed',
          });
        }
      }

      try {
        const token = await getIdToken();
        await fetch('/api/integrations/tastabit/events/ack', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ appliedIds, failed }),
        });
      } catch {
        // Ignore ack failure
      }

      await onReload();
      await fetchQueue();
      setApplying(false);

      if (appliedIds.length > 0 && failed.length === 0) {
        onNotice(
          pick(
            `Synced ${appliedIds.length} update(s) to live database.`,
            `تمت مزامنة ${appliedIds.length} تحديث بنجاح.`,
            `${appliedIds.length}টি আপডেট সফলভাবে ওয়েবসাইটে সিঙ্ক হয়েছে।`
          )
        );
      } else if (failed.length > 0) {
        onError(
          pick(
            `Synced ${appliedIds.length}, failed ${failed.length}.`,
            `نجح ${appliedIds.length} وفشل ${failed.length}.`,
            `${appliedIds.length}টি সফল হয়েছে, ${failed.length}টি ব্যর্থ হয়েছে।`
          )
        );
      }
    },
    [events, applySingleEventToFirestore, getIdToken, onReload, fetchQueue, onNotice, onError]
  );

  useEffect(() => {
    if (!autoApply) return;
    const timer = window.setInterval(() => {
      void fetchQueue();
    }, 15000);
    return () => window.clearInterval(timer);
  }, [autoApply, fetchQueue]);

  useEffect(() => {
    if (!autoApply || applying) return;
    if (events.some((ev) => ev.status === 'pending')) {
      void handleApplyPending(true);
    }
  }, [autoApply, applying, events, handleApplyPending]);

  const handleToggleAutoApply = () => {
    const next = !autoApply;
    setAutoApply(next);
    try {
      window.localStorage.setItem('st_tastabit_auto_apply', next ? '1' : '0');
    } catch {
      // Ignore storage error
    }
    onNotice(
      next
        ? pick('Auto-apply enabled.', 'تم تفعيل التحديث التلقائي.', 'অটো-সিঙ্ক চালু হয়েছে।')
        : pick('Auto-apply paused.', 'تم إيقاف التحديث التلقائي.', 'অটো-সিঙ্ক সাময়িক বন্ধ হয়েছে।')
    );
  };

  const handlePullNow = async () => {
    setPulling(true);
    try {
      const token = await getIdToken();
      const res = await fetch('/api/integrations/tastabit/pull', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        fetchedCount?: number;
        queuedUpserts?: number;
        queuedDeletes?: number;
      };
      if (!res.ok) throw new Error(data.error || `API pull failed (HTTP ${res.status})`);
      onNotice(
        `Fetched ${data.fetchedCount ?? 0} passengers: ${data.queuedUpserts ?? 0} updated, ${data.queuedDeletes ?? 0} deleted.`
      );
      await fetchQueue();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'API pull failed.');
    } finally {
      setPulling(false);
    }
  };

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(''), 2200);
      onNotice(pick('Copied to clipboard.', 'تم النسخ.', 'কপি হয়েছে।'));
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleDownloadSampleCsv = () => {
    const blob = new Blob(['\uFEFF' + SAMPLE_CSV_CONTENT], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'safetrack-passengers-template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotice(
      pick(
        'Sample Excel/CSV template downloaded.',
        'تم تنزيل نموذج Excel/CSV.',
        'নমুনা Excel/CSV ফাইল ডাউনলোড হয়েছে।'
      )
    );
  };

  const handleSpreadsheetUpload = (file: File | undefined) => {
    if (!file) return;
    setPreviewErrors([]);
    setPreviewEvents([]);
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const isJson = file.name.toLowerCase().endsWith('.json') || text.trim().startsWith('{') || text.trim().startsWith('[');
      if (isJson) {
        setManualJson(text);
        parseManualJsonText(text);
        return;
      }

      const rows = parseCsvToObjects(text);
      if (rows.length === 0) {
        setPreviewErrors([
          pick(
            'Could not find passenger rows in this CSV file. Download the sample template to see the columns.',
            'لم يتم العثور على صفوف في ملف CSV.',
            'এই CSV ফাইলে কোনো যাত্রীর তথ্য পাওয়া যায়নি। নমুনা ফাইলটি ডাউনলোড করে দেখুন।'
          ),
        ]);
        return;
      }

      const valid: NormalizedTastabitEvent[] = [];
      const errs: string[] = [];
      rows.slice(0, 150).forEach((rowObj, idx) => {
        const actionHint = (rowObj.action || rowObj.event || '').toLowerCase();
        const built = buildSyncEventFromRaw(rowObj, actionHint || 'passenger.upsert', 'manual_json');
        if (built.ok) valid.push(built.event);
        else errs.push(`Row ${idx + 2}: ${built.error}`);
      });
      setPreviewEvents(valid);
      setPreviewErrors(errs);
    };
    reader.readAsText(file);
  };

  const parseManualJsonText = (rawText: string) => {
    setPreviewErrors([]);
    setPreviewEvents([]);
    if (!rawText.trim()) return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      setPreviewErrors(['Invalid JSON syntax. Please check commas, quotes, or brackets.']);
      return;
    }
    let items: unknown[] = [];
    let topEvent: string | undefined;
    if (Array.isArray(parsed)) {
      items = parsed;
    } else if (parsed && typeof parsed === 'object') {
      const obj = parsed as Record<string, unknown>;
      if (typeof obj.event === 'string') topEvent = obj.event;
      if (Array.isArray(obj.events)) items = obj.events;
      else if (Array.isArray(obj.passengers)) items = obj.passengers;
      else if (Array.isArray(obj.data)) items = obj.data;
      else items = [obj];
    }
    const valid: NormalizedTastabitEvent[] = [];
    const errs: string[] = [];
    for (const item of items.slice(0, 150)) {
      const built = buildSyncEventFromRaw(item, topEvent, 'manual_json');
      if (built.ok) valid.push(built.event);
      else errs.push(built.error);
    }
    setPreviewEvents(valid);
    setPreviewErrors(errs);
  };

  const handleApplyPreview = async () => {
    if (previewEvents.length === 0) return;
    setImportingFile(true);
    let okCount = 0;
    let failCount = 0;
    for (const ev of previewEvents) {
      try {
        await applySingleEventToFirestore(ev);
        okCount += 1;
      } catch {
        failCount += 1;
      }
    }
    await onReload();
    setImportingFile(false);
    setPreviewEvents([]);
    setManualJson('');
    if (failCount === 0) {
      onNotice(
        pick(
          `Updated ${okCount} passenger record(s) on your live website.`,
          `تم تحديث ${okCount} سجل بنجاح.`,
          `সফলভাবে ${okCount} জন যাত্রীর তথ্য ওয়েবসাইটে আপডেট হয়েছে।`
        )
      );
    } else {
      onError(
        pick(
          `Updated ${okCount}, failed ${failCount}.`,
          `تم تحديث ${okCount} وفشل ${failCount}.`,
          `${okCount}টি আপডেট হয়েছে, ${failCount}টি ব্যর্থ হয়েছে।`
        )
      );
    }
  };

  const isAutoConnected = Boolean(status?.webhookSecretConfigured || status?.apiPullConfigured);

  return (
    <div className="space-y-6">
      {/* Simple Plain-Language Status Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-hairline bg-white p-5">
        <div>
          <h2 className="text-xl font-semibold text-navy-900">
            {pick(
              'Connect acc.tastabit.com/passengers (Zero Coding)',
              'ربط acc.tastabit.com/passengers بدون برمجة',
              'কোডিং ছাড়াই acc.tastabit.com/passengers যুক্ত করার সহজ উপায়'
            )}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {pick(
              'Choose whichever option is easiest for you below — no technical knowledge required.',
              'اختر الطريقة الأسهل لك أدناه — لا حاجة لأي خبرة تقنية.',
              'আপনার কোনো কোডিং জানার দরকার নেই। নিচের যেকোনো একটি সহজ উপায় বেছে নিন।'
            )}
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
            isAutoConnected
              ? 'bg-emerald-100 text-emerald-800'
              : 'bg-amber-100 text-amber-800'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${isAutoConnected ? 'bg-emerald-600' : 'bg-amber-600'}`}
          />
          {isAutoConnected
            ? pick('Auto-Sync Connected', 'المزامنة التلقائية مفعلة', 'অটো-সিঙ্ক চালু আছে')
            : pick('Waiting for 1-Time Setup', 'بانتظار الإعداد لمرة واحدة', 'একবারের সেটআপ বাকি')}
        </span>
      </div>

      {/* 2 EASY OPTIONS SIDE-BY-SIDE */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* OPTION 1: 100% Automatic via 1-Click Message to Developer */}
        <div className="flex flex-col justify-between rounded-xl border-2 border-navy-900 bg-white p-6">
          <div>
            <span className="inline-block rounded bg-navy-900 px-2.5 py-0.5 text-[11px] font-bold text-white">
              {pick('OPTION 1 · EASIEST (100% AUTOMATIC)', 'الخيار 1 · الأسهل (تلقائي 100%)', 'উপায় ১ · সবচেয়ে সহজ (১০০% অটোমেটিক)')}
            </span>
            <h3 className="mt-3 text-xl font-semibold text-navy-900">
              {pick(
                'Send 1 Ready Message to Your Tastabit Developer',
                'أرسل رسالة جاهزة لمطوّر Tastabit',
                'Tastabit-এর ডেভেলপারকে ১ ক্লিকে রেডি মেসেজ পাঠান'
              )}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {pick(
                'Just tap the WhatsApp button below and forward the ready-made message to the person who manages acc.tastabit.com. Once they turn it on (about 5 minutes), every CV, photo, video, stage move, and deletion syncs here automatically forever.',
                'فقط اضغط على زر واتساب أدناه وأرسل الرسالة الجاهزة لمطوّر موقع acc.tastabit.com. بعد تفعيلها مرة واحدة، ستتحدث السير الذاتية والصور والفيديوهات والمراحل تلقائياً.',
                'আপনাকে কিছু সেট করতে হবে না! শুধু নিচের বাটনে ক্লিক করে রেডি মেসেজটি acc.tastabit.com যে বানিয়েছে তাকে WhatsApp-এ পাঠিয়ে দিন। সে ৫ মিনিটে চালু করে দিলেই আজীবন সিভি, ছবি, ভিডিও, স্টেজ ও ডিলিট সব অটোমেটিক আপডেট হবে।'
              )}
            </p>
            <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-ink">
              <li>
                {pick(
                  'Tap "Send on WhatsApp" or "Copy Message".',
                  'اضغط «إرسال عبر واتساب» أو «نسخ الرسالة».',
                  '"WhatsApp-এ পাঠান" বা "মেসেজ কপি" বাটনে ক্লিক করুন।'
                )}
              </li>
              <li>
                {pick(
                  'Send it to the acc.tastabit.com support/developer.',
                  'أرسلها إلى دعم أو مطوّر acc.tastabit.com.',
                  'acc.tastabit.com-এর সাপোর্ট বা ডেভেলপারকে মেসেজটি পাঠান।'
                )}
              </li>
              <li>
                {pick(
                  'Done! Turn on "Auto-Apply" below when ready.',
                  'انتهى! عند التفعيل، ستصل كل التحديثات تلقائياً.',
                  'শেষ! তারা চালু করে দিলেই সব আপডেট এখানে অটোমেটিক আসবে।'
                )}
              </li>
            </ol>
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <a
              href={developerWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#128C7E] px-4 py-2 text-sm font-semibold text-white hover:opacity-95 whitespace-nowrap"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              {pick('Send on WhatsApp', 'إرسال عبر واتساب', 'WhatsApp-এ পাঠান')}
            </a>
            <button
              type="button"
              onClick={() => void handleCopy('devmsg', developerMessage)}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-navy-900/25 bg-ivory px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-cream whitespace-nowrap"
            >
              {copiedKey === 'devmsg' ? (
                <Check className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
              {copiedKey === 'devmsg'
                ? pick('Copied!', 'تم النسخ!', 'কপি হয়েছে!')
                : pick('Copy Message', 'نسخ الرسالة', 'মেসেজ কপি')}
            </button>
          </div>
        </div>

        {/* OPTION 2: Zero-Code Excel / CSV Upload */}
        <div className="flex flex-col justify-between rounded-xl border border-hairline bg-white p-6">
          <div>
            <span className="inline-block rounded bg-champagne-500/25 px-2.5 py-0.5 text-[11px] font-bold text-navy-900">
              {pick('OPTION 2 · WORKS RIGHT NOW (NO CODING)', 'الخيار 2 · يعمل الآن (بدون برمجة)', 'উপায় ২ · এখনই চালু (কোডিং ছাড়াই)')}
            </span>
            <h3 className="mt-3 text-xl font-semibold text-navy-900">
              {pick(
                'Upload Excel / CSV File',
                'رفع ملف Excel / CSV مباشرة',
                'Excel / CSV ফাইল আপলোড করে এক সাথে আপডেট'
              )}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {pick(
                'If you download your passenger list from acc.tastabit.com as Excel/CSV (or keep it in Google Sheets), save as CSV and upload it right here. We automatically update CVs, stages, and deletions in one click!',
                'يمكنك رفع ملف CSV من Excel أو Google Sheets مباشرة هنا لتحديث السير الذاتية والمراحل والحذف بضغطة واحدة.',
                'acc.tastabit.com থেকে প্যাসেঞ্জার লিস্ট Excel/CSV হিসেবে ডাউনলোড করে এখানে আপলোড করলেই এক ক্লিকে সব সিভি, নতুন স্টেজ ও ডিলিট আপডেট হয়ে যাবে!'
              )}
            </p>
            <div className="mt-4 rounded-lg border border-hairline bg-ivory p-3 text-xs text-muted">
              {pick(
                'Supports: .csv (Excel / Google Sheets) and .json files. Delete a passenger by setting action = delete.',
                'يدعم ملفات .csv و .json. لحذف مسافر اكتب delete في عمود action.',
                'Excel/Google Sheets থেকে "Save As CSV" করে আপলোড করুন। কোনো যাত্রী বাদ দিতে action ঘরে delete লিখুন।'
              )}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <label className="inline-flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800 whitespace-nowrap">
              <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
              <span>
                {pick('Upload CSV / Excel File', 'رفع ملف CSV / Excel', 'CSV / Excel ফাইল আপলোড')}
              </span>
              <input
                type="file"
                accept=".csv,.json,text/csv,application/json"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  handleSpreadsheetUpload(file);
                }}
              />
            </label>
            <button
              type="button"
              onClick={handleDownloadSampleCsv}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-hairline bg-ivory px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-cream whitespace-nowrap"
            >
              <Download className="h-4 w-4 text-champagne-600" aria-hidden="true" />
              {pick('Sample Template', 'نموذج جاهز', 'নমুনা ফাইল')}
            </button>
          </div>
        </div>
      </div>

      {/* Live Preview Table when CSV or JSON is uploaded */}
      {(previewEvents.length > 0 || previewErrors.length > 0) && (
        <div className="rounded-xl border border-champagne-500 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-semibold text-navy-900">
              {pick(
                `Ready to Sync ${previewEvents.length} Passenger(s)`,
                `جاهز لتحديث ${previewEvents.length} مسافر`,
                `${previewEvents.length} জন যাত্রীর তথ্য আপডেটের জন্য প্রস্তুত`
              )}
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setPreviewEvents([]);
                  setPreviewErrors([]);
                }}
                className="min-h-[38px] rounded-md border border-hairline bg-ivory px-3 text-xs font-semibold text-muted hover:text-navy-900"
              >
                {pick('Cancel', 'إلغاء', 'বাতিল')}
              </button>
              {previewEvents.length > 0 && (
                <button
                  type="button"
                  onClick={() => void handleApplyPreview()}
                  disabled={importingFile}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-navy-900 px-4 text-xs font-semibold text-white hover:bg-navy-800 disabled:opacity-50"
                >
                  {importingFile ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {pick(
                    `Confirm & Sync ${previewEvents.length} Record(s)`,
                    `تأكيد ومزامنة ${previewEvents.length} سجل`,
                    `কনফার্ম করে ${previewEvents.length}টি আপডেট করুন`
                  )}
                </button>
              )}
            </div>
          </div>

          {previewErrors.length > 0 && (
            <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
              {previewErrors.slice(0, 5).map((err, i) => (
                <div key={i}>• {err}</div>
              ))}
            </div>
          )}

          {previewEvents.length > 0 && (
            <div className="mt-3 overflow-x-auto rounded-lg border border-hairline">
              <table className="w-full text-left text-xs">
                <thead className="bg-ivory text-[11px] font-bold uppercase text-muted">
                  <tr>
                    <th className="px-3 py-2">Action</th>
                    <th className="px-3 py-2">CV Code</th>
                    <th className="px-3 py-2">Name</th>
                    <th className="px-3 py-2">Country</th>
                    <th className="px-3 py-2">Stage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline bg-white">
                  {previewEvents.map((ev) => (
                    <tr key={ev.eventId}>
                      <td className="px-3 py-2 font-semibold capitalize">
                        {ev.action === 'delete' ? (
                          <span className="inline-flex items-center gap-1 text-red-700">
                            <Trash2 className="h-3 w-3" /> delete
                          </span>
                        ) : (
                          <span className="text-navy-900">{ev.action.replace('_', ' ')}</span>
                        )}
                      </td>
                      <td className="px-3 py-2 font-semibold tabular-nums">{ev.code}</td>
                      <td className="px-3 py-2">{ev.passengerName}</td>
                      <td className="px-3 py-2">{ev.country}</td>
                      <td className="px-3 py-2">{ev.stage || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Quick Live Queue Controls (Auto-Apply toggle) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hairline bg-white px-5 py-4">
        <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums">
          <span className="font-semibold text-navy-900">
            {pick('Auto-Sync Queue:', 'قائمة المزامنة:', 'অটো-সিঙ্ক কিউ:')}
          </span>
          <span>
            <strong className="text-navy-900">{status?.pendingCount ?? 0}</strong>{' '}
            {pick('pending', 'معلق', 'অপেক্ষমাণ')}
          </span>
          <span className="text-emerald-700">
            <strong>{status?.appliedCount ?? 0}</strong>{' '}
            {pick('applied', 'مكتمل', 'সম্পন্ন')}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleAutoApply}
            className={`min-h-[36px] rounded-md px-3 text-xs font-semibold transition-colors ${
              autoApply
                ? 'bg-navy-900 text-white'
                : 'border border-hairline bg-ivory text-navy-900 hover:bg-cream'
            }`}
          >
            {autoApply
              ? pick('Auto-Apply ON', 'تفعيل تلقائي: نعم', 'অটো-সিঙ্ক চালু')
              : pick('Auto-Apply OFF', 'تفعيل تلقائي: لا', 'অটো-সিঙ্ক বন্ধ')}
          </button>
          <button
            type="button"
            onClick={() => void handleApplyPending(false)}
            disabled={applying || (status?.pendingCount ?? 0) === 0}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md bg-champagne-500 px-3 text-xs font-semibold text-navy-950 hover:bg-champagne-400 disabled:opacity-50"
          >
            {applying && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            {pick(
              `Apply Pending (${status?.pendingCount ?? 0})`,
              `تطبيق المعلق (${status?.pendingCount ?? 0})`,
              `পেন্ডিং আপডেট (${status?.pendingCount ?? 0})`
            )}
          </button>
        </div>
      </div>

      {/* Collapsible Technical Details for Developer Only */}
      <div className="rounded-xl border border-hairline bg-white">
        <button
          type="button"
          onClick={() => setShowTechSection((prev) => !prev)}
          className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-navy-900 hover:bg-ivory/60"
        >
          <span>
            {pick(
              'For Developer Only — Webhook URL, JSON Payloads & API Pull',
              'للمطوّر فقط — رابط Webhook ونماذج JSON',
              'শুধুমাত্র ডেভেলপারের জন্য — Webhook লিংক, JSON ও API সেটিংস'
            )}
          </span>
          {showTechSection ? (
            <ChevronUp className="h-4 w-4 text-muted" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted" aria-hidden="true" />
          )}
        </button>

        {showTechSection && (
          <div className="space-y-5 border-t border-hairline p-5">
            {serverOfflineMsg && (
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{serverOfflineMsg}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-muted">
                Webhook Secret:{' '}
                <strong className={status?.webhookSecretConfigured ? 'text-emerald-700' : 'text-amber-700'}>
                  {status?.webhookSecretConfigured ? 'Configured' : 'Not set yet'}
                </strong>{' '}
                · API Pull:{' '}
                <strong className={status?.apiPullConfigured ? 'text-emerald-700' : 'text-amber-700'}>
                  {status?.apiPullConfigured ? 'Ready' : 'Not set yet'}
                </strong>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void fetchQueue()}
                  disabled={loading}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-hairline bg-ivory px-3 text-xs font-semibold text-navy-900 hover:bg-cream"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                  Refresh Queue
                </button>
                <button
                  type="button"
                  onClick={() => void handlePullNow()}
                  disabled={pulling}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-navy-900/25 bg-white px-3 text-xs font-semibold text-navy-900 hover:bg-cream"
                >
                  {pulling ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Link2 className="h-3.5 w-3.5 text-champagne-600" />}
                  Pull from API Now
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-hairline bg-ivory p-3">
              <span className="rounded bg-navy-900 px-2 py-0.5 text-[10px] font-bold text-white">POST</span>
              <code dir="ltr" className="min-w-0 flex-1 break-all text-xs font-semibold text-navy-900">
                {webhookUrl}
              </code>
              <button
                type="button"
                onClick={() => void handleCopy('url', webhookUrl)}
                className="inline-flex min-h-[30px] items-center gap-1 rounded border border-hairline bg-white px-2.5 text-xs font-semibold text-navy-900 hover:bg-cream"
              >
                {copiedKey === 'url' ? <Check className="h-3 w-3 text-emerald-700" /> : <Copy className="h-3 w-3" />}
                {copiedKey === 'url' ? 'Copied' : 'Copy'}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
              {[
                { key: 'upsert', title: '1. Upsert (CV/Photo/Video)', json: SAMPLE_PAYLOAD_UPSERT },
                { key: 'stage', title: '2. Stage Updated', json: SAMPLE_PAYLOAD_STAGE },
                { key: 'delete', title: '3. Delete Passenger', json: SAMPLE_PAYLOAD_DELETE },
              ].map((tpl) => (
                <div key={tpl.key} className="rounded-lg border border-hairline bg-ivory p-3">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-navy-900">{tpl.title}</span>
                    <button
                      type="button"
                      onClick={() => void handleCopy(tpl.key, tpl.json)}
                      className="inline-flex items-center gap-1 rounded border border-hairline bg-white px-2 py-0.5 text-[10px] font-semibold text-navy-900 hover:bg-cream"
                    >
                      {copiedKey === tpl.key ? <Check className="h-3 w-3 text-emerald-700" /> : <Copy className="h-3 w-3" />}
                      Copy
                    </button>
                  </div>
                  <pre dir="ltr" className="max-h-40 overflow-auto rounded bg-white p-2 text-[10px] leading-relaxed text-ink">
                    {tpl.json}
                  </pre>
                </div>
              ))}
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-navy-900">
                <FileJson className="h-3.5 w-3.5 text-champagne-600" />
                Manual JSON Paste (Developer)
              </label>
              <textarea
                rows={4}
                dir="ltr"
                value={manualJson}
                onChange={(e) => setManualJson(e.target.value)}
                placeholder={SAMPLE_PAYLOAD_UPSERT}
                className="w-full rounded-lg border border-hairline bg-ivory p-3 font-mono text-xs text-ink focus:border-navy-900 focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => parseManualJsonText(manualJson)}
                disabled={!manualJson.trim()}
                className="mt-2 inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-navy-900/25 bg-white px-3 text-xs font-semibold text-navy-900 hover:bg-cream disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" />
                Preview JSON
              </button>
            </div>

            {events.length > 0 && (
              <div>
                <h4 className="mb-2 text-xs font-bold uppercase text-muted">Recent Sync Activity</h4>
                <div className="overflow-x-auto rounded-lg border border-hairline">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-ivory text-[11px] font-bold uppercase text-muted">
                      <tr>
                        <th className="px-3 py-2">Status</th>
                        <th className="px-3 py-2">Action</th>
                        <th className="px-3 py-2">Code</th>
                        <th className="px-3 py-2">Passenger</th>
                        <th className="px-3 py-2">Stage</th>
                        <th className="px-3 py-2">Source</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-hairline bg-white">
                      {events.slice(0, 30).map((ev) => (
                        <tr key={ev.eventId}>
                          <td className="px-3 py-2">
                            <span
                              className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                                ev.status === 'applied'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : ev.status === 'failed'
                                    ? 'bg-red-100 text-red-800'
                                    : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {ev.status}
                            </span>
                          </td>
                          <td className="px-3 py-2 font-semibold capitalize">{ev.action.replace('_', ' ')}</td>
                          <td className="px-3 py-2 tabular-nums">{ev.code}</td>
                          <td className="px-3 py-2">{ev.passengerName}</td>
                          <td className="px-3 py-2">{ev.stage || '—'}</td>
                          <td className="px-3 py-2 text-muted">{ev.source}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
