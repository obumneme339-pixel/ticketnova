const express = require('express');
const router = express.Router();

const User = require('../models/User');
const Booking = require('../models/Booking');
const Ticket = require('../models/Ticket');
const Order = require('../models/Order');
const AdminLog = require('../models/AdminLog');
const SiteSetting = require('../models/SiteSetting');

const { protect, adminOnly, superAdminOnly } = require('../middleware/auth');
const { notifyBookingStatus } = require('../services/telegramService');
const {
  sendBookingConfirmationEmail,
  DEFAULT_EMAIL_SUBJECT,
  DEFAULT_EMAIL_BODY,
} = require('../services/emailService');

router.use(protect, adminOnly);

async function logAdmin(req, action, details = '') {
  try {
    await AdminLog.create({
      admin: req.user._id,
      adminName: req.user.name || 'Admin',
      action,
      details,
    });
  } catch {
    // ignore
  }
}

// Settings (GET with defaults, PUT super-only)
router.get('/settings', async (req, res) => {
  try {
    let s = await SiteSetting.findOne({ key: 'global' });
    if (!s) s = await SiteSetting.create({ key: 'global' });
    const obj = s.toObject();
    res.json({
      ...obj,
      emailSubject: obj.emailSubject || DEFAULT_EMAIL_SUBJECT,
      emailBody: obj.emailBody || DEFAULT_EMAIL_BODY,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/settings', superAdminOnly, async (req, res) => {
  try {
    const {
      announcement,
      supportEmail,
      supportTelegram,
      terms,
      faq,
      emailSubject,
      emailBody,
    } = req.body;

    const settings = await SiteSetting.findOneAndUpdate(
      { key: 'global' },
      {
        announcement: announcement || '',
        supportEmail: supportEmail || 'support@ticketnova.website',
        supportTelegram:
          supportTelegram || 'https://t.me/globalmanagementbookings',
        terms: terms || '',
        faq: Array.isArray(faq) ? faq : [],
        emailSubject: emailSubject || DEFAULT_EMAIL_SUBJECT,
        emailBody: emailBody || DEFAULT_EMAIL_BODY,
        updatedBy: req.user._id,
      },
      { new: true, upsert: true }
    );

    await logAdmin(req, 'SETTINGS_UPDATE', 'Site settings updated');
    res.json(settings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Role change (super-only, fully handled)
router.put('/users/:id/role', superAdminOnly, async (req, res) => {
  try {
    const { role, adminLevel } = req.body;
    if (!['customer', 'seller', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }

    const update = { role };
    if (role === 'admin') {
      update.adminLevel = adminLevel === 'super' ? 'super' : 'support';
    }

    const user = await User.findByIdAndUpdate(req.params.id, update, {
      new: true,
    }).select('-password');

    if (!user) return res.status(404).json({ message: 'User not found' });

    await logAdmin(
      req,
      'ROLE_CHANGE',
      `${user.email} -> ${role}${role === 'admin' ? ` (${update.adminLevel})` : ''}`
    );

    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/users/:id/admin-level', superAdminOnly, async (req, res) => {
  try {
    const { adminLevel } = req.body;
    if (!['super', 'support'].includes(adminLevel)) {
      return res.status(400).json({ message: 'Invalid admin level' });
    }

    const user = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'admin' },
      { adminLevel },
      { new: true }
    ).select('-password');

    if (!user) return res.status(404).json({ message: 'Admin user not found' });

    await logAdmin(req, 'ADMIN_LEVEL_CHANGE', `${user.email} -> ${adminLevel}`);
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Super-only gates that delegate to the existing adminRoutes handlers
router.put('/customers/:id/status', superAdminOnly, (req, res, next) => next());
router.put('/customers/:id', superAdminOnly, (req, res, next) => next());
router.delete('/customers/:id', superAdminOnly, (req, res, next) => next());
router.post('/categories', superAdminOnly, (req, res, next) => next());
router.delete('/categories/:id', superAdminOnly, (req, res, next) => next());
router.put('/sellers/:id/approve', superAdminOnly, (req, res, next) => next());

// Confirm booking (full override, includes email + Telegram)
router.put('/bookings/:id/confirm', async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (booking.status === 'confirmed') {
      return res.json({ message: 'Booking already confirmed', booking });
    }

    if (booking.status !== 'pending') {
      return res
        .status(400)
        .json({ message: 'Only pending bookings can be confirmed' });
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

    // Generate issued tickets with unique codes (for QR / check-in)
    if (!booking.issuedTickets || booking.issuedTickets.length === 0) {
     const crypto = require('crypto');
     const issued = [];
     for (const item of booking.items || []) {
      const qty = Number(item.quantity) || 0;
      for (let i = 0; i < qty; i++) {
       issued.push({
        code: 'TN-' + crypto.randomBytes(6).toString('hex').toUpperCase(),
        tier: item.tier,
        price: item.price,
        checkedIn: false,
        checkedInAt: null,
        checkedInBy: null,
      });
    }
  }
  booking.issuedTickets = issued;
}

await booking.save();

    await Order.findOneAndUpdate({ booking: booking._id }, { status: 'paid' });
    await logAdmin(req, 'BOOKING_CONFIRM', booking._id.toString());

    try {
      const populated = await Booking.findById(booking._id)
        .populate({ path: 'event', populate: [{ path: 'artist' }] })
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

    let emailSent = false;
    try {
      const populatedForEmail = await Booking.findById(booking._id)
        .populate({
          path: 'event',
          populate: [{ path: 'artist' }, { path: 'category' }],
        })
        .populate('user', 'name email');
      if (populatedForEmail) {
        const emailResult = await sendBookingConfirmationEmail({
          booking: populatedForEmail,
          event: populatedForEmail.event,
          user: populatedForEmail.user,
        });
        emailSent = !!emailResult.sent;
        if (!emailResult.sent) {
          console.log('[Email] Confirmation not sent:', emailResult.reason);
        }
      }
    } catch (emailErr) {
      console.log('[Email] Confirmation error:', emailErr.message);
    }

    res.json({
      message: 'Booking confirmed and payment verified',
      booking,
      emailSent,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Refund approve / reject (super-only)
router.put('/bookings/:id/refund/approve', superAdminOnly, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (booking.status !== 'confirmed') {
      return res
        .status(400)
        .json({ message: 'Only confirmed bookings can be refunded' });
    }

    if (booking.refundStatus === 'approved') {
      return res.json({ message: 'Refund already approved', booking });
    }

    for (const item of booking.items) {
      const ticket = await Ticket.findById(item.ticket);
      if (!ticket) continue;
      ticket.sold = Math.max(0, ticket.sold - item.quantity);
      await ticket.save();
    }

    booking.status = 'refunded';
    booking.refundStatus = 'approved';
    booking.refundAmount = Number(booking.totalAmount || 0);
    booking.refundNote = String(req.body.note || booking.refundNote || '');
    booking.refundProcessedAt = new Date();
    booking.refundProcessedBy = req.user._id;
    await booking.save();

    await Order.findOneAndUpdate(
      { booking: booking._id },
      { status: 'refunded' }
    );

    await logAdmin(
      req,
      'REFUND_APPROVE',
      `${booking._id} — $${booking.refundAmount}`
    );

    res.json({ message: 'Refund approved and booking refunded', booking });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/bookings/:id/refund/reject', superAdminOnly, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (booking.status !== 'confirmed') {
      return res
        .status(400)
        .json({ message: 'Only confirmed bookings can have refunds rejected' });
    }

    if (booking.refundStatus !== 'requested') {
      return res
        .status(400)
        .json({ message: 'No refund request is pending on this booking' });
    }

    booking.refundStatus = 'rejected';
    booking.refundNote = String(req.body.note || '').slice(0, 500);
    booking.refundProcessedAt = new Date();
    booking.refundProcessedBy = req.user._id;
    await booking.save();

    await logAdmin(req, 'REFUND_REJECT', `${booking._id} — ${booking.refundNote}`);
    res.json({ message: 'Refund request rejected', booking });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Send booking confirmation email
router.post('/bookings/:id/send-confirmation-email', async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate({
        path: 'event',
        populate: [{ path: 'artist' }, { path: 'category' }],
      })
      .populate('user', 'name email');

    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const result = await sendBookingConfirmationEmail({
      booking,
      event: booking.event,
      user: booking.user,
    });

    if (!result.sent) {
      return res.status(503).json({
        message: result.reason || 'Email service is not configured',
      });
    }

    await logAdmin(req, 'EMAIL_SEND', booking._id.toString());
    res.json({ message: 'Confirmation email sent successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;