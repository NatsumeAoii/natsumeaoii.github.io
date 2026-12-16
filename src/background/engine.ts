// Canvas background engine for the hub. One rAF loop, ten effects.
// The chosen effect is persisted by the settings dialog (localStorage key
// "hub-background") and announced via a "hub:background" window event.

export interface BackgroundDef {
  id: string;
  label: string;
  hint: string;
}

export const BACKGROUNDS: BackgroundDef[] = [
  { id: 'plus-trail', label: 'Plus Trail', hint: 'Dots become pluses under your cursor and fade behind it' },
  { id: 'ledger', label: 'Ledger', hint: 'Ruled notebook paper with a margin line' },
  { id: 'blueprint', label: 'Blueprint', hint: 'Graph-paper grid with heavier major lines' },
  { id: 'halftone', label: 'Halftone', hint: 'Print dots breathing in a slow wave' },
  { id: 'starfield', label: 'Starfield', hint: 'Twinkling stars, a few shaped like pluses' },
  { id: 'constellation', label: 'Constellation', hint: 'Drifting points, connected near your cursor' },
  { id: 'waves', label: 'Waves', hint: 'Slow sine lines rolling across' },
  { id: 'rain', label: 'Rain', hint: 'Fine diagonal rain' },
  { id: 'shapes', label: 'Shapes', hint: 'Drifting outlined geometry' },
  { id: 'aurora', label: 'Aurora', hint: 'Slow pools of accent light' },
  { id: 'golden-a', label: 'Golden A', hint: 'Gold letter As that swell under your cursor' },
];

const STORAGE_KEY = 'hub-background';
const DEFAULT_ID = 'plus-trail';

interface Star { x: number; y: number; r: number; phase: number; speed: number; plus: boolean }
interface Node { x: number; y: number; vx: number; vy: number }
interface Drop { x: number; y: number; len: number; speed: number }
interface Shape { x: number; y: number; size: number; rot: number; vr: number; vx: number; vy: number; kind: number }
interface AItem { x: number; y: number; size: number; rot: number; boxed: boolean; alpha: number }

