const express = require('express');
const upload = require('../middleware/uploadMiddleware');
const { optionalAuth } = require('../middleware/authMiddleware');
const {
  uploadAndParseTicket,
  getTickets,
  getTicketById,
  updateTicket,
  lookupNearestStation,
} = require('../controllers/ticketController');

const router = express.Router();

router.post('/upload', optionalAuth, upload.single('ticket'), uploadAndParseTicket);
router.post('/nearest-station', lookupNearestStation);
router.get('/', optionalAuth, getTickets);
router.get('/:id', optionalAuth, getTicketById);
router.put('/:id', optionalAuth, updateTicket);

module.exports = router;
