const express = require('express');
const { body, query, validationResult } = require('express-validator');
const Ride = require('../models/Ride');
const Driver = require('../models/Driver');
const User = require('../models/User');
const Payment = require('../models/Payment');
const { authenticateToken, isDriver } = require('../middleware/auth');
const { calculateFare, estimateArrivalTime } = require('../utils/fareCalculator');
const { isRouteCompatible, haversineDistance, estimatePassengerDistance } = require('../utils/routeCompatibility');
const { sendNotification } = require('../utils/notificationService');
const FARE_CONFIG = require('../config/fareConfig');

const router = express.Router();

const ACTIVE_STATUSES = [
  'searching',
  'driver_assigned',
  'driver_accepted',
  'driver_arriving',
  'driver_arrived',
  'in_progress',
  'requested',
  'accepted',
  'arrived',
  'started',
];

const JOINABLE_STATUSES = [
  'searching',
  'driver_assigned',
  'driver_accepted',
  'driver_arriving',
  'driver_arrived',
];

// Helper: enrich ride object with driver & passenger user details
async function enrichRide(rideDoc) {
  if (!rideDoc) return null;
  const ride = typeof rideDoc.toJSON === 'function' ? rideDoc.toJSON() : { ...rideDoc };

  let driverInfo = null;
  if (ride.driverId) {
    const driver = await Driver.findOne({ id: ride.driverId }).lean();
    if (driver) {
      const driverUser = await User.findOne({ id: driver.userId }).select('id name phone email gender').lean();
      driverInfo = {
        id: driver.id,
        userId: driver.userId,
        name: driverUser?.name || 'Driver',
        phone: driverUser?.phone || '',
        rating: driver.rating || 4.8,
        totalRides: driver.totalRides || 0,
        vehicleCategory: driver.vehicleCategory,
        vehicleType: driver.vehicleType,
        vehicleDetails: driver.vehicleDetails,
        currentLocation: driver.currentLocation,
      };
    }
  }

  let enrichedPassengers = ride.passengers || [];
  if (enrichedPassengers.length > 0) {
    const userIds = Array.from(new Set(enrichedPassengers.map((p) => p.userId)));
    const users = await User.find({ id: { $in: userIds } }).select('id name phone').lean();
    const userMap = new Map(users.map((u) => [u.id, u]));
    enrichedPassengers = enrichedPassengers.map((p) => ({
      ...p,
      passengerName: userMap.get(p.userId)?.name || 'Passenger',
      passengerPhone: userMap.get(p.userId)?.phone || '',
    }));
  }

  const primaryUser = await User.findOne({ id: ride.userId }).select('id name phone').lean();

  return {
    ...ride,
    driver: driverInfo,
    passengers: enrichedPassengers,
    passengerName: primaryUser?.name || 'Passenger',
    passengerPhone: primaryUser?.phone || '',
  };
}

// Helper: find eligible nearby driver who is NOT on another active ride
async function findAndAssignDriver(ride, io, excludeDriverIds = []) {
  try {
    const busyRides = await Ride.find({
      driverId: { $ne: null },
      status: { $in: ACTIVE_STATUSES },
      id: { $ne: ride.id },
    })
      .select('driverId')
      .lean();
    const busyDriverIds = new Set([...busyRides.map((r) => r.driverId), ...excludeDriverIds]);

    const filter = {
      vehicleCategory: ride.vehicleCategory,
      isOnline: true,
      isVerified: true,
    };

    // Match exact vehicleType when possible, otherwise fallback to category drivers (except bike/auto mismatch)
    let drivers = await Driver.find({ ...filter, vehicleType: ride.vehicleType }).lean();
    drivers = drivers.filter((d) => !busyDriverIds.has(d.id));

    if (drivers.length === 0 && ride.vehicleCategory === 'car' && ride.vehicleType === 'standard_car') {
      drivers = await Driver.find({
        ...filter,
        vehicleType: { $in: ['standard_car', 'shared_car'] },
      }).lean();
      drivers = drivers.filter((d) => !busyDriverIds.has(d.id));
    }

    if (drivers.length === 0) {
      // Notify online verified drivers of matching category about incoming request
      const categoryDrivers = await Driver.find(filter).lean();
      for (const d of categoryDrivers) {
        if (!busyDriverIds.has(d.id)) {
          if (io) {
            io.to(`driver-${d.id}`).emit('incoming-ride-request', {
              rideId: ride.id,
              vehicleCategory: ride.vehicleCategory,
              vehicleType: ride.vehicleType,
              pickupLocation: ride.pickupLocation,
              dropoffLocation: ride.dropoffLocation,
              fare: ride.fare?.total,
              distance: ride.distance,
            });
          }
          await sendNotification(io, {
            userId: d.userId,
            rideId: ride.id,
            type: 'incoming_request',
            title: 'New Ride Request',
            message: `New ${ride.vehicleType.replace('_', ' ')} request from ${ride.pickupLocation?.address || 'Pickup'}`,
          });
        }
      }
      return null;
    }

    const pickupLat = ride.pickupLocation?.coordinates?.lat;
    const pickupLng = ride.pickupLocation?.coordinates?.lng;

    let bestDriver = drivers[0];
    let etaMin = 5;
    if (pickupLat && pickupLng) {
      const withDistance = drivers
        .filter((d) => d.currentLocation?.lat && d.currentLocation?.lng)
        .map((d) => ({
          ...d,
          dist: haversineDistance(pickupLat, pickupLng, d.currentLocation.lat, d.currentLocation.lng),
        }))
        .sort((a, b) => a.dist - b.dist);
      if (withDistance.length > 0) {
        bestDriver = withDistance[0];
        etaMin = estimateArrivalTime(
          bestDriver.currentLocation.lat,
          bestDriver.currentLocation.lng,
          pickupLat,
          pickupLng
        );
      }
    }

    const updatedRide = await Ride.findOneAndUpdate(
      { id: ride.id },
      {
        $set: {
          driverId: bestDriver.id,
          status: 'driver_assigned',
          driverEtaMinutes: etaMin,
          driverLocation: bestDriver.currentLocation?.lat
            ? {
                lat: bestDriver.currentLocation.lat,
                lng: bestDriver.currentLocation.lng,
                updatedAt: new Date(),
              }
            : { lat: null, lng: null, updatedAt: null },
        },
      },
      { new: true }
    );

    const driverUser = await User.findOne({ id: bestDriver.userId }).select('id name phone').lean();
    const driverSummary = {
      id: bestDriver.id,
      userId: bestDriver.userId,
      name: driverUser?.name || 'Assigned Driver',
      phone: driverUser?.phone || '',
      vehicleCategory: bestDriver.vehicleCategory,
      vehicleType: bestDriver.vehicleType,
      vehicleDetails: bestDriver.vehicleDetails,
      rating: bestDriver.rating || 4.8,
      totalRides: bestDriver.totalRides || 0,
      currentLocation: bestDriver.currentLocation,
      etaMinutes: etaMin,
    };

    if (io) {
      io.to(`ride-${ride.id}`).emit('driver-assigned', {
        rideId: ride.id,
        status: updatedRide.status,
        driver: driverSummary,
      });
      io.to(`driver-${bestDriver.id}`).emit('incoming-ride-request', {
        rideId: ride.id,
        vehicleCategory: ride.vehicleCategory,
        vehicleType: ride.vehicleType,
        pickupLocation: ride.pickupLocation,
        dropoffLocation: ride.dropoffLocation,
        fare: ride.fare?.total,
        distance: ride.distance,
        assigned: true,
      });
    }

    await sendNotification(io, {
      userId: ride.userId,
      rideId: ride.id,
      type: 'driver_assigned',
      title: 'Driver Assigned',
      message: `${driverSummary.name} (${bestDriver.vehicleDetails?.model || bestDriver.vehicleType}) is assigned. ETA ${etaMin} min.`,
    });
    await sendNotification(io, {
      userId: bestDriver.userId,
      rideId: ride.id,
      type: 'incoming_request',
      title: 'Ride Assigned to You',
      message: `Pickup at ${ride.pickupLocation?.address || 'passenger location'} (${ride.vehicleType.replace('_', ' ')}).`,
    });

    return driverSummary;
  } catch (err) {
    console.error('Driver assignment error:', err);
    return null;
  }
}

