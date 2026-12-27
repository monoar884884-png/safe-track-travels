export type ParsedVideo =
  | { kind: 'youtube'; embedUrl: string }
  | { kind: 'vimeo'; embedUrl: string }
  | { kind: 'direct'; src: string }
  | { kind: 'none' };

const YOUTUBE_ID_RE = /^[a-zA-Z0-9_-]{11}$/;
const VIMEO_ID_RE = /^\d{6,12}$/;

export function isValidHttpsVideoUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (trimmed.length > 500) return false;
  try {
    const u = new URL(trimmed);
    return u.protocol === 'https:';
  } catch {
    return false;
  }
}

export function parseVideoUrl(raw?: string | null): ParsedVideo {
  if (!raw) return { kind: 'none' };
  const trimmed = raw.trim();
  if (!trimmed || !trimmed.startsWith('https://')) return { kind: 'none' };

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return { kind: 'none' };
  }

  const host = url.hostname.toLowerCase().replace(/^www\./, '');

  // YouTube (watch, youtu.be, shorts, embed)
  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
    const vParam = url.searchParams.get('v');
    if (vParam && YOUTUBE_ID_RE.test(vParam)) {
      return {
        kind: 'youtube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${vParam}?rel=0&modestbranding=1`,
      };
    }
    const parts = url.pathname.split('/').filter(Boolean);
    if ((parts[0] === 'embed' || parts[0] === 'shorts') && parts[1] && YOUTUBE_ID_RE.test(parts[1])) {
      return {
        kind: 'youtube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${parts[1]}?rel=0&modestbranding=1`,
      };
    }
  }

  if (host === 'youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0];
    if (id && YOUTUBE_ID_RE.test(id)) {
      return {
        kind: 'youtube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`,
      };
    }
  }

  // Vimeo (vimeo.com/{id} or player.vimeo.com/video/{id})
  if (host === 'vimeo.com') {
    const id = url.pathname.split('/').filter(Boolean)[0];
    if (id && VIMEO_ID_RE.test(id)) {
      return {
        kind: 'vimeo',
        embedUrl: `https://player.vimeo.com/video/${id}`,
      };
    }
  }

  if (host === 'player.vimeo.com') {
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts[0] === 'video' && parts[1] && VIMEO_ID_RE.test(parts[1])) {
      return {
        kind: 'vimeo',
        embedUrl: `https://player.vimeo.com/video/${parts[1]}`,
      };
    }
  }

  // Direct HTTPS video files (MP4, WebM, MOV, OGG)
  if (/\.(mp4|webm|mov|ogg)(\?.*)?$/i.test(url.pathname + url.search)) {
    return { kind: 'direct', src: url.toString() };
  }

  return { kind: 'none' };
}

export function buildCandidateShareUrl(country: string, code: string): string {
  if (typeof window === 'undefined') {
    return `https://safetracktravels.com/?view=cvs&country=${encodeURIComponent(country)}&cv=${encodeURIComponent(code)}`;
  }
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('view', 'cvs');
  url.searchParams.set('country', country);
  url.searchParams.set('cv', code);
  return url.toString();
}
