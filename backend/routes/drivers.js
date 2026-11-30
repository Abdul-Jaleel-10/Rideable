const express = require('express');
const { body, validationResult } = require('express-validator');
const Driver = require('../models/Driver');
const User = require('../models/User');
const Ride = require('../models/Ride');
const { authenticateToken, isDriver } = require('../middleware/auth');
const FARE_CONFIG = require('../config/fareConfig');
const { haversineDistance } = require('../utils/routeCompatibility');

const router = express.Router();

const ACTIVE_RIDE_STATUSES = [
  'driver_assigned',
  'driver_accepted',
  'driver_arriving',
  'driver_arrived',
  'in_progress',
  'accepted',
  'arrived',
  'started',
];

async function enrichRideForDriver(rideDoc) {
  const ride = typeof rideDoc.toJSON === 'function' ? rideDoc.toJSON() : { ...rideDoc };
  const userIds = new Set([ride.userId]);
  (ride.passengers || []).forEach((p) => userIds.add(p.userId));
  const users = await User.find({ id: { $in: Array.from(userIds) } }).select('id name phone').lean();
  const userMap = new Map(users.map((u) => [u.id, u]));

  return {
    ...ride,
    passengerName: userMap.get(ride.userId)?.name || 'Passenger',
    passengerPhone: userMap.get(ride.userId)?.phone || '',
    passengers: (ride.passengers || []).map((p) => ({
      ...p,
      passengerName: userMap.get(p.userId)?.name || 'Passenger',
      passengerPhone: userMap.get(p.userId)?.phone || '',
    })),
  };
}

// Driver registration/onboarding
router.post(
  '/register',
  authenticateToken,
  [
    body('licenseNumber').notEmpty().withMessage('License number is required'),
    body('licenseExpiry').isISO8601().withMessage('Valid license expiry date is required'),
    body('vehicleCategory').isIn(['car', 'auto', 'bike']).withMessage('Valid vehicleCategory (car, auto, bike) required'),
    body('vehicleType')
      .isIn(['standard_car', 'premium_car', 'shared_car', 'standard_auto', 'shared_auto', 'bike_taxi'])
      .withMessage('Valid vehicleType required'),
    body('vehicleDetails.make').notEmpty().withMessage('Vehicle make is required'),
    body('vehicleDetails.model').notEmpty().withMessage('Vehicle model is required'),
    body('vehicleDetails.year')
      .isInt({ min: 2000, max: new Date().getFullYear() + 1 })
      .withMessage('Valid vehicle year is required'),
    body('vehicleDetails.plateNumber').notEmpty().withMessage('Vehicle plate number is required'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array(),
        });
      }

      const existingDriver = await Driver.findOne({ userId: req.user.id });
      if (existingDriver) {
        return res.status(400).json({
          success: false,
          message: 'User is already registered as a driver',
        });
      }

      const { vehicleCategory, vehicleType, vehicleDetails, licenseNumber, licenseExpiry, documents, isVerified } = req.body;
      const config = FARE_CONFIG[vehicleType];
      if (!config || config.category !== vehicleCategory) {
        return res.status(400).json({
          success: false,
          message: `vehicleType '${vehicleType}' does not belong to category '${vehicleCategory}'`,
        });
      }

      const savedDriver = await Driver.create({
        userId: req.user.id,
        licenseNumber,
        licenseExpiry,
        vehicleCategory,
        vehicleType,
        vehicleDetails: {
          ...vehicleDetails,
          capacity: vehicleDetails.capacity || config.capacity,
          type:
            vehicleDetails.type ||
            (vehicleCategory === 'auto' ? 'auto_rickshaw' : vehicleCategory === 'bike' ? 'bike' : 'sedan'),
        },
        documents: documents || {},
        isVerified: Boolean(isVerified), // defaults false until admin verifies, unless explicitly set
      });

      await User.findOneAndUpdate({ id: req.user.id }, { $set: { role: 'driver' } });

      res.status(201).json({
        success: true,
        message: 'Driver registration successful',
        data: savedDriver.toJSON(),
      });
    } catch (error) {
      console.error('Driver registration error:', error);
      res.status(500).json({
        success: false,
        message: 'Driver registration failed',
      });
    }
  }
);

// Get driver profile
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const driver = await Driver.findOne({ userId: req.user.id });
    if (!driver) {
      return res.status(404).json({
        success: false,
        message: 'Driver profile not found',
      });
    }

    res.json({
      success: true,
      data: driver.toJSON(),
    });
  } catch (error) {
    console.error('Driver profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch driver profile',
    });
  }
});

