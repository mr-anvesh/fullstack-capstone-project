'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, Star, Home, Heart, Share2 } from 'lucide-react';
import ReservationCard from '@/components/booking/ReservationCard';
import MobileReserveDrawer from '@/components/booking/MobileReserveDrawer';
import MobileImageCarousel from '@/components/listing/MobileImageCarousel';
import DynamicMap from '@/components/map/DynamicMap';
import ContactHostButton from '@/components/chat/ContactHostButton';
import ReviewModal from '@/components/reviews/ReviewModal';
import { getListing, getReviews, getWishlist, addToWishlist, removeFromWishlist } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import { useAuth } from '@/contexts/AuthContext';
import type { ListingDetail, Review } from '@/types';

const PLACEHOLDER_IMAGES = [
  'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=800&q=80',
  'https://images.unsplash.com/photo-1582268611958-ebfd161ef9cf?w=800&q=80',
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&q=80',
  'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800&q=80',
  'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800&q=80',
];

function getImg(url: string | undefined, fallbackIndex: number) {
  return url || PLACEHOLDER_IMAGES[Math.abs(fallbackIndex) % PLACEHOLDER_IMAGES.length];
}

interface ListingDetailClientProps {
  initialListing: ListingDetail | null;
  listingId: string;
  initialCheckIn?: string;
  initialCheckOut?: string;
  initialGuests?: number;
}

