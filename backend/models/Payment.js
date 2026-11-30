const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const paymentSchema = new mongoose.Schema(
  {
    id: { type: String, default: () => uuidv4(), unique: true, index: true },
    userId: { type: String, required: true, index: true },
    rideId: { type: String, required: true, index: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    method: { type: String, enum: ['wallet', 'upi', 'card', 'cash'], required: true },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'refunded', 'refund_requested', 'refund_rejected'],
      default: 'pending',
    },
    transactionId: { type: String, default: null },
    gatewayResponse: { type: mongoose.Schema.Types.Mixed, default: null },
    refundAmount: { type: Number, default: 0 },
    refundReason: { type: String, default: null },
  },
  {
    timestamps: true,
    collection: 'payments',
  }
);

paymentSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Payment', paymentSchema);
