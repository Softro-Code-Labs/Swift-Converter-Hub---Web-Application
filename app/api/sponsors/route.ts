import { bookings, configured, assetBase } from '@/lib/sponsorServer';
import { publicCampaign, validateBooking } from '@/lib/bookings';

export async function GET() {
  try {
    const rows = configured ? await bookings() : [];
    const now = Date.now();
    const live = rows
      .filter(
        (b) =>
          b.enabled &&
          !validateBooking(b, assetBase) &&
          Date.parse(b.startsAt) <= now &&
          now < Date.parse(b.endsAt),
      )
      .map(publicCampaign);
    return Response.json(live, {
      headers: { 'Cache-Control': 'public, max-age=15, s-maxage=30' },
    });
  } catch {
    return Response.json([], { status: 503 });
  }
}
