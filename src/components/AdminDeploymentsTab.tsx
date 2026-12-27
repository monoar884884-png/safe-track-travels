import { useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  Download,
  Loader2,
  Pencil,
  Plus,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { type CountryCode, type WorkerRole } from '../data/siteData';
import {
  DEPLOYMENT_STAGES,
  deleteDeploymentDoc,
  saveDeployment,
  seedSampleDeployments,
  updateDeploymentStage,
  type DeploymentPayloadInput,
  type DeploymentStage,
  type StoredDeployment,
} from '../lib/firestoreService';
import { downloadCsvFile } from '../lib/csvExport';
import { FlagIcon } from './FlagIcon';

const ROLES: WorkerRole[] = [
  'Housemaid',
  'Nanny & Babysitter',
  'Cook & Housekeeper',
  'Elderly Caregiver',
  'General Domestic Worker',
];

const COUNTRIES_LIST: CountryCode[] = ['QA', 'SA', 'KW', 'JO'];

const STAGE_LABELS: Record<DeploymentStage, string> = {
  cv_selected: '1. CV Selected',
  medical_cleared: '2. Medical Cleared',
  visa_processing: '3. Visa Processing',
  ticket_confirmed: '4. Ticket Confirmed',
  departed: '5. Flight Departed',
};

function emptyDeploymentForm(): DeploymentPayloadInput {
  return {
    trackingCode: 'ST-TRK-',
    candidateCode: 'ST-QA-',
    candidateName: '',
    country: 'QA',
    role: 'Housemaid',
    currentStage: 'cv_selected',
    cvSelectedDate: new Date().toISOString().slice(0, 10),
    medicalDate: '',
    visaDate: '',
    ticketDate: '',
    departureDate: '',
    flightNumber: '',
    departureAirport: 'Dhaka (DAC)',
    arrivalAirport: 'Doha (DOH)',
    employerLabel: '',
    noteEn: '',
    noteAr: '',
    noteBn: '',
  };
}

interface AdminDeploymentsTabProps {
  deployments: StoredDeployment[];
  onReload: () => Promise<void>;
  onToast: (msg: string) => void;
  onError: (msg: string) => void;
}

export function AdminDeploymentsTab({
  deployments,
  onReload,
  onToast,
  onError,
}: AdminDeploymentsTabProps) {
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<'ALL' | DeploymentStage>('ALL');
  const [showForm, setShowForm] = useState(false);
  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [formState, setFormState] = useState<DeploymentPayloadInput>(emptyDeploymentForm());
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [copiedCode, setCopiedCode] = useState('');

  const inputClass =
    'w-full min-h-[40px] rounded-lg border border-hairline bg-ivory px-3 py-2 text-sm text-ink focus:border-navy-900 focus:bg-white focus:outline-none';
  const labelClass = 'mb-1 block text-xs font-semibold text-navy-900';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return deployments.filter((row) => {
      if (stageFilter !== 'ALL' && row.currentStage !== stageFilter) return false;
      if (q) {
        return `${row.trackingCode} ${row.candidateCode} ${row.candidateName} ${row.employerLabel || ''} ${row.flightNumber || ''}`
          .toLowerCase()
          .includes(q);
      }
      return true;
    });
  }, [deployments, search, stageFilter]);

  const openNew = () => {
    setEditingCode(null);
    setFormState(emptyDeploymentForm());
    setShowForm(true);
  };

  const openEdit = (d: StoredDeployment) => {
    setEditingCode(d.trackingCode);
    setFormState({
      trackingCode: d.trackingCode,
      candidateCode: d.candidateCode,
      candidateName: d.candidateName,
      country: d.country,
      role: d.role,
      currentStage: d.currentStage,
      cvSelectedDate: d.cvSelectedDate || '',
      medicalDate: d.medicalDate || '',
      visaDate: d.visaDate || '',
      ticketDate: d.ticketDate || '',
      departureDate: d.departureDate || '',
      flightNumber: d.flightNumber || '',
      departureAirport: d.departureAirport || '',
      arrivalAirport: d.arrivalAirport || '',
      employerLabel: d.employerLabel || '',
      noteEn: d.noteEn || '',
      noteAr: d.noteAr || '',
      noteBn: d.noteBn || '',
    });
    setShowForm(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!formState.trackingCode.trim() || !formState.candidateName.trim()) {
      onError('Enter both Tracking Reference Code and Candidate Name.');
      return;
    }
    setSaving(true);
    try {
      await saveDeployment(formState, !editingCode);
      setShowForm(false);
      setEditingCode(null);
      await onReload();
      onToast(editingCode ? 'Tracking record updated.' : 'New tracking record created.');
    } catch {
      onError('Could not save tracking record. Code must be 4-32 uppercase letters/numbers/hyphens.');
    } finally {
      setSaving(false);
    }
  };

  const handleStageChange = async (code: string, stage: DeploymentStage) => {
    try {
      await updateDeploymentStage(code, stage);
      await onReload();
      onToast(`${code} moved to ${STAGE_LABELS[stage]}.`);
    } catch {
      onError('Failed to update tracking stage.');
    }
  };

  const handleDelete = async (code: string) => {
    try {
      await deleteDeploymentDoc(code);
      await onReload();
      onToast(`${code} deleted.`);
    } catch {
      onError('Failed to delete tracking record.');
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const count = await seedSampleDeployments();
      await onReload();
      onToast(`Created ${count} sample tracking records (e.g. ST-TRK-QA-101).`);
    } catch {
      onError('Could not import sample tracking records.');
    } finally {
      setSeeding(false);
    }
  };

  const buildTrackUrl = (code: string) => {
    const url = new URL(window.location.href);
    url.search = '';
    url.hash = '';
    url.searchParams.set('view', 'track');
    url.searchParams.set('code', code);
    return url.toString();
  };

  const handleCopyLink = async (code: string) => {
    try {
      await navigator.clipboard.writeText(buildTrackUrl(code));
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode((prev) => (prev === code ? '' : prev)), 2000);
      onToast(`Tracking link copied for ${code}.`);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Tracking Code',
      'Candidate Code',
      'Candidate Name',
      'Country',
      'Role',
      'Stage',
      'CV Selected Date',
      'Medical Date',
      'Visa Date',
      'Ticket Date',
      'Departure Date',
      'Flight Number',
      'Departure Airport',
      'Arrival Airport',
      'Employer Label',
      'Note EN',
      'Note AR',
      'Note BN',
      'Tracking Link',
    ];
    const rows = filtered.map((d) => [
      d.trackingCode,
      d.candidateCode,
      d.candidateName,
      d.country,
      d.role,
      d.currentStage,
      d.cvSelectedDate || '',
      d.medicalDate || '',
      d.visaDate || '',
      d.ticketDate || '',
      d.departureDate || '',
      d.flightNumber || '',
      d.departureAirport || '',
      d.arrivalAirport || '',
      d.employerLabel || '',
      d.noteEn || '',
      d.noteAr || '',
      d.noteBn || '',
      buildTrackUrl(d.trackingCode),
    ]);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsvFile(`safe-track-deployments-${stamp}.csv`, headers, rows);
    onToast(`Exported ${rows.length} deployment row${rows.length === 1 ? '' : 's'} to CSV.`);
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ref code, name, or flight..."
            className="min-h-[40px] w-64 rounded-lg border border-hairline bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
          />
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value as 'ALL' | DeploymentStage)}
            className="min-h-[40px] rounded-lg border border-hairline bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
          >
            <option value="ALL">All Stages</option>
            {DEPLOYMENT_STAGES.map((st) => (
              <option key={st} value={st}>
                {STAGE_LABELS[st]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {filtered.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-hairline bg-white px-3.5 text-xs font-semibold text-navy-900 hover:bg-cream"
            >
              <Download className="h-3.5 w-3.5 text-champagne-600" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          )}
          {deployments.length === 0 && (
            <button
              type="button"
              onClick={() => void handleSeed()}
              disabled={seeding}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-champagne-500 bg-champagne-300/20 px-4 text-xs font-semibold text-navy-900 hover:bg-champagne-300/35 disabled:opacity-60"
            >
              {seeding && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              <span>Import 3 Sample Trackers</span>
            </button>
          )}
          <button
            type="button"
            onClick={openNew}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-navy-900 px-4 text-xs font-semibold text-white hover:bg-navy-800"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Tracker</span>
          </button>
        </div>
      </div>

      {deployments.length === 0 ? (
        <div className="rounded-xl border border-hairline bg-white px-6 py-12 text-center">
          <h3 className="text-xl font-semibold text-navy-900">
            No deployment trackers yet
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Click <strong>Import 3 Sample Trackers</strong> to test the live Visa &amp; Deployment Tracker immediately, or click <strong>Add Tracker</strong> to issue a new reference code for an employer or B2B agency.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-hairline bg-white">
          <table className="w-full min-w-[780px] border-collapse text-start text-sm">
            <thead className="border-b border-hairline bg-ivory text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3 text-start">Reference</th>
                <th className="px-4 py-3 text-start">Candidate</th>
                <th className="px-4 py-3 text-start">Country</th>
                <th className="px-4 py-3 text-start">Live Stage</th>
                <th className="px-4 py-3 text-start">Flight</th>
                <th className="px-4 py-3 text-end">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filtered.map((d) => (
                <tr key={d.trackingCode} className="hover:bg-ivory/60">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-navy-900 tabular-nums" dir="ltr">
                      {d.trackingCode}
                    </p>
                    {d.employerLabel && (
                      <p className="text-xs text-muted">{d.employerLabel}</p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-navy-900">{d.candidateName}</p>
                    <p className="text-xs text-muted tabular-nums">
                      {d.candidateCode} · {d.role}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-navy-900">
                      <FlagIcon code={d.country} />
                      {d.country}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={d.currentStage}
                      onChange={(e) =>
                        void handleStageChange(d.trackingCode, e.target.value as DeploymentStage)
                      }
                      className="min-h-[34px] rounded-md border border-hairline bg-ivory px-2.5 text-xs font-semibold text-navy-900 focus:border-navy-900 focus:outline-none"
                    >
                      {DEPLOYMENT_STAGES.map((st) => (
                        <option key={st} value={st}>
                          {STAGE_LABELS[st]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted tabular-nums" dir="ltr">
                    {d.flightNumber || '—'}
                    {d.departureDate ? ` · ${d.departureDate}` : ''}
                  </td>
                  <td className="px-4 py-3 text-end">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleCopyLink(d.trackingCode)}
                        aria-label={`Copy tracking link for ${d.trackingCode}`}
                        title="Copy Tracking Link"
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors ${
                          copiedCode === d.trackingCode
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                            : 'border-hairline text-navy-900 hover:bg-cream'
                        }`}
                      >
                        {copiedCode === d.trackingCode ? (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(d)}
                        aria-label={`Edit ${d.trackingCode}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-hairline text-navy-900 hover:bg-cream"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(d.trackingCode)}
                        aria-label={`Delete ${d.trackingCode}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-red-200 text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Deployment Modal */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#00133a]/70 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowForm(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-hairline bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-hairline bg-ivory px-6 py-4">
              <h2 className="font-serif-editorial text-2xl font-semibold text-navy-900">
                {editingCode ? `Edit Tracker ${editingCode}` : 'Add Deployment Tracker'}
              </h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                aria-label="Close tracker form"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-hairline bg-white hover:bg-cream"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className={labelClass}>Tracking Reference Code *</label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingCode)}
                    value={formState.trackingCode}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, trackingCode: e.target.value.toUpperCase() }))
                    }
                    placeholder="ST-TRK-QA-101"
                    className={`${inputClass} disabled:opacity-60`}
                  />
                </div>
                <div>
                  <label className={labelClass}>Candidate CV Code *</label>
                  <input
                    type="text"
                    required
                    value={formState.candidateCode}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, candidateCode: e.target.value.toUpperCase() }))
                    }
                    placeholder="ST-QA-101"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Candidate Name *</label>
                  <input
                    type="text"
                    required
                    value={formState.candidateName}
                    onChange={(e) => setFormState((p) => ({ ...p, candidateName: e.target.value }))}
                    placeholder="Fatima Begum"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Destination Country</label>
                  <select
                    value={formState.country}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, country: e.target.value as CountryCode }))
                    }
                    className={inputClass}
                  >
                    {COUNTRIES_LIST.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Role</label>
                  <select
                    value={formState.role}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, role: e.target.value as WorkerRole }))
                    }
                    className={inputClass}
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Current Stage</label>
                  <select
                    value={formState.currentStage}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, currentStage: e.target.value as DeploymentStage }))
                    }
                    className={inputClass}
                  >
                    {DEPLOYMENT_STAGES.map((st) => (
                      <option key={st} value={st}>
                        {STAGE_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-hairline pt-4 sm:grid-cols-5">
                <div>
                  <label className={labelClass}>CV Selected Date</label>
                  <input
                    type="date"
                    value={formState.cvSelectedDate || ''}
                    onChange={(e) => setFormState((p) => ({ ...p, cvSelectedDate: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Medical Date</label>
                  <input
                    type="date"
                    value={formState.medicalDate || ''}
                    onChange={(e) => setFormState((p) => ({ ...p, medicalDate: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Visa Date</label>
                  <input
                    type="date"
                    value={formState.visaDate || ''}
                    onChange={(e) => setFormState((p) => ({ ...p, visaDate: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Ticket Date</label>
                  <input
                    type="date"
                    value={formState.ticketDate || ''}
                    onChange={(e) => setFormState((p) => ({ ...p, ticketDate: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Departure Date</label>
                  <input
                    type="date"
                    value={formState.departureDate || ''}
                    onChange={(e) => setFormState((p) => ({ ...p, departureDate: e.target.value }))}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div>
                  <label className={labelClass}>Flight Number</label>
                  <input
                    type="text"
                    value={formState.flightNumber || ''}
                    onChange={(e) => setFormState((p) => ({ ...p, flightNumber: e.target.value }))}
                    placeholder="QR 639"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Departure Airport</label>
                  <input
                    type="text"
                    value={formState.departureAirport || ''}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, departureAirport: e.target.value }))
                    }
                    placeholder="Dhaka (DAC)"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Arrival Airport</label>
                  <input
                    type="text"
                    value={formState.arrivalAirport || ''}
                    onChange={(e) => setFormState((p) => ({ ...p, arrivalAirport: e.target.value }))}
                    placeholder="Doha (DOH)"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Employer Label (Non-PII)</label>
                  <input
                    type="text"
                    value={formState.employerLabel || ''}
                    onChange={(e) => setFormState((p) => ({ ...p, employerLabel: e.target.value }))}
                    placeholder="Al Sadd Villa, Doha"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 border-t border-hairline pt-4 sm:grid-cols-3">
                <div>
                  <label className={labelClass}>Status Note (English)</label>
                  <textarea
                    rows={2}
                    value={formState.noteEn || ''}
                    onChange={(e) => setFormState((p) => ({ ...p, noteEn: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Status Note (Arabic)</label>
                  <textarea
                    rows={2}
                    dir="rtl"
                    value={formState.noteAr || ''}
                    onChange={(e) => setFormState((p) => ({ ...p, noteAr: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Status Note (বাংলা)</label>
                  <textarea
                    rows={2}
                    value={formState.noteBn || ''}
                    onChange={(e) => setFormState((p) => ({ ...p, noteBn: e.target.value }))}
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-hairline bg-ivory px-6 py-4">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="min-h-[40px] rounded-lg border border-hairline bg-white px-4 text-sm font-medium text-navy-900 hover:bg-cream"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-navy-900 px-6 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>{editingCode ? 'Save Changes' : 'Create Tracker'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
