import type { Booking } from './bookings';

const base = process.env.SUPABASE_URL?.replace(/\/$/, '');
const secret = process.env.SUPABASE_SECRET_KEY;
const admin = process.env.SPONSOR_ADMIN_USER_ID;
const key = process.env.SUPABASE_PUBLISHABLE_KEY;
export const configured = Boolean(base && secret && key && admin);
export const assetBase = base + '/storage/v1/object/public/sponsor-art/';

export async function authorize(request: Request) {
  const auth = request.headers.get('authorization');
  if (!configured || !auth?.startsWith('Bearer ')) return false;
  const res = await fetch(base + '/auth/v1/user', {
    headers: { apikey: key!, Authorization: auth },
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  });
  return res.ok && (await res.json()).id === admin;
}

export async function store(path: string, options: RequestInit = {}) {
  if (!configured) throw new Error('Missing configuration');
  const res = await fetch(base + path, {
    ...options,
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
    headers: {
      apikey: secret!,
      ...(secret!.startsWith('eyJ')
        ? { Authorization: 'Bearer ' + secret }
        : {}),
      ...options.headers,
    },
  });
  if (!res.ok) throw new Error('Sponsor storage unavailable');
  return res;
}

export async function bookings(): Promise<Booking[]> {
  const res = await store(
    '/rest/v1/sponsor_bookings?select=booking&order=created_at.desc',
  );
  return (await res.json()).map((row: { booking: Booking }) => row.booking);
}
