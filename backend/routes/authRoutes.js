const express = require('express');
const { register, login, me, logout } = require('../controllers/authController');
const { forgotPassword, verifyResetOtp, resetPassword } = require('../controllers/passwordResetController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/logout', protect, logout);
router.get('/me', protect, me);

// Demo-mode password reset (development only OTP exposure controlled by env)
router.post('/forgot-password', forgotPassword);
router.post('/verify-reset-otp', verifyResetOtp);
router.post('/reset-password', resetPassword);

module.exports = router;
