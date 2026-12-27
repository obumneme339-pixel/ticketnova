const Booking = require('../models/Booking');
const Event = require('../models/Event');
const Ticket = require('../models/Ticket');
const Order = require('../models/Order');
const User = require('../models/User');
const { notifyNewBooking, sendTelegramMessage } = require('../services/telegramService');

function escapeHtml(text = '') {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// POST /api/bookings  (protected - logged-in customer)
const createBooking = async (req, res) => {
  try {
    const { eventId, items, contactEmail } = req.body;

    if (!eventId || !Array.isArray(items) || items.length === 0) {
      return res
        .status(400)
        .json({ message: 'Event and ticket items are required' });
    }

    const event = await Event.findById(eventId).populate('artist');
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    let totalAmount = 0;
    const bookingItems = [];

    for (const item of items) {
      const quantity = Number(item.quantity);
      if (!item.ticketId || !quantity || quantity < 1) {
        return res.status(400).json({ message: 'Invalid ticket quantity' });
      }

      const ticket = await Ticket.findById(item.ticketId);
      if (!ticket) {
        return res.status(404).json({ message: 'Ticket tier not found' });
      }

      if (ticket.event.toString() !== event._id.toString()) {
        return res
          .status(400)
          .json({ message: 'Ticket does not belong to this event' });
      }

      // Meet-and-greet must be officially authorized
      if (ticket.tier === 'meet_greet' && !ticket.isAuthorized) {
        return res
          .status(400)
          .json({ message: 'Meet-and-greet is not authorized for this event' });
      }

      const available = ticket.quantity - ticket.sold;
      if (available < quantity) {
        return res.status(400).json({
          message: `Not enough tickets available for ${ticket.tier}`,
        });
      }

      // Server calculates price — never trust frontend price
      const lineTotal = ticket.price * quantity;
      totalAmount += lineTotal;

      bookingItems.push({
        ticket: ticket._id,
        tier: ticket.tier,
        price: ticket.price,
        quantity,
      });
    }

    // Booking starts as PENDING and NOT verified
    const booking = await Booking.create({
      user: req.user._id,
      event: event._id,
      contactEmail: contactEmail || req.user.email || '',
      items: bookingItems,
      totalAmount,
      status: 'pending',
      paymentVerified: false,
    });

    // Create unpaid Order record (status: created)
    await Order.create({
      booking: booking._id,
      user: req.user._id,
      amount: totalAmount,
      currency: 'usd',
      status: 'created',
    });

    // 🔔 Notify Telegram (non-blocking, errors never break booking)
    try {
      const userDoc = await User.findById(req.user._id).select('name email');
      await notifyNewBooking({
        booking,
        event,
        user: userDoc || req.user,
        contactEmail: contactEmail || req.user.email || '',
      });
    } catch (tgErr) {
      console.log('[Telegram notify error]', tgErr.message);
    }

    res.status(201).json({ booking });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/bookings/my  (protected - customer's own bookings)
const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate('event')
      .populate('items.ticket')
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/bookings  (admin only - all bookings)
const getAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate('user', 'name email')
      .populate('event')
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PUT /api/bookings/:id/cancel
const cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('event')
      .populate('user', 'name email');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const isOwner = booking.user?._id?.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (booking.status !== 'pending') {
      return res
        .status(400)
        .json({ message: 'Only pending bookings can be cancelled' });
    }

    booking.status = 'cancelled';
    await booking.save();

    // 🔔 Notify Telegram about cancellation (non-blocking)
    try {
      const text = [
        '❌ <b>BOOKING CANCELLED</b>',
        '',
        `<b>Booking ID:</b> <code>${escapeHtml(booking._id)}</code>`,
        `<b>Customer:</b> ${escapeHtml(booking.user?.name || 'N/A')} (${escapeHtml(
          booking.user?.email || 'N/A'
        )})`,
        `<b>Event:</b> ${escapeHtml(booking.event?.title || 'N/A')}`,
        `<b>Total:</b> $${Number(
          booking.totalAmount || 0
        ).toLocaleString()} USD`,
      ].join('\n');

      await sendTelegramMessage(text);
    } catch (tgErr) {
      console.log('[Telegram cancel notify error]', tgErr.message);
    }

    res.json({ message: 'Booking cancelled', booking });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  createBooking,
  getMyBookings,
  getAllBookings,
  cancelBooking,
};