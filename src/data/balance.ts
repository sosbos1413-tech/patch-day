import type { StatKey, TraitId } from '../engine/types';

/** كل أرقام التوازن في مكان واحد. */
export const BALANCE = {
  STAT_MIN: 1,
  STAT_MAX: 10,
  STAT_MUTATION: 2, // ± عند الوراثة

  LOYALTY_MIN: 0,
  LOYALTY_MAX: 100,
  LOYALTY_BASE: 50, // ولاء المولود الجديد قبل أثر الصفات

  TRAIT_MAX: 2,
  TRAIT_INHERIT_CHANCE: 0.5,
  TRAIT_NEW_CHANCE: 0.1,

  ADULT_AGE: 16, // يقدر يقود وحدة
  MARRIAGE_AGE: 18,
  FERTILE_MIN_AGE: 18,
  FERTILE_MAX_AGE: 40,
  BIRTH_CHANCE: 0.2, // لكل زوجين في السنة

  DEATH_BASE_CHANCE: 0.003,
  DEATH_START_AGE: 50,
  DEATH_STEP_PER_YEAR: 0.012, // يزيد كل سنة بعد 50
  DEATH_MAX_CHANCE: 0.95,

  SPOUSE_AGE_MIN: 18,
  SPOUSE_AGE_MAX: 24,
} as const;

export interface TraitEffect {
  /** تعديل على قدرة الوحدة (يُطبّق على القدرة الفعلية). */
  stats?: Partial<Record<StatKey, number>>;
  /** تعديل على الولاء الابتدائي. */
  loyalty?: number;
}

export const TRAIT_EFFECTS: Record<TraitId, TraitEffect> = {
  shuja: { stats: { furusiya: 1 } },
  jaban: { stats: { furusiya: -1 } },
  kareem: { stats: { karam: 1 } },
  bakheel: { stats: { karam: -1 } },
  wafi: { loyalty: 10 },
  ghaddar: { loyalty: -10 },
  mutahawwir: { stats: { furusiya: 1, hikma: -1 } },
  sabur: { stats: { hikma: 1 } },
  tamuh: { stats: { dahaa: 1 }, loyalty: -5 },
  qani: { loyalty: 5 },
  hakim: { stats: { hikma: 1, dahaa: 1 } },
  ahmaq: { stats: { hikma: -1, dahaa: -1 } },
};
