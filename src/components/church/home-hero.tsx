import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, CalendarDays, Heart, MapPin } from 'lucide-react';
import { pathFor, type Lang, type Translation } from '@/lib/i18n/config';

export type VisitMeeting = {
  dayLabel: string;
  slots: readonly { title: string; time: string }[];
  address: string;
  directionsUrl: string;
  isThisSaturday: boolean;
};

export function HomeHero({
  lang,
  hero,
  common,
  address,
  meeting,
}: {
  lang: Lang;
  hero: Translation['home']['hero'];
  common: Pick<Translation['common'], 'directions' | 'prayerLink'>;
  address: string;
  meeting?: VisitMeeting;
}) {
  return (
    <section className="panorama" aria-labelledby="home-title">
      <Image
        className="scene"
        alt=""
        src="/images/dawn.webp"
        fill
        sizes="100vw"
        preload
      />
      <div className="wrap panorama-in">
        <div className="hero-story">
          <span className="kicker">{hero.badge}</span>
          <h1 id="home-title">
            {meeting?.isThisSaturday ? hero.title : hero.alternateTitle}
            {meeting?.isThisSaturday && <span>{hero.accent}</span>}
          </h1>
          <p>{hero.subtitle}</p>
          <Link className="hero-prayer" href={pathFor(lang, 'prayer')}>
            <Heart size={18} aria-hidden="true" />
            {common.prayerLink}
          </Link>
        </div>

        <div className="hero-visit">
          <div className="hero-visit-plan">
            <h2><CalendarDays aria-hidden="true" />{meeting?.dayLabel ?? hero.schedule}</h2>
            {meeting && (
              <ul className="hero-times">
                {meeting.slots.map((slot) => (
                  <li key={slot.time + slot.title}>
                    <time>{slot.time}</time>
                    <span>{slot.title}</span>
                  </li>
                ))}
              </ul>
            )}
            {meeting ? <p className="hero-open">{hero.welcome}</p> : (
              <Link className="hero-text-link" href={pathFor(lang, 'schedule')}>{hero.checkSchedule}</Link>
            )}
          </div>

          <div className="hero-visit-location">
            <p className="hero-address"><MapPin size={18} aria-hidden="true" />{meeting?.address ?? address}</p>
            <div className="hero-actions">
              {meeting?.directionsUrl ? (
                <a className="action honey" href={meeting.directionsUrl} target="_blank" rel="noopener noreferrer">
                  {common.directions} <ArrowUpRight size={17} aria-hidden="true" />
                </a>
              ) : (
                <Link className="action honey" href={pathFor(lang, 'contact')}>{hero.location}</Link>
              )}
              <Link className="action visit-faq" href={pathFor(lang, 'faq')}>{hero.firstVisit}</Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
