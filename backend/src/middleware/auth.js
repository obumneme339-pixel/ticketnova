const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'ticketnova_secret_key';

// Never expose password or any recovery-related fields to the frontend.
const SAFE_USER_PROJECTION =
  '-password -resetPasswordTokenHash -resetPasswordExpires -emergencyRecoveryTokenHash -emergencyRecoveryExpires -recoveryCodes';

const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Not authorized, no token' });
    }
    const token = header.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id).select(SAFE_USER_PROJECTION);
    if (!user) return res.status(401).json({ message: 'User not found' });
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Not authorized, token failed' });
  }
};

const optionalAuth = async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (header && header.startsWith('Bearer ')) {
      const token = header.split(' ')[1];
      const decoded = jwt.verify(token, JWT_SECRET);
      const user = await User.findById(decoded.id).select(SAFE_USER_PROJECTION);
      if (user) req.user = user;
    }
  } catch {
    // ignore invalid optional token
  }
  next();
};

const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') return next();
  return res.status(403).json({ message: 'Admin access required' });
};

const superAdminOnly = (req, res, next) => {
  if (
    req.user &&
    req.user.role === 'admin' &&
    (!req.user.adminLevel || req.user.adminLevel === 'super')
  ) {
    return next();
  }
  return res.status(403).json({ message: 'Super Admin access required' });
};

const sellerOnly = (req, res, next) => {
  if (req.user && (req.user.role === 'seller' || req.user.role === 'admin')) {
    return next();
  }
  return res.status(403).json({ message: 'Seller access required' });
};

module.exports = { protect, optionalAuth, adminOnly, superAdminOnly, sellerOnly };