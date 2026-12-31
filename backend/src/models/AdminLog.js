const mongoose = require('mongoose');

const adminLogSchema = new mongoose.Schema(
  {
    admin: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    adminName: { type: String, default: 'Admin' },
    category: {
      type: String,
      enum: [
        'auth',
        'booking',
        'customer',
        'event',
        'refund',
        'settings',
        'role',
        'other',
      ],
      default: 'other',
    },
    action: { type: String, required: true },
    details: { type: String, default: '' },
    ip: { type: String, default: '' },
    userAgent: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('AdminLog', adminLogSchema);