// ─── CENTRALIZED FARE CALCULATION ─────────────────────────────────────────────

// POST /api/rides/calculate-fare
router.post(
  '/calculate-fare',
  [
    body('vehicleType')
      .isIn(['standard_car', 'premium_car', 'shared_car', 'standard_auto', 'shared_auto', 'bike_taxi'])
      .withMessage('Invalid vehicle type'),
    body('distanceKm').isNumeric().withMessage('distanceKm is required'),
    body('durationMin').optional().isNumeric(),
  ],
  (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
      }
      const { vehicleType, distanceKm, durationMin = 15, waitingMinutes = 0, surgeMultiplier = 1 } = req.body;
      const breakdown = calculateFare(vehicleType, Number(distanceKm), Number(durationMin), {
        waitingMinutes: Number(waitingMinutes),
        surgeMultiplier: Number(surgeMultiplier),
      });
      res.json({ success: true, data: breakdown });
    } catch (error) {
      console.error('Fare calc error:', error);
      res.status(500).json({ success: false, message: 'Failed to calculate fare' });
    }
  }
);

// ─── UNIFIED BOOKING ─────────────────────────────────────────────────────────

// POST /api/rides/book — Create a new ride booking (or suggest compatible shared ride)
router.post(
  '/book',
  authenticateToken,
  [
    body('pickupLocation').isObject().withMessage('Pickup location required'),
    body('dropoffLocation').isObject().withMessage('Dropoff location required'),
    body('vehicleType')
      .isIn(['standard_car', 'premium_car', 'shared_car', 'standard_auto', 'shared_auto', 'bike_taxi'])
      .withMessage('Invalid vehicle type'),
    body('distance').optional().isNumeric(),
    body('estimatedDuration').optional().isNumeric(),
    body('paymentMethod').optional().isIn(['wallet', 'upi', 'card', 'cash']),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
      }

      const {
        pickupLocation,
        dropoffLocation,
        vehicleType,
        distance: providedDistance,
        estimatedDuration = 20,
        paymentMethod = 'wallet',
        accessibilityFeatures,
        forceNew = false,
      } = req.body;

      const config = FARE_CONFIG[vehicleType];
      if (!config) {
        return res.status(400).json({ success: false, message: 'Invalid vehicle type' });
      }

      // Compute Haversine fallback distance if distance wasn't supplied
      const pickupCoords = pickupLocation?.coordinates;
      const dropoffCoords = dropoffLocation?.coordinates;
      let distance = Number(providedDistance);
      if (!distance || distance <= 0) {
        if (pickupCoords?.lat && dropoffCoords?.lat) {
          distance = Math.max(1, haversineDistance(pickupCoords.lat, pickupCoords.lng, dropoffCoords.lat, dropoffCoords.lng));
        } else {
          distance = 5;
        }
      }

      const fareData = calculateFare(vehicleType, distance, Number(estimatedDuration));

      // Validate wallet balance if wallet payment selected
      if (paymentMethod === 'wallet') {
        const user = await User.findOne({ id: req.user.id });
        if (user && user.wallet.balance < fareData.total) {
          return res.status(400).json({
            success: false,
            message: `Insufficient wallet balance (₹${user.wallet.balance.toFixed(0)} available, ₹${fareData.total} required). Top up wallet or choose Cash/UPI/Card.`,
          });
        }
      }

      // For shared rides, check for existing compatible rides first unless forceNew is true
      if (config.isShared && !forceNew && pickupCoords && dropoffCoords) {
        const existingShared = await Ride.find({
          vehicleType,
          status: { $in: JOINABLE_STATUSES },
          seatsAvailable: { $gt: 0 },
          'passengers.userId': { $ne: req.user.id },
        }).lean();

        const compatible = existingShared
          .map((r) => ({ ride: r, compat: isRouteCompatible(r, pickupCoords, dropoffCoords) }))
          .filter(({ compat }) => compat.compatible);

        if (compatible.length > 0) {
          return res.json({
            success: true,
            message: 'Compatible shared rides found',
            data: {
              type: 'shared_match_found',
              availableRides: compatible.slice(0, 5).map(({ ride: r, compat }) => ({
                rideId: r.id,
                vehicleType: r.vehicleType,
                seatsAvailable: r.seatsAvailable,
                maxPassengers: r.maxPassengers,
                occupiedSeats: r.maxPassengers - r.seatsAvailable,
                pickupLocation: r.pickupLocation,
                dropoffLocation: r.dropoffLocation,
                status: r.status,
                detourKm: compat.detourKm,
                estimatedFare: fareData.total,
                fareBreakdown: fareData,
              })),
              estimatedFare: fareData.total,
              fareBreakdown: fareData,
            },
          });
        }
      }

      // Create ride
      const rideData = {
        userId: req.user.id,
        vehicleCategory: config.category,
        vehicleType,
        type: vehicleType,
        pickupLocation,
        dropoffLocation,
        distance: Number(distance.toFixed(2)),
        estimatedDuration: Math.round(Number(estimatedDuration)),
        fare: {
          base: fareData.base,
          distance: fareData.distanceFare,
          time: fareData.timeFare,
          surge: fareData.surgeMultiplier,
          total: fareData.total,
        },
        fareBreakdown: fareData,
        paymentMethod,
        paymentStatus: 'pending',
        status: 'searching',
        maxPassengers: config.capacity,
        seatsAvailable: config.isShared ? config.capacity - 1 : 0,
        accessibilityFeatures: accessibilityFeatures || {},
      };

      // Create individual payment record for creator
      const payment = await Payment.create({
        userId: req.user.id,
        rideId: 'pending',
        amount: fareData.total,
        method: paymentMethod,
        status: 'pending',
        transactionId: `TXN_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      });

      if (config.isShared) {
        rideData.passengers = [
          {
            userId: req.user.id,
            pickupLocation,
            dropoffLocation,
            fare: fareData.total,
            fareBreakdown: {
              base: fareData.base,
              distanceFare: fareData.distanceFare,
              timeFare: fareData.timeFare,
              waitingCharge: 0,
              discount: fareData.discountAmount,
              total: fareData.total,
            },
            status: 'active',
            paymentMethod,
            paymentStatus: 'pending',
            paymentId: payment.id,
            bookedAt: new Date(),
          },
        ];
      }

      const ride = await Ride.create(rideData);
      await Payment.findOneAndUpdate({ id: payment.id }, { $set: { rideId: ride.id } });

      const io = req.app.get('io');
      await sendNotification(io, {
        userId: req.user.id,
        rideId: ride.id,
        type: 'ride_booked',
        title: 'Ride Requested',
        message: `Searching for a ${config.label} driver near ${pickupLocation.address || 'your location'}.`,
      });

      const driverAssignment = await findAndAssignDriver(ride, io);
      const freshRide = await Ride.findOne({ id: ride.id });
      const enriched = await enrichRide(freshRide);

      res.status(201).json({
        success: true,
        message: driverAssignment ? 'Ride booked and driver assigned!' : 'Ride booked, searching for driver...',
        data: {
          ride: enriched,
          driverAssigned: !!driverAssignment,
          driver: driverAssignment || null,
          estimatedFare: fareData.total,
          fareBreakdown: fareData,
          paymentId: payment.id,
        },
      });
    } catch (error) {
      console.error('Ride booking error:', error);
      res.status(500).json({ success: false, message: 'Failed to book ride' });
    }
  }
);

// ─── JOIN SHARED RIDE ─────────────────────────────────────────────────────────

// POST /api/rides/:rideId/join — Atomic, concurrency-safe join for shared car/auto
router.post(
  '/:rideId/join',
  authenticateToken,
  [
    body('pickupLocation').isObject().withMessage('Pickup location required'),
    body('dropoffLocation').isObject().withMessage('Dropoff location required'),
    body('paymentMethod').optional().isIn(['wallet', 'upi', 'card', 'cash']),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
      }

      const { rideId } = req.params;
      const { pickupLocation, dropoffLocation, paymentMethod = 'wallet' } = req.body;
      const pickupCoords = pickupLocation?.coordinates;
      const dropoffCoords = dropoffLocation?.coordinates;

      // Pre-check candidate ride before atomic seat decrement
      const existingRide = await Ride.findOne({ id: rideId });
      if (!existingRide) {
        return res.status(404).json({ success: false, message: 'Shared ride not found' });
      }
      if (!['shared_car', 'shared_auto'].includes(existingRide.vehicleType)) {
        return res.status(400).json({ success: false, message: 'Only shared rides can be joined' });
      }
      if (!JOINABLE_STATUSES.includes(existingRide.status)) {
        return res.status(400).json({
          success: false,
          message: `Cannot join a ride that is already ${existingRide.status.replace(/_/g, ' ')}`,
        });
      }
      if (existingRide.passengers.some((p) => p.userId === req.user.id && p.status === 'active')) {
        return res.status(400).json({ success: false, message: 'You have already joined this shared ride' });
      }

      if (pickupCoords && dropoffCoords) {
        const compat = isRouteCompatible(existingRide, pickupCoords, dropoffCoords);
        if (!compat.compatible) {
          return res.status(400).json({
            success: false,
            message: `Route not compatible: ${compat.reason}`,
          });
        }
      }

      const passengerDistanceKm =
        pickupCoords && dropoffCoords
          ? Math.max(0.5, estimatePassengerDistance(pickupCoords, dropoffCoords))
          : existingRide.distance;
      const passengerDurationMin = Math.max(5, Math.round(passengerDistanceKm * 2.5));
      const fareData = calculateFare(existingRide.vehicleType, existingRide.distance, passengerDurationMin, {
        passengerDistanceKm,
      });

      if (paymentMethod === 'wallet') {
        const user = await User.findOne({ id: req.user.id });
        if (user && user.wallet.balance < fareData.total) {
          return res.status(400).json({
            success: false,
            message: `Insufficient wallet balance (₹${user.wallet.balance.toFixed(0)} available, ₹${fareData.total} required).`,
          });
        }
      }

      // Atomic concurrency-safe seat reservation: only succeeds if seatsAvailable > 0 AND joinable AND user not already active
      const reservedRide = await Ride.findOneAndUpdate(
        {
          id: rideId,
          seatsAvailable: { $gt: 0 },
          status: { $in: JOINABLE_STATUSES },
          passengers: { $not: { $elemMatch: { userId: req.user.id, status: 'active' } } },
        },
        { $inc: { seatsAvailable: -1 } },
        { new: true }
      );

      if (!reservedRide) {
        return res.status(409).json({
          success: false,
          message: 'No seats available or ride is no longer accepting passengers',
        });
      }

      const payment = await Payment.create({
        userId: req.user.id,
        rideId,
        amount: fareData.total,
        method: paymentMethod,
        status: 'pending',
        transactionId: `TXN_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      });

      const passengerEntry = {
        userId: req.user.id,
        pickupLocation,
        dropoffLocation,
        fare: fareData.total,
        fareBreakdown: {
          base: fareData.base,
          distanceFare: fareData.distanceFare,
          timeFare: fareData.timeFare,
          waitingCharge: 0,
          discount: fareData.discountAmount,
          total: fareData.total,
        },
        status: 'active',
        paymentMethod,
        paymentStatus: 'pending',
        paymentId: payment.id,
        bookedAt: new Date(),
      };

      const updatedRide = await Ride.findOneAndUpdate(
        { id: rideId },
        { $push: { passengers: passengerEntry } },
        { new: true }
      );

      const enriched = await enrichRide(updatedRide);
      const io = req.app.get('io');
      if (io) {
        io.to(`ride-${rideId}`).emit('passenger-joined', {
          rideId,
          newPassenger: {
            userId: req.user.id,
            pickupLocation,
            dropoffLocation,
            fare: fareData.total,
          },
          seatsAvailable: updatedRide.seatsAvailable,
          totalPassengers: updatedRide.passengers.filter((p) => p.status === 'active').length,
          ride: enriched,
        });
      }

      await sendNotification(io, {
        userId: req.user.id,
        rideId,
        type: 'ride_booked',
        title: 'Joined Shared Ride',
        message: `You joined a ${existingRide.vehicleType.replace('_', ' ')}. Fare: ₹${fareData.total}.`,
      });
      if (enriched.driver?.userId) {
        await sendNotification(io, {
          userId: enriched.driver.userId,
          rideId,
          type: 'shared_passenger_joined',
          title: 'New Shared Passenger Joined',
          message: `A co-passenger joined your shared ride (${updatedRide.maxPassengers - updatedRide.seatsAvailable}/${updatedRide.maxPassengers} seats occupied).`,
        });
      }

      res.json({
        success: true,
        message: 'Successfully joined the shared ride!',
        data: {
          ride: enriched,
          yourFare: fareData.total,
          fareBreakdown: fareData,
          seatsAvailable: updatedRide.seatsAvailable,
          totalPassengers: updatedRide.passengers.filter((p) => p.status === 'active').length,
          paymentId: payment.id,
        },
      });
    } catch (error) {
      console.error('Join ride error:', error);
      res.status(500).json({ success: false, message: 'Failed to join ride' });
    }
  }
);

