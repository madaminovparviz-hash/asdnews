import type { Kind } from './cms';
import { pathFor, type Lang } from './i18n/config';
import { dayKey, type LocalizedEvent } from './events';

export const CONTENT_SECTIONS = {
  EVENT: 'events',
  NEWS: 'news',
  SERMON: 'sermons',
} as const satisfies Record<Kind, string>;

export type ContentSection = (typeof CONTENT_SECTIONS)[Kind];
export const PUBLICATION_ID = /^[A-Za-z0-9-]{1,100}$/;

export function contentKind(section: string): Kind | undefined {
  switch (section) {
    case 'events': return 'EVENT';
    case 'news': return 'NEWS';
    case 'sermons': return 'SERMON';
  }
}

export function detailPath(lang: Lang, kind: Kind, id: string) {
  return `/${lang}/${CONTENT_SECTIONS[kind]}/${encodeURIComponent(id)}`;
}

export function eventLink(lang: Lang, event: LocalizedEvent) {
  if (event.publicationId) return detailPath(lang, 'EVENT', event.publicationId);
  return `${pathFor(lang, 'news')}#${dayKey(event.date)}~${encodeURIComponent(event.id)}`;
}
