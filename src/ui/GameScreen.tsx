import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Text, View, useWindowDimensions, StyleSheet } from 'react-native';
import { HERD } from '../data/balance';
import { createHerd, result, stepHerd, type HerdResult, type HerdState, type Vec } from '../engine/herd';
import { skyColor } from './sky';

const STEP = 1 / 60;
const MAX_STEPS_PER_FRAME = 5; // لا ندخل دوامة موت إذا تأخر إطار

interface Props {
  seed: number;
  onFinish: (r: HerdResult) => void;
}

export function GameScreen({ seed, onFinish }: Props) {
  const { width, height } = useWindowDimensions();
  const scale = Math.min(width / HERD.WORLD_W, height / HERD.WORLD_H);
  const offX = (width - HERD.WORLD_W * scale) / 2;
  const offY = (height - HERD.WORLD_H * scale) / 2;

  const stateRef = useRef<HerdState>(createHerd(seed));
  const targetRef = useRef<Vec | null>(null);
  const scaleRef = useRef({ scale, offX, offY });
  scaleRef.current = { scale, offX, offY };
  const [, setFrame] = useState(0);

  useEffect(() => {
    stateRef.current = createHerd(seed);
    targetRef.current = null;
    let raf = 0;
    let last = 0;
    let acc = 0;
    let finished = false;
    const loop = (now: number) => {
      if (last === 0) last = now;
      acc += Math.min(0.25, (now - last) / 1000);
      last = now;
      let n = 0;
      while (acc >= STEP && n < MAX_STEPS_PER_FRAME) {
        stepHerd(stateRef.current, STEP, { target: targetRef.current });
        acc -= STEP;
        n++;
      }
      if (n === MAX_STEPS_PER_FRAME) acc = 0;
      setFrame((f) => (f + 1) & 0xffff);
      if (stateRef.current.over && !finished) {
        finished = true;
        onFinish(result(stateRef.current));
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed]);

  const pan = useMemo(() => {
    const setTarget = (lx: number, ly: number) => {
      const { scale: sc, offX: ox, offY: oy } = scaleRef.current;
      targetRef.current = {
        x: (lx - ox) / sc,
        y: (ly - oy) / sc - HERD.TOUCH_OFFSET_Y,
      };
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => setTarget(e.nativeEvent.locationX, e.nativeEvent.locationY),
      onPanResponderMove: (e) => setTarget(e.nativeEvent.locationX, e.nativeEvent.locationY),
      onPanResponderRelease: () => {
        targetRef.current = null;
      },
      onPanResponderTerminate: () => {
        targetRef.current = null;
      },
    });
  }, []);

  const s = stateRef.current;
  const inPen = s.sheep.filter((x) => x.inPen).length;

  return (
    <View
      style={[styles.root, { backgroundColor: skyColor(s.time / s.duration) }]}
      {...pan.panHandlers}
    >
      <View
        pointerEvents="none"
        style={[
          styles.world,
          { left: offX, top: offY, width: HERD.WORLD_W * scale, height: HERD.WORLD_H * scale },
        ]}
      >
        <View
          style={[
            styles.pen,
            {
              left: HERD.PEN_X * scale,
              top: HERD.PEN_Y * scale,
              width: HERD.PEN_W * scale,
              height: HERD.PEN_H * scale,
            },
          ]}
        />
        {s.sheep.map((sh) => (
          <View
            key={sh.id}
            style={[
              styles.sheep,
              {
                width: 18 * scale,
                height: 14 * scale,
                borderRadius: 8 * scale,
                transform: [{ translateX: (sh.x - 9) * scale }, { translateY: (sh.y - 7) * scale }],
              },
            ]}
          />
        ))}
        <View
          style={[
            styles.shepherd,
            {
              width: 22 * scale,
              height: 22 * scale,
              borderRadius: 11 * scale,
              transform: [{ translateX: (s.shepherd.x - 11) * scale }, { translateY: (s.shepherd.y - 11) * scale }],
            },
          ]}
        />
      </View>
      <Text pointerEvents="none" style={styles.count}>
        {inPen} / {s.sheep.length}
      </Text>
    </View>
  );
}

const KOHL = '#1B1613';

const styles = StyleSheet.create({
  root: { flex: 1, touchAction: 'none' } as object,
  world: { position: 'absolute', direction: 'ltr' },
  pen: {
    position: 'absolute',
    backgroundColor: 'rgba(120,80,40,0.35)',
    borderColor: '#5A3A1E',
    borderWidth: 4,
    borderTopWidth: 0,
  },
  sheep: {
    position: 'absolute',
    left: 0,
    top: 0,
    backgroundColor: '#F7F1E3',
    borderColor: KOHL,
    borderWidth: 1.5,
  },
  shepherd: { position: 'absolute', left: 0, top: 0, backgroundColor: KOHL },
  count: {
    position: 'absolute',
    top: 44,
    alignSelf: 'center',
    color: KOHL,
    fontSize: 20,
    fontWeight: '700',
    opacity: 0.7,
  },
});
