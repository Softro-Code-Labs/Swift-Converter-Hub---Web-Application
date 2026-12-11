import { reportingToken } from '@/lib/ga4Token';
import { assetBase, authorize, bookings, store } from '@/lib/sponsorServer';
import { validateBooking } from '@/lib/bookings';

function fail(error: string, status = 400) {
  return Response.json({ error }, { status });
}

export async function POST(req: Request) {
  try {
    if (!(await authorize(req)))
      return fail('Sign in with the approved administrator account.', 401);
    const action = new URL(req.url).searchParams.get('action');
    if (action === 'upload') {
      const size = Number(req.headers.get('content-length'));
      if (!size || size > 2097152) return fail('Select an image up to 2 MB.');
      const bytes = Buffer.from(await req.arrayBuffer());
      const ext =
        bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a'
          ? 'png'
          : bytes.subarray(0, 3).toString('hex') === 'ffd8ff'
            ? 'jpg'
            : bytes.toString('ascii', 0, 4) === 'RIFF' &&
                bytes.toString('ascii', 8, 12) === 'WEBP'
              ? 'webp'
              : null;
      if (!ext || bytes.length > 2097152) return fail('Use PNG, JPEG or WebP.');
      const filename = crypto.randomUUID() + '.' + ext;
      await store('/storage/v1/object/sponsor-art/' + filename, {
        method: 'POST',
        headers: {
          'Content-Type': ext === 'jpg' ? 'image/jpeg' : 'image/' + ext,
        },
        body: bytes,
      });
      return Response.json({ url: assetBase + filename });
    }
    if (action === 'report') {
      const property = process.env.GA4_PROPERTY_ID;
      let token: string | undefined;
      try {
        token = await reportingToken();
      } catch {
        return fail('Google authentication failed. Check the GA4 service account configuration.', 502);
      }
      if (!property || !/^\d+$/.test(property) || !token)
        return fail(
          'Configure GA4 reporting credentials to view metrics.',
          503,
        );
      const response = await fetch(
        'https://analyticsdata.googleapis.com/v1beta/properties/' +
          property +
          ':runReport',
        {
          method: 'POST',
          headers: {
            Authorization: 'Bearer ' + token,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            dateRanges: [{ startDate: '29daysAgo', endDate: 'today' }],
            dimensions: [{ name: 'itemPromotionId' }],
            metrics: [
              { name: 'itemsViewedInPromotion' },
              { name: 'itemsClickedInPromotion' },
            ],
            dimensionFilter: {
              filter: {
                fieldName: 'itemPromotionId',
                stringFilter: {
                  matchType: 'BEGINS_WITH',
                  value: 'sponsor_',
                  caseSensitive: true,
                },
              },
            },
          }),
        },
      );
      if (!response.ok)
        return fail(
          'Check the Analytics Data API, property ID and Viewer access.',
          502,
        );
      const data = await response.json();
      return Response.json(
        Object.fromEntries(
          (data.rows ?? []).map(
            (r: {
              dimensionValues: { value: string }[];
              metricValues: { value: string }[];
            }) => [
              r.dimensionValues[0].value.slice(8),
              r.metricValues.map((m) => Number(m.value)),
            ],
          ),
        ),
      );
    }
    if (action === 'save') {
      const booking = await req.json();
      const error = validateBooking(booking, assetBase);
      if (error) return fail(error);
      await store('/rest/v1/sponsor_bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates',
        },
        body: JSON.stringify({ id: booking.id, booking }),
      });
    } else if (action === 'delete') {
      const id = (await req.json())?.id;
      if (typeof id !== 'string' || !/^[a-z0-9][a-z0-9_-]{0,63}$/.test(id))
        return fail('Invalid campaign ID.');
      const deleted = await store(
        '/rest/v1/sponsor_bookings?id=eq.' + id + '&booking->>enabled=eq.false&select=id',
        { method: 'DELETE', headers: { Prefer: 'return=representation' } },
      );
      if (!(await deleted.json()).length)
        return fail('Campaign already removed or active. Reload the list and check its status.', 409);
    } else if (action !== 'list') return fail('Unknown operation.');
    return Response.json(await bookings(), {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch {
    return fail(
      'Request failed. Check Supabase configuration and reload before retrying.',
      502,
    );
  }
}
