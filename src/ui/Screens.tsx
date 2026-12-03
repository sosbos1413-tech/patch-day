import { Pressable, StyleSheet, Text, View } from 'react-native';
import { HERD } from '../data/balance';
import type { HerdResult } from '../engine/herd';
import { Pen, Sheep, Shepherd } from './art';
import { COLORS, FONT, SKY, ar } from './theme';

const { KOHL, WOOL, SAND, HENNA } = COLORS;

function Button({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.btn, pressed && { transform: [{ scale: 0.96 }] }]}
    >
      <Text style={styles.btnText}>{label}</Text>
    </Pressable>
  );
}

/** مشهد صغير ثابت: حظيرة وثلاث غنمات وراعٍ. */
function Vignette() {
  const k = 1;
  const sheep = [
    { x: 60, y: 40, r: '0.3rad' },
    { x: 130, y: 70, r: '-0.4rad' },
    { x: 95, y: 110, r: '0.9rad' },
  ];
  return (
    <View style={{ width: 220, height: 200, direction: 'ltr' }}>
      <Pen k={k} rect={{ x: 70, y: 150, w: 90, h: 46 }} flash={0} />
      {sheep.map((s, i) => (
        <Sheep key={i} k={k} style={{ transform: [{ translateX: s.x }, { translateY: s.y }, { rotate: s.r }] }} />
      ))}
      <Shepherd k={k} style={{ transform: [{ translateX: 168 }, { translateY: 62 }] }} />
    </View>
  );
}

export function IntroScreen({ onStart }: { onStart: () => void }) {
  return (
    <View style={[styles.center, { backgroundColor: SAND }]}>
      <Text style={styles.title}>ذَود</Text>
      <Vignette />
      <Text style={styles.body}>سُق القطيع إلى الحظيرة قبل المغيب. اسحب بإصبعك.</Text>
      <Button label="ابدأ" onPress={onStart} />
    </View>
  );
}

/** صف غنمات: ممتلئة للمنقذ، شبحية للمفقود. */
function Tally({ saved, total }: { saved: number; total: number }) {
  const k = 1;
  return (
    <View style={styles.tally}>
      {Array.from({ length: total }, (_, i) => (
        <View key={i} style={{ width: 28, height: 22, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 18, height: 14 }}>
            <Sheep
              k={k}
              fill={i < saved ? WOOL : 'transparent'}
              ink={i < saved ? KOHL : HENNA}
              style={i < saved ? undefined : { opacity: 0.85, borderStyle: 'dashed' }}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

export function ResultScreen({ result, onAgain }: { result: HerdResult; onAgain: () => void }) {
  const msg =
    result.saved >= HERD.RESULT_GOOD
      ? 'قطيعك سالم يا راعي!'
      : result.saved >= HERD.RESULT_OK
        ? 'أنقذت أكثر القطيع، وضاع بعضه.'
        : 'ضاع أكثر القطيع. جرّب من جهة أخرى.';
  return (
    <View style={[styles.center, { backgroundColor: SKY[3] }]}>
      <View style={styles.card}>
        <Text style={styles.title}>المغيب</Text>
        <Text style={styles.big}>
          {ar(result.saved)} من {ar(result.total)}
        </Text>
        <Tally saved={result.saved} total={result.total} />
        <Text style={styles.body}>{msg}</Text>
        {result.lost > 0 && <Text style={[styles.body, { color: HENNA }]}>ضاع منها {ar(result.lost)}</Text>}
        <Button label="مرة ثانية" onPress={onAgain} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 18 },
  card: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: 14,
    padding: 24,
    backgroundColor: WOOL,
    borderColor: KOHL,
    borderWidth: 3,
    borderRadius: 18,
  },
  title: { fontFamily: FONT.display, fontSize: 60, fontWeight: '700', color: KOHL, lineHeight: 84 },
  big: { fontFamily: FONT.display, fontSize: 46, fontWeight: '700', color: KOHL, lineHeight: 64 },
  body: { fontFamily: FONT.body, fontSize: 20, color: KOHL, textAlign: 'center', lineHeight: 30 },
  tally: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', maxWidth: 240, direction: 'ltr' },
  btn: {
    minHeight: 54,
    minWidth: 170,
    paddingHorizontal: 28,
    borderRadius: 14,
    backgroundColor: KOHL,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  btnText: { fontFamily: FONT.bodyBold, color: WOOL, fontSize: 22, fontWeight: '800', lineHeight: 32 },
});
