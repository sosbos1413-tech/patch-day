import { HERD } from '../data/balance';
import { nextFloat, seedToState, type RngHolder } from './rng';

export interface Vec {
  x: number;
  y: number;
}

export interface Sheep {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** اتجاه التجوال (راديان). */
  heading: number;
  /** دخلت الحظيرة (تبقى فيها). */
  inPen: boolean;
}

export interface HerdState extends RngHolder {
  time: number;
  duration: number;
  shepherd: Vec;
  sheep: Sheep[];
  over: boolean;
}

/** إدخال الإطار: هدف الراعي بإحداثيات العالم، أو null إذا لا إصبع. */
export interface HerdInput {
  target: Vec | null;
}

export interface HerdResult {
  saved: number;
  lost: number;
  total: number;
}

export function isInPen(x: number, y: number): boolean {
  return (
    x >= HERD.PEN_X &&
    x <= HERD.PEN_X + HERD.PEN_W &&
    y >= HERD.PEN_Y &&
    y <= HERD.PEN_Y + HERD.PEN_H
  );
}

export function createHerd(seed: number): HerdState {
  const state: HerdState = {
    rngState: seedToState(seed),
    time: 0,
    duration: HERD.ROUND_SECONDS,
    shepherd: { x: HERD.SHEPHERD_START_X, y: HERD.SHEPHERD_START_Y },
    sheep: [],
    over: false,
  };
  for (let i = 0; i < HERD.SHEEP_COUNT; i++) {
    const a = nextFloat(state) * Math.PI * 2;
    const r = Math.sqrt(nextFloat(state)) * HERD.FLOCK_SPREAD;
    state.sheep.push({
      id: i,
      x: HERD.FLOCK_CENTER_X + Math.cos(a) * r,
      y: HERD.FLOCK_CENTER_Y + Math.sin(a) * r,
      vx: 0,
      vy: 0,
      heading: nextFloat(state) * Math.PI * 2,
      inPen: false,
    });
  }
  return state;
}

