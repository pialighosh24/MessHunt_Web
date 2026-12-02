/* =========================================================
   MESSHUNT - BACKEND SERVER
   Express + MongoDB (Mongoose) API
   ========================================================= */

const path = require('path');
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const messRoutes = require('./routes/messRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const favouriteRoutes = require('./routes/favouriteRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const ownerRoutes = require('./routes/ownerRoutes');
const adminRoutes = require('./routes/adminRoutes');
const reportRoutes = require('./routes/reportRoutes');
const { protect } = require('./middleware/auth');
const { authorize } = require('./middleware/role');
const { uploadMessImages } = require('./controllers/ownerController');

const app = express();

function getAllowedCorsOrigins() {
  const configured = String(process.env.CORS_ORIGINS || process.env.CORS_ORIGIN || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const defaults = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5174',
    'http://localhost:5000',
    'http://127.0.0.1:5000',
  ];
  return configured.length ? configured : defaults;
}

const allowedCorsOrigins = new Set(getAllowedCorsOrigins());
app.use(cors({
  origin(origin, callback) {
    // Allow non-browser/server-side requests with no Origin header.
    if (!origin) return callback(null, true);
    if (allowedCorsOrigins.has(origin)) return callback(null, true);
    const err = new Error('CORS origin not allowed');
    err.statusCode = 403;
    return callback(err);
  },
}));

// Middleware
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, status: 'Server is running', service: 'MessHunt API' });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/messes', messRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/favourites', favouriteRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/owner', ownerRoutes);
app.post('/api/uploads/images', protect, authorize('owner', 'admin'), uploadMessImages);
app.use('/api/admin', adminRoutes);
app.use('/api/reports', reportRoutes);

// Serve uploaded files (kept in project root /uploads)
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Serve React (Vite) production build when available
const frontendDist = path.join(__dirname, '..', 'frontend', 'dist');
const frontendIndex = path.join(frontendDist, 'index.html');
app.use(express.static(frontendDist));

// 404 and error handlers for API
app.use('/api', notFound);
app.use(errorHandler);

// SPA fallback for non-API routes (React Router)
app.use((req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(frontendIndex, (err) => {
    if (err) next(err);
  });
});

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    if (!process.env.JWT_SECRET || !String(process.env.JWT_SECRET).trim()) {
      throw new Error('JWT_SECRET is not configured. Set a strong JWT_SECRET in backend/.env before starting the server.');
    }
    await connectDB();
    app.listen(PORT, () => {
      console.log(`MessHunt server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Server startup failed:', err.message);
    process.exit(1);
  }
}

startServer();
