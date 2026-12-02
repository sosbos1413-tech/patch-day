import { BALANCE, TRAIT_EFFECTS } from '../data/balance';
import { FEMALE_NAMES, MALE_NAMES } from '../data/names';
import { ALL_TRAITS, areOpposites } from '../data/traits';
import { chance, nextFloat, pick, randInt, seedToState, shuffle } from './rng';
import type {
  GameState, Gender, Person, StatKey, Stats, TraitId,
} from './types';

export const STAT_KEYS: readonly StatKey[] = ['furusiya', 'hikma', 'karam', 'dahaa'];

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const clampStat = (v: number) => clamp(v, BALANCE.STAT_MIN, BALANCE.STAT_MAX);

// ───────────── الوراثة ─────────────

/** قدرة الولد = متوسط الأبوين ± (-2..+2)، داخل 1..10. */
export function inheritStats(state: GameState, father: Stats, mother: Stats): Stats {
  const out = {} as Stats;
  for (const k of STAT_KEYS) {
    const avg = Math.round((father[k] + mother[k]) / 2);
    const d = randInt(state, -BALANCE.STAT_MUTATION, BALANCE.STAT_MUTATION);
    out[k] = clampStat(avg + d);
  }
  return out;
}

function canAdd(traits: TraitId[], t: TraitId): boolean {
  return (
    traits.length < BALANCE.TRAIT_MAX &&
    !traits.includes(t) &&
    !traits.some((x) => areOpposites(x, t))
  );
}

/** كل صفة عند الأبوين 50٪ تنتقل، و10٪ تطلع صفة جديدة. حد أقصى صفتين، بدون أضداد. */
export function inheritTraits(
  state: GameState, fatherTraits: readonly TraitId[], motherTraits: readonly TraitId[],
): TraitId[] {
  const out: TraitId[] = [];
  const pool = shuffle(state, [...new Set([...fatherTraits, ...motherTraits])]);
  for (const t of pool) {
    if (chance(state, BALANCE.TRAIT_INHERIT_CHANCE) && canAdd(out, t)) out.push(t);
  }
  if (chance(state, BALANCE.TRAIT_NEW_CHANCE)) {
    const candidates = ALL_TRAITS.filter((t) => canAdd(out, t));
    if (candidates.length) out.push(pick(state, candidates));
  }
  return out;
}

export function baseLoyalty(traits: readonly TraitId[]): number {
  const bonus = traits.reduce((s, t) => s + (TRAIT_EFFECTS[t].loyalty ?? 0), 0);
  return clamp(BALANCE.LOYALTY_BASE + bonus, BALANCE.LOYALTY_MIN, BALANCE.LOYALTY_MAX);
}

/** القدرة الفعلية = الأساسية + أثر الصفات (داخل 1..10). */
export function effectiveStat(p: Person, key: StatKey): number {
  const bonus = p.traits.reduce((s, t) => s + (TRAIT_EFFECTS[t].stats?.[key] ?? 0), 0);
  return clampStat(p.stats[key] + bonus);
}

export function addMemory(p: Person, type: string, value: number, year: number): void {
  p.memory.push({ type, value, year });
  p.loyalty = clamp(p.loyalty + value, BALANCE.LOYALTY_MIN, BALANCE.LOYALTY_MAX);
}

// ───────────── إنشاء الأشخاص ─────────────

function newId(state: GameState): string {
  return `p${state.nextId++}`;
}

function randomStats(state: GameState): Stats {
  const s = {} as Stats;
  for (const k of STAT_KEYS) s[k] = randInt(state, BALANCE.STAT_MIN, BALANCE.STAT_MAX);
  return s;
}

function randomName(state: GameState, gender: Gender): string {
  return pick(state, gender === 'male' ? MALE_NAMES : FEMALE_NAMES);
}

function makePerson(
  state: GameState,
  o: {
    gender: Gender; age: number; fatherId: string | null; motherId: string | null;
    stats: Stats; traits: TraitId[]; alive?: boolean;
  },
): Person {
  const p: Person = {
    id: newId(state),
    name: randomName(state, o.gender),
    gender: o.gender,
    age: o.age,
    alive: o.alive ?? true,
    tribeId: state.tribeId,
    fatherId: o.fatherId,
    motherId: o.motherId,
    spouseId: null,
    stats: o.stats,
    traits: o.traits,
    loyalty: baseLoyalty(o.traits),
    memory: [],
  };
  state.people[p.id] = p;
  return p;
}

