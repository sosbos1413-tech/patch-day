import { skyColor } from '../src/ui/sky';
test('السماء تبدأ أصفر وتنتهي برتقالياً داكناً', () => {
  expect(skyColor(0)).toBe('rgb(246,226,122)');
  expect(skyColor(1)).toBe('rgb(196,80,46)');
  expect(skyColor(5)).toBe(skyColor(1));
});
