const express = require('express');
const router = express.Router();

const {
  createBooking,
  getMyBookings,
  getAllBookings,
  getBookingById,
  verifyBookingPublic,
  markTicketCheckedIn,
  cancelBooking,
  requestRefund,
} = require('../controllers/bookingController');

const { protect, adminOnly } = require('../middleware/auth');

// Public verification (accepts ticket code OR booking ID)
router.get('/verify/:id', verifyBookingPublic);

// Admin check-in for a specific ticket code
router.post('/verify/:code/check-in', protect, adminOnly, markTicketCheckedIn);

router.post('/', protect, createBooking);
router.get('/my', protect, getMyBookings);
router.get('/', protect, adminOnly, getAllBookings);
router.get('/:id', protect, getBookingById);
router.put('/:id/cancel', protect, cancelBooking);
router.post('/:id/refund-request', protect, requestRefund);

module.exports = router;