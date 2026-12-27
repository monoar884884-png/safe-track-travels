import { useEffect, useRef } from 'react';

interface HeroGlobeCanvasProps {
  activeCountry: 'QA' | 'SA' | 'KW' | 'JO';
}

interface RibbonConfig {
  yRatio: number;
  ampRatio: number;
  freq: number;
  speed: number;
  phaseOffset: number;
  alpha: number;
  width: number;
  brassMix: number;
}

interface Mote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
  alpha: number;
}

// Each GCC desk gently shifts the ambient light temperature, horizon elevation,
// and silk ribbon focal angle so switching countries feels bespoke and alive.
const DESK_MOOD: Record<
  HeroGlobeCanvasProps['activeCountry'],
  { lightX: number; lightY: number; tilt: number; warmth: [number, number, number]; accentHue: [number, number, number] }
> = {
  QA: { lightX: 0.82, lightY: 0.24, tilt: -0.06, warmth: [216, 187, 116], accentHue: [38, 78, 152] },
  SA: { lightX: 0.76, lightY: 0.30, tilt: 0.04, warmth: [226, 198, 130], accentHue: [26, 74, 136] },
  KW: { lightX: 0.86, lightY: 0.20, tilt: -0.10, warmth: [236, 214, 156], accentHue: [34, 86, 168] },
  JO: { lightX: 0.72, lightY: 0.28, tilt: 0.08, warmth: [212, 182, 118], accentHue: [42, 74, 140] },
};

const RIBBONS: RibbonConfig[] = [
  { yRatio: 0.76, ampRatio: 0.065, freq: 1.35, speed: 0.22, phaseOffset: 0.0, alpha: 0.28, width: 1.35, brassMix: 1.0 },
  { yRatio: 0.80, ampRatio: 0.055, freq: 1.15, speed: 0.18, phaseOffset: 1.4, alpha: 0.19, width: 1.0, brassMix: 0.85 },
  { yRatio: 0.84, ampRatio: 0.048, freq: 1.55, speed: 0.25, phaseOffset: 2.7, alpha: 0.14, width: 0.85, brassMix: 0.7 },
  { yRatio: 0.22, ampRatio: 0.045, freq: 1.10, speed: 0.16, phaseOffset: 3.9, alpha: 0.15, width: 0.9, brassMix: 0.9 },
  { yRatio: 0.27, ampRatio: 0.036, freq: 1.42, speed: 0.20, phaseOffset: 5.1, alpha: 0.10, width: 0.75, brassMix: 0.6 },
];

