const provider = process.env.NEXT_PUBLIC_AD_PROVIDER ?? 'adsterra';
const enabled = process.env.NEXT_PUBLIC_ADS_ENABLED !== 'false';

function banner(key: string, width: number, height: number) {
  return `<script>
  atOptions = { key: '${key}', format: 'iframe', height: ${height}, width: ${width}, params: {} };
</script>
<script data-cfasync="false" src="https://bauval.org/22/${key}"></script>`;
}

// Allow the publisher to pause Adsterra while reviewing placement settings.
export const adsterraEnabled =
  enabled && provider === 'adsterra' &&
  process.env.NEXT_PUBLIC_ADSTERRA_MAINSTREAM_CONFIRMED !== 'false';

function placement(html: string | undefined, width: number, height: number) {
  if (!adsterraEnabled || !html) return null;
  const key = html.match(/['"]?key['"]?\s*:\s*['"]([a-z0-9]+)['"]/i)?.[1];
  const dimension = (name: string) =>
    Number(html.match(new RegExp(`['"]?${name}['"]?\\s*:\\s*(\\d+)`, 'i'))?.[1]);
  if (!key || !/<script\b/i.test(html) || dimension('width') !== width ||
      dimension('height') !== height) return null;
  return { key, html, width, height };
}

const bottom = banner('f921298f1b34a0e3efad943f2d362e1a', 300, 250);
const mobile = banner('9639992afcaa7c8c72b7132306a44275', 320, 50);
const tablet = banner('d4dc64400dc39ffe236e95b8e169e03c', 468, 60);
const desktop = banner('d16da434e2ce2ef0e10568a11b62d7d3', 728, 90);
const left = banner('bc387175e9eadea3a03a30af523d7693', 160, 600);
const right = banner('b44e09b353a6cffe0e5987d37f3e7408', 160, 600);
// Legacy dashboard IDs cannot be rendered as HTML. Use the bundled code.
function override(value: string | undefined) {
  const html = value?.trim();
  return html && !/^\d+$/.test(html) ? html : undefined;
}

const rightOverride = override(process.env.NEXT_PUBLIC_ADSTERRA_RIGHT);

export const placements = {
  top: placement(override(process.env.NEXT_PUBLIC_ADSTERRA_TOP) || mobile, 320, 50),
  tablet: placement(override(process.env.NEXT_PUBLIC_ADSTERRA_TABLET) || tablet, 468, 60),
  desktop: placement(override(process.env.NEXT_PUBLIC_ADSTERRA_DESKTOP) || desktop, 728, 90),
  left: placement(override(process.env.NEXT_PUBLIC_ADSTERRA_LEFT) || left, 160, 600),
  right: placement(rightOverride || right, 160, 600) ?? placement(rightOverride, 160, 300),
  bottom: placement(bottom, 300, 250),
  article: placement(override(process.env.NEXT_PUBLIC_ADSTERRA_ARTICLE), 300, 250),
  end: placement(override(process.env.NEXT_PUBLIC_ADSTERRA_END) || bottom, 300, 250),
};

export type Placement = keyof typeof placements;

// A placement key may appear only once per page.
for (const group of [['bottom', 'top', 'tablet', 'desktop', 'left', 'right'], ['end', 'article']] as const) {
  const used = new Set<string>();
  for (const slot of group) {
    const unit = placements[slot];
    if (!unit) continue;
    if (used.has(unit.key)) placements[slot] = null;
    used.add(unit.key);
  }
}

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
  const candidates: Placement[] = ['desktop', 'tablet', 'top'];
  // Blog articles can use the horizontal units on pages without a studio header.
  const choices = slot === 'top' || (slot === 'article' && !placements.article)
    ? candidates
    : [slot];
  return choices.find((name) => {
    const unit = placements[name];
    return unit && unit.width <= available &&
      (slot !== 'article' || unit.key !== placements.end?.key);
  });
}
