const express = require('express');
const router = express.Router();

const {
  createPaymentIntent,
  confirmPayment,
  stripeWebhook,
} = require('../controllers/paymentController');

const { protect } = require('../middleware/auth');

router.post('/create-intent', protect, createPaymentIntent);
router.post('/confirm/:bookingId', protect, confirmPayment);

// Webhook uses raw body; we handle that in server.js
router.post('/webhook', stripeWebhook);

module.exports = router;