'use client';

import { useLiveCampaigns } from './useLiveCampaigns';
import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { observeImpression, recordPromotion } from '@/lib/sponsorAnalytics';
import { ANALYTICS } from '@/lib/analytics';
import type { Campaign } from '@/config/sponsors';
import AdsterraAd from '@/components/ads/AdsterraAd';
import { useConsent } from '@/components/consent/ConsentContext';
import {
  activeCampaign,
  campaigns,
  matchesPlacement,
  type SponsorSlotName,
} from '@/config/sponsors';
import { adsterraEnabled } from '@/lib/adsense';
import SponsorCard from './SponsorCard';

// Recheck at campaign boundaries, including when a sleeping tab becomes visible.
function subscribe(update: () => void, list: readonly Campaign[]) {
  let timer: number | undefined;
  function schedule() {
    window.clearTimeout(timer);
    const now = Date.now();
    const future = list
      .flatMap((c) =>
        c.enabled ? [Date.parse(c.startsAt), Date.parse(c.endsAt)] : [],
      )
      .filter((time) => time > now);
    if (future.length)
      timer = window.setTimeout(
        schedule,
        Math.min(2147483647, Math.min(...future) - now),
      );
    update();
  }
  schedule();
  document.addEventListener('visibilitychange', schedule);
  return () => {
    window.clearTimeout(timer);
    document.removeEventListener('visibilitychange', schedule);
  };
}

interface Props {
  slot: SponsorSlotName;
  path: string;
  className?: string;
}

export default function SponsorSlot({ slot, path, className }: Props) {
  const { allowBanners, consent } = useConsent();
  const allowed = adsterraEnabled && allowBanners && consent !== null;
  const live = useLiveCampaigns(allowed);
  const watch = useCallback(
    (update: () => void) => subscribe(update, [...(live ?? []), ...campaigns]),
    [live],
  );
  const eligible = [...(live ?? []), ...campaigns].filter((c) =>
    matchesPlacement(c, slot, path),
  );
  const campaign = useSyncExternalStore(
    eligible.length ? watch : skip,
    () => activeCampaign(eligible, Date.now()),
    () => undefined,
  );

  if (live === null || !allowed) return null;
  if (!campaign) {
    if (slot === 'home' && !eligible.length) return null;
    return (
      <AdsterraAd
        slot={slot === 'home' ? 'top' : slot}
        path={path}
        className={className}
      />
    );
  }

  const layout =
    slot === 'left' || slot === 'right'
      ? 'hidden w-[160px] shrink-0 lg:sticky lg:top-[calc(var(--header-h)+4rem)] lg:block'
      : 'mx-auto w-full max-w-6xl';
  return (
    <LiveBanner
      key={JSON.stringify([path, slot, campaign.id])}
      campaign={campaign}
      measure={consent === 'accepted' && ANALYTICS.ANALYTICS_ENABLED}
      className={`${layout} ${className ?? ''}`}
    />
  );
}

function LiveBanner({
  campaign,
  measure,
  className,
}: {
  campaign: Campaign;
  measure: boolean;
  className: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const viewed = useRef(false);
  useEffect(() => {
    if (!measure || !host.current || viewed.current) return;
    return observeImpression(host.current, () => {
      viewed.current = true;
      recordPromotion(campaign, 'view_promotion');
    });
  }, [measure, campaign]);

  return (
    <div ref={host} className={className}>
      <SponsorCard
        creative={campaign}
        url={campaign.url}
        onActivate={
          measure
            ? () => recordPromotion(campaign, 'select_promotion')
            : undefined
        }
      />
    </div>
  );
}

function skip() {
  return () => {};
}