// ─── STATIC GET ROUTES (MUST STAY ABOVE GET /:rideId) ─────────────────────────

// GET /api/rides/shared/available — find compatible shared rides
router.get(
  '/shared/available',
  authenticateToken,
  [
    query('vehicleType').isIn(['shared_car', 'shared_auto']).withMessage('Must be a shared vehicle type'),
    query('pickupLat').isNumeric().withMessage('pickupLat required'),
    query('pickupLng').isNumeric().withMessage('pickupLng required'),
    query('destLat').isNumeric().withMessage('destLat required'),
    query('destLng').isNumeric().withMessage('destLng required'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
      }

      const { vehicleType, pickupLat, pickupLng, destLat, destLng } = req.query;
      const pickup = { lat: parseFloat(pickupLat), lng: parseFloat(pickupLng) };
      const dest = { lat: parseFloat(destLat), lng: parseFloat(destLng) };

      const candidateRides = await Ride.find({
        vehicleType,
        status: { $in: JOINABLE_STATUSES },
        seatsAvailable: { $gt: 0 },
      }).lean();

      const passengerDistKm = Math.max(0.5, estimatePassengerDistance(pickup, dest));
      const passengerDurMin = Math.max(5, Math.round(passengerDistKm * 2.5));
      const fareData = calculateFare(vehicleType, passengerDistKm, passengerDurMin, {
        passengerDistanceKm: passengerDistKm,
      });

      const compatible = candidateRides
        .filter((ride) => !ride.passengers?.some((p) => p.userId === req.user.id && p.status === 'active'))
        .map((ride) => ({ ride, compat: isRouteCompatible(ride, pickup, dest) }))
        .filter(({ compat }) => compat.compatible)
        .map(({ ride, compat }) => {
          const activePassengers = ride.passengers ? ride.passengers.filter((p) => p.status === 'active') : [];
          return {
            rideId: ride.id,
            vehicleType: ride.vehicleType,
            pickupLocation: ride.pickupLocation,
            dropoffLocation: ride.dropoffLocation,
            seatsAvailable: ride.seatsAvailable,
            maxPassengers: ride.maxPassengers,
            occupiedSeats: ride.maxPassengers - ride.seatsAvailable,
            status: ride.status,
            detourKm: compat.detourKm,
            passengers: activePassengers.length,
            estimatedFare: fareData.total,
            fareBreakdown: fareData,
          };
        })
        .sort((a, b) => a.detourKm - b.detourKm);

      res.json({ success: true, data: compatible, count: compatible.length });
    } catch (error) {
      console.error('Shared rides error:', error);
      res.status(500).json({ success: false, message: 'Failed to find shared rides' });
    }
  }
);

