import { useEffect, useState } from 'react';
import { BriefcaseBusiness, Check, MessageCircle, Pause, Play, Share2, Video, X } from 'lucide-react';
import {
  COUNTRIES,
  type CandidateCV,
  type LangCode,
} from '../data/siteData';
import { pickCountryName, pickRoleLabel } from '../data/bnContent';
import { getCandidateMedia } from '../data/candidateMedia';
import { getCandidateLocalized } from '../data/bnCandidateContent';
import { UI_COPY } from '../data/i18n';
import { buildCandidateShareUrl, parseVideoUrl } from '../lib/videoUtils';
import { FlagIcon } from './FlagIcon';

interface VideoSessionModalProps {
  candidate: CandidateCV | null;
  lang: LangCode;
  isShortlisted?: boolean;
  onClose: () => void;
  onOpenCv: (candidate: CandidateCV) => void;
  onRequestInterview: (candidate: CandidateCV) => void;
  onToggleShortlist?: (code: string) => void;
  onOpenBag?: () => void;
}

export function VideoSessionModal({
  candidate,
  lang,
  isShortlisted = false,
  onClose,
  onOpenCv,
  onRequestInterview,
  onToggleShortlist,
  onOpenBag,
}: VideoSessionModalProps) {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    setPlaying(false);
    setProgress(0);
    setCopiedLink(false);
  }, [candidate]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          setPlaying(false);
          return 100;
        }
        return prev + 2;
      });
    }, 180);
    return () => window.clearInterval(id);
  }, [playing]);

  useEffect(() => {
    if (!candidate) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [candidate, onClose]);

  if (!candidate) return null;

  const t = UI_COPY[lang];
  const isAr = lang === 'ar';
  const country = COUNTRIES[candidate.country];
  const countryName = pickCountryName(candidate.country, lang);
  const fallbackMedia = getCandidateMedia(candidate.id);
  const photoUrl = candidate.photoUrl || fallbackMedia.photoUrl;
  const videoDuration = candidate.videoDuration || fallbackMedia.videoDuration;
  const loc = getCandidateLocalized(candidate, lang);
  const videoTopic = isAr
    ? candidate.videoTopicAr || fallbackMedia.videoTopicAr
    : loc.videoTopic || fallbackMedia.videoTopic;
  const videoNote = isAr
    ? candidate.videoNoteAr || fallbackMedia.videoNoteAr
    : loc.videoNote || fallbackMedia.videoNote;
  const roleText = pickRoleLabel(candidate.role, lang);
  const parsedVideo = parseVideoUrl(candidate.videoUrl);
  const hasRealVideo = parsedVideo.kind !== 'none';

  const handleCopyShareLink = async () => {
    const shareUrl = buildCandidateShareUrl(candidate.country, candidate.code);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // Clipboard API unavailable in restricted iframe
    }
  };

  const waText = encodeURIComponent(
    isAr
      ? `مرحباً سيف تراك ترافلز، أرغب في مشاهدة الفيديو التعريفي الكامل وحجز جلسة فيديو مباشرة مع المرشحة ${loc.name} (${candidate.code}) — ${country.nameAr}.`
      : lang === 'bn'
        ? `হ্যালো সেফ ট্র্যাক ট্রাভেলস, আমি ${countryName}-এর প্রার্থী ${loc.name} (${candidate.code})-এর পূর্ণ ভিডিও দেখতে ও লাইভ হোয়াটসঅ্যাপ ভিডিও সেশন বুক করতে চাই।`
        : `Hello Safe Track Travels, I would like the full studio video and to schedule a live WhatsApp video session with ${candidate.name} (${candidate.code}) — ${candidate.role} for ${country.name}.`
  );

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-navy-950/75 p-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="video-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-modal-in relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-hairline bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-hairline bg-ivory px-6 py-4">
          <div className="flex items-center gap-2.5 text-sm">
            <Video className="h-4 w-4 text-champagne-600" aria-hidden="true" />
            <span id="video-modal-title" className="font-semibold text-navy-900">
              {loc.name} · {candidate.code}
            </span>
            <FlagIcon code={candidate.country} />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopyShareLink()}
              aria-label={t.copyShareLink}
              title={t.copyShareLink}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                copiedLink
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'border-hairline bg-white text-navy-900 hover:bg-cream'
              }`}
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{t.linkCopied}</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{t.copyShareLink}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close video preview"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-hairline bg-white text-ink hover:bg-cream"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Real Video Player or Studio Preview Frame */}
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-navy-950">
          {parsedVideo.kind === 'youtube' || parsedVideo.kind === 'vimeo' ? (
            <iframe
              src={parsedVideo.embedUrl}
              title={`${candidate.name} - ${videoTopic}`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full border-0 bg-black"
            />
          ) : parsedVideo.kind === 'direct' ? (
            <video
              src={parsedVideo.src}
              controls
              playsInline
              poster={photoUrl}
              className="h-full w-full bg-black object-contain"
            />
          ) : (
            <>
              <img
                src={photoUrl}
                alt={candidate.name}
                referrerPolicy="no-referrer"
                className={`h-full w-full object-cover object-[center_22%] transition-transform duration-700 ${
                  playing ? 'scale-105 opacity-95' : 'opacity-90'
                }`}
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/20 to-navy-950/25"
                aria-hidden="true"
              />

              {/* Center Play / Pause Toggle */}
              <button
                type="button"
                onClick={() => {
                  if (progress >= 100) setProgress(0);
                  setPlaying((p) => !p);
                }}
                aria-label={playing ? 'Pause preview' : 'Play preview'}
                className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-navy-900/75 text-white backdrop-blur-sm transition-transform hover:scale-105 hover:bg-navy-900"
              >
                {playing ? (
                  <Pause className="h-6 w-6" aria-hidden="true" />
                ) : (
                  <Play className="ms-0.5 h-6 w-6 fill-current" aria-hidden="true" />
                )}
              </button>

              {/* Bottom Scrim Info & Progress Bar */}
              <div className="absolute inset-x-0 bottom-0 px-5 pb-4 pt-8 text-white">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xs text-champagne-300">
                      {roleText} · {countryName}
                    </p>
                    <p className="mt-0.5 font-serif-editorial text-xl font-semibold">
                      {videoTopic}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-medium text-white/85 tabular-nums">
                    {videoDuration}
                  </span>
                </div>

                <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/25">
                  <div
                    className="h-full bg-champagne-400 transition-all duration-150"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </>
          )}
        </div>

        {/* Details & Actions */}
        <div className="overflow-y-auto px-6 py-5">
          {hasRealVideo ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-navy-900">{videoTopic}</span>
              <span className="text-champagne-600 font-medium tabular-nums">
                {t.videoReadyLabel} · {videoDuration}
              </span>
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-muted">{t.videoPreviewNotice}</p>
          )}
          <p className="mt-3 text-sm leading-relaxed text-ink">{videoNote}</p>
          <p className="mt-3 text-xs text-muted">
            {t.modalLanguages}:{' '}
            <span className="font-medium text-navy-900">{loc.languages.join(' · ')}</span>
          </p>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => onOpenCv(candidate)}
              className="inline-flex min-h-[42px] items-center justify-center rounded-lg border border-hairline bg-ivory px-4 text-sm font-medium text-navy-900 transition-colors hover:bg-cream whitespace-nowrap"
            >
              {t.viewFullCv}
            </button>
            <div className="flex flex-wrap gap-2">
              <a
                href={`https://api.whatsapp.com/send?phone=${country.whatsapp}&text=${waText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[#128C7E] px-4 text-sm font-semibold text-white transition-opacity hover:opacity-95 whitespace-nowrap"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                {t.bookLiveSession}
              </a>
              <button
                type="button"
                onClick={() => {
                  if (isShortlisted && onOpenBag) {
                    onOpenBag();
                  } else if (onToggleShortlist) {
                    onToggleShortlist(candidate.code);
                  } else {
                    onRequestInterview(candidate);
                  }
                }}
                className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-all whitespace-nowrap ${
                  isShortlisted
                    ? 'bg-gradient-to-b from-champagne-300 via-champagne-400 to-champagne-500 text-navy-950 shadow-sm hover:opacity-95'
                    : 'bg-navy-900 text-white hover:bg-navy-800'
                }`}
              >
                {isShortlisted ? (
                  <Check className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <BriefcaseBusiness className="h-4 w-4" aria-hidden="true" />
                )}
                {isShortlisted
                  ? isAr
                    ? 'في القائمة · عرض'
                    : lang === 'bn'
                      ? 'ব্যাগে আছে · দেখুন'
                      : 'In Bag · View Bag'
                  : isAr
                    ? 'أضف للقائمة'
                    : lang === 'bn'
                      ? 'ব্যাগে যোগ করুন'
                      : 'Add to Bag'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
