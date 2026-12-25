const Stripe = require('stripe');
const Booking = require('../models/Booking');
const Order = require('../models/Order');
const Ticket = require('../models/Ticket');

// Only initialize Stripe if a real secret key exists in .env / environment
const stripe = process.env.STRIPE_SECRET_KEY
  ? Stripe(process.env.STRIPE_SECRET_KEY)
  : null;

// Helper: safely confirm booking + mark order paid after verification
async function fulfillBooking(bookingId, paymentIntentId) {
  const booking = await Booking.findById(bookingId);
  if (!booking) throw new Error('Booking not found');

  if (booking.paymentVerified && booking.status === 'confirmed') {
    return booking; // already fulfilled
  }

  // Increase sold count for each ticket tier, but never exceed available stock
  for (const item of booking.items) {
    const ticket = await Ticket.findById(item.ticket);
    if (!ticket) continue;

    const available = ticket.quantity - ticket.sold;
    if (available < item.quantity) {
      throw new Error(`Not enough inventory left for ${ticket.tier}`);
    }

    ticket.sold += item.quantity;
    await ticket.save();
  }

  booking.status = 'confirmed';
  booking.paymentVerified = true;
  booking.paymentIntentId = paymentIntentId || booking.paymentIntentId;
  await booking.save();

  await Order.findOneAndUpdate(
    { booking: booking._id },
    { status: 'paid', stripePaymentIntentId: paymentIntentId },
    { new: true }
  );

  return booking;
}

// POST /api/payments/create-intent  (protected)
const createPaymentIntent = async (req, res) => {
  try {
    const { bookingId } = req.body;
    const booking = await Booking.findById(bookingId);

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    if (booking.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    if (booking.status !== 'pending') {
      return res.status(400).json({ message: 'Booking is not pending' });
    }

    if (!stripe) {
      return res.status(503).json({
        message:
          'Stripe is not configured. Add STRIPE_SECRET_KEY to your environment to accept real payments.',
      });
    }

    const amountInCents = Math.round(booking.totalAmount * 100);

    const intent = await stripe.paymentIntents.create({
      amount: amountInCents,
      currency: 'usd',
      metadata: {
        bookingId: booking._id.toString(),
        userId: req.user._id.toString(),
      },
    });

    booking.paymentIntentId = intent.id;
    await booking.save();

    await Order.findOneAndUpdate(
      { booking: booking._id },
      { stripePaymentIntentId: intent.id }
    );

    res.json({
      clientSecret: intent.client_secret,
      paymentIntentId: intent.id,
      amount: booking.totalAmount,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/payments/confirm/:bookingId  (protected)
// Server retrieves payment status directly from Stripe before confirming.
const confirmPayment = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.bookingId);

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const isOwner = booking.user.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (!stripe) {
      return res.status(503).json({
        message: 'Stripe is not configured. Cannot verify payments.',
      });
    }

    if (!booking.paymentIntentId) {
      return res.status(400).json({
        message: 'No payment intent exists for this booking. Create one first.',
      });
    }

    const intent = await stripe.paymentIntents.retrieve(booking.paymentIntentId);
    const expectedCents = Math.round(booking.totalAmount * 100);

    if (intent.status !== 'succeeded' || intent.amount_received < expectedCents) {
      return res.status(402).json({
        message: 'Payment has not been completed successfully',
        stripeStatus: intent.status,
      });
    }

    const confirmed = await fulfillBooking(booking._id, intent.id);
    res.json({ message: 'Payment verified and booking confirmed', booking: confirmed });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/payments/webhook  (Stripe calls this server-to-server)
const stripeWebhook = async (req, res) => {
  try {
    if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) {
      return res.status(400).json({ message: 'Stripe webhook not configured' });
    }

    const signature = req.headers['stripe-signature'];
    let event;

    try {
      event = stripe.webhooks.constructEvent(
        req.body,
        signature,
        process.env.STRIPE_WEBHOOK_SECRET
      );
    } catch (err) {
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    if (event.type === 'payment_intent.succeeded') {
      const intent = event.data.object;
      const bookingId = intent.metadata && intent.metadata.bookingId;

      if (bookingId) {
        const booking = await Booking.findById(bookingId);
        if (booking) {
          const expectedCents = Math.round(booking.totalAmount * 100);
          if (intent.amount_received >= expectedCents) {
            await fulfillBooking(bookingId, intent.id);
          }
        }
      }
    }

    res.json({ received: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  createPaymentIntent,
  confirmPayment,
  stripeWebhook,
};