// Select or update driver vehicle (creates Driver doc if user registered directly as role='driver')
router.put(
  '/vehicle',
  authenticateToken,
  [
    body('vehicleCategory').isIn(['car', 'auto', 'bike']).withMessage('Valid vehicleCategory (car, auto, bike) required'),
    body('vehicleType')
      .isIn(['standard_car', 'premium_car', 'shared_car', 'standard_auto', 'shared_auto', 'bike_taxi'])
      .withMessage('Valid vehicleType required'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
      }

      const { vehicleCategory, vehicleType, vehicleDetails = {} } = req.body;
      const config = FARE_CONFIG[vehicleType];
      if (!config || config.category !== vehicleCategory) {
        return res.status(400).json({
          success: false,
          message: `vehicleType '${vehicleType}' does not belong to category '${vehicleCategory}'`,
        });
      }

      const defaultBodyType =
        vehicleCategory === 'auto' ? 'auto_rickshaw' : vehicleCategory === 'bike' ? 'bike' : 'sedan';

      let driver = await Driver.findOne({ userId: req.user.id });
      if (!driver) {
        driver = await Driver.create({
          userId: req.user.id,
          licenseNumber: req.body.licenseNumber || `DL-${req.user.id.slice(0, 8).toUpperCase()}`,
          licenseExpiry: req.body.licenseExpiry || '2030-12-31',
          vehicleCategory,
          vehicleType,
          vehicleDetails: {
            make: vehicleDetails.make || (vehicleCategory === 'auto' ? 'Bajaj' : vehicleCategory === 'bike' ? 'Honda' : 'Maruti'),
            model: vehicleDetails.model || config.label,
            year: vehicleDetails.year || new Date().getFullYear(),
            color: vehicleDetails.color || (vehicleCategory === 'auto' ? 'Green/Yellow' : 'White'),
            plateNumber: vehicleDetails.plateNumber || `RD-${Math.floor(1000 + Math.random() * 9000)}`,
            type: vehicleDetails.type || defaultBodyType,
            capacity: vehicleDetails.capacity || config.capacity,
          },
          isVerified: true,
          isOnline: false,
        });
        await User.findOneAndUpdate({ id: req.user.id }, { $set: { role: 'driver' } });
      } else {
        driver = await Driver.findOneAndUpdate(
          { id: driver.id },
          {
            $set: {
              vehicleCategory,
              vehicleType,
              isVerified: true,
              'vehicleDetails.make': vehicleDetails.make || driver.vehicleDetails?.make || config.label,
              'vehicleDetails.model': vehicleDetails.model || driver.vehicleDetails?.model || config.label,
              'vehicleDetails.plateNumber': vehicleDetails.plateNumber || driver.vehicleDetails?.plateNumber || 'PENDING',
              'vehicleDetails.type': vehicleDetails.type || defaultBodyType,
              'vehicleDetails.capacity': vehicleDetails.capacity || config.capacity,
            },
          },
          { new: true }
        );
      }

      const io = req.app.get('io');
      if (io) {
        io.emit('drivers-availability-updated', {
          driverId: driver.id,
          vehicleCategory: driver.vehicleCategory,
          vehicleType: driver.vehicleType,
          isOnline: driver.isOnline,
        });
      }

      res.json({
        success: true,
        message: `Vehicle set to ${config.label}`,
        data: driver.toJSON(),
      });
    } catch (error) {
      console.error('Driver vehicle update error:', error);
      res.status(500).json({ success: false, message: 'Failed to update driver vehicle' });
    }
  }
);

// Update driver profile
router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const driver = await Driver.findOne({ userId: req.user.id });
    if (!driver) {
      return res.status(404).json({
        success: false,
        message: 'Driver profile not found',
      });
    }

    const updatedDriver = await Driver.findOneAndUpdate(
      { id: driver.id },
      { $set: req.body },
      { new: true }
    );

    res.json({
      success: true,
      message: 'Driver profile updated successfully',
      data: updatedDriver.toJSON(),
    });
  } catch (error) {
    console.error('Driver profile update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update driver profile',
    });
  }
});

