const express = require('express');
const router = express.Router();

const {
  registerUser,
  loginUser,
  getMe,
} = require('../controllers/authController');

const {
  superAdminLogin,
  superAdminForgotPassword,
  superAdminResetPassword,
  superAdminEmergencyRecoveryRequest,
  superAdminEmergencyRecoveryConfirm,
  superAdminGenerateRecoveryCodes,
  superAdminUseRecoveryCode,
} = require('../controllers/superAdminAuthController');

const { protect } = require('../middleware/auth');

const {
  authLimiter,
  superAdminLoginLimiter,
  recoveryLimiter,
} = require('../middleware/rateLimit');

// ---------- Existing customer / seller / admin auth ----------

// POST /api/auth/register
router.post('/register', authLimiter, registerUser);

// POST /api/auth/login
router.post('/login', authLimiter, loginUser);

// GET /api/auth/me (requires login)
router.get('/me', protect, getMe);

// ---------- NEW: Dedicated Super Admin auth & recovery ----------

// POST /api/auth/super-admin/login
router.post('/super-admin/login', superAdminLoginLimiter, superAdminLogin);

// POST /api/auth/super-admin/forgot-password
router.post('/super-admin/forgot-password', recoveryLimiter, superAdminForgotPassword);

// POST /api/auth/super-admin/reset-password
router.post('/super-admin/reset-password', recoveryLimiter, superAdminResetPassword);

// POST /api/auth/super-admin/emergency-recovery/request
router.post(
  '/super-admin/emergency-recovery/request',
  recoveryLimiter,
  superAdminEmergencyRecoveryRequest
);

// POST /api/auth/super-admin/emergency-recovery/confirm
router.post(
  '/super-admin/emergency-recovery/confirm',
  recoveryLimiter,
  superAdminEmergencyRecoveryConfirm
);

// POST /api/auth/super-admin/recovery-codes/regenerate (Super Admin only)
router.post(
  '/super-admin/recovery-codes/regenerate',
  protect,
  superAdminGenerateRecoveryCodes
);

// POST /api/auth/super-admin/recovery-codes/use
router.post(
  '/super-admin/recovery-codes/use',
  recoveryLimiter,
  superAdminUseRecoveryCode
);

module.exports = router;