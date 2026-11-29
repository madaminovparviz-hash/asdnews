import { ru, type Translation } from './ru';
import { tj } from './tj';

export type Lang = 'ru' | 'tj';
export type PageId =
  | 'home'
  | 'about'
  | 'schedule'
  | 'news'
  | 'onevoice'
  | 'faq'
  | 'prayer'
  | 'dreams'
  | 'contact';

export const LANGS: readonly Lang[] = ['ru', 'tj'] as const;
export const DEFAULT_LANG: Lang = 'ru';

export const PAGES: readonly PageId[] = [
  'home',
  'about',
  'schedule',
  'news',
  'onevoice',
  'faq',
  'prayer',
  'dreams',
  'contact',
] as const;

export const SUB_PAGES: readonly Exclude<PageId, 'home'>[] = [
  'about',
  'schedule',
  'news',
  'onevoice',
  'faq',
  'prayer',
  'dreams',
  'contact',
];

export const DICTS: Record<Lang, Translation> = { ru, tj };

export function isValidLang(value: string): value is Lang {
  return value === 'ru' || value === 'tj';
}

export function isValidPage(value: string): value is PageId {
  return (PAGES as readonly string[]).includes(value);
}

export function getDictionary(lang: Lang): Translation {
  return DICTS[lang];
}

export function pathFor(lang: Lang, page: PageId): string {
  return page === 'home' ? `/${lang}` : `/${lang}/${page}`;
}

export type { Translation };
export { ru as ruDict, tj as tjDict };
