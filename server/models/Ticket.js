const mongoose = require('mongoose');

const stationSchema = new mongoose.Schema(
  {
    name: { type: String, default: '' },
    address: { type: String, default: '' },
    lat: { type: Number, default: null },
    lng: { type: Number, default: null },
    distanceKm: { type: Number, default: null },
    type: { type: String, default: 'bus_station' },
  },
  { _id: false }
);

const ticketSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    originalFileName: { type: String, required: true },
    filePath: { type: String, required: true },
    fileType: { type: String, required: true },
    rawText: { type: String, default: '' },
    transportType: {
      type: String,
      enum: ['bus', 'train', 'unknown'],
      default: 'unknown',
    },
    passengerName: { type: String, default: '' },
    pnrNumber: { type: String, default: '' },
    source: { type: String, default: '' },
    destination: { type: String, default: '' },
    departureDate: { type: String, default: '' },
    departureTime: { type: String, default: '' },
    seatNumber: { type: String, default: '' },
    nearestStation: { type: stationSchema, default: null },
    alternativeStations: { type: [stationSchema], default: [] },
    ocrNote: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Ticket', ticketSchema);