const provider = process.env.NEXT_PUBLIC_AD_PROVIDER ?? 'adsterra';
const enabled = process.env.NEXT_PUBLIC_ADS_ENABLED !== 'false';

export const adsterraEnabled =
  enabled && provider === 'adsterra' &&
  process.env.NEXT_PUBLIC_ADSTERRA_MAINSTREAM_CONFIRMED !== 'false';

function banner(key: string, width: number, height: number) {
  return { key, width, height, src: `https://bauval.org/22/${key}` };
}

// Only user-supplied Get Code overrides need HTML parsing.
function placement(value: string | undefined, fallback: ReturnType<typeof banner>, legacyHeight?: number) {
  if (!adsterraEnabled) return null;
  const html = value?.trim();
  if (!html || /^\d+$/.test(html)) return fallback;

  const key = html.match(/['"]?key['"]?\s*:\s*['"]([a-z0-9]+)['"]/i)?.[1];
  const src = html.match(/<script\b[^>]*\bsrc=["'](https:\/\/[^"']+)["']/i)?.[1];
  const width = Number(html.match(/['"]?width['"]?\s*:\s*(\d+)/i)?.[1]);
  const height = Number(html.match(/['"]?height['"]?\s*:\s*(\d+)/i)?.[1]);
  if (!key || !src || width !== fallback.width) return null;
  if (height !== fallback.height && height !== legacyHeight) return null;
  return { key, src, width, height };
}

const bottom = banner('f921298f1b34a0e3efad943f2d362e1a', 300, 250);
const mobile = banner('9639992afcaa7c8c72b7132306a44275', 320, 50);
const tablet = banner('d4dc64400dc39ffe236e95b8e169e03c', 468, 60);
const desktop = banner('d16da434e2ce2ef0e10568a11b62d7d3', 728, 90);
const left = banner('bc387175e9eadea3a03a30af523d7693', 160, 600);
const right = banner('b44e09b353a6cffe0e5987d37f3e7408', 160, 600);
const article = process.env.NEXT_PUBLIC_ADSTERRA_ARTICLE?.trim();

export const placements = {
  top: placement(process.env.NEXT_PUBLIC_ADSTERRA_TOP, mobile),
  tablet: placement(process.env.NEXT_PUBLIC_ADSTERRA_TABLET, tablet),
  desktop: placement(process.env.NEXT_PUBLIC_ADSTERRA_DESKTOP, desktop),
  left: placement(process.env.NEXT_PUBLIC_ADSTERRA_LEFT, left),
  right: placement(process.env.NEXT_PUBLIC_ADSTERRA_RIGHT, right, 300),
  bottom: adsterraEnabled ? bottom : null,
  article: article && !/^\d+$/.test(article) ? placement(article, bottom) : null,
  end: placement(process.env.NEXT_PUBLIC_ADSTERRA_END, bottom),
};

export type Placement = keyof typeof placements;

export const ADSENSE = {
  PUBLISHER_ID: 'ca-pub-5253953210780850',
  SLOTS: {
    TOP: '5564225975',
    LEFT: '1085924913',
    RIGHT: '9067185857',
    BOTTOM: '5372654282',
    /** Blog posts: in-article (fluid) unit, mid-article. AdSense: Swift_Blog_InArticle. */
    BLOG_IN_ARTICLE: '6027808485',
    /** Blog posts: responsive display unit, end of article. AdSense: Swift_Blog_End. */
    BLOG_END: '1134574458',
  },
  ADS_ENABLED: enabled && provider === 'adsense',
} as const;

export function fittingSlot(slot: Placement, available: number) {
  const horizontal = slot === 'top' || (slot === 'article' && !placements.article);
  const choices: Placement[] = horizontal ? ['desktop', 'tablet', 'top'] : [slot];
  return choices.find((name) => {
    const unit = placements[name];
    return unit && unit.width <= available;
  });
}
