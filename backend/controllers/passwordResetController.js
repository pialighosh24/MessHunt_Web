const crypto = require('crypto');
const User = require('../models/user');
const PasswordReset = require('../models/PasswordReset');
const asyncHandler = require('../utils/asyncHandler');
const { getJwtSecret } = require('../utils/jwt');

const OTP_EXP_MINUTES = 5;
const MAX_OTP_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 60 * 1000;
const RESET_AUTH_EXP_MINUTES = 10;

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}
function hashValue(value) {
  const secret = getJwtSecret();
  return crypto.createHash('sha256').update(`${value}:${secret}`).digest('hex');
}
function generateOtp() {
  // Cryptographically secure 6-digit OTP (100000-999999)
  return String(crypto.randomInt(100000, 1000000));
}
function generateResetToken() {
  return crypto.randomBytes(32).toString('hex');
}
function isDemoOtpAllowed() {
  // Demo OTP is allowed ONLY in explicit dev/demo mode and NEVER in production.
  if (String(process.env.NODE_ENV || '').toLowerCase() === 'production') return false;
  return String(process.env.DEMO_OTP_MODE || '').toLowerCase() === 'true';
}

const forgotPassword = asyncHandler(async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const genericMessage = 'If an account exists for this email, an OTP has been generated for password reset.';

  if (!email || !isValidEmail(email)) {
    return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
  }

  const user = await User.findOne({ email });
  // Always use generic response to avoid account enumeration.
  if (!user) {
    return res.json({ success: true, message: genericMessage });
  }
  if (user.isActive === false) {
    return res.json({ success: true, message: genericMessage });
  }

  // Resend cooldown: prevent rapid repeated OTP requests for the same account.
  const latest = await PasswordReset.findOne({ user: user._id, consumedAt: null }).sort({ createdAt: -1 });
  if (latest && latest.createdAt && (Date.now() - new Date(latest.createdAt).getTime()) < RESEND_COOLDOWN_MS) {
    const waitSec = Math.ceil((RESEND_COOLDOWN_MS - (Date.now() - new Date(latest.createdAt).getTime())) / 1000);
    return res.status(429).json({
      success: false,
      message: `Please wait ${waitSec} seconds before requesting a new OTP.`,
      cooldownSeconds: waitSec,
    });
  }

  // Invalidate previous active OTP/reset records for this user.
  await PasswordReset.updateMany(
    { user: user._id, consumedAt: null },
    { $set: { consumedAt: new Date(), resetAuthUsed: true } }
  );

  const otp = generateOtp();
  const otpHash = hashValue(otp);
  const otpExpiresAt = new Date(Date.now() + OTP_EXP_MINUTES * 60 * 1000);

  await PasswordReset.create({
    user: user._id,
    email: user.email,
    otpHash,
    otpExpiresAt,
    otpAttempts: 0,
    maxOtpAttempts: MAX_OTP_ATTEMPTS,
    otpVerified: false,
  });

  const response = { success: true, message: genericMessage, expiresInMinutes: OTP_EXP_MINUTES };
  if (isDemoOtpAllowed()) {
    response.demoOtp = otp;
    response.demoMode = true;
    response.demoNotice = 'Demo OTP – Development Mode. Do not use in production.';
  }

  return res.json(response);
});

