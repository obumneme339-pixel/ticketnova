const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    contactEmail: { type: String, default: '' },
    items: [
      {
        ticket: { type: mongoose.Schema.Types.ObjectId, ref: 'Ticket' },
        tier: String,
        price: Number,
        quantity: Number,
      },
    ],
    totalAmount: { type: Number, required: true },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'cancelled', 'refunded'],
      default: 'pending',
    },
    paymentIntentId: { type: String, default: null },
    paymentVerified: { type: Boolean, default: false },

    refundStatus: {
      type: String,
      enum: ['none', 'requested', 'approved', 'rejected'],
      default: 'none',
    },
    refundReason: { type: String, default: '' },
    refundNote: { type: String, default: '' },
    refundAmount: { type: Number, default: 0 },
    refundRequestedAt: { type: Date, default: null },
    refundProcessedAt: { type: Date, default: null },
    refundProcessedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Booking', bookingSchema);