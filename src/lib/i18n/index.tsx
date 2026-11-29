'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  type ReactNode,
} from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  DEFAULT_LANG,
  DICTS,
  isValidLang,
  isValidPage,
  LANGS,
  PAGES,
  pathFor,
  ruDict,
  tjDict,
  type Lang,
  type PageId,
  type Translation,
} from './config';

interface SiteContextValue {
  lang: Lang;
  page: PageId;
  t: Translation;
  navigate: (page: PageId) => void;
  setLang: (lang: Lang) => void;
}

const SiteContext = createContext<SiteContextValue | null>(null);

export function SiteProvider({
  initialLang = DEFAULT_LANG,
  children,
}: {
  initialLang?: Lang;
  children: ReactNode;
}) {
  const router = useRouter();
  const params = useParams<{ lang?: string; page?: string }>();

  const lang: Lang =
    typeof params?.lang === 'string' && isValidLang(params.lang)
      ? params.lang
      : initialLang;

  const page: PageId =
    typeof params?.page === 'string' && isValidPage(params.page)
      ? params.page
      : 'home';

  // Support legacy hash URLs (#/ru/about, #/tj/schedule, etc.)
  useEffect(() => {
    const match = /^#\/(ru|tj)(?:\/([a-z-]+))?/i.exec(window.location.hash);
    if (!match) return;
    const hashLang: Lang = match[1].toLowerCase() === 'tj' ? 'tj' : 'ru';
    const rawPage = match[2]?.toLowerCase();
    const hashPage: PageId = rawPage && isValidPage(rawPage) ? rawPage : 'home';
    router.replace(pathFor(hashLang, hashPage));
  }, [router]);

  // Persist language & sync <html lang>
  useEffect(() => {
    try {
      window.localStorage.setItem('preferred-lang', lang);
    } catch {
      /* private mode */
    }
    document.cookie = `preferred-lang=${lang}; path=/; max-age=31536000; SameSite=Lax`;
    document.documentElement.lang = lang === 'ru' ? 'ru' : 'tg';
  }, [lang]);

  const navigate = useCallback(
    (targetPage: PageId) => {
      router.push(pathFor(lang, targetPage));
    },
    [lang, router],
  );

  const setLang = useCallback(
    (nextLang: Lang) => {
      if (nextLang === lang) return;
      try {
        window.localStorage.setItem('preferred-lang', nextLang);
      } catch {
        /* private mode */
      }
      document.cookie = `preferred-lang=${nextLang}; path=/; max-age=31536000; SameSite=Lax`;
      router.push(pathFor(nextLang, page), { scroll: false });
    },
    [lang, page, router],
  );

  return (
    <SiteContext.Provider
      value={{ lang, page, t: DICTS[lang], navigate, setLang }}
    >
      {children}
    </SiteContext.Provider>
  );
}

export function useSite(): SiteContextValue {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSite must be used within SiteProvider');
  return ctx;
}

export function useT(): Translation {
  return useSite().t;
}

export {
  LANGS,
  PAGES,
  pathFor,
  ruDict,
  tjDict,
  type Lang,
  type PageId,
  type Translation,
};
