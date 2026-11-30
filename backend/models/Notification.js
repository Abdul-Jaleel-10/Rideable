const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const notificationSchema = new mongoose.Schema(
  {
    id: { type: String, default: () => uuidv4(), unique: true, index: true },
    userId: { type: String, required: true, index: true },
    rideId: { type: String, default: null, index: true },
    type: {
      type: String,
      enum: [
        'ride_booked',
        'driver_assigned',
        'driver_accepted',
        'driver_arriving',
        'driver_arrived',
        'ride_started',
        'ride_completed',
        'ride_cancelled',
        'driver_rejected',
        'shared_passenger_joined',
        'shared_passenger_cancelled',
        'incoming_request',
        'payment_completed',
        'sos_alert',
        'system',
      ],
      default: 'system',
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    read: { type: Boolean, default: false, index: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  {
    timestamps: true,
    collection: 'notifications',
  }
);

notificationSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Notification', notificationSchema);
