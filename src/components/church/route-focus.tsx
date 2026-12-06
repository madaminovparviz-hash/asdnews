'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { isValidPage, pathFor, type Lang, type PageId } from '@/lib/i18n/config';

/**
 * Handles legacy hash URLs (#/ru/about, #/tj/schedule) and moves keyboard focus
 * to #main-content after client-side route transitions.
 */
export function RouteFocusManager() {
  const pathname = usePathname();
  const router = useRouter();
  const isFirstRender = useRef(true);

  useEffect(() => {
    const match = /^#\/(ru|tj)(?:\/([a-z-]+))?/i.exec(window.location.hash);
    if (!match) return;
    const hashLang: Lang = match[1].toLowerCase() === 'tj' ? 'tj' : 'ru';
    const rawPage = match[2]?.toLowerCase();
    const hashPage: PageId = rawPage && isValidPage(rawPage) ? rawPage : 'home';
    router.replace(pathFor(hashLang, hashPage));
  }, [router]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const main = document.getElementById('main-content');
    main?.focus({ preventScroll: true });
  }, [pathname]);

  return null;
}
