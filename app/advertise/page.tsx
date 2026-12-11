import SponsorHeader from '@/components/sponsorship/SponsorHeader';
import { ArrowDownRight, Download, Plus } from 'lucide-react';
import { SITE_EMAILS, SITE_OPERATOR } from '@/config/site';
import { STUDIOS, TOOL_COUNT } from '@/config/tools';
import { pageMetadata } from '@/lib/seo';
import Sponsorship from './Sponsorship';

export const metadata = pageMetadata({
  path: '/advertise',
  title: 'Advertise with us | Direct sponsorships',
  description: 'Explore sponsorship placements on Swift Converter Hub, preview desktop and mobile formats and request a quote for your campaign.',
});

const questions = [
  ['How much does a sponsorship cost?', 'We quote each campaign based on placement, pages and duration. Include your preferred dates and budget range if you have one.'],
  ['Can I see audience numbers before booking?', 'Tell us which pages and markets matter to you. Ask for recent traffic figures for those pages and the dates they cover. We do not guarantee clicks or sales.'],
  ['What creative can I submit?', 'Send a link to your product and a short description first. We review the destination and creative before agreeing on dates. We do not accept adult content, deceptive claims, fake download buttons or forced redirects.'],
  ['How are sponsorships identified?', 'Every paid placement carries a Sponsored label. Sponsors cannot access visitor files or put a promotion between a user and their download.'],
];

export default function AdvertisePage() {
  return (
    <main className="flex-1 text-foreground">
      <SponsorHeader title="Advertise with us" actions={
        <div className="flex flex-wrap gap-3">
          <a href="#enquiry" className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
            Request pricing <ArrowDownRight size={16} aria-hidden />
          </a>
          <a href="/sponsorship-kit.pdf" download className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold hover:bg-muted">
            <Download size={16} aria-hidden /> Media kit (PDF)
          </a>
        </div>
      }>
        <p className="mt-3 text-[17px] leading-relaxed text-muted-foreground">
          Reach people editing images, converting video and preparing documents.
          Put your product alongside the task it helps them finish.
        </p>
        <p className="mt-3 text-sm font-medium text-primary">{TOOL_COUNT} free tools across {STUDIOS.length} studios</p>
      </SponsorHeader>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <Sponsorship />
      <section className="border-t border-slate-200 py-10 dark:border-slate-800">
        <h2 className="mb-5 text-2xl font-bold">Sponsorship FAQ</h2>
        {questions.map(([question, answer]) => (
          <details key={question} className="group border-b border-slate-200 dark:border-slate-800">
            <summary className="flex cursor-pointer items-center justify-between gap-4 py-5 font-semibold">
              {question}<Plus className="size-5 shrink-0 group-open:rotate-45" aria-hidden />
            </summary>
            <p className="max-w-3xl pb-5 leading-relaxed text-slate-600 dark:text-slate-300">{answer}</p>
          </details>
        ))}
        <p className="mt-8 text-sm">Prefer email? Contact {SITE_OPERATOR.name} at{' '}
          <a className="break-all underline" href={`mailto:${SITE_EMAILS.support}?subject=Sponsorship`}>{SITE_EMAILS.support}</a>.
        </p>
      </section>
      </div>
    </main>
  );
}
