import { useEffect, useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, Loader2, Save } from 'lucide-react';

export default function ExtractedDetailsCard({ ticket, onSave, isSaving }) {
  const [form, setForm] = useState({
    transportType: 'unknown',
    passengerName: '',
    pnrNumber: '',
    source: '',
    destination: '',
    departureDate: '',
    departureTime: '',
    seatNumber: '',
  });
  const [showRaw, setShowRaw] = useState(false);

  useEffect(() => {
    if (ticket) {
      setForm({
        transportType: ticket.transportType || 'unknown',
        passengerName: ticket.passengerName || '',
        pnrNumber: ticket.pnrNumber || '',
        source: ticket.source || '',
        destination: ticket.destination || '',
        departureDate: ticket.departureDate || '',
        departureTime: ticket.departureTime || '',
        seatNumber: ticket.seatNumber || '',
      });
    }
  }, [ticket]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(form);
  };

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h2>2. Review Extracted Details</h2>
          <p className="muted">
            Verify or edit the OCR output below. Updating destination refreshes the nearest station.
          </p>
        </div>
        <span className="tag">
          <CheckCircle2 size={14} />
          {form.transportType === 'train'
            ? 'Train Ticket'
            : form.transportType === 'bus'
              ? 'Bus Ticket'
              : 'Ticket'}
        </span>
      </div>

      {ticket.ocrNote && <div className="alert alert-info">{ticket.ocrNote}</div>}

      <form onSubmit={handleSubmit} className="details-grid">
        <div className="field">
          <label htmlFor="passengerName">Passenger Name</label>
          <input
            id="passengerName"
            name="passengerName"
            value={form.passengerName}
            onChange={handleChange}
            placeholder="e.g. Arjun Patel"
          />
        </div>

        <div className="field">
          <label htmlFor="pnrNumber">PNR / Ticket Number</label>
          <input
            id="pnrNumber"
            name="pnrNumber"
            value={form.pnrNumber}
            onChange={handleChange}
            placeholder="e.g. 4215879630"
          />
        </div>

        <div className="field">
          <label htmlFor="source">Boarding / Source</label>
          <input
            id="source"
            name="source"
            value={form.source}
            onChange={handleChange}
            placeholder="e.g. Mysuru"
          />
        </div>

        <div className="field">
          <label htmlFor="destination">Destination</label>
          <input
            id="destination"
            name="destination"
            value={form.destination}
            onChange={handleChange}
            placeholder="e.g. Bengaluru"
          />
        </div>

        <div className="field">
          <label htmlFor="departureDate">Departure Date</label>
          <input
            id="departureDate"
            name="departureDate"
            value={form.departureDate}
            onChange={handleChange}
            placeholder="e.g. 28/12/2026"
          />
        </div>

        <div className="field">
          <label htmlFor="departureTime">Departure Time</label>
          <input
            id="departureTime"
            name="departureTime"
            value={form.departureTime}
            onChange={handleChange}
            placeholder="e.g. 08:30 AM"
          />
        </div>

        <div className="field">
          <label htmlFor="transportType">Ticket Type</label>
          <select
            id="transportType"
            name="transportType"
            value={form.transportType}
            onChange={handleChange}
          >
            <option value="bus">Bus</option>
            <option value="train">Train</option>
            <option value="unknown">Other / Unknown</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="seatNumber">Seat / Berth</label>
          <input
            id="seatNumber"
            name="seatNumber"
            value={form.seatNumber}
            onChange={handleChange}
            placeholder="e.g. B2 / 42"
          />
        </div>

        <div className="field-full actions-row">
          <button type="submit" className="btn btn-secondary" disabled={isSaving}>
            {isSaving ? <Loader2 size={16} className="spin" /> : <Save size={16} />}
            <span>Save &amp; Update Station</span>
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setShowRaw((prev) => !prev)}
          >
            {showRaw ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            <span>{showRaw ? 'Hide Raw OCR Text' : 'View Raw OCR Text'}</span>
          </button>
        </div>
      </form>

      {showRaw && (
        <pre className="raw-ocr">{ticket.rawText || 'No raw text detected in file.'}</pre>
      )}
    </div>
  );
}
