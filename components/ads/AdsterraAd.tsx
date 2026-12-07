'use client';

import { useEffect, useRef } from 'react';
import { adsterraEnabled, fittingSlot, placements, type Placement } from '@/lib/adsense';
import { useConsent } from '@/components/consent/ConsentContext';

interface Props {
  slot: Placement;
  path: string;
  className?: string;
}

// All vendor scripts read the same window.atOptions during execution.
let queue = Promise.resolve();

function install(node: HTMLDivElement, selected: Placement) {
  const unit = placements[selected];
  if (!unit || !node.isConnected || node.clientWidth < unit.width) return;
  const { key, height, width, src } = unit;
  if (document.querySelector(`script[data-swift-adsterra="${key}"]`)) return;

  return new Promise<void>((resolve) => {
    const options = { key, format: 'iframe', height, width, params: {} };
    const loader = document.createElement('script');
    loader.dataset.swiftAdsterra = key;
    loader.dataset.cfasync = 'false';
    loader.async = false;
    loader.src = src;
    loader.onload = loader.onerror = () => {
      if (Reflect.get(window, 'atOptions') === options) {
        Reflect.deleteProperty(window, 'atOptions');
      }
      resolve();
    };
    Reflect.set(window, 'atOptions', options);
    node.append(loader);
  });
}

export default function AdsterraAd({ slot, path, className }: Props) {
  const { allowBanners, consent } = useConsent();
  const host = useRef<HTMLDivElement>(null);
  const enabled = adsterraEnabled && Boolean(path) && allowBanners && consent !== null;

  useEffect(() => {
    const node = host.current;
    if (!enabled || !node) return;

    let active = true;
    let current: Placement | undefined;
    const observer = new ResizeObserver(() => {
      const selected = fittingSlot(slot, node.clientWidth);
      if (selected === current) return;
      current = selected;
      node.replaceChildren();
      if (!selected) return;
      queue = queue.then(() => {
        if (active && current === selected) return install(node, selected);
      }).catch((error) => console.warn('Banner failed to load', error));
    });
    observer.observe(node);
    return () => {
      active = false;
      observer.disconnect();
      node.replaceChildren();
    };
  }, [enabled, path, slot]);

  if (!enabled) return null;
  const sidebar = slot === 'left' || slot === 'right';
  const layout = sidebar
    ? 'hidden w-[160px] shrink-0 lg:sticky lg:top-[calc(var(--header-h)+4rem)] lg:block'
    : 'w-full';
  return (
    <aside
      aria-label="Advertisement"
      className={`${layout} text-center [&:not(:has(iframe,img,video,canvas))]:my-0 ${className ?? ''}`}
    >
      <div ref={host} className="w-full [&>iframe]:mx-auto" />
    </aside>
  );
}
