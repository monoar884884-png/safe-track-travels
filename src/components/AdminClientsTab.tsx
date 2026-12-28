import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BriefcaseBusiness,
  Download,
  Globe,
  Loader2,
  Mail,
  MessageCircle,
  Phone,
  RefreshCw,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import { downloadCsvFile } from '../lib/csvExport';
import type { StoredInquiry } from '../lib/firestoreService';

export interface StoredClientRecord {
  clientId: string;
  name: string;
  email: string;
  phone: string;
  countryCode: string;
  countryName: string;
  city?: string;
  ipAddress?: string;
  selectedDesk?: string;
  timezone?: string;
  shortlistedCodes: string[];
  createdAt: string;
  lastActiveAt: string;
  source?: 'live' | 'firestore_backup';
}

interface AdminClientsTabProps {
  inquiries: StoredInquiry[];
  onNotice: (msg: string) => void;
  onError: (msg: string) => void;
}

function parseClientBackupFromInquiry(inq: StoredInquiry): StoredClientRecord | null {
  const notes = inq.notes || '';
  const idMatch = notes.match(/\[CLIENT ID:\s*(CLT-[A-Z0-9-]+)\]/i);
  if (!idMatch) return null;
  const countryMatch = notes.match(/Country:\s*([^|(]+?)(?:\s*\(([A-Z]{2,5})\))?(?:\s*\||$)/i);
  const cityMatch = notes.match(/City:\s*([^|]+)/i);
  const tzMatch = notes.match(/TZ:\s*([^|]+)/i);
  const deskMatch = notes.match(/Desk:\s*([A-Z]{2})/i);
  const bagMatch = notes.match(/Bag:\s*([^|]+)/i);
  const createdIso = inq.createdAt?.toDate ? inq.createdAt.toDate().toISOString() : new Date().toISOString();
  const bagCodes = bagMatch
    ? bagMatch[1]
        .split(',')
        .map((x) => x.trim().toUpperCase())
        .filter(Boolean)
    : inq.cvCode
      ? [inq.cvCode.trim().toUpperCase()]
      : [];

  return {
    clientId: idMatch[1].toUpperCase(),
    name: inq.name,
    email: inq.email || '',
    phone: inq.phone,
    countryCode: (countryMatch?.[2] || inq.country || 'OTHER').trim().toUpperCase(),
    countryName: (countryMatch?.[1] || inq.country || 'Unknown').trim(),
    city: cityMatch?.[1]?.trim() || '',
    selectedDesk: deskMatch?.[1]?.trim() || inq.country,
    timezone: tzMatch?.[1]?.trim() || '',
    shortlistedCodes: bagCodes,
    createdAt: createdIso,
    lastActiveAt: createdIso,
    source: 'firestore_backup',
  };
}

export function AdminClientsTab({ inquiries, onNotice, onError }: AdminClientsTabProps) {
  const [serverClients, setServerClients] = useState<StoredClientRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  const loadClients = useCallback(async () => {
    setLoading(true);
    try {
      const idToken = await auth.currentUser?.getIdToken();
      if (!idToken) {
        setServerClients([]);
        return;
      }
      const res = await fetch('/api/admin/clients', {
        headers: { Authorization: `Bearer ${idToken}` },
        cache: 'no-store',
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body?.error || `HTTP ${res.status}`);
      }
      const data = (await res.json()) as { clients?: StoredClientRecord[] };
      setServerClients(Array.isArray(data.clients) ? data.clients : []);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not load registered clients.');
    } finally {
      setLoading(false);
    }
  }, [onError]);

  useEffect(() => {
    void loadClients();
  }, [loadClients]);

  // Merge live server clients with Firestore backup leads so ZERO leads are lost on restart
  const allClients = useMemo(() => {
    const byKey = new Map<string, StoredClientRecord>();
    for (const sc of serverClients) {
      byKey.set(sc.clientId.toUpperCase(), { ...sc, source: 'live' });
    }
    for (const inq of inquiries) {
      const parsed = parseClientBackupFromInquiry(inq);
      if (!parsed) continue;
      if (!byKey.has(parsed.clientId)) {
        byKey.set(parsed.clientId, parsed);
      }
    }
    return Array.from(byKey.values()).sort(
      (a, b) => new Date(b.lastActiveAt).getTime() - new Date(a.lastActiveAt).getTime()
    );
  }, [serverClients, inquiries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allClients;
    return allClients.filter((c) => {
      const blob = [
        c.clientId,
        c.name,
        c.email,
        c.phone,
        c.countryName,
        c.countryCode,
        c.city || '',
        c.shortlistedCodes.join(' '),
      ]
        .join(' ')
        .toLowerCase();
      return blob.includes(q);
    });
  }, [allClients, search]);

  const uniqueCountries = useMemo(
    () => new Set(allClients.map((c) => c.countryName || c.countryCode).filter(Boolean)).size,
    [allClients]
  );
  const totalBagItems = useMemo(
    () => allClients.reduce((sum, c) => sum + c.shortlistedCodes.length, 0),
    [allClients]
  );

  const handleDelete = async (clientId: string) => {
    if (!window.confirm(`Remove registered client ${clientId}?`)) return;
    try {
      const idToken = await auth.currentUser?.getIdToken();
      if (!idToken) throw new Error('Not authenticated');
      const res = await fetch(`/api/admin/clients/${encodeURIComponent(clientId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (!res.ok) throw new Error('Could not delete client.');
      setServerClients((prev) => prev.filter((c) => c.clientId !== clientId));
      onNotice(`Deleted client ${clientId}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const handleExportCsv = () => {
    downloadCsvFile(
      `SafeTrack-Clients-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Client ID',
        'Name',
        'Email',
        'Phone',
        'Country',
        'Country Code',
        'City',
        'Desk',
        'Timezone',
        'Shortlisted CVs',
        'Created At',
        'Last Active',
      ],
      filtered.map((c) => [
        c.clientId,
        c.name,
        c.email,
        c.phone,
        c.countryName,
        c.countryCode,
        c.city || '',
        c.selectedDesk || '',
        c.timezone || '',
        c.shortlistedCodes.join(', '),
        c.createdAt,
        c.lastActiveAt,
      ])
    );
    onNotice(`Exported ${filtered.length} client record(s) to CSV.`);
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-hairline bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted">
            <Users className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            <span>Registered Clients</span>
          </div>
          <div className="mt-2 font-serif-editorial text-3xl font-bold text-navy-900 tabular-nums">
            {allClients.length}
          </div>
        </div>
        <div className="rounded-xl border border-hairline bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted">
            <Globe className="h-4 w-4 text-champagne-600" aria-hidden="true" />
            <span>Countries Detected</span>
          </div>
          <div className="mt-2 font-serif-editorial text-3xl font-bold text-navy-900 tabular-nums">
            {uniqueCountries}
          </div>
        </div>
        <div className="rounded-xl border border-hairline bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted">
            <BriefcaseBusiness className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            <span>Shortlisted CVs in Bags</span>
          </div>
          <div className="mt-2 font-serif-editorial text-3xl font-bold text-navy-900 tabular-nums">
            {totalBagItems}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[240px] flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, phone, country, CV..."
            className="min-h-[40px] w-full rounded-lg border border-hairline bg-white pl-9 pr-3 text-sm focus:border-emerald-600 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadClients()}
            disabled={loading}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-hairline bg-white px-3.5 text-xs font-semibold text-navy-900 hover:bg-cream disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 text-xs font-semibold text-white hover:bg-emerald-600 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Clients Table */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-hairline bg-white p-10 text-center text-sm text-muted">
          No registered client IDs yet. When any visitor creates an ID to add a CV to their bag, their name, email, phone, country, and selected CVs will appear here automatically.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-hairline bg-white shadow-sm">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-hairline bg-cream/70 text-[11px] font-bold uppercase tracking-wider text-navy-900">
              <tr>
                <th className="px-4 py-3">Client / ID</th>
                <th className="px-4 py-3">Email & Phone</th>
                <th className="px-4 py-3">Detected Country</th>
                <th className="px-4 py-3">CVs in Bag</th>
                <th className="px-4 py-3">Registered / Active</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filtered.map((c) => {
                const waDigits = c.phone.replace(/\D/g, '');
                const createdStr = (() => {
                  try {
                    return new Date(c.createdAt).toLocaleString('en-GB', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    });
                  } catch {
                    return c.createdAt;
                  }
                })();
                return (
                  <tr key={c.clientId} className="hover:bg-ivory/70">
                    <td className="px-4 py-3 align-top">
                      <div className="font-semibold text-navy-900">{c.name}</div>
                      <div className="mt-0.5 inline-flex items-center gap-1.5 text-[11px] font-mono text-muted">
                        <span>{c.clientId}</span>
                        {c.source === 'firestore_backup' && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-amber-800">
                            Backup
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top text-xs">
                      <a
                        href={`mailto:${c.email}`}
                        className="inline-flex items-center gap-1.5 font-medium text-navy-900 hover:text-emerald-700"
                      >
                        <Mail className="h-3.5 w-3.5 text-emerald-700" />
                        <span>{c.email || '—'}</span>
                      </a>
                      <div className="mt-1 flex items-center gap-2">
                        <a
                          href={`tel:${c.phone}`}
                          className="inline-flex items-center gap-1 text-muted hover:text-navy-900 tabular-nums"
                        >
                          <Phone className="h-3.5 w-3.5 text-champagne-600" />
                          <span>{c.phone}</span>
                        </a>
                        {waDigits.length >= 7 && (
                          <a
                            href={`https://api.whatsapp.com/send?phone=${waDigits}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded bg-[#128C7E]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#0d6e63] hover:bg-[#128C7E] hover:text-white"
                          >
                            <MessageCircle className="h-3 w-3" />
                            <span>WA</span>
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top text-xs">
                      <div className="inline-flex items-center gap-1.5 font-semibold text-navy-900">
                        <Globe className="h-3.5 w-3.5 text-emerald-700" />
                        <span>
                          {c.countryName} ({c.countryCode})
                        </span>
                      </div>
                      {(c.city || c.selectedDesk) && (
                        <div className="mt-0.5 text-[11px] text-muted">
                          {[c.city, c.selectedDesk ? `Desk: ${c.selectedDesk}` : '']
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                      )}
                      {c.timezone && (
                        <div className="mt-0.5 text-[10px] text-muted/80">{c.timezone}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 align-top">
                      {c.shortlistedCodes.length === 0 ? (
                        <span className="text-xs text-muted">Empty bag</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {c.shortlistedCodes.map((code) => (
                            <span
                              key={code}
                              className="rounded-full border border-emerald-700/25 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-900 tabular-nums"
                            >
                              {code}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 align-top text-xs text-muted tabular-nums">
                      {createdStr}
                    </td>
                    <td className="px-4 py-3 align-top text-right">
                      {c.source === 'live' && (
                        <button
                          type="button"
                          onClick={() => void handleDelete(c.clientId)}
                          title="Delete record"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-[11px] text-muted">
        Note: Every client ID registration is also backed up automatically inside your Firestore <strong>Inquiries</strong> tab so leads remain permanently saved even after server restarts.
      </p>
    </div>
  );
}
