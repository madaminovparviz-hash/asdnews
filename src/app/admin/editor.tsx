'use client';
import Image from 'next/image';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Eye, Pencil, X } from 'lucide-react';
import { categories, covers, kinds, publication, type Entry, type Post, type Kind } from '@/lib/cms';
import type { Labels } from '@/lib/i18n/admin';
import type { Translation } from '@/lib/i18n/config';

type Props = {
  t: Labels;
  kind: Kind;
  post?: Post;
  today: string;
  labels: Translation['news']['categories'];
  busy: boolean;
  close: () => void;
  save: (data: Entry) => void;
};
export function Editor({ t, labels, kind, post, today, close, busy, save }: Props) {
  const [preview, setPreview] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const { register, handleSubmit, control, setValue } = useForm<Entry>({
    resolver: zodResolver(publication),
    defaultValues: post
      ? publication.strip().parse(post)
      : {
          kind,
          titleRu: '',
          titleTj: '',
          bodyRu: '',
          bodyTj: '',
          day: today,
          time: '10:30',
          category: 'community',
          speaker: '',
          video: '',
          cover: covers[0],
          published: false,
        },
  });
  const values = useWatch({ control });
  const submit = (publish: boolean) => {
    setValue('published', publish);
    void handleSubmit(
      (data) => {
        setInvalid(false);
        save(data);
      },
      () => setInvalid(true),
    )();
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(!!post?.published);
      }}
      className="editor-form"
      noValidate
    >
      <div className="bar">
        <h2>{post ? t.edit : t.newPost}</h2>
        <button type="button" onClick={close} className="icon-btn" aria-label={t.cancel}>
          <X />
        </button>
      </div>
      {preview ? (
        <div className="preview-copy">
          {values.kind === 'SERMON' && (
            <Image width={640} height={280} src={'/images/' + values.cover} alt="" />
          )}
          <small>
            {values.day} · {values.kind === 'EVENT' ? values.time : values.speaker}
          </small>
          <h3>{values.titleRu}</h3>
          <p>{values.bodyRu}</p>
          <h3 lang="tg">{values.titleTj}</h3>
          <p lang="tg">{values.bodyTj}</p>
        </div>
      ) : (
        <>
          <div className="form-grid">
            <label>
              {t.kind}
              <select {...register('kind')}>
                {kinds.map((k) => (
                  <option key={k} value={k}>
                    {t[k]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t.day}
              <input type="date" {...register('day')} />
            </label>
            {values.kind === 'EVENT' && (
              <label>
                {t.time}
                <input type="time" {...register('time')} />
              </label>
            )}
            {values.kind !== 'SERMON' && (
              <label>
                {t.category}
                <select {...register('category')}>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {labels[c]}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <p className="hint">{t.dateHelp}</p>
          <div className="form-grid">
            {(['Ru', 'Tj'] as const).map((code) => (
              <div key={code} className="editor-lang">
                <b>{code === 'Ru' ? 'Русский' : 'Тоҷикӣ'}</b>
                <label>
                  {t.title}
                  <input maxLength={140} {...register(code === 'Ru' ? 'titleRu' : 'titleTj')} />
                </label>
                <label>
                  {t.text}
                  <textarea
                    rows={5}
                    maxLength={3000}
                    {...register(code === 'Ru' ? 'bodyRu' : 'bodyTj')}
                  />
                </label>
              </div>
            ))}
          </div>
          {values.kind === 'SERMON' && (
            <>
              <div className="form-grid">
                <label>
                  {t.speaker}
                  <input maxLength={130} {...register('speaker')} />
                </label>
                <label>
                  {t.video}
                  <input type="url" maxLength={500} {...register('video')} />
                </label>
              </div>
              <fieldset>
                <legend>{t.cover}</legend>
                <div className="cover-row">
                  {covers.map((c, i) => (
                    <button
                      type="button"
                      key={c}
                      aria-label={t.cover + ' ' + (i + 1)}
                      aria-pressed={values.cover === c}
                      onClick={() => setValue('cover', c)}
                    >
                      <Image src={'/images/' + c} width={96} height={62} alt="" />
                    </button>
                  ))}
                </div>
              </fieldset>
            </>
          )}
        </>
      )}
      {invalid && (
        <p role="alert" className="text-destructive">
          {t.invalid}
        </p>
      )}
      <div className="editor-foot">
        <button type="button" className="soft" onClick={() => setPreview((v) => !v)}>
          {preview ? <Pencil /> : <Eye />}
          {preview ? t.edit : t.preview}
        </button>
        <button type="button" className="soft" disabled={busy} onClick={() => submit(false)}>
          {post?.published ? t.hide : t.draft}
        </button>
        <button type="button" className="solid" disabled={busy} onClick={() => submit(true)}>
          <Check />
          {(values.day || '') > today && values.kind !== 'EVENT'
            ? t.plan
            : post?.published
              ? t.save
              : t.publish}
        </button>
      </div>
    </form>
  );
}
