const dns = require('dns');
dns.setDefaultResultOrder('ipv4first');

require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const { startReplenishScheduler } = require('./services/tourReplenishService');

const app = express();
const PORT = process.env.PORT || 5000;

// 1. Stripe webhook must come BEFORE express.json() (raw body)
app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));

// 2. CORS + JSON parsing
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json());

// 3. TicketNova API routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/events', require('./routes/eventRoutes'));
app.use('/api/artists', require('./routes/artistRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/bookings', require('./routes/bookingRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/payments', require('./routes/paymentRoutes'));
app.use('/api/tickets', require('./routes/ticketRoutes'));

// 4. Health check
app.get('/', (req, res) => {
  res.json({ message: 'TicketNova backend is alive!' });
});

// 5. Working MongoDB connection (uses .env first, then safe fallback)
const FALLBACK_MONGO_URI =
  'mongodb://enehsomto778_db_user:SOMTO82231@ac-wmzgpoi-shard-00-00.kmnhoyd.mongodb.net:27017,ac-wmzgpoi-shard-00-01.kmnhoyd.mongodb.net:27017,ac-wmzgpoi-shard-00-02.kmnhoyd.mongodb.net:27017/ticketnova?ssl=true&replicaSet=atlas-oo018h-shard-0&authSource=admin';

mongoose
  .connect(process.env.MONGO_URI || FALLBACK_MONGO_URI)
  .then(() => {
    console.log('MongoDB connected successfully');

    // Start automatic rolling 5-show scheduler
    startReplenishScheduler();

    app.listen(PORT, () => {
      console.log('Server running on port ' + PORT);
    });
  })
  .catch((err) => {
    console.log('MongoDB connection error:', err.message);
  });