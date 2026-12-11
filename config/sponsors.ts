export type SponsorSlotName = 'home' | 'top' | 'bottom' | 'left' | 'right' | 'article' | 'end';

export interface Creative {
  brand: string;
  headline: string;
  description: string;
  action: string;
  theme: 'ocean' | 'violet' | 'forest';
  logo?: string;
  banner?: string;
}

export interface Campaign extends Creative {
  /** Stable reporting ID. Reuse only for placements in the same campaign. */
  id: string;
  slot: SponsorSlotName;
  /** Exact path or a whole section ending in /* */
  path: string;
  url: `https://${string}`;
  startsAt: string;
  endsAt: string;
  enabled: boolean;
}

// First matching active campaign wins. Dates are UTC, end exclusive.
export const campaigns: readonly Campaign[] = [];

export function matchesPlacement(c: Campaign, slot: SponsorSlotName, path: string) {
  if (!c.enabled || c.slot !== slot) return false;
  if (!c.path.endsWith('/*')) return c.path === path;
  const section = c.path.slice(0, -2);
  return path === section || path.startsWith(section + '/');
}

export function activeCampaign(list: readonly Campaign[], now: number) {
  return list.find(c => c.enabled && Date.parse(c.startsAt) <= now && now < Date.parse(c.endsAt)
    && /^[a-z0-9][a-z0-9_-]{0,63}$/.test(c.id ?? '')
    && c.url.startsWith('https://') && URL.canParse(c.url)
    && [c.brand, c.headline, c.description, c.action].every(value => value.trim()));
}
