import { Pressable, StyleSheet, Text, View } from 'react-native';
import { HERD } from '../data/balance';
import type { HerdResult } from '../engine/herd';

const KOHL = '#1B1613';
const SAND = '#EFD9A8';

function Button({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.btn} accessibilityRole="button">
      <Text style={styles.btnText}>{label}</Text>
    </Pressable>
  );
}

export function IntroScreen({ onStart }: { onStart: () => void }) {
  return (
    <View style={styles.center}>
      <Text style={styles.title}>ذَود</Text>
      <Text style={styles.body}>سُق القطيع إلى الحظيرة قبل المغيب. اسحب بإصبعك.</Text>
      <Button label="ابدأ" onPress={onStart} />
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
    <View style={styles.center}>
      <Text style={styles.title}>المغيب</Text>
      <Text style={styles.big}>
        {result.saved} من {result.total}
      </Text>
      <Text style={styles.body}>{msg}</Text>
      {result.lost > 0 && <Text style={styles.body}>ضاع منها {result.lost}</Text>}
      <Button label="مرة ثانية" onPress={onAgain} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, backgroundColor: SAND, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  title: { fontSize: 56, fontWeight: '800', color: KOHL },
  big: { fontSize: 44, fontWeight: '800', color: KOHL },
  body: { fontSize: 20, color: KOHL, textAlign: 'center' },
  btn: {
    minHeight: 52,
    minWidth: 160,
    paddingHorizontal: 28,
    borderRadius: 14,
    backgroundColor: KOHL,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  btnText: { color: SAND, fontSize: 22, fontWeight: '700' },
});
