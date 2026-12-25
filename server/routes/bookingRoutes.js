const express = require('express');
const { optionalAuth } = require('../middleware/authMiddleware');
const {
  getFareEstimates,
  createBooking,
  getBookings,
  cancelBooking,
} = require('../controllers/bookingController');

const router = express.Router();

router.post('/estimate', getFareEstimates);
router.post('/', optionalAuth, createBooking);
router.get('/', optionalAuth, getBookings);
router.patch('/:id/cancel', optionalAuth, cancelBooking);

module.exports = router;
