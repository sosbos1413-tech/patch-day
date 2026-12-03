/** لون السماء من تقدّم الجولة (0 إلى 1): تدرّج بين محطات HERD.SKY. */
import { HERD } from '../data/balance';

function hex(c: string): [number, number, number] {
  return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
}

export function skyColor(progress: number): string {
  const stops = HERD.SKY;
  const p = Math.min(1, Math.max(0, progress)) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(p));
  const f = p - i;
  const a = hex(stops[i]);
  const b = hex(stops[i + 1]);
  const ch = (k: number) => Math.round(a[k] + (b[k] - a[k]) * f);
  return `rgb(${ch(0)},${ch(1)},${ch(2)})`;
}
