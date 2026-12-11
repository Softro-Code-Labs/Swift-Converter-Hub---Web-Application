import { describe, expect, it } from 'vitest';
import { activeCampaign, matchesPlacement, type Campaign } from './sponsors';

const sample: Campaign = {
  id: 'test-01',
  enabled: true, slot: 'bottom', path: '/image/*', theme: 'ocean',
  startsAt: '2027-01-01T00:00:00Z', endsAt: '2027-02-01T00:00:00Z',
  brand: 'Example', headline: 'Title', description: 'Details',
  action: 'Explore', url: 'https://example.com',
};
const start = Date.parse(sample.startsAt);
const end = Date.parse(sample.endsAt);

describe('Direct sponsorships', () => {
  it('targets only the selected slot and section', () => {
    expect(matchesPlacement(sample, 'bottom', '/image')).toBe(true);
    expect(matchesPlacement(sample, 'bottom', '/image/convert/jpg-to-png')).toBe(true);
    expect(matchesPlacement(sample, 'top', '/image/convert')).toBe(false);
    expect(matchesPlacement(sample, 'bottom', '/images/convert')).toBe(false);
    expect(matchesPlacement({ ...sample, path: '/' }, 'bottom', '/image')).toBe(false);
  });

  it('starts inclusively and expires exactly at the end', () => {
    expect(activeCampaign([sample], start - 1)).toBeUndefined();
    expect(activeCampaign([sample], start)).toBe(sample);
    expect(activeCampaign([sample], end - 1)).toBe(sample);
    expect(activeCampaign([sample], end)).toBeUndefined();
  });

  it('falls back for missing, disabled, or invalid campaigns', () => {
    expect(activeCampaign([], start)).toBeUndefined();
    expect(activeCampaign([
      { ...sample, enabled: false }, { ...sample, endsAt: 'invalid' },
      { ...sample, url: 'https://' }, { ...sample, headline: ' ' },
    ], start)).toBeUndefined();
  });

  it('uses the first valid campaign in configuration order', () => {
    expect(activeCampaign([{ ...sample, enabled: false }, sample, { ...sample }], start)).toBe(sample);
  });
});
