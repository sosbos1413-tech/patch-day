import { PLAY } from './balance';
import {
  adjust, adults, best, chief, exile, he, kill, kin, nm, pickOne, remember, roll, skill, worstMemory,
  type Dilemma, type PlayState,
} from '../engine/dilemma';
import { effectiveStat } from '../engine/lineage';
import type { Person } from '../engine/types';

const first = (x: Person) => x.name;

/** الذكور البالغون من السلالة، وإذا ما فيه، الشيخ نفسه لو ما شاخ. */
function fighter(p: PlayState): Person | null {
  const men = adults(kin(p)).filter((x) => x.gender === 'male');
  return best(men, 'furusiya') ?? (chief(p).age < 60 ? chief(p) : null);
}

function siblingsOf(p: PlayState, x: Person): Person[] {
  return kin(p).filter((y) => y.id !== x.id && y.fatherId === x.fatherId);
}

// ───────────── البطاقات العادية ─────────────

export const DILEMMAS: Dilemma[] = [
  {
    id: 'ghazw',
    weight: 3,
    pick: (p) => { const f = fighter(p); return f ? [f] : null; },
    text: (p, [l]) => l.id === p.world.chiefId
      ? 'غزاة نهبوا إبلاً من أطراف ديارك، وما عندك ابن يقدر يقود الرجال.'
      : `غزاة نهبوا إبلاً من أطراف ديارك. ${nm(p, l)} ${he(l, 'يطلب يقود', 'تطلب تقود')} الرجال لاسترجاعها.`,
    choices: (p, [l]) => [
      {
        label: l.id === p.world.chiefId ? 'اركب بنفسك' : `أرسل ${first(l)}`,
        apply: () => {
          adjust(p, { rizq: -6 }); // سلاح وزاد
          if (roll(p, skill(l, 'furusiya'))) {
            adjust(p, { haiba: 12, rizq: 8 });
            remember(p, l, 'قاد الغزو وانتصر', 10);
            return `رجع ${first(l)} منتصراً ومعه الإبل وزيادة.`;
          }
          adjust(p, { haiba: -12 });
          if (roll(p, 0.3)) { kill(p, l); return `انكسر الرجال، وقُتل ${first(l)} في المعركة.`; }
          return `انكسر الرجال ورجع ${first(l)} مجروحاً.`;
        },
      },
      {
        label: 'ادفع لهم وأمّن الطريق',
        apply: () => {
          adjust(p, { rizq: -15, haiba: -6 });
          if (l.id !== p.world.chiefId) remember(p, l, 'منعه من الغزو ودفع للغزاة', -6);
          return 'دفعت، والقبائل صارت تتحدث أنك تشتري السلامة.';
        },
      },
    ],
  },
  {
    id: 'dayf',
    weight: 2,
    pick: (p) => [chief(p)],
    text: () => 'ضيف غريب نزل عندك ليلاً، والسنة شحيحة.',
    choices: (p, [c]) => [
      {
        label: 'اذبح له ناقة',
        apply: () => {
          adjust(p, { rizq: -10, haiba: c.traits.includes('kareem') ? 9 : 6 });
          return 'تحدث الضيف بكرمك في كل مجلس مر عليه.';
        },
      },
      {
        label: 'قهوة وتمر فقط',
        apply: () => {
          adjust(p, { haiba: c.traits.includes('bakheel') ? -10 : -6 });
          return 'مشى الضيف ساكتاً، وسكوته وصل قبله.';
        },
      },
    ],
  },
  {
    id: 'qaht',
    weight: 2,
    pick: (p) => [chief(p)],
    text: () => 'تأخر المطر وجفّت الآبار القريبة.',
    choices: (p, [c]) => [
      {
        label: 'ارحل بالقبيلة جنوباً',
        apply: () => {
          if (roll(p, skill(c, 'hikma'))) { adjust(p, { rizq: 10 }); return 'وجدتم الكلأ بعد أسبوعين.'; }
          adjust(p, { rizq: -10, haiba: -5 });
          return 'طال الرحيل وتعب الناس، وبعضهم لامك.';
        },
      },
      {
        label: 'اصبروا على الآبار',
        apply: () => { adjust(p, { rizq: -12 }); return 'نفق كثير من الحلال قبل ما ينزل المطر.'; },
      },
    ],
  },
  {
    id: 'tijara',
    weight: 2,
    pick: (p) => { const t = best(adults(kin(p)), 'dahaa'); return t ? [t] : null; },
    text: (p, [t]) => `قافلة متجهة للشام، و${nm(p, t)} ${he(t, 'يبي يرافقها', 'تبي ترافقها')} بمال القبيلة.`,
    choices: (p, [t]) => [
      {
        label: he(t, 'أعطه المال', 'أعطها المال'),
        apply: () => {
          adjust(p, { rizq: -12 });
          if (t.traits.includes('ghaddar') && roll(p, 0.5)) {
            exile(p, t);
            return `ما ${he(t, 'رجع', 'رجعت')} ${first(t)}. سمعتوا ${he(t, 'أنه استقر', 'أنها استقرت')} في الشام بالمال.`;
          }
          if (roll(p, skill(t, 'dahaa'))) {
            adjust(p, { rizq: 28 });
            remember(p, t, 'وثق فيه بمال القبيلة', 10);
            return `رجعت القافلة بربح كبير، و${first(t)} ${he(t, 'صار له', 'صار لها')} اسم بين التجار.`;
          }
          return 'قطّاع الطرق أخذوا القافلة. ضاع المال.';
        },
      },
      {
        label: 'لا، المال محفوظ',
        apply: () => {
          remember(p, t, 'ما وثق فيه بالقافلة', -8);
          return `${first(t)} ما ${he(t, 'قال', 'قالت')} شيء، بس ما ${he(t, 'نسى', 'نست')}.`;
        },
      },
    ],
  },
  {
    id: 'khilaf',
    weight: 2,
    pick: (p) => {
      const a = pickOne(p, adults(kin(p)).filter((x) => adults(siblingsOf(p, x)).length));
      if (!a) return null;
      const b = pickOne(p, adults(siblingsOf(p, a)));
      return b ? [a, b] : null;
    },
    text: (p, [a, b]) => `${nm(p, a)} ${he(b, 'وأخوه', 'وأخته')} ${first(b)} اختلفوا على بئر، والكلام صار سيوف.`,
    choices: (p, [a, b]) => [a, b].map((w, i) => {
      const l = i === 0 ? b : a;
      return {
        label: `انصف ${first(w)}`,
        apply: () => {
          remember(p, w, 'وقف معه الشيخ', 8);
          remember(p, l, `وقف الشيخ ضده مع ${first(w)}`, -15);
          return `حكمت لـ${first(w)}. ${first(l)} ${he(l, 'طلع', 'طلعت')} من المجلس بدون سلام.`;
        },
      };
    }),
  },
  {
    id: 'qiyada_bint',
    weight: 1,
    pick: (p) => {
      const g = adults(kin(p)).filter((x) => x.gender === 'female'
        && !x.memory.some((m) => m.type.includes('القيادة'))
        && (effectiveStat(x, 'furusiya') >= 6 || effectiveStat(x, 'hikma') >= 6));
      const x = pickOne(p, g);
      return x ? [x] : null;
    },
    text: (p, [g]) => `${nm(p, g)} تطلب تقود وحدة من الفرسان. فيه رجال يتهامسون في المجلس.`,
    choices: (p, [g]) => [
      {
        label: 'اسمح لها',
        apply: () => {
          remember(p, g, 'سمح لها بالقيادة', 20);
          adjust(p, { haiba: effectiveStat(g, 'furusiya') >= 8 ? 6 : -4 });
          return effectiveStat(g, 'furusiya') >= 8
            ? `${first(g)} أثبتت نفسها، وسكت المتهامسون.`
            : 'تقود الآن، لكن الهمس ما وقف.';
        },
      },
      {
        label: 'العرف عرف',
        apply: () => { remember(p, g, 'منعها من القيادة', -15); return `${first(g)} سكتت. سكوت ثقيل.`; },
      },
    ],
  },
  {
    id: 'shaer',
    weight: 1,
    pick: (p) => [chief(p)],
    text: () => 'شاعر من قبيلة منافسة قال قصيدة يهجوك فيها، والناس يرددونها.',
    choices: (p, [c]) => [
      {
        label: 'أكرمه ليمدحك',
        apply: () => {
          adjust(p, { rizq: -12 });
          if (roll(p, 0.6)) { adjust(p, { haiba: 10 }); return 'قال فيك قصيدة مدح نست الناس الأولى.'; }
          return 'أخذ المال ومشى. والقصيدة الأولى باقية.';
        },
      },
      {
        label: 'رد عليه بقصيدة',
        apply: () => {
          if (roll(p, skill(c, 'dahaa'))) { adjust(p, { haiba: 8 }); return 'ردك كان أقوى، وصار هو المضحكة.'; }
          adjust(p, { haiba: -8 });
          return 'ردك كان ضعيف، وزادت السخرية.';
        },
      },
    ],
  },
  {
    id: 'hilf',
    weight: 1,
    pick: (p) => [chief(p)],
    text: () => 'قبيلة مجاورة تعرض حلفاً، وتطلب نصيباً من مرعاك مقابله.',
    choices: (p) => [
      { label: 'اقبل الحلف', apply: () => { adjust(p, { rizq: -12, haiba: 8 }); return 'صار لك سند، والمرعى ضاق.'; } },
      { label: 'ارفض بأدب', apply: () => { adjust(p, { haiba: -3 }); return 'رجع رسولهم بوجه ما يطمّن.'; } },
    ],
  },
  {
    id: 'thar',
    weight: 1,
    pick: (p) => {
      const men = adults(kin(p)).filter((x) => x.gender === 'male');
      const hot = men.filter((x) => x.traits.includes('mutahawwir') || x.traits.includes('shuja'));
      const x = pickOne(p, hot.length ? hot : men);
      return x ? [x] : null;
    },
    text: (p, [k]) => `${nm(p, k)} قتل رجلاً من قبيلة ثانية في شجار. أهل القتيل يطلبون الدية أو الرأس.`,
    choices: (p, [k]) => [
      {
        label: 'ادفع الدية',
        apply: () => { adjust(p, { rizq: -20 }); remember(p, k, 'فداه الشيخ بالدية', 5); return 'دفعت الدية وانطفت النار.'; },
      },
      {
        label: 'سلّمه لهم',
        apply: () => {
          kill(p, k);
          adjust(p, { haiba: 6 });
          for (const s of siblingsOf(p, k)) remember(p, s, `سلّم ${first(k)} للموت`, -12);
          const mom = k.motherId ? p.world.people[k.motherId] : undefined;
          if (mom?.alive) remember(p, mom, `سلّم ابنها ${first(k)} للموت`, -25);
          return `سلّمت ${first(k)}. القبائل احترمت عدلك، وأهله ما سامحوا.`;
        },
      },
      {
        label: 'احمه بالسيف',
        apply: () => { adjust(p, { haiba: -10 }); remember(p, k, 'حماه الشيخ بالسيف', 20); return 'صار بينك وبينهم دم.'; },
      },
    ],
  },
  {
    id: 'tahawwur',
    weight: 1,
    pick: (p) => {
      const x = pickOne(p, adults(kin(p)).filter((y) => y.traits.includes('mutahawwir')));
      return x ? [x] : null;
    },
    text: (p, [k]) => `${nm(p, k)} ${he(k, 'غزا', 'حرّضت على غزو')} قبيلة صغيرة بدون إذنك، ورجعوا بغنيمة.`,
    choices: (p, [k]) => [
      {
        label: he(k, 'عاقبه قدام الناس', 'عاقبها قدام الناس'),
        apply: () => { remember(p, k, 'عاقبه قدام الناس', -15); adjust(p, { haiba: 5 }); return 'عرف الكل أن الأمر لك.'; },
      },
      {
        label: he(k, 'امدحه وخذ الغنيمة', 'امدحها وخذ الغنيمة'),
        apply: () => {
          remember(p, k, 'مدحه الشيخ', 10);
          adjust(p, { rizq: 8, haiba: -5 });
          return `${first(k)} ${he(k, 'صار يحس أنه', 'صارت تحس أنها')} أكبر من الشيخ.`;
        },
      },
    ],
  },
  {
    id: 'marad',
    weight: 2,
    pick: (p) => { const x = pickOne(p, kin(p)); return x ? [x] : null; },
    text: (p, [k]) => `${nm(p, k)} ${he(k, 'مرض', 'مرضت')} مرضاً شديداً.`,
    choices: (p, [k]) => [
      {
        label: he(k, 'أرسله للطبيب في المدينة', 'أرسلها للطبيب في المدينة'),
        apply: () => {
          adjust(p, { rizq: -10 });
          if (roll(p, 0.85)) { remember(p, k, 'أنقذه الشيخ من المرض', 8); return `${he(k, 'تعافى', 'تعافت')} ${first(k)}.`; }
          kill(p, k);
          return `ما ${he(k, 'وصل', 'وصلت')} ${first(k)} المدينة.`;
        },
      },
      {
        label: 'العلاج الشعبي',
        apply: () => {
          if (roll(p, 0.55)) return `${he(k, 'تعافى', 'تعافت')} ${first(k)} بعد أيام صعبة.`;
          kill(p, k);
          return `${he(k, 'مات', 'ماتت')} ${first(k)}.`;
        },
      },
    ],
  },
  {
    id: 'taalim',
    weight: 1,
    pick: (p) => { const x = pickOne(p, kin(p).filter((y) => y.age >= 8 && y.age <= 15)); return x ? [x] : null; },
    text: (p, [k]) => `عالم مرّ بالديار ويقبل يعلّم ${nm(p, k)}.`,
    choices: (p, [k]) => [
      {
        label: he(k, 'أرسله يتعلم', 'أرسلها تتعلم'),
        apply: () => {
          adjust(p, { rizq: -8 });
          k.stats.hikma = Math.min(10, k.stats.hikma + 2);
          remember(p, k, 'علّمه الشيخ', 5);
          return `${he(k, 'رجع', 'رجعت')} ${first(k)} ${he(k, 'يقرأ ويكتب ويجادل', 'تقرأ وتكتب وتجادل')} الكبار.`;
        },
      },
      { label: he(k, 'نحتاجه في الرعي', 'نحتاجها في الرعي'), apply: () => { adjust(p, { rizq: 4 }); return 'الرعي ما ينتظر.'; } },
    ],
  },
  {
    id: 'irth',
    weight: 1,
    pick: (p) => { const x = pickOne(p, adults(kin(p)).filter((y) => y.traits.includes('tamuh'))); return x ? [x] : null; },
    text: (p, [k]) => `${nm(p, k)} ${he(k, 'يطالب', 'تطالب')} بنصيب من الإبل قبل وقته.`,
    choices: (p, [k]) => [
      { label: he(k, 'أعطه', 'أعطها'), apply: () => { adjust(p, { rizq: -12 }); remember(p, k, 'أعطاه نصيبه', 15); return `${he(k, 'أخذ نصيبه، وإخوانه', 'أخذت نصيبها، وإخوانها')} يراقبون.`; } },
      { label: 'ارفض', apply: () => { remember(p, k, 'رفض يعطيه حقه', -20); return `${first(k)} ${he(k, 'قال', 'قالت')} كلام ما يُقال لشيخ.`; } },
    ],
  },
  {
    id: 'sulh',
    weight: 1,
    pick: (p) => [chief(p)],
    text: () => 'قبيلتان متخاصمتان تطلبانك حكماً بينهما.',
    choices: (p, [c]) => [
      {
        label: 'احكم بينهم',
        apply: () => {
          if (roll(p, skill(c, 'hikma'))) { adjust(p, { haiba: 14 }); return 'رضوا بحكمك، وصار اسمك يُذكر في الصلح.'; }
          adjust(p, { haiba: -10 });
          return 'حكمك ما أرضى أحد، والطرفين يلومونك.';
        },
      },
      { label: 'اعتذر', apply: () => { adjust(p, { haiba: -3 }); return 'راحوا لشيخ غيرك.'; } },
    ],
  },
  {
    id: 'mahr',
    weight: 4,
    pick: (p) => {
      const x = pickOne(p, p.marriedThisYear.map((id) => p.world.people[id]).filter((y) => y?.alive && y.spouseId));
      return x ? [x, p.world.people[x.spouseId!]] : null;
    },
    text: (p, [k, s]) => `أهل ${nm(p, s)} يطلبون مهراً كبيراً لزواج ${first(s)} من ${nm(p, k)}.`,
    choices: (p, [k, s]) => [
      {
        label: 'ادفع المهر كاملاً',
        apply: () => { adjust(p, { rizq: -15, haiba: 4 }); remember(p, s, 'أكرم أهلي', 15); return 'العرس صار حديث الديرة.'; },
      },
      {
        label: 'ادفع القليل',
        apply: () => {
          remember(p, s, 'استقل بأهلي', -10);
          remember(p, k, 'زوجني بمهر قليل', -5);
          return `تم الزواج، و${first(s)} ما ${he(s, 'نسى كيف عوملوا أهله', 'نست كيف عوملوا أهلها')}.`;
        },
      },
    ],
  },
];

