const express = require('express');
const router = express.Router();

const {
  getEvents,
  getEventsMeta,
  getRelatedEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
} = require('../controllers/eventController');

const {
  protect,
  optionalAuth,
  adminOnly,
  sellerOnly,
} = require('../middleware/auth');

router.get('/', optionalAuth, getEvents);
router.get('/meta/summary', getEventsMeta);
router.get('/:id/related', getRelatedEvents);
router.get('/:id', getEventById);

router.post('/', protect, sellerOnly, createEvent);
router.put('/:id', protect, sellerOnly, updateEvent);
router.delete('/:id', protect, adminOnly, deleteEvent);

module.exports = router;