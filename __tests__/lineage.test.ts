import { BALANCE } from '../src/data/balance';
import { FEMALE_NAMES, MALE_NAMES } from '../src/data/names';
import { ALL_TRAITS, TRAIT_PAIRS, TRAITS } from '../src/data/traits';
import {
  createGame, displayName, generationOf, inheritStats, inheritTraits, simulate,
  STAT_KEYS, canLeadUnit, deathChance,
} from '../src/engine/lineage';
import { nextFloat } from '../src/engine/rng';
import type { GameState, Person, Stats } from '../src/engine/types';

const stats = (v: number): Stats => ({ furusiya: v, hikma: v, karam: v, dahaa: v });
const run = (seed: number, years = 100): GameState => {
  const s = createGame(seed);
  simulate(s, years);
  return s;
};

describe('data', () => {
  test('12 صفة في 6 أزواج، و40 اسم لكل جنس', () => {
    expect(ALL_TRAITS).toHaveLength(12);
    expect(TRAIT_PAIRS).toHaveLength(6);
    expect(new Set(MALE_NAMES).size).toBe(40);
    expect(new Set(FEMALE_NAMES).size).toBe(40);
  });
});

describe('rng', () => {
  test('نفس الحالة تعطي نفس التسلسل وكلها بين 0 و1', () => {
    const a = { rngState: 42 }, b = { rngState: 42 };
    for (let i = 0; i < 100; i++) {
      const x = nextFloat(a);
      expect(x).toBe(nextFloat(b));
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });
});

describe('الوراثة', () => {
  test('القدرات ما تطلع برا 1..10 حتى مع أبوين متطرفين', () => {
    const s = createGame(1);
    for (let i = 0; i < 2000; i++) {
      for (const [f, m] of [[1, 1], [10, 10], [1, 10]]) {
        const c = inheritStats(s, stats(f), stats(m));
        for (const k of STAT_KEYS) {
          expect(c[k]).toBeGreaterThanOrEqual(1);
          expect(c[k]).toBeLessThanOrEqual(10);
        }
      }
    }
  });

  test('الصفات المتضادة ما تجتمع والحد صفتين', () => {
    const s = createGame(2);
    for (let i = 0; i < 3000; i++) {
      const t = inheritTraits(s, ['shuja', 'kareem'], ['jaban', 'bakheel']);
      expect(t.length).toBeLessThanOrEqual(BALANCE.TRAIT_MAX);
      expect(new Set(t).size).toBe(t.length);
      for (const x of t) expect(t).not.toContain(TRAITS[x].opposite);
    }
  });
});

describe('المحاكاة', () => {
  test('نفس البذرة = نفس النتيجة بالضبط، وبذرة ثانية تختلف', () => {
    expect(JSON.stringify(run(123))).toBe(JSON.stringify(run(123)));
    expect(JSON.stringify(run(123))).not.toBe(JSON.stringify(run(124)));
  });

  test('100 سنة بدون أخطاء، والثوابت محفوظة، وطباعة ملخص الأجيال', () => {
    const s = run(2024);
    const people = Object.values(s.people);
    for (const p of people) {
      for (const k of STAT_KEYS) {
        expect(p.stats[k]).toBeGreaterThanOrEqual(1);
        expect(p.stats[k]).toBeLessThanOrEqual(10);
      }
      expect(p.traits.length).toBeLessThanOrEqual(2);
      for (const t of p.traits) expect(p.traits).not.toContain(TRAITS[t].opposite);
      expect(p.loyalty).toBeGreaterThanOrEqual(0);
      expect(p.loyalty).toBeLessThanOrEqual(100);
      if (p.spouseId) expect(s.people[p.spouseId].spouseId).toBe(p.id);
    }
    // أبناء السلالة فقط (لهم أم مسجلة) + الشيخ المؤسس
    const lineage = people.filter((p) => p.motherId !== null || p.id === s.chiefId);
    const byGen = new Map<number, Person[]>();
    for (const p of lineage) {
      const g = generationOf(s, p);
      byGen.set(g, [...(byGen.get(g) ?? []), p]);
    }
    const lines = [...byGen.entries()].sort((a, b) => a[0] - b[0])
      .map(([g, ps]) => `  الجيل ${g}: ${ps.length} (أحياء: ${ps.filter((p) => p.alive).length})`);
    const alive = lineage.filter((p) => p.alive).length;
    // eslint-disable-next-line no-console
    console.log(
      `ملخص 100 سنة: ${byGen.size} أجيال، إجمالي السلالة ${lineage.length}، الأحياء ${alive}\n` +
      lines.join('\n') + `\nالشيخ: ${displayName(s, s.people[s.chiefId])}`,
    );
    expect(byGen.size).toBeGreaterThan(1);
  });

  test('العمر والبلوغ والوفاة', () => {
    const s = createGame(5);
    const chief = s.people[s.chiefId];
    expect(canLeadUnit({ ...chief, age: 15 })).toBe(false);
    expect(canLeadUnit({ ...chief, age: 16 })).toBe(true);
    expect(deathChance(50)).toBeLessThan(deathChance(70));
    expect(deathChance(49)).toBe(deathChance(20));
  });

  test('الزواج عند 18 والاسم المعروض', () => {
    const s = createGame(9);
    simulate(s, 60);
    const kids = Object.values(s.people).filter((p) => p.motherId && p.alive && p.age >= 19);
    expect(kids.length).toBeGreaterThan(0);
    expect(kids.every((p) => p.spouseId !== null)).toBe(true);
    const son = Object.values(s.people).find((p) => p.gender === 'male' && p.motherId)!;
    expect(displayName(s, son)).toMatch(/ بن /);
  });
});
