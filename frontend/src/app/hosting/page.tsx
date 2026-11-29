'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { Plus, Edit3, Trash2, Star, Home, Calendar, IndianRupee, FileText, XCircle, X, MapPin, Users } from 'lucide-react';
import Header from '@/components/navigation/Header';
import { getHostListings, getHostBookings, deleteListing, cancelBooking } from '@/lib/api';
import { formatPrice } from '@/lib/currency';
import { useToast } from '@/contexts/ToastContext';
import { useAuth } from '@/contexts/AuthContext';
import type { ListingCard, BookingResponse } from '@/types';

const PLACEHOLDER = 'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=400&q=80';

const STATUS_STYLE: Record<string, string> = {
  CONFIRMED: 'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300',
  CANCELLED: 'bg-surface-strong text-muted',
  COMPLETED: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
  PENDING:   'bg-yellow-100 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-300',
};

function HostingContent() {
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const searchParams = useSearchParams();
  const router = useRouter();

  const urlTab       = searchParams.get('tab') as 'listings' | 'bookings' | null;
  const urlBookingId = searchParams.get('booking_id') || null;
  const urlListingId = searchParams.get('listing_id') || null;

  const [listings, setListings]   = useState<ListingCard[]>([]);
  const [bookings, setBookings]   = useState<BookingResponse[]>([]);
  const [loading, setLoading]     = useState(true);
  const [deleting, setDeleting]   = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<BookingResponse | null>(null);
  const [activeTab, setActiveTab] = useState<'listings' | 'bookings'>(urlTab || 'listings');

  // Refs for scrolling to a highlighted booking row
  const bookingRowRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    Promise.all([getHostListings(), getHostBookings()])
      .then(([l, b]) => { setListings(l); setBookings(b); })
      .catch(() => showToast('Failed to load dashboard', 'error'))
      .finally(() => setLoading(false));
  }, []);

  // When URL params arrive (from notification click), switch tab and scroll
  useEffect(() => {
    if (urlTab) setActiveTab(urlTab);
  }, [urlTab]);

  useEffect(() => {
    if (!urlBookingId || loading) return;
    // Give the DOM a tick to render the booking rows
    const timer = setTimeout(() => {
      const el = bookingRowRefs.current[urlBookingId];
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 150);
    return () => clearTimeout(timer);
  }, [urlBookingId, loading, activeTab]);

  const switchTab = (tab: 'listings' | 'bookings') => {
    setActiveTab(tab);
    // Keep other params but clear booking/listing highlight when manually switching
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', tab);
    params.delete('booking_id');
    params.delete('listing_id');
    router.replace(`/hosting?${params.toString()}`);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this listing? This cannot be undone.')) return;
    setDeleting(id);
    try {
      await deleteListing(id);
      setListings(prev => prev.filter(l => l.id !== id));
      showToast('Listing deleted', 'success');
    } catch {
      showToast('Failed to delete listing', 'error');
    } finally {
      setDeleting(null);
    }
  };

  const handleCancelBooking = async (id: string) => {
    if (!confirm('Cancel this reservation as host?')) return;
    setCancelling(id);
    try {
      const updated = await cancelBooking(id);
      setBookings(prev => prev.map(b => b.id === id ? { ...b, status: updated.status } : b));
      if (selectedBooking?.id === id) {
        setSelectedBooking(prev => prev ? { ...prev, status: updated.status } : null);
      }
      showToast('Reservation cancelled', 'success');
    } catch {
      showToast('Failed to cancel reservation', 'error');
    } finally {
      setCancelling(null);
    }
  };

  if (!currentUser) {
    return (
      <div className="max-w-[1280px] mx-auto px-6 py-16 text-center">
        <h1 className="text-2xl font-semibold text-ink mb-4">Sign in required</h1>
        <p className="text-muted mb-6">Please sign in to access the host dashboard.</p>
        <Link href="/" className="text-primary hover:underline text-sm">Back to home</Link>
      </div>
    );
  }

  const totalRevenue = bookings
    .filter(b => b.status === 'CONFIRMED' || b.status === 'COMPLETED')
    .reduce((sum, b) => sum + Number(b.total_price || 0), 0);

  const avgRating = listings.length > 0
    ? (listings.reduce((s, l) => s + (l.rating || 0), 0) / listings.length).toFixed(2)
    : '–';

  return (
    <main className="max-w-[1280px] mx-auto px-6 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-[28px] font-bold text-ink">Host dashboard</h1>
          <p className="text-muted text-sm mt-1">Welcome back, {currentUser?.name}</p>
        </div>
        <Link
          href="/hosting/listings/create"
          className="flex items-center gap-2 bg-primary hover:bg-primary-active text-white font-semibold rounded-[8px] px-5 py-3 text-sm transition-colors self-start sm:self-auto"
        >
          <Plus size={16} /> New listing
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="border border-hairline rounded-[14px] p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary-disabled flex items-center justify-center">
              <Home size={18} className="text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-ink">{listings.length}</p>
              <p className="text-xs text-muted">Total listings</p>
            </div>
          </div>
        </div>
        <div className="border border-hairline rounded-[14px] p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-surface-soft flex items-center justify-center">
              <Calendar size={18} className="text-ink" />
            </div>
            <div>
              <p className="text-2xl font-bold text-ink">{bookings.filter(b => b.status === 'CONFIRMED').length}</p>
              <p className="text-xs text-muted">Active bookings</p>
            </div>
          </div>
        </div>
        <div className="border border-hairline rounded-[14px] p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-950 flex items-center justify-center">
              <IndianRupee size={18} className="text-green-700 dark:text-green-300" />
            </div>
            <div>
              <p className="text-2xl font-bold text-ink">{formatPrice(totalRevenue)}</p>
              <p className="text-xs text-muted">Total revenue</p>
            </div>
          </div>
        </div>
        <div className="border border-hairline rounded-[14px] p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-surface-soft flex items-center justify-center">
              <Star size={18} className="text-ink" />
            </div>
            <div>
              <p className="text-2xl font-bold text-ink">{avgRating}</p>
              <p className="text-xs text-muted">Avg rating</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-hairline-soft mb-6">
        <div className="flex gap-8">
          {(['listings', 'bookings'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => switchTab(tab)}
              className={`pb-3 text-sm font-semibold capitalize border-b-2 transition-colors ${
                activeTab === tab ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              {tab} ({tab === 'listings' ? listings.length : bookings.length})
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => <div key={i} className="h-24 bg-surface-strong animate-pulse rounded-[14px]" />)}
        </div>
      ) : activeTab === 'listings' ? (
        listings.length === 0 ? (
          <div className="text-center py-16">
            <Home size={40} className="text-hairline mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-ink mb-2">No listings yet</h3>
            <p className="text-muted text-sm mb-6">Create your first listing to start hosting</p>
            <Link href="/hosting/listings/create" className="bg-primary text-white font-semibold rounded-[8px] px-6 py-3 text-sm hover:bg-primary-active transition-colors">
              Create listing
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {listings.map(listing => (
              <div key={listing.id} className="flex gap-4 border border-hairline rounded-[14px] overflow-hidden hover:shadow-md transition-shadow">
                <div className="w-32 h-24 shrink-0 bg-surface-strong">
                  <img
                    src={listing.images?.[0]?.image_url || PLACEHOLDER}
                    alt={listing.title}
                    className="w-full h-full object-cover"
                    onError={e => { (e.target as HTMLImageElement).src = PLACEHOLDER; }}
                  />
                </div>
                <div className="flex-1 py-3 pr-4 flex items-center justify-between gap-4 min-w-0">
                  <div className="min-w-0">
                    <Link href={`/listings/${listing.id}`} className="text-base font-semibold text-ink hover:underline truncate block">
                      {listing.title}
                    </Link>
                    <p className="text-xs text-muted mt-0.5">{listing.location}</p>
                    <div className="flex items-center gap-3 mt-2">
                      <span className="text-sm font-semibold text-ink">{formatPrice(listing.price_per_night)}/night</span>
                      {listing.rating > 0 && (
                        <div className="flex items-center gap-1">
                          <Star size={11} className="fill-ink text-ink" />
                          <span className="text-xs text-ink">{listing.rating.toFixed(2)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      href={`/hosting/listings/${listing.id}/edit`}
                      className="flex items-center gap-1.5 text-sm text-ink border border-hairline rounded-[8px] px-3 py-2 hover:bg-surface-soft transition-colors"
                    >
                      <Edit3 size={14} /> <span className="hidden sm:inline">Edit</span>
                    </Link>
                    <button
                      onClick={() => handleDelete(listing.id)}
                      disabled={deleting === listing.id}
                      className="flex items-center gap-1.5 text-sm text-primary-error border border-hairline rounded-[8px] px-3 py-2 hover:bg-surface-soft transition-colors disabled:opacity-50"
                    >
                      <Trash2 size={14} />
                      <span className="hidden sm:inline">{deleting === listing.id ? '...' : 'Delete'}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        bookings.length === 0 ? (
          <div className="text-center py-16">
            <Calendar size={40} className="text-hairline mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-ink mb-2">No bookings yet</h3>
            <p className="text-muted text-sm">When guests book your listings, their reservations will show up here.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map(b => {
              const matchingListing = listings.find(
                l => l.id === b.listing_id || l.id === (b as unknown as { propertyId?: string }).propertyId
              );
              const isHighlighted = urlBookingId === b.id ||
                (urlListingId != null && (b.listing_id === urlListingId || (b as unknown as { propertyId?: string }).propertyId === urlListingId));

              return (
                <div
                  key={b.id}
                  ref={el => { bookingRowRefs.current[b.id] = el; }}
                  className={`flex flex-col sm:flex-row gap-4 border rounded-[14px] p-4 transition-all duration-500 overflow-hidden ${
                    isHighlighted
                      ? 'border-primary bg-primary/5 shadow-md ring-2 ring-primary/30'
                      : 'border-hairline hover:shadow-md'
                  }`}
                >
                  {matchingListing && (
                    <div className="w-full sm:w-32 h-24 shrink-0 bg-surface-strong rounded-[8px] overflow-hidden">
                      <img
                        src={matchingListing.images?.[0]?.image_url || PLACEHOLDER}
                        alt={matchingListing.title}
                        className="w-full h-full object-cover"
                        onError={e => { (e.target as HTMLImageElement).src = PLACEHOLDER; }}
                      />
                    </div>
                  )}

                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-base font-semibold text-ink truncate">
                            {matchingListing?.title || `Property #${b.listing_id || (b as unknown as { propertyId?: string }).propertyId}`}
                          </p>
                          <p className="text-xs text-muted flex items-center gap-1 mt-0.5">
                            <MapPin size={12} />
                            {matchingListing?.location || 'Reservation details'}
                          </p>
                        </div>
                        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${STATUS_STYLE[b.status] || 'bg-surface-strong text-muted'}`}>
                          {b.status}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 mt-2.5 text-xs text-muted">
                        <div className="flex items-center gap-1.5">
                          <Calendar size={13} />
                          <span>
                            {new Date(b.check_in).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                            {' – '}
                            {new Date(b.check_out).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Users size={13} />
                          <span>{b.guests} guest{b.guests !== 1 ? 's' : ''}</span>
                        </div>
                        <span className="font-semibold text-ink text-sm">
                          {formatPrice(b.total_price)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 mt-4 pt-3 border-t border-hairline-soft justify-end">
                      <button
                        onClick={() => setSelectedBooking(b)}
                        className="flex items-center gap-1.5 text-xs font-semibold text-ink border border-hairline rounded-[8px] px-3 py-1.5 hover:bg-surface-soft transition-colors"
                      >
                        <FileText size={13} /> Details
                      </button>
                      {b.status === 'CONFIRMED' && (
                        <button
                          onClick={() => handleCancelBooking(b.id)}
                          disabled={cancelling === b.id}
                          className="flex items-center gap-1.5 text-xs font-semibold text-primary-error border border-hairline rounded-[8px] px-3 py-1.5 hover:bg-surface-soft transition-colors disabled:opacity-50"
                        >
                          <XCircle size={13} />
                          {cancelling === b.id ? 'Cancelling...' : 'Cancel'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* Details Modal */}
      {selectedBooking && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedBooking(null);
          }}
        >
          <div className="bg-canvas border border-hairline rounded-[16px] max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-hairline-soft pb-3">
              <h3 className="text-lg font-bold text-ink">Host reservation details</h3>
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

            {(() => {
              const l = listings.find(
                item => item.id === selectedBooking.listing_id || item.id === (selectedBooking as unknown as { propertyId?: string }).propertyId
              );
              return (
                <div className="border border-hairline-soft rounded-[10px] p-3 space-y-2">
                  <p className="text-base font-semibold text-ink">{l?.title || 'Property Reservation'}</p>
                  <p className="text-xs text-muted flex items-center gap-1">
                    <MapPin size={12} /> {l?.location || 'Listing location'}
                  </p>
                </div>
              );
            })()}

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
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${STATUS_STYLE[selectedBooking.status] || 'bg-surface-strong text-muted'}`}>
                  {selectedBooking.status}
                </span>
              </div>
              <div className="flex justify-between font-bold text-ink text-base pt-2 border-t border-hairline-soft">
                <span>Total earnings</span>
                <span>{formatPrice(selectedBooking.total_price)}</span>
              </div>
            </div>

            <div className="pt-2 flex gap-3">
              {selectedBooking.status === 'CONFIRMED' && (
                <button
                  onClick={() => handleCancelBooking(selectedBooking.id)}
                  disabled={cancelling === selectedBooking.id}
                  className="flex-1 bg-primary-error/10 hover:bg-primary-error/20 text-primary-error font-semibold rounded-[8px] py-2.5 text-xs text-center transition-colors disabled:opacity-50"
                >
                  {cancelling === selectedBooking.id ? 'Cancelling...' : 'Cancel reservation'}
                </button>
              )}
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
    </main>
  );
}

export default function HostingPage() {
  return (
    <div className="min-h-screen bg-canvas">
      <Suspense><Header /></Suspense>
      <Suspense fallback={
        <div className="max-w-[1280px] mx-auto px-6 py-10 space-y-4">
          {[1,2,3].map(i => <div key={i} className="h-24 bg-surface-strong animate-pulse rounded-[14px]" />)}
        </div>
      }>
        <HostingContent />
      </Suspense>
    </div>
  );
}


