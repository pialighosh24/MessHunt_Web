const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

/**
 * Connect to MongoDB using the existing project configuration.
 * - Uses MONGO_URI from backend/.env (loaded by dotenv in server.js)
 * - Falls back to local MongoDB URI if MONGO_URI is not set
 * - Optional development-only seed: ENABLE_DEV_SEED=true and NODE_ENV!=production
 *   Seeds messes from backend/data/messes_seed.json only when the messes collection is empty.
 *   Does not create/update user accounts or passwords.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/messhunt';

  try {
    await mongoose.connect(mongoUri);
    const dbName = mongoose.connection.db ? mongoose.connection.db.databaseName : '(unknown)';
    console.log(`MongoDB connected successfully (database: ${dbName})`);

    const devSeedEnabled = String(process.env.ENABLE_DEV_SEED || '').toLowerCase() === 'true'
      && String(process.env.NODE_ENV || '').toLowerCase() !== 'production';

    if (devSeedEnabled) {
      try {
        const Mess = require('../models/Mess');
        const count = await Mess.countDocuments();
        const seedPath = path.join(__dirname, '..', 'data', 'messes_seed.json');
        if (count === 0 && fs.existsSync(seedPath)) {
          const raw = JSON.parse(fs.readFileSync(seedPath, 'utf8'));
          if (Array.isArray(raw) && raw.length > 0) {
            const docs = raw.map((d) => {
              const copy = { ...d };
              delete copy._id;
              delete copy.__v;
              return copy;
            });
            await Mess.insertMany(docs);
            console.log(`Development seed: loaded ${docs.length} mess listings from data/messes_seed.json`);
          }
        }
      } catch (seedErr) {
        console.warn('Development seed skipped:', seedErr.message);
      }
    }
  } catch (error) {
    console.error('MongoDB connection error:', error.message);
    throw error;
  }
};

module.exports = connectDB;
