const express = require('express');
const router = express.Router();

const {
  createBooking,
  getMyBookings,
  getAllBookings,
  cancelBooking,
} = require('../controllers/bookingController');

const { protect, adminOnly } = require('../middleware/auth');

// Customer creates a pending booking
router.post('/', protect, createBooking);

// Customer views their own bookings
router.get('/my', protect, getMyBookings);

// Admin views all bookings
router.get('/', protect, adminOnly, getAllBookings);

// Customer or admin cancels a pending booking
router.put('/:id/cancel', protect, cancelBooking);

module.exports = router;