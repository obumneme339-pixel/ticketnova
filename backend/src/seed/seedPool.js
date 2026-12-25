const mongoose = require('mongoose');
const Artist = require('../models/Artist');
const TourDatePool = require('../models/TourDatePool');

const MONGO_URI =
  'mongodb://enehsomto778_db_user:SOMTO82231@ac-wmzgpoi-shard-00-00.kmnhoyd.mongodb.net:27017,ac-wmzgpoi-shard-00-01.kmnhoyd.mongodb.net:27017,ac-wmzgpoi-shard-00-02.kmnhoyd.mongodb.net:27017/ticketnova?ssl=true&replicaSet=atlas-oo018h-shard-0&authSource=admin';

async function seedPool() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB for pool seeding...');

    const mattRife = await Artist.findOne({ slug: 'matt-rife' });
    if (!mattRife) {
      console.log('Matt Rife artist not found. Run seed.js first.');
      process.exit(1);
    }

    // Real upcoming Matt Rife: Stay Golden World Tour dates
    const dates = [
      {
        date: new Date('2026-12-27T20:00:00Z'),
        venueName: 'Mortgage Matchup Center',
        city: 'Phoenix, AZ',
        address: '201 E Jefferson St',
      },
      {
        date: new Date('2026-12-26T20:00:00Z'),
        venueName: 'Smoothie King Center',
        city: 'New Orleans, LA',
        address: '1501 Dave Dixon Dr',
      },
      {
        date: new Date('2027-01-07T20:00:00Z'),
        venueName: 'United Center',
        city: 'Chicago, IL',
        address: '1901 W Madison St',
      },
      {
        date: new Date('2027-01-08T20:00:00Z'),
        venueName: 'Food City Center',
        city: 'Knoxville, TN',
        address: '1600 Phillip Fulmer Way',
      },
      {
        date: new Date('2027-01-09T20:00:00Z'),
        venueName: 'FedExForum',
        city: 'Memphis, TN',
        address: '191 Beale St',
      },
      {
        date: new Date('2027-01-10T19:00:00Z'),
        venueName: 'Von Braun Center Propst Arena',
        city: 'Huntsville, AL',
        address: '700 Monroe St SW',
      },
      {
        date: new Date('2027-02-23T20:00:00Z'),
        venueName: 'Bridgestone Arena',
        city: 'Nashville, TN',
        address: '501 Broadway',
      },
    ];

    let added = 0;

    for (const d of dates) {
      const res = await TourDatePool.updateOne(
        {
          artist: mattRife._id,
          date: d.date,
          venueName: d.venueName,
        },
        {
          $setOnInsert: {
            artist: mattRife._id,
            date: d.date,
            venueName: d.venueName,
            city: d.city,
            address: d.address,
            title: 'Matt Rife: Stay Golden World Tour',
            imageUrl: mattRife.imageUrl || '',
            promoted: false,
          },
        },
        { upsert: true }
      );

      if (res.upsertedCount > 0) added++;
    }

    console.log(`Pool seeded: ${added} new Matt Rife date(s)`);
    console.log('✅ Pool seed complete!');
    process.exit(0);
  } catch (err) {
    console.error('Pool seed error:', err.message);
    process.exit(1);
  }
}

seedPool();