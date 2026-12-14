'use client';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, LockKeyhole, Send } from 'lucide-react';
import { submission } from '@/lib/cms';
import type { Translation } from '@/lib/i18n/config';

export function MessageForm({ kind, t }: { kind: 'contact' | 'prayer'; t: Translation['messageForm'] }) {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm({ resolver: zodResolver(submission), defaultValues: { kind } });
  if (sent)
    return (
      <div role="status" className="mt-6 flex flex-wrap items-center gap-3 rounded-xl bg-muted p-5">
        <Check size={20} />
        {t.sent}
        <button onClick={() => setSent(false)} className="underline">
          {t.another}
        </button>
      </div>
    );
  return (
    <form
      className="inquiry"
      onSubmit={handleSubmit(
        async (data) => {
          setError('');
          try {
            const res = await fetch('/api/submit', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(data),
            });
            if (!res.ok) {
              setError(res.status === 429 ? t.limited : t.failed);
              return;
            }
            reset();
            setSent(true);
          } catch {
            setError(t.failed);
          }
        },
        () => setError(t.invalid),
      )}
    >
      <label>
        {kind === 'prayer' ? t.optional : t.name}
        <input autoComplete="name" maxLength={100} required={kind === 'contact'} {...register('name')} />
      </label>
      {kind === 'contact' && (
        <label>
          {t.email}
          <input type="email" required autoComplete="email" maxLength={254} {...register('email')} />
        </label>
      )}
      <label>
        {kind === 'prayer' ? t.prayer : t.message}
        <textarea required rows={4} minLength={3} maxLength={3000} {...register('message')} />
      </label>
      {kind === 'contact' && (
        <small className="flex items-center gap-2 text-muted-foreground">
          <LockKeyhole size={15} />
          {t.private}
        </small>
      )}
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      <button className="action blue" disabled={isSubmitting}>
        <Send size={17} />
        {isSubmitting ? t.wait : t.submit}
      </button>
    </form>
  );
}
