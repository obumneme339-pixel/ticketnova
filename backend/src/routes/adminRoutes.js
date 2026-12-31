const express = require('express');
const router = express.Router();

const User = require('../models/User');
const Seller = require('../models/Seller');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const Artist = require('../models/Artist');
const Ticket = require('../models/Ticket');
const Order = require('../models/Order');
const Category = require('../models/Category');
const TourDatePool = require('../models/TourDatePool');
const AdminLog = require('../models/AdminLog');
const SiteSetting = require('../models/SiteSetting');

const {
  cleanupPastEvents,
  replenishAllArtists,
} = require('../services/tourReplenishService');
const { notifyBookingStatus } = require('../services/telegramService');
const {
  sendBookingEmail,
  buildDefaultTemplates,
  getSmtpConfig,
} = require('../services/emailService');

const {
  protect,
  adminOnly,
  superAdminOnly,
} = require('../middleware/auth');

router.use(protect, adminOnly);

async function logActivity(req, action, details = '', category = 'other') {
  try {
    await AdminLog.create({
      admin: req.user._id,
      adminName: req.user.name || 'Admin',
      category,
      action,
      details,
      ip:
        req.headers['x-forwarded-for']?.toString().split(',')[0].trim() ||
        req.socket?.remoteAddress ||
        '',
      userAgent: req.headers['user-agent'] || '',
    });
  } catch {
    // ignore
  }
}

