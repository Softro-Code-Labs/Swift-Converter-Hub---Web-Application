import { beforeEach, expect, it, vi } from 'vitest';
import { authorize, bookings, store } from '@/lib/sponsorServer';
import { POST } from './route';

vi.mock('@/lib/sponsorServer', () => ({
  authorize: vi.fn(), bookings: vi.fn(), store: vi.fn(), assetBase: '',
}));

function remove(id = 'preview-1') {
  return POST(new Request('http://localhost/api/admin/sponsors?action=delete', {
    method: 'POST', body: JSON.stringify({ id }),
  }));
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(authorize).mockResolvedValue(true);
});

it('rejects invalid campaign IDs before writing', async () => {
  expect((await remove('*')).status).toBe(400);
  expect(store).not.toHaveBeenCalled();
});

it('deletes only the selected paused row and returns the refreshed list', async () => {
  vi.mocked(store).mockResolvedValue(Response.json([{ id: 'preview-1' }]));
  vi.mocked(bookings).mockResolvedValue([]);
  expect(await (await remove()).json()).toEqual([]);
  const [path, options] = vi.mocked(store).mock.calls[0];
  const query = new URL(path, 'http://localhost').searchParams;
  expect(options?.method).toBe('DELETE');
  expect(query.get('id')).toBe('eq.preview-1');
  expect(query.get('booking->>enabled')).toBe('eq.false');
});

it('reports a conflict if the booking was activated or removed before confirmation', async () => {
  vi.mocked(store).mockResolvedValue(Response.json([]));
  expect((await remove()).status).toBe(409);
});
