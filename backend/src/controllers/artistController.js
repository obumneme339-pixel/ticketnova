const Artist = require('../models/Artist');
const Category = require('../models/Category');
const Event = require('../models/Event');
const Ticket = require('../models/Ticket');

// Priority artists always shown as Featured on Home page
const PRIORITY_FEATURED_SLUGS = [
  'matt-rife',
  'andre-rieu',
  'midnight-symphony',
  'city-arena-basketball',
];

// GET /api/artists
const getArtists = async (req, res) => {
  try {
    const filter = {};

    if (req.query.search) {
      filter.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { bio: { $regex: req.query.search, $options: 'i' } },
      ];
    }

    let artists = await Artist.find(filter).populate('category');

    if (req.query.category) {
      artists = artists.filter(
        (a) =>
          a.category &&
          a.category.slug === req.query.category.toLowerCase()
      );
    }

    const now = new Date();
    const enriched = [];

    for (const artist of artists) {
      const events = await Event.find({
        artist: artist._id,
        date: { $gte: now },
        status: 'upcoming',
      }).sort({ date: 1 });

      const eventIds = events.map((e) => e._id);
      const tickets = eventIds.length
        ? await Ticket.find({ event: { $in: eventIds } })
        : [];

      const prices = tickets.map((t) => t.price);
      const nextEvent = events[0] || null;
      const featuredByEvent = events.some((e) => e.featured);
      const featured =
        featuredByEvent || PRIORITY_FEATURED_SLUGS.includes(artist.slug);

      enriched.push({
        ...artist.toObject(),
        showCount: events.length,
        nextEventDate: nextEvent ? nextEvent.date : null,
        nextVenue: nextEvent
          ? `${nextEvent.venue.name}, ${nextEvent.venue.city}`
          : '',
        startingPrice: prices.length ? Math.min(...prices) : null,
        featured,
      });
    }

    res.json(enriched);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/artists/:slug
const getArtistBySlug = async (req, res) => {
  try {
    const artist = await Artist.findOne({ slug: req.params.slug }).populate(
      'category'
    );

    if (!artist) {
      return res.status(404).json({ message: 'Artist not found' });
    }

    const events = await Event.find({
      artist: artist._id,
      date: { $gte: new Date() },
      status: 'upcoming',
    })
      .populate('category')
      .sort({ date: 1 });

    const eventIds = events.map((e) => e._id);
    const tickets = eventIds.length
      ? await Ticket.find({ event: { $in: eventIds } })
      : [];

    const enrichedEvents = events.map((ev) => {
      const evTickets = tickets.filter(
        (t) => t.event.toString() === ev._id.toString()
      );
      const prices = evTickets.map((t) => t.price);
      return {
        ...ev.toObject(),
        startingPrice: prices.length ? Math.min(...prices) : null,
      };
    });

    res.json({ artist, events: enrichedEvents });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/artists (admin)
const createArtist = async (req, res) => {
  try {
    const { name, slug, category, bio, imageUrl } = req.body;

    const cleanSlug =
      slug ||
      name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

    const artist = await Artist.create({
      name,
      slug: cleanSlug,
      category,
      bio: bio || '',
      imageUrl: imageUrl || '',
    });

    res.status(201).json(artist);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// PUT /api/artists/:id (admin)
const updateArtist = async (req, res) => {
  try {
    const artist = await Artist.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });
    if (!artist) {
      return res.status(404).json({ message: 'Artist not found' });
    }
    res.json(artist);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// DELETE /api/artists/:id (admin)
const deleteArtist = async (req, res) => {
  try {
    await Artist.findByIdAndDelete(req.params.id);
    res.json({ message: 'Artist deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  getArtists,
  getArtistBySlug,
  createArtist,
  updateArtist,
  deleteArtist,
};