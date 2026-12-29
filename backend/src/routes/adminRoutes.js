const express = require('express');
const router = express.Router();

const User = require('../models/User');
const Seller = require('../models/Seller');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const Artist = require('../models/Artist');
const Ticket = require('../models/Ticket');
const Order = require('../models/Order');
const TourDatePool = require('../models/TourDatePool');
const {
  cleanupPastEvents,
  replenishAllArtists,
} = require('../services/tourReplenishService');
const { notifyBookingStatus } = require('../services/telegramService');

const { protect, adminOnly } = require('../middleware/auth');

router.use(protect, adminOnly);

// ================= STATS =================
router.get('/stats', async (req, res) => {
  try {
    const [users, events, artists, bookings, sellers] = await Promise.all([
      User.countDocuments(),
      Event.countDocuments(),
      Artist.countDocuments(),
      Booking.countDocuments(),
      Seller.countDocuments(),
    ]);
    res.json({ users, events, artists, bookings, sellers });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ================= USERS / ROLES =================
router.get('/users', async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/users/:id/role', async (req, res) => {
  try {
    const { role } = req.body;
    if (!['customer', 'seller', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    ).select('-password');

    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ================= CUSTOMER MANAGEMENT =================

// GET /api/admin/customers?search=...
router.get('/customers', async (req, res) => {
  try {
    const { search } = req.query;
    const filter = { role: 'customer' };

    if (search && search.trim()) {
      const rx = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: rx }, { email: rx }];
    }

    const customers = await User.find(filter)
      .select('-password')
      .sort({ createdAt: -1 });

    res.json(customers);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/admin/customers/:id
router.get('/customers/:id', async (req, res) => {
  try {
    const customer = await User.findOne({
      _id: req.params.id,
      role: 'customer',
    }).select('-password');

    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    const [bookingsCount, orders] = await Promise.all([
      Booking.countDocuments({ user: customer._id }),
      Booking.find({ user: customer._id }).select('totalAmount status'),
    ]);

    const totalSpent = orders
      .filter((b) => b.status === 'confirmed')
      .reduce((sum, b) => sum + Number(b.totalAmount || 0), 0);

    res.json({
      customer,
      stats: {
        bookingsCount,
        totalSpent,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/admin/customers/:id
router.put('/customers/:id', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const customer = await User.findOne({
      _id: req.params.id,
      role: 'customer',
    });

    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    if (name && name.trim()) {
      customer.name = name.trim();
    }

    if (email && email.trim()) {
      const cleanEmail = email.trim().toLowerCase();
      if (cleanEmail !== customer.email) {
        const existing = await User.findOne({ email: cleanEmail });
        if (existing && existing._id.toString() !== customer._id.toString()) {
          return res
            .status(400)
            .json({ message: 'Email is already used by another account' });
        }
        customer.email = cleanEmail;
      }
    }

    if (password && password.trim().length > 0) {
      if (password.length < 6) {
        return res
          .status(400)
          .json({ message: 'Password must be at least 6 characters' });
      }
      customer.password = password; // hashed by pre-save hook
    }

    await customer.save();

    const safe = await User.findById(customer._id).select('-password');
    res.json({ message: 'Customer updated successfully', customer: safe });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/admin/customers/:id
router.delete('/customers/:id', async (req, res) => {
  try {
    const customer = await User.findOne({
      _id: req.params.id,
      role: 'customer',
    });

    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    // Clean up related bookings and orders
    await Booking.deleteMany({ user: customer._id });
    await Order.deleteMany({ user: customer._id });
    await User.findByIdAndDelete(customer._id);

    res.json({ message: 'Customer account deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ================= SELLERS =================
router.get('/sellers', async (req, res) => {
  try {
    const sellers = await Seller.find().populate('user', 'name email');
    res.json(sellers);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/sellers/:id/approve', async (req, res) => {
  try {
    const seller = await Seller.findByIdAndUpdate(
      req.params.id,
      { approved: true },
      { new: true }
    );
    if (!seller) return res.status(404).json({ message: 'Seller not found' });
    res.json(seller);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ================= BOOKINGS =================
router.get('/bookings', async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate('user', 'name email')
      .populate('event', 'title date venue')
      .sort({ createdAt: -1 });
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/bookings/:id/confirm', async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (booking.status === 'confirmed') {
      return res.json({ message: 'Booking already confirmed', booking });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({
        message: 'Cannot confirm a cancelled booking',
      });
    }

    for (const item of booking.items) {
      const ticket = await Ticket.findById(item.ticket);
      if (!ticket) continue;

      const available = ticket.quantity - ticket.sold;
      if (available < item.quantity) {
        return res.status(400).json({
          message: `Not enough tickets available for ${ticket.tier}`,
        });
      }
    }

    for (const item of booking.items) {
      const ticket = await Ticket.findById(item.ticket);
      if (!ticket) continue;

      ticket.sold += item.quantity;
      await ticket.save();
    }

    booking.status = 'confirmed';
    booking.paymentVerified = true;
    await booking.save();

    await Order.findOneAndUpdate(
      { booking: booking._id },
      { status: 'paid' }
    );

    try {
      const populated = await Booking.findById(booking._id)
        .populate('event')
        .populate('user', 'name email');
      if (populated) {
        await notifyBookingStatus({
          booking: populated,
          event: populated.event,
          user: populated.user,
          status: 'confirmed',
        });
      }
    } catch (tgErr) {
      console.log('[Telegram confirm notify error]', tgErr.message);
    }

    res.json({
      message: 'Booking confirmed and payment verified',
      booking,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ================= TOUR DATE POOL =================
router.get('/pool', async (req, res) => {
  try {
    const pool = await TourDatePool.find()
      .populate('artist', 'name slug')
      .sort({ date: 1 });
    res.json(pool);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/pool', async (req, res) => {
  try {
    const { artist, date, title, venueName, city, address, imageUrl } = req.body;

    if (!artist || !date || !title || !venueName || !city) {
      return res.status(400).json({
        message: 'Artist, date, title, venue name, and city are required',
      });
    }

    const poolItem = await TourDatePool.create({
      artist,
      date: new Date(date),
      title,
      venueName,
      city,
      address: address || '',
      imageUrl: imageUrl || '',
      promoted: false,
    });

    res.status(201).json(poolItem);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({
        message: 'This artist already has a pool date at that exact time',
      });
    }
    res.status(400).json({ message: err.message });
  }
});

router.delete('/pool/:id', async (req, res) => {
  try {
    await TourDatePool.findByIdAndDelete(req.params.id);
    res.json({ message: 'Pool date deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/replenish', async (req, res) => {
  try {
    const removed = await cleanupPastEvents();
    await replenishAllArtists(5);
    res.json({
      message: `Replenish complete. Removed ${removed} past event(s) and ensured 5 upcoming shows per artist.`,
      removed,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;