const mongoose = require('mongoose');

const passwordResetSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    index: true,
  },
  otpHash: {
    type: String,
    required: true,
  },
  otpExpiresAt: {
    type: Date,
    required: true,
  },
  otpAttempts: {
    type: Number,
    default: 0,
  },
  maxOtpAttempts: {
    type: Number,
    default: 5,
  },
  otpVerified: {
    type: Boolean,
    default: false,
  },
  resetAuthHash: {
    type: String,
    default: '',
  },
  resetAuthExpiresAt: {
    type: Date,
    default: null,
  },
  resetAuthUsed: {
    type: Boolean,
    default: false,
  },
  consumedAt: {
    type: Date,
    default: null,
  },
}, { timestamps: true });

// TTL cleanup for abandoned/expired records (backup; backend also checks expiry explicitly)
passwordResetSchema.index({ otpExpiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('PasswordReset', passwordResetSchema);
