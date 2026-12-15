'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import {
  ArrowUpRight, ArrowUpDown, CalendarDays, ChevronLeft, ChevronRight, FileText, Heart, Inbox,
  LayoutDashboard, LockKeyhole, LogOut, Megaphone, Mic2, Pencil, Plus, RefreshCw, Search, Trash2, X,
} from 'lucide-react';
import { ThemeToggle } from '@/components/church/theme-toggle';
import { adminLabels } from '@/lib/i18n/admin';
import type { Lang, Translation } from '@/lib/i18n/config';
import {
  type AdminList, type AdminSection, type EditorialDetail, type EditorialSummary,
  type InboxItem, type InboxSummary, type Kind, type Role, contactStates, kinds, prayerStates,
} from '@/lib/cms';
import { Editor, type SavedEditorial } from './editor';
import { WeeklyEditor } from './weekly-editor';

const api = '/api/admin';
const sections = { overview: LayoutDashboard, NEWS: Megaphone, EVENT: CalendarDays, SERMON: Mic2, prayer: Heart, contact: Inbox, weekly: CalendarDays };
type Props = {
  lang: Lang;
  role: Role | null;
  enabled: boolean;
  brand: string;
  theme: Translation['common']['theme'];
  categories: Translation['news']['categories'];
};
type Dialog = { mode: 'edit'; kind: Kind; post?: EditorialDetail } | { mode: 'delete'; record: EditorialSummary | InboxSummary } |
  { mode: 'inbox'; record: InboxItem };

const calendarDate = (date: string) => date ? date.split('-').reverse().join('.') : '—';
function publicationState(p: EditorialSummary, today: string) {
  return !p.published ? 'draft' : p.kind !== 'EVENT' && p.day > today ? 'scheduled' : 'published';
}

