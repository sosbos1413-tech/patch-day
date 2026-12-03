/** رسوم مسطحة بـ View فقط: غنمة، راعٍ، حظيرة، أرض. كل شيء يُرسم بحبر الكحل. */
import { memo } from 'react';
import { View } from 'react-native';
import { COLORS, SIZE } from './theme';

const { KOHL, WOOL, OASIS } = COLORS;

/** غنمة: جسم صوفي بيضاوي بحد كحلي ورأس كحلي في الأمام. الأمام = اتجاه اليمين قبل الدوران. */
export function Sheep({ k, fill = WOOL, ink = KOHL, style }: { k: number; fill?: string; ink?: string; style?: object }) {
  const w = SIZE.SHEEP_W * k;
  const h = SIZE.SHEEP_H * k;
  return (
    <View
      style={[
        { position: 'absolute', left: 0, top: 0, width: w, height: h, borderRadius: h / 2, backgroundColor: fill, borderColor: ink, borderWidth: 1.6 * k },
        style,
      ]}
    >
      <View
        style={{
          position: 'absolute',
          right: -5 * k,
          top: h / 2 - 4.8 * k,
          width: 8 * k,
          height: 8 * k,
          borderRadius: 4 * k,
          backgroundColor: ink,
        }}
      />
    </View>
  );
}

/** راعٍ من الأعلى: عباءة كحلية بحد صوفي (يُقرأ على كل ألوان السماء)، عمامة واحة، وعصا. */
export function Shepherd({ k, style }: { k: number; style?: object }) {
  const d = SIZE.SHEPHERD * k;
  return (
    <View style={[{ position: 'absolute', left: 0, top: 0, width: d, height: d }, style]}>
      <View
        style={{
          position: 'absolute',
          left: d - 1 * k,
          top: -5 * k,
          width: 3 * k,
          height: d + 10 * k,
          borderRadius: 1.5 * k,
          backgroundColor: KOHL,
          borderColor: WOOL,
          borderWidth: 0.8 * k,
        }}
      />
      <View
        style={{
          width: d,
          height: d,
          borderRadius: d / 2,
          backgroundColor: KOHL,
          borderColor: WOOL,
          borderWidth: 2.2 * k,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View style={{ width: d * 0.42, height: d * 0.42, borderRadius: d * 0.21, backgroundColor: OASIS }} />
      </View>
    </View>
  );
}

interface PenRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** الحظيرة: أرضية داكنة قليلاً، سياج كحلي من ثلاث جهات، وعمودان عند المدخل (الأعلى). */
export const Pen = memo(function Pen({ k, rect, flash }: { k: number; rect: PenRect; flash: number }) {
  const fence = SIZE.FENCE * k;
  const post = SIZE.POST * k;
  return (
    <View style={{ position: 'absolute', left: rect.x * k, top: rect.y * k, width: rect.w * k, height: rect.h * k }}>
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(27,22,19,0.14)',
          borderColor: KOHL,
          borderWidth: fence,
          borderTopWidth: 0,
          borderBottomLeftRadius: 6 * k,
          borderBottomRightRadius: 6 * k,
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          right: 0,
          bottom: 0,
          backgroundColor: OASIS,
          opacity: 0.5 * flash,
          borderBottomLeftRadius: 6 * k,
          borderBottomRightRadius: 6 * k,
        }}
      />
      <View style={{ position: 'absolute', left: -post / 2, top: -post / 2, width: post, height: post, backgroundColor: KOHL, borderRadius: 2 * k }} />
      <View style={{ position: 'absolute', right: -post / 2, top: -post / 2, width: post, height: post, backgroundColor: KOHL, borderRadius: 2 * k }} />
    </View>
  );
});

/** كثبان وعشب جاف ثابتة (لا تتغير): 8 عناصر فقط. */
export const Ground = memo(function Ground({ k }: { k: number }) {
  const dune = (x: number, y: number, w: number, h: number, rot: number, c: string, key: string) => (
    <View
      key={key}
      style={{
        position: 'absolute',
        left: x * k,
        top: y * k,
        width: w * k,
        height: h * k,
        borderRadius: (h / 2) * k,
        backgroundColor: c,
        transform: [{ rotate: `${rot}deg` }],
      }}
    />
  );
  const tuft = (x: number, y: number, key: string) => (
    <View key={key} style={{ position: 'absolute', left: x * k, top: y * k, width: 9 * k, height: 2 * k, borderRadius: k, backgroundColor: KOHL, opacity: 0.22 }} />
  );
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
      {dune(-40, 70, 260, 70, -12, 'rgba(255,255,255,0.16)', 'd1')}
      {dune(150, 330, 260, 80, 9, 'rgba(255,255,255,0.13)', 'd2')}
      {dune(-60, 420, 240, 60, 6, 'rgba(27,22,19,0.05)', 'd3')}
      {tuft(40, 160, 't1')}
      {tuft(290, 120, 't2')}
      {tuft(60, 380, 't3')}
      {tuft(300, 440, 't4')}
      {tuft(250, 560, 't5')}
    </View>
  );
});
