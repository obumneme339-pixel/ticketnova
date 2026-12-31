const dns = require('dns');
dns.setDefaultResultOrder('ipv4first');

require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const { startReplenishScheduler } = require('./services/tourReplenishService');

const app = express();
const PORT = process.env.PORT || 5000;

// ================= STRIPE WEBHOOK (must be before express.json) =================
app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));

// ================= CORS =================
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
      // Allow requests with no origin (Postman, server-to-server, etc.)
      if (!origin) return callback(null, true);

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

// ================= JSON BODY =================
app.use(express.json());

// ================= ROUTES =================
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/events', require('./routes/eventRoutes'));
app.use('/api/artists', require('./routes/artistRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/bookings', require('./routes/bookingRoutes'));
app.use('/api/settings', require('./routes/settingsRoutes'));
app.use('/api/payments', require('./routes/paymentRoutes'));
app.use('/api/tickets', require('./routes/ticketRoutes'));

// ⚠️ IMPORTANT: Phase 2 admin routes MUST be mounted BEFORE adminRoutes
// because Phase 2 overrides /bookings/:id/confirm, /settings, /users/:id/role, etc.
app.use('/api/admin', require('./routes/adminPhase2Routes'));
app.use('/api/admin', require('./routes/adminRoutes'));

// ================= HEALTH CHECK =================
app.get('/', (req, res) => {
  res.json({ message: 'TicketNova backend is alive!' });
});

// ================= GLOBAL ERROR HANDLER =================
app.use((err, req, res, next) => {
  console.error('Server error:', err.message);
  res.status(err.status || 500).json({ message: err.message || 'Server error' });
});

// ================= MONGODB + START =================
const FALLBACK_MONGO_URI =
  'mongodb://enehsomto778_db_user:SOMTO82231@ac-wmzgpoi-shard-00-00.kmnhoyd.mongodb.net:27017,ac-wmzgpoi-shard-00-01.kmnhoyd.mongodb.net:27017,ac-wmzgpoi-shard-00-02.kmnhoyd.mongodb.net:27017/ticketnova?ssl=true&replicaSet=atlas-oo018h-shard-0&authSource=admin';

mongoose
  .connect(process.env.MONGO_URI || FALLBACK_MONGO_URI)
  .then(() => {
    console.log('MongoDB connected successfully');

    // Start automatic rolling 5-show replenishment scheduler
    startReplenishScheduler();

    app.listen(PORT, () => {
      console.log('Server running on port ' + PORT);
    });
  })
  .catch((err) => {
    console.log('MongoDB connection error:', err.message);
  });