const express = require('express');
const Driver = require('../models/Driver');
const User = require('../models/User');
const { FARE_CONFIG } = require('../utils/fareCalculator');
const { haversineDistance } = require('../utils/routeCompatibility');

const router = express.Router();

// GET /api/vehicles/types — return all vehicle categories with pricing
router.get('/types', (_req, res) => {
  try {
    const types = Object.entries(FARE_CONFIG).map(([key, config]) => ({
      id: key,
      label: config.label,
      category: config.category,
      capacity: config.capacity,
      baseFare: config.baseFare,
      perKm: config.perKm,
      perMin: config.perMin,
      minimumFare: config.minimumFare,
      isShared: config.isShared,
      sharedDiscount: config.sharedDiscount || 0,
      icon: config.icon,
      description: config.description,
      cancellationCharge: config.cancellationCharge,
    }));

    const grouped = {
      car: types.filter((t) => t.category === 'car'),
      auto: types.filter((t) => t.category === 'auto'),
      bike: types.filter((t) => t.category === 'bike'),
    };

    res.json({
      success: true,
      data: { types, grouped },
    });
  } catch (error) {
    console.error('Vehicle types error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch vehicle types' });
  }
});

// GET /api/vehicles/available?lat=&lng=&vehicleCategory=&vehicleType=
// Find online drivers for the given category/type (sorts nearest first when GPS present, never drops online drivers without GPS)
router.get('/available', async (req, res) => {
  try {
    const { lat, lng, vehicleCategory, vehicleType } = req.query;

    const filter = { isOnline: true };
    if (vehicleCategory) filter.vehicleCategory = vehicleCategory;
    if (vehicleType) filter.vehicleType = vehicleType;

    const drivers = await Driver.find(filter).lean();

    const userIds = drivers.map((d) => d.userId);
    const users = userIds.length > 0 ? await User.find({ id: { $in: userIds } }).select('id name').lean() : [];
    const userMap = new Map(users.map((u) => [u.id, u.name]));

    const hasUserCoords = lat !== undefined && lng !== undefined && !Number.isNaN(parseFloat(lat)) && !Number.isNaN(parseFloat(lng));
    const userLat = hasUserCoords ? parseFloat(lat) : 0;
    const userLng = hasUserCoords ? parseFloat(lng) : 0;

    const result = drivers
      .map((d) => {
        const hasDriverCoords =
          typeof d.currentLocation?.lat === 'number' && typeof d.currentLocation?.lng === 'number';
        const distKm =
          hasUserCoords && hasDriverCoords
            ? haversineDistance(userLat, userLng, d.currentLocation.lat, d.currentLocation.lng)
            : null;
        return {
          ...d,
          driverName: userMap.get(d.userId) || 'Driver',
          distanceKm: distKm !== null ? Number(distKm.toFixed(2)) : null,
          estimatedArrivalMin: distKm !== null ? Math.max(1, Math.ceil((distKm / 22) * 60)) : 5,
        };
      })
      .sort((a, b) => {
        if (a.distanceKm !== null && b.distanceKm !== null) return a.distanceKm - b.distanceKm;
        if (a.distanceKm !== null) return -1;
        if (b.distanceKm !== null) return 1;
        return 0;
      });

    // Breakdown count by specific vehicleType
    const byType = {};
    result.forEach((d) => {
      if (d.vehicleType) {
        byType[d.vehicleType] = (byType[d.vehicleType] || 0) + 1;
      }
    });

    res.json({
      success: true,
      data: result.slice(0, 20),
      count: result.length,
      byType,
    });
  } catch (error) {
    console.error('Available vehicles error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch available vehicles' });
  }
});

module.exports = router;
