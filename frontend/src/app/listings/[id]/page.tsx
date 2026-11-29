import { Suspense } from 'react';
import Header from '@/components/navigation/Header';
import ListingDetailClient from '@/components/listing/ListingDetailClient';
import { getListing } from '@/lib/api';

export default async function ListingDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ check_in?: string; check_out?: string; guests?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  let listing = null;
  try {
    listing = await getListing(id);
  } catch {}

  return (
    <div className="min-h-screen bg-canvas">
      <Suspense><Header /></Suspense>
      <ListingDetailClient
        initialListing={listing}
        listingId={id}
        initialCheckIn={sp.check_in || ''}
        initialCheckOut={sp.check_out || ''}
        initialGuests={Number(sp.guests) || 1}
      />
    </div>
  );
}
