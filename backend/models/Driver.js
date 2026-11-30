const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const dayAvailabilitySchema = new mongoose.Schema(
  {
    start: { type: String, default: '06:00' },
    end: { type: String, default: '22:00' },
    available: { type: Boolean, default: true },
  },
  { _id: false }
);

const driverSchema = new mongoose.Schema(
  {
    id: { type: String, default: () => uuidv4(), unique: true, index: true },
    userId: { type: String, required: true, unique: true, index: true },
    licenseNumber: { type: String, required: true },
    licenseExpiry: { type: String, required: true },
    
    // Vehicle category determines which ride types this driver receives
    vehicleCategory: {
      type: String,
      enum: ['car', 'auto', 'bike'],
      required: true,
      index: true,
    },
    // Specific vehicle type offered
    vehicleType: {
      type: String,
      enum: ['standard_car', 'premium_car', 'shared_car', 'standard_auto', 'shared_auto', 'bike_taxi'],
      required: true,
      index: true,
    },
    
    vehicleDetails: {
      make: { type: String, default: '' },
      model: { type: String, default: '' },
      year: { type: mongoose.Schema.Types.Mixed, default: '' },
      color: { type: String, default: '' },
      plateNumber: { type: String, default: '' },
      type: {
        type: String,
        enum: ['sedan', 'suv', 'hatchback', 'auto_rickshaw', 'bike', 'wheelchair_accessible'],
        default: 'sedan',
      },
      capacity: { type: Number, default: 4 },
    },
    documents: {
      license: { type: String, default: '' },
      insurance: { type: String, default: '' },
      registration: { type: String, default: '' },
      backgroundCheck: { type: String, default: '' },
    },
    membershipPlan: { type: String, enum: ['basic', 'premium', 'pro'], default: 'basic' },
    isVerified: { type: Boolean, default: false },
    isOnline: { type: Boolean, default: false },
    currentLocation: { type: mongoose.Schema.Types.Mixed, default: null },
    rating: { type: Number, default: 0 },
    totalRides: { type: Number, default: 0 },
    earnings: {
      total: { type: Number, default: 0 },
      weekly: { type: Number, default: 0 },
      monthly: { type: Number, default: 0 },
      today: { type: Number, default: 0 },
    },
    availability: {
      monday: { type: dayAvailabilitySchema, default: () => ({}) },
      tuesday: { type: dayAvailabilitySchema, default: () => ({}) },
      wednesday: { type: dayAvailabilitySchema, default: () => ({}) },
      thursday: { type: dayAvailabilitySchema, default: () => ({}) },
      friday: { type: dayAvailabilitySchema, default: () => ({}) },
      saturday: { type: dayAvailabilitySchema, default: () => ({}) },
      sunday: { type: dayAvailabilitySchema, default: () => ({}) },
    },
  },
  {
    timestamps: true,
    collection: 'drivers',
  }
);

driverSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Driver', driverSchema);