export function Panel({ lang, role, enabled, brand, theme, categories }: Props) {
  const t = adminLabels[lang];
  const [data, setData] = useState<AdminList | null>(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<AdminSection>('overview');
  const [modal, setModal] = useState<Dialog | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('');
  const [order, setOrder] = useState<'0' | '1'>('0');
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [listLoading, setListLoading] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const detailRequest = useRef(0);
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Dushanbe' }).format(new Date());
  const isInbox = tab === 'prayer' || tab === 'contact';

  const refresh = () => setRevision((value) => value + 1);
  useEffect(() => {
    if (!role || tab === 'weekly') return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setListLoading(true);
      try {
        const res = await fetch(api + '?' + new URLSearchParams({ section: tab, page: String(page), status: filter, asc: order, q: query }),
          { cache: 'no-store', signal: controller.signal });
        if (controller.signal.aborted) return;
        if (res.status === 401) return window.location.reload();
        if (!res.ok) throw Error();
        const result: AdminList = await res.json();
        if (!controller.signal.aborted) setData(result);
      } catch {
        if (!controller.signal.aborted) setError(t.failed);
      } finally {
        if (!controller.signal.aborted) setListLoading(false);
      }
    }, query ? 220 : 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [role, tab, page, filter, order, query, revision, t.failed]);

  useEffect(() => {
    if (modal && !ref.current?.open) ref.current?.showModal();
    else if (!modal && ref.current?.open) ref.current.close();
  }, [modal]);

  function go(where: AdminSection, status = '') {
    detailRequest.current++;
    setLoadingDetail(false);
    setTab(where);
    setFilter(status);
    setPage(0);
    setOrder('0');
    setQuery('');
    setError('');
    if (tab !== where) setData(null);
  }

  const send = useCallback(async (action: Record<string, unknown>, quiet = false): Promise<SavedEditorial | null> => {
    setError('');
    try {
      const res = await fetch(api, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(action),
      });
      if (!res.ok) {
        if (res.status === 401 && role) { window.location.reload(); return null; }
        setError(res.status === 429 ? t.limited : res.status === 409 ? t.conflict :
          res.status === 401 ? t.wrong : t.failed);
        return null;
      }
      if (action.op === 'login' || action.op === 'logout') {
        window.location.reload();
        return null;
      }
      // Refresh the server list, but do not reload the browser or replace the open editor.
      if (!quiet || action.op === 'newDraft') setRevision((value) => value + 1);
      return res.json();
    } catch {
      setError(t.failed);
      return null;
    }
  }, [role, t]);

  async function command(action: Record<string, unknown>, close: boolean) {
    if (busy) return;
    setBusy(true);
    try {
      const result = await send(action);
      if (result && close) setModal(null);
    } finally {
      setBusy(false);
    }
  }

  async function openDetail(record: EditorialSummary | InboxSummary) {
    setError('');
    setLoadingDetail(true);
    const requestId = ++detailRequest.current;
    try {
      const view = 'titleRu' in record ? 'editorial' : record.kind;
      const res = await fetch(api + '?' + new URLSearchParams({ view, id: record.id }), { cache: 'no-store' });
      if (requestId !== detailRequest.current) return;
      if (res.status === 401) return window.location.reload();
      if (!res.ok) throw Error();
      const item = await res.json();
      if (requestId !== detailRequest.current) return;
      if ('titleRu' in record) setModal({ mode: 'edit', kind: record.kind, post: item });
      else setModal({ mode: 'inbox', record: item });
    } catch {
      if (requestId === detailRequest.current) setError(t.failed);
    } finally {
      if (requestId === detailRequest.current) setLoadingDetail(false);
    }
  }

  const language = <a className="lang-toggle" href={'/admin?lang=' + (lang === 'ru' ? 'tj' : 'ru')} aria-label={t.language}>
    {lang === 'ru' ? 'TJ' : 'RU'}
  </a>;
  const logo = <a href={'/' + lang} className="wordmark">
    <Image src="/images/logo-badge.png" width={46} height={46} alt="" />
    <span>{brand}<small>{t.panel}</small></span>
  </a>;
  const alert = error ? <p role="alert" className="admin-error">{error}</p> : null;
  if (!role)
    return (
      <main lang={lang === 'ru' ? 'ru' : 'tg'} className="cms sign-in">
        <section>
          {logo}
          <div className="bar"><span className="tile-icon"><LockKeyhole /></span>{language}</div>
          <h1>{t.signIn}</h1>
          <p className="hint">{enabled ? t.loginHint : t.disabled}</p>
          {enabled && (
            <form onSubmit={(e) => {
              e.preventDefault();
              void command({ op: 'login', password: new FormData(e.currentTarget).get('password') }, false);
            }}>
              <label>{t.password}<input type="password" required autoComplete="current-password" name="password" maxLength={256} /></label>
              {alert}
              <button className="solid" disabled={busy}>{t.login}</button>
            </form>
          )}
          <a className="site-link" href={'/' + lang}>{t.site}<ArrowUpRight size={16} /></a>
        </section>
      </main>
    );

  const totals = data?.totals;
  const current = data?.page ?? page;
  const pageCount = data?.pageCount ?? 1;
  const statusOptions = tab === 'prayer' ? prayerStates : tab === 'contact' ? contactStates :
    ['draft', 'published', 'scheduled'] as const;
  const counts = [
    { title: t.total, value: totals?.publications, Icon: FileText, where: 'overview', status: '' },
    { title: t.published, value: totals?.published, Icon: Megaphone, where: 'overview', status: 'published' },
    { title: t.drafts, value: totals?.drafts, Icon: Pencil, where: 'overview', status: 'draft' },
    { title: role === 'pastor' ? t.unread : t.upcoming, value: role === 'pastor'
      ? (totals?.prayer ?? 0) + (totals?.contact ?? 0) : totals?.upcoming,
      Icon: role === 'pastor' ? Inbox : CalendarDays,
      where: role === 'pastor' ? (totals?.prayer ? 'prayer' : 'contact') : 'EVENT',
      status: role === 'pastor' ? (totals?.prayer ? 'PENDING' : 'NEW') : 'published' },
  ] as const;
  function nav(s: AdminSection) {
    const Icon = sections[s];
    const count = s === 'prayer' || s === 'contact' ? totals?.[s] ?? 0 : 0;
    return <button key={s} onClick={() => go(s)} aria-current={tab === s ? 'page' : undefined}>
      <Icon />{t[s]}{count > 0 && <span>{count}</span>}
    </button>;
  }
  function deletion(record: EditorialSummary | InboxSummary) {
    return <button aria-label={t.remove} title={t.remove} className="icon-btn danger" onClick={() => setModal({ mode: 'delete', record })}>
      <Trash2 />
    </button>;
  }

  return (
    <div className="cms admin-shell" lang={lang === 'ru' ? 'ru' : 'tg'}>
      <aside>
        {logo}
        <nav>
          {nav('overview')}
          <small>{t.main}</small>
          {kinds.map(nav)}
          {nav('weekly')}
          {role === 'pastor' && <><small>{t.messages}</small>{nav('prayer')}{nav('contact')}</>}
        </nav>
        <a className="site-link" href={'/' + lang} target="_blank" rel="noopener noreferrer">{t.site}<ArrowUpRight /></a>
      </aside>
      <main className="admin-body">
        <header className="bar">
          <span className="admin-role"><LockKeyhole />{t[role]}</span>
          <div className="row-tools">
            {language}
            <ThemeToggle labels={theme} />
            <button className="icon-btn" title={t.refresh} aria-label={t.refresh} onClick={refresh}><RefreshCw /></button>
            <button className="soft" disabled={busy} onClick={() => void command({ op: 'logout' }, false)}><LogOut />{t.logout}</button>
          </div>
        </header>
        <div className="admin-in">
          <div className="bar title-bar">
            <h1>{t[tab]}</h1>
            {!isInbox && tab !== 'weekly' && <button className="solid" onClick={() => {
              setError('');
              setModal({ mode: 'edit', kind: tab === 'overview' ? 'NEWS' : tab });
            }}><Plus />{t.add}</button>}
          </div>
          {!modal && alert}
          {tab === 'weekly' ? <WeeklyEditor t={t} lang={lang} categories={categories} /> : <>
            {!data && !error && <p role="status">{t.loading}</p>}
            {data && <>
              {tab === 'overview' && <section className="metric-row">
                {counts.map(({ title, value, Icon, where, status }) =>
                  <button key={title} onClick={() => go(where, status)}>
                    <span className="tile-icon"><Icon /></span><span><b>{value ?? '—'}</b>{title}</span>
                  </button>)}
              </section>}
              <section className="records" aria-busy={listLoading}>
                <h2>{tab === 'overview' ? t.recent : t[tab]}</h2>
                {isInbox && <p className="hint">{t.private}</p>}
                <div className="row-tools filters">
                  {!isInbox && <label>
                    <Search /><input type="search" aria-label={t.search} placeholder={t.search} value={query} maxLength={140}
                      onChange={(e) => { setQuery(e.target.value); setPage(0); }} />
                  </label>}
                  <select aria-label={t.filter} value={filter} onChange={(e) => { setFilter(e.target.value); setPage(0); }}>
                    <option value="">{t.all}</option>
                    {statusOptions.map((s) => <option key={s} value={s}>{t[s]}</option>)}
                  </select>
                  <button aria-label={t.sort} title={t.sort} aria-pressed={order === '1'} className="icon-btn"
                    onClick={() => { setOrder((value) => value === '1' ? '0' : '1'); setPage(0); }}><ArrowUpDown /></button>
                </div>
                {loadingDetail && <p role="status">{t.loading}</p>}
                {!data.posts.length && !data.inbox.length && <div className="no-rows">
                  <Inbox /><p>{t.nothing}</p>
                  {(query || filter) && <button onClick={() => go(tab)} className="soft">{t.clear}</button>}
                </div>}
                {data.posts.map((item) => {
                  const Icon = sections[item.kind], status = publicationState(item, today);
                  return <article className="post-row" key={item.id}>
                    <span className="tile-icon"><Icon /></span>
                    <button className="post-name" onClick={() => void openDetail(item)}>
                      <strong>{(lang === 'ru' ? item.titleRu : item.titleTj) || item.titleRu || item.titleTj || t.untitled}</strong>
                      <small>{t[item.kind]} · {calendarDate(item.day)} {item.kind === 'EVENT' && item.time}</small>
                    </button>
                    <span className={'state ' + status}>{t[status]}{item.hasDraft && item.published ? ' · ' + t.draft : ''}</span>
                    <div className="row-tools">
                      <button aria-label={t.edit} title={t.edit} className="icon-btn" onClick={() => void openDetail(item)}><Pencil /></button>
                      {deletion(item)}
                    </div>
                  </article>;
                })}
                {data.inbox.map((item) => <article className="post-row" key={item.id}>
                  <span className="tile-icon">{item.kind === 'prayer' ? <Heart /> : <Inbox />}</span>
                  <button className="post-name" onClick={() => void openDetail(item)}>
                    <strong>{t[item.kind]} · {item.id.slice(-6)}</strong>
                    <small>{new Intl.DateTimeFormat(lang === 'ru' ? 'ru' : 'tg', {
                      dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Dushanbe',
                    }).format(new Date(item.createdAt))}</small>
                  </button>
                  <span>{t[item.status as keyof typeof t] ?? item.status}</span>
                  <div className="row-tools"><button className="soft" onClick={() => void openDetail(item)}>{t.open}</button></div>
                </article>)}
                {pageCount > 1 && <div className="row-tools pager">
                  <button className="icon-btn" aria-label={t.back} disabled={!current || listLoading}
                    onClick={() => setPage(current - 1)}><ChevronLeft /></button>
                  {current + 1} / {pageCount}
                  <button className="icon-btn" aria-label={t.next} disabled={current + 1 >= pageCount || listLoading}
                    onClick={() => setPage(current + 1)}><ChevronRight /></button>
                </div>}
              </section>
            </>}
          </>}
        </div>
      </main>
      <dialog ref={ref} aria-label={modal?.mode === 'edit' ? t.edit : modal?.mode === 'inbox' ? t.open : t.remove}
        onCancel={(e) => { e.preventDefault(); if (!busy && modal?.mode !== 'edit') setModal(null); }}>
        {modal?.mode === 'edit' && <Editor kind={modal.kind} post={modal.post} lang={lang} t={t} today={today}
          labels={categories} close={() => { setModal(null); setError(''); refresh(); }} mutate={send} />}
        {modal?.mode === 'inbox' && <div className="message">
          <div className="bar">
            <h2>{modal.record.name || t.anonymous}</h2>
            <button className="icon-btn" aria-label={t.cancel} onClick={() => setModal(null)}><X /></button>
          </div>
          <p className="whitespace-pre-wrap">{modal.record.message}</p>
          {modal.record.email && <p><a href={'mailto:' + modal.record.email}>{modal.record.email}</a></p>}
          {modal.record.phone && <p>{modal.record.phone}</p>}
          <div className="row-tools">
            <select aria-label={t.filter} value={modal.record.status} disabled={busy} onChange={async (e) => {
              const status = e.target.value, record = modal.record;
              setBusy(true);
              try {
                if (await send({ op: record.kind, id: record.id, status }))
                  setModal((current) => current?.mode === 'inbox' && current.record.id === record.id
                    ? { mode: 'inbox', record: { ...record, status } } : current);
              } finally { setBusy(false); }
            }}>
              {(modal.record.kind === 'prayer' ? prayerStates : contactStates).map((s) => <option key={s} value={s}>{t[s]}</option>)}
            </select>
            {deletion(modal.record)}
          </div>
        </div>}
        {modal?.mode === 'delete' && <div className="confirm">
          <h2>{t.confirm}</h2>
          <div className="row-tools">
            <button className="soft" disabled={busy} onClick={() => setModal(null)}><X />{t.cancel}</button>
            <button className="solid red" disabled={busy} onClick={() => {
              const r = modal.record;
              void command('titleRu' in r
                ? { op: 'remove', id: r.id, updatedAt: r.updatedAt, draftVersion: r.draftVersion }
                : { op: 'erase', id: r.id, kind: r.kind }, true);
            }}><Trash2 />{t.remove}</button>
          </div>
        </div>}
        {modal && alert}
      </dialog>
    </div>
  );
}
