import { HERD } from '../src/data/balance';
import { createHerd, isInPen, result, stepHerd, type HerdInput, type HerdState, type Vec } from '../src/engine/herd';

const DT = 1 / 60;

function run(seed: number, controller: (s: HerdState) => Vec | null): HerdState {
  const s = createHerd(seed);
  while (!s.over) stepHerd(s, DT, { target: controller(s) });
  return s;
}

const PEN_ENTRY: Vec = { x: HERD.PEN_X + HERD.PEN_W / 2, y: HERD.PEN_Y };

/** بوت: يلتف خلف أبعد غنمة شاردة ثم يدفع القطيع نحو الحظيرة. */
function botTarget(s: HerdState): Vec | null {
  const free = s.sheep.filter((x) => !x.inPen);
  if (free.length === 0) return null;
  const cx = free.reduce((a, b) => a + b.x, 0) / free.length;
  const cy = free.reduce((a, b) => a + b.y, 0) / free.length;
  // أبعد غنمة عن الحظيرة تُدفع أولاً (الأبعد = الأكثر تأخراً)
  let pick = free[0];
  let best = -1;
  for (const f of free) {
    const dPen = Math.hypot(f.x - PEN_ENTRY.x, f.y - PEN_ENTRY.y);
    const dC = Math.hypot(f.x - cx, f.y - cy);
    const score = dPen + dC * 1.5;
    if (score > best) {
      best = score;
      pick = f;
    }
  }
  // غنمة ملتصقة بجدار الحظيرة: نرفعها أولاً فوق المدخل
  const stuck = pick.y > HERD.PEN_Y - 20 && (pick.x < HERD.PEN_X + 5 || pick.x > HERD.PEN_X + HERD.PEN_W - 5);
  const aim: Vec = stuck ? { x: PEN_ENTRY.x, y: HERD.PEN_Y - 70 } : PEN_ENTRY;
  const dx = pick.x - aim.x;
  const dy = pick.y - aim.y;
  const d = Math.hypot(dx, dy) || 1;
  const back = HERD.FEAR_RADIUS * 0.7;
  return { x: pick.x + (dx / d) * back, y: pick.y + (dy / d) * back };
}

test('نفس البذرة ومسار الإصبع = نفس النتيجة', () => {
  const path = (s: HerdState): Vec => ({ x: 180 + 100 * Math.sin(s.time), y: 300 + 80 * Math.cos(s.time * 0.7) });
  const a = run(7, path);
  const b = run(7, path);
  expect(b.sheep).toEqual(a.sheep);
  expect(result(b)).toEqual(result(a));
  const c = run(8, path);
  expect(c.sheep).not.toEqual(a.sheep);
});

test('راعٍ لا يتحرك ينقذ 0 إلى 2 من 12 (على 30 بذرة)', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const r = result(run(seed, () => null));
    expect(r.total).toBe(12);
    expect(r.saved).toBeLessThanOrEqual(2);
  }
});

test('بوت بسيط ينقذ 10 أو أكثر خلال 60 ثانية', () => {
  const results: number[] = [];
  for (let seed = 1; seed <= 20; seed++) results.push(result(run(seed, botTarget)).saved);
  const avg = results.reduce((a, b) => a + b, 0) / results.length;
  const min = Math.min(...results);
  expect(avg).toBeGreaterThanOrEqual(11);
  expect(min).toBeGreaterThanOrEqual(10);
});

test('الجولة تنتهي عند 60 ثانية والحالة تتوقف', () => {
  const s = run(1, () => null);
  expect(s.over).toBe(true);
  expect(s.time).toBeCloseTo(HERD.ROUND_SECONDS);
  const snap = JSON.stringify(s.sheep);
  stepHerd(s, DT, { target: { x: 0, y: 0 } });
  expect(JSON.stringify(s.sheep)).toBe(snap);
});

test('الغنمة التي دخلت الحظيرة تبقى داخلها', () => {
  const s = createHerd(3);
  const sheep = s.sheep[0];
  sheep.x = HERD.PEN_X + 50;
  sheep.y = HERD.PEN_Y + 20;
  sheep.inPen = true;
  const input: HerdInput = { target: { x: sheep.x, y: sheep.y - 30 } };
  s.shepherd.x = sheep.x;
  s.shepherd.y = sheep.y - 10;
  for (let i = 0; i < 600; i++) stepHerd(s, DT, input);
  expect(isInPen(sheep.x, sheep.y)).toBe(true);
});

test('الجدران: لا دخول من جانب الحظيرة', () => {
  const s = createHerd(5);
  const f = s.sheep[0];
  f.x = HERD.PEN_X - 5;
  f.y = HERD.PEN_Y + 50;
  f.vx = 100;
  stepHerd(s, DT, { target: null });
  expect(isInPen(f.x, f.y)).toBe(false);
});

test('الغنم والراعي يبقون داخل العالم', () => {
  const s = run(2, (st) => ({ x: st.sheep[0].x, y: st.sheep[0].y }));
  for (const x of s.sheep) {
    expect(x.x).toBeGreaterThanOrEqual(0);
    expect(x.x).toBeLessThanOrEqual(HERD.WORLD_W);
    expect(x.y).toBeGreaterThanOrEqual(0);
    expect(x.y).toBeLessThanOrEqual(HERD.WORLD_H);
  }
});

describe('QA: مدخلات تالفة لا تفسد الحالة', () => {
  const finite = (s: HerdState) =>
    Number.isFinite(s.shepherd.x) &&
    Number.isFinite(s.shepherd.y) &&
    s.sheep.every((h) => Number.isFinite(h.x) && Number.isFinite(h.y));

  test('هدف لانهائي أو NaN (مثلاً قسمة على مقياس صفر) لا يفسد الراعي', () => {
    for (const bad of [Infinity, -Infinity, NaN]) {
      const s = createHerd(1);
      stepHerd(s, DT, { target: { x: bad, y: 10 } });
      stepHerd(s, DT, { target: { x: 10, y: bad } });
      for (let i = 0; i < 60; i++) stepHerd(s, DT, { target: { x: 180, y: 300 } });
      expect(finite(s)).toBe(true);
    }
  });

  test('dt غير صالح (NaN أو سالب) يُتجاهل', () => {
    for (const dt of [NaN, -1, Infinity]) {
      const s = createHerd(2);
      stepHerd(s, dt, { target: { x: 180, y: 300 } });
      stepHerd(s, DT, { target: { x: 180, y: 300 } });
      expect(finite(s)).toBe(true);
      expect(Number.isFinite(s.time)).toBe(true);
      expect(s.time).toBeGreaterThanOrEqual(0);
    }
  });
});
