const crypto = require('crypto');
const CabBooking = require('../models/CabBooking');
const Ticket = require('../models/Ticket');

const CAB_RATES = {
  Auto: { base: 30, perKm: 13, eta: 3, vehicle: 'Bajaj RE Auto' },
  Mini: { base: 50, perKm: 16, eta: 4, vehicle: 'Maruti WagonR' },
  Sedan: { base: 70, perKm: 20, eta: 5, vehicle: 'Hyundai Aura' },
  SUV: { base: 110, perKm: 26, eta: 7, vehicle: 'Toyota Innova' },
};

const DRIVER_NAMES = [
  'Rajesh Kumar',
  'Suresh Nair',
  'Arjun Patel',
  'Vikram Singh',
  'Karthik Reddy',
  'Deepak Sharma',
];

const calculateFare = (cabType, distanceKm) => {
  const rate = CAB_RATES[cabType] || CAB_RATES.Mini;
  const dist = Math.max(Number(distanceKm) || 2.5, 1);
  return Math.round(rate.base + dist * rate.perKm);
};

const pickSimulatedDriver = (cabType) => {
  const rate = CAB_RATES[cabType] || CAB_RATES.Mini;
  const name = DRIVER_NAMES[Math.floor(Math.random() * DRIVER_NAMES.length)];
  const randomDigits = String(1000 + Math.floor(Math.random() * 8999));
  return {
    name,
    vehicle: rate.vehicle,
    plateNumber: `KA 01 AB ${randomDigits}`,
    rating: Number((4.5 + Math.random() * 0.4).toFixed(1)),
  };
};

// POST /api/bookings/estimate
const getFareEstimates = (req, res) => {
  const distanceKm = Number(req.body.distanceKm) || 2.5;
  const estimates = Object.entries(CAB_RATES).map(([cabType, info]) => ({
    cabType,
    vehicle: info.vehicle,
    etaMinutes: info.eta,
    estimatedFare: calculateFare(cabType, distanceKm),
    currency: 'INR',
  }));
  res.json({ distanceKm, estimates });
};

// POST /api/bookings
const createBooking = async (req, res) => {
  try {
    const {
      ticketId,
      cabType = 'Mini',
      pickupLocation,
      dropStation,
      dropCoords,
      distanceKm = 2.5,
      passengerName,
    } = req.body;

    if (!ticketId) {
      return res.status(400).json({ message: 'ticketId is required.' });
    }
    if (!CAB_RATES[cabType]) {
      return res.status(400).json({ message: 'Invalid cab type. Choose Auto, Mini, Sedan, or SUV.' });
    }

    const ticket = await Ticket.findById(ticketId);
    if (!ticket) {
      return res.status(404).json({ message: 'Referenced ticket not found.' });
    }

    const finalDrop = dropStation || ticket.nearestStation?.name || `${ticket.destination} Bus Station`;
    const finalPickup = pickupLocation?.trim() || 'Current Location';
    const finalPassenger = passengerName?.trim() || ticket.passengerName || 'Passenger';
    const finalDistance = Number(distanceKm || ticket.nearestStation?.distanceKm || 2.5);

    const bookingRef = `CAB-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const estimatedFare = calculateFare(cabType, finalDistance);
    const driver = pickSimulatedDriver(cabType);

    const booking = await CabBooking.create({
      bookingRef,
      userId: req.user ? req.user._id : null,
      ticketId: ticket._id,
      passengerName: finalPassenger,
      cabType,
      pickupLocation: finalPickup,
      dropStation: finalDrop,
      dropCoords: dropCoords || {
        lat: ticket.nearestStation?.lat ?? null,
        lng: ticket.nearestStation?.lng ?? null,
      },
      distanceKm: finalDistance,
      estimatedFare,
      currency: 'INR',
      etaMinutes: CAB_RATES[cabType].eta,
      driver,
      status: 'Confirmed',
      departureDate: ticket.departureDate,
      departureTime: ticket.departureTime,
    });

    res.status(201).json({
      message: 'Cab booked successfully!',
      booking,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to create cab booking.', error: error.message });
  }
};

// GET /api/bookings
const getBookings = async (req, res) => {
  try {
    const filter = req.user ? { userId: req.user._id } : { userId: null };
    const bookings = await CabBooking.find(filter)
      .populate('ticketId', 'originalFileName transportType pnrNumber destination departureDate departureTime')
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({ bookings });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch bookings.', error: error.message });
  }
};

// PATCH /api/bookings/:id/cancel
const cancelBooking = async (req, res) => {
  try {
    const booking = await CabBooking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found.' });
    }

    if (booking.status === 'Cancelled') {
      return res.status(400).json({ message: 'Booking is already cancelled.' });
    }

    booking.status = 'Cancelled';
    await booking.save();

    res.json({ message: 'Booking cancelled.', booking });
  } catch (error) {
    res.status(500).json({ message: 'Failed to cancel booking.', error: error.message });
  }
};

module.exports = {
  getFareEstimates,
  createBooking,
  getBookings,
  cancelBooking,
};