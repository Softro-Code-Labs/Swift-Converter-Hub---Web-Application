import { afterEach, expect, it, vi } from 'vitest';
import { observeImpression, recordPromotion } from './sponsorAnalytics';
import type { Campaign } from '@/config/sponsors';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function setup() {
  vi.useFakeTimers();
  const doc = Object.assign(new EventTarget(), { hidden: false });
  vi.stubGlobal('document', doc);
  vi.stubGlobal('window', globalThis);
  let emit!: (ratio: number) => void;
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback: (entries: unknown[]) => void) {
      emit = ratio => callback([{ intersectionRatio: ratio, intersectionRect: { width: 100, height: 50 } }]);
    }
    observe() {}
    disconnect() {}
  });
  const report = vi.fn();
  const stop = observeImpression({ isConnected: true } as Element, report);
  return { doc, emit, report, stop };
}

it('requires one uninterrupted second at 50% and counts once', () => {
  const { emit, report } = setup();
  emit(0.8);
  vi.advanceTimersByTime(900);
  emit(0.49);
  vi.advanceTimersByTime(2000);
  emit(0.5);
  vi.advanceTimersByTime(999);
  expect(report).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  emit(1);
  vi.advanceTimersByTime(2000);
  expect(report).toHaveBeenCalledTimes(1);
});

it('resets on tab hide and cancels on cleanup', () => {
  const { emit, doc, report, stop } = setup();
  emit(1);
  vi.advanceTimersByTime(750);
  doc.hidden = true;
  doc.dispatchEvent(new Event('visibilitychange'));
  vi.advanceTimersByTime(2000);
  doc.hidden = false;
  doc.dispatchEvent(new Event('visibilitychange'));
  emit(1);
  vi.advanceTimersByTime(500);
  stop?.();
  vi.advanceTimersByTime(2000);
  expect(report).not.toHaveBeenCalled();
});

it('sends matching GA4 promotion identifiers without the destination URL', () => {
  const gtag = vi.fn();
  vi.stubGlobal('window', { gtag });
  const campaign: Campaign = {
    id: 'example', brand: 'Example', slot: 'top', theme: 'forest',
    url: 'https://example.com/private', path: '/image/*', enabled: true,
    startsAt: '2027-01-01T00:00:00Z', endsAt: '2027-02-01T00:00:00Z',
    headline: 'Example', description: 'Details', action: 'Explore',
  };
  for (const event of ['view_promotion', 'select_promotion'] as const) {
    recordPromotion(campaign, event);
    expect(gtag).toHaveBeenCalledWith('event', event, expect.objectContaining({
      items: [expect.objectContaining({ promotion_id: 'sponsor_example', creative_slot: 'top', quantity: 1 })],
    }));
  }
  expect(JSON.stringify(gtag.mock.calls)).not.toContain(campaign.url);
});
