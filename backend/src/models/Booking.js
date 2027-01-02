const mongoose = require('mongoose');

const issuedTicketSchema = new mongoose.Schema({
  code: { type: String, required: true },
  tier: { type: String, required: true },
  price: { type: Number, required: true },
  checkedIn: { type: Boolean, default: false },
  checkedInAt: { type: Date, default: null },
  checkedInBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
});

const eventSnapshotSchema = new mongoose.Schema(
  {
    artistName: { type: String, default: '' },
    eventTitle: { type: String, default: '' },
    date: { type: Date, default: null },
    venueName: { type: String, default: '' },
    venueCity: { type: String, default: '' },
    venueAddress: { type: String, default: '' },
    categoryName: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    eventSnapshot: { type: eventSnapshotSchema, default: () => ({}) },
    contactEmail: { type: String, default: '' },
    items: [
      {
        ticket: { type: mongoose.Schema.Types.ObjectId, ref: 'Ticket' },
        tier: String,
        price: Number,
        quantity: Number,
      },
    ],
    issuedTickets: [issuedTicketSchema],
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
    refundProcessedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

bookingSchema.index({ 'issuedTickets.code': 1 });

module.exports = mongoose.model('Booking', bookingSchema);