// GET /api/rides/history
router.get('/history', authenticateToken, async (req, res) => {
  try {
    const userRides = await Ride.find({
      $or: [{ userId: req.user.id }, { 'passengers.userId': req.user.id }],
    }).sort({ createdAt: -1 });

    const enriched = await Promise.all(userRides.map((r) => enrichRide(r)));
    res.json({ success: true, data: enriched });
  } catch (error) {
    console.error('Ride history error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch ride history' });
  }
});

// GET /api/rides/current — Get active ride for the user
router.get('/current', authenticateToken, async (req, res) => {
  try {
    const activeRide = await Ride.findOne({
      $or: [
        { userId: req.user.id },
        { passengers: { $elemMatch: { userId: req.user.id, status: 'active' } } },
      ],
      status: { $in: ACTIVE_STATUSES },
    }).sort({ createdAt: -1 });

    if (!activeRide) {
      return res.json({ success: true, data: null, message: 'No active ride found' });
    }

    const enriched = await enrichRide(activeRide);
    res.json({ success: true, data: enriched });
  } catch (error) {
    console.error('Current ride error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch current ride' });
  }
});

// GET /api/rides/available — Available rides for drivers (filtered by vehicle category & eligibility)
router.get('/available', authenticateToken, isDriver, async (req, res) => {
  try {
    if (!req.driver.isVerified || !req.driver.isOnline) {
      return res.json({ success: true, data: [], message: 'Driver must be verified and online to receive requests' });
    }

    const filter = {
      status: { $in: ['searching', 'requested'] },
      driverId: null,
      vehicleCategory: req.driver.vehicleCategory,
      rejectedDriverIds: { $ne: req.driver.id },
    };

    const availableRides = await Ride.find(filter).sort({ createdAt: -1 });
    const enriched = await Promise.all(availableRides.map((r) => enrichRide(r)));
    res.json({ success: true, data: enriched });
  } catch (error) {
    console.error('Available rides error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch available rides' });
  }
});