export function initBackground(canvas: HTMLCanvasElement | null): void {
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let mode = DEFAULT_ID;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && BACKGROUNDS.some((b) => b.id === saved)) mode = saved;
  } catch { /* storage unavailable */ }

  let raf = 0;
  let lastTime = 0;
  let pointer: { x: number; y: number } | null = null;
  let trail: { x: number; y: number; t: number }[] = [];
  let lastTrailPoint: { x: number; y: number } | null = null;

  let stars: Star[] | null = null;
  let nodes: Node[] | null = null;
  let drops: Drop[] | null = null;
  let shapes: Shape[] | null = null;
  let aField: AItem[] | null = null;

  const isDark = () => document.documentElement.getAttribute('data-theme') === 'dark';
  const palette = () => {
    const ink = isDark() ? '236, 233, 225' : '16, 24, 40';
    const accent = isDark() ? '224, 163, 62' : '36, 71, 201';
    return { ink, accent };
  };

  function ensureParticles(w: number, h: number): void {
    if (!stars) {
      const count = Math.min(160, Math.max(60, Math.round((w * h) / 14000)));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.7 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
        speed: 0.6 + Math.random() * 1.6,
        plus: Math.random() < 0.12,
      }));
    }
    if (!nodes) {
      const count = Math.min(70, Math.max(36, Math.round((w * h) / 26000)));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 22,
        vy: (Math.random() - 0.5) * 22,
      }));
    }
    if (!drops) {
      const count = Math.min(130, Math.max(60, Math.round((w * h) / 16000)));
      drops = Array.from({ length: count }, () => ({
        x: Math.random() * (w + 100),
        y: Math.random() * h,
        len: 10 + Math.random() * 8,
        speed: 380 + Math.random() * 240,
      }));
    }
    if (!shapes) {
      shapes = Array.from({ length: 24 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        size: 5 + Math.random() * 9,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.5,
        vx: (Math.random() - 0.5) * 18,
        vy: (Math.random() - 0.5) * 18,
        kind: Math.floor(Math.random() * 4),
      }));
    }
    if (!aField) {
      aField = [];
      const CELL = 64;
      for (let cy = CELL / 2; cy < h; cy += CELL) {
        for (let cx = CELL / 2; cx < w; cx += CELL) {
          if (Math.random() < 0.28) continue;
          aField.push({
            x: cx + (Math.random() - 0.5) * 28,
            y: cy + (Math.random() - 0.5) * 28,
            size: 13 + Math.random() * 10,
            rot: (Math.random() - 0.5) * 0.35,
            boxed: Math.random() < 0.3,
            alpha: 0.16 + Math.random() * 0.16,
          });
        }
      }
    }
  }

  function resetParticles(): void {
    stars = null;
    nodes = null;
    drops = null;
    shapes = null;
    aField = null;
  }

  function drawPlusTrail(w: number, h: number, now: number, ink: string, accent: string): void {
    const SPACING = 28;
    const RADIUS = 120;
    while (trail.length && now - trail[0].t > 1100) trail.shift();
    const influences = new Map<string, number>();
    for (const p of trail) {
      const taper = 1 - (now - p.t) / 1100;
      const strength = Math.pow(Math.max(taper, 0), 1.6);
      const gx0 = Math.max(0, Math.floor((p.x - RADIUS) / SPACING));
      const gx1 = Math.ceil((p.x + RADIUS) / SPACING);
      const gy0 = Math.max(0, Math.floor((p.y - RADIUS) / SPACING));
      const gy1 = Math.ceil((p.y + RADIUS) / SPACING);
      for (let gy = gy0; gy <= gy1; gy++) {
        for (let gx = gx0; gx <= gx1; gx++) {
          const cx = gx * SPACING + SPACING / 2;
          const cy = gy * SPACING + SPACING / 2;
          const d = Math.hypot(cx - p.x, cy - p.y);
          if (d < RADIUS) {
            const v = (1 - d / RADIUS) * strength;
            const key = `${gx},${gy}`;
            if (v > (influences.get(key) ?? 0)) influences.set(key, v);
          }
        }
      }
    }
    let row = 0;
    for (let y = SPACING / 2; y < h; y += SPACING, row++) {
      let col = 0;
      for (let x = SPACING / 2; x < w; x += SPACING, col++) {
        let t = influences.get(`${col},${row}`) ?? 0;
        if (pointer && !reduced) {
          const dist = Math.hypot(x - pointer.x, y - pointer.y);
          if (dist < RADIUS) t = Math.max(t, 1 - dist / RADIUS);
        }
        if (t > 0.02) {
          const arm = 1.5 + t * 4;
          ctx.strokeStyle = `rgba(${accent}, ${0.25 + 0.5 * t})`;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(x - arm, y);
          ctx.lineTo(x + arm, y);
          ctx.moveTo(x, y - arm);
          ctx.lineTo(x, y + arm);
          ctx.stroke();
        } else {
          ctx.fillStyle = `rgba(${ink}, ${isDark() ? 0.16 : 0.18})`;
          ctx.beginPath();
          ctx.arc(x, y, 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  function draw(now: number, dt: number, w: number, h: number): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ensureParticles(w, h);
    const { ink, accent } = palette();

    switch (mode) {
      case 'ledger': {
        ctx.fillStyle = `rgba(${ink}, 0.10)`;
        for (let y = 16; y < h; y += 32) ctx.fillRect(0, y, w, 1);
        ctx.fillStyle = `rgba(${accent}, 0.22)`;
        ctx.fillRect(64, 0, 1, h);
        break;
      }
      case 'blueprint': {
        ctx.fillStyle = `rgba(${accent}, 0.10)`;
        for (let x = 0; x <= w; x += 28) ctx.fillRect(x, 0, 1, h);
        for (let y = 0; y <= h; y += 28) ctx.fillRect(0, y, w, 1);
        ctx.fillStyle = `rgba(${accent}, 0.28)`;
        for (let x = 0; x <= w; x += 140) ctx.fillRect(x, 0, 1, h);
        for (let y = 0; y <= h; y += 140) ctx.fillRect(0, y, w, 1);
        ctx.fillStyle = `rgba(${accent}, 0.4)`;
        for (let x = 0; x <= w; x += 140) {
          for (let y = 0; y <= h; y += 140) {
            ctx.beginPath();
            ctx.arc(x, y, 1.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        break;
      }
      case 'halftone': {
        const phase = reduced ? 0 : now / 900;
        const SP = 24;
        for (let y = SP / 2; y < h; y += SP) {
          for (let x = SP / 2; x < w; x += SP) {
            const v = 0.5 + 0.5 * Math.sin(x * 0.012 + y * 0.017 + phase);
            ctx.fillStyle = `rgba(${ink}, ${0.1 + v * 0.28})`;
            ctx.beginPath();
            ctx.arc(x, y, 0.8 + v * 2.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        break;
      }
      case 'starfield': {
        for (const s of stars!) {
          const tw = reduced ? 0.8 : 0.35 + 0.65 * Math.abs(Math.sin(now * 0.001 * s.speed + s.phase));
          if (s.plus) {
            const arm = 3.5 * s.r;
            ctx.strokeStyle = `rgba(${accent}, ${0.6 * tw})`;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(s.x - arm, s.y);
            ctx.lineTo(s.x + arm, s.y);
            ctx.moveTo(s.x, s.y - arm);
            ctx.lineTo(s.x, s.y + arm);
            ctx.stroke();
          } else {
            ctx.fillStyle = `rgba(${ink}, ${0.45 * tw})`;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        break;
      }
      case 'constellation': {
        const pts = nodes!;
        if (!reduced) {
          for (const p of pts) {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            if (p.x < -10) p.x = w + 10;
            if (p.x > w + 10) p.x = -10;
            if (p.y < -10) p.y = h + 10;
            if (p.y > h + 10) p.y = -10;
          }
        }
        for (let i = 0; i < pts.length; i++) {
          for (let j = i + 1; j < pts.length; j++) {
            const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
            if (d < 130) {
              ctx.strokeStyle = `rgba(${ink}, ${(1 - d / 130) * 0.18})`;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(pts[i].x, pts[i].y);
              ctx.lineTo(pts[j].x, pts[j].y);
              ctx.stroke();
            }
          }
        }
        if (pointer && !reduced) {
          for (const p of pts) {
            const d = Math.hypot(p.x - pointer.x, p.y - pointer.y);
            if (d < 170) {
              ctx.strokeStyle = `rgba(${accent}, ${(1 - d / 170) * 0.5})`;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(pointer.x, pointer.y);
              ctx.stroke();
            }
          }
        }
        for (const p of pts) {
          const near = pointer && Math.hypot(p.x - pointer.x, p.y - pointer.y) < 170;
          ctx.fillStyle = near ? `rgba(${accent}, 0.7)` : `rgba(${ink}, 0.45)`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'waves': {
        for (let i = 0; i < 5; i++) {
          const baseY = h * (0.3 + i * 0.1);
          const amp = 14 + i * 3;
          const freq = 0.008 + i * 0.0015;
          const phase = reduced ? 0 : now * 0.0006 * (i + 1);
          ctx.strokeStyle = i === 2 ? `rgba(${accent}, 0.3)` : `rgba(${ink}, 0.14)`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          for (let x = 0; x <= w; x += 8) {
            const y = baseY + Math.sin(x * freq + phase) * amp;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        break;
      }
      case 'rain': {
        ctx.strokeStyle = `rgba(${ink}, 0.28)`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (const d of drops!) {
          if (!reduced) {
            d.y += d.speed * dt;
            d.x -= d.speed * 0.18 * dt;
            if (d.y > h + 20) {
              d.y = -20;
              d.x = Math.random() * (w + 100);
            }
          }
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x - d.len * 0.18, d.y + d.len);
        }
        ctx.stroke();
        break;
      }
      case 'shapes': {
        for (const [idx, s] of shapes!.entries()) {
          if (!reduced) {
            s.x += s.vx * dt;
            s.y += s.vy * dt;
            s.rot += s.vr * dt;
            if (s.x < -20) s.x = w + 20;
            if (s.x > w + 20) s.x = -20;
            if (s.y < -20) s.y = h + 20;
            if (s.y > h + 20) s.y = -20;
          }
          ctx.save();
          ctx.translate(s.x, s.y);
          ctx.rotate(s.rot);
          ctx.strokeStyle = idx % 4 === 0 ? `rgba(${accent}, 0.45)` : `rgba(${ink}, 0.3)`;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          if (s.kind === 0) {
            ctx.arc(0, 0, s.size, 0, Math.PI * 2);
          } else if (s.kind === 1) {
            ctx.moveTo(0, -s.size);
            ctx.lineTo(s.size, s.size * 0.8);
            ctx.lineTo(-s.size, s.size * 0.8);
            ctx.closePath();
          } else if (s.kind === 2) {
            ctx.rect(-s.size * 0.8, -s.size * 0.8, s.size * 1.6, s.size * 1.6);
          } else {
            ctx.moveTo(-s.size, 0);
            ctx.lineTo(s.size, 0);
            ctx.moveTo(0, -s.size);
            ctx.lineTo(0, s.size);
          }
          ctx.stroke();
          ctx.restore();
        }
        break;
      }
      case 'aurora': {
        const blobs = 3;
        for (let i = 0; i < blobs; i++) {
          const t = reduced ? 0 : now;
          const cx = w * (0.3 + 0.18 * Math.sin(t * 0.00011 + i * 2.1));
          const cy = h * (0.35 + 0.22 * Math.cos(t * 0.00013 + i * 1.7));
          const r = Math.max(w, h) * 0.45;
          const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
          const col = i === 1 ? ink : accent;
          g.addColorStop(0, `rgba(${col}, ${i === 1 ? 0.07 : 0.13})`);
          g.addColorStop(1, `rgba(${col}, 0)`);
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
        }
        break;
      }
      case 'golden-a': {
        const gold = isDark() ? '224, 163, 62' : '176, 114, 22';
        while (trail.length && now - trail[0].t > 1100) trail.shift();
        for (const g of aField!) {
          let t = 0;
          if (pointer && !reduced) {
            const pd = Math.hypot(g.x - pointer.x, g.y - pointer.y);
            if (pd < 150) t = Math.max(t, 1 - pd / 150);
          }
          for (const p of trail) {
            const age = (now - p.t) / 1100;
            if (age >= 1) continue;
            const strength = Math.pow(1 - age, 1.6);
            const d = Math.hypot(g.x - p.x, g.y - p.y);
            if (d < 150) t = Math.max(t, (1 - d / 150) * strength);
          }
          const size = g.size * (1 + t * 0.55);
          const alpha = g.alpha + t * (0.95 - g.alpha);
          ctx.save();
          ctx.translate(g.x, g.y);
          ctx.rotate(g.rot + t * 0.12);
          if (g.boxed) {
            ctx.strokeStyle = `rgba(${gold}, ${alpha * 0.55})`;
            ctx.lineWidth = 1;
            const half = size * 0.62;
            ctx.beginPath();
            if (typeof ctx.roundRect === 'function') ctx.roundRect(-half, -half, half * 2, half * 2, 5);
            else ctx.rect(-half, -half, half * 2, half * 2);
            ctx.stroke();
          }
          ctx.font = `600 ${size}px "Source Serif 4", Georgia, serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = `rgba(${gold}, ${alpha})`;
          ctx.fillText('A', 0, size * 0.06);
          ctx.restore();
        }
        break;
      }
      default: {
        drawPlusTrail(w, h, now, ink, accent);
      }
    }
  }

  function needsLoop(): boolean {
    if (reduced) return false;
    if (mode === 'ledger' || mode === 'blueprint') return false;
    if (mode === 'plus-trail' || mode === 'golden-a') return trail.length > 0;
    return true;
  }

  function frame(now: number): void {
    raf = 0;
    const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0;
    lastTime = now;
    draw(now, dt, window.innerWidth, window.innerHeight);
    if (needsLoop()) schedule();
  }

  function schedule(): void {
    if (!raf) raf = window.requestAnimationFrame(frame);
  }

  window.addEventListener('pointermove', (e) => {
    pointer = { x: e.clientX, y: e.clientY };
    if ((mode === 'plus-trail' || mode === 'golden-a') && !reduced) {
      if (!lastTrailPoint || Math.hypot(e.clientX - lastTrailPoint.x, e.clientY - lastTrailPoint.y) > 6) {
        trail.push({ x: e.clientX, y: e.clientY, t: performance.now() });
        lastTrailPoint = { x: e.clientX, y: e.clientY };
      }
      schedule();
    } else if (mode === 'constellation' && !reduced) {
      schedule();
    }
  }, { passive: true });

  document.addEventListener('mouseleave', () => {
    pointer = null;
    if (mode === 'plus-trail' || mode === 'golden-a') schedule();
  });
  window.addEventListener('blur', () => {
    pointer = null;
    if (mode === 'plus-trail' || mode === 'golden-a') schedule();
  });
  window.addEventListener('resize', () => {
    resetParticles();
    schedule();
  });
  new MutationObserver(() => schedule()).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  window.addEventListener('hub:background', (e) => {
    const detail = (e as CustomEvent<string>).detail;
    if (BACKGROUNDS.some((b) => b.id === detail)) {
      mode = detail;
      trail = [];
      lastTrailPoint = null;
      schedule();
    }
  });

  draw(performance.now(), 0, window.innerWidth, window.innerHeight);
  if (needsLoop()) schedule();
}
