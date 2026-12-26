require('dotenv').config();

const mongoose = require('mongoose');
const User = require('../models/User');

const FALLBACK_MONGO_URI =
  'mongodb://enehsomto778_db_user:SOMTO82231@ac-wmzgpoi-shard-00-00.kmnhoyd.mongodb.net:27017,ac-wmzgpoi-shard-00-01.kmnhoyd.mongodb.net:27017,ac-wmzgpoi-shard-00-02.kmnhoyd.mongodb.net:27017/ticketnova?ssl=true&replicaSet=atlas-oo018h-shard-0&authSource=admin';

const NEW_ADMIN_EMAIL = 'sommynfts@gmail.com';
const NEW_ADMIN_PASSWORD = 'SOMTO82231*';

async function updateAdmin() {
  try {
    await mongoose.connect(process.env.MONGO_URI || FALLBACK_MONGO_URI);
    console.log('Connected to MongoDB');

    // 1. Try the old admin email first
    let admin = await User.findOne({ email: 'admin@ticketnova.com' });

    // 2. Otherwise find any user with role: admin
    if (!admin) {
      admin = await User.findOne({ role: 'admin' });
    }

    // 3. If no admin exists at all, create a fresh one
    if (!admin) {
      console.log('No existing admin found — creating a new admin account...');
      admin = new User({
        name: 'TicketNova Admin',
        email: NEW_ADMIN_EMAIL,
        password: NEW_ADMIN_PASSWORD,
        role: 'admin',
      });
      await admin.save();
      console.log('✅ New admin account created');
    } else {
      // Update in place so _id stays the same (bookings stay linked)
      admin.email = NEW_ADMIN_EMAIL;
      admin.password = NEW_ADMIN_PASSWORD; // bcrypt hashes automatically on save
      admin.role = 'admin';
      await admin.save();
      console.log('✅ Existing admin updated');
    }

    console.log('───────────────────────────────');
    console.log('Admin Email:    ' + NEW_ADMIN_EMAIL);
    console.log('Admin Password: ' + NEW_ADMIN_PASSWORD);
    console.log('───────────────────────────────');
    console.log('You can now sign in to TicketNova with these new credentials.');

    process.exit(0);
  } catch (err) {
    console.error('Update admin error:', err.message);
    process.exit(1);
  }
}

updateAdmin();