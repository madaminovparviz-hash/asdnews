'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowLeft, CalendarDays, MapPin, Heart, BookOpen } from 'lucide-react';
import { pathFor, type Lang, type Translation } from '@/lib/i18n/config';

const pictures = ['dawn.webp', 'hero.jpg', 'prayer.jpg'];
const icons = [CalendarDays, BookOpen, Heart];
const links = ['schedule', 'faq', 'prayer'] as const;

export function HomeHero({ lang, hero }: { lang: Lang; hero: Translation['home']['hero'] }) {
  const [active, setActive] = useState(0);
  const slides = [hero, ...hero.slides];
  const slide = slides[active];
  const Icon = icons[active];
  const move = (delta: number) => setActive((i) => (i + delta + slides.length) % slides.length);
  return (
    <section className="panorama" aria-label={hero.badge}>
      <Image
        key={active}
        className={'scene scene-' + active}
        alt={slide.imageAlt}
        src={'/images/' + pictures[active]}
        fill
        sizes="(max-width:760px) 1100px, (max-width:1300px) 1500px, 100vw"
        priority={active === 0}
      />
      <div className="wrap panorama-in">
        <div key={active} className="hero-story" aria-live="polite">
          <div className="kicker">
            <MapPin size={16} />
            {hero.badge}
          </div>
          <h1>
            {slide.title} <span>{slide.accent}</span>
          </h1>
          <p>{slide.subtitle}</p>
          <div className="hero-actions">
            <Link className="action honey" href={pathFor(lang, links[active])}>
              <Icon size={19} />
              {slide.ctaPrimary}
            </Link>
            <Link className="action glass" href={pathFor(lang, 'about')}>
              {hero.ctaSecondary}
              <ArrowRight size={17} />
            </Link>
          </div>
        </div>
        <div className="slide-controls">
          <div className="slide-dots">
            {slides.map((s, i) => (
              <button
                key={s.title}
                aria-label={s.title + ' ' + s.accent}
                aria-pressed={active === i}
                onClick={() => setActive(i)}
              />
            ))}
          </div>
          <div className="slide-arrows">
            <button aria-label={hero.previous} onClick={() => move(-1)}>
              <ArrowLeft size={19} />
            </button>
            <button aria-label={hero.next} onClick={() => move(1)}>
              <ArrowRight size={19} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
