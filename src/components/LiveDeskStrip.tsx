import { useEffect, useState } from 'react';
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSun,
  Moon,
  Snowflake,
  Sun,
} from 'lucide-react';
import type { CountryCode, LangCode } from '../data/siteData';
import { FlagIcon, type FlagCode } from './FlagIcon';

interface LiveDeskStripProps {
  country: CountryCode;
  lang: LangCode;
  className?: string;
}

interface DeskMeta {
  code: FlagCode;
  tz: string;
  lat: number;
  lon: number;
  city: Record<LangCode, string>;
}

interface CityWeather {
  tempC: number;
  weatherCode: number;
  isDay: boolean;
}

type WeatherMap = Partial<Record<FlagCode, CityWeather>>;

const WEATHER_CACHE_KEY = 'st_desk_weather_v1';
const WEATHER_TTL_MS = 10 * 60 * 1000;

const DESKS: Record<FlagCode, DeskMeta> = {
  BD: {
    code: 'BD',
    tz: 'Asia/Dhaka',
    lat: 23.8103,
    lon: 90.4125,
    city: { en: 'Dhaka', ar: 'دكا', bn: 'ঢাকা' },
  },
  QA: {
    code: 'QA',
    tz: 'Asia/Qatar',
    lat: 25.2854,
    lon: 51.531,
    city: { en: 'Doha', ar: 'الدوحة', bn: 'দোহা' },
  },
  SA: {
    code: 'SA',
    tz: 'Asia/Riyadh',
    lat: 24.7136,
    lon: 46.6753,
    city: { en: 'Riyadh', ar: 'الرياض', bn: 'রিয়াদ' },
  },
  KW: {
    code: 'KW',
    tz: 'Asia/Kuwait',
    lat: 29.3759,
    lon: 47.9774,
    city: { en: 'Kuwait', ar: 'الكويت', bn: 'কুয়েত' },
  },
  JO: {
    code: 'JO',
    tz: 'Asia/Amman',
    lat: 31.9454,
    lon: 35.9284,
    city: { en: 'Amman', ar: 'عمّان', bn: 'আম্মান' },
  },
};

const DESK_ORDER: FlagCode[] = ['BD', 'QA', 'SA', 'KW', 'JO'];

function describeWeather(code: number, isDay: boolean, lang: LangCode): string {
  if (code === 0) {
    return isDay
      ? lang === 'ar'
        ? 'صافي'
        : lang === 'bn'
          ? 'পরিষ্কার'
          : 'Clear'
      : lang === 'ar'
        ? 'صافي'
        : lang === 'bn'
          ? 'পরিষ্কার'
          : 'Clear';
  }
  if (code === 1 || code === 2) {
    return lang === 'ar' ? 'غائم جزئياً' : lang === 'bn' ? 'আংশিক মেঘলা' : 'Partly Cloudy';
  }
  if (code === 3) {
    return lang === 'ar' ? 'غائم' : lang === 'bn' ? 'মেঘলা' : 'Cloudy';
  }
  if (code === 45 || code === 48) {
    return lang === 'ar' ? 'ضباب' : lang === 'bn' ? 'কুয়াশা' : 'Fog';
  }
  if (code >= 51 && code <= 57) {
    return lang === 'ar' ? 'رذاذ' : lang === 'bn' ? 'গুঁড়ি বৃষ্টি' : 'Drizzle';
  }
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return lang === 'ar' ? 'ممطر' : lang === 'bn' ? 'বৃষ্টি' : 'Rain';
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return lang === 'ar' ? 'ثلوج' : lang === 'bn' ? 'তুষারপাত' : 'Snow';
  }
  if (code >= 95) {
    return lang === 'ar' ? 'رعد' : lang === 'bn' ? 'বজ্রবৃষ্টি' : 'Storm';
  }
  return lang === 'ar' ? 'معتدل' : lang === 'bn' ? 'স্বাভাবিক' : 'Fair';
}

function WeatherIcon({ code, isDay }: { code?: number; isDay?: boolean }) {
  const cls = 'h-3 w-3 shrink-0 text-champagne-300/65 sm:h-3.5 sm:w-3.5';
  if (code === undefined) return <Sun className={cls} aria-hidden="true" />;
  if (code === 0) return isDay ? <Sun className={cls} aria-hidden="true" /> : <Moon className={cls} aria-hidden="true" />;
  if (code === 1 || code === 2) {
    return isDay ? <CloudSun className={cls} aria-hidden="true" /> : <CloudMoon className={cls} aria-hidden="true" />;
  }
  if (code === 3) return <Cloud className={cls} aria-hidden="true" />;
  if (code === 45 || code === 48) return <CloudFog className={cls} aria-hidden="true" />;
  if (code >= 51 && code <= 57) return <CloudDrizzle className={cls} aria-hidden="true" />;
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return <CloudRain className={cls} aria-hidden="true" />;
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return <Snowflake className={cls} aria-hidden="true" />;
  }
  if (code >= 95) return <CloudLightning className={cls} aria-hidden="true" />;
  return <Sun className={cls} aria-hidden="true" />;
}

function formatDeskTime(now: Date, tz: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).formatToParts(now);

  const hour = parts.find((p) => p.type === 'hour')?.value ?? '--';
  const minute = parts.find((p) => p.type === 'minute')?.value ?? '--';
  const dayPeriod = (parts.find((p) => p.type === 'dayPeriod')?.value ?? '').toUpperCase();

  return { clock: `${hour}:${minute}`, period: dayPeriod };
}

