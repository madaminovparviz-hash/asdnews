'use client';

import { useEffect, useState } from 'react';
import {
  BookOpen,
  Compass,
  HelpCircle,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import type { Translation } from '@/lib/i18n/config';
import { cn } from '@/lib/utils';

type TabKey = 'all' | 'understanding' | 'stories' | 'scriptures' | 'faq' | 'contact';

const SECTION_IDS: { key: Exclude<TabKey, 'all'>; id: string }[] = [
  { key: 'understanding', id: 'understanding-section' },
  { key: 'stories', id: 'stories-section' },
  { key: 'scriptures', id: 'scriptures-section' },
  { key: 'faq', id: 'faq-section' },
  { key: 'contact', id: 'contact-section' },
];

export function DreamsTabs({
  ariaLabel,
  tabs,
}: {
  ariaLabel: string;
  tabs: Translation['dreams']['tabs'];
}) {
  const [activeTab, setActiveTab] = useState<TabKey>('all');

  useEffect(() => {
    const elements = SECTION_IDS.map((s) => ({
      key: s.key,
      el: document.getElementById(s.id),
    })).filter((x): x is { key: Exclude<TabKey, 'all'>; el: HTMLElement } => Boolean(x.el));

    if (elements.length === 0) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const match = elements.find((x) => x.el === entry.target);
            if (match) setActiveTab(match.key);
          }
        }
      },
      { rootMargin: '-35% 0px -55% 0px', threshold: 0 },
    );

    for (const { el } of elements) io.observe(el);
    return () => io.disconnect();
  }, []);

  const items = [
    { key: 'all' as const, href: '#dreams-hero', label: tabs.intro, Icon: null },
    { key: 'understanding' as const, href: '#understanding-section', label: tabs.understanding, Icon: Compass },
    { key: 'stories' as const, href: '#stories-section', label: tabs.stories, Icon: Sparkles },
    { key: 'scriptures' as const, href: '#scriptures-section', label: tabs.scriptures, Icon: BookOpen },
    { key: 'faq' as const, href: '#faq-section', label: tabs.faq, Icon: HelpCircle },
    { key: 'contact' as const, href: '#contact-section', label: tabs.contact, Icon: MessageCircle },
  ];

  return (
    <nav
      aria-label={ariaLabel}
      className="sticky top-16 z-40 border-b border-border bg-background/90 backdrop-blur-md transition-all md:top-20"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-start gap-2 overflow-x-auto px-4 py-3 sm:px-6 md:justify-center lg:px-8">
        {items.map(({ key, href, label, Icon }) => {
          const isContact = key === 'contact';
          const isActive = activeTab === key;
          return (
            <a
              key={key}
              href={href}
              onClick={() => setActiveTab(key)}
              aria-current={isActive ? 'location' : undefined}
              className={cn(
                'inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full px-4 text-xs font-semibold uppercase tracking-wider transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isContact
                  ? isActive
                    ? 'bg-gold-soft font-bold text-gold-ink shadow-sm ring-1 ring-gold'
                    : 'border border-gold/40 bg-gold-soft/30 text-gold-ink hover:bg-gold-soft'
                  : isActive
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
              {label}
            </a>
          );
        })}
      </div>
    </nav>
  );
}
