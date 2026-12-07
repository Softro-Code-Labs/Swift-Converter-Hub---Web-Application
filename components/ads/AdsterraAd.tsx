'use client';

import { useEffect, useRef, useState } from 'react';
import { fittingSlot, placements, type Placement } from '@/lib/adsense';
import { useConsent } from '@/components/consent/ConsentContext';

interface Props {
  slot: Placement;
  path: string;
  className?: string;
}

export default function AdsterraAd({ slot, path, className }: Props) {
  const { allowBanners, consent } = useConsent();
  if (!allowBanners || consent === null) return null;
  return <BannerFrame key={path} slot={slot} className={className} />;
}

function BannerFrame({ slot, className }: Omit<Props, 'path'>) {
  const container = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [selected, setSelected] = useState<Placement>();
  const unit = selected && placements[selected];
  const [emptySlot, setEmptySlot] = useState<Placement>();
  const sidebar = slot === 'left' || slot === 'right';

  useEffect(() => {
    const node = container.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      setSelected(fittingSlot(slot, entry.contentRect.width));
    });
    observer.observe(node);
    function receive(event: MessageEvent) {
      if (frame.current && event.source === frame.current.contentWindow &&
          event.data === 'swift-banner-empty') setEmptySlot(selected);
    }
    window.addEventListener('message', receive);
    return () => {
      observer.disconnect();
      window.removeEventListener('message', receive);
    };
  }, [slot, selected]);

  if (sidebar && emptySlot) return null;
  return (
    <div ref={container} className={sidebar ? 'sticky top-[calc(var(--header-h)+4rem)] hidden w-[160px] shrink-0 lg:block' : 'w-full'}>
      {unit && selected !== emptySlot && (
        <aside aria-label="Advertisement" className={className}>
          <p className="mb-1 text-center text-xs text-slate-500">Advertisement</p>
          <iframe
            key={selected}
            ref={frame}
            className="mx-auto block border-0"
            title={`Advertisement (${slot})`}
            width={unit.width}
            height={unit.height}
            loading="lazy"
            sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
            referrerPolicy="origin"
            src={`/api/banner?slot=${selected}`}
          />
        </aside>
      )}
    </div>
  );
}
