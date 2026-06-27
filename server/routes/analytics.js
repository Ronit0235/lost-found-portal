const express  = require('express');
const router   = express.Router();
const Item     = require('../models/Item');
const User     = require('../models/User');
const Claim    = require('../models/Claim');
const Message  = require('../models/Message');
const { protect, adminOnly } = require('../middleware/auth');
const { asyncHandler }       = require('../middleware/errorHandler');

// @desc    Full analytics data
// @route   GET /api/analytics
// @access  Admin
router.get('/', protect, adminOnly, asyncHandler(async (req, res) => {
  const now      = new Date();
  const day30Ago = new Date(now - 30 * 24 * 60 * 60 * 1000);
  const day7Ago  = new Date(now - 7 * 24 * 60 * 60 * 1000);

  // ── Items per day (last 30 days) ─────────────────────────
  const itemsPerDay = await Item.aggregate([
    { $match: { createdAt: { $gte: day30Ago } } },
    {
      $group: {
        _id: {
          date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          type: '$type',
        },
        count: { $sum: 1 },
      },
    },
    { $sort: { '_id.date': 1 } },
  ]);

  // ── Category breakdown ───────────────────────────────────
  const categoryBreakdown = await Item.aggregate([
    { $group: { _id: '$category', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);

  // ── Status breakdown ─────────────────────────────────────
  const statusBreakdown = await Item.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  // ── Resolution rate ──────────────────────────────────────
  const [total, resolved, claimed] = await Promise.all([
    Item.countDocuments(),
    Item.countDocuments({ status: 'resolved' }),
    Item.countDocuments({ status: 'claimed' }),
  ]);

  // ── New users per day (last 30 days) ─────────────────────
  const usersPerDay = await User.aggregate([
    { $match: { createdAt: { $gte: day30Ago } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  // ── Top locations ────────────────────────────────────────
  const topLocations = await Item.aggregate([
    { $match: { 'location.name': { $ne: '' } } },
    { $group: { _id: '$location.name', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 8 },
  ]);

  // ── Weekly summary ───────────────────────────────────────
  const [weekItems, weekUsers, weekClaims] = await Promise.all([
    Item.countDocuments({ createdAt: { $gte: day7Ago } }),
    User.countDocuments({ createdAt: { $gte: day7Ago } }),
    Claim.countDocuments({ createdAt: { $gte: day7Ago } }),
  ]);

  // ── Claim outcomes ───────────────────────────────────────
  const claimOutcomes = await Claim.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  res.json({
    success: true,
    data: {
      itemsPerDay,
      categoryBreakdown,
      statusBreakdown,
      claimOutcomes,
      topLocations,
      usersPerDay,
      summary: {
        total, resolved, claimed,
        open: total - resolved - claimed,
        resolutionRate: total > 0 ? Math.round(((resolved + claimed) / total) * 100) : 0,
        weekItems, weekUsers, weekClaims,
      },
    },
  });
}));

module.exports = router;
