import { describe, expect, it } from 'vitest';
import { publicCampaign, validateBooking, type Booking } from './bookings';
import { POST } from '@/app/api/admin/sponsors/route';

const base = 'https://test.supabase.co/storage/v1/object/public/sponsor-art/';
const booking: Booking = {
  id: 'abc-1',
  enabled: true,
  brand: 'Test',
  theme: 'ocean',
  headline: 'Title',
  description: 'Example',
  action: 'Explore',
  slot: 'bottom',
  path: '/image/*',
  url: 'https://example.org',
  startsAt: '2027-01-01T00:00:00Z',
  endsAt: '2027-02-01T00:00:00Z',
  amount: '300.00',
  currency: 'USD',
  payment: 'Pending',
  reference: 'INV-001',
};
describe('sponsor manager', () => {
  it('allows a valid booking and strips all private fields', () => {
    expect(validateBooking(booking, base)).toBeUndefined();
    const data = publicCampaign({ ...booking, ...{ privateNote: 'hidden' } });
    for (const key of [
      'amount',
      'currency',
      'payment',
      'reference',
      'privateNote',
    ])
      expect(data).not.toHaveProperty(key);
  });
  it('rejects untrusted uploads, destinations and mismatched targets', () => {
    for (const changes of [
      { logo: 'https://other.example/icon.svg' },
      { banner: base + '../unsafe.png' },
      { slot: 'home' },
      { url: 'javascript:alert(1)' },
      { path: '/admin/*' },
      { startsAt: booking.endsAt },
      { slot: 'article' },
    ]) {
      expect(
        validateBooking({ ...booking, ...changes } as Booking, base),
      ).toBeTruthy();
    }
  });
  it('denies unauthenticated operations', async () => {
    for (const action of ['list', 'upload', 'save', 'report', 'delete']) {
      const response = await POST(
        new Request('http://localhost/api/admin/sponsors?action=' + action, {
          method: 'POST',
        }),
      );
      expect(response.status).toBe(401);
    }
  });
});

it('checks the admin ID before storage access and publishes only current, safe fields', async () => {
  const { vi } = await import('vitest');
  vi.resetModules();
  vi.stubEnv('SUPABASE_URL', 'https://test.supabase.co');
  vi.stubEnv('SUPABASE_SECRET_KEY', 'test-secret');
  vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'test-public');
  vi.stubEnv('SPONSOR_ADMIN_USER_ID', 'test-admin');
  let user = 'other-user';
  const data: Booking[] = [];
  const network = vi.fn(async (url: string, init: RequestInit) => {
    if (url.endsWith('/auth/v1/user')) return Response.json({ id: user });
    if (url.includes('/rest/v1/sponsor_bookings')) {
      if (init.method === 'POST')
        data.push(JSON.parse(String(init.body)).booking);
      return Response.json(data.map((booking) => ({ booking })));
    }
    throw Error('Unexpected request');
  });
  vi.stubGlobal('fetch', network);
  try {
    const { POST: admin } = await import('@/app/api/admin/sponsors/route');
    const { GET: feed } = await import('@/app/api/sponsors/route');
    const save = () =>
      admin(
        new Request('https://example.com/api/admin/sponsors?action=save', {
          method: 'POST',
          headers: { Authorization: 'Bearer demo' },
          body: JSON.stringify({
            ...booking,
            startsAt: new Date(Date.now() - 60000).toISOString(),
            endsAt: new Date(Date.now() + 60000).toISOString(),
          }),
        }),
      );
    expect((await save()).status).toBe(401);
    expect(network).toHaveBeenCalledTimes(1);
    user = 'test-admin';
    expect((await save()).status).toBe(200);
    expect(data).toHaveLength(1);
    data.push(
      { ...data[0], enabled: false, id: 'paused' },
      {
        ...data[0],
        id: 'expired',
        endsAt: new Date(Date.now() - 1000).toISOString(),
      },
    );
    const published = await (await feed()).json();
    expect(published).toEqual([publicCampaign(data[0])]);
    expect(JSON.stringify(published)).not.toContain('INV-001');
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.resetModules();
  }
});
