const mongoose = require('mongoose');

const cabBookingSchema = new mongoose.Schema(
  {
    bookingRef: {
      type: String,
      required: true,
      unique: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    ticketId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ticket',
      required: true,
    },
    passengerName: {
      type: String,
      required: true,
      trim: true,
    },
    cabType: {
      type: String,
      enum: ['Auto', 'Mini', 'Sedan', 'SUV'],
      required: true,
    },
    pickupLocation: {
      type: String,
      required: true,
      trim: true,
    },
    dropStation: {
      type: String,
      required: true,
      trim: true,
    },
    dropCoords: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
    distanceKm: {
      type: Number,
      default: 0,
    },
    estimatedFare: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    etaMinutes: {
      type: Number,
      default: 5,
    },
    driver: {
      name: { type: String, required: true },
      vehicle: { type: String, required: true },
      plateNumber: { type: String, required: true },
      rating: { type: Number, default: 4.8 },
    },
    status: {
      type: String,
      enum: ['Confirmed', 'Pending', 'Cancelled'],
      default: 'Confirmed',
    },
    departureDate: { type: String, default: '' },
    departureTime: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('CabBooking', cabBookingSchema);