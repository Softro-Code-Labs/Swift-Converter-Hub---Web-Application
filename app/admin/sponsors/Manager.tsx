'use client';

import { useState, type FormEvent } from 'react';
import { Plus, Download, ArrowLeft } from 'lucide-react';
import SponsorHeader from '@/components/sponsorship/SponsorHeader';
import SponsorCard from '@/components/sponsorship/SponsorCard';
import {
  AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader,
  AlertDialogTitle, AlertDialogDescription, AlertDialogFooter,
  AlertDialogCancel, AlertDialogAction,
} from '@/components/ui/alert-dialog';
import { slots, validateBooking, type Booking } from '@/lib/bookings';
import { STUDIOS, TOOLS } from '@/config/tools';

const input =
  'mt-1 block w-full rounded-lg border border-input bg-background p-2.5 text-sm font-normal text-foreground';
const primary =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50';
const minor =
  'inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-sm font-semibold hover:bg-muted';
const panel =
  'rounded-2xl border border-border bg-card p-5 sm:p-6';
type Stats = Record<string, [number, number]>;
function fresh(): Booking {
  return {
    id: crypto.randomUUID(),
    enabled: false,
    slot: 'home',
    path: '/',
    url: 'https://',
    theme: 'ocean',
    brand: '',
    headline: '',
    description: '',
    action: 'Learn more',
    startsAt: new Date().toISOString(),
    endsAt: new Date(Date.now() + 30 * 86400000).toISOString(),
    amount: '',
    payment: 'Pending',
    currency: 'USD',
    reference: '',
  };
}
function state(b: Booking) {
  return !b.enabled
    ? 'Paused'
    : Date.parse(b.endsAt) <= Date.now()
      ? 'Expired'
      : Date.parse(b.startsAt) > Date.now()
        ? 'Scheduled'
        : 'Live';
}
function metrics(b: Booking, stats: Stats) {
  if (!Object.hasOwn(stats, b.id)) return ['', '', ''];
  const [views, clicks] = stats[b.id];
  return [
    views,
    clicks,
    views ? ((clicks * 100) / views).toFixed(2) + '%' : '—',
  ];
}

