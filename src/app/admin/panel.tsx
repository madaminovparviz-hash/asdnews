'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import Image from 'next/image';
import { toast } from 'sonner';
import {
  ArrowUpRight,
  ArrowRight,
  ArrowUpDown,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  Heart,
  Inbox,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Megaphone,
  Mic2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { ThemeToggle } from '@/components/church/theme-toggle';
import { adminLabels } from '@/lib/i18n/admin';
import type { Lang, Translation } from '@/lib/i18n/config';
import {
  prayerStates,
  contactStates,
  kinds,
  type InboxItem,
  type Kind,
  type PanelData,
  type Post,
  type Role,
} from '@/lib/cms';
import { Editor } from './editor';

const sections = {
  overview: LayoutDashboard,
  NEWS: Megaphone,
  EVENT: CalendarDays,
  SERMON: Mic2,
  prayer: Heart,
  contact: Inbox,
};
type Section = keyof typeof sections;
type Props = {
  lang: Lang;
  role: Role | null;
  enabled: boolean;
  brand: string;
  theme: Translation['common']['theme'];
  categories: Translation['news']['categories'];
  weekly: Translation['schedule']['weekly']['items'];
};
type DialogState =
  { mode: 'edit'; kind: Kind; post?: Post } | { mode: 'delete'; record: Post | InboxItem };
const api = '/api/admin';
const pageSize = 8;
function state(p: Post, today: string) {
  return !p.published ? 'draft' : p.kind !== 'EVENT' && p.day > today ? 'scheduled' : 'published';
}
const dayLabel = (day: string) => day.split('-').reverse().join('.');
const stamp = (iso: string) => new Date(Date.parse(iso) + 5 * 3600000).toISOString();
export function Panel({ lang, role, enabled, brand, theme, categories, weekly }: Props) {
  const t = adminLabels[lang];
  const [data, setData] = useState<PanelData | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Section>('overview');
  const [modal, setModal] = useState<DialogState | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('');
  const [ascending, setAscending] = useState(false);
  const [page, setPage] = useState(0);
  const ref = useRef<HTMLDialogElement>(null);
  const today = stamp(new Date().toISOString()).slice(0, 10);
  const go = (where: Section) => {
    setTab(where);
    setQuery('');
    setFilter('');
    setPage(0);
    setAscending(false);
  };
  const load = useCallback(async () => {
    try {
      const res = await fetch(api, { cache: 'no-store' });
      if (res.status === 401) {
        window.location.reload();
        return;
      }
      if (!res.ok) throw Error();
      setData(await res.json());
      setError('');
    } catch {
      setError(t.failed);
    }
  }, [t]);
  useEffect(() => {
    if (!role) return;
    const timer = setTimeout(() => void load(), 0);
    const refresh = () => {
      if (!document.hidden) void load();
    };
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [role, load]);
  useEffect(() => {
    if (modal) ref.current?.showModal();
    else ref.current?.close();
  }, [modal]);
  async function send(action: { op: string; [key: string]: unknown }) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const r = await fetch(api, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(action),
      });
      if (!r.ok) {
        if (r.status === 401 && role) {
          window.location.reload();
          return;
        }
        setError(
          r.status === 429
            ? t.limited
            : r.status === 409
              ? t.conflict
              : r.status === 401
                ? t.wrong
                : t.failed,
        );
        return;
      }
      if (action.op === 'login' || action.op === 'logout') {
        window.location.reload();
        return;
      }
      setModal(null);
      toast.success(t.saved);
      await load();
    } catch {
      setError(t.failed);
    } finally {
      setBusy(false);
    }
  }
  const language = (
    <a
      className="lang-toggle"
      href={'/admin?lang=' + (lang === 'ru' ? 'tj' : 'ru')}
      aria-label={t.language}
    >
      {lang === 'ru' ? 'TJ' : 'RU'}
    </a>
  );
  const logo = (
    <a href={'/' + lang} className="wordmark">
      <Image src="/images/logo-badge.png" width={46} height={46} alt="" />
      <span>
        {brand}
        <small>{t.panel}</small>
      </span>
    </a>
  );
  const alert = error && (
    <p role="alert" className="admin-error">
      {error}
    </p>
  );
  if (!role)
    return (
      <main lang={lang === 'ru' ? 'ru' : 'tg'} className="cms sign-in">
        <section>
          {logo}
          <div className="bar">
            <span className="tile-icon">
              <LockKeyhole />
            </span>
            {language}
          </div>
          <h1>{t.signIn}</h1>
          <p className="hint">{enabled ? t.loginHint : t.disabled}</p>
          {enabled && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void send({ op: 'login', password: new FormData(e.currentTarget).get('password') });
              }}
            >
              <label>
                {t.password}
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  name="password"
                  maxLength={256}
                />
              </label>
              {alert}
              <button className="solid" disabled={busy}>
                {t.login}
                <ArrowRight />
              </button>
            </form>
          )}
          <a className="site-link" href={'/' + lang}>
            {t.site}
            <ArrowUpRight size={16} />
          </a>
        </section>
      </main>
    );
  const posts = data?.posts ?? [],
    inbox = data?.inbox ?? [];
  const unread = inbox.filter((m) => m.status === 'NEW' || m.status === 'PENDING');
  const newCount = (s: Section) => unread.filter((m) => m.kind === s).length;
  const upcoming = posts.filter((p) => p.kind === 'EVENT' && p.published && p.day >= today);
  const counts = [
    { title: t.total, value: posts.length, Icon: FileText, where: 'overview' as const, status: '' },
    {
      title: t.published,
      value: posts.filter((p) => state(p, today) === 'published').length,
      Icon: CheckCircle2,
      where: 'overview' as const,
      status: 'published',
    },
    {
      title: t.drafts,
      value: posts.filter((p) => !p.published).length,
      Icon: Pencil,
      where: 'overview' as const,
      status: 'draft',
    },
    role === 'pastor'
      ? {
          title: t.unread,
          value: unread.length,
          Icon: Inbox,
          where: unread[0]?.kind ?? 'contact',
          status: '',
        }
      : {
          title: t.upcoming,
          value: upcoming.length,
          Icon: CalendarDays,
          where: 'EVENT' as const,
          status: '',
        },
  ];
  const items: (Post | InboxItem)[] =
    tab === 'prayer' || tab === 'contact'
      ? inbox.filter((m) => m.kind === tab)
      : posts.filter((p) => tab === 'overview' || p.kind === tab);
  const rows = items.filter((r) => {
    const match =
      'message' in r
        ? [r.name, r.email, r.message, r.phone]
        : [r.titleRu, r.titleTj, r.bodyRu, r.bodyTj, r.speaker, r.day];
    return (
      (!filter || filter === ('message' in r ? r.status : state(r, today))) &&
      match.join(' ').toLowerCase().includes(query.trim().toLowerCase())
    );
  });
  if (ascending) rows.reverse();
  const last = Math.max(0, Math.ceil(rows.length / pageSize) - 1),
    current = Math.min(page, last);
  const statusOptions =
    tab === 'prayer'
      ? prayerStates
      : tab === 'contact'
        ? contactStates
        : (['draft', 'published', 'scheduled'] as const);
  const open = (kind: Kind, post?: Post) => {
    setError('');
    setModal({ mode: 'edit', kind, post });
  };
  const remove = (record: Post | InboxItem) => {
    setError('');
    setModal({ mode: 'delete', record });
  };
  function nav(s: Section) {
    const Icon = sections[s];
    return (
      <button key={s} onClick={() => go(s)} aria-current={tab === s ? 'page' : undefined}>
        <Icon />
        {t[s]}
        {newCount(s) > 0 && <span>{newCount(s)}</span>}
      </button>
    );
  }
  return (
    <div className="cms admin-shell" lang={lang === 'ru' ? 'ru' : 'tg'}>
      <aside>
        {logo}
        <nav>
          {nav('overview')}
          <small>{t.main}</small>
          {kinds.map(nav)}
          {role === 'pastor' && (
            <>
              <small>{t.messages}</small>
              {nav('prayer')}
              {nav('contact')}
            </>
          )}
        </nav>
        <a className="site-link" href={'/' + lang} target="_blank" rel="noopener noreferrer">
          {t.site}
          <ArrowUpRight />
        </a>
      </aside>
      <main className="admin-body">
        <header className="bar">
          <span className="admin-role">
            <LockKeyhole />
            {t[role]}
          </span>
          <div className="row-tools">
            {language}
            <ThemeToggle labels={theme} />
            <button className="icon-btn" title={t.refresh} aria-label={t.refresh} onClick={load}>
              <RefreshCw />
            </button>
            <button className="soft" disabled={busy} onClick={() => send({ op: 'logout' })}>
              <LogOut />
              {t.logout}
            </button>
          </div>
        </header>
        <div className="admin-in">
          <div className="bar title-bar">
            <h1>{t[tab]}</h1>
            {tab !== 'prayer' && tab !== 'contact' && (
              <button className="solid" onClick={() => open(tab === 'overview' ? 'NEWS' : tab)}>
                <Plus />
                {t.add}
              </button>
            )}
          </div>
          {!modal && alert}
          {!data && !error && <p>{t.loading}</p>}
          {data && (
            <>
              {tab === 'overview' && (
                <section className="metric-row">
                  {counts.map(({ title, value, Icon, where, status }) => (
                    <button
                      key={title}
                      onClick={() => {
                        go(where);
                        setFilter(status);
                      }}
                    >
                      <span className="tile-icon">
                        <Icon />
                      </span>
                      <span>
                        <b>{value}</b>
                        {title}
                      </span>
                    </button>
                  ))}
                </section>
              )}
              <section className="records">
                {tab === 'overview' && <h2>{t.recent}</h2>}
                {(tab === 'prayer' || tab === 'contact') && <p className="hint">{t.private}</p>}
                <div className="row-tools filters">
                  <label>
                    <Search />
                    <input
                      type="search"
                      aria-label={t.search}
                      placeholder={t.search}
                      value={query}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        setPage(0);
                      }}
                    />
                  </label>
                  <select
                    aria-label={t.filter}
                    value={filter}
                    onChange={(e) => {
                      setFilter(e.target.value);
                      setPage(0);
                    }}
                  >
                    <option value="">{t.all}</option>
                    {statusOptions.map((s) => (
                      <option key={s} value={s}>
                        {t[s]}
                      </option>
                    ))}
                  </select>
                  <button
                    aria-label={t.sort}
                    title={t.sort}
                    aria-pressed={ascending}
                    className="icon-btn"
                    onClick={() => {
                      setAscending((v) => !v);
                      setPage(0);
                    }}
                  >
                    <ArrowUpDown />
                  </button>
                </div>
                {!rows.length && (
                  <div className="no-rows">
                    <Inbox />
                    <p>{t.nothing}</p>
                    {(query || filter) && (
                      <button onClick={() => go(tab)} className="soft">
                        {t.clear}
                      </button>
                    )}
                  </div>
                )}
                {rows.slice(current * pageSize, current * pageSize + pageSize).map((item) => {
                  const del = (
                    <button
                      aria-label={t.remove}
                      title={t.remove}
                      className="icon-btn danger"
                      onClick={() => remove(item)}
                    >
                      <Trash2 />
                    </button>
                  );
                  if ('message' in item) {
                    const date = stamp(item.createdAt);
                    return (
                      <article className="message" key={item.id}>
                        <div className="bar">
                          <strong>{item.name || t.anonymous}</strong>
                          <small>
                            {dayLabel(date.slice(0, 10))} · {date.slice(11, 16)}
                          </small>
                        </div>
                        <p>{item.message}</p>
                        <div className="bar">
                          <div className="row-tools">
                            {item.email && (
                              <>
                                <a href={'mailto:' + item.email}>{item.email}</a>
                                <button
                                  className="icon-btn"
                                  title={t.copy}
                                  aria-label={t.copy}
                                  onClick={async () => {
                                    try {
                                      await navigator.clipboard.writeText(item.email!);
                                      toast.success(t.copied);
                                    } catch {
                                      toast.error(t.failed);
                                    }
                                  }}
                                >
                                  <Copy />
                                </button>
                              </>
                            )}
                            {item.phone}
                          </div>
                          <div className="row-tools">
                            <select
                              disabled={busy}
                              aria-label={t.filter}
                              value={item.status}
                              onChange={(e) =>
                                send({ op: item.kind, id: item.id, status: e.target.value })
                              }
                            >
                              {(item.kind === 'prayer' ? prayerStates : contactStates).map((s) => (
                                <option key={s} value={s}>
                                  {t[s]}
                                </option>
                              ))}
                            </select>
                            {del}
                          </div>
                        </div>
                      </article>
                    );
                  }
                  const Icon = sections[item.kind],
                    status = state(item, today);
                  return (
                    <article className="post-row" key={item.id}>
                      <span className="tile-icon">
                        <Icon />
                      </span>
                      <button className="post-name" onClick={() => open(item.kind, item)}>
                        <strong>{lang === 'ru' ? item.titleRu : item.titleTj}</strong>
                        <small>
                          {t[item.kind]} · {dayLabel(item.day)} {item.kind === 'EVENT' && item.time}
                        </small>
                      </button>
                      <span className={'state ' + status}>{t[status]}</span>
                      <div className="row-tools">
                        <button
                          aria-label={t.edit}
                          title={t.edit}
                          className="icon-btn"
                          onClick={() => open(item.kind, item)}
                        >
                          <Pencil />
                        </button>
                        {del}
                      </div>
                    </article>
                  );
                })}
                {last > 0 && (
                  <div className="row-tools pager">
                    <button
                      className="icon-btn"
                      aria-label={t.back}
                      disabled={!current}
                      onClick={() => setPage(current - 1)}
                    >
                      <ChevronLeft />
                    </button>
                    {current + 1} / {last + 1}
                    <button
                      className="icon-btn"
                      aria-label={t.next}
                      disabled={current === last}
                      onClick={() => setPage(current + 1)}
                    >
                      <ChevronRight />
                    </button>
                  </div>
                )}
              </section>
              {tab === 'overview' && (
                <section className="admin-lower">
                  <div className="shortcuts">
                    <h2>{t.quick}</h2>
                    {kinds.map((k) => (
                      <button key={k} onClick={() => open(k)}>
                        {t[k]}
                        <Plus />
                      </button>
                    ))}
                  </div>
                  <div>
                    <h2>{t.week}</h2>
                    {weekly.map((w) => (
                      <div key={w.title} className="bar">
                        <span>{w.title}</span>
                        <small>
                          {w.day} · {w.time}
                        </small>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </main>
      <dialog
        ref={ref}
        aria-label={modal?.mode === 'edit' ? t.edit : t.remove}
        onCancel={(e) => {
          e.preventDefault();
          if (!busy) setModal(null);
        }}
      >
        {modal?.mode === 'edit' && (
          <Editor
            kind={modal.kind}
            post={modal.post}
            busy={busy}
            t={t}
            today={today}
            labels={categories}
            close={() => {
              if (!busy) setModal(null);
            }}
            save={(entry) =>
              send(
                modal.post
                  ? { op: 'update', id: modal.post.id, updatedAt: modal.post.updatedAt, data: entry }
                  : { op: 'create', data: entry },
              )
            }
          />
        )}
        {modal?.mode === 'delete' && (
          <div className="confirm">
            <h2>{t.confirm}</h2>
            <div className="row-tools">
              <button className="soft" onClick={() => setModal(null)}>
                <X />
                {t.cancel}
              </button>
              <button
                className="solid red"
                disabled={busy}
                onClick={() => {
                  const r = modal.record;
                  void send(
                    'message' in r
                      ? { op: 'erase', id: r.id, kind: r.kind }
                      : { op: 'remove', id: r.id, updatedAt: r.updatedAt },
                  );
                }}
              >
                <Trash2 />
                {t.remove}
              </button>
            </div>
          </div>
        )}
        {modal && alert}
      </dialog>
    </div>
  );
}
