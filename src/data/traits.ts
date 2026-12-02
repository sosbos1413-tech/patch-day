import type { TraitId } from '../engine/types';

export interface TraitDef {
  id: TraitId;
  label: string;
  opposite: TraitId;
}

/** 6 أزواج متضادة (12 صفة). الضدين ما يجتمعون في شخص واحد. */
export const TRAIT_PAIRS: readonly (readonly [TraitId, TraitId])[] = [
  ['shuja', 'jaban'],
  ['kareem', 'bakheel'],
  ['wafi', 'ghaddar'],
  ['mutahawwir', 'sabur'],
  ['tamuh', 'qani'],
  ['hakim', 'ahmaq'],
];

const LABELS: Record<TraitId, string> = {
  shuja: 'شجاع', jaban: 'جبان',
  kareem: 'كريم', bakheel: 'بخيل',
  wafi: 'وفي', ghaddar: 'غدّار',
  mutahawwir: 'متهور', sabur: 'صبور',
  tamuh: 'طموح', qani: 'قانع',
  hakim: 'حكيم', ahmaq: 'أحمق',
};

export const ALL_TRAITS: readonly TraitId[] = TRAIT_PAIRS.flat();

export const TRAITS: Record<TraitId, TraitDef> = Object.fromEntries(
  TRAIT_PAIRS.flatMap(([a, b]) => [
    [a, { id: a, label: LABELS[a], opposite: b }],
    [b, { id: b, label: LABELS[b], opposite: a }],
  ]),
) as Record<TraitId, TraitDef>;

export function areOpposites(a: TraitId, b: TraitId): boolean {
  return TRAITS[a].opposite === b;
}
