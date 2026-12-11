import Image from 'next/image';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { SITE_OPERATOR } from '@/config/site';

export default function SoftroBanner() {
  return (
    <section aria-label={SITE_OPERATOR.name} className="@container overflow-hidden rounded-3xl bg-[#090809] text-white">
      <div className="grid items-center @min-[820px]:grid-cols-[53%_47%]">
        <div className="relative aspect-[5/3] w-full self-stretch @min-[820px]:aspect-auto @min-[820px]:min-h-[32cqw]">
          <Image
            src="/softro/software-development.webp"
            alt=""
            fill
            sizes="(min-width: 900px) 650px, 100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-linear-to-t from-[#090809] to-transparent to-15% @min-[820px]:bg-linear-to-l" />
        </div>
        <div className="px-5 pt-3 pb-7 @sm:px-8 @min-[820px]:py-[3cqw] @min-[820px]:pr-[2cqw] @min-[820px]:pl-[1.5cqw]">
          <p className="flex items-center gap-2 font-display text-lg font-bold tracking-tight @min-[820px]:text-[2cqw]">
            <Image src="/softro/mark.svg" width={22} height={34} alt="" />
            {SITE_OPERATOR.name}
          </p>
          <h2 className="mt-5 font-display text-[clamp(1.5rem,8cqw,3rem)] leading-[1.08] font-bold tracking-[-0.045em] @min-[820px]:text-[4.1cqw]">
            Your idea. Our code.
            <span className="block font-serif text-[1.18em] tracking-tight text-[#ff405b] italic">
              Built for growth.
            </span>
          </h2>
          <p className="mt-4 text-base leading-snug text-zinc-300 @min-[820px]:text-[clamp(1rem,1.7cqw,1.35rem)]">
            We build websites, mobile apps and custom software that grow with your business.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-semibold @min-[1050px]:text-base">
            <a
              href={`${SITE_OPERATOR.url}/contact`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#ce002b] px-5 transition-colors hover:bg-[#b40024]"
            >
              Start your project <ArrowUpRight className="size-5" aria-hidden />
            </a>
            <a
              href={`${SITE_OPERATOR.url}/services`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 underline-offset-4 hover:underline"
            >
              Explore services <ArrowRight className="size-5" aria-hidden />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