// ───────────── البطاقات الإجبارية ─────────────

/** تتمرد عند ولاء أقل من الحد. */
export const REBELLION: Dilemma = {
  id: 'tamarrud',
  weight: 0,
  pick: (p) => {
    const r = adults(kin(p)).filter((x) => x.loyalty < PLAY.REBEL_LOYALTY).sort((a, b) => a.loyalty - b.loyalty)[0];
    return r ? [r] : null;
  },
  text: (p, [r]) => {
    const why = worstMemory(r);
    return `${nm(p, r)} ${he(r, 'جمع', 'جمعت')} رجالاً ${he(r, 'ويتكلم', 'وتتكلم')} عن عزلك.`
      + (why ? ` ما ${he(r, 'نسي', 'نسيت')}: "${why}".` : '');
  },
  choices: (p, [r]) => [
    {
      label: he(r, 'انفه من الديار', 'انفها من الديار'),
      apply: () => {
        exile(p, r);
        adjust(p, { haiba: 5 });
        for (const s of siblingsOf(p, r)) remember(p, s, `نفى ${first(r)}`, -5);
        return `${first(r)} ${he(r, 'طلع', 'طلعت')} من الديار، ${he(r, 'ومعه', 'ومعها')} بعض الرجال.`;
      },
    },
    {
      label: he(r, 'ترضّاه', 'ترضّاها'),
      apply: () => {
        adjust(p, { rizq: -20 });
        remember(p, r, 'ترضاه الشيخ', 30);
        return `${he(r, 'رجع', 'رجعت')} ${first(r)} للمجلس، والكل شاف أن التمرد يجيب نتيجة.`;
      },
    },
  ],
};