// GET /api/drivers/available-requests — Driver gets pending ride requests matching their vehicle category
router.get('/available-requests', authenticateToken, isDriver, async (req, res) => {
  try {
    if (!req.driver.isVerified) {
      return res.json({
        success: true,
        data: [],
        eligible: false,
        message: 'Driver verification is pending. Verified drivers receive incoming ride requests.',
      });
    }
    if (!req.driver.isOnline) {
      return res.json({
        success: true,
        data: [],
        eligible: false,
        message: 'Go online to receive incoming ride requests.',
      });
    }

    const rides = await Ride.find({
      vehicleCategory: req.driver.vehicleCategory,
      rejectedDriverIds: { $ne: req.driver.id },
      $or: [
        { status: { $in: ['searching', 'requested'] }, driverId: null },
        { status: 'driver_assigned', driverId: req.driver.id },
      ],
    }).sort({ createdAt: -1 });

    const enriched = await Promise.all(rides.map((r) => enrichRideForDriver(r)));

    // Sort by proximity if driver has location
    if (req.driver.currentLocation?.lat && req.driver.currentLocation?.lng) {
      const { lat, lng } = req.driver.currentLocation;
      enriched.sort((a, b) => {
        const da = a.pickupLocation?.coordinates?.lat
          ? haversineDistance(lat, lng, a.pickupLocation.coordinates.lat, a.pickupLocation.coordinates.lng)
          : 999;
        const db = b.pickupLocation?.coordinates?.lat
          ? haversineDistance(lat, lng, b.pickupLocation.coordinates.lat, b.pickupLocation.coordinates.lng)
          : 999;
        return da - db;
      });
    }

    res.json({
      success: true,
      eligible: true,
      data: enriched,
    });
  } catch (error) {
    console.error('Available requests error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch available requests' });
  }
});

// GET /api/drivers/active-ride — Get current active ride assigned to this driver (with all shared passengers)
router.get('/active-ride', authenticateToken, isDriver, async (req, res) => {
  try {
    const activeRide = await Ride.findOne({
      driverId: req.driver.id,
      status: { $in: ACTIVE_RIDE_STATUSES },
    }).sort({ createdAt: -1 });

    if (!activeRide) {
      return res.json({ success: true, data: null });
    }

    res.json({ success: true, data: await enrichRideForDriver(activeRide) });
  } catch (error) {
    console.error('Active ride fetch error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch active ride' });
  }
});

// PUT /api/drivers/update-location — Update driver real-time location and broadcast to active ride room
router.put('/update-location', authenticateToken, isDriver, async (req, res) => {
  try {
    const { lat, lng } = req.body;
    if (typeof lat !== 'number' || typeof lng !== 'number') {
      return res.status(400).json({ success: false, message: 'Numeric lat and lng are required' });
    }

    const location = { lat, lng, updatedAt: new Date().toISOString() };
    const updatedDriver = await Driver.findOneAndUpdate(
      { id: req.driver.id },
      { $set: { currentLocation: location } },
      { new: true }
    );

    const activeRide = await Ride.findOne({
      driverId: req.driver.id,
      status: { $in: ACTIVE_RIDE_STATUSES },
    });

    if (activeRide) {
      await Ride.findOneAndUpdate(
        { id: activeRide.id },
        { $set: { driverLocation: { lat, lng, updatedAt: new Date() } } }
      );
      const io = req.app.get('io');
      if (io) {
        io.to(`ride-${activeRide.id}`).emit('driver-location', {
          rideId: activeRide.id,
          lat,
          lng,
          timestamp: location.updatedAt,
        });
      }
    }

    res.json({ success: true, data: updatedDriver.currentLocation });
  } catch (error) {
    console.error('Driver location update error:', error);
    res.status(500).json({ success: false, message: 'Failed to update location' });
  }
});

// Get membership plans
router.get('/membership-plans', (_req, res) => {
  const plans = [
    {
      id: 'basic',
      name: 'Basic',
      price: 0,
      features: ['Basic ride requests', 'Standard support', 'Basic analytics'],
      commission: 0.2,
    },
    {
      id: 'premium',
      name: 'Premium',
      price: 299,
      features: [
        'Priority ride requests',
        'Premium support',
        'Advanced analytics',
        'Lower commission (15%)',
        'Bonus incentives',
      ],
      commission: 0.15,
    },
    {
      id: 'pro',
      name: 'Pro',
      price: 599,
      features: [
        'Highest priority requests',
        '24/7 dedicated support',
        'Full analytics dashboard',
        'Lowest commission (10%)',
        'Maximum bonus incentives',
        'Exclusive driver events',
      ],
      commission: 0.1,
    },
  ];

  res.json({
    success: true,
    data: plans,
  });
});

// Update membership plan
router.put(
  '/membership-plan',
  authenticateToken,
  [body('plan').isIn(['basic', 'premium', 'pro']).withMessage('Invalid membership plan')],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array(),
        });
      }

      const { plan } = req.body;
      const updatedDriver = await Driver.findOneAndUpdate(
        { userId: req.user.id },
        { $set: { membershipPlan: plan } },
        { new: true }
      );

      if (!updatedDriver) {
        return res.status(404).json({
          success: false,
          message: 'Driver profile not found',
        });
      }

      res.json({
        success: true,
        message: 'Membership plan updated successfully',
        data: updatedDriver.toJSON(),
      });
    } catch (error) {
      console.error('Membership plan update error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update membership plan',
      });
    }
  }
);

