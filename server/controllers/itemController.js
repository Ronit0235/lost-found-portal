const Item            = require('../models/Item');
const Claim           = require('../models/Claim');
const { asyncHandler } = require('../middleware/errorHandler');
const { findMatches }  = require('../services/matchingService');
const emailService     = require('../services/emailService');

// @desc    Get all items with filters + sort
const getItems = asyncHandler(async (req, res) => {
  const { type, category, status, search, page = 1, limit = 12, sort = '-createdAt' } = req.query;

  const query = {};
  if (type && ['lost','found'].includes(type)) query.type = type;
  if (category) query.category = category;
  if (status)   query.status   = status;
  if (search) {
    query.$or = [
      { title:           { $regex: search, $options: 'i' } },
      { description:     { $regex: search, $options: 'i' } },
      { 'location.name': { $regex: search, $options: 'i' } },
    ];
  }

  const allowedSorts = ['-createdAt','createdAt','-date','date','-title','title'];
  const sortField = allowedSorts.includes(sort) ? sort : '-createdAt';

  const total = await Item.countDocuments(query);
  const items = await Item.find(query)
    .populate('postedBy', 'name email avatar')
    .sort(sortField)
    .skip((page - 1) * limit)
    .limit(parseInt(limit));

  res.json({
    success: true,
    data: items,
    pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit), limit: parseInt(limit) },
  });
});

// @desc    Get all items for map (no pagination, minimal fields)
// @route   GET /api/items?mapView=true
// Already covered by getItems — client filters by lat/lng presence

// @desc    Get single item
const getItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id).populate('postedBy', 'name email avatar phone');
  if (!item) { res.status(404); throw new Error('Item not found'); }
  res.json({ success: true, data: item });
});

// @desc    Get AI-style matches for an item
// @route   GET /api/items/:id/matches
const getMatches = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) { res.status(404); throw new Error('Item not found'); }

  // Find opposite-type open items
  const oppositeType = item.type === 'lost' ? 'found' : 'lost';
  const candidates = await Item.find({
    type: oppositeType,
    status: 'open',
    _id: { $ne: item._id },
  })
    .populate('postedBy', 'name email avatar')
    .limit(100); // score top 100 candidates

  const matches = findMatches(item, candidates, 5, 15);

  res.json({ success: true, data: matches });
});

// @desc    Create item
const createItem = asyncHandler(async (req, res) => {
  const { title, description, type, category, date, locationName, lat, lng } = req.body;

  const itemData = {
    title, description, type, category, date,
    postedBy: req.user._id,
    location: {
      name: locationName || '',
      lat:  lat ? parseFloat(lat) : null,
      lng:  lng ? parseFloat(lng) : null,
    },
  };

  if (req.file) itemData.image = `/uploads/${req.file.filename}`;

  const item = await Item.create(itemData);
  await item.populate('postedBy', 'name email avatar');

  res.status(201).json({ success: true, data: item });
});

// @desc    Update item
const updateItem = asyncHandler(async (req, res) => {
  let item = await Item.findById(req.params.id);
  if (!item) { res.status(404); throw new Error('Item not found'); }

  if (item.postedBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    res.status(403); throw new Error('Not authorized to update this item');
  }

  const { title, description, category, status, date, locationName, lat, lng } = req.body;

  const updateData = {
    title, description, category, status, date,
    'location.name': locationName,
    'location.lat':  lat ? parseFloat(lat) : null,
    'location.lng':  lng ? parseFloat(lng) : null,
  };
  if (req.file) updateData.image = `/uploads/${req.file.filename}`;

  item = await Item.findByIdAndUpdate(req.params.id, updateData, { new: true, runValidators: true })
    .populate('postedBy', 'name email avatar');

  res.json({ success: true, data: item });
});

// @desc    Quick status update
// @route   PATCH /api/items/:id/status
const updateItemStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['open','claimed','resolved'].includes(status)) {
    res.status(400); throw new Error('Invalid status');
  }

  const item = await Item.findById(req.params.id);
  if (!item) { res.status(404); throw new Error('Item not found'); }

  if (item.postedBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    res.status(403); throw new Error('Not authorized');
  }

  item.status = status;
  await item.save();
  await item.populate('postedBy', 'name email avatar');

  res.json({ success: true, data: item, message: `Item marked as ${status}` });
});

// @desc    Delete item
const deleteItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) { res.status(404); throw new Error('Item not found'); }

  if (item.postedBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    res.status(403); throw new Error('Not authorized');
  }

  await item.deleteOne();
  await Claim.deleteMany({ item: req.params.id });
  res.json({ success: true, message: 'Item deleted successfully' });
});

// @desc    Get current user's items
const getMyItems = asyncHandler(async (req, res) => {
  const items = await Item.find({ postedBy: req.user._id })
    .populate('postedBy', 'name email avatar')
    .sort({ createdAt: -1 });
  res.json({ success: true, data: items });
});

module.exports = { getItems, getItem, getMatches, createItem, updateItem, updateItemStatus, deleteItem, getMyItems };
