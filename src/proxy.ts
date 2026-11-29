import { NextResponse, type NextRequest } from 'next/server';
import { DEFAULT_LANG, isValidLang, isValidPage, type Lang } from '@/lib/i18n/config';

function detectLocale(request: NextRequest): Lang {
  const cookieLang = request.cookies.get('preferred-lang')?.value;
  if (cookieLang && isValidLang(cookieLang)) {
    return cookieLang;
  }
  const acceptLang = request.headers.get('accept-language')?.toLowerCase() ?? '';
  if (acceptLang.includes('tg') || acceptLang.includes('tj')) {
    return 'tj';
  }
  return DEFAULT_LANG;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Redirect root `/` to `/ru` or `/tj`
  if (pathname === '/') {
    const lang = detectLocale(request);
    const url = request.nextUrl.clone();
    url.pathname = `/${lang}`;
    return NextResponse.redirect(url);
  }

  // Normalize `/ru/home` or `/tj/home` to `/ru` or `/tj`
  if (pathname === '/ru/home' || pathname === '/tj/home') {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(0, 3);
    return NextResponse.redirect(url, 308);
  }

  // Redirect bare known pages (e.g. `/about`, `/schedule`) to `/${lang}/${page}`
  const trimmed = pathname.replace(/^\/+|\/+$/g, '');
  if (trimmed && !trimmed.includes('/') && !isValidLang(trimmed) && isValidPage(trimmed)) {
    const lang = detectLocale(request);
    const url = request.nextUrl.clone();
    url.pathname = trimmed === 'home' ? `/${lang}` : `/${lang}/${trimmed}`;
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|images|favicon\\.ico|robots\\.txt|sitemap\\.xml|manifest\\.webmanifest|.*\\.(?:png|jpg|jpeg|webp|svg|ico|css|js|txt|xml)).*)',
  ],
};