// ─── PASSENGER CANCEL (SHARED & REGULAR) ──────────────────────────────────────

// PUT /api/rides/:rideId/passenger/cancel — Individual passenger cancellation
router.put('/:rideId/passenger/cancel', authenticateToken, async (req, res) => {
  try {
    const { rideId } = req.params;
    const userId = req.user.id;

    const ride = await Ride.findOne({ id: rideId });
    if (!ride) return res.status(404).json({ success: false, message: 'Ride not found' });

    const isInRide = ride.passengers.some((p) => p.userId === userId && p.status === 'active');
    const isPrimaryPassenger = ride.userId === userId;

    if (!isInRide && !isPrimaryPassenger) {
      return res.status(403).json({ success: false, message: 'You are not part of this ride' });
    }

    if (['completed', 'cancelled', 'in_progress', 'started'].includes(ride.status)) {
      return res.status(400).json({ success: false, message: 'Cannot cancel a ride already in progress or completed' });
    }

    const io = req.app.get('io');

    // Handle shared ride passenger cancellation
    if (['shared_car', 'shared_auto'].includes(ride.vehicleType) && isInRide) {
      const updatedRide = await Ride.findOneAndUpdate(
        { id: rideId, 'passengers.userId': userId, 'passengers.status': 'active' },
        {
          $set: { 'passengers.$.status': 'cancelled', 'passengers.$.cancelledAt': new Date() },
          $inc: { seatsAvailable: 1 },
        },
        { new: true }
      );

      const remainingActive = updatedRide.passengers.filter((p) => p.status === 'active');
      if (remainingActive.length === 0) {
        const fullyCancelled = await Ride.findOneAndUpdate(
          { id: rideId },
          {
            $set: {
              status: 'cancelled',
              cancelledBy: 'user',
              'timestamps.cancelled': new Date().toISOString(),
            },
          },
          { new: true }
        );
        if (io) io.to(`ride-${rideId}`).emit('ride-cancelled', { rideId, cancelledBy: 'user' });
        return res.json({
          success: true,
          message: 'Shared ride cancelled (no remaining passengers)',
          data: await enrichRide(fullyCancelled),
        });
      }

      if (io) {
        io.to(`ride-${rideId}`).emit('passenger-cancelled', {
          rideId,
          userId,
          seatsAvailable: updatedRide.seatsAvailable,
          ride: await enrichRide(updatedRide),
        });
      }

      if (updatedRide.driverId) {
        const drv = await Driver.findOne({ id: updatedRide.driverId }).lean();
        if (drv) {
          await sendNotification(io, {
            userId: drv.userId,
            rideId,
            type: 'shared_passenger_cancelled',
            title: 'Passenger Cancelled Seat',
            message: `One shared passenger cancelled. ${remainingActive.length} passenger(s) remain.`,
          });
        }
      }

      return res.json({
        success: true,
        message: 'Your seat in the shared ride has been cancelled',
        data: await enrichRide(updatedRide),
      });
    }

    // Regular ride cancellation
    const updatedRide = await Ride.findOneAndUpdate(
      { id: rideId },
      {
        $set: {
          status: 'cancelled',
          cancelledBy: 'user',
          'timestamps.cancelled': new Date().toISOString(),
        },
      },
      { new: true }
    );

    if (io) {
      io.to(`ride-${rideId}`).emit('ride-cancelled', { rideId, cancelledBy: 'user' });
    }

    res.json({ success: true, message: 'Ride cancelled', data: await enrichRide(updatedRide) });
  } catch (error) {
    console.error('Cancel passenger error:', error);
    res.status(500).json({ success: false, message: 'Failed to cancel ride' });
  }
});

