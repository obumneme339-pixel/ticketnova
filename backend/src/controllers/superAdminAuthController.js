const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AdminLog = require('../models/AdminLog');
const {
  sendPasswordResetEmail,
  sendEmergencyRecoveryEmail,
  sendRecoveryCodesNoticeEmail,
} = require('../services/emailService');

const JWT_SECRET = process.env.JWT_SECRET || 'ticketnova_secret_key';
const generateToken = (id) => jwt.sign({ id }, JWT_SECRET, { expiresIn: '7d' });

const CLIENT_URL = (
  process.env.CLIENT_URL || 'https://www.ticketnova.website'
).replace(/\/+$/, '');

const RESET_EXPIRES_MINUTES = 30;
const EMERGENCY_EXPIRES_MINUTES = 30;
const RECOVERY_CODE_COUNT = 8;

// ---------------- helpers ----------------

function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length) return fwd.split(',')[0].trim();
  return req.socket?.remoteAddress || '';
}

function getSuperAdminEmails() {
  return String(process.env.SUPER_ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

function isAuthorizedSuperAdminEmail(email) {
  if (!email) return false;
  return getSuperAdminEmails().includes(String(email).toLowerCase().trim());
}

function generateRawToken() {
  return crypto.randomBytes(32).toString('hex');
}

function hashToken(raw) {
  return crypto.createHash('sha256').update(String(raw)).digest('hex');
}

function generateRecoveryCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(12);
  let out = '';
  for (let i = 0; i < 12; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return `${out.slice(0, 4)}-${out.slice(4, 8)}-${out.slice(8, 12)}`;
}

function normalizeCode(code) {
  return String(code || '')
    .replace(/[^A-Za-z0-9]/g, '')
    .toUpperCase();
}

async function logRecovery(req, user, action, details) {
  try {
    await AdminLog.create({
      admin: user?._id,
      adminName: user?.name || 'Super Admin',
      category: 'auth',
      action,
      details: details || '',
      ip: getClientIp(req),
      userAgent: req.headers['user-agent'] || '',
    });
  } catch {
    // ignore logging failure
  }
}

// ---------------- 1. Dedicated Super Admin login ----------------

const superAdminLogin = async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res
        .status(400)
        .json({ message: 'Please enter email and password' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();

    if (!isAuthorizedSuperAdminEmail(normalizedEmail)) {
      return res
        .status(401)
        .json({ message: 'Invalid email or password' });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      await logRecovery(
        req,
        null,
        'SUPER_ADMIN_LOGIN_FAILED',
        `Unknown account for ${normalizedEmail}`
      );
      return res
        .status(401)
        .json({ message: 'Invalid email or password' });
    }

    if (user.accountStatus === 'suspended') {
      return res
        .status(403)
        .json({ message: 'This account has been suspended.' });
    }

    if (user.role !== 'admin' || user.adminLevel !== 'super') {
      await logRecovery(
        req,
        user,
        'SUPER_ADMIN_LOGIN_DENIED',
        `Account ${normalizedEmail} is not currently Super Admin (role=${user.role}, adminLevel=${user.adminLevel})`
      );
      return res.status(403).json({
        message:
          'This account is not currently Super Admin. Use Emergency Recovery to restore Super Admin access.',
        needsRecovery: true,
      });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      await logRecovery(
        req,
        user,
        'SUPER_ADMIN_LOGIN_FAILED',
        `Wrong password for ${normalizedEmail}`
      );
      return res
        .status(401)
        .json({ message: 'Invalid email or password' });
    }

    await logRecovery(
      req,
      user,
      'SUPER_ADMIN_LOGIN',
      `Successful Super Admin sign-in for ${normalizedEmail}`
    );

    return res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      adminLevel: user.adminLevel,
      token: generateToken(user._id),
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

// ---------------- 2. Forgot password (email link) ----------------

const superAdminForgotPassword = async (req, res) => {
  try {
    const { email } = req.body || {};
    const genericResponse = {
      message:
        'If that email belongs to an authorized Super Admin, a password reset link has been sent.',
    };
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    console.log(
      '[SuperAdminForgot] Request for:',
      normalizedEmail,
      '| Authorized list:',
      getSuperAdminEmails()
    );

    if (!isAuthorizedSuperAdminEmail(normalizedEmail)) {
      console.log('[SuperAdminForgot] BLOCKED: email not in SUPER_ADMIN_EMAILS');
      return res.json(genericResponse);
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      console.log(
        '[SuperAdminForgot] BLOCKED: no MongoDB user with email',
        normalizedEmail
      );
      return res.json(genericResponse);
    }

    const rawToken = generateRawToken();
    user.resetPasswordTokenHash = hashToken(rawToken);
    user.resetPasswordExpires = new Date(
      Date.now() + RESET_EXPIRES_MINUTES * 60 * 1000
    );
    await user.save();
    console.log(
      '[SuperAdminForgot] Authorized user found & token saved:',
      user.email
    );

    const resetUrl = `${CLIENT_URL}/super-admin/reset-password?token=${rawToken}`;
    try {
      const result = await sendPasswordResetEmail({
        user,
        resetUrl,
        expiresMinutes: RESET_EXPIRES_MINUTES,
      });
      console.log('[SuperAdminForgot] Email result:', JSON.stringify(result));
    } catch (err) {
      console.error('[SuperAdminForgot] Email exception:', err.message);
    }

    await logRecovery(
      req,
      user,
      'SUPER_ADMIN_PASSWORD_RESET_REQUESTED',
      `Reset email requested for ${normalizedEmail}`
    );

    return res.json(genericResponse);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

// ---------------- 3. Reset password (token) ----------------

const superAdminResetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body || {};
    if (!token || !newPassword) {
      return res
        .status(400)
        .json({ message: 'Token and new password are required' });
    }
    if (String(newPassword).length < 8) {
      return res
        .status(400)
        .json({ message: 'Password must be at least 8 characters' });
    }

    const tokenHash = hashToken(token);
    const user = await User.findOne({
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpires: { $gt: new Date() },
    });
    if (!user) {
      return res
        .status(400)
        .json({ message: 'Invalid or expired reset link' });
    }
    if (!isAuthorizedSuperAdminEmail(user.email)) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    user.password = newPassword;
    user.resetPasswordTokenHash = '';
    user.resetPasswordExpires = null;
    await user.save();

    await logRecovery(
      req,
      user,
      'SUPER_ADMIN_PASSWORD_RESET_COMPLETED',
      `Password reset completed for ${user.email}`
    );

    return res.json({
      message: 'Password reset successful. You can now sign in.',
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

// ---------------- 4. Emergency recovery (restore support -> super) ----------------

const superAdminEmergencyRecoveryRequest = async (req, res) => {
  try {
    const { email } = req.body || {};
    const genericResponse = {
      message:
        'If that email belongs to an authorized Super Admin, an emergency recovery link has been sent.',
    };
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    if (!isAuthorizedSuperAdminEmail(normalizedEmail)) {
      return res.json(genericResponse);
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) return res.json(genericResponse);

    const rawToken = generateRawToken();
    user.emergencyRecoveryTokenHash = hashToken(rawToken);
    user.emergencyRecoveryExpires = new Date(
      Date.now() + EMERGENCY_EXPIRES_MINUTES * 60 * 1000
    );
    await user.save();

    const recoveryUrl = `${CLIENT_URL}/super-admin/emergency-recovery?token=${rawToken}`;
    try {
      await sendEmergencyRecoveryEmail({
        user,
        recoveryUrl,
        expiresMinutes: EMERGENCY_EXPIRES_MINUTES,
      });
    } catch {
      // swallow
    }

    await logRecovery(
      req,
      user,
      'SUPER_ADMIN_EMERGENCY_RECOVERY_REQUESTED',
      `Emergency recovery email requested for ${normalizedEmail}`
    );

    return res.json(genericResponse);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

const superAdminEmergencyRecoveryConfirm = async (req, res) => {
  try {
    const { token } = req.body || {};
    if (!token) {
      return res.status(400).json({ message: 'Token is required' });
    }

    const tokenHash = hashToken(token);
    const user = await User.findOne({
      emergencyRecoveryTokenHash: tokenHash,
      emergencyRecoveryExpires: { $gt: new Date() },
    });
    if (!user) {
      return res
        .status(400)
        .json({ message: 'Invalid or expired recovery link' });
    }
    if (!isAuthorizedSuperAdminEmail(user.email)) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    user.role = 'admin';
    user.adminLevel = 'super';
    user.emergencyRecoveryTokenHash = '';
    user.emergencyRecoveryExpires = null;
    await user.save();

    await logRecovery(
      req,
      user,
      'SUPER_ADMIN_EMERGENCY_RECOVERY_COMPLETED',
      `Super Admin privileges restored for ${user.email}`
    );

    return res.json({
      message: 'Super Admin access restored.',
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      adminLevel: user.adminLevel,
      token: generateToken(user._id),
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

// ---------------- 5. Recovery codes: regenerate (protected) ----------------

const superAdminGenerateRecoveryCodes = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (!isAuthorizedSuperAdminEmail(user.email)) {
      return res
        .status(403)
        .json({ message: 'Not an authorized Super Admin email' });
    }

    const plainCodes = [];
    const hashedCodes = [];
    for (let i = 0; i < RECOVERY_CODE_COUNT; i++) {
      const code = generateRecoveryCode();
      plainCodes.push(code);
      const salt = await bcrypt.genSalt(10);
      const hash = await bcrypt.hash(normalizeCode(code), salt);
      hashedCodes.push({
        codeHash: hash,
        used: false,
        usedAt: null,
        createdAt: new Date(),
      });
    }

    user.recoveryCodes = hashedCodes;
    await user.save();

    try {
      await sendRecoveryCodesNoticeEmail({
        user,
        count: RECOVERY_CODE_COUNT,
      });
    } catch {
      // swallow
    }

    await logRecovery(
      req,
      user,
      'SUPER_ADMIN_RECOVERY_CODES_REGENERATED',
      `${RECOVERY_CODE_COUNT} recovery codes regenerated`
    );

    return res.json({
      message:
        'Recovery codes generated. Save them now — they will not be shown again.',
      codes: plainCodes,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

// ---------------- 6. Recovery codes: use (public) ----------------

const superAdminUseRecoveryCode = async (req, res) => {
  try {
    const { email, code } = req.body || {};
    if (!email || !code) {
      return res
        .status(400)
        .json({ message: 'Email and recovery code are required' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    if (!isAuthorizedSuperAdminEmail(normalizedEmail)) {
      return res
        .status(401)
        .json({ message: 'Invalid email or recovery code' });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res
        .status(401)
        .json({ message: 'Invalid email or recovery code' });
    }

    const submitted = normalizeCode(code);
    let matchedIndex = -1;
    const codes = user.recoveryCodes || [];
    for (let i = 0; i < codes.length; i++) {
      if (codes[i].used) continue;
      const ok = await bcrypt.compare(submitted, codes[i].codeHash);
      if (ok) {
        matchedIndex = i;
        break;
      }
    }

    if (matchedIndex === -1) {
      await logRecovery(
        req,
        user,
        'SUPER_ADMIN_RECOVERY_CODE_FAILED',
        `Invalid recovery code attempt for ${normalizedEmail}`
      );
      return res
        .status(401)
        .json({ message: 'Invalid email or recovery code' });
    }

    user.recoveryCodes[matchedIndex].used = true;
    user.recoveryCodes[matchedIndex].usedAt = new Date();
    user.markModified('recoveryCodes');
    user.role = 'admin';
    user.adminLevel = 'super';
    await user.save();

    await logRecovery(
      req,
      user,
      'SUPER_ADMIN_RECOVERY_CODE_USED',
      `Recovery code used for ${normalizedEmail}`
    );

    return res.json({
      message: 'Recovery code accepted. Super Admin access restored.',
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      adminLevel: user.adminLevel,
      token: generateToken(user._id),
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

module.exports = {
  superAdminLogin,
  superAdminForgotPassword,
  superAdminResetPassword,
  superAdminEmergencyRecoveryRequest,
  superAdminEmergencyRecoveryConfirm,
  superAdminGenerateRecoveryCodes,
  superAdminUseRecoveryCode,
};