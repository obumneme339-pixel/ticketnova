const mongoose = require('mongoose');

const tourDatePoolSchema = new mongoose.Schema(
  {
    artist: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Artist',
      required: true,
      index: true,
    },
    date: { type: Date, required: true },
    venueName: { type: String, required: true },
    city: { type: String, required: true },
    address: { type: String, default: '' },
    title: { type: String, required: true },
    imageUrl: { type: String, default: '' },
    promoted: { type: Boolean, default: false },
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      default: null,
    },
  },
  { timestamps: true }
);

tourDatePoolSchema.index({ artist: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('TourDatePool', tourDatePoolSchema);