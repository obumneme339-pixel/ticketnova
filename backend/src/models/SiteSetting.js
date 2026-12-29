const mongoose = require('mongoose');

const faqSchema = new mongoose.Schema({
  question: String,
  answer: String,
});

const siteSettingSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: 'global' },
    announcement: { type: String, default: '' },
    supportEmail: { type: String, default: 'support@ticketnova.com' },
    supportTelegram: {
      type: String,
      default: 'https://t.me/globalmanagementbookings',
    },
    terms: { type: String, default: '' },
    faq: [faqSchema],
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SiteSetting', siteSettingSchema);