const axios = require('axios');

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
const USER_AGENT = 'SmartTicketCabApp/1.0 (student-project)';

/**
 * Computes great-circle distance in kilometers between two lat/lng points.
 */
const haversineKm = (lat1, lon1, lat2, lon2) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
};

/**
 * Converts a place name (e.g. "Bengaluru") to coordinates via Nominatim.
 */
const geocodeLocation = async (query) => {
  if (!query || !query.trim()) return null;

  const { data } = await axios.get(NOMINATIM_URL, {
    params: {
      q: query.trim(),
      format: 'json',
      limit: 1,
      addressdetails: 1,
    },
    headers: { 'User-Agent': USER_AGENT },
    timeout: 8000,
  });

  if (!Array.isArray(data) || data.length === 0) return null;

  return {
    lat: parseFloat(data[0].lat),
    lng: parseFloat(data[0].lon),
    displayName: data[0].display_name,
  };
};

/**
 * Finds nearby bus stations/stops around (lat, lng) using OpenStreetMap Overpass API.
 */
const fetchNearbyStations = async (lat, lng, radiusMeters = 5000) => {
  const overpassQuery = `
    [out:json][timeout:10];
    (
      node["amenity"="bus_station"](around:${radiusMeters},${lat},${lng});
      way["amenity"="bus_station"](around:${radiusMeters},${lat},${lng});
      node["public_transport"="station"]["bus"="yes"](around:${radiusMeters},${lat},${lng});
      node["highway"="bus_stop"](around:${radiusMeters},${lat},${lng});
    );
    out center 25;
  `;

  const { data } = await axios.post(OVERPASS_URL, `data=${encodeURIComponent(overpassQuery)}`, {
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent': USER_AGENT,
    },
    timeout: 12000,
  });

  const elements = Array.isArray(data?.elements) ? data.elements : [];

  const stations = elements
    .map((el) => {
      const sLat = el.lat ?? el.center?.lat;
      const sLng = el.lon ?? el.center?.lon;
      if (sLat == null || sLng == null) return null;

      const tags = el.tags || {};
      const name = tags.name || tags['name:en'] || '';
      if (!name) return null;

      const addressParts = [tags['addr:street'], tags['addr:suburb'], tags['addr:city']].filter(
        Boolean
      );

      return {
        name,
        address: addressParts.join(', ') || tags.operator || 'Nearby Bus Transit Point',
        lat: Number(sLat),
        lng: Number(sLng),
        distanceKm: haversineKm(lat, lng, Number(sLat), Number(sLng)),
        type: tags.amenity === 'bus_station' ? 'bus_station' : 'bus_stop',
      };
    })
    .filter(Boolean);

  const seen = new Set();
  const unique = [];
  for (const s of stations) {
    const key = s.name.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(s);
    }
  }

  unique.sort((a, b) => {
    const typeScoreA = a.type === 'bus_station' ? 0 : 1;
    const typeScoreB = b.type === 'bus_station' ? 0 : 1;
    if (Math.abs(a.distanceKm - b.distanceKm) < 1.5 && typeScoreA !== typeScoreB) {
      return typeScoreA - typeScoreB;
    }
    return a.distanceKm - b.distanceKm;
  });

  return unique;
};

/**
 * Main helper: identifies nearest bus station using either explicit coordinates or a place query.
 */
const findNearestBusStation = async ({ locationQuery = '', lat = null, lng = null }) => {
  try {
    let originLat = lat !== null ? Number(lat) : null;
    let originLng = lng !== null ? Number(lng) : null;
    let resolvedLabel = locationQuery;

    if (originLat === null || originLng === null || Number.isNaN(originLat) || Number.isNaN(originLng)) {
      if (!locationQuery.trim()) {
        return { nearestStation: null, alternatives: [], origin: null };
      }
      const geo = await geocodeLocation(locationQuery);
      if (!geo) {
        return {
          nearestStation: {
            name: `${locationQuery.trim()} Central Bus Station`,
            address: `Near ${locationQuery.trim()} (estimated fallback)`,
            lat: null,
            lng: null,
            distanceKm: 2.5,
            type: 'bus_station',
          },
          alternatives: [],
          origin: null,
          fallback: true,
        };
      }
      originLat = geo.lat;
      originLng = geo.lng;
      resolvedLabel = geo.displayName;
    }

    let stations = await fetchNearbyStations(originLat, originLng, 5000);
    if (stations.length === 0) {
      stations = await fetchNearbyStations(originLat, originLng, 15000);
    }

    if (stations.length === 0) {
      return {
        nearestStation: {
          name: locationQuery.trim()
            ? `${locationQuery.trim()} Bus Stand`
            : 'Nearest City Bus Station',
          address: resolvedLabel || 'Location coordinates detected',
          lat: originLat,
          lng: originLng,
          distanceKm: 1.8,
          type: 'bus_station',
        },
        alternatives: [],
        origin: { lat: originLat, lng: originLng, label: resolvedLabel },
        fallback: true,
      };
    }

    return {
      nearestStation: stations[0],
      alternatives: stations.slice(1, 4),
      origin: { lat: originLat, lng: originLng, label: resolvedLabel },
      fallback: false,
    };
  } catch (error) {
    console.warn(`[StationService] External lookup fallback: ${error.message}`);
    const label = locationQuery.trim() || 'City Center';
    return {
      nearestStation: {
        name: `${label} Main Bus Station`,
        address: `Estimated station near ${label} (offline fallback)`,
        lat: lat !== null ? Number(lat) : null,
        lng: lng !== null ? Number(lng) : null,
        distanceKm: 3.2,
        type: 'bus_station',
      },
      alternatives: [],
      origin: null,
      fallback: true,
    };
  }
};

module.exports = { findNearestBusStation, haversineKm };