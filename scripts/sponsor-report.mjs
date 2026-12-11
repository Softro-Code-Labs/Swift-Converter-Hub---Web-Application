// Run locally with read-only Google Analytics credentials. Never expose the token to Next.js.
const [startDate, endDate, campaign] = process.argv.slice(2);
const { GA4_PROPERTY_ID: property, GA4_ACCESS_TOKEN: token } = process.env;
const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString().startsWith(value);

if (!validDate(startDate) || !validDate(endDate) || startDate > endDate ||
    !/^[a-z0-9][a-z0-9_-]{0,63}$/.test(campaign ?? '')) {
  throw new Error('Usage: node scripts/sponsor-report.mjs YYYY-MM-DD YYYY-MM-DD campaign-id');
}
if (!/^\d+$/.test(property ?? '') || !token) {
  throw new Error('Set GA4_PROPERTY_ID and GA4_ACCESS_TOKEN in your local shell.');
}

const response = await fetch(
  `https://analyticsdata.googleapis.com/v1beta/properties/${property}:runReport`,
  {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      dateRanges: [{ startDate, endDate }],
      dimensions: [{ name: 'itemPromotionCreativeSlot' }],
      metrics: [{ name: 'itemsViewedInPromotion' }, { name: 'itemsClickedInPromotion' }],
      dimensionFilter: { filter: {
        fieldName: 'itemPromotionId',
        stringFilter: { matchType: 'EXACT', value: 'sponsor_' + campaign, caseSensitive: true },
      } },
    }),
  },
);
if (!response.ok) throw new Error('Analytics report request failed: HTTP ' + response.status);
const result = await response.json();
if (!result.rows?.length) throw new Error('No campaign data returned. Check dates, campaign ID and GA4 processing status.');
if (result.metadata?.subjectToThresholding || result.metadata?.samplingMetadatas?.length) {
  console.error('Warning: GA4 may have applied thresholds or sampling.');
}

console.log('Start,End,Campaign,Placement,Viewable impressions,Clicks,CTR (%)');
function write(slot, views, clicks) {
  const ctr = views ? (100 * clicks / views).toFixed(2) : '';
  console.log([startDate, endDate, campaign, slot, views, clicks, ctr].join(','));
}
let views = 0;
let clicks = 0;
for (const row of result.rows) {
  const slot = row.dimensionValues[0].value;
  const [v, c] = row.metricValues.map(metric => Number(metric.value));
  write(/^[a-z]+$/.test(slot) ? slot : 'unknown', v, c);
  views += v;
  clicks += c;
}
write('Total', views, clicks);
