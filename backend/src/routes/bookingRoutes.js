const express = require('express');
const router = express.Router();

const {
  createBooking,
  getMyBookings,
  getAllBookings,
  getBookingById,
  verifyBookingPublic,
  cancelBooking,
  requestRefund,
} = require('../controllers/bookingController');

const { protect, adminOnly } = require('../middleware/auth');

router.get('/verify/:id', verifyBookingPublic);
router.post('/', protect, createBooking);
router.get('/my', protect, getMyBookings);
router.get('/', protect, adminOnly, getAllBookings);
router.get('/:id', protect, getBookingById);
router.put('/:id/cancel', protect, cancelBooking);
router.post('/:id/refund-request', protect, requestRefund);

module.exports = router;