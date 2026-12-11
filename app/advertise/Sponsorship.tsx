'use client';

import { useState, type FormEvent } from 'react';
import { ArrowRight, Monitor, Smartphone } from 'lucide-react';
import SponsorCard from '@/components/sponsorship/SponsorCard';
import type { Creative } from '@/config/sponsors';

const samples: Creative[] = [
  { brand: 'Example Studio', theme: 'ocean', headline: 'One place for your creative projects', description: 'Organize drafts, feedback and final files in a shared workspace.', action: 'Explore the studio' },
  { brand: 'Example Gallery', theme: 'violet', headline: 'Give your photos a home', description: 'Turn your finished images into a portfolio you can share.', action: 'See galleries' },
  { brand: 'Example Press', theme: 'forest', headline: 'Make your next PDF easier to read', description: 'Browse layouts for reports, proposals and project briefs.', action: 'View templates' },
];

const placements = [
  { name: 'Homepage banner', copy: 'Place your banner above the tool directory.', positions: ['Above the directory'] },
  { name: 'Tool or studio sponsorship', copy: 'Choose the top or bottom of a tool, or its left or right sidebar on desktop. Studio landing pages offer a bottom banner.', positions: ['Above a tool', 'Below a tool', 'Left sidebar (desktop)', 'Right sidebar (desktop)', 'Below a studio landing page'] },
  { name: 'Guide sponsorship', copy: 'Place your ad inside a blog guide or at the end of the article.', positions: ['Inside a guide', 'End of a guide'] },
];

const field = 'mt-2 block w-full rounded-xl border border-input bg-background p-3 font-normal text-foreground focus:ring-2 focus:ring-ring';

export default function Sponsorship() {
  const [choice, setChoice] = useState(0);
  const [position, setPosition] = useState('');
  function selectPlacement(index: number) {
    if (index !== choice) setPosition('');
    setChoice(index);
  }
  const [mobile, setMobile] = useState(false);
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setStatus('sending');
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...Object.fromEntries(values),
          topic: 'Sponsorship - ' + (position || placements[choice].name),
        }),
      });
      if (!response.ok || !(await response.json()).success) throw new Error();
      setStatus('sent');
    } catch {
      setStatus('error');
    }
  }

  return (
    <>
      <section className="grid gap-8 py-12 md:grid-cols-2">
        <div>
          <h2 className="mb-5 text-2xl font-bold">Choose a placement</h2>
          <div className="space-y-3">
            {placements.map(({ name, copy }, index) => (
              <button key={name} aria-pressed={choice === index} onClick={() => selectPlacement(index)}
                className="flex w-full items-center justify-between gap-4 rounded-2xl border border-border bg-card p-4 text-left transition-colors hover:border-primary/50 aria-pressed:border-primary aria-pressed:bg-primary/10">
                <span>
                  <strong>{name}</strong>
                  <span className="mt-1 block text-sm text-muted-foreground">{copy}</span>
                </span>
                <ArrowRight className="size-5 shrink-0 text-blue-500" aria-hidden />
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-muted/60 p-5">
          <div className="mb-5 inline-flex rounded-xl border border-border bg-card p-1 text-sm">
            {['Desktop', 'Mobile'].map((label, i) => (
              <button key={label} aria-pressed={mobile === Boolean(i)} onClick={() => setMobile(Boolean(i))}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-muted-foreground aria-pressed:bg-primary/10 aria-pressed:text-primary">
                {i ? <Smartphone size={16} aria-hidden /> : <Monitor size={16} aria-hidden />}{label}
              </button>
            ))}
          </div>
          <div aria-hidden className={`flex w-full flex-col gap-3 rounded-xl bg-white p-4 shadow-md dark:bg-slate-950 ${mobile ? 'max-w-48' : 'max-w-md'}`}>
            <div className="flex gap-1 border-b border-slate-400/25 pb-3">
              {['bg-rose-400', 'bg-amber-400', 'bg-emerald-400'].map(color => <span key={color} className={`size-2 rounded-full ${color}`} />)}
            </div>
            <div className="h-3 w-2/3 rounded bg-slate-400/40" />
            <div className={`rounded-lg bg-gradient-to-r from-blue-700 to-indigo-600 p-3 text-center text-white ${choice === 1 ? 'order-last' : choice === 2 ? 'order-1' : ''}`}>
              <div className="text-[10px] uppercase tracking-widest">Sponsored</div>
              <strong>Your brand</strong>
            </div>
            <div className={choice === 1 ? 'h-20 rounded-lg border-2 border-dashed border-slate-400/50' : 'flex gap-2'}>
              {choice !== 1 && Array.from({ length: choice === 0 ? 3 : 1 }, (_, i) => <div key={i} className="h-10 flex-1 rounded bg-slate-400/20" />)}
            </div>
            <div className="order-2 h-2 rounded bg-slate-400/30" />
          </div>
          <p aria-live="polite" className="mt-5 text-center text-xs text-muted-foreground">{placements[choice].name} · Illustrative preview</p>
        </div>
      </section>
      <section className="mb-12">
        <h2 className="mb-2 text-2xl font-bold">Sample creative</h2>
        <p className="mb-5 text-sm text-muted-foreground">Fictional example for the selected placement. Choose another placement or device above to change the preview.</p>
        <div className={mobile ? 'mx-auto max-w-[360px]' : ''}>
          <SponsorCard creative={samples[choice]} />
        </div>
      </section>
      <section id="enquiry" className="mb-12 grid scroll-mt-28 gap-6 rounded-2xl border border-border bg-card p-5 sm:p-8 md:grid-cols-[2fr_3fr]">
        <div>
          <h2 className="text-2xl font-bold">Request pricing</h2>
          <p className="mt-3 leading-relaxed text-muted-foreground">Share your product, audience and preferred dates. We’ll check availability and suggest a placement and price.</p>
        </div>
        {status === 'sent' ? <p role="status">Thanks for your enquiry. We’ll reply by email.</p> : (
          <form onSubmit={send} className="space-y-4 text-sm font-semibold">
            <input name="website" hidden autoComplete="off" />
            <div className="grid gap-4 sm:grid-cols-2">
              <label>Your name<input className={field} name="name" autoComplete="name" required maxLength={120} pattern=".*\S.*" /></label>
              <label>Work email<input className={field} name="email" type="email" autoComplete="email" required maxLength={254} /></label>
            </div>
            <label className="block">Preferred placement
              <select className={field} value={choice} onChange={e => selectPlacement(Number(e.target.value))}>
                {placements.map(({ name }, i) => <option key={name} value={i}>{name}</option>)}
              </select>
            </label>
            {placements[choice].positions.length > 1 && (
              <label className="block">Preferred position
                <select className={field} value={position} onChange={e => setPosition(e.target.value)}>
                  <option value="">Suggest a position for me</option>
                  {placements[choice].positions.map(label => <option key={label}>{label}</option>)}
                </select>
              </label>
            )}
            <label className="block">Campaign details
              <textarea className={field} name="message" required maxLength={5000} rows={4} placeholder="Which page do you have in mind? Include your product URL, goals, dates and any custom placement request." />
            </label>
            {status === 'error' && <p role="alert">We couldn’t send your enquiry. Try again or use the email below.</p>}
            <button disabled={status === 'sending'} className="rounded-xl bg-primary px-5 py-3 text-primary-foreground hover:bg-primary/90 disabled:opacity-60">
              {status === 'sending' ? 'Sending…' : 'Send enquiry'}
            </button>
          </form>
        )}
      </section>
    </>
  );
}
