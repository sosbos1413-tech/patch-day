import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Text, View, useWindowDimensions, StyleSheet } from 'react-native';
import { HERD } from '../data/balance';
import { createHerd, result, stepHerd, type HerdResult, type HerdState, type Vec } from '../engine/herd';
import { Ground, Pen, Sheep, Shepherd } from './art';
import { feel } from './feel';
import { skyColor } from './sky';
import { COLORS, FONT, FX, SIZE, ar } from './theme';

const STEP = 1 / 60;
const MAX_STEPS_PER_FRAME = 5; // لا ندخل دوامة موت إذا تأخر إطار

const PEN_RECT = { x: HERD.PEN_X, y: HERD.PEN_Y, w: HERD.PEN_W, h: HERD.PEN_H };

interface Props {
  seed: number;
  onFinish: (r: HerdResult) => void;
}

export function GameScreen({ seed, onFinish }: Props) {
  const { width, height } = useWindowDimensions();
  const scale = Math.min(width / HERD.WORLD_W, height / HERD.WORLD_H);
  const offX = (width - HERD.WORLD_W * scale) / 2;
  const offY = (height - HERD.WORLD_H * scale) / 2;

  // تهيئة كسولة: createHerd لا يُستدعى في كل إطار رسم
  const [initialHerd] = useState(() => createHerd(seed));
  const stateRef = useRef<HerdState>(initialHerd);
  const targetRef = useRef<Vec | null>(null);
  const scaleRef = useRef({ scale, offX, offY });
  scaleRef.current = { scale, offX, offY };
  const [, setFrame] = useState(0);
  // حالة الشكل فقط (لا تدخل المحرك): ومضة الحظيرة، لحظة دخول كل غنمة، زاوية الرأس، علامات +١
  const fx = useRef({
    flash: 0,
    penned: 0,
    entered: new Map<number, number>(),
    angle: new Map<number, number>(),
    plus: [] as { t0: number; dx: number }[],
  });

  useEffect(() => {
    stateRef.current = createHerd(seed);
    targetRef.current = null;
    fx.current = { flash: 0, penned: 0, entered: new Map(), angle: new Map(), plus: [] };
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
      trackFx(stateRef.current, fx.current, n * STEP);
      setFrame((f) => (f + 1) & 0xffff);
      if (stateRef.current.over && !finished) {
        finished = true;
        feel.roundEnd();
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
  const f = fx.current;
  const inPen = s.sheep.filter((x) => x.inPen).length;
  const touching = targetRef.current;
  const bump = 1 + 0.3 * f.flash;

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
        <Ground k={scale} />
        <Pen
          k={scale}
          rect={PEN_RECT}
          flash={Math.round(f.flash * 20) / 20}
        />
        {f.plus.map((p, i) => {
          const a = (s.time - p.t0) / FX.PLUS_SECONDS;
          return (
            <Text
              key={i}
              style={[
                styles.plus,
                {
                  left: (HERD.PEN_X + HERD.PEN_W / 2 + p.dx - 20) * scale,
                  top: (HERD.PEN_Y - 14 - 34 * a) * scale,
                  width: 40 * scale,
                  fontSize: 18 * scale,
                  opacity: Math.max(0, 1 - a),
                },
              ]}
            >
              {'+' + ar(1)}
            </Text>
          );
        })}
        <View
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: HERD.FEAR_RADIUS * 2 * scale,
            height: HERD.FEAR_RADIUS * 2 * scale,
            borderRadius: HERD.FEAR_RADIUS * scale,
            borderWidth: 1.5,
            borderColor: COLORS.KOHL,
            opacity: 0.2,
            transform: [
              { translateX: (s.shepherd.x - HERD.FEAR_RADIUS) * scale },
              { translateY: (s.shepherd.y - HERD.FEAR_RADIUS) * scale },
            ],
          }}
        />
        {s.sheep.map((sh) => {
          const age = s.time - (f.entered.get(sh.id) ?? -9);
          const pop = age >= 0 && age < FX.POP_SECONDS ? 1 + 0.45 * Math.sin((age / FX.POP_SECONDS) * Math.PI) : 1;
          return (
            <Sheep
              key={sh.id}
              k={scale}
              style={{
                transform: [
                  { translateX: (sh.x - SIZE.SHEEP_W / 2) * scale },
                  { translateY: (sh.y - SIZE.SHEEP_H / 2) * scale },
                  { rotate: `${f.angle.get(sh.id) ?? 0}rad` },
                  { scale: pop },
                ],
              }}
            />
          );
        })}
        <Shepherd
          k={scale}
          style={{
            transform: [
              { translateX: (s.shepherd.x - SIZE.SHEPHERD / 2) * scale },
              { translateY: (s.shepherd.y - SIZE.SHEPHERD / 2) * scale },
            ],
          }}
        />
        {touching && (
          <View
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: 16 * scale,
              height: 16 * scale,
              borderRadius: 8 * scale,
              borderWidth: 2,
              borderColor: COLORS.WOOL,
              transform: [{ translateX: (touching.x - 8) * scale }, { translateY: (touching.y - 8) * scale }],
            }}
          />
        )}
      </View>
      <View pointerEvents="none" style={[styles.pill, { transform: [{ scale: bump }] }]}>
        <Text style={styles.count}>
          {ar(inPen)} / {ar(s.sheep.length)}
        </Text>
      </View>
    </View>
  );
}

/** ردة الفعل البصرية: تُحدَّث من حالة المحرك بلا تعديلها. */
function trackFx(s: HerdState, f: FxState, dt: number): void {
  f.flash = Math.max(0, f.flash - FX.FLASH_DECAY * dt);
  let penned = 0;
  for (const sh of s.sheep) {
    if (sh.inPen) {
      penned++;
      if (!f.entered.has(sh.id)) {
        f.entered.set(sh.id, s.time);
        f.flash = 1;
        f.plus.push({ t0: s.time, dx: ((sh.x - HERD.PEN_X) / HERD.PEN_W - 0.5) * 60 });
      }
    }
    const speed = Math.hypot(sh.vx, sh.vy);
    const prev = f.angle.get(sh.id);
    if (speed > 6) {
      const want = Math.atan2(sh.vy, sh.vx);
      if (prev === undefined) f.angle.set(sh.id, want);
      else {
        let d = want - prev;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        f.angle.set(sh.id, prev + d * 0.2);
      }
    }
  }
  if (penned > f.penned) feel.sheepPenned();
  f.penned = penned;
  f.plus = f.plus.filter((p) => s.time - p.t0 < FX.PLUS_SECONDS).slice(-3);
}

interface FxState {
  flash: number;
  penned: number;
  entered: Map<number, number>;
  angle: Map<number, number>;
  plus: { t0: number; dx: number }[];
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden', touchAction: 'none' } as object,
  world: { position: 'absolute', direction: 'ltr' },
  plus: {
    position: 'absolute',
    textAlign: 'center',
    color: COLORS.OASIS,
    fontFamily: FONT.bodyBold,
    fontWeight: '800',
    backgroundColor: COLORS.WOOL,
    borderColor: COLORS.KOHL,
    borderWidth: 1.5,
    borderRadius: 14,
    overflow: 'hidden',
  },
  pill: {
    position: 'absolute',
    top: 48,
    alignSelf: 'center',
    minWidth: 96,
    paddingHorizontal: 18,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: COLORS.WOOL,
    borderColor: COLORS.KOHL,
    borderWidth: 2,
    alignItems: 'center',
  },
  count: {
    color: COLORS.KOHL,
    fontFamily: FONT.display,
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 34,
  },
});