const verifyResetOtp = asyncHandler(async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const otp = String(req.body?.otp || '').trim();

  if (!email || !isValidEmail(email)) {
    return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
  }
  if (!/^\d{6}$/.test(otp)) {
    return res.status(400).json({ success: false, message: 'Please enter a valid 6-digit OTP.' });
  }

  const user = await User.findOne({ email });
  if (!user) {
    return res.status(400).json({ success: false, message: 'Invalid or expired OTP. Please request a new OTP.' });
  }

  const record = await PasswordReset.findOne({
    user: user._id,
    consumedAt: null,
    resetAuthUsed: false,
  }).sort({ createdAt: -1 });

  if (!record) {
    return res.status(400).json({ success: false, message: 'Invalid or expired OTP. Please request a new OTP.' });
  }
  if (record.otpVerified) {
    return res.status(400).json({ success: false, message: 'This OTP has already been used. Please request a new OTP.' });
  }
  if (record.otpExpiresAt.getTime() < Date.now()) {
    record.consumedAt = new Date();
    await record.save();
    return res.status(400).json({ success: false, message: 'OTP has expired. Please request a new OTP.' });
  }
  if (record.otpAttempts >= (record.maxOtpAttempts || MAX_OTP_ATTEMPTS)) {
    record.consumedAt = new Date();
    await record.save();
    return res.status(429).json({ success: false, message: 'Maximum OTP attempts exceeded. Please request a new OTP.' });
  }

  const incomingHash = hashValue(otp);
  if (incomingHash !== record.otpHash) {
    record.otpAttempts += 1;
    if (record.otpAttempts >= (record.maxOtpAttempts || MAX_OTP_ATTEMPTS)) {
      record.consumedAt = new Date();
      await record.save();
      return res.status(429).json({ success: false, message: 'Maximum OTP attempts exceeded. Please request a new OTP.' });
    }
    await record.save();
    const remaining = Math.max((record.maxOtpAttempts || MAX_OTP_ATTEMPTS) - record.otpAttempts, 0);
    return res.status(400).json({ success: false, message: `Incorrect OTP. ${remaining} attempt(s) remaining.` });
  }

  // OTP correct: mark verified and issue short-lived, single-use reset authorization.
  const resetToken = generateResetToken();
  record.otpVerified = true;
  record.resetAuthHash = hashValue(resetToken);
  record.resetAuthExpiresAt = new Date(Date.now() + RESET_AUTH_EXP_MINUTES * 60 * 1000);
  record.resetAuthUsed = false;
  await record.save();

  return res.json({
    success: true,
    message: 'OTP verified successfully. You may now reset your password.',
    resetToken,
    resetExpiresInMinutes: RESET_AUTH_EXP_MINUTES,
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const resetToken = String(req.body?.resetToken || '').trim();
  const newPassword = String(req.body?.newPassword || '');
  const confirmPassword = String(req.body?.confirmPassword || '');

  if (!email || !isValidEmail(email)) {
    return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
  }
  if (!resetToken) {
    return res.status(400).json({ success: false, message: 'Reset authorization is missing or invalid. Please verify OTP again.' });
  }
  if (!newPassword || !confirmPassword) {
    return res.status(400).json({ success: false, message: 'New password and confirm password are required.' });
  }
  if (newPassword !== confirmPassword) {
    return res.status(400).json({ success: false, message: 'Passwords do not match.' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long.' });
  }

  const user = await User.findOne({ email });
  if (!user) {
    return res.status(400).json({ success: false, message: 'Invalid or expired reset authorization. Please request a new OTP.' });
  }

  const record = await PasswordReset.findOne({
    user: user._id,
    consumedAt: null,
    otpVerified: true,
    resetAuthUsed: false,
  }).sort({ createdAt: -1 });

  if (!record || !record.resetAuthHash || !record.resetAuthExpiresAt) {
    return res.status(400).json({ success: false, message: 'Invalid or expired reset authorization. Please request a new OTP.' });
  }
  if (record.resetAuthExpiresAt.getTime() < Date.now()) {
    record.consumedAt = new Date();
    record.resetAuthUsed = true;
    await record.save();
    return res.status(400).json({ success: false, message: 'Reset authorization has expired. Please request a new OTP.' });
  }

  const incomingHash = hashValue(resetToken);
  if (incomingHash !== record.resetAuthHash) {
    return res.status(400).json({ success: false, message: 'Invalid or expired reset authorization. Please request a new OTP.' });
  }

  // Update password via existing User model; pre-save hook hashes it.
  user.password = newPassword;
  await user.save();

  // Invalidate all active reset records for this user.
  await PasswordReset.updateMany(
    { user: user._id, consumedAt: null },
    { $set: { consumedAt: new Date(), resetAuthUsed: true, otpVerified: true } }
  );

  return res.json({ success: true, message: 'Password reset successful. You can now log in with your new password.' });
});

module.exports = { forgotPassword, verifyResetOtp, resetPassword };
