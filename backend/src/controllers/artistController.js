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
      return res.status(400).json({ message: 'Please fill in all required fields' });
    }

    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: 'Email already registered' });

    const allowedRole = role === 'seller' ? 'seller' : 'customer';

    const user = await User.create({
      name,
      email,
      password,
      role: allowedRole,
    });

    if (allowedRole === 'seller') {
      await Seller.create({
        user: user._id,
        businessName: name,
        approved: true,
      });
    }

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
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
      return res.status(400).json({ message: 'Please enter email and password' });
    }

    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ message: 'Invalid email or password' });

    const isMatch = await user.matchPassword(password);
    if (!isMatch) return res.status(401).json({ message: 'Invalid email or password' });

    if (user.accountStatus === 'suspended') {
      return res.status(403).json({ message: 'This account has been suspended' });
    }

    if (user.role === 'admin') {
      try {
        const ua = (req.headers['user-agent'] || '').slice(0, 160);
        await AdminLog.create({
          admin: user._id,
          adminName: user.name || 'Admin',
          action: 'ADMIN_LOGIN',
          details: `${req.ip || ''} • ${ua}`,
        });
      } catch {
        // ignore logging error
      }
    }

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      adminLevel: user.adminLevel || undefined,
      token: generateToken(user._id),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getMe = async (req, res) => res.json(req.user);

module.exports = { registerUser, loginUser, getMe };