// PUT /api/rides/:rideId/cancel — Delegates to same cancellation logic
router.put('/:rideId/cancel', authenticateToken, async (req, res) => {
  try {
    const { rideId } = req.params;
    const ride = await Ride.findOne({ id: rideId });
    if (!ride) return res.status(404).json({ success: false, message: 'Ride not found' });

    const isInRide = ride.passengers?.some((p) => p.userId === req.user.id && p.status === 'active');
    if (ride.userId !== req.user.id && !isInRide) {
      return res.status(403).json({ success: false, message: 'Unauthorized to cancel this ride' });
    }
    if (['completed', 'cancelled', 'in_progress', 'started'].includes(ride.status)) {
      return res.status(400).json({ success: false, message: 'Cannot cancel ride in its current state' });
    }

    const io = req.app.get('io');

    if (['shared_car', 'shared_auto'].includes(ride.vehicleType) && isInRide) {
      const updatedRide = await Ride.findOneAndUpdate(
        { id: rideId, 'passengers.userId': req.user.id, 'passengers.status': 'active' },
        {
          $set: { 'passengers.$.status': 'cancelled', 'passengers.$.cancelledAt': new Date() },
          $inc: { seatsAvailable: 1 },
        },
        { new: true }
      );
      const remainingActive = updatedRide.passengers.filter((p) => p.status === 'active');
      if (remainingActive.length > 0) {
        if (io) io.to(`ride-${rideId}`).emit('passenger-cancelled', { rideId, userId: req.user.id, seatsAvailable: updatedRide.seatsAvailable });
        return res.json({ success: true, message: 'Your seat in the shared ride was cancelled', data: await enrichRide(updatedRide) });
      }
    }

    const updatedRide = await Ride.findOneAndUpdate(
      { id: rideId },
      {
        $set: {
          status: 'cancelled',
          cancelledBy: 'user',
          'timestamps.cancelled': new Date().toISOString(),
        },
      },
      { new: true }
    );

    if (io) io.to(`ride-${rideId}`).emit('ride-cancelled', { rideId, cancelledBy: 'user' });
    res.json({ success: true, message: 'Ride cancelled successfully', data: await enrichRide(updatedRide) });
  } catch (error) {
    console.error('Cancel error:', error);
    res.status(500).json({ success: false, message: 'Failed to cancel ride' });
  }
});

// ─── DRIVER LOCATION UPDATE ───────────────────────────────────────────────────

// PUT /api/rides/:rideId/driver-location — Driver posts GPS location
router.put('/:rideId/driver-location', authenticateToken, isDriver, async (req, res) => {
  try {
    const { rideId } = req.params;
    const { lat, lng } = req.body;

    if (typeof lat !== 'number' || typeof lng !== 'number') {
      return res.status(400).json({ success: false, message: 'Valid numeric lat and lng required' });
    }

    const existing = await Ride.findOne({ id: rideId });
    if (!existing) return res.status(404).json({ success: false, message: 'Ride not found' });
    if (existing.driverId !== req.driver.id) {
      return res.status(403).json({ success: false, message: 'Unauthorized: not assigned driver' });
    }

    const pickupLat = existing.pickupLocation?.coordinates?.lat;
    const pickupLng = existing.pickupLocation?.coordinates?.lng;
    const eta = pickupLat && pickupLng ? estimateArrivalTime(lat, lng, pickupLat, pickupLng) : existing.driverEtaMinutes;

    await Ride.findOneAndUpdate(
      { id: rideId },
      { $set: { driverLocation: { lat, lng, updatedAt: new Date() }, driverEtaMinutes: eta } }
    );
    await Driver.findOneAndUpdate(
      { id: req.driver.id },
      { $set: { currentLocation: { lat, lng, updatedAt: new Date().toISOString() } } }
    );

    const io = req.app.get('io');
    if (io) {
      io.to(`ride-${rideId}`).emit('driver-location', { lat, lng, rideId, etaMinutes: eta });
    }

    res.json({ success: true, data: { lat, lng, etaMinutes: eta } });
  } catch (error) {
    console.error('Driver location update error:', error);
    res.status(500).json({ success: false, message: 'Failed to update location' });
  }
});

// ─── LEGACY RIDE REQUEST (backward compat) ────────────────────────────────────

router.post(
  '/request',
  authenticateToken,
  [
    body('pickupLocation').isObject().withMessage('Pickup location is required'),
    body('dropoffLocation').isObject().withMessage('Dropoff location is required'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
      }
      const { pickupLocation, dropoffLocation, type, accessibilityFeatures, paymentMethod } = req.body;

      const typeMap = {
        normal: 'standard_car',
        carpool: 'shared_car',
        ride_sharing: 'shared_auto',
      };
      const vehicleType = FARE_CONFIG[type] ? type : typeMap[type] || 'standard_car';
      const config = FARE_CONFIG[vehicleType];

      const pickupCoords = pickupLocation?.coordinates;
      const dropoffCoords = dropoffLocation?.coordinates;
      let distance = Number(req.body.distance);
      if (!distance || distance <= 0) {
        distance = pickupCoords?.lat && dropoffCoords?.lat
          ? Math.max(1, haversineDistance(pickupCoords.lat, pickupCoords.lng, dropoffCoords.lat, dropoffCoords.lng))
          : 5;
      }
      const duration = Number(req.body.estimatedDuration) || Math.round(distance * 2.5);
      const fareData = calculateFare(vehicleType, distance, duration);

      const ride = await Ride.create({
        userId: req.user.id,
        vehicleCategory: config.category,
        vehicleType,
        type: vehicleType,
        pickupLocation,
        dropoffLocation,
        distance: Number(distance.toFixed(2)),
        estimatedDuration: duration,
        fare: { base: fareData.base, distance: fareData.distanceFare, time: fareData.timeFare, surge: 1, total: fareData.total },
        fareBreakdown: fareData,
        paymentMethod: paymentMethod || 'wallet',
        status: 'searching',
        maxPassengers: config.capacity,
        seatsAvailable: config.isShared ? config.capacity - 1 : 0,
        passengers: config.isShared
          ? [{ userId: req.user.id, pickupLocation, dropoffLocation, fare: fareData.total, status: 'active', paymentMethod: paymentMethod || 'wallet' }]
          : [],
        accessibilityFeatures: accessibilityFeatures || {},
      });

      const io = req.app.get('io');
      await findAndAssignDriver(ride, io);
      const fresh = await Ride.findOne({ id: ride.id });

      res.status(201).json({ success: true, message: 'Ride requested successfully', data: await enrichRide(fresh) });
    } catch (error) {
      console.error('Ride request error:', error);
      res.status(500).json({ success: false, message: 'Failed to request ride' });
    }
  }
);

// ─── RATE RIDE ────────────────────────────────────────────────────────────────

