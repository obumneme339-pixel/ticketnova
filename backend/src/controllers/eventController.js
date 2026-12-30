const Event = require('../models/Event');
const Ticket = require('../models/Ticket');
const Artist = require('../models/Artist');
const Category = require('../models/Category');

const escapeRegex = (text = '') =>
  String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Attach startingPrice + soldCount for a list of events
const attachPricing = async (events) => {
  if (!events || events.length === 0) return [];
  const eventIds = events.map((ev) => ev._id);
  const tickets = await Ticket.find({ event: { $in: eventIds } });

  return events.map((ev) => {
    const evTickets = tickets.filter(
      (t) => t.event.toString() === ev._id.toString()
    );
    const prices = evTickets
      .map((t) => Number(t.price))
      .filter((n) => !Number.isNaN(n));
    const soldCount = evTickets.reduce(
      (sum, t) => sum + Number(t.sold || 0),
      0
    );

    return {
      ...ev.toObject(),
      startingPrice: prices.length ? Math.min(...prices) : null,
      soldCount,
    };
  });
};

// GET /api/events
// Supports: search, category, city, dateFrom, dateTo, minPrice, maxPrice,
// sort (date_asc|date_desc|price_asc|price_desc|popularity|recent), limit, featured, public
const getEvents = async (req, res) => {
  try {
    const now = new Date();
    const isAdmin = req.user && req.user.role === 'admin';
    const forcePublic = req.query.public === 'true';

    const filter = { date: { $gte: now } };

    if (forcePublic || !isAdmin) {
      filter.published = { $ne: false };
    }

    if (req.query.featured === 'true') filter.featured = true;

    if (req.query.category) {
      const cat = await Category.findOne({
        slug: req.query.category.toLowerCase(),
      });
      if (!cat) return res.json([]);
      filter.category = cat._id;
    }

    if (req.query.city && req.query.city.trim()) {
      filter['venue.city'] = {
        $regex: new RegExp(escapeRegex(req.query.city.trim()), 'i'),
      };
    }

    // Date range
    let dateGte = now;
    if (req.query.dateFrom) {
      const d = new Date(req.query.dateFrom);
      if (!isNaN(d) && d > dateGte) dateGte = d;
    }
    const dateFilter = { $gte: dateGte };
    if (req.query.dateTo) {
      const d = new Date(req.query.dateTo);
      if (!isNaN(d)) {
        d.setHours(23, 59, 59, 999);
        dateFilter.$lte = d;
      }
    }
    filter.date = dateFilter;

    let events = await Event.find(filter)
      .populate('artist')
      .populate('category');

    if (req.query.search && req.query.search.trim()) {
      const rx = new RegExp(escapeRegex(req.query.search.trim()), 'i');
      events = events.filter(
        (ev) =>
          rx.test(ev.title || '') ||
          rx.test(ev.artist?.name || '') ||
          rx.test(ev.venue?.name || '') ||
          rx.test(ev.venue?.city || '')
      );
    }

    let enriched = await attachPricing(events);

    if (req.query.minPrice || req.query.maxPrice) {
      const min = req.query.minPrice ? Number(req.query.minPrice) : null;
      const max = req.query.maxPrice ? Number(req.query.maxPrice) : null;
      enriched = enriched.filter((ev) => {
        if (ev.startingPrice == null) return false;
        if (min != null && ev.startingPrice < min) return false;
        if (max != null && ev.startingPrice > max) return false;
        return true;
      });
    }

    const sort = (req.query.sort || 'date_asc').toLowerCase();
    const byDateAsc = (a, b) => new Date(a.date) - new Date(b.date);

    if (sort === 'date_desc') {
      enriched.sort((a, b) => new Date(b.date) - new Date(a.date));
    } else if (sort === 'price_asc') {
      enriched.sort(
        (a, b) =>
          (a.startingPrice ?? Infinity) - (b.startingPrice ?? Infinity) ||
          byDateAsc(a, b)
      );
    } else if (sort === 'price_desc') {
      enriched.sort(
        (a, b) =>
          (b.startingPrice ?? -1) - (a.startingPrice ?? -1) ||
          byDateAsc(a, b)
      );
    } else if (sort === 'popularity') {
      enriched.sort(
        (a, b) => (b.soldCount || 0) - (a.soldCount || 0) || byDateAsc(a, b)
      );
    } else if (sort === 'recent') {
      enriched.sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      );
    } else {
      enriched.sort(byDateAsc);
    }

    const limit = Number(req.query.limit);
    if (limit && limit > 0) enriched = enriched.slice(0, limit);

    res.json(enriched);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/events/meta/summary
const getEventsMeta = async (req, res) => {
  try {
    const now = new Date();
    const events = await Event.find({
      date: { $gte: now },
      published: { $ne: false },
    })
      .populate('category')
      .sort({ date: 1 });

    const categories = await Category.find().sort({ name: 1 });

    const categoriesWithCounts = categories.map((cat) => {
      const catEvents = events.filter(
        (ev) => ev.category && ev.category._id.toString() === cat._id.toString()
      );
      const sample = catEvents.find((ev) => ev.imageUrl) || catEvents[0] || null;
      return {
        _id: cat._id,
        name: cat.name,
        slug: cat.slug,
        count: catEvents.length,
        imageUrl: sample ? sample.imageUrl : '',
      };
    });

    const cityMap = {};
    events.forEach((ev) => {
      const city = ((ev.venue && ev.venue.city) || '').trim();
      if (!city) return;
      cityMap[city] = (cityMap[city] || 0) + 1;
    });

    const cities = Object.keys(cityMap)
      .map((city) => ({ city, count: cityMap[city] }))
      .sort((a, b) => b.count - a.count || a.city.localeCompare(b.city))
      .slice(0, 12);

    res.json({ categories: categoriesWithCounts, cities });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/events/:id/related
const getRelatedEvents = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });

    const now = new Date();

    let related = await Event.find({
      _id: { $ne: event._id },
      date: { $gte: now },
      published: { $ne: false },
      $or: [{ category: event.category }, { artist: event.artist }],
    })
      .populate('artist')
      .populate('category')
      .sort({ date: 1 })
      .limit(4);

    if (related.length < 4) {
      const existingIds = related.map((r) => r._id);
      existingIds.push(event._id);
      const fill = await Event.find({
        _id: { $nin: existingIds },
        date: { $gte: now },
        published: { $ne: false },
      })
        .populate('artist')
        .populate('category')
        .sort({ date: 1 })
        .limit(4 - related.length);
      related = [...related, ...fill];
    }

    const enriched = await attachPricing(related);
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

    const tickets = await Ticket.find({ event: event._id }).sort({ price: 1 });

    const visibleTickets = tickets.filter(
      (t) => t.tier !== 'meet_greet' || t.isAuthorized === true
    );

    res.json({ event, tickets: visibleTickets });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/events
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

// PUT /api/events/:id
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

module.exports = {
  getEvents,
  getEventsMeta,
  getRelatedEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
};