// ================= STATS + OVERVIEW =================
router.get('/stats', async (req, res) => {
  try {
    const [
      users,
      events,
      artists,
      bookings,
      sellers,
      confirmedBookings,
      pendingBookings,
      cancelledBookings,
      refundRequests,
    ] = await Promise.all([
      User.countDocuments({ role: 'customer' }),
      Event.countDocuments(),
      Artist.countDocuments(),
      Booking.countDocuments(),
      Seller.countDocuments(),
      Booking.find({ status: 'confirmed' }),
      Booking.countDocuments({ status: 'pending' }),
      Booking.countDocuments({ status: 'cancelled' }),
      Booking.countDocuments({ refundStatus: 'requested' }),
    ]);

    const totalRevenue = confirmedBookings.reduce(
      (sum, b) => sum + Number(b.totalAmount || 0),
      0
    );

    const tickets = await Ticket.find();
    const availableTickets = tickets.reduce(
      (sum, t) => sum + Math.max(0, (t.quantity || 0) - (t.sold || 0)),
      0
    );

    res.json({
      users,
      events,
      artists,
      bookings,
      sellers,
      totalRevenue,
      pendingBookings,
      confirmedBookings: confirmedBookings.length,
      cancelledBookings,
      availableTickets,
      refundRequests,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/overview', async (req, res) => {
  try {
    const range = (req.query.range || 'daily').toLowerCase();

    const [statsRes, recentBookings, recentCustomers, recentActivity, allBookings] =
      await Promise.all([
        (async () => {
          const [users, events, artists, bookings, sellers] = await Promise.all([
            User.countDocuments({ role: 'customer' }),
            Event.countDocuments(),
            Artist.countDocuments(),
            Booking.countDocuments(),
            Seller.countDocuments(),
          ]);
          const confirmed = await Booking.find({ status: 'confirmed' });
          const pendingBookings = await Booking.countDocuments({
            status: 'pending',
          });
          const cancelledBookings = await Booking.countDocuments({
            status: 'cancelled',
          });
          const refundRequests = await Booking.countDocuments({
            refundStatus: 'requested',
          });
          const totalRevenue = confirmed.reduce(
            (s, b) => s + Number(b.totalAmount || 0),
            0
          );
          const tickets = await Ticket.find();
          const availableTickets = tickets.reduce(
            (s, t) => s + Math.max(0, (t.quantity || 0) - (t.sold || 0)),
            0
          );
          return {
            users,
            events,
            artists,
            bookings,
            sellers,
            totalRevenue,
            pendingBookings,
            confirmedBookings: confirmed.length,
            cancelledBookings,
            availableTickets,
            refundRequests,
          };
        })(),
        Booking.find()
          .populate('user', 'name email')
          .populate('event', 'title date')
          .sort({ createdAt: -1 })
          .limit(6),
        User.find({ role: 'customer' })
          .select('-password')
          .sort({ createdAt: -1 })
          .limit(6),
        AdminLog.find().sort({ createdAt: -1 }).limit(10),
        Booking.find().select('totalAmount status createdAt'),
      ]);

    const now = new Date();
    const buckets = [];

    if (range === 'daily') {
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() - i);
        buckets.push({
          label: d.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
          }),
          start: d,
          end: new Date(d.getTime() + 24 * 60 * 60 * 1000),
          revenue: 0,
          bookings: 0,
        });
      }
    } else if (range === 'weekly') {
      for (let i = 3; i >= 0; i--) {
        const start = new Date(now);
        start.setHours(0, 0, 0, 0);
        start.setDate(start.getDate() - (i * 7 + 6));
        const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);
        buckets.push({
          label: `Week ${4 - i}`,
          start,
          end,
          revenue: 0,
          bookings: 0,
        });
      }
    } else {
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const end = new Date(d.getFullYear(), d.getMonth() + 1, 1);
        buckets.push({
          label: d.toLocaleDateString('en-US', { month: 'short' }),
          start: d,
          end,
          revenue: 0,
          bookings: 0,
        });
      }
    }

    allBookings.forEach((b) => {
      const created = new Date(b.createdAt);
      const bucket = buckets.find((bk) => created >= bk.start && created < bk.end);
      if (!bucket) return;
      bucket.bookings += 1;
      if (b.status === 'confirmed') {
        bucket.revenue += Number(b.totalAmount || 0);
      }
    });

    res.json({
      stats: statsRes,
      trend: buckets.map(({ label, revenue, bookings }) => ({
        label,
        revenue,
        bookings,
      })),
      recentBookings,
      recentCustomers,
      recentActivity,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ================= USERS / ROLES / STAFF LEVEL =================
router.get('/users', async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/users/:id/role', superAdminOnly, async (req, res) => {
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
    await logActivity(req, 'ROLE_CHANGE', `${user.email} -> ${role}`, 'role');
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Update adminLevel (Super Admin vs Support Staff)
router.put('/users/:id/admin-level', superAdminOnly, async (req, res) => {
  try {
    const { adminLevel } = req.body;
    if (!['super_admin', 'support_staff'].includes(adminLevel)) {
      return res.status(400).json({ message: 'Invalid admin level' });
    }

    const user = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'admin' },
      { adminLevel },
      { new: true }
    ).select('-password');

    if (!user) {
      return res
        .status(404)
        .json({ message: 'Admin user not found' });
    }

    await logActivity(
      req,
      'ADMIN_LEVEL_CHANGE',
      `${user.email} -> ${adminLevel}`,
      'role'
    );
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ================= CUSTOMERS =================
router.get('/customers', async (req, res) => {
  try {
    const { search, status } = req.query;
    const filter = { role: 'customer' };

    if (status) filter.accountStatus = status;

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

router.get('/customers/:id', async (req, res) => {
  try {
    const customer = await User.findOne({
      _id: req.params.id,
      role: 'customer',
    }).select('-password');

    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    const bookings = await Booking.find({ user: customer._id })
      .populate('event', 'title date venue')
      .sort({ createdAt: -1 });

    const totalSpent = bookings
      .filter((b) => b.status === 'confirmed')
      .reduce((s, b) => s + Number(b.totalAmount || 0), 0);

    res.json({
      customer,
      stats: {
        bookingsCount: bookings.length,
        totalSpent,
      },
      bookings,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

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

    if (name && name.trim()) customer.name = name.trim();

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
      customer.password = password;
    }

    await customer.save();
    await logActivity(req, 'CUSTOMER_UPDATE', customer.email, 'customer');

    const safe = await User.findById(customer._id).select('-password');
    res.json({ message: 'Customer updated successfully', customer: safe });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.put('/customers/:id/status', async (req, res) => {
  try {
    const { accountStatus } = req.body;
    if (!['active', 'suspended'].includes(accountStatus)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const customer = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'customer' },
      { accountStatus },
      { new: true }
    ).select('-password');

    if (!customer) return res.status(404).json({ message: 'Customer not found' });

    await logActivity(
      req,
      accountStatus === 'suspended' ? 'CUSTOMER_SUSPEND' : 'CUSTOMER_ACTIVATE',
      customer.email,
      'customer'
    );
    res.json({ message: `Customer set to ${accountStatus}`, customer });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/customers/:id', superAdminOnly, async (req, res) => {
  try {
    const customer = await User.findOne({
      _id: req.params.id,
      role: 'customer',
    });

    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    await Booking.deleteMany({ user: customer._id });
    await Order.deleteMany({ user: customer._id });
    await User.findByIdAndDelete(customer._id);

    await logActivity(req, 'CUSTOMER_DELETE', customer.email, 'customer');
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
    await logActivity(req, 'SELLER_APPROVE', seller.businessName, 'other');
    res.json(seller);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ================= BOOKINGS =================
router.get('/bookings', async (req, res) => {
  try {
    const { search, status, refund } = req.query;
    const filter = {};
    if (status && status !== 'all') filter.status = status;
    if (refund && refund !== 'all') filter.refundStatus = refund;

    let bookings = await Booking.find(filter)
      .populate('user', 'name email')
      .populate({
        path: 'event',
        populate: { path: 'artist' },
      })
      .sort({ createdAt: -1 });

    if (search && search.trim()) {
      const rx = new RegExp(search.trim(), 'i');
      bookings = bookings.filter(
        (b) =>
          rx.test(b._id.toString()) ||
          rx.test(b.user?.name || '') ||
          rx.test(b.user?.email || '') ||
          rx.test(b.contactEmail || '') ||
          rx.test(b.event?.title || '')
      );
    }

    res.json(bookings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/bookings/export', async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate('user', 'name email')
      .populate('event', 'title')
      .sort({ createdAt: -1 });

    const header =
      'Booking ID,Customer,Email,Event,Total,Status,Refund Status,Verified,Created At\n';
    const rows = bookings
      .map((b) =>
        [
          b._id,
          `"${(b.user?.name || '').replace(/"/g, '""')}"`,
          `"${(b.contactEmail || b.user?.email || '').replace(/"/g, '""')}"`,
          `"${(b.event?.title || '').replace(/"/g, '""')}"`,
          b.totalAmount || 0,
          b.status,
          b.refundStatus || 'none',
          b.paymentVerified ? 'Yes' : 'No',
          new Date(b.createdAt).toISOString(),
        ].join(',')
      )
      .join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename=ticketnova-bookings.csv'
    );
    res.send(header + rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Confirm booking + send email + telegram
router.put('/bookings/:id/confirm', async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (booking.status === 'confirmed') {
      return res.json({ message: 'Booking already confirmed', booking });
    }
    if (booking.status === 'cancelled') {
      return res
        .status(400)
        .json({ message: 'Cannot confirm a cancelled booking' });
    }

    for (const item of booking.items) {
      const ticket = await Ticket.findById(item.ticket);
      if (!ticket) continue;
      if (ticket.quantity - ticket.sold < item.quantity) {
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

    await Order.findOneAndUpdate({ booking: booking._id }, { status: 'paid' });

    await logActivity(
      req,
      'BOOKING_CONFIRM',
      booking._id.toString(),
      'booking'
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

    // Payment confirmed email
    try {
      await sendBookingEmail({
        bookingId: booking._id,
        templateKey: 'paymentConfirmed',
      });
    } catch (emailErr) {
      console.log('[Email confirm error]', emailErr.message);
    }

    res.json({ message: 'Booking confirmed and payment verified', booking });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/bookings/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    if (!['pending', 'confirmed', 'cancelled'].includes(status)) {
      return res.status(400).json({ message: 'Invalid booking status' });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (booking.status === status) {
      return res.json({ message: 'Status unchanged', booking });
    }

    if (status === 'confirmed' && booking.status === 'pending') {
      for (const item of booking.items) {
        const ticket = await Ticket.findById(item.ticket);
        if (!ticket) continue;
        if (ticket.quantity - ticket.sold < item.quantity) {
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
      booking.paymentVerified = true;
      await Order.findOneAndUpdate(
        { booking: booking._id },
        { status: 'paid' }
      );
    }

    if (status === 'cancelled' && booking.status === 'confirmed') {
      for (const item of booking.items) {
        const ticket = await Ticket.findById(item.ticket);
        if (!ticket) continue;
        ticket.sold = Math.max(0, ticket.sold - item.quantity);
        await ticket.save();
      }
    }

    if (status === 'cancelled') {
      await Order.findOneAndUpdate(
        { booking: booking._id },
        { status: 'refunded' }
      );
    }

    booking.status = status;
    await booking.save();

    await logActivity(
      req,
      `BOOKING_${status.toUpperCase()}`,
      booking._id.toString(),
      'booking'
    );

    if (status === 'cancelled') {
      try {
        await sendBookingEmail({
          bookingId: booking._id,
          templateKey: 'bookingCancelled',
        });
      } catch {
        // ignore
      }
    }

    res.json({ message: `Booking marked as ${status}`, booking });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Resend confirmation email (uses emailService — honest about SMTP)
router.post('/bookings/:id/resend-email', async (req, res) => {
  try {
    const { templateKey } = req.body;
    const allowed = [
      'bookingConfirmation',
      'paymentConfirmed',
      'bookingCancelled',
      'refundApproved',
    ];
    const key = allowed.includes(templateKey)
      ? templateKey
      : 'bookingConfirmation';

    const result = await sendBookingEmail({
      bookingId: req.params.id,
      templateKey: key,
    });

    await logActivity(
      req,
      'BOOKING_EMAIL_RESEND',
      `${req.params.id} (${key}) -> ${result.sent ? 'sent' : result.reason}`,
      'booking'
    );

    if (!result.sent) {
      return res.status(400).json({
        message: result.reason || 'Email could not be sent',
      });
    }

    res.json({ message: `Email sent to ${result.to}` });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ================= REFUND WORKFLOW =================
// Approve or reject a refund request
router.put('/bookings/:id/refund', superAdminOnly, async (req, res) => {
  try {
    const { decision, note, amount } = req.body; // decision: 'approve' | 'reject'
    if (!['approve', 'reject'].includes(decision)) {
      return res
        .status(400)
        .json({ message: 'Decision must be approve or reject' });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (booking.refundStatus !== 'requested') {
      return res.status(400).json({
        message: 'No pending refund request on this booking',
      });
    }

    if (decision === 'approve') {
      const refundAmount =
        amount != null
          ? Number(amount)
          : Number(booking.refundAmount || booking.totalAmount || 0);

      booking.refundStatus = 'approved';
      booking.refundAmount = refundAmount;
      booking.refundProcessedAt = new Date();
      booking.refundAdminNote = note || '';
      booking.status = 'cancelled';
      booking.refundHistory = booking.refundHistory || [];
      booking.refundHistory.push({
        action: 'approved',
        amount: refundAmount,
        note: note || '',
        byUser: req.user._id,
        byName: req.user.name || 'Super Admin',
      });

      // Restore sold count if it had been confirmed
      if (booking.paymentVerified) {
        for (const item of booking.items) {
          const ticket = await Ticket.findById(item.ticket);
          if (!ticket) continue;
          ticket.sold = Math.max(0, ticket.sold - item.quantity);
          await ticket.save();
        }
      }

      await Order.findOneAndUpdate(
        { booking: booking._id },
        { status: 'refunded' }
      );

      await booking.save();

      await logActivity(
        req,
        'REFUND_APPROVED',
        `${booking._id} — $${refundAmount}`,
        'refund'
      );

      try {
        await sendBookingEmail({
          bookingId: booking._id,
          templateKey: 'refundApproved',
        });
      } catch {
        // ignore
      }
    } else {
      booking.refundStatus = 'rejected';
      booking.refundProcessedAt = new Date();
      booking.refundAdminNote = note || '';
      booking.refundHistory = booking.refundHistory || [];
      booking.refundHistory.push({
        action: 'rejected',
        amount: 0,
        note: note || '',
        byUser: req.user._id,
        byName: req.user.name || 'Super Admin',
      });
      await booking.save();

      await logActivity(
        req,
        'REFUND_REJECTED',
        `${booking._id} — ${note || 'no note'}`,
        'refund'
      );
    }

    res.json({
      message:
        decision === 'approve'
          ? 'Refund approved and booking cancelled'
          : 'Refund request rejected',
      booking,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ================= CATEGORIES =================
router.get('/categories', async (req, res) => {
  try {
    const categories = await Category.find().sort({ name: 1 });
    res.json(categories);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/categories', async (req, res) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Category name is required' });
    }
    const slug = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const cat = await Category.create({ name: name.trim(), slug });
    await logActivity(req, 'CATEGORY_CREATE', cat.name, 'event');
    res.status(201).json(cat);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/categories/:id', superAdminOnly, async (req, res) => {
  try {
    await Category.findByIdAndDelete(req.params.id);
    await logActivity(req, 'CATEGORY_DELETE', req.params.id, 'event');
    res.json({ message: 'Category deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ================= EVENTS PUBLISH / ARCHIVE =================
router.put('/events/:id/publish', async (req, res) => {
  try {
    const { published } = req.body;
    const event = await Event.findByIdAndUpdate(
      req.params.id,
      { published: !!published },
      { new: true }
    );
    if (!event) return res.status(404).json({ message: 'Event not found' });
    await logActivity(
      req,
      published ? 'EVENT_PUBLISH' : 'EVENT_UNPUBLISH',
      event.title,
      'event'
    );
    res.json(event);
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

    await logActivity(req, 'POOL_ADD', `${title} — ${city}`, 'event');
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
    await logActivity(req, 'POOL_DELETE', req.params.id, 'event');
    res.json({ message: 'Pool date deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/replenish', async (req, res) => {
  try {
    const removed = await cleanupPastEvents();
    await replenishAllArtists(5);
    await logActivity(
      req,
      'REPLENISH_RUN',
      `Removed ${removed} past events`,
      'event'
    );
    res.json({
      message: `Replenish complete. Removed ${removed} past event(s) and ensured 5 upcoming shows per artist.`,
      removed,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ================= CONTENT / SETTINGS / EMAIL TEMPLATES =================
router.get('/settings', async (req, res) => {
  try {
    let settings = await SiteSetting.findOne({ key: 'global' });
    if (!settings) {
      settings = await SiteSetting.create({ key: 'global' });
    }
    const defaults = buildDefaultTemplates();
    const mergedTemplates = {
      bookingConfirmation:
        settings.emailTemplates?.bookingConfirmation ||
        defaults.bookingConfirmation,
      paymentConfirmed:
        settings.emailTemplates?.paymentConfirmed ||
        defaults.paymentConfirmed,
      bookingCancelled:
        settings.emailTemplates?.bookingCancelled ||
        defaults.bookingCancelled,
      refundApproved:
        settings.emailTemplates?.refundApproved || defaults.refundApproved,
    };

    res.json({
      ...settings.toObject(),
      emailTemplates: mergedTemplates,
      smtpConfigured: !!getSmtpConfig(),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/settings', async (req, res) => {
  try {
    const {
      announcement,
      supportEmail,
      supportTelegram,
      terms,
      faq,
      emailTemplates,
    } = req.body;

    const settings = await SiteSetting.findOneAndUpdate(
      { key: 'global' },
      {
        announcement,
        supportEmail,
        supportTelegram,
        terms,
        faq: Array.isArray(faq) ? faq : [],
        emailTemplates: {
          bookingConfirmation: emailTemplates?.bookingConfirmation || '',
          paymentConfirmed: emailTemplates?.paymentConfirmed || '',
          bookingCancelled: emailTemplates?.bookingCancelled || '',
          refundApproved: emailTemplates?.refundApproved || '',
        },
        updatedBy: req.user._id,
      },
      { new: true, upsert: true }
    );

    await logActivity(req, 'SETTINGS_UPDATE', 'Site settings updated', 'settings');
    res.json(settings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ================= ADMIN PROFILE / PASSWORD =================
router.put('/profile', async (req, res) => {
  try {
    const { name, email, currentPassword, newPassword } = req.body;
    const admin = await User.findById(req.user._id);
    if (!admin) return res.status(404).json({ message: 'Admin not found' });

    if (name && name.trim()) admin.name = name.trim();

    if (email && email.trim()) {
      const cleanEmail = email.trim().toLowerCase();
      if (cleanEmail !== admin.email) {
        const existing = await User.findOne({ email: cleanEmail });
        if (existing && existing._id.toString() !== admin._id.toString()) {
          return res.status(400).json({ message: 'Email already in use' });
        }
        admin.email = cleanEmail;
      }
    }

    if (newPassword && newPassword.trim().length > 0) {
      if (!currentPassword) {
        return res
          .status(400)
          .json({ message: 'Current password is required to change password' });
      }
      const ok = await admin.matchPassword(currentPassword);
      if (!ok) {
        return res
          .status(400)
          .json({ message: 'Current password is incorrect' });
      }
      if (newPassword.length < 6) {
        return res
          .status(400)
          .json({ message: 'New password must be at least 6 characters' });
      }
      admin.password = newPassword;
    }

    await admin.save();
    await logActivity(req, 'ADMIN_PROFILE_UPDATE', admin.email, 'auth');

    res.json({
      message: 'Profile updated successfully',
      user: {
        _id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        adminLevel: admin.adminLevel,
      },
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.get('/activity', async (req, res) => {
  try {
    const logs = await AdminLog.find().sort({ createdAt: -1 }).limit(100);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Admin login history only
router.get('/login-history', async (req, res) => {
  try {
    const logs = await AdminLog.find({ action: 'ADMIN_LOGIN' })
      .sort({ createdAt: -1 })
      .limit(100);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;