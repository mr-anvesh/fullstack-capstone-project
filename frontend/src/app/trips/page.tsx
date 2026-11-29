'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { Calendar, MapPin, Users, XCircle, Star, FileText, X } from 'lucide-react';
import Header from '@/components/navigation/Header';
import ReviewModal from '@/components/reviews/ReviewModal';
import { getMyBookings, cancelBooking } from '@/lib/api';
import { formatPrice } from '@/lib/currency';
import { useToast } from '@/contexts/ToastContext';
import type { BookingWithListing, BookingStatus } from '@/types';

const STATUS_STYLES: Record<BookingStatus, string> = {
  CONFIRMED: 'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300',
  PENDING: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-300',
  CANCELLED: 'bg-surface-strong text-muted',
  COMPLETED: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
};

const PLACEHOLDER = 'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=400&q=80';

export default function TripsPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<BookingWithListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'UPCOMING' | 'PAST' | 'CANCELLED'>('ALL');
  const [selectedBooking, setSelectedBooking] = useState<BookingWithListing | null>(null);
  const [reviewBooking, setReviewBooking] = useState<BookingWithListing | null>(null);

  useEffect(() => {
    getMyBookings()
      .then(setBookings)
      .catch(() => showToast('Failed to load trips', 'error'))
      .finally(() => setLoading(false));
  }, []);

  const handleCancel = async (id: string) => {
    if (!confirm('Cancel this booking? This will free the dates.')) return;
    setCancelling(id);
    try {
      const updated = await cancelBooking(id);
      setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status: updated.status } : b)));
      showToast('Booking cancelled', 'success');
    } catch {
      showToast('Failed to cancel booking', 'error');
    } finally {
      setCancelling(null);
    }
  };

  const now = new Date();
  const filteredBookings = bookings.filter((b) => {
    if (activeFilter === 'ALL') return true;
    if (activeFilter === 'CANCELLED') return b.status === 'CANCELLED';
    if (activeFilter === 'UPCOMING') {
      return b.status === 'CONFIRMED' && new Date(b.check_out) >= now;
    }
    if (activeFilter === 'PAST') {
      return b.status === 'COMPLETED' || (b.status === 'CONFIRMED' && new Date(b.check_out) < now);
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-canvas">
      <Suspense><Header /></Suspense>
      <main className="max-w-[1280px] mx-auto px-6 py-10">
        <h1 className="text-[28px] font-bold text-ink mb-2">Trips</h1>
        <p className="text-muted text-sm mb-6">Manage your upcoming stays and travel history</p>

        {/* Filter tabs */}
        <div className="flex gap-2 sm:gap-4 border-b border-hairline-soft mb-8 overflow-x-auto pb-2">
          {(['ALL', 'UPCOMING', 'PAST', 'CANCELLED'] as const).map((filter) => {
            const count = bookings.filter((b) => {
              if (filter === 'ALL') return true;
              if (filter === 'CANCELLED') return b.status === 'CANCELLED';
              if (filter === 'UPCOMING') return b.status === 'CONFIRMED' && new Date(b.check_out) >= now;
              if (filter === 'PAST') return b.status === 'COMPLETED' || (b.status === 'CONFIRMED' && new Date(b.check_out) < now);
              return true;
            }).length;

            return (
              <button
                key={filter}
                onClick={() => setActiveFilter(filter)}
                className={`pb-2 px-1 text-sm font-semibold capitalize border-b-2 transition-colors whitespace-nowrap ${
                  activeFilter === filter
                    ? 'border-ink text-ink'
                    : 'border-transparent text-muted hover:text-ink'
                }`}
              >
                {filter.toLowerCase()} ({count})
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-36 bg-surface-strong animate-pulse rounded-[14px]" />
            ))}
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="text-center py-24">
            <div className="text-5xl mb-4">🧳</div>
            <h2 className="text-xl font-semibold text-ink mb-2">No {activeFilter !== 'ALL' ? activeFilter.toLowerCase() : ''} trips found</h2>
            <p className="text-muted text-sm mb-6">Time to start planning your next adventure</p>
            <Link href="/" className="bg-primary text-white font-semibold rounded-[8px] px-6 py-3 text-sm hover:bg-primary-active transition-colors">
              Start exploring
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredBookings.map((b) => (
              <div key={b.id} className="flex flex-col sm:flex-row gap-5 border border-hairline rounded-[14px] overflow-hidden hover:shadow-md transition-shadow p-3 sm:p-0">
                <div className="w-full sm:w-48 h-40 sm:h-auto shrink-0 bg-surface-strong rounded-[10px] sm:rounded-none overflow-hidden">
                  <img
                    src={b.listing_image || PLACEHOLDER}
                    alt={b.listing_title}
                    className="w-full h-full object-cover"
                    onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER; }}
                  />
                </div>
                <div className="flex-1 py-2 sm:py-4 sm:pr-4 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link href={`/listings/${b.listing_id}`} className="text-base font-semibold text-ink hover:underline truncate block">
                          {b.listing_title}
                        </Link>
                        <div className="flex items-center gap-1 text-xs text-muted mt-0.5">
                          <MapPin size={12} />
                          <span>{b.listing_location}</span>
                        </div>
                      </div>
                      <span className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS_STYLES[b.status]}`}>
                        {b.status}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 mt-3 text-sm text-muted">
                      <div className="flex items-center gap-1.5">
                        <Calendar size={14} />
                        <span>
                          {new Date(b.check_in).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          {' – '}
                          {new Date(b.check_out).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Users size={14} />
                        <span>{b.guests} guest{b.guests !== 1 ? 's' : ''}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-3 border-t border-hairline-soft">
                    <p className="text-sm font-bold text-ink">{formatPrice(b.total_price)} <span className="text-xs font-normal text-muted">total</span></p>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setSelectedBooking(b)}
                        className="inline-flex items-center gap-1 text-xs font-semibold border border-hairline hover:bg-surface-soft px-3 py-1.5 rounded-[6px] text-ink transition-colors"
                      >
                        <FileText size={13} /> Details
                      </button>

                      {b.status === 'CONFIRMED' && (
                        <>
                          <button
                            onClick={() => setReviewBooking(b)}
                            className="inline-flex items-center gap-1 text-xs font-semibold bg-surface-soft hover:bg-surface-strong px-3 py-1.5 rounded-[6px] text-ink transition-colors"
                          >
                            <Star size={13} className="text-primary" /> Review
                          </button>
                          <button
                            onClick={() => handleCancel(b.id)}
                            disabled={cancelling === b.id}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-primary-error hover:underline px-2 py-1.5 disabled:opacity-50"
                          >
                            <XCircle size={13} />
                            {cancelling === b.id ? 'Cancelling...' : 'Cancel'}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Booking Details Modal */}
        {selectedBooking && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
            onClick={(e) => e.target === e.currentTarget && setSelectedBooking(null)}
          >
            <div className="bg-canvas border border-hairline rounded-[16px] max-w-lg w-full p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-hairline-soft pb-3">
                <h3 className="text-lg font-bold text-ink">Reservation details</h3>
                <button
                  onClick={() => setSelectedBooking(null)}
                  className="p-1 rounded-full hover:bg-surface-soft text-ink"
                >
                  <X size={18} />
                </button>
              </div>

              <div>
                <p className="text-xs text-muted uppercase tracking-wider font-semibold">Confirmation code</p>
                <p className="text-sm font-mono font-bold text-ink select-all">{selectedBooking.id}</p>
              </div>

              <div className="border border-hairline-soft rounded-[10px] p-3 space-y-2">
                <p className="text-base font-semibold text-ink">{selectedBooking.listing_title}</p>
                <p className="text-xs text-muted flex items-center gap-1">
                  <MapPin size={12} /> {selectedBooking.listing_location}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="bg-surface-soft p-3 rounded-[8px]">
                  <p className="text-xs text-muted font-medium">Check-in</p>
                  <p className="font-semibold text-ink mt-0.5">
                    {new Date(selectedBooking.check_in).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </p>
                </div>
                <div className="bg-surface-soft p-3 rounded-[8px]">
                  <p className="text-xs text-muted font-medium">Checkout</p>
                  <p className="font-semibold text-ink mt-0.5">
                    {new Date(selectedBooking.check_out).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 text-sm pt-2">
                <div className="flex justify-between text-muted">
                  <span>Guests</span>
                  <span className="font-medium text-ink">{selectedBooking.guests}</span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>Status</span>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${STATUS_STYLES[selectedBooking.status]}`}>
                    {selectedBooking.status}
                  </span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>Duration</span>
                  <span className="font-medium text-ink">{selectedBooking.nights} night{selectedBooking.nights !== 1 ? 's' : ''}</span>
                </div>
                <div className="flex justify-between font-bold text-ink text-base pt-2 border-t border-hairline-soft">
                  <span>Total paid</span>
                  <span>{formatPrice(selectedBooking.total_price)}</span>
                </div>
              </div>

              <div className="pt-2 flex gap-3">
                <Link
                  href={`/listings/${selectedBooking.listing_id}`}
                  className="flex-1 bg-surface-soft hover:bg-surface-strong text-ink font-semibold rounded-[8px] py-2.5 text-xs text-center transition-colors"
                >
                  View listing
                </Link>
                <button
                  onClick={() => setSelectedBooking(null)}
                  className="flex-1 bg-ink text-canvas font-semibold rounded-[8px] py-2.5 text-xs transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Review Modal */}
        {reviewBooking && (
          <ReviewModal
            bookingId={reviewBooking.id}
            listingId={reviewBooking.listing_id}
            listingTitle={reviewBooking.listing_title}
            onClose={() => setReviewBooking(null)}
            onSubmitted={() => {
              setReviewBooking(null);
              showToast('Thank you for your review!', 'success');
            }}
          />
        )}
      </main>
    </div>
  );
}
