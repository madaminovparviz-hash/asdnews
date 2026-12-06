'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Copy, Play, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const TARGET_DATE = new Date('2027-09-01T00:00:00Z').getTime();

interface TimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function calculateCountdown(): TimeRemaining {
  const diff = Math.max(0, TARGET_DATE - Date.now());
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

export function OneVoiceCountdown({
  label,
  daysLabel,
  hoursLabel,
  minutesLabel,
  secondsLabel,
}: {
  label: string;
  daysLabel: string;
  hoursLabel: string;
  minutesLabel: string;
  secondsLabel: string;
}) {
  const [countdown, setCountdown] = useState<TimeRemaining | null>(null);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setCountdown(calculateCountdown()));
    const timer = setInterval(() => {
      setCountdown(calculateCountdown());
    }, 1000);
    return () => {
      cancelAnimationFrame(raf);
      clearInterval(timer);
    };
  }, []);

  const blocks = [
    { value: countdown ? String(countdown.days) : '--', label: daysLabel, gold: false },
    { value: countdown ? String(countdown.hours).padStart(2, '0') : '--', label: hoursLabel, gold: false },
    { value: countdown ? String(countdown.minutes).padStart(2, '0') : '--', label: minutesLabel, gold: false },
    { value: countdown ? String(countdown.seconds).padStart(2, '0') : '--', label: secondsLabel, gold: true },
  ];

  return (
    <div className="mt-10 rounded-2xl border border-white/15 bg-white/10 p-6 shadow-2xl backdrop-blur-md">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-gold md:text-sm">
        {label}
      </p>
      <div className="mt-4 grid grid-cols-4 gap-2 sm:gap-4">
        {blocks.map((b) => (
          <div
            key={b.label}
            className="flex flex-col items-center rounded-xl border border-white/10 bg-navy/80 p-3 shadow-inner sm:p-4"
          >
            <span
              className={cn(
                'font-display text-2xl font-black tabular-nums sm:text-4xl md:text-5xl',
                b.gold ? 'text-gold' : 'text-white',
              )}
            >
              {b.value}
            </span>
            <span
              className={cn(
                'mt-1 text-[10px] font-medium uppercase tracking-wider sm:text-xs',
                b.gold ? 'text-gold/80' : 'text-white/60',
              )}
            >
              {b.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Click-to-load YouTube facade: avoids loading ~600 KB of YouTube scripts and
 * third-party requests until the visitor chooses to play the video.
 */
export function OneVoiceVideoEmbed({
  title,
  playLabel,
}: {
  title: string;
  playLabel: string;
}) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-inner ring-1 ring-border/50">
      {loaded ? (
        <iframe
          src="https://www.youtube-nocookie.com/embed/YpLD6p-z00g?autoplay=1&rel=0&modestbranding=1"
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="absolute inset-0 h-full w-full border-0"
        />
      ) : (
        <button
          type="button"
          onClick={() => setLoaded(true)}
          aria-label={`${playLabel}: ${title}`}
          className="group relative flex h-full w-full items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          <Image
            src="/images/onevoice.jpg"
            alt={title}
            fill
            sizes="(min-width: 1024px) 960px, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-navy/45 transition-colors group-hover:bg-navy/35" />
          <span className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full bg-gold text-[#22435F] shadow-2xl transition-transform duration-300 group-hover:scale-110 sm:h-20 sm:w-20">
            <Play className="ml-1 h-7 w-7 fill-current sm:h-8 sm:w-8" aria-hidden="true" />
          </span>
        </button>
      )}
    </div>
  );
}

export function CopyLinkButton({
  label,
  copiedMessage,
  variant = 'hero',
  className,
}: {
  label: string;
  copiedMessage: string;
  variant?: 'hero' | 'inline' | 'card';
  className?: string;
}) {
  const copyPageLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success(copiedMessage);
    } catch {
      /* clipboard permission denied */
    }
  };

  if (variant === 'inline') {
    return (
      <button
        type="button"
        onClick={copyPageLink}
        className={className}
      >
        {label}
      </button>
    );
  }

  if (variant === 'card') {
    return (
      <button
        type="button"
        onClick={copyPageLink}
        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground shadow-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
        {label}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={copyPageLink}
      className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
    >
      <Share2 className="h-4 w-4" aria-hidden="true" />
      {label}
    </button>
  );
}
