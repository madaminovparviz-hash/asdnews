'use client';

import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { categories as categoryValues } from '@/lib/cms';
import { weeklySlotFields, type ScheduleAdminData, type ScheduleSlot } from '@/lib/cms-schedule';
import type { Labels } from '@/lib/i18n/admin';
import type { Lang, Translation } from '@/lib/i18n/config';

const api = '/api/admin/schedule';
const weekdays = {
  ru: ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'],
  tj: ['Душанбе', 'Сешанбе', 'Чоршанбе', 'Панҷшанбе', 'Ҷумъа', 'Шанбе', 'Якшанбе'],
};
type Props = { t: Labels; lang: Lang; categories: Translation['news']['categories'] };

export function WeeklyEditor({ t, lang, categories }: Props) {
  const [result, setResult] = useState<ScheduleAdminData | null>(null);
  const [editing, setEditing] = useState<ScheduleSlot | 'new' | null>(null);
  const [exceptionForm, setExceptionForm] = useState(false);
  const [moving, setMoving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Dushanbe' }).format(new Date());

  useEffect(() => {
    const controller = new AbortController();
    void fetch(api, { cache: 'no-store', signal: controller.signal }).then(async (res) => {
      if (res.status === 401) return window.location.reload();
      if (!res.ok) throw Error();
      const data = await res.json();
      if (!controller.signal.aborted) setResult(data);
    }).catch(() => { if (!controller.signal.aborted) setError(t.failed); });
    return () => controller.abort();
  }, [revision, t.failed]);

  async function send(input: Record<string, unknown>) {
    if (busy) return false;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch(api, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
      });
      if (!res.ok) {
        setError(res.status === 400 ? t.scheduleInvalid : res.status === 409 ? t.conflict :
          res.status === 422 ? t.clearExceptionsFirst : t.failed);
        return false;
      }
      setRevision((value) => value + 1);
      setNotice(t.saved);
      return true;
    } catch {
      setError(t.failed);
      return false;
    } finally { setBusy(false); }
  }

  async function saveSlot(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget).entries());
    const submitted = weeklySlotFields.safeParse({
      ...values, weekday: Number(values.weekday), duration: Number(values.duration), enabled: values.enabled === 'on',
    });
    if (!submitted.success) { setError(t.scheduleInvalid); return; }
    const identity = editing && editing !== 'new' ? { op: 'update', id: editing.id, updatedAt: editing.updatedAt } : { op: 'create' };
    if (await send({ ...identity, data: submitted.data })) setEditing(null);
  }
  async function saveException(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget).entries());
    if (await send({ op: moving ? 'reschedule' : 'cancel', ...fields })) setExceptionForm(false);
  }

  const active = editing === 'new' ? null : editing;
  const enabled = result?.slots.filter((s) => s.enabled) ?? [];
  return <section className="records">
    <p className="hint">{t.scheduleHelp}</p>
    {error && <p role="alert" className="admin-error">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {!result && !error && <p role="status">{t.loading}</p>}
    {result && <>
      <div className="row-tools">
        {!result.managed
          ? <button className="solid" disabled={busy} onClick={() => void send({ op: 'initialize' })}>{t.enableSchedule}</button>
          : <button className="solid" onClick={() => { setEditing('new'); setExceptionForm(false); }}>{t.addSlot}</button>}
        {result.managed && enabled.length > 0 && <button className="soft"
          onClick={() => { setExceptionForm(true); setEditing(null); setMoving(false); }}>{t.changeOccurrence}</button>}
      </div>
      {editing && <form key={active?.id ?? 'new'} onSubmit={(e) => void saveSlot(e)} className="editor-form">
        <h2>{active ? t.edit : t.addSlot}</h2>
        <div className="form-grid">
          <label>{t.weekday}<select name="weekday" defaultValue={active?.weekday ?? 5}>
            {weekdays[lang].map((day, i) => <option key={day} value={i}>{day}</option>)}
          </select></label>
          <label>{t.time}<input type="time" name="time" required defaultValue={active?.time ?? '10:30'} /></label>
          <label>{t.duration}<input type="number" name="duration" min={10} max={720} required defaultValue={active?.duration ?? 90} /></label>
          <label>{t.category}<select name="category" defaultValue={active?.category ?? 'worship'}>
            {categoryValues.map((c) => <option key={c} value={c}>{categories[c]}</option>)}
          </select></label>
        </div>
        <div className="form-grid">
          <div className="editor-lang" lang="ru">
            <b>Русский</b>
            <label>{t.title}<input name="titleRu" required minLength={2} maxLength={140} defaultValue={active?.titleRu} /></label>
            <label>{t.text}<textarea name="descriptionRu" required minLength={3} maxLength={500} defaultValue={active?.descriptionRu} /></label>
          </div>
          <div className="editor-lang" lang="tg">
            <b>Тоҷикӣ</b>
            <label>{t.title}<input name="titleTj" required minLength={2} maxLength={140} defaultValue={active?.titleTj} /></label>
            <label>{t.text}<textarea name="descriptionTj" required minLength={3} maxLength={500} defaultValue={active?.descriptionTj} /></label>
          </div>
        </div>
        <label className="slot-activation"><input type="checkbox" name="enabled" defaultChecked={active?.enabled ?? true} /> {t.activeSlot}</label>
        <div className="row-tools">
          <button className="soft" type="button" onClick={() => setEditing(null)} disabled={busy}>{t.cancel}</button>
          <button className="solid" disabled={busy}>{t.save}</button>
        </div>
      </form>}
      {exceptionForm && <form onSubmit={(e) => void saveException(e)} className="editor-form">
        <h2>{t.changeOccurrence}</h2>
        <div className="form-grid">
          <label>{t.title}<select name="slotId" required>
            {enabled.map((s) => <option key={s.id} value={s.id}>
              {lang === 'ru' ? s.titleRu : s.titleTj} · {weekdays[lang][s.weekday]} {s.time}
            </option>)}
          </select></label>
          <label>{t.originalDay}<input name="day" type="date" min={today} required /></label>
          <label>{t.occurrenceAction}
            <select value={moving ? 'move' : 'cancel'} onChange={(e) => setMoving(e.target.value === 'move')}>
              <option value="cancel">{t.cancelOccurrence}</option>
              <option value="move">{t.moveOccurrence}</option>
            </select>
          </label>
          {moving && <>
            <label>{t.newDay}<input name="replacementDay" type="date" min={today} required /></label>
            <label>{t.time}<input name="replacementTime" type="time" required /></label>
          </>}
        </div>
        <div className="row-tools">
          <button type="button" className="soft" onClick={() => setExceptionForm(false)} disabled={busy}>{t.cancel}</button>
          <button className="solid" disabled={busy}>{t.save}</button>
        </div>
      </form>}
      {result.slots.map((slot) => <div className="bar" key={slot.id}>
        <p><strong>{lang === 'ru' ? slot.titleRu : slot.titleTj}</strong>
          <br /><small>{weekdays[lang][slot.weekday]} · {slot.time}{!slot.enabled ? ' · ' + t.inactiveSlot : ''}</small></p>
        {result.managed && <button className="soft" onClick={() => { setEditing(slot); setExceptionForm(false); }}>{t.edit}</button>}
      </div>)}
      {result.exceptions.length > 0 && <div>
        <h2>{t.scheduleChanges}</h2>
        {result.exceptions.map((e) => {
          const slot = result.slots.find((s) => s.id === e.slotId);
          return <div className="bar" key={e.slotId + e.day}>
            <p>{e.day} · {lang === 'ru' ? slot?.titleRu : slot?.titleTj}
              <br /><small>{e.action === 'CANCEL' ? t.cancelOccurrence : e.replacementDay + ' · ' + e.replacementTime}</small></p>
            <button className="soft" disabled={busy} onClick={() => {
              if (window.confirm(t.restoreOccurrence)) void send({ op: 'restore', slotId: e.slotId, day: e.day });
            }}>{t.restoreOccurrence}</button>
          </div>;
        })}
      </div>}
    </>}
  </section>;
}
