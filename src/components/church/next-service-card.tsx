'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { CalendarDays, Clock3, MapPin, ArrowUpRight } from 'lucide-react';
import { pathFor, type Lang, type Translation } from '@/lib/i18n/config';
import { MAP_DIRECTIONS_URL } from '@/lib/site';

export function NextServiceCard({
  lang,
  service,
  months,
  directions,
  initialTime,
  countdown,
}: {
  lang: Lang;
  service: Translation['home']['nextService'];
  months: readonly string[];
  directions: string;
  initialTime: number;
  countdown: Translation['common']['countdown'];
}) {
  const [now, setNow] = useState(initialTime);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  // Compare the two Saturday starts on the same UTC+5 wall clock.
  const local = now + 5 * 3600000;
  const target = new Date(local);
  target.setUTCDate(target.getUTCDate() + ((6 - target.getUTCDay() + 7) % 7));
  target.setUTCHours(9, 0, 0, 0);
  if (target.getTime() <= local) target.setUTCHours(10, 30);
  if (target.getTime() <= local) {
    target.setUTCDate(target.getUTCDate() + 7);
    target.setUTCHours(9, 0);
  }
  const minutes = Math.floor((target.getTime() - local) / 60000);
  return (
    <section className="wrap visit" aria-label={service.title}>
      <Link className="visit-item" href={pathFor(lang, 'schedule')}>
        <span className="visit-icon">
          <CalendarDays />
        </span>
        <div>
          <small>{service.title}</small>
          <strong>
            {service.weekday}, {target.getUTCDate()} {months[target.getUTCMonth()]}
          </strong>
          <span className="until">
            {countdown.title} {Math.floor(minutes / 1440)} {countdown.days}{' '}
            {Math.floor(minutes / 60) % 24} {countdown.hours} {minutes % 60} {countdown.minutes}
          </span>
        </div>
      </Link>
      <Link className="visit-item" href={pathFor(lang, 'schedule')}>
        <span className="visit-icon">
          <Clock3 />
        </span>
        <div className="service-times">
          {service.items.map((i) => (
            <div key={i.time}>
              <b>{i.time}</b>
              {i.label}
            </div>
          ))}
        </div>
      </Link>
      <Link className="visit-item" href={pathFor(lang, 'contact')}>
        <span className="visit-icon">
          <MapPin />
        </span>
        <div>
          <small>{service.location}</small>
          <strong>{service.address}</strong>
        </div>
      </Link>
      <a className="action blue" href={MAP_DIRECTIONS_URL} target="_blank" rel="noopener noreferrer">
        {directions}
        <ArrowUpRight size={17} />
      </a>
    </section>
  );
}
