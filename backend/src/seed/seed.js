require('dotenv').config();

const mongoose = require('mongoose');

const Category = require('../models/Category');
const Artist = require('../models/Artist');
const Event = require('../models/Event');
const Ticket = require('../models/Ticket');
const User = require('../models/User');
const TourDatePool = require('../models/TourDatePool');
const { replenishAllArtists } = require('../services/tourReplenishService');

const FALLBACK_MONGO_URI =
  'mongodb://enehsomto778_db_user:SOMTO82231@ac-wmzgpoi-shard-00-00.kmnhoyd.mongodb.net:27017,ac-wmzgpoi-shard-00-01.kmnhoyd.mongodb.net:27017,ac-wmzgpoi-shard-00-02.kmnhoyd.mongodb.net:27017/ticketnova?ssl=true&replicaSet=atlas-oo018h-shard-0&authSource=admin';

// Helper: add days to current date
function futureDate(addDays) {
  const d = new Date();
  d.setDate(d.getDate() + addDays);
  d.setHours(20, 0, 0, 0);
  return d;
}

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI || FALLBACK_MONGO_URI);
    console.log('Connected to MongoDB for seeding...');

    // Clear existing data
    await Category.deleteMany({});
    await Artist.deleteMany({});
    await Event.deleteMany({});
    await Ticket.deleteMany({});
    await TourDatePool.deleteMany({});

    // 1. Admin user
    const adminExists = await User.findOne({ email: 'admin@ticketnova.com' });
    if (!adminExists) {
      await User.create({
        name: 'TicketNova Admin',
        email: 'admin@ticketnova.com',
        password: 'admin123',
        role: 'admin',
      });
      console.log('Admin account created: admin@ticketnova.com / admin123');
    }

    // 2. Categories
    const categories = await Category.insertMany([
      { name: 'Concerts and Music', slug: 'concerts-and-music' },
      { name: 'Comedy', slug: 'comedy' },
      { name: 'Sports', slug: 'sports' },
      { name: 'Theatre', slug: 'theatre' },
      { name: 'Festivals', slug: 'festivals' },
      { name: 'Other Live Events', slug: 'other-live-events' },
    ]);
    console.log('Categories created:', categories.length);

    const catBySlug = {};
    categories.forEach((c) => {
      catBySlug[c.slug] = c;
    });

    // 3. Artists
    const artists = await Artist.insertMany([
      {
        name: 'Matt Rife',
        slug: 'matt-rife',
        category: catBySlug['comedy']._id,
        bio: 'Stand-up comedian known for his sharp crowd work and relatable humor. Currently on the Stay Golden World Tour.',
        imageUrl: '/matt-rife.jpg',
      },
      {
        name: 'André Rieu',
        slug: 'andre-rieu',
        category: catBySlug['concerts-and-music']._id,
        bio: 'World-renowned Dutch violinist and conductor famous for his spectacular Johann Strauss Orchestra concerts.',
        imageUrl:
          'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?auto=format&fit=crop&w=1200&q=80',
      },
      {
        name: 'The Midnight Symphony',
        slug: 'midnight-symphony',
        category: catBySlug['concerts-and-music']._id,
        bio: 'Immersive live orchestral concert experience featuring iconic film scores.',
        imageUrl:
          'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1200&q=80',
      },
      {
        name: 'City Arena Basketball',
        slug: 'city-arena-basketball',
        category: catBySlug['sports']._id,
        bio: 'Championship basketball live at the arena.',
        imageUrl:
          'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1200&q=80',
      },
      {
        name: 'Broadway Spotlight',
        slug: 'broadway-spotlight',
        category: catBySlug['theatre']._id,
        bio: 'Award-winning theatrical stage production.',
        imageUrl:
          'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=1200&q=80',
      },
      {
        name: 'Summer Sound Festival',
        slug: 'summer-sound-festival',
        category: catBySlug['festivals']._id,
        bio: 'Live bands, DJs, food, and outdoor festival energy.',
        imageUrl:
          'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&w=1200&q=80',
      },
    ]);
    console.log('Artists created:', artists.length);

    const artistBySlug = {};
    artists.forEach((a) => {
      artistBySlug[a.slug] = a;
    });

    // 4. Seed 10 future tour dates per artist into TourDatePool
    const poolEntries = [];

    // Matt Rife — Stay Golden World Tour (starting Dec 26, 2026)
    const mattRifeDates = [
      { offset: 1, venue: 'Mortgage Matchup Center', city: 'Phoenix, AZ', addr: '201 E Jefferson St' },
      { offset: 2, venue: 'Mortgage Matchup Center', city: 'Phoenix, AZ', addr: '201 E Jefferson St' },
      { offset: 5, venue: 'Smoothie King Center', city: 'New Orleans, LA', addr: '1501 Dave Dixon Dr' },
      { offset: 13, venue: 'United Center', city: 'Chicago, IL', addr: '1901 W Madison St' },
      { offset: 14, venue: 'Food City Center', city: 'Knoxville, TN', addr: '1600 Phillip Fulmer Way' },
      { offset: 15, venue: 'FedExForum', city: 'Memphis, TN', addr: '191 Beale St' },
      { offset: 16, venue: 'Von Braun Center Propst Arena', city: 'Huntsville, AL', addr: '700 Monroe St SW' },
      { offset: 24, venue: 'Bridgestone Arena', city: 'Nashville, TN', addr: '501 Broadway' },
      { offset: 34, venue: 'Crypto.com Arena', city: 'Los Angeles, CA', addr: '1111 S Figueroa St' },
      { offset: 44, venue: 'Madison Square Garden', city: 'New York, NY', addr: '4 Pennsylvania Plaza' },
    ];

    mattRifeDates.forEach((d) => {
      poolEntries.push({
        artist: artistBySlug['matt-rife']._id,
        date: futureDate(d.offset),
        venueName: d.venue,
        city: d.city,
        address: d.addr,
        title: 'Matt Rife: Stay Golden World Tour',
        imageUrl: '/matt-rife.jpg',
        promoted: false,
      });
    });

    // André Rieu
    const andreDates = [
      { offset: 20, venue: 'Metropolitan Concert Arena', city: 'Miami, FL', addr: '500 Ocean Drive' },
      { offset: 40, venue: 'Civic Opera House', city: 'Chicago, IL', addr: '20 N Wacker Dr' },
      { offset: 60, venue: 'Symphony Hall', city: 'Boston, MA', addr: '301 Massachusetts Ave' },
      { offset: 80, venue: 'Walt Disney Concert Hall', city: 'Los Angeles, CA', addr: '111 S Grand Ave' },
      { offset: 100, venue: 'Carnegie Hall', city: 'New York, NY', addr: '881 7th Ave' },
      { offset: 120, venue: 'Kennedy Center', city: 'Washington, DC', addr: '2700 F St NW' },
      { offset: 140, venue: 'Ryman Auditorium', city: 'Nashville, TN', addr: '116 5th Ave N' },
      { offset: 160, venue: 'Orpheum Theatre', city: 'San Francisco, CA', addr: '1192 Market St' },
      { offset: 180, venue: 'Fox Theatre', city: 'Atlanta, GA', addr: '660 Peachtree St NE' },
      { offset: 200, venue: 'Bass Concert Hall', city: 'Austin, TX', addr: '2350 Robert Dedman Dr' },
    ];

    andreDates.forEach((d) => {
      poolEntries.push({
        artist: artistBySlug['andre-rieu']._id,
        date: futureDate(d.offset),
        venueName: d.venue,
        city: d.city,
        address: d.addr,
        title: 'André Rieu & His Johann Strauss Orchestra',
        imageUrl: artistBySlug['andre-rieu'].imageUrl,
        promoted: false,
      });
    });

    // The Midnight Symphony
    const symphonyDates = [
      { offset: 12, venue: 'Civic Music Hall', city: 'Chicago, IL', addr: '88 Lakefront Blvd' },
      { offset: 28, venue: 'Symphony Center', city: 'San Francisco, CA', addr: '201 Van Ness Ave' },
      { offset: 48, venue: 'Meyerson Symphony Center', city: 'Dallas, TX', addr: '2301 Flora St' },
      { offset: 70, venue: 'Severance Music Center', city: 'Cleveland, OH', addr: '11001 Euclid Ave' },
      { offset: 95, venue: 'Benaroya Hall', city: 'Seattle, WA', addr: '200 University St' },
      { offset: 115, venue: 'Schermerhorn Symphony Center', city: 'Nashville, TN', addr: '1 Symphony Pl' },
      { offset: 135, venue: 'Kauffman Center', city: 'Kansas City, MO', addr: '1601 Broadway Blvd' },
      { offset: 155, venue: 'Strathmore Music Center', city: 'North Bethesda, MD', addr: '5301 Tuckerman Ln' },
      { offset: 175, venue: 'Hill Auditorium', city: 'Ann Arbor, MI', addr: '825 N University Ave' },
      { offset: 195, venue: 'Sursa Performance Hall', city: 'Muncie, IN', addr: '1809 W Riverside Ave' },
    ];

    symphonyDates.forEach((d) => {
      poolEntries.push({
        artist: artistBySlug['midnight-symphony']._id,
        date: futureDate(d.offset),
        venueName: d.venue,
        city: d.city,
        address: d.addr,
        title: 'Midnight Symphony: Film & Orchestra Night',
        imageUrl: artistBySlug['midnight-symphony'].imageUrl,
        promoted: false,
      });
    });

    // City Arena Basketball
    const basketballDates = [
      { offset: 8, venue: 'City Arena', city: 'Los Angeles, CA', addr: '111 Arena Plaza' },
      { offset: 15, venue: 'Chase Center', city: 'San Francisco, CA', addr: '1 Warriors Way' },
      { offset: 22, venue: 'Madison Square Garden', city: 'New York, NY', addr: '4 Pennsylvania Plaza' },
      { offset: 30, venue: 'TD Garden', city: 'Boston, MA', addr: '100 Legends Way' },
      { offset: 42, venue: 'United Center', city: 'Chicago, IL', addr: '1901 W Madison St' },
      { offset: 55, venue: 'Fiserv Forum', city: 'Milwaukee, WI', addr: '1111 Vel R Phillips Ave' },
      { offset: 68, venue: 'Footprint Center', city: 'Phoenix, AZ', addr: '201 E Jefferson St' },
      { offset: 82, venue: 'Ball Arena', city: 'Denver, CO', addr: '1000 Chopper Cir' },
      { offset: 98, venue: 'American Airlines Center', city: 'Dallas, TX', addr: '2500 Victory Ave' },
      { offset: 112, venue: 'Kaseya Center', city: 'Miami, FL', addr: '601 Biscayne Blvd' },
    ];

    basketballDates.forEach((d) => {
      poolEntries.push({
        artist: artistBySlug['city-arena-basketball']._id,
        date: futureDate(d.offset),
        venueName: d.venue,
        city: d.city,
        address: d.addr,
        title: 'Championship Basketball Finals',
        imageUrl: artistBySlug['city-arena-basketball'].imageUrl,
        promoted: false,
      });
    });

    // Broadway Spotlight
    const theatreDates = [
      { offset: 10, venue: 'Royal Theatre', city: 'New York, NY', addr: '210 W 45th St' },
      { offset: 25, venue: 'Ahmanson Theatre', city: 'Los Angeles, CA', addr: '135 N Grand Ave' },
      { offset: 40, venue: 'Cadillac Palace Theatre', city: 'Chicago, IL', addr: '151 W Randolph St' },
      { offset: 58, venue: 'Orpheum Theatre', city: 'San Francisco, CA', addr: '1192 Market St' },
      { offset: 75, venue: 'Bass Concert Hall', city: 'Austin, TX', addr: '2350 Robert Dedman Dr' },
      { offset: 92, venue: 'Fox Theatre', city: 'Atlanta, GA', addr: '660 Peachtree St NE' },
      { offset: 110, venue: 'Keller Auditorium', city: 'Portland, OR', addr: '222 SW Clay St' },
      { offset: 130, venue: 'Paramount Theatre', city: 'Seattle, WA', addr: '911 Pine St' },
      { offset: 150, venue: 'Buell Theatre', city: 'Denver, CO', addr: '1350 Curtis St' },
      { offset: 170, venue: 'Mahalia Jackson Theater', city: 'New Orleans, LA', addr: '1419 Basin St' },
    ];

    theatreDates.forEach((d) => {
      poolEntries.push({
        artist: artistBySlug['broadway-spotlight']._id,
        date: futureDate(d.offset),
        venueName: d.venue,
        city: d.city,
        address: d.addr,
        title: 'Broadway Spotlight: Opening Night',
        imageUrl: artistBySlug['broadway-spotlight'].imageUrl,
        promoted: false,
      });
    });

    // Summer Sound Festival
    const festivalDates = [
      { offset: 18, venue: 'Waterfront Festival Grounds', city: 'Austin, TX', addr: '300 Riverside Park' },
      { offset: 45, venue: 'Golden Gate Park', city: 'San Francisco, CA', addr: '501 Stanyan St' },
      { offset: 75, venue: 'Grant Park', city: 'Chicago, IL', addr: '337 E Randolph St' },
      { offset: 105, venue: 'Centennial Olympic Park', city: 'Atlanta, GA', addr: '265 Park Ave W NW' },
      { offset: 135, venue: 'Zilker Park', city: 'Austin, TX', addr: '2100 Barton Springs Rd' },
      { offset: 165, venue: 'Bayside Park', city: 'Miami, FL', addr: '1075 Biscayne Blvd' },
      { offset: 195, venue: 'Liberty State Park', city: 'Jersey City, NJ', addr: '200 Morris Pesin Dr' },
      { offset: 225, venue: 'Sahara Park', city: 'Las Vegas, NV', addr: '1 Festival Way' },
      { offset: 255, venue: 'Discovery Park', city: 'Sacramento, CA', addr: '1600 Garden Hwy' },
      { offset: 285, venue: 'Fair Park', city: 'Dallas, TX', addr: '1121 1st Ave' },
    ];

    festivalDates.forEach((d) => {
      poolEntries.push({
        artist: artistBySlug['summer-sound-festival']._id,
        date: futureDate(d.offset),
        venueName: d.venue,
        city: d.city,
        address: d.addr,
        title: 'Summer Sound Festival 2027',
        imageUrl: artistBySlug['summer-sound-festival'].imageUrl,
        promoted: false,
      });
    });

    await TourDatePool.insertMany(poolEntries);
    console.log('TourDatePool entries created:', poolEntries.length);

    // 5. Promote 5 upcoming shows per artist
    await replenishAllArtists(5);

    const totalEvents = await Event.countDocuments();
    const totalTickets = await Ticket.countDocuments();

    console.log('Active upcoming events:', totalEvents);
    console.log('Tickets created:', totalTickets);
    console.log('✅ Seed complete! All artists have 5 rolling upcoming shows.');

    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err.message);
    process.exit(1);
  }
}

seed();