const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');

const walletTransactionSchema = new mongoose.Schema(
  {
    id: { type: String, default: () => uuidv4() },
    type: { type: String, enum: ['credit', 'debit'], required: true },
    amount: { type: Number, required: true },
    description: { type: String, default: '' },
    timestamp: { type: String, default: () => new Date().toISOString() },
  },
  { _id: false }
);

const emergencyContactSchema = new mongoose.Schema(
  {
    id: { type: String, default: () => uuidv4() },
    name: { type: String, required: true },
    phone: { type: String, required: true },
    relationship: { type: String, required: true },
    addedAt: { type: String, default: () => new Date().toISOString() },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    id: { type: String, default: () => uuidv4(), unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    phone: { type: String, required: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['user', 'driver', 'admin'], default: 'user' },
    gender: {
      type: String,
      enum: ['male', 'female', 'other', 'prefer_not_to_say'],
      default: 'prefer_not_to_say',
    },
    isActive: { type: Boolean, default: true },
    preferences: {
      accessibility: {
        largeText: { type: Boolean, default: false },
        highContrast: { type: Boolean, default: false },
        hapticFeedback: { type: Boolean, default: false },
        voiceCommands: { type: Boolean, default: false },
        wheelchairAccessible: { type: Boolean, default: false },
      },
      language: { type: String, default: 'en' },
      notifications: { type: Boolean, default: true },
      womenOnlyRides: { type: Boolean, default: false },
    },
    wallet: {
      balance: { type: Number, default: 0 },
      transactions: { type: [walletTransactionSchema], default: [] },
    },
    emergencyContacts: { type: [emergencyContactSchema], default: [] },
  },
  {
    timestamps: true,
    collection: 'users',
  }
);

userSchema.methods.hashPassword = async function hashPassword() {
  if (this.password && !this.password.startsWith('$2')) {
    this.password = await bcrypt.hash(this.password, 12);
  }
};

userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);
