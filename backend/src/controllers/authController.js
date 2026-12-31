const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Seller = require('../models/Seller');
const AdminLog = require('../models/AdminLog');

const JWT_SECRET = process.env.JWT_SECRET || 'ticketnova_secret_key';

const generateToken = (id) =>
  jwt.sign({ id }, JWT_SECRET, { expiresIn: '7d' });

const registerUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: 'Please fill in all required fields' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    const allowedRole = role === 'seller' ? 'seller' : 'customer';

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      role: allowedRole,
    });

    if (allowedRole === 'seller') {
      await Seller.create({
        user: user._id,
        businessName: name,
        approved: false,
      });
    }

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      adminLevel: user.adminLevel,
      token: generateToken(user._id),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res
        .status(400)
        .json({ message: 'Please enter email and password' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res
        .status(401)
        .json({ message: 'Invalid email or password' });
    }

    if (user.accountStatus === 'suspended') {
      return res.status(403).json({
        message: 'This account has been suspended. Please contact support.',
      });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res
        .status(401)
        .json({ message: 'Invalid email or password' });
    }

    // Log admin login history
    if (user.role === 'admin') {
      try {
        await AdminLog.create({
          admin: user._id,
          adminName: user.name || 'Admin',
          category: 'auth',
          action: 'ADMIN_LOGIN',
          details: `Successful sign-in for ${user.email}`,
          ip:
            req.headers['x-forwarded-for']?.toString().split(',')[0].trim() ||
            req.socket?.remoteAddress ||
            '',
          userAgent: req.headers['user-agent'] || '',
        });
      } catch {
        // ignore logging failure
      }
    }

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      adminLevel: user.adminLevel,
      token: generateToken(user._id),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getMe = async (req, res) => res.json(req.user);

module.exports = { registerUser, loginUser, getMe };