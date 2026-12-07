const provider = process.env.NEXT_PUBLIC_AD_PROVIDER ?? 'adsterra';
const enabled = process.env.NEXT_PUBLIC_ADS_ENABLED !== 'false';

// Public Adsterra placement 32712586. Only render inside the sandboxed frame.
const bannerKey = 'f921298f1b34a0e3efad943f2d362e1a';
const defaultBanner = `<script>
  atOptions = {
    'key': '${bannerKey}',
    'format': 'iframe',
    'height': 250,
    'width': 300,
    'params': {}
  };
</script>
<script data-cfasync="false" src="https://bauval.org/22/${bannerKey}"></script>`;

// The dashboard ID identifies this placement, but is not executable ad HTML.
const override = process.env.NEXT_PUBLIC_ADSTERRA_300X250?.trim();
const bannerHtml = !override || override === '32712586'
  ? defaultBanner
  : /<script\b/i.test(override) ? override : undefined;

export const adsterraBanner =
  enabled && provider === 'adsterra'
    ? bannerHtml
    : undefined;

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
