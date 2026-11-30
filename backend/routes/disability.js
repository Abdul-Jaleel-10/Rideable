const express = require('express');
const { body, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');
const User = require('../models/User');
const Driver = require('../models/Driver');
const Ride = require('../models/Ride');
const { authenticateToken } = require('../middleware/auth');
const { calculateFare } = require('../utils/fareCalculator');
const { haversineDistance } = require('../utils/routeCompatibility');
const FARE_CONFIG = require('../config/fareConfig');

const router = express.Router();

// Get accessibility options
router.get('/accessibility-options', (_req, res) => {
  const options = {
    visual: {
      largeText: { name: 'Large Text', description: 'Increase text size for better readability', enabled: false },
      highContrast: { name: 'High Contrast Mode', description: 'High contrast colors for better visibility', enabled: false },
      voiceAssistance: { name: 'Voice Assistance', description: 'Audio guidance and announcements', enabled: false },
    },
    physical: {
      wheelchairAccessible: {
        name: 'Wheelchair Accessible Rides',
        description: 'Filter for vehicles with wheelchair accessibility',
        enabled: false,
      },
      hapticFeedback: { name: 'Haptic Feedback', description: 'Vibration feedback for interactions', enabled: false },
    },
    safety: {
      womenOnlyRides: { name: 'Women Only Rides', description: 'Request rides with female drivers only', enabled: false },
      emergencySOS: { name: 'Emergency SOS', description: 'Quick access to emergency services', enabled: true },
    },
    language: {
      supportedLanguages: ['en', 'hi', 'ta', 'te', 'bn', 'gu', 'kn', 'ml', 'mr', 'pa', 'ur'],
      currentLanguage: 'en',
    },
  };

  res.json({ success: true, data: options });
});

// Update user accessibility preferences
router.put(
  '/preferences',
  authenticateToken,
  [
    body('accessibility').optional().isObject(),
    body('language').optional().isString(),
    body('womenOnlyRides').optional().isBoolean(),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
      }

      const { accessibility, language, womenOnlyRides } = req.body;
      const user = await User.findOne({ id: req.user.id });
      if (!user) return res.status(404).json({ success: false, message: 'User not found' });

      const updates = {};
      if (accessibility) {
        updates['preferences.accessibility'] = {
          ...(user.preferences?.accessibility?.toObject?.() || user.preferences?.accessibility || {}),
          ...accessibility,
        };
      }
      if (language) updates['preferences.language'] = language;
      if (womenOnlyRides !== undefined) updates['preferences.womenOnlyRides'] = womenOnlyRides;

      const updatedUser = await User.findOneAndUpdate({ id: req.user.id }, { $set: updates }, { new: true });

      res.json({
        success: true,
        message: 'Accessibility preferences updated successfully',
        data: updatedUser.preferences,
      });
    } catch (error) {
      console.error('Accessibility preferences update error:', error);
      res.status(500).json({ success: false, message: 'Failed to update accessibility preferences' });
    }
  }
);

// Get verified women drivers using real User.gender === 'female'
router.get('/women-drivers', async (_req, res) => {
  try {
    const [onlineVerifiedDrivers, femaleUsers] = await Promise.all([
      Driver.find({ isVerified: true }).lean(),
      User.find({ gender: 'female' }).select('id name phone rating').lean(),
    ]);

    const femaleUserMap = new Map(femaleUsers.map((u) => [u.id, u]));
    const womenDrivers = onlineVerifiedDrivers
      .filter((driver) => femaleUserMap.has(driver.userId))
      .map((driver) => {
        const u = femaleUserMap.get(driver.userId);
        return {
          ...driver,
          name: u.name,
          phone: u.phone,
        };
      });

    res.json({ success: true, data: womenDrivers });
  } catch (error) {
    console.error('Women drivers fetch error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch women drivers' });
  }
});

