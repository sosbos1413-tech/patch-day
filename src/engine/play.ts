import { PLAY } from '../data/balance';
import { DILEMMAS, REBELLION } from '../data/dilemmas';
import {
  adjust, chief, he, kin, nm, remember, type Card, type Choice, type Dilemma, type PlayState,
} from './dilemma';
import { birthChild, createGame, effectiveStat, STAT_KEYS, stepYear } from './lineage';
import { nextFloat } from './rng';
import type { Person } from './types';

// ───────────── البداية ─────────────

/** لعبة جديدة: شيخ شاب وزوجته وولدين صغار، حتى يكون فيه ورثة. */
export function startPlay(seed: number): PlayState {
  const world = createGame(seed);
  const c = world.people[world.chiefId];
  const w = world.people[c.spouseId!];
  c.age = 34;
  w.age = 26;
  for (const age of [12, 9]) birthChild(world, c, w).age = age;
  const p: PlayState = {
    world, haiba: PLAY.METER_START, rizq: PLAY.METER_START, turn: 0, card: null, lastOutcome: null,
    log: [], chiefs: [c.id], recent: [], marriedThisYear: [], over: null,
  };
  p.log.push({ year: world.year, text: `${nm(p, c)} شيخ القبيلة.` });
  p.card = drawCard(p);
  return p;
}

// ───────────── الخلافة ─────────────

const power = (x: Person) => STAT_KEYS.reduce((s, k) => s + effectiveStat(x, k), 0);

function childrenOf(p: PlayState, id: string): Person[] {
  return Object.values(p.world.people).filter(
    (x) => x.alive && x.fatherId === id && x.tribeId === p.world.tribeId,
  );
}

function makeChief(p: PlayState, x: Person): void {
  p.world.chiefId = x.id;
  p.chiefs.push(x.id);
  p.log.push({ year: p.world.year, text: `${nm(p, x)} صار شيخ القبيلة.` });
}

/** المرشحين: الأبناء البالغين (الذكور أولاً)؛ الأكبر والأقدر. */
function successionCandidates(p: PlayState, deadId: string): Person[] {
  const kids = childrenOf(p, deadId).filter((x) => x.age >= 16);
  const sons = kids.filter((x) => x.gender === 'male');
  const pool = (sons.length ? sons : kids).sort((a, b) => b.age - a.age);
  if (!pool.length) return [];
  const eldest = pool[0];
  const ablest = pool.slice().sort((a, b) => power(b) - power(a))[0];
  if (ablest.id !== eldest.id) return [eldest, ablest];
  return pool.slice(0, 2);
}

const SUCCESSION: Dilemma = {
  id: 'khilafa',
  weight: 0,
  pick: () => null, // تُبنى مباشرة من resolveSuccession
  text: (p, cands) => {
    const dead = p.world.people[p.chiefs[p.chiefs.length - 1]];
    if (cands.length === 1) return `مات ${nm(p, dead)}. ${nm(p, cands[0])} هو الوريث الوحيد.`;
    const [a, b] = cands;
    const ablest = power(b) > power(a) ? b : a;
    return `مات ${nm(p, dead)}. المجلس ينتظر كلمتك: ${first(a)} الأكبر سناً، `
      + `و${first(b)}${ablest.id === b.id ? ' الأقدر' : ''}. من يحمل المشيخة؟`;
  },
  choices: (p, cands) => cands.map((x) => ({
    label: cands.length === 1 ? `بايع ${first(x)}` : `${first(x)} (${x.age} سنة)`,
    apply: () => {
      for (const o of cands) if (o.id !== x.id) remember(p, o, 'حُرم من المشيخة', PLAY.PASSED_OVER_LOYALTY);
      makeChief(p, x);
      return cands.length === 1 ? `${first(x)} ${he(x, 'استلم', 'استلمت')} المشيخة.`
        : `بايع المجلس ${first(x)}. والثاني بايع بلسانه.`;
    },
  })),
};

const first = (x: Person) => x.name;

/** يرجع بطاقة خلافة، أو يحسم الأمر مباشرة (قاصر/ابن عم/انقطاع). */
function resolveSuccession(p: PlayState): Card | null {
  const deadId = p.world.chiefId;
  const cands = successionCandidates(p, deadId);
  if (cands.length) return toCard(p, SUCCESSION, cands);

  const minors = childrenOf(p, deadId).sort((a, b) => b.age - a.age);
  if (minors.length) {
    adjust(p, { haiba: -PLAY.REGENCY_HAIBA_LOSS });
    makeChief(p, minors[0]);
    p.log.push({ year: p.world.year, text: 'شيخ صغير، والقبائل تطمع.' });
    return null;
  }
  const cousins = Object.values(p.world.people).filter(
    (x) => x.alive && x.motherId !== null && x.tribeId === p.world.tribeId && x.age >= 16,
  ).sort((a, b) => power(b) - power(a));
  if (cousins.length) {
    adjust(p, { haiba: -10 });
    makeChief(p, cousins[0]);
    return null;
  }
  p.over = { reason: 'مات الشيخ وما بقى أحد من السلالة. انقطع النسل.' };
  return null;
}

// ───────────── البطاقات ─────────────

const ALL: Record<string, Dilemma> = Object.fromEntries(
  [...DILEMMAS, REBELLION, SUCCESSION].map((d) => [d.id, d]),
);