// Get earnings dashboard
router.get('/earnings', authenticateToken, async (req, res) => {
  try {
    const driver = await Driver.findOne({ userId: req.user.id });
    if (!driver) {
      return res.status(404).json({
        success: false,
        message: 'Driver profile not found',
      });
    }

    const driverRides = await Ride.find({
      driverId: driver.id,
      status: 'completed',
    }).lean();

    const today = new Date();
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const monthAgo = new Date();
    monthAgo.setMonth(monthAgo.getMonth() - 1);

    const getRideEarnings = (ride) => {
      if (ride.passengers && ride.passengers.length > 0) {
        return ride.passengers
          .filter((p) => p.status !== 'cancelled')
          .reduce((sum, p) => sum + (p.fare || 0), 0);
      }
      return ride.fare?.total || 0;
    };

    const totalEarnings = driverRides.reduce((sum, ride) => sum + getRideEarnings(ride), 0);
    const todayRides = driverRides.filter((ride) => {
      const rideDate = new Date(ride.timestamps?.completed || ride.updatedAt);
      return rideDate.toDateString() === today.toDateString();
    });
    const todayEarnings = todayRides.reduce((sum, ride) => sum + getRideEarnings(ride), 0);

    const weeklyEarnings = driverRides
      .filter((ride) => new Date(ride.timestamps?.completed || ride.updatedAt) >= weekAgo)
      .reduce((sum, ride) => sum + getRideEarnings(ride), 0);

    const monthlyEarnings = driverRides
      .filter((ride) => new Date(ride.timestamps?.completed || ride.updatedAt) >= monthAgo)
      .reduce((sum, ride) => sum + getRideEarnings(ride), 0);

    res.json({
      success: true,
      data: {
        total: totalEarnings,
        today: todayEarnings,
        todayRides: todayRides.length,
        weekly: weeklyEarnings,
        monthly: monthlyEarnings,
        totalRides: driverRides.length,
        averageRating: driver.rating,
        membershipPlan: driver.membershipPlan,
      },
    });
  } catch (error) {
    console.error('Earnings fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch earnings data',
    });
  }
});

// Shared handler for online/offline status update
async function handleStatusUpdate(req, res) {
  try {
    const isOnline = req.body.isOnline !== undefined ? Boolean(req.body.isOnline) : Boolean(req.body.online);
    const currentLocation = req.body.currentLocation || req.body.coords;

    const existing = await Driver.findOne({ userId: req.user.id });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Driver profile not found. Please select your vehicle first.',
      });
    }
    if (isOnline && (!existing.vehicleCategory || !existing.vehicleType)) {
      return res.status(400).json({
        success: false,
        message: 'Please select your vehicle category and type before going online.',
      });
    }

    const updates = { isOnline };
    if (currentLocation && typeof currentLocation.lat === 'number' && typeof currentLocation.lng === 'number') {
      updates.currentLocation = currentLocation;
    }

    const updatedDriver = await Driver.findOneAndUpdate(
      { userId: req.user.id },
      { $set: updates },
      { new: true }
    );

    const io = req.app.get('io');
    if (io) {
      io.emit('drivers-availability-updated', {
        driverId: updatedDriver.id,
        vehicleCategory: updatedDriver.vehicleCategory,
        vehicleType: updatedDriver.vehicleType,
        isOnline: updatedDriver.isOnline,
      });
    }

    res.json({
      success: true,
      message: `Driver status updated to ${isOnline ? 'online' : 'offline'}`,
      data: updatedDriver.toJSON(),
    });
  } catch (error) {
    console.error('Driver status update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update driver status',
    });
  }
}

router.put(
  '/status',
  authenticateToken,
  [body('isOnline').isBoolean().withMessage('isOnline must be a boolean')],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
    }
    return handleStatusUpdate(req, res);
  }
);

// Compatibility alias for DriverDashboard frontend call
router.post('/me/status', authenticateToken, handleStatusUpdate);

// Get driver's ride history
router.get('/rides', authenticateToken, async (req, res) => {
  try {
    const driver = await Driver.findOne({ userId: req.user.id });
    if (!driver) {
      return res.status(404).json({
        success: false,
        message: 'Driver profile not found',
      });
    }

    const driverRides = await Ride.find({ driverId: driver.id }).sort({ createdAt: -1 });
    const enriched = await Promise.all(driverRides.map((r) => enrichRideForDriver(r)));

    res.json({
      success: true,
      data: enriched,
    });
  } catch (error) {
    console.error('Driver rides error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch driver rides',
    });
  }
});

module.exports = router;
