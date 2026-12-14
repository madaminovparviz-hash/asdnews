import { configured } from '@/lib/admin-session';
import {connection} from 'next/server';
import { MessageForm } from './message-form';
import Image from 'next/image';
import {
  Heart,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { getDictionary, type Lang } from '@/lib/i18n/config';
import { CHURCH } from '@/lib/site';
import { FadeIn } from './fade-in';
import { WhatsappIcon } from './messenger-icons';
import { PageHeader } from './section-heading';

export async function PrayerPage({ lang }: { lang: Lang }) {
  await connection();
  const t = getDictionary(lang);

  return (
    <>
      <PageHeader title={t.prayer.title} subtitle={t.prayer.subtitle} />

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-20 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr]">
          {/* Action block */}
          <div className="flex h-full flex-col justify-center rounded-3xl border border-border bg-card p-6 shadow-sm md:p-10">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gold-soft text-gold-ink">
              <Heart className="h-6 w-6" aria-hidden="true" />
            </span>

            <h2 className="mt-5 font-display text-2xl font-bold text-foreground md:text-3xl">
              {t.prayer.form.title}
            </h2>

            <p className="mt-3 text-base leading-relaxed text-muted-foreground md:text-lg">
              {configured('pastor')?t.messageForm.private:t.prayer.messengerDesc}
            </p>

            {configured('pastor')&&<MessageForm kind="prayer" t={t.messageForm}/>}
              <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={CHURCH.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[45px] items-center justify-center gap-3 rounded-2xl bg-[#137653] px-4 text-sm font-semibold text-white shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#20ba59] hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <WhatsappIcon className="h-5 w-5" aria-hidden="true" />
                {t.prayer.writeWhatsapp}
              </a>

              <a
                href={CHURCH.telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[45px] items-center justify-center gap-3 rounded-2xl bg-[#166b99] px-4 text-sm font-semibold text-white shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#1e8bc0] hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Send className="h-5 w-5" aria-hidden="true" />
                {t.prayer.writeTelegram}
              </a>
            </div>

            <div className="mt-8 rounded-2xl border border-gold/30 bg-gold-soft/30 p-4 text-xs leading-relaxed text-muted-foreground">
              <p>{t.prayer.confidentialNote}</p>
            </div>
          </div>

          {/* Side column */}
          <div className="space-y-6">
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-gold/25 shadow-lg">
              <Image
                src="/images/prayer.jpg"
                alt={t.prayer.imageAlt}
                fill
                priority
                sizes="(min-width: 1024px) 45vw, 100vw"
                className="object-cover"
              />
            </div>

            <FadeIn delay={120}>
              <div className="rounded-3xl bg-navy p-6 text-[#E9EEF3] shadow-md md:p-7">
                <h3 className="flex items-center gap-2 font-display text-lg font-bold text-gold">
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                  {t.prayer.promises.title}
                </h3>
                <ul className="mt-4 space-y-4">
                  {t.prayer.promises.items.map((p) => (
                    <li key={p.ref} className="border-l-2 border-gold/50 pl-4">
                      <p className="text-sm leading-relaxed">{p.text}</p>
                      <cite className="mt-1 block text-xs font-bold uppercase tracking-wider not-italic text-gold">
                        {p.ref}
                      </cite>
                    </li>
                  ))}
                </ul>
              </div>
            </FadeIn>

            <FadeIn delay={180}>
              <div className="flex items-start gap-4 rounded-3xl border border-border bg-card p-6 shadow-sm">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gold-soft text-gold-ink">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-display text-base font-bold text-foreground">
                    {t.prayer.privacy.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {t.prayer.privacy.text}
                  </p>
                </div>
              </div>
            </FadeIn>
          </div>
        </div>
      </section>
    </>
  );
}
