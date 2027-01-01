const express = require('express');
const router = express.Router();

const {
  getTicketById,
  createTicket,
  updateTicket,
} = require('../controllers/ticketController');

const { protect, sellerOnly } = require('../middleware/auth');

// Public — used by Checkout page
router.get('/:id', getTicketById);

// Protected — admin or seller only
router.post('/', protect, sellerOnly, createTicket);
router.put('/:id', protect, sellerOnly, updateTicket);

module.exports = router;