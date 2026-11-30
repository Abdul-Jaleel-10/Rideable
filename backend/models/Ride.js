const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const locationSchema = new mongoose.Schema(
  {
    address: { type: String, default: '' },
    coordinates: {
      lat: { type: Number, default: 0 },
      lng: { type: Number, default: 0 },
    },
  },
  { _id: false }
);

// Individual passenger booking within a shared ride
const passengerBookingSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    pickupLocation: { type: locationSchema, default: () => ({}) },
    dropoffLocation: { type: locationSchema, default: () => ({}) },
    fare: { type: Number, default: 0 },
    fareBreakdown: {
      base: { type: Number, default: 0 },
      distanceFare: { type: Number, default: 0 },
      timeFare: { type: Number, default: 0 },
      waitingCharge: { type: Number, default: 0 },
      discount: { type: Number, default: 0 },
      total: { type: Number, default: 0 },
    },
    status: {
      type: String,
      enum: ['active', 'cancelled', 'completed'],
      default: 'active',
    },
    paymentMethod: { type: String, enum: ['wallet', 'upi', 'card', 'cash'], default: 'wallet' },
    paymentStatus: { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'pending' },
    paymentId: { type: String, default: null },
    bookedAt: { type: Date, default: Date.now },
    cancelledAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
  },
  { _id: true }
);

const rideSchema = new mongoose.Schema(
  {
    id: { type: String, default: () => uuidv4(), unique: true, index: true },
    
    // Primary passenger (for non-shared rides, or the ride creator for shared)
    userId: { type: String, required: true, index: true },
    driverId: { type: String, default: null, index: true },
    
    // Vehicle classification
    vehicleCategory: {
      type: String,
      enum: ['car', 'auto', 'bike'],
      required: true,
      index: true,
    },
    vehicleType: {
      type: String,
      enum: ['standard_car', 'premium_car', 'shared_car', 'standard_auto', 'shared_auto', 'bike_taxi'],
      required: true,
      index: true,
    },
    
    // Keep legacy `type` for backward compatibility
    type: {
      type: String,
      enum: ['normal', 'carpool', 'ride_sharing', 'standard_car', 'premium_car', 'shared_car', 'standard_auto', 'shared_auto', 'bike_taxi'],
      default: 'normal',
    },
    
    status: {
      type: String,
      enum: ['searching', 'driver_assigned', 'driver_accepted', 'driver_arriving', 'driver_arrived', 'in_progress', 'completed', 'cancelled',
             // Legacy statuses for backward compatibility
             'requested', 'accepted', 'arrived', 'started'],
      default: 'searching',
      index: true,
    },
    
    // Primary ride locations (for the ride as a whole / ride creator)
    pickupLocation: { type: locationSchema, default: () => ({}) },
    dropoffLocation: { type: locationSchema, default: () => ({}) },
    
    // Shared ride — list of all passenger bookings
    passengers: { type: [passengerBookingSchema], default: [] },
    
    // Seat management for shared rides
    maxPassengers: { type: Number, default: 1 },
    seatsAvailable: { type: Number, default: 1 },
    
    // Route info
    distance: { type: Number, default: 0 },        // km
    estimatedDuration: { type: Number, default: 0 }, // minutes
    actualDuration: { type: Number, default: 0 },    // minutes
    
    // Fare for the primary passenger / non-shared rides
    fare: {
      base: { type: Number, default: 0 },
      distance: { type: Number, default: 0 },
      time: { type: Number, default: 0 },
      surge: { type: Number, default: 1 },
      total: { type: Number, default: 0 },
    },
    
    // Detailed fare breakdown
    fareBreakdown: {
      base: { type: Number, default: 0 },
      distanceFare: { type: Number, default: 0 },
      timeFare: { type: Number, default: 0 },
      waitingCharge: { type: Number, default: 0 },
      surgeMultiplier: { type: Number, default: 1 },
      sharedDiscount: { type: Number, default: 0 },
      total: { type: Number, default: 0 },
      currency: { type: String, default: 'INR' },
    },
    
    paymentMethod: { type: String, enum: ['wallet', 'upi', 'card', 'cash'], default: 'wallet' },
    paymentStatus: { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'pending' },
    
    // Real-time driver location
    driverLocation: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
      updatedAt: { type: Date, default: null },
    },
    
    accessibilityFeatures: {
      wheelchairAccessible: { type: Boolean, default: false },
      womenOnly: { type: Boolean, default: false },
      largeText: { type: Boolean, default: false },
      voiceAssistance: { type: Boolean, default: false },
    },
    
    rating: {
      userRating: { type: Number, default: 0 },
      driverRating: { type: Number, default: 0 },
      userFeedback: { type: String, default: '' },
      driverFeedback: { type: String, default: '' },
    },
    
    timestamps: {
      requested: { type: String, default: () => new Date().toISOString() },
      accepted: { type: String, default: null },
      arrived: { type: String, default: null },
      started: { type: String, default: null },
      completed: { type: String, default: null },
      cancelled: { type: String, default: null },
    },
    
    sosTriggered: { type: Boolean, default: false },
    emergencyContacts: { type: [mongoose.Schema.Types.Mixed], default: [] },
    
    // Cancellation & driver matching info
    rejectedDriverIds: { type: [String], default: [] },
    driverEtaMinutes: { type: Number, default: null },
    cancelledBy: { type: String, enum: ['user', 'driver', 'system', null], default: null },
    cancellationReason: { type: String, default: '' },
  },
  {
    timestamps: true,
    collection: 'rides',
  }
);

rideSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Ride', rideSchema);
