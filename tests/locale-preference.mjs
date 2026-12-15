import assert from 'node:assert/strict';
import { preferredLocale } from '../src/lib/i18n/locale-preference.ts';

const scenarios = [
  [undefined, '', 'ru'],
  [undefined, 'ru, tg;q=0.1', 'ru'],
  [undefined, 'ru;q=0.4, TG-TJ;q=1.0', 'tj'],
  [undefined, 'tg;q=0,ru;q=0.1', 'ru'],
  [undefined, 'en-US, xy-TG, ru;q=0.5', 'ru'],
  [undefined, 'tg;q=3, ru', 'ru'],
  [undefined, 'en, tj-tj;q=0.6', 'tj'],
  [undefined, 'tg, ru', 'tj'],
  ['ru', 'tg', 'ru'],
  ['tj', 'ru', 'tj'],
  ['bogus', 'tg', 'tj'],
];

for (const [cookie, acceptLanguage, expected] of scenarios) {
  assert.equal(preferredLocale(cookie, acceptLanguage), expected, `${cookie}: ${acceptLanguage}`);
}
console.log(`locale preference: ${scenarios.length} cases passed`);
