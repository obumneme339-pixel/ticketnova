const dns = require('dns');
dns.setDefaultResultOrder('ipv4first');

require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const { startReplenishScheduler } = require('./services/tourReplenishService');

const app = express();
const PORT = process.env.PORT || 5000;

// Stripe webhook must receive raw body before express.json()
app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));

// Allow your custom domain, Vercel preview, localhost, and Render env URLs
const allowedOrigins = [
  'https://www.ticketnova.website',
  'https://ticketnova.website',
  'https://ticketnova-seven.vercel.app',
  'http://localhost:5173',
  'http://localhost:3000',
  process.env.CLIENT_URL,
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(
  cors({
    origin: function (origin, callback) {
      // Allow server-to-server/Postman requests with no origin
      if (!origin) return callback(null, true);

      // Allow exact custom domains and configured URLs
      if (allowedOrigins.includes(origin)) return callback(null, true);

      // Allow any Vercel preview deployment
      if (/^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)) {
        return callback(null, true);
      }

      console.log('Blocked by CORS:', origin);
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

app.use(express.json());

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/events', require('./routes/eventRoutes'));
app.use('/api/artists', require('./routes/artistRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/bookings', require('./routes/bookingRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/payments', require('./routes/paymentRoutes'));
app.use('/api/tickets', require('./routes/ticketRoutes'));
app.use('/api/settings', require('./routes/settingsRoutes'));
// Health check
app.get('/', (req, res) => {
  res.json({ message: 'TicketNova backend is alive!' });
});

const FALLBACK_MONGO_URI =
  'mongodb://enehsomto778_db_user:SOMTO82231@ac-wmzgpoi-shard-00-00.kmnhoyd.mongodb.net:27017,ac-wmzgpoi-shard-00-01.kmnhoyd.mongodb.net:27017,ac-wmzgpoi-shard-00-02.kmnhoyd.mongodb.net:27017/ticketnova?ssl=true&replicaSet=atlas-oo018h-shard-0&authSource=admin';

mongoose
  .connect(process.env.MONGO_URI || FALLBACK_MONGO_URI)
  .then(() => {
    console.log('MongoDB connected successfully');
    startReplenishScheduler();

    app.listen(PORT, () => {
      console.log('Server running on port ' + PORT);
    });
  })
  .catch((err) => {
    console.log('MongoDB connection error:', err.message);
  });