function toCard(p: PlayState, d: Dilemma, actors: Person[]): Card {
  return {
    templateId: d.id,
    actorIds: actors.map((a) => a.id),
    text: d.text(p, actors),
    choices: d.choices(p, actors).map((c) => c.label),
  };
}

function weightedPick(p: PlayState, items: { d: Dilemma; a: Person[] }[]) {
  const total = items.reduce((s, i) => s + i.d.weight, 0);
  let r = nextFloat(p.world) * total;
  for (const i of items) { r -= i.d.weight; if (r < 0) return i; }
  return items[items.length - 1];
}

function drawCard(p: PlayState): Card {
  const rebels = REBELLION.pick(p);
  if (rebels) return toCard(p, REBELLION, rebels);

  const fresh = DILEMMAS.filter((d) => !p.recent.includes(d.id));
  const options = fresh.map((d) => ({ d, a: d.pick(p) })).filter((x): x is { d: Dilemma; a: Person[] } => !!x.a);
  if (!options.length) {
    return { templateId: 'hudu', actorIds: [], text: 'سنة هادئة. ما صار شيء يُذكر.', choices: ['استمر'] };
  }
  const { d, a } = weightedPick(p, options);
  p.recent = [d.id, ...p.recent].slice(0, PLAY.RECENT_CARDS);
  return toCard(p, d, a);
}

// ───────────── الدور ─────────────

function checkMeters(p: PlayState): void {
  if (p.over) return;
  if (p.haiba <= 0) p.over = { reason: 'سقطت هيبتك. القبيلة تفرّقت على شيوخ غيرك.' };
  else if (p.rizq <= 0) p.over = { reason: 'نفد الرزق. الناس رحلوا يدورون لقمة العيش.' };
}

/** تمضي سنوات الدور (تتوقف إذا مات الشيخ لتُحسم الخلافة). */
function advanceTurn(p: PlayState): void {
  p.marriedThisYear = [];
  for (let i = 0; i < PLAY.YEARS_PER_TURN && chief(p).alive; i++) advanceYear(p);
}

/** سنة واحدة: يسجّل ما يخص أهل البيت من ولادات ووفيات وزيجات. */
function advanceYear(p: PlayState): void {
  const w = p.world;
  const before = new Map(Object.values(w.people).map((x) => [x.id, x.alive]));
  const house = new Set([w.chiefId, w.people[w.chiefId].spouseId, ...kin(p).map((x) => x.id)]);
  stepYear(w);
  adjust(p, { rizq: PLAY.YEARLY_RIZQ, haiba: PLAY.YEARLY_HAIBA });
  for (const x of Object.values(w.people)) {
    const wasAlive = before.get(x.id);
    if (wasAlive === undefined) {
      const parentInHouse = (x.fatherId && house.has(x.fatherId)) || (x.motherId && house.has(x.motherId));
      if (x.motherId && x.alive && parentInHouse) {
        const f = w.people[x.fatherId!];
        p.log.push({ year: w.year, text: `وُلد ${x.name} ${he(x, 'بن', 'بنت')} ${f.name}.` });
      }
      continue;
    }
    if (!house.has(x.id)) continue;
    if (wasAlive && !x.alive) {
      p.log.push({ year: w.year, text: `${he(x, 'توفي', 'توفيت')} ${nm(p, x)} عن ${x.age} سنة.` });
    }
    if (x.alive && x.motherId && x.spouseId && before.get(x.spouseId) === undefined) {
      p.marriedThisYear.push(x.id);
      p.log.push({ year: w.year, text: `${he(x, 'تزوج', 'تزوجت')} ${nm(p, x)}.` });
    }
  }
}

/** يختار اللاعب أحد خيارات البطاقة الحالية ثم تمضي سنوات الدور. */
export function choose(p: PlayState, index: number): void {
  if (p.over || !p.card) return;
  const card = p.card;
  let outcome = '';
  if (card.templateId !== 'hudu') {
    const d = ALL[card.templateId];
    const actors = card.actorIds.map((id) => p.world.people[id]);
    const choices: Choice[] = d.choices(p, actors);
    const c = choices[Math.max(0, Math.min(index, choices.length - 1))];
    outcome = c.apply();
  }
  p.lastOutcome = outcome || null;
  if (outcome) p.log.push({ year: p.world.year, text: outcome });
  p.turn += 1;
  checkMeters(p);
  if (p.over) { p.card = null; return; }

  // الخلافة تُحسم في نفس السنة قبل ما تمضي
  if (card.templateId !== 'khilafa') advanceTurn(p);
  if (!chief(p).alive) {
    const s = resolveSuccession(p);
    if (p.over) { p.card = null; return; }
    if (s) { p.card = s; return; }
  }
  checkMeters(p);
  if (!p.over && p.world.year >= PLAY.WIN_YEARS) {
    p.over = { reason: `صمدت السلالة ${PLAY.WIN_YEARS} سنة. اسمها باقٍ في الديرة.`, won: true };
  }
  p.card = p.over ? null : drawCard(p);
}

export function summary(p: PlayState): string {
  const names = p.chiefs.map((id) => p.world.people[id].name).join(' ← ');
  return `حكمت سلالتك ${p.world.year} سنة، ${p.chiefs.length} مشايخ: ${names}.`;
}