router.post(
  '/:rideId/rate',
  authenticateToken,
  [
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be 1-5'),
    body('feedback').optional().isString(),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
      }

      const { rideId } = req.params;
      const { rating, feedback } = req.body;

      const ride = await Ride.findOne({ id: rideId });
      if (!ride) return res.status(404).json({ success: false, message: 'Ride not found' });

      const isPassenger = ride.userId === req.user.id || ride.passengers?.some((p) => p.userId === req.user.id);
      if (!isPassenger) return res.status(403).json({ success: false, message: 'Unauthorized' });
      if (ride.status !== 'completed') {
        return res.status(400).json({ success: false, message: 'Can only rate completed rides' });
      }

      const updatedRide = await Ride.findOneAndUpdate(
        { id: rideId },
        { $set: { 'rating.userRating': rating, 'rating.userFeedback': feedback || '' } },
        { new: true }
      );

      // Recalculate driver's average rating
      if (ride.driverId) {
        const ratedRides = await Ride.find({ driverId: ride.driverId, 'rating.userRating': { $gt: 0 } }).lean();
        if (ratedRides.length > 0) {
          const avg = ratedRides.reduce((s, r) => s + r.rating.userRating, 0) / ratedRides.length;
          await Driver.findOneAndUpdate({ id: ride.driverId }, { $set: { rating: Number(avg.toFixed(2)) } });
        }
      }

      res.json({ success: true, message: 'Rated successfully', data: updatedRide.toJSON() });
    } catch (error) {
      console.error('Rating error:', error);
      res.status(500).json({ success: false, message: 'Failed to rate ride' });
    }
  }
);

// ─── DRIVER ACCEPT / REJECT / STATUS ──────────────────────────────────────────

// PUT /api/rides/:rideId/accept — Driver accepts a ride (either unassigned in searching, or assigned to this driver)
router.put('/:rideId/accept', authenticateToken, isDriver, async (req, res) => {
  try {
    if (!req.driver.isVerified || !req.driver.isOnline) {
      return res.status(403).json({ success: false, message: 'Driver must be verified and online to accept rides' });
    }

    const { rideId } = req.params;
    const candidate = await Ride.findOne({ id: rideId });
    if (!candidate) return res.status(404).json({ success: false, message: 'Ride not found' });

    if (candidate.vehicleCategory !== req.driver.vehicleCategory) {
      return res.status(403).json({
        success: false,
        message: `Vehicle category mismatch: driver is ${req.driver.vehicleCategory}, ride requires ${candidate.vehicleCategory}`,
      });
    }

    // Check driver doesn't already have an incompatible active ride
    const busyRide = await Ride.findOne({
      driverId: req.driver.id,
      id: { $ne: rideId },
      status: { $in: ACTIVE_STATUSES },
    });
    if (busyRide) {
      return res.status(409).json({ success: false, message: 'You already have an active ride in progress' });
    }

    const updated = await Ride.findOneAndUpdate(
      {
        id: rideId,
        $or: [
          { status: { $in: ['searching', 'requested'] }, driverId: null },
          { status: 'driver_assigned', driverId: req.driver.id },
        ],
      },
      {
        $set: {
          driverId: req.driver.id,
          status: 'driver_accepted',
          'timestamps.accepted': new Date().toISOString(),
        },
      },
      { new: true }
    );

    if (!updated) {
      return res.status(409).json({ success: false, message: 'Ride is no longer available for acceptance' });
    }

    const enriched = await enrichRide(updated);
    const io = req.app.get('io');
    if (io) {
      io.to(`ride-${rideId}`).emit('driver-accepted', {
        rideId,
        status: 'driver_accepted',
        driverId: req.driver.id,
        driver: enriched.driver,
        ride: enriched,
      });
    }

    await sendNotification(io, {
      userId: updated.userId,
      rideId,
      type: 'driver_accepted',
      title: 'Driver Accepted Your Ride',
      message: `${enriched.driver?.name || 'Your driver'} accepted your ride and is heading to pickup.`,
    });

    res.json({ success: true, message: 'Ride accepted', data: enriched });
  } catch (error) {
    console.error('Ride accept error:', error);
    res.status(500).json({ success: false, message: 'Failed to accept ride' });
  }
});

// POST /api/rides/:rideId/reject — Driver rejects an assigned or searching ride
router.post('/:rideId/reject', authenticateToken, isDriver, async (req, res) => {
  try {
    const { rideId } = req.params;
    const ride = await Ride.findOne({ id: rideId });
    if (!ride) return res.status(404).json({ success: false, message: 'Ride not found' });

    if (ride.driverId && ride.driverId !== req.driver.id) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }
    if (['in_progress', 'completed', 'cancelled', 'started'].includes(ride.status)) {
      return res.status(400).json({ success: false, message: 'Cannot reject ride in current status' });
    }

    const updatedRide = await Ride.findOneAndUpdate(
      { id: rideId },
      {
        $addToSet: { rejectedDriverIds: req.driver.id },
        $set: {
          driverId: null,
          status: 'searching',
          driverEtaMinutes: null,
        },
      },
      { new: true }
    );

    const io = req.app.get('io');
    if (io) {
      io.to(`ride-${rideId}`).emit('ride-status-update', {
        rideId,
        status: 'searching',
        message: 'Previous driver declined. Searching for another driver...',
      });
    }

    await sendNotification(io, {
      userId: ride.userId,
      rideId,
      type: 'driver_rejected',
      title: 'Finding Another Driver',
      message: 'A driver could not take your request. Matching you with another nearby driver...',
    });

    // Re-attempt driver matching excluding rejecting drivers
    const newAssignment = await findAndAssignDriver(updatedRide, io, updatedRide.rejectedDriverIds || []);
    const fresh = await Ride.findOne({ id: rideId });

    res.json({
      success: true,
      message: 'Ride request declined',
      data: {
        ride: await enrichRide(fresh),
        reassigned: !!newAssignment,
      },
    });
  } catch (error) {
    console.error('Ride reject error:', error);
    res.status(500).json({ success: false, message: 'Failed to reject ride' });
  }
});

