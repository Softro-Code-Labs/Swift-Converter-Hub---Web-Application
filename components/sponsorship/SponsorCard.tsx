import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import type { Creative } from '@/config/sponsors';

const themes = {
  ocean: 'from-[#071936] via-[#103977] to-[#075e78]',
  violet: 'from-[#180c32] via-[#432178] to-[#79265d]',
  forest: 'from-[#031e22] via-[#06463f] to-[#196044]',
};

export default function SponsorCard({
  creative,
  url,
  onActivate,
}: {
  creative: Creative;
  url?: string;
  onActivate?: () => void;
}) {
  const { brand, headline, description, action, theme, logo } = creative;
  if (creative.banner) {
    const artwork = (
      <Image
        unoptimized
        src={creative.banner}
        width={1200}
        height={360}
        alt={brand + ' — ' + headline + '. ' + action}
        className="mx-auto h-auto max-w-full rounded-xl"
      />
    );
    return (
      <aside
        aria-label={`Sponsored by ${brand}`}
        className="w-full text-center"
      >
        <p className="mb-1 text-xs font-semibold">Sponsored · {brand}</p>
        {url ? (
          <a
            href={url}
            target="_blank"
            rel="sponsored noopener noreferrer"
            onClick={onActivate}
            onAuxClick={(event) => {
              if (event.button === 1) onActivate?.();
            }}
          >
            {artwork}
          </a>
        ) : (
          artwork
        )}
      </aside>
    );
  }
  const button = (
    <span className="inline-flex max-w-full items-center gap-2 rounded-full bg-white px-4 py-3 text-sm font-bold text-slate-950">
      {action} <ArrowUpRight className="size-4 shrink-0" aria-hidden />
    </span>
  );

  return (
    <aside aria-label={`Sponsored by ${brand}`} className="@container w-full">
      <div
        className={`relative isolate flex flex-col items-start gap-4 overflow-hidden rounded-2xl bg-linear-to-br p-4 text-white [overflow-wrap:anywhere] @sm:p-6 @2xl:flex-row @2xl:items-center @2xl:gap-8 ${themes[theme]}`}
      >
        <div
          aria-hidden
          className="absolute -top-32 -right-16 -z-10 size-80 rounded-full border-[32px] border-white/5 ring-1 ring-white/15 outline-1 outline-offset-32 outline-white/10"
        />
        <div className="flex min-w-0 flex-col gap-2 @2xl:max-w-[25%]">
          <span className="text-[10px] font-bold tracking-widest uppercase">
            Sponsored
          </span>
          <div className="flex flex-wrap items-center gap-2 font-bold">
            {logo && (
              <Image
                unoptimized
                src={logo}
                width={40}
                height={40}
                alt=""
                className="size-10 rounded-xl bg-white object-contain p-1"
              />
            )}
            {brand}
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-lg leading-tight font-bold tracking-tight @sm:text-2xl">
            {headline}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-white/85">
            {description}
          </p>
        </div>
        {url ? (
          <a
            href={url}
            target="_blank"
            rel="sponsored noopener noreferrer"
            onClick={onActivate}
            onAuxClick={(event) => {
              if (event.button === 1) onActivate?.();
            }}
            className="max-w-full rounded-full transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 @2xl:max-w-[30%]"
          >
            {button}
          </a>
        ) : (
          button
        )}
      </div>
    </aside>
  );
}
