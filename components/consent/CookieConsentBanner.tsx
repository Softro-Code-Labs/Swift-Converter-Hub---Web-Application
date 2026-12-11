'use client';


import { adsterraEnabled, ADSENSE } from '@/lib/adsense';
import Link from 'next/link';
import { useConsent } from './ConsentContext';

export default function CookieConsentBanner() {
  const { consent, isLoaded, accept, decline, adsOnly } = useConsent();



  // Hidden until consent state is read from storage, and after any choice is made.
  if (!isLoaded || consent !== null) return null;

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Cookie consent"
      className="fixed inset-x-0 bottom-0 z-50 p-3 sm:p-6"
    >
      <div className="mx-auto flex max-w-3xl flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xl shadow-slate-900/10 lg:flex-row lg:items-center dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/40">
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          <span className="font-semibold text-slate-900 dark:text-white">
            {adsterraEnabled ? 'Allow ads and analytics?' : 'Allow analytics?'}
          </span>{' '}
          {adsterraEnabled && 'Adsterra uses cookies to deliver and measure ads. '}
          Microsoft Clarity helps us understand how tools are used. All tools
          work with either choice.{' '}
          {ADSENSE.ADS_ENABLED && 'Google handles ad consent separately where required. '}
          <Link
            href="/privacy"
            className="font-medium text-slate-900 underline underline-offset-4 dark:text-white"
          >
            Privacy policy
          </Link>
        </p>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={decline}
            className="min-h-10 flex-1 whitespace-nowrap rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 sm:flex-none dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            Decline
          </button>
          {adsterraEnabled && (
            <>
              <button type="button" onClick={adsOnly} className="px-2 py-2 text-sm underline">
                Ads only
              </button>
              <button type="button" onClick={() => accept(false)} className="px-2 py-2 text-sm underline">
                Analytics only
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => accept(adsterraEnabled)}
            className="min-h-10 flex-1 whitespace-nowrap rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-700 sm:flex-none dark:bg-blue-500 dark:hover:bg-blue-400"
          >
            {adsterraEnabled ? 'Allow all' : 'Allow'}
          </button>
        </div>
      </div>
    </div>
  );
}
