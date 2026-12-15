'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Check, Eye, Pencil, X } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { categories, covers, kinds, publication, publicationDraft, type DraftEntry, type EditorialDetail, type EditorialVersion, type Kind } from '@/lib/cms';
import type { Labels } from '@/lib/i18n/admin';
import type { Translation } from '@/lib/i18n/config';

export type SavedEditorial = EditorialVersion & { id: string; published: boolean };
type Props = {
  t: Labels;
  lang: 'ru' | 'tj';
  kind: Kind;
  post?: EditorialDetail;
  today: string;
  labels: Translation['news']['categories'];
  close: () => void;
  mutate: (action: Record<string, unknown>, quiet?: boolean) => Promise<SavedEditorial | null>;
};

export function Editor({ t, lang, labels, kind, post, today, close, mutate }: Props) {
  const [preview, setPreview] = useState(false);
  const [notice, setNotice] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [identity, setIdentity] = useState<SavedEditorial | undefined>(post);
  const identityRef = useRef<SavedEditorial | undefined>(post);
  const inFlight = useRef(false);
  const blockedFingerprint = useRef('');
  const { register, control, setValue, getValues, reset, formState: { isDirty } } = useForm<DraftEntry>({
    defaultValues: post?.data ?? {
      kind, titleRu: '', titleTj: '', bodyRu: '', bodyTj: '',
      day: today, time: '10:30', category: 'community', speaker: '', video: '', cover: covers[0],
    },
  });
  const values = useWatch({ control });
  const fingerprint = JSON.stringify(values);
  const savedFingerprint = useRef(fingerprint);

  useEffect(() => {
    if (!isDirty || fingerprint === savedFingerprint.current || fingerprint === blockedFingerprint.current || inFlight.current)
      return;
    const timer = setTimeout(async () => {
      if (inFlight.current) return;
      const data = publicationDraft.safeParse(getValues());
      if (!data.success) return;
      inFlight.current = true;
      setSaving(true);
      setNotice(t.autosaving);
      const existing = identityRef.current;
      const saved = await mutate(existing ? { op: 'draft', ...version(existing), data: data.data } :
        { op: 'newDraft', data: data.data }, true);
      if (saved) {
        identityRef.current = saved;
        setIdentity(saved);
        savedFingerprint.current = fingerprint;
        setNotice(t.draftSaved);
      } else {
        blockedFingerprint.current = fingerprint;
        setNotice(t.saveRetry);
      }
      inFlight.current = false;
      setSaving(false);
    }, 1400);
    return () => clearTimeout(timer);
  }, [fingerprint, getValues, isDirty, mutate, saving, t]);

  async function send(op: 'draft' | 'publish' | 'unpublish' | 'restore', revisionId?: string) {
    if (inFlight.current) return;
    const data = op === 'publish' ? publication.omit({ published: true }).safeParse(getValues()) :
      publicationDraft.safeParse(getValues());
    if ((op === 'draft' || op === 'publish') && !data.success) {
      setErrors([...new Set(data.error.issues.map((issue) => String(issue.path[0])))]);
      return;
    }
    setErrors([]);
    inFlight.current = true;
    setSaving(true);
    const existing = identityRef.current;
    const saved = await mutate(existing
      ? { op, ...version(existing), ...(data.success && { data: data.data }), revisionId }
      : { op: op === 'publish' ? 'newPublication' : 'newDraft', ...(data.success && { data: data.data }) });
    if (saved) {
      setIdentity(saved);
      identityRef.current = saved;
      savedFingerprint.current = fingerprint;
      setNotice(op === 'draft' ? t.draftSaved : t.saved);
      if (op === 'restore') {
        const response = await fetch('/api/admin?view=editorial&id=' + encodeURIComponent(saved.id), { cache: 'no-store' }).catch(() => null);
        if (response?.ok) {
          const detail: EditorialDetail = await response.json();
          reset(detail.data);
          savedFingerprint.current = JSON.stringify(detail.data);
          setNotice(t.restoredDraft);
        } else setNotice(t.reloadDraft);
      }
      if (op === 'publish' || op === 'unpublish') close();
    } else {
      blockedFingerprint.current = fingerprint;
      setNotice(t.saveRetry);
    }
    inFlight.current = false;
    setSaving(false);
  }

  const dismiss = () => {
    if (inFlight.current) return;
    if (isDirty && fingerprint !== savedFingerprint.current && !window.confirm(t.discardUnsaved)) return;
    close();
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void send('draft');
      }}
      className="editor-form"
      noValidate
    >
      <div className="bar">
        <h2>{post ? t.edit : t.newPost}</h2>
        <button type="button" onClick={dismiss} className="icon-btn" aria-label={t.cancel}>
          <X />
        </button>
      </div>
      {identity?.published && <p className="hint">{t.liveIsolated}</p>}
      {preview ? (
        <div className="preview-copy">
          {values.kind === 'SERMON' && (
            <Image width={640} height={280} src={'/images/' + values.cover} alt="" />
          )}
          <small>{values.day} · {values.kind === 'EVENT' ? values.time : values.speaker}</small>
          <h3 lang="ru">{values.titleRu}</h3>
          <p lang="ru">{values.bodyRu}</p>
          <h3 lang="tg">{values.titleTj}</h3>
          <p lang="tg">{values.bodyTj}</p>
        </div>
      ) : (
        <>
          <div className="form-grid">
            <label>
              {t.kind}
              <select {...register('kind')}>
                {kinds.map((k) => <option key={k} value={k}>{t[k]}</option>)}
              </select>
            </label>
            <label>
              {t.day}
              <input type="date" aria-invalid={errors.includes('day') || undefined} {...register('day')} />
            </label>
            {values.kind === 'EVENT' && (
              <label>{t.time}<input type="time" aria-invalid={errors.includes('time') || undefined} {...register('time')} /></label>
            )}
            {values.kind !== 'SERMON' && (
              <label>
                {t.category}
                <select {...register('category')}>
                  {categories.map((c) => <option key={c} value={c}>{labels[c]}</option>)}
                </select>
              </label>
            )}
          </div>
          <p className="hint">{t.dateHelp}</p>
          <div className="form-grid">
            {(['Ru', 'Tj'] as const).map((code) => (
              <div key={code} className="editor-lang" lang={code === 'Ru' ? 'ru' : 'tg'}>
                <b>{code === 'Ru' ? 'Русский' : 'Тоҷикӣ'}</b>
                <label>
                  {t.title}
                  <input maxLength={140} aria-invalid={errors.includes('title' + code) || undefined} {...register(`title${code}`)} />
                  {errors.includes('title' + code) && <small className="text-destructive">{t.requiredTitle}</small>}
                </label>
                <label>
                  {t.text}
                  <textarea rows={5} maxLength={3000} aria-invalid={errors.includes('body' + code) || undefined} {...register(`body${code}`)} />
                  {errors.includes('body' + code) && <small className="text-destructive">{t.requiredText}</small>}
                </label>
              </div>
            ))}
          </div>
          {values.kind === 'SERMON' && (
            <>
              <div className="form-grid">
                <label>{t.speaker}<input maxLength={130} {...register('speaker')} /></label>
                <label>{t.video}<input type="url" maxLength={500} aria-invalid={errors.includes('video') || undefined} {...register('video')} /></label>
              </div>
              <fieldset>
                <legend>{t.cover}</legend>
                <div className="cover-row">
                  {covers.map((c, i) => (
                    <button type="button" key={c} aria-label={t.cover + ' ' + (i + 1)}
                      aria-pressed={values.cover === c} onClick={() => setValue('cover', c, { shouldDirty: true })}>
                      <Image src={'/images/' + c} width={96} height={62} alt="" />
                    </button>
                  ))}
                </div>
              </fieldset>
            </>
          )}
        </>
      )}
      {post && post.revisions.length > 0 && (
        <details>
          <summary>{t.history}</summary>
          <p className="hint">{t.restoreHelp}</p>
          {post.revisions.map((r) => (
            <div key={r.id} className="bar">
              <time dateTime={r.createdAt}>{new Intl.DateTimeFormat(lang === 'ru' ? 'ru' : 'tg', {
                dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Dushanbe',
              }).format(new Date(r.createdAt))} · {r.role === 'pastor' ? t.pastor : t.editor}</time>
              <button type="button" className="soft" disabled={saving} onClick={() => {
                if (window.confirm(t.restoreHelp)) void send('restore', r.id);
              }}>{t.restoreDraft}</button>
            </div>
          ))}
        </details>
      )}
      {!!errors.length && <p role="alert" className="text-destructive">{t.invalid}</p>}
      <p role="status" className="hint">{notice}</p>
      <div className="editor-foot">
        <button type="button" className="soft" onClick={() => setPreview((v) => !v)}>
          {preview ? <Pencil /> : <Eye />}{preview ? t.edit : t.preview}
        </button>
        <button type="submit" className="soft" disabled={saving}>{t.saveDraft}</button>
        {identity?.published && <button type="button" className="soft" disabled={saving} onClick={() => {
          if (window.confirm(t.confirmHide)) void send('unpublish');
        }}>{t.unpublish}</button>}
        <button type="button" className="solid" disabled={saving} onClick={() => void send('publish')}>
          <Check />
          {(values.day || '') > today && values.kind !== 'EVENT' ? t.plan : identity?.published ? t.updatePublic : t.publish}
        </button>
      </div>
    </form>
  );
}

function version({ id, updatedAt, draftVersion }: SavedEditorial) {
  return { id, updatedAt, draftVersion };
}
