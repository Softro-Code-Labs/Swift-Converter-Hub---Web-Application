import type { Campaign } from '@/config/sponsors';
import { ANALYTICS } from './analytics';

export function recordPromotion(campaign: Campaign, event: 'view_promotion' | 'select_promotion') {
  const tag = (window as Window & { gtag?: (...args: unknown[]) => void }).gtag;
  if (typeof tag !== 'function') return;
  const id = 'sponsor_' + campaign.id;
  tag('event', event, {
    send_to: ANALYTICS.GA_MEASUREMENT_ID,
    items: [{
      item_id: id,
      item_name: campaign.brand,
      promotion_id: id,
      promotion_name: campaign.brand,
      creative_slot: campaign.slot,
      creative_name: campaign.theme,
      quantity: 1,
    }],
  });
}

export function observeImpression(element: Element, report: () => void) {
  if (typeof IntersectionObserver === 'undefined') return;
  let timer: number | undefined;
  let done = false;

  function reset() {
    window.clearTimeout(timer);
    timer = undefined;
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (done || document.hidden || entry.intersectionRatio < 0.5 ||
          !entry.intersectionRect.width || !entry.intersectionRect.height) {
        reset();
      } else if (timer === undefined) {
        timer = window.setTimeout(() => {
          if (done || document.hidden || !element.isConnected) return;
          stop();
          report();
        }, 1000);
      }
    }
  }, { threshold: 0.5 });

  function refresh() {
    reset();
    observer.disconnect();
    if (!done && !document.hidden) observer.observe(element);
  }

  function stop() {
    done = true;
    document.removeEventListener('visibilitychange', refresh);
    refresh();
  }

  document.addEventListener('visibilitychange', refresh);
  refresh();
  return stop;
}
