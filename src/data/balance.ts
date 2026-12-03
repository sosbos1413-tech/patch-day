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

/** أرقام النموذج القابل للعب (بطاقات المعضلات). */
export const PLAY = {
  METER_START: 50, // الهيبة والرزق
  METER_MIN: 0,
  YEARS_PER_TURN: 2, // كل بطاقة = سنتين
  YEARLY_RIZQ: 2, // دخل الحلال كل سنة
  YEARLY_HAIBA: -1, // الناس تنسى أمجادك
  METER_MAX: 100,
  WIN_YEARS: 100, // تصمد السلالة 100 سنة = فوز
  REBEL_LOYALTY: 20, // تحت هذا الولاء يتمرد البالغ
  REGENCY_HAIBA_LOSS: 20, // شيخ قاصر
  PASSED_OVER_LOYALTY: -25, // من حُرم من المشيخة
  RECENT_CARDS: 3, // لا تتكرر البطاقة خلال آخر 3 أدوار
  // فرصة النجاح من قدرة 1..10: 0.15 + 0.075 * القدرة
  SKILL_BASE: 0.15,
  SKILL_STEP: 0.075,
} as const;

/** المرحلة 1: القطيع. كل أرقام الحركة والإحساس هنا. وحدات العالم: 360 × 640. */
export const HERD = {
  WORLD_W: 360,
  WORLD_H: 640,
  // الحظيرة: مستطيل أسفل الشاشة، مدخلها من الأعلى
  PEN_X: 100,
  PEN_Y: 540,
  PEN_W: 160,
  PEN_H: 100,
  SHEEP_COUNT: 12,
  ROUND_SECONDS: 60,
  // مكان بدء الراعي والقطيع
  SHEPHERD_START_X: 180,
  SHEPHERD_START_Y: 500,
  FLOCK_CENTER_X: 180,
  FLOCK_CENTER_Y: 230,
  FLOCK_SPREAD: 70, // نصف قطر انتشار القطيع الأول
  // الراعي (ثابت في المرحلة 1؛ يصير من القدرات في المرحلة 3)
  SHEPHERD_SPEED: 160,
  SHEPHERD_ARRIVE_DIST: 4, // يتوقف إذا قرب من الهدف
  TOUCH_OFFSET_Y: 40, // الراعي يتبع نقطة فوق الإصبع بهذه الوحدات
  // الغنم
  FEAR_RADIUS: 90, // تهرب إذا اقترب الراعي أقل من هذا
  FLEE_SPEED: 110, // أقصى سرعة هروب
  GRAZE_SPEED: 14, // سرعة التجوال الهادئ
  COHESION_WEIGHT: 0.35, // ميل للمركز (0 إلى 1) — يصير من الحكمة لاحقاً
  COHESION_RADIUS: 140, // يرى الجيران ضمن هذا
  COHESION_SPEED: 22,
  SEPARATION_RADIUS: 18,
  SEPARATION_SPEED: 40,
  WANDER_JITTER: 1.6, // تغيّر اتجاه التجوال في الثانية
  STEER_RATE: 5, // سرعة تبدّل السرعة نحو المطلوب (لإحساس انسيابي)
  WALL_MARGIN: 12,
  // الحظيرة: غنمة تدخلها تبقى (جدران جانبية وسفلية)
  PEN_INSET: 8,
  // ألوان السماء (تدرّج من الظهر إلى المغيب)
  SKY: ['#F6E27A', '#F2B27A', '#E7788A', '#C4502E'],
  // معايير نتيجة الجولة (للرسالة فقط في المرحلة 1)
  RESULT_GOOD: 10,
  RESULT_OK: 6,
} as const;
