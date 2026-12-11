import { configured } from '@/lib/sponsorServer';
import Manager from './Manager';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Sponsor manager',
  robots: { index: false, follow: false },
};

export default function Page() {
  const preview = !configured && process.env.NODE_ENV === 'development';
  if (!configured && !preview)
    return <main className="p-12">Sponsor management is unavailable.</main>;
  return (
    <Manager
      preview={preview}
      base={process.env.SUPABASE_URL ?? ''}
      publishable={process.env.SUPABASE_PUBLISHABLE_KEY ?? ''}
    />
  );
}
