import type { Campaign } from '@/config/sponsors';

export type Booking = Campaign & {
  payment: 'Pending' | 'Paid' | 'Refunded';
  amount: string;
  currency: string;
  reference: string;
};

export const slots = {
  home: 'Homepage',
  top: 'Above tool',
  bottom: 'Below tool',
  left: 'Left sidebar',
  right: 'Right sidebar',
  article: 'Inside guide',
  end: 'End of guide',
};

export function validateBooking(b: Booking, assetBase: string) {
  if (
    !b ||
    typeof b.slot !== 'string' ||
    !Object.hasOwn(slots, b.slot) ||
    typeof b.enabled !== 'boolean' ||
    !['forest', 'ocean', 'violet'].includes(b.theme) ||
    !/^[a-z0-9][a-z0-9_-]{0,63}$/.test(b.id)
  )
    return 'Check the campaign ID, theme and placement.';
  if (
    ![
      b.id,
      b.brand,
      b.headline,
      b.description,
      b.action,
      b.url,
      b.path,
      b.startsAt,
      b.endsAt,
    ].every((v) => typeof v === 'string' && v.trim()) ||
    b.brand.length > 60 ||
    b.headline.length > 90 ||
    b.description.length > 200 ||
    b.action.length > 36 ||
    b.url.length > 2048 ||
    !/^https:\/\//.test(b.url) ||
    !URL.canParse(b.url) ||
    new URL(b.url).username ||
    new URL(b.url).password
  )
    return 'Enter the creative details and a valid HTTPS destination.';
  if (
    !(Date.parse(b.startsAt) < Date.parse(b.endsAt)) ||
    ![b.startsAt, b.endsAt].every((v) => v.endsWith('Z'))
  )
    return 'Choose a start before the end in UTC.';
  const valid =
    b.slot === 'home'
      ? b.path === '/'
      : ['article', 'end'].includes(b.slot)
        ? /^\/blog\/(?:[\w-]+\/)*(?:[\w-]+|\*)$/.test(b.path)
        : /^\/(image|file|audio|video|data|character)(?:\/[\w-]+)*(?:\/\*)?$/.test(
            b.path,
          ) &&
          (b.slot === 'bottom' || b.path.split('/').length > 2);
  if (b.path.length > 250 || !valid)
    return 'Use a matching studio, tool or blog path for this placement.';
  if (
    !['Pending', 'Paid', 'Refunded'].includes(b.payment) ||
    typeof b.reference !== 'string' ||
    b.reference.length > 100 ||
    typeof b.amount !== 'string' ||
    !/^(?:\d{1,9}(?:\.\d{1,2})?)?$/.test(b.amount) ||
    typeof b.currency !== 'string' ||
    !/^[A-Z]{3}$/.test(b.currency)
  )
    return 'Check the payment details.';
  for (const url of [b.logo, b.banner]) {
    if (
      url !== undefined &&
      (typeof url !== 'string' ||
        !url.startsWith(assetBase) ||
        !/^[a-f0-9-]{36}\.(png|jpg|webp)$/.test(url.slice(assetBase.length)))
    )
      return 'Upload a valid image.';
  }
}

export function publicCampaign(b: Booking): Campaign {
  const {
    id,
    brand,
    headline,
    description,
    action,
    url,
    path,
    startsAt,
    endsAt,
    slot,
    theme,
    enabled,
    logo,
    banner,
  } = b;
  return {
    id,
    brand,
    headline,
    description,
    action,
    url,
    path,
    startsAt,
    endsAt,
    slot,
    theme,
    enabled,
    logo,
    banner,
  };
}
