const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const recoveryCodeSchema = new mongoose.Schema(
  {
    codeHash: { type: String, required: true },
    used: { type: Boolean, default: false },
    usedAt: { type: Date, default: null },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: ['customer', 'seller', 'admin'],
      default: 'customer',
    },
    adminLevel: {
      type: String,
      enum: ['super', 'support'],
      default: 'support',
    },
    accountStatus: {
      type: String,
      enum: ['active', 'suspended'],
      default: 'active',
    },
    // Super Admin password reset (stored hashed)
    resetPasswordTokenHash: { type: String, default: '' },
    resetPasswordExpires: { type: Date, default: null },
    // Emergency Super Admin restoration (support -> super, stored hashed)
    emergencyRecoveryTokenHash: { type: String, default: '' },
    emergencyRecoveryExpires: { type: Date, default: null },
    // One-time recovery codes (stored hashed)
    recoveryCodes: { type: [recoveryCodeSchema], default: [] },
  },
  { timestamps: true }
);

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);