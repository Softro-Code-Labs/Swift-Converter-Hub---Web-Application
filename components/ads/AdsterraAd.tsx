'use client';

import { useEffect, useRef } from 'react';
import { adsterraEnabled, fittingSlot, placements } from '@/lib/adsense';
import { useConsent } from '@/components/consent/ConsentContext';

interface Props {
  slot: 'top' | 'bottom' | 'end';
  path: string;
  className?: string;
}

export default function AdsterraAd({ slot, path, className }: Props) {
  const { allowBanners, consent } = useConsent();
  const host = useRef<HTMLDivElement>(null);
  const enabled = adsterraEnabled && allowBanners && consent !== null;

  useEffect(() => {
    const node = host.current;
    if (!enabled || !node) return;

    // Defer until React has committed the page, including Strict Mode's remount.
    const task = requestAnimationFrame(() => {
      if (!node.isConnected || document.querySelector('script[data-swift-adsterra]')) return;
      const selected = fittingSlot(slot, node.clientWidth);
      const unit = selected && placements[selected];
      if (!unit) return;

      const { key, height, width, src } = unit;
      const options = { key, format: 'iframe', height, width, params: {} };
      const setup = document.createElement('script');
      setup.textContent = `window.atOptions = ${JSON.stringify(options)};`;
      const loader = document.createElement('script');
      loader.dataset.swiftAdsterra = selected;
      loader.dataset.cfasync = 'false';
      loader.async = false;
      loader.src = src;
      node.append(setup, loader);
    });

    return () => {
      cancelAnimationFrame(task);
      node.replaceChildren();
      Reflect.deleteProperty(window, 'atOptions');
    };
  }, [enabled, path, slot]);

  if (!enabled) return null;
  return (
    <aside
      aria-label="Advertisement"
      className={`text-center [&:not(:has(iframe,img,video,canvas))]:my-0 ${className ?? ''}`}
    >
      <div ref={host} className="w-full [&>iframe]:mx-auto" />
    </aside>
  );
}
