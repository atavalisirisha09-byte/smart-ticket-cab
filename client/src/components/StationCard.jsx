import { Bus, Car, ExternalLink, MapPin, Navigation } from 'lucide-react';

export default function StationCard({
  nearestStation,
  alternativeStations = [],
  onSelectStation,
  onBookCab,
  isFallback,
}) {
  if (!nearestStation) {
    return (
      <div className="card">
        <h2>3. Nearest Bus Station</h2>
        <p className="muted">
          No station matched yet. Enter a destination above and click &ldquo;Save &amp; Update
          Station&rdquo;.
        </p>
      </div>
    );
  }

  const mapUrl =
    nearestStation.lat != null && nearestStation.lng != null
      ? `https://www.openstreetmap.org/?mlat=${nearestStation.lat}&mlon=${nearestStation.lng}#map=16/${nearestStation.lat}/${nearestStation.lng}`
      : null;

  return (
    <div className="card station-card">
      <div className="card-header">
        <div>
          <h2>3. Nearest Bus Station</h2>
          <p className="muted">
            {isFallback
              ? 'Estimated bus station (live map service was unavailable or returned no exact hit).'
              : 'Identified automatically via OpenStreetMap data.'}
          </p>
        </div>
        <span className="distance-pill">
          <Navigation size={13} />
          {nearestStation.distanceKm != null ? `${nearestStation.distanceKm} km away` : 'Nearby'}
        </span>
      </div>

      <div className="station-highlight">
        <span className="station-icon">
          <Bus size={24} />
        </span>
        <div className="station-info">
          <h3>{nearestStation.name}</h3>
          <p className="muted">
            <MapPin size={14} className="inline-icon" />
            {nearestStation.address}
          </p>
          {mapUrl && (
            <a href={mapUrl} target="_blank" rel="noreferrer" className="map-link">
              View on OpenStreetMap <ExternalLink size={13} />
            </a>
          )}
        </div>
      </div>

      {alternativeStations.length > 0 && (
        <div className="alt-stations">
          <span className="small muted">Other nearby stations (click to switch):</span>
          <div className="alt-chips">
            {alternativeStations.map((station, idx) => (
              <button
                key={`${station.name}-${idx}`}
                type="button"
                className="chip"
                onClick={() => onSelectStation(station)}
              >
                {station.name} • {station.distanceKm} km
              </button>
            ))}
          </div>
        </div>
      )}

      <button type="button" className="btn btn-primary btn-lg btn-block" onClick={onBookCab}>
        <Car size={18} />
        <span>One-Click Book Cab to Station</span>
      </button>
    </div>
  );
}
