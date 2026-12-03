/**
 * هوية "ذَود" البصرية: ثوابت الألوان والخطوط والأحجام في ملف واحد.
 * (الأرقام هنا للشكل فقط؛ أرقام اللعب في src/data/balance.ts)
 */

export const COLORS = {
  /** كحل: كل الخطوط والنصوص والراعي. */
  KOHL: '#1B1613',
  /** صوف: الغنم وبطاقات النص. */
  WOOL: '#FBF4E4',
  /** رمل: خلفية الشاشات الثابتة. */
  SAND: '#E8CE9A',
  /** حنّاء: التحذير والمفقود. */
  HENNA: '#A8391F',
  /** واحة: النجاح (دخول الحظيرة). */
  OASIS: '#2E6F5E',
} as const;

/** محطات السماء (المؤقت): ظهيرة، عصر، شفق وردي، غروب. */
export const SKY = ['#F4E2A6', '#F0B982', '#E08A74', '#B8532F'] as const;

/** false حتى تُحمَّل ملفات assets/fonts (انظر ART.md). عندها تُستعمل خطوط النظام. */
export const FONTS_LOADED = false;

export const FONT = {
  display: FONTS_LOADED ? 'ReemKufi-Bold' : undefined,
  body: FONTS_LOADED ? 'Tajawal-Medium' : undefined,
  bodyBold: FONTS_LOADED ? 'Tajawal-ExtraBold' : undefined,
} as const;

/** أحجام الرسم بوحدات العالم (HERD.WORLD_W = 360). */
export const SIZE = {
  SHEEP_W: 18,
  SHEEP_H: 14,
  SHEPHERD: 22,
  FENCE: 4,
  POST: 9,
} as const;

/** زمن ردة الفعل بالثواني. */
export const FX = {
  POP_SECONDS: 0.35,
  FLASH_DECAY: 2.2, // لكل ثانية
  PLUS_SECONDS: 0.8,
} as const;

const DIGITS = '٠١٢٣٤٥٦٧٨٩';
/** أرقام عربية-هندية (لا نعتمد على Intl في Hermes). */
export function ar(n: number): string {
  return String(Math.round(n)).replace(/\d/g, (d) => DIGITS[+d]);
}
