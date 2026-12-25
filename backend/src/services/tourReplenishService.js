const Event = require('../models/Event');
const Ticket = require('../models/Ticket');
const Artist = require('../models/Artist');
const Category = require('../models/Category');
const TourDatePool = require('../models/TourDatePool');

const MIN_UPCOMING_SHOWS = 5;

const PRICES = {
  standard: 500,
  premium: 1000,
  vip: 3200,
  meet_greet: 6200,
};

const MEET_GREET_ARTISTS = ['matt-rife', 'andre-rieu'];

// Exact JamBase trial key (fallback if .env isn't loaded)
const FALLBACK_JAMBASE_KEY =
  'jbd_trial_9U68YESG5xhX_XkRsAlYmeoTMz4Ju34mgX7FTlPZEuHl1';

const FALLBACK_VENUES = [
  { name: 'Grand Arena', city: 'New York, NY', address: '100 Arena Blvd' },
  { name: 'Civic Center', city: 'Chicago, IL', address: '200 Civic Plaza' },
  { name: 'Metropolitan Hall', city: 'Miami, FL', address: '300 Ocean Dr' },
  { name: 'City Stadium', city: 'Los Angeles, CA', address: '400 Stadium Way' },
  { name: 'Waterfront Grounds', city: 'Austin, TX', address: '500 Riverside Dr' },
];

function getJamBaseKey() {
  return process.env.JAMBASE_API_KEY || FALLBACK_JAMBASE_KEY;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function createTicketsForEvent(event, artist) {
  const tiers = [
    {
      tier: 'standard',
      price: PRICES.standard,
      quantity: 100,
      description: 'Standard seating with full event access.',
    },
    {
      tier: 'premium',
      price: PRICES.premium,
      quantity: 50,
      description: 'Premium closer seating and faster entry.',
    },
    {
      tier: 'vip',
      price: PRICES.vip,
      quantity: 20,
      description: 'VIP front section, priority entry, and lounge access.',
    },
  ];

  if (MEET_GREET_ARTISTS.includes(artist.slug)) {
    tiers.push({
      tier: 'meet_greet',
      price: PRICES.meet_greet,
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

  const ids = pastEvents.map((e) => e._id);
  await Ticket.deleteMany({ event: { $in: ids } });
  await Event.deleteMany({ _id: { $in: ids } });

  return ids.length;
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

// Call JamBase /v3/events?artistName=... directly (proven to work)
async function refreshPoolFromJamBase(artistName) {
  const key = getJamBaseKey();
  if (!key) return 0;

  try {
    const artist = await Artist.findOne({ name: artistName });
    if (!artist) return 0;

    const url = `https://api.data.jambase.com/v3/events?artistName=${encodeURIComponent(
      artistName
    )}&perPage=50`;

    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${key}`,
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      console.log(
        `[JamBase] Skipped "${artistName}" (HTTP ${res.status})`
      );
      return 0;
    }

    const data = await res.json();
    const list = data.events || data.items || data.data || [];

    if (!Array.isArray(list) || list.length === 0) {
      console.log(`[JamBase] No upcoming music dates for "${artistName}"`);
      return 0;
    }

    let added = 0;

    for (const ev of list) {
      const rawDate =
        ev.startDate ||
        ev.startDateUTC ||
        ev.date ||
        ev.startTime ||
        ev.start ||
        '';
      const date = new Date(rawDate);
      if (isNaN(date) || date < new Date()) continue;

      const loc = ev.location || ev.venue || {};
      const venueName =
        loc.name || loc.venueName || ev.venueName || 'TBA';

      const cityObj = loc.address?.addressLocality || loc.city || {};
      const regionObj = loc.address?.addressRegion || loc.state || {};

      const cityName =
        typeof cityObj === 'string'
          ? cityObj
          : cityObj.name || loc.cityName || '';
      const regionName =
        typeof regionObj === 'string'
          ? regionObj
          : regionObj.name || loc.stateName || '';

      const city =
        [cityName, regionName].filter(Boolean).join(', ') || 'TBA';

      const address =
        loc.address?.streetAddress ||
        loc.streetAddress ||
        loc.address ||
        '';

      const title = ev.name || ev.title || `${artistName}: Live Tour`;

      let imageUrl = artist.imageUrl || '';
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
          address,
          title,
          imageUrl,
          promoted: false,
        });
        added++;
      }
    }

    if (added > 0) {
      console.log(
        `[JamBase] ✅ Added ${added} new future date(s) for ${artistName}`
      );
    } else {
      console.log(`[JamBase] 0 new dates added for ${artistName}`);
    }

    return added;
  } catch (err) {
    console.log(`[JamBase] Sync error for ${artistName}:`, err.message);
    return 0;
  }
}

let replenishTimer = null;

function startReplenishScheduler(intervalMs = 60 * 60 * 1000) {
  const run = async () => {
    try {
      const removed = await cleanupPastEvents();
      if (removed > 0) {
        console.log(`[replenish] Removed ${removed} past event(s)`);
      }

      // Only query JamBase for artists in the Concerts and Music category
      if (getJamBaseKey()) {
        const musicCategory = await Category.findOne({
          slug: 'concerts-and-music',
        });

        const artists = await Artist.find();

        for (const artist of artists) {
          const isMusic =
            musicCategory &&
            artist.category &&
            artist.category.toString() === musicCategory._id.toString();

          if (!isMusic) continue; // skip comedy, sports, theatre, festivals

          await refreshPoolFromJamBase(artist.name);
          await sleep(1200); // polite delay so JamBase doesn't return 400/429
        }
      } else {
        console.log(
          '[replenish] No JamBase key available — using pool/fallback only'
        );
      }

      await replenishAllArtists(MIN_UPCOMING_SHOWS);
    } catch (err) {
      console.error('[replenish] Scheduler error:', err.message);
    }
  };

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