/** اسم العرض: "الاسم بن/بنت اسم الأب". */
export function displayName(state: GameState, p: Person): string {
  const father = p.fatherId ? state.people[p.fatherId] : undefined;
  if (!father) return p.name;
  return `${p.name} ${p.gender === 'male' ? 'بن' : 'بنت'} ${father.name}`;
}

/** شخص من عائلة أخرى في القبيلة: له أب متوفى في السجل ليكتمل الاسم. */
function createTribeSpouse(state: GameState, gender: Gender, age: number): Person {
  const father = makePerson(state, {
    gender: 'male', age: age + randInt(state, 25, 40), fatherId: null, motherId: null,
    stats: randomStats(state), traits: [], alive: false,
  });
  return makePerson(state, {
    gender, age, fatherId: father.id, motherId: null,
    stats: randomStats(state), traits: inheritTraits(state, [], []),
  });
}

function marry(a: Person, b: Person): void {
  a.spouseId = b.id;
  b.spouseId = a.id;
}

/** يبدأ لعبة جديدة: شيخ وزوجته، والباقي يتولد بالمحاكاة. */
export function createGame(seed: number): GameState {
  const state: GameState = {
    year: 0, rngState: seedToState(seed), nextId: 1,
    tribeId: 'tribe1', chiefId: '', people: {},
  };
  const chief = createTribeSpouse(state, 'male', 40);
  const wife = createTribeSpouse(state, 'female', 34);
  marry(chief, wife);
  state.chiefId = chief.id;
  return state;
}

// ───────────── قواعد الحياة ─────────────

export function canLeadUnit(p: Person): boolean {
  return p.alive && p.age >= BALANCE.ADULT_AGE;
}

export function deathChance(age: number): number {
  const extra = Math.max(0, age - BALANCE.DEATH_START_AGE) * BALANCE.DEATH_STEP_PER_YEAR;
  return Math.min(BALANCE.DEATH_MAX_CHANCE, BALANCE.DEATH_BASE_CHANCE + extra);
}

export function canHaveChild(wife: Person, husband: Person): boolean {
  return (
    wife.alive && husband.alive && wife.gender === 'female' &&
    wife.age >= BALANCE.FERTILE_MIN_AGE && wife.age <= BALANCE.FERTILE_MAX_AGE
  );
}

export function birthChild(state: GameState, father: Person, mother: Person): Person {
  const gender: Gender = nextFloat(state) < 0.5 ? 'male' : 'female';
  return makePerson(state, {
    gender, age: 0, fatherId: father.id, motherId: mother.id,
    stats: inheritStats(state, father.stats, mother.stats),
    traits: inheritTraits(state, father.traits, mother.traits),
  });
}

/** سنة واحدة: عمر، وفاة، زواج، ولادة. الترتيب ثابت فالنتيجة حتمية لكل بذرة. */
export function stepYear(state: GameState): void {
  state.year += 1;
  const existing = Object.values(state.people).filter((p) => p.alive);

  for (const p of existing) {
    p.age += 1;
    if (chance(state, deathChance(p.age))) p.alive = false;
  }

  // زواج: من بلغ 18 وما عنده زوج يتولد له زوج/زوجة من القبيلة
  for (const p of existing) {
    if (p.alive && p.age === BALANCE.MARRIAGE_AGE && !p.spouseId) {
      const spouseGender: Gender = p.gender === 'male' ? 'female' : 'male';
      const age = randInt(state, BALANCE.SPOUSE_AGE_MIN, BALANCE.SPOUSE_AGE_MAX);
      marry(p, createTribeSpouse(state, spouseGender, age));
    }
  }

  // ولادة
  for (const w of existing) {
    if (w.gender !== 'female' || !w.spouseId) continue;
    const h = state.people[w.spouseId];
    if (h && canHaveChild(w, h) && chance(state, BALANCE.BIRTH_CHANCE)) {
      birthChild(state, h, w);
    }
  }
}

export function simulate(state: GameState, years: number): void {
  for (let i = 0; i < years; i++) stepYear(state);
}

/**
 * رقم الجيل (الشيخ المؤسس وزوجته = 1). المولود = 1 + أعلى جيل بين أبويه؛
 * والداخل بالزواج (بدون أم مسجلة) يأخذ جيل زوجه.
 */
export function generationOf(state: GameState, p: Person): number {
  if (p.motherId && p.fatherId) {
    return 1 + Math.max(
      generationOf(state, state.people[p.fatherId]),
      generationOf(state, state.people[p.motherId]),
    );
  }
  const spouse = p.spouseId ? state.people[p.spouseId] : undefined;
  return spouse?.motherId ? generationOf(state, spouse) : 1;
}