export default function Manager({
  preview,
  base,
  publishable,
}: {
  preview: boolean;
  base: string;
  publishable: string;
}) {
  const [token, setToken] = useState('');
  const [rows, setRows] = useState<Booking[]>([]);
  const [draft, setDraft] = useState<Booking | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [small, setSmall] = useState(false);

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Request failed.');
    } finally {
      setBusy(false);
    }
  }
  async function api(action: string, body?: BodyInit, auth = token) {
    const res = await fetch('/api/admin/sponsors?action=' + action, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + auth },
      body,
    });
    const data = await res.json();
    if (res.status === 401) {
      setToken('');
      setRows([]);
      setStats(null);
    }
    if (!res.ok)
      throw new Error(data.error || 'Unable to complete this request.');
    return data;
  }
  function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void run(async () => {
      const res = await fetch(
        base.replace(/\/$/, '') + '/auth/v1/token?grant_type=password',
        {
          method: 'POST',
          headers: { apikey: publishable, 'Content-Type': 'application/json' },
          body: JSON.stringify(Object.fromEntries(form)),
        },
      );
      if (!res.ok)
        throw new Error('Sign-in failed. Check your account details.');
      const session = await res.json();
      setRows(await api('list', undefined, session.access_token));
      setToken(session.access_token);
    });
  }
  function save(b: Booking) {
    void run(async () => {
      if (b.banner && !b.description) b = { ...b, description: b.headline };
      if (b.banner && !b.action) b = { ...b, action: 'Learn more' };
      const check = preview ? { ...b, logo: undefined, banner: undefined } : b;
      const problem = validateBooking(
        check,
        base.replace(/\/$/, '') + '/storage/v1/object/public/sponsor-art/',
      );
      if (problem) throw new Error(problem);
      const other = rows.filter((row) => row.id !== b.id);
      if (
        b.enabled &&
        other.some(
          (row) =>
            row.enabled &&
            row.slot === b.slot &&
            row.path === b.path &&
            Date.parse(row.startsAt) < Date.parse(b.endsAt) &&
            Date.parse(b.startsAt) < Date.parse(row.endsAt),
        )
      )
        throw new Error(
          'An active booking already overlaps this placement and path.',
        );
      setRows(preview ? [b, ...other] : await api('save', JSON.stringify(b)));
      setDraft(null);
    });
  }
  function patch(values: Partial<Booking>) {
    setDraft((d) => (d ? { ...d, ...values } : d));
  }
  function upload(file: File, key: 'logo' | 'banner') {
    void run(async () => {
      if (
        file.size > 2097152 ||
        !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
      )
        throw new Error('Select a PNG, JPEG or WebP up to 2 MB.');
      const bitmap = await createImageBitmap(file);
      bitmap.close();
      patch({
        [key]: preview
          ? URL.createObjectURL(file)
          : (await api('upload', file)).url,
      });
    });
  }
  function csv() {
    if (!stats) return;
    const lines = [
      'Campaign ID,Slot,Impressions,Clicks,CTR',
      ...rows.map((b) => [b.id, b.slot, ...metrics(b, stats)].join(',')),
    ];
    const a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob([lines.join('\r\n')], { type: 'text/csv' }),
    );
    a.download = 'sponsor-performance-30-days.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const alert = error && (
    <p role="alert" className="my-4 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-destructive">
      {error}
    </p>
  );
  if (!token && !preview)
    return (
      <main className="flex-1 text-foreground">
        <SponsorHeader dashboard title="Sponsor dashboard" />
        <div className="mx-auto my-8 w-full max-w-md px-4">
        <form onSubmit={login} className={panel + ' space-y-5'}>
          <h2 className="text-2xl font-bold">Admin sign in</h2>
          <label className="block">
            Admin email
            <input
              type="email"
              name="email"
              required
              autoComplete="username"
              className={input}
            />
          </label>
          <label className="block">
            Password
            <input
              type="password"
              name="password"
              required
              autoComplete="current-password"
              className={input}
            />
          </label>
          {alert}
          <button className={primary} disabled={busy}>
            Sign in
          </button>
        </form>
        </div>
      </main>
    );

  function field(
    key:
      | 'brand'
      | 'headline'
      | 'description'
      | 'action'
      | 'url'
      | 'amount'
      | 'currency'
      | 'reference'
      | 'path',
    label: string,
    max: number,
  ) {
    return (
      <label className="block text-sm font-semibold">
        {label}
        <input
          className={input}
          value={draft?.[key] ?? ''}
          required={!['amount', 'reference'].includes(key)}
          maxLength={max}
          type={key === 'url' ? 'url' : 'text'}
          list={key === 'path' ? 'targets' : undefined}
          onChange={(e) => patch({ [key]: e.target.value })}
        />
      </label>
    );
  }
  const guide = draft?.slot === 'article' || draft?.slot === 'end';
  return (
    <main className="flex-1 text-foreground">
      <SponsorHeader dashboard title={draft ? 'Campaign editor' : 'Sponsor dashboard'} actions={!preview && (
          <button
            disabled={busy}
            className={minor}
            onClick={() => {
              void fetch(base + '/auth/v1/logout?scope=local', {
                method: 'POST',
                headers: {
                  apikey: publishable,
                  Authorization: 'Bearer ' + token,
                },
              }).catch(() => {});
              setToken('');
              setRows([]);
              setStats(null);
              setDraft(null);
              setError('');
            }}
          >
            Sign out
          </button>
        )} />
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {preview && (
        <p className="mb-5 rounded-xl bg-amber-100 p-4 text-sm text-amber-950 dark:bg-amber-400/10 dark:text-amber-200">
          Local preview only. Changes stay in this tab until refresh. Nothing is
          published or sent to Supabase.
        </p>
      )}
      {!draft && alert}
      <fieldset disabled={busy} className="min-w-0">
        {draft ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save({ ...draft, enabled: false });
            }}
            className="grid items-start gap-6 lg:grid-cols-2"
          >
            <div className={panel + ' space-y-4'}>
              <button
                type="button"
                className={minor}
                onClick={() => {
                  setDraft(null);
                  setError('');
                }}
              >
                <ArrowLeft size={16} /> Back to campaigns
              </button>
              {field('brand', 'Sponsor', 60)}
              {field('url', 'Destination URL (HTTPS)', 2048)}
              <div className="grid gap-3 sm:grid-cols-2">
                <label>
                  Placement
                  <select
                    className={input}
                    value={draft.slot}
                    onChange={(e) => {
                      const slot = e.target.value as Booking['slot'];
                      patch({
                        slot,
                        path:
                          slot === 'home'
                            ? '/'
                            : ['article', 'end'].includes(slot)
                              ? '/blog/*'
                              : '/image/*',
                      });
                    }}
                  >
                    {Object.entries(slots).map(([key, name]) => (
                      <option key={key} value={key}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Design
                  <select
                    className={input}
                    value={draft.theme}
                    onChange={(e) =>
                      patch({ theme: e.target.value as Booking['theme'] })
                    }
                  >
                    {['ocean', 'forest', 'violet'].map((name) => (
                      <option key={name}>{name}</option>
                    ))}
                  </select>
                </label>
              </div>
              {draft.slot !== 'home' && (
                <>
                  {field('path', 'Page path or section', 250)}
                  <datalist id="targets">
                    {(guide
                      ? ['/blog/*']
                      : [
                          ...STUDIOS.map((s) => s.href + '/*'),
                          ...TOOLS.map((t) => t.href),
                        ]
                    ).map((p) => (
                      <option value={p} key={p} />
                    ))}
                  </datalist>
                  <p className="text-xs">
                    Use an exact page path or end with /* for all pages in a
                    section.
                  </p>
                </>
              )}
              {field('headline', 'Headline / banner description', 90)}
              {!draft.banner && (
                <>
                  {field('description', 'Message', 200)}
                  {field('action', 'Button label', 36)}
                </>
              )}
              {(['logo', 'banner'] as const).map((key) => (
                <div key={key}>
                  <label className="block text-sm font-semibold">
                    {key === 'logo'
                      ? 'Logo'
                      : 'Custom banner (replaces template)'}
                    <input
                      className={input}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) upload(f, key);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {draft[key] && (
                    <button
                      className="text-sm underline"
                      type="button"
                      onClick={() => patch({ [key]: undefined })}
                    >
                      Remove {key}
                    </button>
                  )}
                </div>
              ))}
              <p className="text-xs">
                PNG, JPEG or WebP up to 2 MB. Uploaded artwork is public. Use
                only approved creative.
              </p>
            </div>
            <div className="space-y-5">
              <div className={panel}>
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-bold">Preview</h2>
                  <button
                    type="button"
                    className={minor}
                    onClick={() => setSmall(!small)}
                  >
                    {small ? 'Full width' : 'Mobile'}
                  </button>
                </div>
                <div
                  className={
                    ['left', 'right'].includes(draft.slot)
                      ? 'mx-auto w-40'
                      : small
                        ? 'mx-auto max-w-[340px]'
                        : ''
                  }
                >
                  <SponsorCard
                    creative={{
                      ...draft,
                      brand: draft.brand || 'Sponsor',
                      headline: draft.headline || 'Your headline',
                      description: draft.description || 'Campaign message',
                    }}
                  />
                </div>
              </div>
              <div className={panel + ' space-y-4'}>
                <h2 className="font-bold">Schedule · UTC</h2>
                {(['startsAt', 'endsAt'] as const).map((key) => (
                  <label className="block" key={key}>
                    {key === 'startsAt' ? 'Start' : 'End (exclusive)'}
                    <input
                      type="datetime-local"
                      required
                      className={input}
                      value={draft[key].slice(0, 16)}
                      onChange={(e) =>
                        patch({
                          [key]: e.target.value ? e.target.value + ':00Z' : '',
                        })
                      }
                    />
                  </label>
                ))}
                <h2 className="font-bold">Payment record</h2>
                <div className="grid grid-cols-2 gap-3">
                  {field('amount', 'Amount', 12)}
                  {field('currency', 'Currency', 3)}
                </div>
                <label className="block">
                  Status
                  <select
                    className={input}
                    value={draft.payment}
                    onChange={(e) =>
                      patch({ payment: e.target.value as Booking['payment'] })
                    }
                  >
                    {['Pending', 'Paid', 'Refunded'].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
                {field('reference', 'Invoice reference (no card details)', 100)}
                <p className="text-sm">
                  Saving pauses this campaign. Activate it from the campaign
                  list after review.
                </p>
                <button className={primary} type="submit">
                  Save paused
                </button>
                {alert}
              </div>
            </div>
          </form>
        ) : (
          <>
            <div className="mb-6 flex flex-wrap gap-3">
              <button
                className={primary}
                onClick={() => {
                  setDraft(fresh());
                  setError('');
                }}
              >
                <Plus size={18} /> New campaign
              </button>
              {!preview && (
                <button
                  className={minor}
                  onClick={() =>
                    run(async () => {
                      setStats(await api('report'));
                    })
                  }
                >
                  Load 30-day metrics
                </button>
              )}
              {stats && (
                <button className={minor} onClick={csv}>
                  <Download size={16} /> Export CSV
                </button>
              )}
            </div>
            {!rows.length && (
              <div className={panel + ' py-14 text-center'}>
                <h2 className="text-xl font-bold">No bookings yet</h2>
                <p className="mt-2">
                  Create a campaign to preview the artwork and select a
                  placement.
                </p>
              </div>
            )}
            <div className="space-y-3">
              {rows.map((b) => (
                <article
                  key={b.id}
                  className={
                    panel + ' flex flex-wrap items-center justify-between gap-4'
                  }
                >
                  <div className="min-w-0 break-words">
                    <p className="text-xs font-bold uppercase tracking-wider text-blue-500">
                      {state(b)} · {slots[b.slot]}
                    </p>
                    <h2 className="my-1 text-lg font-bold">{b.brand}</h2>
                    <p className="text-sm">
                      {b.path} · {b.startsAt.slice(0, 10)} to{' '}
                      {b.endsAt.slice(0, 10)} UTC
                    </p>
                    <p className="mt-1 text-sm">
                      {b.payment} · {b.currency} {b.amount || '—'} ·{' '}
                      {b.reference}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">{b.id}</p>
                    {stats && (
                      <p className="mt-3 text-sm">
                        {Object.hasOwn(stats, b.id)
                          ? metrics(b, stats)
                              .map(
                                (m, i) =>
                                  m + ' ' + ['views', 'clicks', 'CTR'][i],
                              )
                              .join(' · ')
                          : 'No data returned'}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button className={minor} onClick={() => setDraft(b)}>
                      Edit
                    </button>
                    <button
                      className={minor}
                      onClick={() => save({ ...b, enabled: !b.enabled })}
                    >
                      {b.enabled ? 'Pause' : 'Activate'}
                    </button>
                    {!b.enabled && (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <button className={minor + ' text-destructive'}>Delete</button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete this campaign?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Permanently remove “{b.headline}” for {b.brand}, including its schedule and payment record.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction variant="destructive" onClick={() => void run(async () => {
                              if (preview) setRows(current => current.filter(row => row.id !== b.id));
                              else setRows(await api('delete', JSON.stringify({ id: b.id })));
                            })}>
                              Delete campaign
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </fieldset>
      </div>
    </main>
  );
}