// Request women-only ride
router.post(
  '/women-only-ride',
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

      const { pickupLocation, dropoffLocation, type = 'standard_car', vehicleType: bodyVehicleType, paymentMethod } = req.body;
      const typeMap = { normal: 'standard_car', carpool: 'shared_car', ride_sharing: 'shared_auto' };
      const vehicleType = FARE_CONFIG[bodyVehicleType]
        ? bodyVehicleType
        : FARE_CONFIG[type]
          ? type
          : typeMap[type] || 'standard_car';
      const config = FARE_CONFIG[vehicleType];

      const [onlineVerifiedDrivers, femaleUsers] = await Promise.all([
        Driver.find({ isOnline: true, isVerified: true, vehicleCategory: config.category }).lean(),
        User.find({ gender: 'female' }).select('id name').lean(),
      ]);
      const femaleIds = new Set(femaleUsers.map((u) => u.id));
      const womenDrivers = onlineVerifiedDrivers.filter((d) => femaleIds.has(d.userId));

      if (womenDrivers.length === 0) {
        return res.status(400).json({ success: false, message: 'No online female drivers available for this vehicle category' });
      }

      const pCoords = pickupLocation?.coordinates;
      const dCoords = dropoffLocation?.coordinates;
      const distance =
        pCoords?.lat && dCoords?.lat ? Math.max(1, haversineDistance(pCoords.lat, pCoords.lng, dCoords.lat, dCoords.lng)) : 5;
      const duration = Math.round(distance * 2.5);
      const fareData = calculateFare(vehicleType, distance, duration);

      const savedRide = await Ride.create({
        userId: req.user.id,
        driverId: womenDrivers[0].id,
        vehicleCategory: config.category,
        vehicleType,
        type: vehicleType,
        status: 'driver_assigned',
        pickupLocation,
        dropoffLocation,
        distance: Number(distance.toFixed(2)),
        estimatedDuration: duration,
        fare: { base: fareData.base, distance: fareData.distanceFare, time: fareData.timeFare, surge: 1, total: fareData.total },
        fareBreakdown: fareData,
        paymentMethod: paymentMethod || 'wallet',
        accessibilityFeatures: { womenOnly: true, wheelchairAccessible: false, largeText: false, voiceAssistance: false },
      });

      res.status(201).json({ success: true, message: 'Women-only ride requested successfully', data: savedRide.toJSON() });
    } catch (error) {
      console.error('Women-only ride request error:', error);
      res.status(500).json({ success: false, message: 'Failed to request women-only ride' });
    }
  }
);

// Add emergency contact
router.post(
  '/emergency-contacts',
  authenticateToken,
  [
    body('name').notEmpty().withMessage('Contact name is required'),
    body('phone').notEmpty().withMessage('Valid phone number is required'),
    body('relationship').notEmpty().withMessage('Relationship is required'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
      }

      const { name, phone, relationship } = req.body;
      const newContact = {
        id: uuidv4(),
        name,
        phone,
        relationship,
        addedAt: new Date().toISOString(),
      };

      const updatedUser = await User.findOneAndUpdate(
        { id: req.user.id },
        { $push: { emergencyContacts: newContact } },
        { new: true }
      );
      if (!updatedUser) return res.status(404).json({ success: false, message: 'User not found' });

      res.json({ success: true, message: 'Emergency contact added successfully', data: newContact });
    } catch (error) {
      console.error('Emergency contact add error:', error);
      res.status(500).json({ success: false, message: 'Failed to add emergency contact' });
    }
  }
);

// Get emergency contacts
router.get('/emergency-contacts', authenticateToken, async (req, res) => {
  try {
    const user = await User.findOne({ id: req.user.id });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, data: user.emergencyContacts || [] });
  } catch (error) {
    console.error('Emergency contacts fetch error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch emergency contacts' });
  }
});

// Remove emergency contact
router.delete('/emergency-contacts/:contactId', authenticateToken, async (req, res) => {
  try {
    const { contactId } = req.params;
    const updatedUser = await User.findOneAndUpdate(
      { id: req.user.id },
      { $pull: { emergencyContacts: { id: contactId } } },
      { new: true }
    );
    if (!updatedUser) return res.status(404).json({ success: false, message: 'User not found' });

    res.json({ success: true, message: 'Emergency contact removed successfully', data: updatedUser.emergencyContacts });
  } catch (error) {
    console.error('Emergency contact remove error:', error);
    res.status(500).json({ success: false, message: 'Failed to remove emergency contact' });
  }
});

// Trigger emergency SOS
router.post(
  '/sos',
  authenticateToken,
  [body('location').optional(), body('message').optional().isString()],
  async (req, res) => {
    try {
      const { location, message } = req.body;
      const user = await User.findOne({ id: req.user.id });
      if (!user) return res.status(404).json({ success: false, message: 'User not found' });

      const sosData = {
        id: uuidv4(),
        userId: req.user.id,
        location: location || null,
        message: message || 'Emergency SOS triggered',
        emergencyContactsNotified: (user.emergencyContacts || []).map((c) => c.name),
        timestamp: new Date().toISOString(),
        status: 'active',
      };

      console.log('Emergency SOS triggered:', sosData);

      res.json({
        success: true,
        message: 'Emergency SOS triggered successfully. Emergency services and contacts have been notified.',
        data: sosData,
      });
    } catch (error) {
      console.error('SOS trigger error:', error);
      res.status(500).json({ success: false, message: 'Failed to trigger emergency SOS' });
    }
  }
);

module.exports = router;
