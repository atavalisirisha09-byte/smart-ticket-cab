import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Car, CheckCircle2, Clock, Star } from 'lucide-react';
import TicketUploader from '../components/TicketUploader';
import ExtractedDetailsCard from '../components/ExtractedDetailsCard';
import StationCard from '../components/StationCard';
import CabBookingModal from '../components/CabBookingModal';
import BookingStatusBadge from '../components/BookingStatusBadge';
import { createCabBooking, updateTicketDetails, uploadTicket } from '../services/api';

export default function HomePage({ user }) {
  const [ticket, setTicket] = useState(null);
  const [selectedStation, setSelectedStation] = useState(null);
  const [isFallback, setIsFallback] = useState(false);

  const [useGps, setUseGps] = useState(false);
  const [gpsCoords, setGpsCoords] = useState(null);
  const [gpsStatus, setGpsStatus] = useState('');

  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [isBooking, setIsBooking] = useState(false);

  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleToggleGps = (checked) => {
    setUseGps(checked);
    setError('');
    if (!checked) {
      setGpsCoords(null);
      setGpsStatus('');
      return;
    }
    if (!navigator.geolocation) {
      setGpsStatus('Geolocation is not supported in this browser.');
      setUseGps(false);
      return;
    }
    setGpsStatus('Getting your coordinates…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        setGpsCoords(coords);
        setGpsStatus(`GPS ready (${coords.lat}, ${coords.lng})`);
      },
      () => {
        setGpsStatus('Location permission denied. Will use extracted destination instead.');
        setGpsCoords(null);
        setUseGps(false);
      },
      { timeout: 8000 }
    );
  };

  const handleUpload = async (file) => {
    setError('');
    setSuccessMessage('');
    setConfirmedBooking(null);
    setIsUploading(true);

    try {
      const { data } = await uploadTicket(file, useGps ? gpsCoords : null);
      setTicket(data.ticket);
      setSelectedStation(data.ticket.nearestStation);
      setIsFallback(Boolean(data.stationLookupFallback));
      setSuccessMessage('Ticket scanned! Review the details below and book your cab.');
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Could not upload or process the ticket. Is the backend server running?'
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleSaveDetails = async (form) => {
    if (!ticket) return;
    setError('');
    setSuccessMessage('');
    setIsSaving(true);

    try {
      const payload = {
        ...form,
        refreshStation: true,
        ...(useGps && gpsCoords ? { lat: gpsCoords.lat, lng: gpsCoords.lng } : {}),
      };
      const { data } = await updateTicketDetails(ticket._id, payload);
      setTicket(data.ticket);
      setSelectedStation(data.ticket.nearestStation);
      setSuccessMessage('Ticket details saved and nearest bus station refreshed.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update ticket details.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmBooking = async (bookingPayload) => {
    setError('');
    setIsBooking(true);
    try {
      const { data } = await createCabBooking(bookingPayload);
      setConfirmedBooking(data.booking);
      setIsBookingOpen(false);
      setSuccessMessage('Cab confirmed! View all bookings anytime in History.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to confirm cab booking.');
    } finally {
      setIsBooking(false);
    }
  };

  const step = confirmedBooking ? 4 : ticket ? 3 : 1;

  return (
    <main className="container page">
      <section className="hero">
        <div className="hero-badge">Project 05 • Smart Transit Assistant</div>
        <h1>
          Upload your ticket. <span>Book your cab in one click.</span>
        </h1>
        <p className="hero-subtitle">
          Drop any bus or train ticket (PDF or image). We extract passenger details, destination,
          and departure time with OCR, find the nearest bus station, and book your ride instantly.
        </p>

        {!user && (
          <p className="guest-note">
            Testing in guest mode — <Link to="/login">log in</Link> or{' '}
            <Link to="/register">create an account</Link> to save bookings to your personal history.
          </p>
        )}

        <div className="stepper">
          <div className={`step ${step >= 1 ? 'active' : ''}`}>
            <span>1</span> Upload Ticket
          </div>
          <div className={`step ${step >= 2 ? 'active' : ''}`}>
            <span>2</span> OCR Details
          </div>
          <div className={`step ${step >= 3 ? 'active' : ''}`}>
            <span>3</span> Nearest Station
          </div>
          <div className={`step ${step >= 4 ? 'active' : ''}`}>
            <span>4</span> Cab Booked
          </div>
        </div>
      </section>

      {error && <div className="alert alert-error">{error}</div>}
      {successMessage && <div className="alert alert-success">{successMessage}</div>}

      <div className="flow-stack">
        <TicketUploader
          onUpload={handleUpload}
          isLoading={isUploading}
          useGps={useGps}
          onToggleGps={handleToggleGps}
          gpsStatus={gpsStatus}
        />

        {ticket && (
          <div className="two-col">
            <ExtractedDetailsCard
              ticket={ticket}
              onSave={handleSaveDetails}
              isSaving={isSaving}
            />
            <StationCard
              nearestStation={selectedStation}
              alternativeStations={ticket.alternativeStations?.filter(
                (s) => s.name !== selectedStation?.name
              )}
              onSelectStation={(st) => setSelectedStation(st)}
              onBookCab={() => setIsBookingOpen(true)}
              isFallback={isFallback}
            />
          </div>
        )}

        {confirmedBooking && (
          <div className="card confirmation-card">
            <div className="card-header">
              <div className="confirm-title">
                <CheckCircle2 size={26} className="text-success" />
                <div>
                  <h2>4. Cab Confirmed — {confirmedBooking.bookingRef}</h2>
                  <p className="muted">Your driver is on the way to the pickup point.</p>
                </div>
              </div>
              <BookingStatusBadge status={confirmedBooking.status} />
            </div>

            <div className="confirm-grid">
              <div>
                <span className="small muted">Passenger</span>
                <strong>{confirmedBooking.passengerName}</strong>
              </div>
              <div>
                <span className="small muted">Cab Type</span>
                <strong>
                  {confirmedBooking.cabType} ({confirmedBooking.driver?.vehicle})
                </strong>
              </div>
              <div>
                <span className="small muted">Driver</span>
                <strong>
                  {confirmedBooking.driver?.name}{' '}
                  <span className="rating-inline">
                    <Star size={13} fill="currentColor" /> {confirmedBooking.driver?.rating}
                  </span>
                </strong>
              </div>
              <div>
                <span className="small muted">Plate Number</span>
                <strong>{confirmedBooking.driver?.plateNumber}</strong>
              </div>
              <div>
                <span className="small muted">Drop Station</span>
                <strong>{confirmedBooking.dropStation}</strong>
              </div>
              <div>
                <span className="small muted">Fare &amp; ETA</span>
                <strong>
                  ₹{confirmedBooking.estimatedFare} •{' '}
                  <Clock size={13} className="inline-icon" /> {confirmedBooking.etaMinutes} min
                </strong>
              </div>
            </div>

            <div className="actions-row">
              <Link to="/history" className="btn btn-primary">
                <Car size={16} />
                <span>View Booking History</span>
              </Link>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setTicket(null);
                  setSelectedStation(null);
                  setConfirmedBooking(null);
                  setSuccessMessage('');
                }}
              >
                Upload Another Ticket
              </button>
            </div>
          </div>
        )}
      </div>

      <CabBookingModal
        isOpen={isBookingOpen}
        onClose={() => setIsBookingOpen(false)}
        ticket={ticket}
        station={selectedStation}
        onConfirm={handleConfirmBooking}
        isSubmitting={isBooking}
      />
    </main>
  );
}
