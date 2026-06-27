const User = require('../models/User');
const Item = require('../models/Item');
const Claim = require('../models/Claim');
const { asyncHandler } = require('../middleware/errorHandler');

// @desc    Get all users (admin)
// @route   GET /api/users
// @access  Admin
const getAllUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.json({ success: true, data: users });
});

// @desc    Toggle user active status (admin)
// @route   PUT /api/users/:id/toggle
// @access  Admin
const toggleUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  if (user._id.toString() === req.user._id.toString()) {
    res.status(400);
    throw new Error('Cannot deactivate your own account');
  }

  user.isActive = !user.isActive;
  await user.save();

  res.json({ success: true, data: user, message: `User ${user.isActive ? 'activated' : 'deactivated'}` });
});

// @desc    Get platform stats (admin)
// @route   GET /api/users/stats
// @access  Admin
const getStats = asyncHandler(async (req, res) => {
  const [
    totalUsers, totalItems, lostItems, foundItems,
    openItems, claimedItems, resolvedItems, totalClaims, pendingClaims,
  ] = await Promise.all([
    User.countDocuments(),
    Item.countDocuments(),
    Item.countDocuments({ type: 'lost' }),
    Item.countDocuments({ type: 'found' }),
    Item.countDocuments({ status: 'open' }),
    Item.countDocuments({ status: 'claimed' }),
    Item.countDocuments({ status: 'resolved' }),
    Claim.countDocuments(),
    Claim.countDocuments({ status: 'pending' }),
  ]);

  // Recent activity: items created in last 7 days
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const recentItems = await Item.countDocuments({ createdAt: { $gte: weekAgo } });

  res.json({
    success: true,
    data: {
      totalUsers, totalItems, lostItems, foundItems,
      openItems, claimedItems, resolvedItems,
      totalClaims, pendingClaims, recentItems,
    },
  });
});

// @desc    Delete user (admin)
// @route   DELETE /api/users/:id
// @access  Admin
const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  await user.deleteOne();
  await Item.deleteMany({ postedBy: req.params.id });
  await Claim.deleteMany({ claimedBy: req.params.id });

  res.json({ success: true, message: 'User deleted' });
});

module.exports = { getAllUsers, toggleUserStatus, getStats, deleteUser };
