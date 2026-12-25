const Event = require('../models/Event');
const Ticket = require('../models/Ticket');
const Artist = require('../models/Artist');
const Category = require('../models/Category');

// GET /api/events
const getEvents = async (req, res) => {
  try {
    const filter = { date: { $gte: new Date() } };

    if (req.query.featured === 'true') filter.featured = true;
    if (req.query.search) {
      filter.title = { $regex: req.query.search, $options: 'i' };
    }

    let events = await Event.find(filter)
      .populate('artist')
      .populate('category')
      .sort({ date: 1 });

    if (req.query.category) {
      events = events.filter(
        (ev) =>
          ev.category &&
          ev.category.slug === req.query.category.toLowerCase()
      );
    }

    const eventIds = events.map((ev) => ev._id);
    const tickets = await Ticket.find({ event: { $in: eventIds } });

    const enriched = events.map((ev) => {
      const evTickets = tickets.filter(
        (t) => t.event.toString() === ev._id.toString()
      );
      const prices = evTickets.map((t) => t.price);
      return {
        ...ev.toObject(),
        startingPrice: prices.length ? Math.min(...prices) : null,
      };
    });

    res.json(enriched);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/events/:id
const getEventById = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate('artist')
      .populate('category');

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const tickets = await Ticket.find({ event: event._id });

    const visibleTickets = tickets.filter(
      (t) => t.tier !== 'meet_greet' || t.isAuthorized === true
    );

    res.json({ event, tickets: visibleTickets });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/events (admin or seller)
// Accepts optional `tickets` array to create ticket tiers in one step
const createEvent = async (req, res) => {
  try {
    const eventData = { ...req.body };

    if (req.user.role === 'seller') {
      eventData.seller = req.user._id;
    }

    const ticketsInput = Array.isArray(eventData.tickets)
      ? eventData.tickets
      : [];
    delete eventData.tickets;

    const event = await Event.create(eventData);

    if (ticketsInput.length > 0) {
      await Ticket.insertMany(
        ticketsInput.map((t) => ({
          event: event._id,
          tier: t.tier,
          price: Number(t.price) || 0,
          quantity: Number(t.quantity) || 0,
          description: t.description || '',
          isAuthorized: t.isAuthorized !== false,
        }))
      );
    }

    res.status(201).json(event);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// PUT /api/events/:id (admin or seller)
const updateEvent = async (req, res) => {
  try {
    const event = await Event.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });
    if (!event) return res.status(404).json({ message: 'Event not found' });
    res.json(event);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// DELETE /api/events/:id
const deleteEvent = async (req, res) => {
  try {
    await Event.findByIdAndDelete(req.params.id);
    await Ticket.deleteMany({ event: req.params.id });
    res.json({ message: 'Event deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getEvents, getEventById, createEvent, updateEvent, deleteEvent };