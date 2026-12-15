import { NextResponse, type NextRequest } from 'next/server';
import { isValidLang, isValidPage } from '@/lib/i18n/config';
import { preferredLocale } from '@/lib/i18n/locale-preference';

function redirectWithLocale(request: NextRequest, destination: string) {
  const lang = preferredLocale(
    request.cookies.get('preferred-lang')?.value,
    request.headers.get('accept-language') ?? '',
  );
  const url = request.nextUrl.clone();
  url.pathname = `/${lang}${destination}`;
  const response = NextResponse.redirect(url);
  // Preference is user-specific; never share this redirect across visitors.
  response.headers.set('Cache-Control', 'private, no-store');
  response.headers.set('Vary', 'Accept-Language, Cookie');
  return response;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Redirect root `/` to `/ru` or `/tj`
  if (pathname === '/') {
    return redirectWithLocale(request, '');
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
    return redirectWithLocale(request, trimmed === 'home' ? '' : `/${trimmed}`);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|images|favicon\\.ico|robots\\.txt|sitemap\\.xml|manifest\\.webmanifest|.*\\.(?:png|jpg|jpeg|webp|svg|ico|css|js|txt|xml)).*)',
  ],
};