export function HeroGlobeCanvas({ activeCountry }: HeroGlobeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetMoodRef = useRef(DESK_MOOD[activeCountry]);
  const rippleRef = useRef(0);

  useEffect(() => {
    targetMoodRef.current = DESK_MOOD[activeCountry];
    rippleRef.current = 1;
  }, [activeCountry]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animId = 0;
    let t = 0;
    let isVisible = true;
    let isTabVisible = !document.hidden;
    let width = 0;
    let height = 0;
    let isMobile = false;

    // Smoothly interpolated mood state
    const mood = {
      lightX: targetMoodRef.current.lightX,
      lightY: targetMoodRef.current.lightY,
      tilt: targetMoodRef.current.tilt,
      wr: targetMoodRef.current.warmth[0],
      wg: targetMoodRef.current.warmth[1],
      wb: targetMoodRef.current.warmth[2],
      ar: targetMoodRef.current.accentHue[0],
      ag: targetMoodRef.current.accentHue[1],
      ab: targetMoodRef.current.accentHue[2],
    };

    // Subtle drifting golden dust motes concentrated outside the main reading zone
    const motes: Mote[] = Array.from({ length: 22 }, (_, i) => {
      const seed = (i + 1) * 97.31;
      const frac = (v: number) => v - Math.floor(v);
      return {
        x: 0.42 + frac(Math.sin(seed) * 43758.5453) * 0.56,
        y: frac(Math.cos(seed * 1.3) * 24634.6345),
        r: 0.7 + frac(Math.sin(seed * 2.1) * 19384.2) * 1.45,
        vx: (frac(Math.sin(seed * 3.7) * 8192.1) - 0.5) * 0.00018,
        vy: -(0.00014 + frac(Math.cos(seed * 4.9) * 5123.7) * 0.00024),
        phase: frac(seed) * Math.PI * 2,
        alpha: 0.16 + frac(Math.sin(seed * 5.3) * 3271.9) * 0.34,
      };
    });

    // Pre-rendered radial glow sprite so we never allocate 22 gradients every frame
    const moteSprite = document.createElement('canvas');
    moteSprite.width = 32;
    moteSprite.height = 32;
    const msCtx = moteSprite.getContext('2d');
    if (msCtx) {
      const mg = msCtx.createRadialGradient(16, 16, 0, 16, 16, 16);
      mg.addColorStop(0, 'rgba(255, 244, 214, 1)');
      mg.addColorStop(0.38, 'rgba(218, 188, 120, 0.45)');
      mg.addColorStop(1, 'rgba(218, 188, 120, 0)');
      msCtx.fillStyle = mg;
      msCtx.fillRect(0, 0, 32, 32);
    }

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      width = parent.clientWidth;
      height = parent.clientHeight;
      isMobile = width < 640;
      const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.15 : 1.5);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawRibbon = (cfg: RibbonConfig, time: number, rippleBoost: number) => {
      const steps = isMobile ? 28 : 48;
      const baseY = height * (cfg.yRatio + mood.tilt * 0.18);
      const amp = height * cfg.ampRatio * (1 + rippleBoost * 0.28);
      const points: { x: number; y: number }[] = [];

      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = u * width;
        const wave1 = Math.sin(u * Math.PI * cfg.freq + time * cfg.speed + cfg.phaseOffset);
        const wave2 = Math.cos(u * Math.PI * (cfg.freq * 0.62) - time * cfg.speed * 0.7 + cfg.phaseOffset);
        const swell = 0.65 + 0.35 * Math.sin(u * Math.PI);
        const y = baseY + (wave1 * 0.68 + wave2 * 0.32) * amp * swell;
        points.push({ x, y });
      }

      // 1) Soft luminous silk ribbon sheen underneath (delicate vertical fill veil)
      const gradFill = ctx.createLinearGradient(0, baseY - amp, 0, baseY + amp * 2.4);
      const wr = Math.round(mood.wr);
      const wg = Math.round(mood.wg);
      const wb = Math.round(mood.wb);
      gradFill.addColorStop(0, `rgba(${wr}, ${wg}, ${wb}, ${cfg.alpha * (isMobile ? 0.14 : 0.18)})`);
      gradFill.addColorStop(1, `rgba(${wr}, ${wg}, ${wb}, 0)`);

      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        const prev = points[i - 1];
        const curr = points[i];
        const mx = (prev.x + curr.x) * 0.5;
        const my = (prev.y + curr.y) * 0.5;
        ctx.quadraticCurveTo(prev.x, prev.y, mx, my);
      }
      const last = points[points.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.lineTo(width, baseY + amp * 2.2);
      ctx.lineTo(0, baseY + amp * 2.2);
      ctx.closePath();
      ctx.fillStyle = gradFill;
      ctx.fill();

      // 2) Flowing highlight stroke with traveling champagne glint
      const shimmerPos = ((time * (0.14 + cfg.speed * 0.18) + cfg.phaseOffset * 0.2) % 1.6) - 0.3;
      const strokeGrad = ctx.createLinearGradient(0, 0, width, 0);
      const leftFade = isMobile ? 0.02 : 0.08;
      strokeGrad.addColorStop(0, `rgba(${wr}, ${wg}, ${wb}, 0)`);
      strokeGrad.addColorStop(0.28, `rgba(${wr}, ${wg}, ${wb}, ${cfg.alpha * leftFade})`);

      const sStart = Math.max(0.01, Math.min(0.95, shimmerPos - 0.16));
      const sMid = Math.max(0.02, Math.min(0.97, shimmerPos));
      const sEnd = Math.max(0.03, Math.min(0.99, shimmerPos + 0.16));
      if (shimmerPos > -0.1 && shimmerPos < 1.1) {
        strokeGrad.addColorStop(sStart, `rgba(${wr}, ${wg}, ${wb}, ${cfg.alpha * 0.32})`);
        strokeGrad.addColorStop(sMid, `rgba(255, 244, 214, ${Math.min(0.88, cfg.alpha * (1.85 + rippleBoost * 0.6))})`);
        strokeGrad.addColorStop(sEnd, `rgba(${wr}, ${wg}, ${wb}, ${cfg.alpha * 0.32})`);
      }
      strokeGrad.addColorStop(1, `rgba(${wr}, ${wg}, ${wb}, ${cfg.alpha * (isMobile ? 0.18 : 0.26)})`);

      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        const prev = points[i - 1];
        const curr = points[i];
        const mx = (prev.x + curr.x) * 0.5;
        const my = (prev.y + curr.y) * 0.5;
        ctx.quadraticCurveTo(prev.x, prev.y, mx, my);
      }
      ctx.lineTo(last.x, last.y);
      ctx.strokeStyle = strokeGrad;
      ctx.lineWidth = cfg.width * (1 + rippleBoost * 0.18);
      ctx.stroke();
    };

    const drawCompassDial = (time: number, rippleBoost: number) => {
      // Positioned cleanly in the upper-right architectural perimeter, clear of hero text
      const cx = isMobile ? width * 1.04 : width * 0.92;
      const cy = isMobile ? height * 0.16 : height * 0.22;
      const radius = isMobile ? Math.min(width, height) * 0.44 : Math.min(width, height) * 0.48;
      const wr = Math.round(mood.wr);
      const wg = Math.round(mood.wg);
      const wb = Math.round(mood.wb);

      ctx.save();
      ctx.translate(cx, cy);

      // Outer serene architectural ring
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${wr}, ${wg}, ${wb}, 0.12)`;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Inner counter-rotating horizon ring
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.72, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.lineWidth = 0.85;
      ctx.stroke();

      // Rotating partial champagne highlight arc
      const rot = time * 0.09 + mood.tilt * 4;
      ctx.beginPath();
      ctx.arc(0, 0, radius, rot, rot + 0.95);
      ctx.strokeStyle = `rgba(255, 240, 200, ${0.28 + rippleBoost * 0.22})`;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Subtle watchmaker graduation ticks (calm, minimal)
      ctx.rotate(time * 0.018);
      const tickCount = 36;
      for (let i = 0; i < tickCount; i++) {
        const angle = (i / tickCount) * Math.PI * 2;
        const isMajor = i % 3 === 0;
        const r0 = radius * (isMajor ? 0.84 : 0.88);
        const r1 = radius * 0.92;
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle) * r0, Math.sin(angle) * r0);
        ctx.lineTo(Math.cos(angle) * r1, Math.sin(angle) * r1);
        ctx.strokeStyle = isMajor
          ? `rgba(${wr}, ${wg}, ${wb}, 0.18)`
          : 'rgba(255, 255, 255, 0.06)';
        ctx.lineWidth = isMajor ? 1 : 0.7;
        ctx.stroke();
      }

      // Country-switch serene expanding ripple ring
      if (rippleBoost > 0.01) {
        const p = 1 - rippleBoost;
        ctx.beginPath();
        ctx.arc(0, 0, radius * (0.45 + p * 0.78), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${wr}, ${wg}, ${wb}, ${rippleBoost * 0.28})`;
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }

      ctx.restore();
    };

    const draw = () => {
      if (!width || !height) return;
      ctx.clearRect(0, 0, width, height);

      // Smoothly lerp mood toward the active GCC country
      const target = targetMoodRef.current;
      const k = prefersReduced ? 1 : 0.04;
      mood.lightX += (target.lightX - mood.lightX) * k;
      mood.lightY += (target.lightY - mood.lightY) * k;
      mood.tilt += (target.tilt - mood.tilt) * k;
      mood.wr += (target.warmth[0] - mood.wr) * k;
      mood.wg += (target.warmth[1] - mood.wg) * k;
      mood.wb += (target.warmth[2] - mood.wb) * k;
      mood.ar += (target.accentHue[0] - mood.ar) * k;
      mood.ag += (target.accentHue[1] - mood.ag) * k;
      mood.ab += (target.accentHue[2] - mood.ab) * k;

      rippleRef.current = Math.max(0, rippleRef.current - (prefersReduced ? 1 : 0.012));
      const ripple = rippleRef.current;

      const wr = Math.round(mood.wr);
      const wg = Math.round(mood.wg);
      const wb = Math.round(mood.wb);
      const ar = Math.round(mood.ar);
      const ag = Math.round(mood.ag);
      const ab = Math.round(mood.ab);

      // 1) Velvety ambient aurora light fields (deep architectural depth)
      const driftX = Math.sin(t * 0.16) * 0.045;
      const driftY = Math.cos(t * 0.13) * 0.035;

      const goldOrb = ctx.createRadialGradient(
        width * (mood.lightX + driftX),
        height * (mood.lightY + driftY),
        0,
        width * (mood.lightX + driftX),
        height * (mood.lightY + driftY),
        Math.max(width, height) * (isMobile ? 0.65 : 0.56)
      );
      goldOrb.addColorStop(0, `rgba(${wr}, ${wg}, ${wb}, ${0.19 + ripple * 0.06})`);
      goldOrb.addColorStop(0.42, `rgba(${wr}, ${wg}, ${wb}, 0.06)`);
      goldOrb.addColorStop(1, 'rgba(5, 15, 36, 0)');
      ctx.fillStyle = goldOrb;
      ctx.fillRect(0, 0, width, height);

      const sapphireOrb = ctx.createRadialGradient(
        width * (0.28 - driftX * 0.8),
        height * (0.86 + driftY * 0.6),
        0,
        width * (0.28 - driftX * 0.8),
        height * (0.86 + driftY * 0.6),
        Math.max(width, height) * 0.58
      );
      sapphireOrb.addColorStop(0, `rgba(${ar}, ${ag}, ${ab}, 0.24)`);
      sapphireOrb.addColorStop(0.55, `rgba(${ar}, ${ag}, ${ab}, 0.07)`);
      sapphireOrb.addColorStop(1, 'rgba(5, 15, 36, 0)');
      ctx.fillStyle = sapphireOrb;
      ctx.fillRect(0, 0, width, height);

      // 2) Refined precision compass perimeter ring (upper-right)
      drawCompassDial(t, ripple);

      // 3) Flowing champagne silk horizon ribbons
      for (let i = 0; i < RIBBONS.length; i++) {
        drawRibbon(RIBBONS[i], t, ripple);
      }

      // 4) Whisper-quiet ambient golden dust motes using cached sprite
      const moteCount = isMobile ? 8 : 16;
      for (let i = 0; i < moteCount; i++) {
        const m = motes[i];
        if (!prefersReduced) {
          m.x += m.vx + Math.sin(t * 0.35 + m.phase) * 0.00009;
          m.y += m.vy;
          if (m.y < -0.04) {
            m.y = 1.04;
            m.x = 0.45 + ((i * 37) % 52) / 100;
          }
          if (m.x < 0.35) m.x = 0.98;
          if (m.x > 1.02) m.x = 0.42;
        }

        const twinkle = 0.55 + 0.45 * Math.sin(t * 1.15 + m.phase);
        const mx = m.x * width;
        const my = m.y * height;
        const size = m.r * 6.8;
        ctx.globalAlpha = m.alpha * twinkle * (isMobile ? 0.65 : 0.9);
        ctx.drawImage(moteSprite, mx - size * 0.5, my - size * 0.5, size, size);
      }
      ctx.globalAlpha = 1;

      // 5) Soft readability vignette masking the text column so headlines remain effortless to read
      ctx.globalCompositeOperation = 'destination-out';
      const readMask = ctx.createRadialGradient(
        width * (isMobile ? 0.34 : 0.25),
        height * (isMobile ? 0.38 : 0.46),
        Math.min(width, height) * 0.08,
        width * (isMobile ? 0.34 : 0.25),
        height * (isMobile ? 0.38 : 0.46),
        Math.max(width, height) * (isMobile ? 0.58 : 0.48)
      );
      readMask.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
      readMask.addColorStop(0.55, 'rgba(0, 0, 0, 0.30)');
      readMask.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = readMask;
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'source-over';
    };

    let lastFrameTime = 0;
    const tick = (now: number) => {
      if (!isVisible || !isTabVisible || prefersReduced) {
        animId = 0;
        return;
      }
      const minDelta = isMobile ? 40 : 22; // ~25fps mobile / ~45fps desktop for cool battery & instant feel
      if (now - lastFrameTime >= minDelta) {
        lastFrameTime = now;
        t += isMobile ? 0.032 : 0.022;
        draw();
      }
      animId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!prefersReduced && isVisible && isTabVisible && !animId) {
        animId = window.requestAnimationFrame(tick);
      }
    };

    const stopLoop = () => {
      if (animId) {
        window.cancelAnimationFrame(animId);
        animId = 0;
      }
    };

    const onVisibility = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible) startLoop();
      else stopLoop();
    };

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              isVisible = entries[0]?.isIntersecting ?? true;
              if (isVisible) startLoop();
              else stopLoop();
            },
            { threshold: 0.01 }
          )
        : null;

    resize();
    draw();
    // Let hero text & image finish first paint before spinning the animation loop
    const startDelay = window.setTimeout(startLoop, 220);
    observer?.observe(canvas);
    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearTimeout(startDelay);
      stopLoop();
      observer?.disconnect();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
  );
}
