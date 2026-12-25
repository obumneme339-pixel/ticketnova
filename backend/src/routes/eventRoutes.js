const express = require('express');
const router = express.Router();

const {
  getEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
} = require('../controllers/eventController');

const { protect, adminOnly, sellerOnly } = require('../middleware/auth');

router.get('/', getEvents);
router.get('/:id', getEventById);

router.post('/', protect, sellerOnly, createEvent);
router.put('/:id', protect, sellerOnly, updateEvent);
router.delete('/:id', protect, adminOnly, deleteEvent);

module.exports = router;