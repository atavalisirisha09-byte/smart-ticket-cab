const Ticket = require('../models/Ticket');
const { extractTextFromFile } = require('../services/ocrService');
const { parseTicketText } = require('../services/parserService');
const { findNearestBusStation } = require('../services/stationService');

// POST /api/tickets/upload
const uploadAndParseTicket = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a PDF or image ticket file.' });
    }

    const { lat, lng } = req.body;

    // 1. Run PDF text extraction / Tesseract OCR
    const { text: rawText, note: ocrNote } = await extractTextFromFile(
      req.file.path,
      req.file.mimetype
    );

    // 2. Parse structured passenger & journey fields
    const parsed = parseTicketText(rawText);

    // 3. Identify nearest bus station (prefer user GPS coords if sent, else destination)
    const locationQuery = parsed.destination || parsed.source || '';
    const stationResult = await findNearestBusStation({
      locationQuery,
      lat: lat !== undefined && lat !== '' ? Number(lat) : null,
      lng: lng !== undefined && lng !== '' ? Number(lng) : null,
    });

    // 4. Persist ticket to MongoDB
    const ticket = await Ticket.create({
      userId: req.user ? req.user._id : null,
      originalFileName: req.file.originalname,
      filePath: req.file.path,
      fileType: req.file.mimetype,
      rawText,
      transportType: parsed.transportType,
      passengerName: parsed.passengerName,
      pnrNumber: parsed.pnrNumber,
      source: parsed.source,
      destination: parsed.destination,
      departureDate: parsed.departureDate,
      departureTime: parsed.departureTime,
      seatNumber: parsed.seatNumber,
      nearestStation: stationResult.nearestStation,
      alternativeStations: stationResult.alternatives,
      ocrNote,
    });

    res.status(201).json({
      message: 'Ticket uploaded and processed successfully.',
      ticket,
      stationLookupFallback: Boolean(stationResult.fallback),
    });
   } catch (error) {
    console.error('[Ticket Upload Error]', error);
    res.status(500).json({
      message: `Failed to process ticket: ${error.message}`,
      error: error.message,
    });
  }
};

// GET /api/tickets
const getTickets = async (req, res) => {
  try {
    const filter = req.user ? { userId: req.user._id } : { userId: null };
    const tickets = await Ticket.find(filter).sort({ createdAt: -1 }).limit(50);
    res.json({ tickets });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch tickets.', error: error.message });
  }
};

// GET /api/tickets/:id
const getTicketById = async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found.' });
    }
    res.json({ ticket });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch ticket.', error: error.message });
  }
};

// PUT /api/tickets/:id (allows user to fix OCR fields and refresh nearest station)
const updateTicket = async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found.' });
    }

    const allowedFields = [
      'transportType',
      'passengerName',
      'pnrNumber',
      'source',
      'destination',
      'departureDate',
      'departureTime',
      'seatNumber',
    ];

    const previousDestination = ticket.destination;
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        ticket[field] = String(req.body[field]).trim();
      }
    }

    const refreshStation =
      req.body.refreshStation === true ||
      (req.body.destination !== undefined && ticket.destination !== previousDestination) ||
      (req.body.lat !== undefined && req.body.lng !== undefined);

    if (refreshStation) {
      const stationResult = await findNearestBusStation({
        locationQuery: req.body.searchQuery || ticket.destination || ticket.source || '',
        lat: req.body.lat !== undefined && req.body.lat !== '' ? Number(req.body.lat) : null,
        lng: req.body.lng !== undefined && req.body.lng !== '' ? Number(req.body.lng) : null,
      });
      ticket.nearestStation = stationResult.nearestStation;
      ticket.alternativeStations = stationResult.alternatives;
    }

    await ticket.save();
    res.json({ message: 'Ticket updated.', ticket });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update ticket.', error: error.message });
  }
};

// POST /api/tickets/nearest-station (standalone lookup helper)
const lookupNearestStation = async (req, res) => {
  try {
    const { locationQuery = '', lat = null, lng = null } = req.body;
    if (!locationQuery && (lat === null || lng === null)) {
      return res.status(400).json({ message: 'Provide a location name or coordinates.' });
    }
    const result = await findNearestBusStation({ locationQuery, lat, lng });
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Station lookup failed.', error: error.message });
  }
};

module.exports = {
  uploadAndParseTicket,
  getTickets,
  getTicketById,
  updateTicket,
  lookupNearestStation,
};