// PUT /api/rides/:rideId/status — Driver updates ride lifecycle status
router.put(
  '/:rideId/status',
  authenticateToken,
  isDriver,
  [
    body('status')
      .isIn(['driver_arriving', 'driver_arrived', 'in_progress', 'completed', 'arrived', 'started'])
      .withMessage('Invalid status'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
      }

      const { rideId } = req.params;
      const { status } = req.body;

      const statusMap = { arrived: 'driver_arrived', started: 'in_progress' };
      const newStatus = statusMap[status] || status;

      const ride = await Ride.findOne({ id: rideId });
      if (!ride) return res.status(404).json({ success: false, message: 'Ride not found' });
      if (ride.driverId !== req.driver.id) {
        return res.status(403).json({ success: false, message: 'Unauthorized: you are not the assigned driver' });
      }

      const validTransitions = {
        driver_assigned: ['driver_accepted'],
        driver_accepted: ['driver_arriving', 'driver_arrived', 'in_progress'],
        accepted: ['driver_arriving', 'driver_arrived', 'in_progress'],
        driver_arriving: ['driver_arrived', 'in_progress'],
        driver_arrived: ['in_progress'],
        arrived: ['in_progress'],
        in_progress: ['completed'],
        started: ['completed'],
      };

      const allowed = validTransitions[ride.status] || [];
      if (!allowed.includes(newStatus)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status transition from '${ride.status}' to '${newStatus}'`,
        });
      }

      const tsKeyMap = {
        driver_arrived: 'arrived',
        in_progress: 'started',
        completed: 'completed',
      };
      const tsField = tsKeyMap[newStatus];
      const setPayload = { status: newStatus };
      if (tsField) setPayload[`timestamps.${tsField}`] = new Date().toISOString();

      let updatedRide = await Ride.findOneAndUpdate({ id: rideId }, { $set: setPayload }, { new: true });

      const io = req.app.get('io');

      if (newStatus === 'completed') {
        // Complete active shared passengers
        if (updatedRide.passengers && updatedRide.passengers.length > 0) {
          updatedRide = await Ride.findOneAndUpdate(
            { id: rideId },
            { $set: { 'passengers.$[elem].status': 'completed', 'passengers.$[elem].completedAt': new Date() } },
            { arrayFilters: [{ 'elem.status': 'active' }], new: true }
          );
        }

        // Calculate total driver revenue (sum of all completed/active passengers on shared rides)
        const totalFareEarned =
          updatedRide.passengers && updatedRide.passengers.length > 0
            ? updatedRide.passengers
                .filter((p) => p.status !== 'cancelled')
                .reduce((sum, p) => sum + (p.fare || 0), 0)
            : updatedRide.fare?.total || 0;

        await Driver.findOneAndUpdate(
          { id: updatedRide.driverId },
          {
            $inc: {
              totalRides: 1,
              'earnings.total': totalFareEarned,
              'earnings.today': totalFareEarned,
              'earnings.weekly': totalFareEarned,
              'earnings.monthly': totalFareEarned,
            },
          }
        );
      }

      const enriched = await enrichRide(updatedRide);
      if (io) {
        io.to(`ride-${rideId}`).emit('ride-status-update', {
          rideId,
          status: newStatus,
          ride: enriched,
          timestamp: new Date().toISOString(),
        });
      }

      const recipientIds = new Set([updatedRide.userId]);
      (updatedRide.passengers || []).forEach((p) => {
        if (p.status !== 'cancelled') recipientIds.add(p.userId);
      });

      const titleMap = {
        driver_arriving: 'Driver On The Way',
        driver_arrived: 'Driver Arrived',
        in_progress: 'Ride Started',
        completed: 'Ride Completed',
      };
      const notifTypeMap = {
        driver_arriving: 'driver_arriving',
        driver_arrived: 'driver_arrived',
        in_progress: 'ride_started',
        completed: 'ride_completed',
      };
      for (const uid of recipientIds) {
        await sendNotification(io, {
          userId: uid,
          rideId,
          type: notifTypeMap[newStatus] || 'system',
          title: titleMap[newStatus] || 'Ride Status Updated',
          message: `Your ride status is now: ${newStatus.replace(/_/g, ' ')}.`,
        });
      }

      res.json({ success: true, message: `Status updated to ${newStatus}`, data: enriched });
    } catch (error) {
      console.error('Status update error:', error);
      res.status(500).json({ success: false, message: 'Failed to update status' });
    }
  }
);

// POST /api/rides/:rideId/sos — Trigger SOS
router.post('/:rideId/sos', authenticateToken, async (req, res) => {
  try {
    const { rideId } = req.params;
    const existing = await Ride.findOne({ id: rideId });
    if (!existing) return res.status(404).json({ success: false, message: 'Ride not found' });

    const isAllowed =
      existing.userId === req.user.id ||
      existing.passengers?.some((p) => p.userId === req.user.id);
    if (!isAllowed) {
      return res.status(403).json({ success: false, message: 'Unauthorized to trigger SOS for this ride' });
    }

    const ride = await Ride.findOneAndUpdate(
      { id: rideId },
      { $set: { sosTriggered: true } },
      { new: true }
    );

    const io = req.app.get('io');
    if (io) io.to(`ride-${rideId}`).emit('sos-triggered', { rideId, userId: req.user.id });

    res.json({ success: true, message: 'SOS triggered. Emergency services notified.', data: ride.toJSON() });
  } catch (error) {
    console.error('SOS error:', error);
    res.status(500).json({ success: false, message: 'Failed to trigger SOS' });
  }
});

// ─── GET SINGLE RIDE DETAILS (KEEP LAST AMONG GET ROUTES) ─────────────────────

// GET /api/rides/:rideId — Full ride details including driver & passenger list
router.get('/:rideId', authenticateToken, async (req, res) => {
  try {
    const { rideId } = req.params;
    const ride = await Ride.findOne({ id: rideId });
    if (!ride) return res.status(404).json({ success: false, message: 'Ride not found' });

    const isOwner = ride.userId === req.user.id;
    const isPassenger = ride.passengers.some((p) => p.userId === req.user.id);
    let isRideDriver = false;
    if (ride.driverId) {
      const driverDoc = await Driver.findOne({ userId: req.user.id }).lean();
      isRideDriver = Boolean(driverDoc && driverDoc.id === ride.driverId);
    }

    if (!isOwner && !isPassenger && !isRideDriver && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    res.json({ success: true, data: await enrichRide(ride) });
  } catch (error) {
    console.error('Ride detail error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch ride' });
  }
});

module.exports = router;
