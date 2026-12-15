import type { Lang } from './config';

function supported(primaryTag: string): Lang | undefined {
  if (primaryTag === 'tg' || primaryTag === 'tj') return 'tj';
  if (primaryTag === 'ru') return 'ru';
}

export function preferredLocale(languageCookie: string | undefined, acceptLanguage: string): Lang {
  if (languageCookie === 'ru' || languageCookie === 'tj') return languageCookie;

  let preference: Lang = 'ru';
  let bestWeight = 0;
  for (const range of acceptLanguage.toLowerCase().split(',')) {
    const [tag, ...params] = range.trim().split(';');
    if (!/^[a-z]+(?:-[a-z0-9]+)*$/.test(tag.trim())) continue;
    const lang = supported(tag.trim().split('-')[0]);
    if (!lang) continue;
    const q = params.find((value) => /^\s*q\s*=/.test(value));
    const qValue = q?.split('=')[1]?.trim();
    const weight = qValue === undefined ? 1
      : /^(?:0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/.test(qValue)
        ? Number(qValue)
        : 0;
    if (weight > bestWeight) {
      preference = lang;
      bestWeight = weight;
    }
  }
  return preference;
}
