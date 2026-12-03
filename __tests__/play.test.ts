import { PLAY } from '../src/data/balance';
import { DILEMMAS } from '../src/data/dilemmas';
import { choose, startPlay, summary } from '../src/engine/play';
import { nextFloat } from '../src/engine/rng';
import type { PlayState } from '../src/engine/dilemma';

/** لاعب آلي: يختار عشوائياً ببذرة منفصلة. */
function autoplay(seed: number, maxTurns = 300): PlayState {
  const p = startPlay(seed);
  const bot = { rngState: seed ^ 0x9e3779b9 };
  while (!p.over && p.turn < maxTurns) {
    const n = p.card!.choices.length;
    choose(p, Math.floor(nextFloat(bot) * n));
  }
  return p;
}

test('15 بطاقة عادية بمعرّفات فريدة', () => {
  expect(DILEMMAS).toHaveLength(15);
  expect(new Set(DILEMMAS.map((d) => d.id)).size).toBe(15);
});

test('البداية فيها بطاقة وشيخ وورثة', () => {
  const p = startPlay(1);
  expect(p.card).not.toBeNull();
  expect(p.card!.choices.length).toBeGreaterThan(0);
  expect(p.world.people[p.world.chiefId].alive).toBe(true);
});

test('نفس البذرة ونفس الاختيارات = نفس اللعبة', () => {
  expect(JSON.stringify(autoplay(77))).toBe(JSON.stringify(autoplay(77)));
});

test('200 لعبة آلية بدون أخطاء، والعدادات داخل الحدود', () => {
  const turns: number[] = [];
  const reasons = new Map<string, number>();
  const seen = new Set<string>();
  for (let s = 1; s <= 200; s++) {
    const p = startPlay(s);
    const bot = { rngState: s * 7919 };
    while (!p.over && p.turn < 300) {
      seen.add(p.card!.templateId);
      expect(p.card!.text.length).toBeGreaterThan(0);
      expect(p.card!.text).not.toMatch(/undefined|NaN|\[object/);
      choose(p, Math.floor(nextFloat(bot) * p.card!.choices.length));
      expect(p.haiba).toBeGreaterThanOrEqual(PLAY.METER_MIN);
      expect(p.haiba).toBeLessThanOrEqual(PLAY.METER_MAX);
      expect(p.rizq).toBeGreaterThanOrEqual(PLAY.METER_MIN);
      expect(p.rizq).toBeLessThanOrEqual(PLAY.METER_MAX);
      if (!p.over && p.card!.templateId !== 'khilafa') expect(p.world.people[p.world.chiefId].alive).toBe(true);
    }
    turns.push(p.turn);
    const r = p.over?.reason ?? 'لم تنته خلال 300 دور';
    reasons.set(r, (reasons.get(r) ?? 0) + 1);
    if (s === 1) console.log(summary(p));
  }
  turns.sort((a, b) => a - b);
  console.log(
    `أدوار اللعبة (لاعب عشوائي): أقل ${turns[0]}، الوسيط ${turns[100]}، أكثر ${turns[199]}\n`
    + [...reasons].map(([r, n]) => `  ${n} × ${r}`).join('\n')
    + `\nبطاقات ظهرت: ${seen.size}`,
  );
  expect(seen.size).toBeGreaterThanOrEqual(15);
});

test('ما فيه استراتيجية ثابتة تفوز دائماً', () => {
  const strategies: Record<string, (n: number, bot: { rngState: number }) => number> = {
    'دائماً الأول': () => 0,
    'دائماً الأخير': (n) => n - 1,
    'عشوائي': (n, bot) => Math.floor(nextFloat(bot) * n),
  };
  const lines: string[] = [];
  for (const [name, pickIdx] of Object.entries(strategies)) {
    let wins = 0;
    for (let s = 1; s <= 100; s++) {
      const p = startPlay(s);
      const bot = { rngState: s * 31 };
      while (!p.over && p.turn < 300) choose(p, pickIdx(p.card!.choices.length, bot));
      if (p.over?.won) wins++;
    }
    lines.push(`  ${name}: يفوز ${wins}٪`);
    expect(wins).toBeLessThanOrEqual(60);
  }
  console.log(`نسبة الفوز لكل استراتيجية (100 لعبة):\n${lines.join('\n')}`);
});
