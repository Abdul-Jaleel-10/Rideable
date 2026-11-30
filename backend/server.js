const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { createServer } = require('http');
const { Server } = require('socket.io');
require('dotenv').config({ path: './config.env' });

const { connectDB, mongoose } = require('./config/db');
const { seedFromJsonIfEmpty } = require('./utils/seedData');
const authRoutes = require('./routes/auth');
const rideRoutes = require('./routes/rides');
const driverRoutes = require('./routes/drivers');
const disabilityRoutes = require('./routes/disability');
const paymentRoutes = require('./routes/payments');
const adminRoutes = require('./routes/admin');
const vehicleRoutes = require('./routes/vehicles');
const notificationRoutes = require('./routes/notifications');
const chatRoutes = require('./routes/chat');

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
});

// Make io available to routes
app.set('io', io);

// Security middleware
app.use(helmet());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 2000,
});
app.use(limiter);

// CORS configuration (supports web localhost + mobile/LAN/Capacitor WebView)
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Logging middleware
app.use(morgan('combined'));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/rides', rideRoutes);
app.use('/api/drivers', driverRoutes);
app.use('/api/disability', disabilityRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/chat', chatRoutes);

// Health route to verify MongoDB connection
app.get('/api/health/db', (_req, res) => {
  const readyState = mongoose.connection.readyState;
  const connected = readyState === 1;
  res.status(connected ? 200 : 503).json({
    ok: connected,
    database: mongoose.connection.name || null,
    host: mongoose.connection.host || null,
    readyState,
    message: connected ? 'MongoDB connected' : 'MongoDB not connected',
  });
});

// ─── Socket.IO Real-time Events ───────────────────────────────────────────────
io.on('connection', (socket) => {
  console.log('Socket connected:', socket.id);

  // Join a ride room (passenger, driver, shared passengers all join)
  socket.on('join-ride', (rideId) => {
    socket.join(`ride-${rideId}`);
    console.log(`Socket ${socket.id} joined ride-${rideId}`);
  });

  // Driver joins their personal room to receive incoming requests
  socket.on('join-driver', (driverId) => {
    socket.join(`driver-${driverId}`);
  });

  // Passenger joins their own room for notifications
  socket.on('join-user', (userId) => {
    socket.join(`user-${userId}`);
  });

  // Driver sends location update (broadcast to ride room)
  socket.on('location-update', (data) => {
    // data: { rideId, location: { lat, lng } }
    if (data.rideId) {
      socket.to(`ride-${data.rideId}`).emit('driver-location', {
        lat: data.location?.lat,
        lng: data.location?.lng,
        rideId: data.rideId,
        timestamp: new Date().toISOString(),
      });
    }
  });

  // Ride status update (from driver or backend)
  socket.on('ride-status-update', (data) => {
    // data: { rideId, status }
    if (data.rideId) {
      socket.to(`ride-${data.rideId}`).emit('ride-status-update', {
        rideId: data.rideId,
        status: data.status,
        timestamp: new Date().toISOString(),
      });
    }
  });

  // Driver accepts ride (broadcast to passenger)
  socket.on('driver-accept-ride', (data) => {
    // data: { rideId, driverInfo }
    if (data.rideId) {
      io.to(`ride-${data.rideId}`).emit('driver-accepted', {
        rideId: data.rideId,
        driverInfo: data.driverInfo,
        timestamp: new Date().toISOString(),
      });
    }
  });

  // Passenger joins shared ride notification
  socket.on('passenger-joined-shared', (data) => {
    if (data.rideId) {
      io.to(`ride-${data.rideId}`).emit('passenger-joined', {
        rideId: data.rideId,
        userId: data.userId,
        seatsAvailable: data.seatsAvailable,
      });
    }
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected:', socket.id);
  });
});

// ─── Error Handling ───────────────────────────────────────────────────────────

app.use((err, _req, res, _next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error',
  });
});

// 404 handler
app.use('*', (_req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    await seedFromJsonIfEmpty();
    server.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();

module.exports = { app, io };
