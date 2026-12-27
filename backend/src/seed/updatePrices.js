require('dotenv').config();

const mongoose = require('mongoose');
const Event = require('../models/Event');
const Ticket = require('../models/Ticket');
const Artist = require('../models/Artist'); // ✅ registers Artist model

const FALLBACK_MONGO_URI =
  'mongodb://enehsomto778_db_user:SOMTO82231@ac-wmzgpoi-shard-00-00.kmnhoyd.mongodb.net:27017,ac-wmzgpoi-shard-00-01.kmnhoyd.mongodb.net:27017,ac-wmzgpoi-shard-00-02.kmnhoyd.mongodb.net:27017/ticketnova?ssl=true&replicaSet=atlas-oo018h-shard-0&authSource=admin';

const ARTIST_PRICING = {
  'matt-rife': { standard: 500, premium: 2300, vip: 3900, meet_greet: 4600 },
  'andre-rieu': { standard: 500, premium: 2000, vip: 3500, meet_greet: 4000 },
  'midnight-symphony': { standard: 450, premium: 1200, vip: 2800 },
  'city-arena-basketball': { standard: 400, premium: 1100, vip: 2500 },
  'broadway-spotlight': { standard: 520, premium: 1400, vip: 3200 },
  'summer-sound-festival': { standard: 480, premium: 1500, vip: 3400 },
};

async function updatePrices() {
  try {
    await mongoose.connect(process.env.MONGO_URI || FALLBACK_MONGO_URI);
    console.log('Connected to MongoDB');

    const events = await Event.find().populate('artist');
    let updatedCount = 0;
    let eventCount = 0;

    for (const ev of events) {
      if (!ev.artist) continue;
      const prices = ARTIST_PRICING[ev.artist.slug];
      if (!prices) continue;

      const tickets = await Ticket.find({ event: ev._id });
      let changed = false;

      for (const t of tickets) {
        let newPrice = null;
        if (t.tier === 'standard') newPrice = prices.standard;
        else if (t.tier === 'premium') newPrice = prices.premium;
        else if (t.tier === 'vip') newPrice = prices.vip;
        else if (t.tier === 'meet_greet' && prices.meet_greet)
          newPrice = prices.meet_greet;

        if (newPrice && t.price !== newPrice) {
          t.price = newPrice;
          await t.save();
          updatedCount++;
          changed = true;
        }
      }

      if (changed) {
        eventCount++;
        console.log(`Updated prices for ${ev.artist.name} — ${ev.title}`);
      }
    }

    console.log('───────────────────────────────');
    console.log(`Events updated:  ${eventCount}`);
    console.log(`Tickets updated: ${updatedCount}`);
    console.log('───────────────────────────────');
    console.log('✅ Price update complete!');

    process.exit(0);
  } catch (err) {
    console.error('Update prices error:', err.message);
    process.exit(1);
  }
}

updatePrices();