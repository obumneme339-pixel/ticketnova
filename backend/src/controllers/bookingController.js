const Booking = require('../models/Booking');
const Event = require('../models/Event');
const Ticket = require('../models/Ticket');
const Order = require('../models/Order');
const User = require('../models/User');
const AdminLog = require('../models/AdminLog');
const { notifyNewBooking, sendTelegramMessage } = require('../services/telegramService');

function escapeHtml(text = '') {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const createBooking = async (req, res) => {
  try {
    const { eventId, items, contactEmail } = req.body;

    if (!eventId || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Event and ticket items are required' });
    }

    const event = await Event.findById(eventId).populate('artist');
    if (!event) return res.status(404).json({ message: 'Event not found' });

    let totalAmount = 0;
    const bookingItems = [];

    for (const item of items) {
      const quantity = Number(item.quantity);
      if (!item.ticketId || !quantity || quantity < 1) {
        return res.status(400).json({ message: 'Invalid ticket quantity' });
      }

      const ticket = await Ticket.findById(item.ticketId);
      if (!ticket) return res.status(404).json({ message: 'Ticket tier not found' });

      if (ticket.event.toString() !== event._id.toString()) {
        return res.status(400).json({ message: 'Ticket does not belong to this event' });
      }

      if (ticket.tier === 'meet_greet' && !ticket.isAuthorized) {
        return res.status(400).json({ message: 'Meet-and-greet is not authorized for this event' });
      }

      const available = ticket.quantity - ticket.sold;
      if (available < quantity) {
        return res.status(400).json({
          message: `Not enough tickets available for ${ticket.tier}`,
        });
      }

      totalAmount += ticket.price * quantity;

      bookingItems.push({
        ticket: ticket._id,
        tier: ticket.tier,
        price: ticket.price,
        quantity,
      });
    }

    const booking = await Booking.create({
      user: req.user._id,
      event: event._id,
      contactEmail: contactEmail || req.user.email || '',
      items: bookingItems,
      totalAmount,
      status: 'pending',
      paymentVerified: false,
    });

    await Order.create({
      booking: booking._id,
      user: req.user._id,
      amount: totalAmount,
      currency: 'usd',
      status: 'created',
    });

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

const getBookingById = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate({
        path: 'event',
        populate: [{ path: 'artist' }, { path: 'category' }],
      })
      .populate('items.ticket');

    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const isOwner = booking.user.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    res.json({ booking });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const verifyBookingPublic = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id).populate({
      path: 'event',
      populate: [{ path: 'artist' }],
    });

    if (!booking) {
      return res.json({ valid: false, status: 'not_found' });
    }

    const valid = booking.status === 'confirmed';

    res.json({
      valid,
      status: booking.status,
      bookingId: booking._id,
      event: booking.event
        ? {
            title: booking.event.title,
            artist: booking.event.artist?.name || '',
            date: booking.event.date,
            venue: {
              name: booking.event.venue?.name || '',
              city: booking.event.venue?.city || '',
            },
          }
        : null,
    });
  } catch (err) {
    if (err.name === 'CastError') {
      return res.json({ valid: false, status: 'not_found' });
    }
    res.status(500).json({ message: err.message });
  }
};

const cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('event')
      .populate('user', 'name email');

    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const isOwner = booking.user?._id?.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) return res.status(403).json({ message: 'Not authorized' });

    if (booking.status !== 'pending') {
      return res.status(400).json({ message: 'Only pending bookings can be cancelled' });
    }

    booking.status = 'cancelled';
    await booking.save();

    try {
      const text = [
        '❌ <b>BOOKING CANCELLED</b>',
        '',
        `<b>Booking ID:</b> <code>${escapeHtml(booking._id)}</code>`,
        `<b>Customer:</b> ${escapeHtml(booking.user?.name || 'N/A')} (${escapeHtml(
          booking.user?.email || 'N/A'
        )})`,
        `<b>Event:</b> ${escapeHtml(booking.event?.title || 'N/A')}`,
        `<b>Total:</b> $${Number(booking.totalAmount || 0).toLocaleString()} USD`,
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

const requestRefund = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (booking.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (booking.status !== 'confirmed') {
      return res.status(400).json({
        message: 'Only confirmed bookings can request a refund',
      });
    }

    if (['requested', 'approved'].includes(booking.refundStatus || '')) {
      return res.status(400).json({ message: 'A refund request is already in progress' });
    }

    booking.refundStatus = 'requested';
    booking.refundReason = String(req.body.reason || '').slice(0, 500);
    booking.refundRequestedAt = new Date();
    await booking.save();

    try {
      await AdminLog.create({
        adminName: req.user.name || 'Customer',
        action: 'REFUND_REQUEST',
        details: `${booking._id} — ${booking.refundReason}`,
      });
    } catch {
      // ignore log errors
    }

    res.json({ message: 'Refund request submitted', booking });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  createBooking,
  getMyBookings,
  getAllBookings,
  getBookingById,
  verifyBookingPublic,
  cancelBooking,
  requestRefund,
};