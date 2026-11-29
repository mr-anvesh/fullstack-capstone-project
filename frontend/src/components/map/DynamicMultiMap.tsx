'use client';

import dynamic from 'next/dynamic';
import type { ListingCard } from '@/types';

const MultiListingMap = dynamic(() => import('./MultiListingMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[calc(100vh-220px)] min-h-[500px] rounded-[16px] bg-surface-strong animate-pulse flex items-center justify-center text-muted text-sm">
      Loading interactive map...
    </div>
  ),
});

interface DynamicMultiMapProps {
  listings: ListingCard[];
}

export default function DynamicMultiMap(props: DynamicMultiMapProps) {
  return <MultiListingMap {...props} />;
}
