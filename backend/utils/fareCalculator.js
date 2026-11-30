const FARE_CONFIG = require('../config/fareConfig');

/**
 * Calculate fare for a ride segment
 * @param {string} vehicleType - e.g. 'standard_car', 'shared_auto'
 * @param {number} distanceKm - distance in kilometres
 * @param {number} durationMin - estimated duration in minutes
 * @param {object} options - { surgeMultiplier, waitingMinutes, passengerDistanceKm }
 */
function calculateFare(vehicleType, distanceKm, durationMin, options = {}) {
  const config = FARE_CONFIG[vehicleType];
  if (!config) {
    throw new Error(`Unknown vehicle type: ${vehicleType}`);
  }

  const {
    surgeMultiplier = 1,
    waitingMinutes = 0,
    passengerDistanceKm = null,
  } = options;

  const effectiveDistance = Math.max(0.5, Number(passengerDistanceKm !== null ? passengerDistanceKm : distanceKm) || 0);
  const effectiveDuration = Math.max(1, Number(durationMin) || Math.ceil(effectiveDistance * 2.5));

  const baseFare = config.baseFare;
  const distanceFare = effectiveDistance * config.perKm;
  const timeFare = effectiveDuration * config.perMin;
  const waitingCharge = waitingMinutes * config.waitingChargePerMin;

  let subtotal = (baseFare + distanceFare + timeFare + waitingCharge) * surgeMultiplier;

  let discountAmount = 0;
  if (config.isShared && config.sharedDiscount) {
    discountAmount = subtotal * config.sharedDiscount;
    subtotal = subtotal - discountAmount;
  }

  const total = Math.max(Math.round(subtotal), config.minimumFare);

  return {
    base: Math.round(baseFare),
    distanceFare: Math.round(distanceFare),
    timeFare: Math.round(timeFare),
    waitingCharge: Math.round(waitingCharge),
    surgeMultiplier,
    sharedDiscount: config.isShared && config.sharedDiscount ? config.sharedDiscount : 0,
    discountAmount: Math.round(discountAmount),
    minimumFare: config.minimumFare,
    cancellationCharge: config.cancellationCharge,
    total,
    currency: 'INR',
    vehicleType,
    vehicleCategory: config.category,
    label: config.label,
    isShared: config.isShared,
    capacity: config.capacity,
    distanceKm: Number(effectiveDistance.toFixed(2)),
    durationMin: Math.round(effectiveDuration),
  };
}

/**
 * Estimate arrival time in minutes using Haversine distance
 */
function estimateArrivalTime(driverLat, driverLng, pickupLat, pickupLng) {
  const R = 6371;
  const dLat = ((pickupLat - driverLat) * Math.PI) / 180;
  const dLon = ((pickupLng - driverLng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((driverLat * Math.PI) / 180) *
      Math.cos((pickupLat * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distanceKm = R * c;

  const eta = Math.ceil((distanceKm / 22) * 60);
  return Math.max(1, eta);
}

module.exports = { calculateFare, estimateArrivalTime, FARE_CONFIG };