export default function ListingDetailClient({
  initialListing,
  listingId,
  initialCheckIn = '',
  initialCheckOut = '',
  initialGuests = 1,
}: ListingDetailClientProps) {
  const { showToast } = useToast();
  const { currentUser } = useAuth();
  const [listing, setListing] = useState<ListingDetail | null>(initialListing);
  const [loading, setLoading] = useState(!initialListing);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);

  // Fetch listing client-side if SSR didn't resolve it
  useEffect(() => {
    if (!listing) {
      setLoading(true);
      getListing(listingId)
        .then(setListing)
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [listingId, listing]);

  // Load reviews
  const loadReviews = () => {
    getReviews(listingId).then(setReviews).catch(() => {});
  };

  useEffect(() => {
    loadReviews();
    const handleReviewCreated = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.listingId === listingId) {
        loadReviews();
      }
    };
    window.addEventListener('review-created', handleReviewCreated);
    return () => window.removeEventListener('review-created', handleReviewCreated);
  }, [listingId]);

  // Check wishlist state
  useEffect(() => {
    getWishlist()
      .then((items) => setIsWishlisted(items.some((w) => w.listing_id === listingId)))
      .catch(() => {});

    const handleWishlistUpdated = () => {
      getWishlist()
        .then((items) => setIsWishlisted(items.some((w) => w.listing_id === listingId)))
        .catch(() => {});
    };
    window.addEventListener('wishlist-updated', handleWishlistUpdated);
    return () => window.removeEventListener('wishlist-updated', handleWishlistUpdated);
  }, [listingId]);

  const toggleWishlist = async () => {
    if (!currentUser) {
      showToast('Please sign in to save listings', 'error');
      return;
    }
    try {
      if (isWishlisted) {
        await removeFromWishlist(listingId);
        setIsWishlisted(false);
        showToast('Removed from wishlist');
      } else {
        await addToWishlist(listingId);
        setIsWishlisted(true);
        showToast('Saved to wishlist', 'success');
      }
    } catch {
      showToast('Failed to update wishlist', 'error');
    }
  };

  const handleShare = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      showToast('Link copied to clipboard!', 'success');
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1280px] mx-auto px-6 py-16 text-center">
        <div className="w-8 h-8 border-2 border-hairline border-t-primary rounded-full animate-spin mx-auto mb-4" />
        <p className="text-muted text-sm">Loading listing details...</p>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="max-w-[1440px] mx-auto px-6 py-16 text-center">
        <h1 className="text-2xl font-semibold text-ink mb-2">Listing not found</h1>
        <p className="text-muted text-sm mb-6">The listing you are looking for may have been removed or is unavailable.</p>
        <Link href="/" className="inline-flex items-center gap-1.5 bg-primary text-white font-semibold rounded-[8px] px-6 py-3 text-sm hover:bg-primary-active transition-colors">
          <ArrowLeft size={16} /> Back to explore
        </Link>
      </div>
    );
  }

  const images = listing.images?.length > 0 ? listing.images : [];
  const mainImg = getImg(images[0]?.image_url, 0);
  const gridImgs = [1, 2, 3, 4].map((i) => getImg(images[i]?.image_url, i));

  // Compute rating display dynamically
  const displayRating = reviews.length > 0
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(2)
    : listing.rating.toFixed(2);
  const displayReviewCount = reviews.length > 0 ? reviews.length : listing.review_count;

  return (
    <main className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 pb-28 lg:pb-6">
      {/* Top bar: Back + Share & Save */}
      <div className="flex items-center justify-between gap-4 mb-4">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-ink hover:underline">
          <ArrowLeft size={16} /> Back to listings
        </Link>
        <div className="flex items-center gap-3">
          <button
            onClick={handleShare}
            className="flex items-center gap-1.5 text-sm font-semibold text-ink hover:bg-surface-soft px-3 py-1.5 rounded-[8px] transition-colors underline"
          >
            <Share2 size={16} /> Share
          </button>
          <button
            onClick={toggleWishlist}
            className="flex items-center gap-1.5 text-sm font-semibold text-ink hover:bg-surface-soft px-3 py-1.5 rounded-[8px] transition-colors underline"
          >
            <Heart
              size={16}
              className={isWishlisted ? 'fill-[#ff385c] text-[#ff385c]' : 'text-ink'}
            />
            {isWishlisted ? 'Saved' : 'Save'}
          </button>
        </div>
      </div>

      {/* Title */}
      <h1 className="text-[26px] font-semibold text-ink mb-2">{listing.title}</h1>
      <div className="flex items-center gap-2 text-sm mb-6 flex-wrap">
        <div className="flex items-center gap-1">
          <Star size={14} className="fill-ink text-ink" />
          <span className="font-semibold text-ink">{displayRating}</span>
          <span className="text-ink">·</span>
          <a href="#reviews-section" className="underline text-ink cursor-pointer font-medium">
            {displayReviewCount} review{displayReviewCount !== 1 ? 's' : ''}
          </a>
        </div>
        <span className="text-ink">·</span>
        <span className="underline text-ink cursor-pointer font-medium">{listing.location}</span>
      </div>

      {/* Photos — swipeable carousel on mobile, 4-col grid on md+ */}
      <div className="mb-8">
        <div className="md:hidden">
          <MobileImageCarousel
            images={[mainImg, ...gridImgs]}
            title={listing.title}
          />
        </div>
        <div className="hidden md:grid grid-cols-4 grid-rows-2 gap-2 h-[420px] rounded-[16px] overflow-hidden">
          <div className="col-span-2 row-span-2 overflow-hidden">
            <img src={mainImg} alt={listing.title} className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-300" />
          </div>
          {gridImgs.map((img, i) => (
            <div key={i} className="overflow-hidden">
              <img src={img} alt="" className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-300" />
            </div>
          ))}
        </div>
      </div>

      {/* Body: stacks on mobile, side-by-side on lg+ */}
      <div className="flex flex-col lg:flex-row gap-12">
        {/* Left col */}
        <div className="flex-1 min-w-0">
          {/* Host + meta */}
          <div className="flex items-center justify-between pb-6 border-b border-hairline-soft">
            <div>
              <h2 className="text-[20px] font-semibold text-ink">
                {listing.property_type} hosted by {listing.host?.name || 'Verified Host'}
              </h2>
              <p className="text-muted text-sm mt-1">
                {listing.max_guests} guests · {listing.bedrooms} bedroom{listing.bedrooms !== 1 ? 's' : ''} · {listing.beds} bed{listing.beds !== 1 ? 's' : ''} · {listing.bathrooms} bath{listing.bathrooms !== 1 ? 's' : ''}
              </p>
              <div className="mt-3">
                <ContactHostButton listingId={listing.id} hostId={listing.host_id} />
              </div>
            </div>
            <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center text-white font-semibold text-lg overflow-hidden shrink-0 shadow-sm">
              {listing.host?.avatar_url ? (
                <img src={listing.host.avatar_url} alt="" className="w-full h-full object-cover" />
              ) : (
                listing.host?.name?.[0]?.toUpperCase() || 'H'
              )}
            </div>
          </div>

          {/* Quick stats */}
          <div className="py-6 border-b border-hairline-soft grid grid-cols-1 gap-4">
            <div className="flex items-start gap-4">
              <Home size={24} className="text-ink shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-ink">Entire {listing.property_type.toLowerCase()}</p>
                <p className="text-sm text-muted">You&apos;ll have the place to yourself</p>
              </div>
            </div>
          </div>

          {/* Description */}
          {listing.description && (
            <div className="py-6 border-b border-hairline-soft">
              <h3 className="text-[19px] font-semibold text-ink mb-3">About this place</h3>
              <p className="text-body-text text-base leading-relaxed">{listing.description}</p>
            </div>
          )}

          {/* Amenities */}
          {listing.amenities?.length > 0 && (
            <div className="py-6 border-b border-hairline-soft">
              <h3 className="text-[21px] font-semibold text-ink mb-4">What this place offers</h3>
              <div className="grid grid-cols-2 gap-y-3">
                {listing.amenities.map((a: { id: number; name: string }) => (
                  <div key={a.id} className="flex items-center gap-3 text-sm text-ink">
                    <span className="text-primary font-bold">✓</span>
                    <span>{a.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Map */}
          <div className="py-6 border-b border-hairline-soft">
            <h3 className="text-[21px] font-semibold text-ink mb-2">Where you&apos;ll be</h3>
            <p className="text-sm text-muted mb-4">{listing.location}</p>
            <DynamicMap
              latitude={listing.latitude}
              longitude={listing.longitude}
              title={listing.title}
            />
          </div>

          {/* Reviews Section */}
          <div id="reviews-section" className="py-6">
            <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
              <div className="flex items-center gap-2.5">
                <Star size={22} className="fill-ink text-ink" />
                <h3 className="text-[22px] font-semibold text-ink">
                  {displayRating} · {displayReviewCount} review{displayReviewCount !== 1 ? 's' : ''}
                </h3>
              </div>
              <button
                onClick={() => {
                  if (!currentUser) {
                    showToast('Please sign in to write a review', 'error');
                    return;
                  }
                  setShowReviewModal(true);
                }}
                className="border border-ink hover:bg-surface-soft text-ink font-semibold rounded-[8px] px-4 py-2 text-sm transition-colors"
              >
                Write a review
              </button>
            </div>

            {reviews.length === 0 ? (
              <div className="p-8 border border-hairline-soft rounded-[14px] text-center bg-surface-soft/50">
                <Star size={32} className="text-muted/40 mx-auto mb-2" />
                <p className="text-sm font-semibold text-ink">No reviews yet</p>
                <p className="text-xs text-muted mt-1">Be the first guest to share your experience!</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {reviews.map((review) => (
                  <div key={review.id} className="border border-hairline-soft rounded-[12px] p-4 bg-canvas">
                    <div className="flex items-center gap-3 mb-2.5">
                      <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center text-white text-xs font-semibold overflow-hidden shrink-0">
                        {review.user_avatar ? (
                          <img src={review.user_avatar} alt="" className="w-full h-full object-cover" />
                        ) : (
                          review.user_name?.[0]?.toUpperCase() || 'G'
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-ink truncate">{review.user_name}</p>
                        <p className="text-xs text-muted">
                          {new Date(review.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Star size={12} className="fill-[#ff385c] text-[#ff385c]" />
                        <span className="text-xs font-bold text-ink">{review.rating}</span>
                      </div>
                    </div>
                    <p className="text-sm text-body-text leading-relaxed">{review.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right col — sticky reservation */}
        <div className="w-[360px] shrink-0 hidden lg:block">
          <div className="sticky top-24">
            <ReservationCard
              listingId={listing.id}
              pricePerNight={listing.price_per_night}
              rating={Number(displayRating)}
              reviewCount={displayReviewCount}
              maxGuests={listing.max_guests}
              initialCheckIn={initialCheckIn}
              initialCheckOut={initialCheckOut}
              initialGuests={initialGuests}
            />
          </div>
        </div>
      </div>

      {/* Mobile reserve drawer */}
      <MobileReserveDrawer
        listingId={listing.id}
        pricePerNight={listing.price_per_night}
        rating={Number(displayRating)}
        reviewCount={displayReviewCount}
        maxGuests={listing.max_guests}
        initialCheckIn={initialCheckIn}
        initialCheckOut={initialCheckOut}
        initialGuests={initialGuests}
      />

      {/* Review Modal */}
      {showReviewModal && (
        <ReviewModal
          listingId={listing.id}
          listingTitle={listing.title}
          onClose={() => setShowReviewModal(false)}
          onSubmitted={() => {
            loadReviews();
            setShowReviewModal(false);
          }}
        />
      )}
    </main>
  );
}
