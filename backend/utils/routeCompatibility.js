/**
 * Route compatibility utilities for shared rides.
 * Uses Haversine distance to check if a new passenger's route
 * is compatible with an existing shared ride route.
 */

const MAX_PICKUP_DETOUR_KM = 2.0;   // Max extra distance to pick up a new passenger
const MAX_DEST_PROXIMITY_KM = 3.0;  // Max distance between new passenger's dest and existing route

/**
 * Haversine distance between two lat/lng points in km
 */
function haversineDistance(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Check if a new passenger can join an existing shared ride.
 * 
 * Rules:
 * 1. New passenger's pickup must be within MAX_PICKUP_DETOUR_KM of the existing route corridor
 * 2. New passenger's destination must be within MAX_DEST_PROXIMITY_KM of the existing route corridor
 * 3. The ride must be traveling in generally the same direction
 * 
 * @param {object} existingRide - { pickupLocation, dropoffLocation }
 * @param {object} newPickup - { lat, lng }
 * @param {object} newDropoff - { lat, lng }
 * @returns {{ compatible: boolean, reason: string, detourKm: number }}
 */
function isRouteCompatible(existingRide, newPickup, newDropoff) {
  try {
    const existingPickup = existingRide.pickupLocation?.coordinates;
    const existingDropoff = existingRide.dropoffLocation?.coordinates;

    if (!existingPickup || !existingDropoff || !newPickup || !newDropoff) {
      return { compatible: false, reason: 'Missing location data', detourKm: 0 };
    }

    const { lat: ep_lat, lng: ep_lng } = existingPickup;
    const { lat: ed_lat, lng: ed_lng } = existingDropoff;
    const { lat: np_lat, lng: np_lng } = newPickup;
    const { lat: nd_lat, lng: nd_lng } = newDropoff;

    // Distance from new pickup to the existing route segment (approximate as min of distance to either endpoint)
    const distToExistingPickup = haversineDistance(np_lat, np_lng, ep_lat, ep_lng);
    const distToExistingDropoff = haversineDistance(np_lat, np_lng, ed_lat, ed_lng);

    // The new pickup should be somewhere along the existing route (not too far from start or end)
    const pickupDetour = Math.min(distToExistingPickup, distToExistingDropoff);
    
    // Check if new pickup is on the route corridor
    // Simple heuristic: check distance from new pickup to the line segment
    const distNewPickupToRoute = pointToSegmentDistance(np_lat, np_lng, ep_lat, ep_lng, ed_lat, ed_lng);

    // New destination should be reachable after new pickup without unreasonable detour
    const distNewDropoffToRoute = pointToSegmentDistance(nd_lat, nd_lng, ep_lat, ep_lng, ed_lat, ed_lng);

    // Check direction compatibility: new passenger should be traveling in roughly the same direction
    const existingVector = { lat: ed_lat - ep_lat, lng: ed_lng - ep_lng };
    const newVector = { lat: nd_lat - np_lat, lng: nd_lng - np_lng };
    const dotProduct = existingVector.lat * newVector.lat + existingVector.lng * newVector.lng;
    const samDirection = dotProduct >= 0; // positive dot product means same general direction

    if (!samDirection) {
      return {
        compatible: false,
        reason: 'Passengers are traveling in opposite directions',
        detourKm: distNewPickupToRoute,
      };
    }

    if (distNewPickupToRoute > MAX_PICKUP_DETOUR_KM) {
      return {
        compatible: false,
        reason: `New pickup location is too far from the route (${distNewPickupToRoute.toFixed(1)} km)`,
        detourKm: distNewPickupToRoute,
      };
    }

    if (distNewDropoffToRoute > MAX_DEST_PROXIMITY_KM) {
      return {
        compatible: false,
        reason: `Destination is too far from the route (${distNewDropoffToRoute.toFixed(1)} km)`,
        detourKm: distNewDropoffToRoute,
      };
    }

    return {
      compatible: true,
      reason: 'Route is compatible',
      detourKm: distNewPickupToRoute,
    };
  } catch (err) {
    return { compatible: false, reason: `Error checking compatibility: ${err.message}`, detourKm: 0 };
  }
}

/**
 * Calculate the minimum distance from a point (px, py) to a line segment (ax, ay)-(bx, by)
 * Returns distance in km using lat/lng approximation
 */
function pointToSegmentDistance(plat, plng, alat, alng, blat, blng) {
  const dx = blng - alng;
  const dy = blat - alat;
  
  if (dx === 0 && dy === 0) {
    // Degenerate segment (point)
    return haversineDistance(plat, plng, alat, alng);
  }

  const t = Math.max(0, Math.min(1, ((plng - alng) * dx + (plat - alat) * dy) / (dx * dx + dy * dy)));
  const closestLat = alat + t * dy;
  const closestLng = alng + t * dx;

  return haversineDistance(plat, plng, closestLat, closestLng);
}

/**
 * Estimate the new passenger's share of the route distance
 * Based on their pickup to dropoff distance
 */
function estimatePassengerDistance(pickup, dropoff) {
  if (!pickup || !dropoff) return 0;
  return haversineDistance(pickup.lat, pickup.lng, dropoff.lat, dropoff.lng);
}

module.exports = { isRouteCompatible, haversineDistance, estimatePassengerDistance };