function readCachedWeather(): WeatherMap | null {
  try {
    const raw = window.sessionStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { savedAt: number; data: WeatherMap };
    if (!parsed?.savedAt || Date.now() - parsed.savedAt > WEATHER_TTL_MS) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

export function LiveDeskStrip({ country, lang, className = '' }: LiveDeskStripProps) {
  const [now, setNow] = useState<Date>(() => new Date());
  const [weather, setWeather] = useState<WeatherMap>(() =>
    typeof window !== 'undefined' ? readCachedWeather() ?? {} : {}
  );

  // Sync live clock cleanly on minute boundaries (no seconds displayed, saves 98% CPU)
  useEffect(() => {
    let intervalId: number | undefined;
    const msUntilNextMinute = 60_000 - (Date.now() % 60_000) + 50;
    const timeoutId = window.setTimeout(() => {
      setNow(new Date());
      intervalId = window.setInterval(() => {
        setNow(new Date());
      }, 60_000);
    }, msUntilNextMinute);
    return () => {
      window.clearTimeout(timeoutId);
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, []);

  // Fetch live Celsius weather for Bangladesh + all GCC desks in one lightweight request
  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    const loadWeather = async () => {
      try {
        const lats = DESK_ORDER.map((c) => DESKS[c].lat).join(',');
        const lons = DESK_ORDER.map((c) => DESKS[c].lon).join(',');
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,weather_code,is_day&temperature_unit=celsius&timezone=auto`;
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) return;
        const json = await res.json();
        const list = Array.isArray(json) ? json : [json];
        const next: WeatherMap = {};
        DESK_ORDER.forEach((code, idx) => {
          const item = list[idx]?.current;
          if (item && typeof item.temperature_2m === 'number') {
            next[code] = {
              tempC: Math.round(item.temperature_2m),
              weatherCode: typeof item.weather_code === 'number' ? item.weather_code : 0,
              isDay: item.is_day !== 0,
            };
          }
        });
        if (active && Object.keys(next).length > 0) {
          setWeather(next);
          try {
            window.sessionStorage.setItem(
              WEATHER_CACHE_KEY,
              JSON.stringify({ savedAt: Date.now(), data: next })
            );
          } catch {
            // Ignore storage quota errors
          }
        }
      } catch {
        // Keep cached or neutral placeholder silently when network is unavailable
      }
    };

    let bootTimer: number | undefined;
    if (!readCachedWeather()) {
      bootTimer = window.setTimeout(() => {
        void loadWeather();
      }, 700);
    }
    const refreshId = window.setInterval(() => {
      void loadWeather();
    }, WEATHER_TTL_MS);

    return () => {
      active = false;
      if (bootTimer !== undefined) window.clearTimeout(bootTimer);
      controller.abort();
      window.clearInterval(refreshId);
    };
  }, []);

  const renderCell = (code: FlagCode, animateKey?: string) => {
    const desk = DESKS[code];
    const time = formatDeskTime(now, desk.tz);
    const w = weather[code];
    const condition = w ? describeWeather(w.weatherCode, w.isDay, lang) : '';

    return (
      <div
        key={animateKey ?? code}
        className={`flex min-w-0 items-center justify-between gap-1.5 px-2 py-1.5 sm:gap-3 sm:px-3.5 sm:py-2 ${
          animateKey ? 'desk-3d-flip' : ''
        }`}
      >
        {/* Flag + City (ultra-light watermark tone) */}
        <span className="flex min-w-0 items-center gap-1 sm:gap-1.5">
          <FlagIcon code={code} className="h-2.5 w-3.5 shrink-0 opacity-75 sm:h-3 sm:w-4" />
          <span className="truncate text-[10px] font-medium tracking-wide text-white/60 sm:text-[11px]">
            {desk.city[lang]}
          </span>
        </span>

        {/* Inline AM/PM Time + Celsius Weather */}
        <span className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <span
            dir="ltr"
            className="inline-flex items-baseline gap-0.5 tabular-nums"
            aria-label={`${desk.city.en} local time ${time.clock} ${time.period}`}
          >
            <span className="text-[11px] font-medium tracking-tight text-white/75 sm:text-[12.5px]">
              {time.clock}
            </span>
            <span className="text-[8px] font-medium tracking-wider text-champagne-300/65 sm:text-[9px]">
              {time.period}
            </span>
          </span>

          <span className="hidden h-2.5 w-px bg-white/15 sm:inline-block" aria-hidden="true" />

          <span className="inline-flex items-center gap-0.5 sm:gap-1" title={condition || undefined}>
            <WeatherIcon code={w?.weatherCode} isDay={w?.isDay} />
            <span
              dir="ltr"
              className="text-[10px] font-medium text-white/65 tabular-nums sm:text-[11.5px]"
            >
              {w ? `${w.tempC}°C` : '—°C'}
            </span>
            {condition ? (
              <span className="hidden text-[10px] text-white/40 md:inline">
                {condition}
              </span>
            ) : null}
          </span>
        </span>
      </div>
    );
  };

  return (
    <div
      className={`desk-3d-float inline-flex w-full max-w-2xl overflow-hidden rounded-lg border border-white/[0.09] bg-white/[0.025] backdrop-blur-[2px] transition-[background-color,border-color,opacity] duration-300 hover:border-champagne-300/20 hover:bg-white/[0.05] ${className}`}
      role="region"
      aria-label="Live desk time and weather"
    >
      <div className="grid w-full grid-cols-2 items-center divide-x divide-white/[0.1] rtl:divide-x-reverse">
        {renderCell('BD')}
        {renderCell(country, `active-${country}`)}
      </div>
    </div>
  );
}
