const User         = require('../models/User');
const { generateToken } = require('../middleware/auth');
const { asyncHandler }  = require('../middleware/errorHandler');
const emailService      = require('../services/emailService');

const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;
  if (!name || !email || !password) { res.status(400); throw new Error('Name, email and password required'); }

  if (await User.findOne({ email })) { res.status(400); throw new Error('Email already registered'); }

  const user  = await User.create({ name, email, password, phone: phone || '' });
  const token = generateToken(user._id);

  // 📧 Welcome email (fire-and-forget)
  emailService.welcome({ email: user.email, name: user.name }).catch(() => {});

  res.status(201).json({
    success: true, token,
    user: { _id: user._id, name: user.name, email: user.email, role: user.role, phone: user.phone, avatar: user.avatar, createdAt: user.createdAt },
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) { res.status(400); throw new Error('Email and password required'); }

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) { res.status(401); throw new Error('Invalid email or password'); }
  if (!user.isActive) { res.status(401); throw new Error('Account deactivated'); }

  const token = generateToken(user._id);
  res.json({
    success: true, token,
    user: { _id: user._id, name: user.name, email: user.email, role: user.role, phone: user.phone, avatar: user.avatar, createdAt: user.createdAt },
  });
});

const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: await User.findById(req.user._id) });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  const user = await User.findByIdAndUpdate(req.user._id, { name, phone }, { new: true, runValidators: true });
  res.json({ success: true, user });
});

const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('name email avatar phone createdAt');
  if (!user) { res.status(404); throw new Error('User not found'); }
  res.json({ success: true, user });
});

module.exports = { register, login, getMe, updateProfile, getUserById };
