import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Церковь Адвентистов Седьмого Дня в Душанбе',
    short_name: 'АСД Душанбе',
    description:
      'Церковь христиан Адвентистов Седьмого Дня в Душанбе, Таджикистан. Богослужения каждую субботу.',
    start_url: '/ru',
    display: 'standalone',
    background_color: '#FBF8F3',
    theme_color: '#2f5a7c',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}
