const Event = require('../models/Event');
const Ticket = require('../models/Ticket');
const Artist = require('../models/Artist');
const Category = require('../models/Category');
const TourDatePool = require('../models/TourDatePool');

const MIN_UPCOMING_SHOWS = 5;
const MEET_GREET_ARTISTS = ['matt-rife', 'andre-rieu'];

// Per-artist pricing — VIP = 2300 (Matt) / 2000 (André)
const ARTIST_PRICING = {
  'matt-rife': { standard: 500, premium: 1000, vip: 2300, meet_greet: 4600 },
  'andre-rieu': { standard: 500, premium: 1000, vip: 2000, meet_greet: 4000 },
  'midnight-symphony': { standard: 450, premium: 1200, vip: 2800 },
  'city-arena-basketball': { standard: 400, premium: 1100, vip: 2500 },
  'broadway-spotlight': { standard: 520, premium: 1400, vip: 3200 },
  'summer-sound-festival': { standard: 480, premium: 1500, vip: 3400 },
};

function getPricing(artist) {
  return (
    ARTIST_PRICING[artist.slug] || {
      standard: 500,
      premium: 1000,
      vip: 2300,
    }
  );
}

const FALLBACK_VENUES = [
  { name: 'Grand Arena', city: 'New York, NY', address: '100 Arena Blvd' },
  { name: 'Civic Center', city: 'Chicago, IL', address: '200 Civic Plaza' },
  { name: 'Metropolitan Hall', city: 'Miami, FL', address: '300 Ocean Dr' },
  { name: 'City Stadium', city: 'Los Angeles, CA', address: '400 Stadium Way' },
  { name: 'Waterfront Grounds', city: 'Austin, TX', address: '500 Riverside Dr' },
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Daily call tracker (in-memory) so we never exceed ~800 calls/month
let jamBaseCallsToday = 0;
let jamBaseDayStamp = new Date().toDateString();
const JAMBASE_DAILY_LIMIT = 30; // 30/day × 30 days = 900 (safe under 1000/month)

function canCallJamBase() {
  const today = new Date().toDateString();
  if (today !== jamBaseDayStamp) {
    jamBaseDayStamp = today;
    jamBaseCallsToday = 0;
  }
  return jamBaseCallsToday < JAMBASE_DAILY_LIMIT;
}

function bumpJamBaseCalls() {
  jamBaseCallsToday += 1;
}

async function createTicketsForEvent(event, artist) {
  const prices = getPricing(artist);

  const tiers = [
    {
      tier: 'standard',
      price: prices.standard,
      quantity: 100,
      description: 'Standard seating with full event access.',
    },
    {
      tier: 'premium',
      price: prices.premium,
      quantity: 50,
      description: 'Premium closer seating and faster entry.',
    },
    {
      tier: 'vip',
      price: prices.vip,
      quantity: 20,
      description: 'VIP front section, priority entry, and lounge access.',
    },
  ];

  if (MEET_GREET_ARTISTS.includes(artist.slug) && prices.meet_greet) {
    tiers.push({
      tier: 'meet_greet',
      price: prices.meet_greet,
      quantity: 10,
      description: 'Official Meet & Greet package with photo opportunity.',
    });
  }

  await Ticket.insertMany(
    tiers.map((t) => ({
      ...t,
      event: event._id,
      isAuthorized: true,
    }))
  );
}

async function cleanupPastEvents() {
  const now = new Date();
  const pastEvents = await Event.find({ date: { $lt: now } }).select('_id');

  if (pastEvents.length === 0) return 0;

  // Require Booking here so we can check references
  const Booking = require('../models/Booking');

  let removed = 0;

  for (const past of pastEvents) {
    // Does any booking reference this event?
    const hasBookings = await Booking.exists({ event: past._id });

    if (hasBookings) {
      // Keep the event, but mark it completed so it stops appearing publicly
      await Event.findByIdAndUpdate(past._id, { status: 'completed' });
      // Do NOT delete its tickets — they are historical record for the booking
      continue;
    }

    // Safe to delete events that have no bookings
    await Ticket.deleteMany({ event: past._id });
    await Event.findByIdAndDelete(past._id);
    removed++;
  }

  return removed;
}

async function generateFallbackPoolItem(artist) {
  const now = new Date();

  const lastEvent = await Event.findOne({
    artist: artist._id,
    date: { $gte: now },
  }).sort({ date: -1 });

  const baseDate = lastEvent ? new Date(lastEvent.date) : new Date(now);
  if (!lastEvent) {
    baseDate.setDate(baseDate.getDate() + 7);
  } else {
    const intervalDays = artist.slug === 'summer-sound-festival' ? 14 : 10;
    baseDate.setDate(baseDate.getDate() + intervalDays);
  }

  baseDate.setHours(20, 0, 0, 0);

  let candidateDate = new Date(baseDate);
  let exists = await TourDatePool.findOne({
    artist: artist._id,
    date: candidateDate,
  });

  while (exists) {
    candidateDate.setDate(candidateDate.getDate() + 7);
    exists = await TourDatePool.findOne({
      artist: artist._id,
      date: candidateDate,
    });
  }

  const count = await Event.countDocuments({ artist: artist._id });
  const venue = FALLBACK_VENUES[count % FALLBACK_VENUES.length];

  return await TourDatePool.create({
    artist: artist._id,
    date: candidateDate,
    venueName: venue.name,
    city: venue.city,
    address: venue.address,
    title: `${artist.name}: Live Tour`,
    imageUrl: artist.imageUrl || '',
    promoted: false,
  });
}

async function replenishArtist(artist, minShows = MIN_UPCOMING_SHOWS) {
  const now = new Date();

  let upcoming = await Event.countDocuments({
    artist: artist._id,
    date: { $gte: now },
    status: 'upcoming',
  });

  while (upcoming < minShows) {
    let poolItem = await TourDatePool.findOne({
      artist: artist._id,
      date: { $gte: now },
      promoted: false,
    }).sort({ date: 1 });

    if (!poolItem) {
      poolItem = await generateFallbackPoolItem(artist);
    }

    const event = await Event.create({
      title: poolItem.title,
      description: poolItem.title,
      artist: artist._id,
      category: artist.category,
      venue: {
        name: poolItem.venueName,
        city: poolItem.city,
        address: poolItem.address,
      },
      date: poolItem.date,
      imageUrl: poolItem.imageUrl || artist.imageUrl || '',
      featured: false,
      status: 'upcoming',
    });

    await createTicketsForEvent(event, artist);

    poolItem.promoted = true;
    poolItem.event = event._id;
    await poolItem.save();

    upcoming += 1;
    console.log(
      `[replenish] Added ${artist.name} — ${poolItem.title} on ${poolItem.date.toDateString()}`
    );
  }

  return upcoming;
}

async function replenishAllArtists(minShows = MIN_UPCOMING_SHOWS) {
  const artists = await Artist.find();

  for (const artist of artists) {
    await replenishArtist(artist, minShows);
  }
}

async function refreshPoolFromJamBase(artistName) {
  const key = process.env.JAMBASE_API_KEY;
  if (!key) {
    console.log('[JamBase] No JAMBASE_API_KEY env var set');
    return 0;
  }

  if (!canCallJamBase()) {
    console.log(
      `[JamBase] Daily cap reached (${JAMBASE_DAILY_LIMIT}) — skipping ${artistName}`
    );
    return 0;
  }

  try {
    const artist = await Artist.findOne({ name: artistName });
    if (!artist) return 0;

    const url = `https://api.data.jambase.com/v3/events?artistName=${encodeURIComponent(
      artistName
    )}&perPage=100`;

    bumpJamBaseCalls();

    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${key}`,
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      console.log(`[JamBase] Request failed for ${artistName}: ${res.status}`);
      return 0;
    }

    const data = await res.json();
    const list = data.events || data.items || data.data || [];
    let added = 0;

    for (const ev of list) {
      const rawDate = ev.startDate || ev.startTime || ev.date || '';
      const date = new Date(rawDate);
      if (isNaN(date) || date < new Date()) continue;

      // Developer plan only returns events up to ~6 months ahead
      const sixMonthsFromNow = new Date();
      sixMonthsFromNow.setMonth(sixMonthsFromNow.getMonth() + 7);
      if (date > sixMonthsFromNow) continue;

      const venue = ev.venue || {};
      const venueName = venue.name || ev.venueName || 'TBA';
      const city =
        venue.city?.name ||
        venue.city ||
        [venue.city, venue.state].filter(Boolean).join(', ') ||
        'TBA';

      const title = ev.title || ev.name || `${artistName}: Live Tour`;

      let imageUrl =
        (ev.image && (ev.image.url || ev.image)) || artist.imageUrl || '';

      if (artist.slug === 'matt-rife' && !imageUrl) {
        imageUrl = '/matt-rife.jpg';
      }

      const exists = await TourDatePool.findOne({
        artist: artist._id,
        date,
      });

      if (!exists) {
        await TourDatePool.create({
          artist: artist._id,
          date,
          venueName,
          city,
          address: venue.address || '',
          title,
          imageUrl,
          promoted: false,
        });
        added++;
      }
    }

    if (added > 0) {
      console.log(`[JamBase] Added ${added} new future date(s) for ${artistName}`);
    } else {
      console.log(`[JamBase] 0 new dates for ${artistName}`);
    }
    return added;
  } catch (err) {
    console.log(`[JamBase] Sync error for ${artistName}:`, err.message);
    return 0;
  }
}

let replenishTimer = null;

/**
 * Runs every 24 hours (not hourly) to stay well under the
 * JamBase Developer plan's 1,000 calls/month limit.
 */
function startReplenishScheduler(intervalMs = 24 * 60 * 60 * 1000) {
  const run = async () => {
    try {
      const removed = await cleanupPastEvents();
      if (removed > 0) {
        console.log(`[replenish] Removed ${removed} past event(s)`);
      }

      if (process.env.JAMBASE_API_KEY) {
        const musicCategory = await Category.findOne({
          slug: 'concerts-and-music',
        });
        const artists = await Artist.find();
        for (const artist of artists) {
          const isMusic =
            musicCategory &&
            artist.category &&
            artist.category.toString() === musicCategory._id.toString();
          if (!isMusic) continue;
          await refreshPoolFromJamBase(artist.name);
          await sleep(1200);
        }
      } else {
        console.log(
          '[replenish] No JamBase key loaded — using pool/fallback only'
        );
      }

      await replenishAllArtists(MIN_UPCOMING_SHOWS);
    } catch (err) {
      console.error('[replenish] Scheduler error:', err.message);
    }
  };

  // First run 3 seconds after server starts (so new dates sync on deploy)
  setTimeout(run, 3000);

  if (replenishTimer) clearInterval(replenishTimer);
  replenishTimer = setInterval(run, intervalMs);
}

module.exports = {
  MIN_UPCOMING_SHOWS,
  cleanupPastEvents,
  replenishArtist,
  replenishAllArtists,
  refreshPoolFromJamBase,
  startReplenishScheduler,
};