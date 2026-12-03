import { skyColor } from '../src/ui/sky';
test('السماء تبدأ أصفر وتنتهي برتقالياً داكناً', () => {
  expect(skyColor(0)).toBe('rgb(244,226,166)');
  expect(skyColor(1)).toBe('rgb(184,83,47)');
  expect(skyColor(5)).toBe(skyColor(1));
});
