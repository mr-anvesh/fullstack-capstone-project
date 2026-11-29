'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import type { ListingCard } from '@/types';
import { formatPrice } from '@/lib/currency';

interface MultiListingMapProps {
  listings: ListingCard[];
}

function MultiMapInner({ listings }: MultiListingMapProps) {
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const L = require('leaflet');
    delete (L.Icon.Default.prototype as { _getIconUrl?: unknown })._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
      iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
      shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    });
  }, []);

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { MapContainer, TileLayer, Marker, Popup } =
    require('react-leaflet') as typeof import('react-leaflet');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const L = require('leaflet');

  const validListings = listings.filter((l) => typeof l.latitude === 'number' && typeof l.longitude === 'number');

  // Center on first listing or default to center of India
  const centerLat = validListings[0]?.latitude || 20.5937;
  const centerLng = validListings[0]?.longitude || 78.9629;

  return (
    <MapContainer
      center={[centerLat, centerLng]}
      zoom={validListings.length === 1 ? 12 : 5}
      className="w-full h-full rounded-[16px]"
      scrollWheelZoom={true}
      zoomControl={true}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      />
      {validListings.map((l) => {
        const priceLabel = formatPrice(l.price_per_night);
        const icon = L.divIcon({
          className: '',
          html: `<div style="
            background: #ffffff;
            color: #222222;
            font-weight: 700;
            font-size: 13px;
            padding: 4px 9px;
            border-radius: 20px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.25);
            border: 1px solid #dddddd;
            white-space: nowrap;
            transform: translate(-50%, -50%);
            display: inline-block;
            cursor: pointer;
          ">${priceLabel}</div>`,
          iconSize: [60, 26],
          iconAnchor: [30, 13],
        });

        const imgUrl = l.images?.[0]?.image_url || 'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=400&q=80';

        return (
          <Marker key={l.id} position={[l.latitude!, l.longitude!]} icon={icon}>
            <Popup className="listing-popup">
              <div className="w-56 p-1">
                <Link href={`/listings/${l.id}`} className="block group">
                  <div className="w-full h-32 rounded-[10px] overflow-hidden mb-2 bg-[#f0f0f0]">
                    <img src={imgUrl} alt={l.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                  </div>
                  <p className="text-xs font-semibold text-ink line-clamp-1 group-hover:underline">{l.title}</p>
                  <p className="text-xs text-muted mb-1">{l.location}</p>
                  <p className="text-xs font-bold text-ink">
                    <span>{formatPrice(l.price_per_night)}</span> <span className="font-normal text-muted">night</span>
                  </p>
                </Link>
              </div>
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}

export default function MultiListingMap(props: MultiListingMapProps) {
  return (
    <div className="w-full h-[calc(100vh-220px)] min-h-[500px] rounded-[16px] overflow-hidden border border-hairline shadow-md relative z-10">
      <MultiMapInner {...props} />
    </div>
  );
}
