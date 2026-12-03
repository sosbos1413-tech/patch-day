import { PLAY } from '../data/balance';
import { addMemory, displayName, effectiveStat } from './lineage';
import { chance, pick } from './rng';
import type { GameState, Person, StatKey } from './types';

export interface LogEntry {
  year: number;
  text: string;
}

/** بطاقة معروضة: قابلة للحفظ (بدون دوال). */
export interface Card {
  templateId: string;
  actorIds: string[];
  text: string;
  choices: string[];
}

export interface PlayState {
  world: GameState;
  haiba: number; // هيبة القبيلة 0..100
  rizq: number; // رزق القبيلة 0..100
  turn: number;
  card: Card | null;
  lastOutcome: string | null;
  log: LogEntry[];
  chiefs: string[]; // سلسلة المشايخ بالترتيب
  recent: string[]; // آخر البطاقات لتجنب التكرار
  marriedThisYear: string[]; // أبناء السلالة اللي تزوجوا هذه السنة
  over: { reason: string; won?: boolean } | null;
}

export interface Choice {
  label: string;
  /** يطبق الأثر ويرجع نص النتيجة. */
  apply: () => string;
}

export interface Dilemma {
  id: string;
  weight: number;
  /** يرجع الأشخاص المعنيين، أو null إذا البطاقة ما تنطبق. */
  pick: (p: PlayState) => Person[] | null;
  text: (p: PlayState, a: Person[]) => string;
  choices: (p: PlayState, a: Person[]) => Choice[];
}

// ───────────── أدوات للبطاقات ─────────────

export const chief = (p: PlayState): Person => p.world.people[p.world.chiefId];

/**
 * أهل بيت الشيخ الأحياء داخل القبيلة: أبناؤه وأحفاده وإخوته (من أبيه).
 * باقي السلالة تعيش في المحاكاة لكن ما تظهر في البطاقات.
 */
export function kin(p: PlayState): Person[] {
  const w = p.world;
  const c = w.people[w.chiefId];
  const isChild = (x: Person, id: string) => x.fatherId === id || x.motherId === id;
  const kids = new Set(Object.values(w.people).filter((x) => isChild(x, c.id)).map((x) => x.id));
  return Object.values(w.people).filter((x) => {
    if (!x.alive || x.tribeId !== w.tribeId || x.id === c.id || x.motherId === null) return false;
    if (kids.has(x.id)) return true;
    if ((x.fatherId && kids.has(x.fatherId)) || (x.motherId && kids.has(x.motherId))) return true;
    return c.fatherId !== null && x.fatherId === c.fatherId;
  });
}

export const adults = (xs: Person[]) => xs.filter((x) => x.age >= 16);

export const nm = (p: PlayState, x: Person) => displayName(p.world, x);

export const he = (x: Person, m: string, f: string) => (x.gender === 'male' ? m : f);

const clampMeter = (v: number) => Math.max(PLAY.METER_MIN, Math.min(PLAY.METER_MAX, v));

export function adjust(p: PlayState, d: { haiba?: number; rizq?: number }): void {
  p.haiba = clampMeter(p.haiba + (d.haiba ?? 0));
  p.rizq = clampMeter(p.rizq + (d.rizq ?? 0));
}

export function remember(p: PlayState, x: Person, type: string, value: number): void {
  addMemory(x, type, value, p.world.year);
}

export const roll = (p: PlayState, prob: number) => chance(p.world, prob);

export const skill = (x: Person, k: StatKey) => PLAY.SKILL_BASE + PLAY.SKILL_STEP * effectiveStat(x, k);

export const pickOne = <T>(p: PlayState, xs: readonly T[]): T | null => (xs.length ? pick(p.world, xs) : null);

export function best(xs: Person[], k: StatKey): Person | null {
  return xs.reduce<Person | null>((b, x) => (!b || effectiveStat(x, k) > effectiveStat(b, k) ? x : b), null);
}

export function kill(p: PlayState, x: Person): void {
  x.alive = false;
}

export function exile(p: PlayState, x: Person): void {
  x.tribeId = 'exiled';
}

/** أسوأ ذكرى عند الشخص، لاستدعائها في النص. */
export function worstMemory(x: Person): string | null {
  const m = x.memory.filter((e) => e.value < 0).sort((a, b) => a.value - b.value)[0];
  return m ? m.type : null;
}
