import { useEffect, useState } from 'react';
import { Car, CheckCircle2, Clock, Loader2, MapPin, X } from 'lucide-react';
import { fetchFareEstimates } from '../services/api';

const FALLBACK_ESTIMATES = [
  { cabType: 'Auto', vehicle: 'Bajaj RE Auto', etaMinutes: 3, estimatedFare: 63 },
  { cabType: 'Mini', vehicle: 'Maruti WagonR', etaMinutes: 4, estimatedFare: 90 },
  { cabType: 'Sedan', vehicle: 'Hyundai Aura', etaMinutes: 5, estimatedFare: 120 },
  { cabType: 'SUV', vehicle: 'Toyota Innova', etaMinutes: 7, estimatedFare: 175 },
];

export default function CabBookingModal({
  isOpen,
  onClose,
  ticket,
  station,
  onConfirm,
  isSubmitting,
}) {
  const [selectedType, setSelectedType] = useState('Mini');
  const [pickupLocation, setPickupLocation] = useState('Current Location');
  const [passengerName, setPassengerName] = useState('');
  const [estimates, setEstimates] = useState(FALLBACK_ESTIMATES);

  useEffect(() => {
    if (!isOpen) return;
    setPassengerName(ticket?.passengerName || 'Passenger');
    setPickupLocation(ticket?.source ? `Near ${ticket.source}` : 'Current Location');

    const dist = station?.distanceKm || 2.5;
    fetchFareEstimates(dist)
      .then((res) => {
        if (Array.isArray(res.data?.estimates)) {
          setEstimates(res.data.estimates);
        }
      })
      .catch(() => {
        setEstimates(FALLBACK_ESTIMATES);
      });
  }, [isOpen, ticket, station]);

  if (!isOpen) return null;

  const activeEstimate = estimates.find((e) => e.cabType === selectedType) || estimates[1];

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirm({
      ticketId: ticket._id,
      cabType: selectedType,
      pickupLocation,
      dropStation: station?.name || `${ticket.destination} Bus Station`,
      dropCoords: {
        lat: station?.lat ?? null,
        lng: station?.lng ?? null,
      },
      distanceKm: station?.distanceKm || 2.5,
      passengerName,
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>Confirm One-Click Cab</h2>
            <p className="muted small">Simulated booking saved directly to MongoDB</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          <div className="route-summary">
            <div className="route-line">
              <MapPin size={15} className="text-primary" />
              <span>
                <strong>Drop Station:</strong> {station?.name} ({station?.distanceKm ?? 2.5} km)
              </span>
            </div>
            {ticket?.departureDate && (
              <div className="route-line muted small">
                <Clock size={14} />
                <span>
                  Journey: {ticket.departureDate}{' '}
                  {ticket.departureTime ? `at ${ticket.departureTime}` : ''}
                </span>
              </div>
            )}
          </div>

          <div className="field">
            <label htmlFor="modalPassenger">Passenger Name</label>
            <input
              id="modalPassenger"
              value={passengerName}
              onChange={(e) => setPassengerName(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="pickupLocation">Pickup Location</label>
            <input
              id="pickupLocation"
              value={pickupLocation}
              onChange={(e) => setPickupLocation(e.target.value)}
              placeholder="Enter pickup address"
              required
            />
          </div>

          <div className="cab-options">
            {estimates.map((cab) => (
              <button
                key={cab.cabType}
                type="button"
                className={`cab-option ${selectedType === cab.cabType ? 'selected' : ''}`}
                onClick={() => setSelectedType(cab.cabType)}
              >
                <div className="cab-option-left">
                  <Car size={20} />
                  <div>
                    <strong>{cab.cabType}</strong>
                    <span className="small muted">
                      {cab.vehicle} • {cab.etaMinutes} min ETA
                    </span>
                  </div>
                </div>
                <strong className="fare">₹{cab.estimatedFare}</strong>
              </button>
            ))}
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg btn-block"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 size={18} className="spin" />
                <span>Booking {selectedType}…</span>
              </>
            ) : (
              <>
                <CheckCircle2 size={18} />
                <span>
                  Book {selectedType} • ₹{activeEstimate?.estimatedFare}
                </span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
