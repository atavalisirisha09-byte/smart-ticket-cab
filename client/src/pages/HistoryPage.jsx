import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Car, Loader2, MapPin, Ticket, XCircle } from 'lucide-react';
import BookingStatusBadge from '../components/BookingStatusBadge';
import { cancelCabBooking, fetchBookings, fetchTickets } from '../services/api';

export default function HistoryPage() {
  const [bookings, setBookings] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [activeTab, setActiveTab] = useState('bookings');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [bookingsRes, ticketsRes] = await Promise.all([fetchBookings(), fetchTickets()]);
      setBookings(bookingsRes.data.bookings || []);
      setTickets(ticketsRes.data.tickets || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load history from server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCancel = async (bookingId) => {
    try {
      const { data } = await cancelCabBooking(bookingId);
      setBookings((prev) => prev.map((b) => (b._id === bookingId ? data.booking : b)));
    } catch (err) {
      setError(err.response?.data?.message || 'Could not cancel booking.');
    }
  };

  return (
    <main className="container page">
      <div className="page-head">
        <div>
          <h1>Your History</h1>
          <p className="muted">All uploaded tickets and cab bookings persisted in MongoDB.</p>
        </div>
        <Link to="/" className="btn btn-primary">
          + Upload New Ticket
        </Link>
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`tab ${activeTab === 'bookings' ? 'active' : ''}`}
          onClick={() => setActiveTab('bookings')}
        >
          <Car size={16} /> Cab Bookings ({bookings.length})
        </button>
        <button
          type="button"
          className={`tab ${activeTab === 'tickets' ? 'active' : ''}`}
          onClick={() => setActiveTab('tickets')}
        >
          <Ticket size={16} /> Uploaded Tickets ({tickets.length})
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="card center-box">
          <Loader2 size={24} className="spin" />
          <p className="muted">Loading history…</p>
        </div>
      ) : activeTab === 'bookings' ? (
        bookings.length === 0 ? (
          <div className="card center-box">
            <Car size={32} className="muted" />
            <h3>No cab bookings yet</h3>
            <p className="muted">Upload a ticket to identify your station and book your first cab.</p>
            <Link to="/" className="btn btn-primary">
              Book a Cab
            </Link>
          </div>
        ) : (
          <div className="history-list">
            {bookings.map((b) => (
              <div key={b._id} className="card history-card">
                <div className="history-top">
                  <div>
                    <span className="ref-code">{b.bookingRef}</span>
                    <h3>
                      {b.cabType} to {b.dropStation}
                    </h3>
                    <p className="muted small">
                      <MapPin size={13} className="inline-icon" />
                      From: {b.pickupLocation} • Passenger: {b.passengerName}
                    </p>
                  </div>
                  <div className="history-right">
                    <BookingStatusBadge status={b.status} />
                    <strong className="fare">₹{b.estimatedFare}</strong>
                  </div>
                </div>

                <div className="history-meta">
                  <span>Driver: {b.driver?.name} ({b.driver?.plateNumber})</span>
                  <span>Distance: {b.distanceKm} km</span>
                  <span>
                    {b.departureDate ? `Journey: ${b.departureDate} ${b.departureTime || ''}` : ''}
                  </span>
                  {b.status === 'Confirmed' && (
                    <button
                      type="button"
                      className="btn btn-danger-outline btn-sm"
                      onClick={() => handleCancel(b._id)}
                    >
                      <XCircle size={14} /> Cancel Ride
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : tickets.length === 0 ? (
        <div className="card center-box">
          <Ticket size={32} className="muted" />
          <h3>No tickets uploaded yet</h3>
          <Link to="/" className="btn btn-primary">
            Upload Ticket
          </Link>
        </div>
      ) : (
        <div className="history-list">
          {tickets.map((t) => (
            <div key={t._id} className="card history-card">
              <div className="history-top">
                <div>
                  <span className="ref-code">{t.transportType.toUpperCase()}</span>
                  <h3>{t.originalFileName}</h3>
                  <p className="muted small">
                    Passenger: {t.passengerName || '—'} • Destination: {t.destination || '—'}
                  </p>
                </div>
                <span className="small muted">
                  {t.departureDate || '—'} {t.departureTime || ''}
                </span>
              </div>
              {t.nearestStation?.name && (
                <div className="history-meta">
                  <span>
                    Nearest station: <strong>{t.nearestStation.name}</strong> (
                    {t.nearestStation.distanceKm} km)
                  </span>
                  {t.pnrNumber && <span>PNR: {t.pnrNumber}</span>}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
