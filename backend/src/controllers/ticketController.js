const Ticket = require('../models/Ticket');
const Event = require('../models/Event');

// GET /api/tickets/:id
const getTicketById = async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ message: 'Ticket not found' });

    const event = await Event.findById(ticket.event)
      .populate('artist')
      .populate('category');

    if (!event) return res.status(404).json({ message: 'Event not found' });

    res.json({ ticket, event });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/tickets (admin or seller)
const createTicket = async (req, res) => {
  try {
    const ticket = await Ticket.create(req.body);
    res.status(201).json(ticket);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// PUT /api/tickets/:id (admin or seller)
const updateTicket = async (req, res) => {
  try {
    const ticket = await Ticket.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });
    if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
    res.json(ticket);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

module.exports = { getTicketById, createTicket, updateTicket };