export function result(state: HerdState): HerdResult {
  const saved = state.sheep.filter((s) => s.inPen).length;
  return { saved, lost: state.sheep.length - saved, total: state.sheep.length };
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/** تقدّم المحاكاة dt ثانية (يُفضَّل dt ثابت ≤ 1/30). */
export function stepHerd(state: HerdState, dt: number, input: HerdInput): void {
  if (state.over) return;
  // dt تالف (NaN أو سالب أو لانهائي) يُتجاهل بدل أن يفسد الحالة للأبد
  if (!Number.isFinite(dt) || dt < 0) return;

  // الراعي
  const sh = state.shepherd;
  // هدف تالف (NaN/لانهائي، مثلاً من قسمة على مقياس صفر) يُعامل كأنه لا إصبع
  if (input.target && Number.isFinite(input.target.x) && Number.isFinite(input.target.y)) {
    const dx = input.target.x - sh.x;
    const dy = input.target.y - sh.y;
    const d = Math.hypot(dx, dy);
    if (d > HERD.SHEPHERD_ARRIVE_DIST) {
      const step = Math.min(d, HERD.SHEPHERD_SPEED * dt);
      sh.x += (dx / d) * step;
      sh.y += (dy / d) * step;
    }
  }
  sh.x = clamp(sh.x, 0, HERD.WORLD_W);
  sh.y = clamp(sh.y, 0, HERD.WORLD_H);

  // مركز القطيع (خارج الحظيرة فقط) للتماسك
  const free = state.sheep.filter((s) => !s.inPen);

  for (const s of state.sheep) {
    if (s.inPen) {
      stepPenned(s, dt);
      continue;
    }
    let wantX = 0;
    let wantY = 0;

    // تجوال هادئ
    s.heading += (nextFloat(state) - 0.5) * 2 * HERD.WANDER_JITTER * dt;
    wantX += Math.cos(s.heading) * HERD.GRAZE_SPEED;
    wantY += Math.sin(s.heading) * HERD.GRAZE_SPEED;

    // تماسك وتباعد
    let cx = 0;
    let cy = 0;
    let n = 0;
    for (const o of free) {
      if (o === s) continue;
      const dx = o.x - s.x;
      const dy = o.y - s.y;
      const d = Math.hypot(dx, dy);
      if (d < HERD.COHESION_RADIUS) {
        cx += o.x;
        cy += o.y;
        n++;
      }
      if (d < HERD.SEPARATION_RADIUS && d > 0.001) {
        const k = (1 - d / HERD.SEPARATION_RADIUS) * HERD.SEPARATION_SPEED;
        wantX -= (dx / d) * k;
        wantY -= (dy / d) * k;
      }
    }
    if (n > 0) {
      const dx = cx / n - s.x;
      const dy = cy / n - s.y;
      const d = Math.hypot(dx, dy);
      if (d > 1) {
        wantX += (dx / d) * HERD.COHESION_SPEED * HERD.COHESION_WEIGHT * 2;
        wantY += (dy / d) * HERD.COHESION_SPEED * HERD.COHESION_WEIGHT * 2;
      }
    }

    // هروب من الراعي
    const fx = s.x - sh.x;
    const fy = s.y - sh.y;
    const fd = Math.hypot(fx, fy);
    if (fd < HERD.FEAR_RADIUS) {
      const k = (1 - fd / HERD.FEAR_RADIUS) ** 0.7 * HERD.FLEE_SPEED;
      const ux = fd > 0.001 ? fx / fd : 1;
      const uy = fd > 0.001 ? fy / fd : 0;
      wantX += ux * k;
      wantY += uy * k;
    }

    // سرعة انسيابية
    const a = Math.min(1, HERD.STEER_RATE * dt);
    s.vx += (wantX - s.vx) * a;
    s.vy += (wantY - s.vy) * a;

    const px = s.x;
    const py = s.y;
    s.x += s.vx * dt;
    s.y += s.vy * dt;

    // حدود العالم (ترتد وتغيّر اتجاه التجوال)
    const m = HERD.WALL_MARGIN;
    if (s.x < m || s.x > HERD.WORLD_W - m) {
      s.x = clamp(s.x, m, HERD.WORLD_W - m);
      s.vx = -s.vx * 0.3;
      s.heading = Math.PI - s.heading;
    }
    if (s.y < m || s.y > HERD.WORLD_H - m) {
      s.y = clamp(s.y, m, HERD.WORLD_H - m);
      s.vy = -s.vy * 0.3;
      s.heading = -s.heading;
    }

    // سياج الحظيرة: الجانبان والقاع لا يُعبران إلا من المدخل (الأعلى)
    fencePen(s, px, py);

    if (isInPen(s.x, s.y)) s.inPen = true;
  }

  state.time += dt;
  if (state.time >= state.duration) {
    state.time = state.duration;
    state.over = true;
  }
}

/** الغنمة داخل الحظيرة تتجوّل ببطء وتبقى بين الجدران. */
function stepPenned(s: Sheep, dt: number): void {
  s.vx *= Math.max(0, 1 - 3 * dt);
  s.vy *= Math.max(0, 1 - 3 * dt);
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  const i = HERD.PEN_INSET;
  s.x = clamp(s.x, HERD.PEN_X + i, HERD.PEN_X + HERD.PEN_W - i);
  s.y = clamp(s.y, HERD.PEN_Y + i, HERD.PEN_Y + HERD.PEN_H - i);
}

/** الجدران: من تقترب من جانب الحظيرة أو قاعها (لا من المدخل في الأعلى) تُصدّ. */
function fencePen(s: Sheep, px: number, py: number): void {
  if (isInPen(px, py) || !isInPen(s.x, s.y)) return;
  if (py >= HERD.PEN_Y) {
    // جاءت من الجانب
    s.x = px;
    s.vx = 0;
  }
}
