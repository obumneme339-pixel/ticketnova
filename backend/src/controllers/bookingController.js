const crypto = require('crypto');
const Booking = require('../models/Booking');
const Event = require('../models/Event');
const Ticket = require('../models/Ticket');
const Order = require('../models/Order');
const User = require('../models/User');
const AdminLog = require('../models/AdminLog');
const {
  notifyNewBooking,
  sendTelegramMessage,
} = require('../services/telegramService');

function escapeHtml(text = '') {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function generateTicketCode() {
  return 'TN-' + crypto.randomBytes(6).toString('hex').toUpperCase();
}

// Build a fallback event shape from booking.eventSnapshot
function eventFromSnapshot(snap = {}) {
  if (!snap || (!snap.artistName && !snap.eventTitle)) return null;
  return {
    title: snap.eventTitle || snap.artistName || 'Event',
    date: snap.date || null,
    venue: {
      name: snap.venueName || '',
      city: snap.venueCity || '',
      address: snap.venueAddress || '',
    },
    artist: snap.artistName ? { name: snap.artistName } : null,
    category: snap.categoryName ? { name: snap.categoryName } : null,
    imageUrl: snap.imageUrl || '',
  };
}

// Prefer live populated event; fall back to snapshot
function resolveEvent(booking) {
  if (booking.event && booking.event.title) {
    return booking.event.toObject ? booking.event.toObject() : booking.event;
  }
  return eventFromSnapshot(booking.eventSnapshot || {});
}

async function ensureIssuedTickets(booking) {
  if (booking.status !== 'confirmed') return booking.issuedTickets || [];
  if (booking.issuedTickets && booking.issuedTickets.length > 0) {
    return booking.issuedTickets;
  }

  const issued = [];
  for (const item of booking.items || []) {
    const qty = Number(item.quantity) || 0;
    for (let i = 0; i < qty; i++) {
      issued.push({
        code: generateTicketCode(),
        tier: item.tier,
        price: item.price,
        checkedIn: false,
        checkedInAt: null,
        checkedInBy: null,
      });
    }
  }

  booking.issuedTickets = issued;
  await booking.save();
  return issued;
}

// ================= CREATE BOOKING =================
const createBooking = async (req, res) => {
  try {
    const { eventId, items, contactEmail } = req.body;

    if (!eventId || !Array.isArray(items) || items.length === 0) {
      return res
        .status(400)
        .json({ message: 'Event and ticket items are required' });
    }

    const event = await Event.findById(eventId)
      .populate('artist')
      .populate('category');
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
        return res
          .status(400)
          .json({ message: 'Ticket does not belong to this event' });
      }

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

      totalAmount += ticket.price * quantity;

      bookingItems.push({
        ticket: ticket._id,
        tier: ticket.tier,
        price: ticket.price,
        quantity,
      });
    }

    // Snapshot event data at booking time — survives later event deletion
    const eventSnapshot = {
      artistName: event.artist?.name || event.title || '',
      eventTitle: event.title || '',
      date: event.date || null,
      venueName: event.venue?.name || '',
      venueCity: event.venue?.city || '',
      venueAddress: event.venue?.address || '',
      categoryName: event.category?.name || '',
      imageUrl: event.imageUrl || '',
    };

    const booking = await Booking.create({
      user: req.user._id,
      event: event._id,
      eventSnapshot,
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

// ================= MY BOOKINGS =================
const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate({
        path: 'event',
        populate: [{ path: 'artist' }, { path: 'category' }],
      })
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

// ================= GET SINGLE BOOKING =================
const getBookingById = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate({
        path: 'event',
        populate: [{ path: 'artist' }, { path: 'category' }],
      })
      .populate('items.ticket')
      .populate('user', 'name email');

    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const isOwner =
      booking.user && booking.user._id.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (booking.status === 'confirmed') {
      await ensureIssuedTickets(booking);
    }

    const out = booking.toObject();
    // Replace null event with snapshot fallback
    if (!out.event || !out.event.title) {
      out.event = resolveEvent(booking);
    }

    res.json({ booking: out });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ================= VERIFY (accepts booking ID OR ticket code) =================
const verifyBookingPublic = async (req, res) => {
  try {
    const token = req.params.id;
    if (!token) {
      return res.json({ valid: false, status: 'invalid' });
    }

    let booking = null;
    let specificTicket = null;

    if (token.startsWith('TN-')) {
      booking = await Booking.findOne({ 'issuedTickets.code': token })
        .populate({
          path: 'event',
          populate: [{ path: 'artist' }, { path: 'category' }],
        })
        .populate('user', 'name');

      if (booking) {
        specificTicket = booking.issuedTickets.find((t) => t.code === token);
        if (booking.status === 'confirmed' && !booking.issuedTickets.length) {
          await ensureIssuedTickets(booking);
          specificTicket = booking.issuedTickets.find((t) => t.code === token);
        }
      }
    } else {
      try {
        booking = await Booking.findById(token)
          .populate({
            path: 'event',
            populate: [{ path: 'artist' }, { path: 'category' }],
          })
          .populate('user', 'name');
      } catch {
        booking = null;
      }
    }

    if (!booking) {
      return res.json({ valid: false, status: 'not_found' });
    }

    // Determine validity from booking status
    let statusMessage = 'invalid';
    let valid = false;

    if (booking.status === 'confirmed' && booking.paymentVerified) {
      valid = true;
      statusMessage = 'valid';
    } else if (booking.status === 'pending') {
      statusMessage = 'pending';
    } else if (booking.status === 'cancelled') {
      statusMessage = 'cancelled';
    } else if (booking.status === 'refunded') {
      statusMessage = 'refunded';
    }

    // Prefer populated event; fall back to snapshot
    const eventData = resolveEvent(booking);

    res.json({
      valid,
      status: statusMessage,
      bookingId: booking._id,
      ticket: specificTicket
        ? {
            code: specificTicket.code,
            tier: specificTicket.tier,
            price: specificTicket.price,
            checkedIn: specificTicket.checkedIn || false,
            checkedInAt: specificTicket.checkedInAt || null,
          }
        : null,
      customer: {
        name: booking.user?.name || 'Guest',
      },
      event: eventData,
      totals: {
        totalAmount: booking.totalAmount,
        ticketCount: booking.items?.reduce(
          (s, it) => s + (Number(it.quantity) || 0),
          0
        ),
      },
    });
  } catch (err) {
    if (err.name === 'CastError') {
      return res.json({ valid: false, status: 'not_found' });
    }
    res.status(500).json({ message: err.message });
  }
};

// ================= CHECK-IN =================
const markTicketCheckedIn = async (req, res) => {
  try {
    const { code } = req.params;
    if (!code) return res.status(400).json({ message: 'Ticket code required' });

    const booking = await Booking.findOne({ 'issuedTickets.code': code });
    if (!booking) return res.status(404).json({ message: 'Ticket not found' });

    if (booking.status !== 'confirmed' || !booking.paymentVerified) {
      return res.status(400).json({
        message: 'Ticket cannot be checked in — booking is not confirmed',
      });
    }

    const ticket = booking.issuedTickets.find((t) => t.code === code);
    if (!ticket) return res.status(404).json({ message: 'Ticket not found' });

    if (ticket.checkedIn) {
      return res.status(400).json({
        message: 'Ticket has already been checked in',
        alreadyCheckedIn: true,
        checkedInAt: ticket.checkedInAt,
      });
    }

    ticket.checkedIn = true;
    ticket.checkedInAt = new Date();
    ticket.checkedInBy = req.user._id;
    await booking.save();

    try {
      await AdminLog.create({
        admin: req.user._id,
        adminName: req.user.name || 'Admin',
        action: 'TICKET_CHECKIN',
        details: `${code} — booking ${booking._id}`,
      });
    } catch {
      // ignore
    }

    res.json({
      message: 'Ticket checked in successfully',
      code: ticket.code,
      checkedInAt: ticket.checkedInAt,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ================= CANCEL =================
const cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('event')
      .populate('user', 'name email');

    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const isOwner =
      booking.user && booking.user._id.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) return res.status(403).json({ message: 'Not authorized' });

    if (booking.status !== 'pending') {
      return res
        .status(400)
        .json({ message: 'Only pending bookings can be cancelled' });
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

// ================= REFUND REQUEST =================
const requestRefund = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (booking.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (booking.status !== 'confirmed') {
      return res
        .status(400)
        .json({ message: 'Only confirmed bookings can request a refund' });
    }

    if (['requested', 'approved'].includes(booking.refundStatus || '')) {
      return res
        .status(400)
        .json({ message: 'A refund request is already in progress' });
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
      // ignore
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
  markTicketCheckedIn,
  cancelBooking,
  requestRefund,
  generateTicketCode,
  ensureIssuedTickets,
};