const Claim        = require('../models/Claim');
const Item         = require('../models/Item');
const emailService = require('../services/emailService');
const { asyncHandler } = require('../middleware/errorHandler');

// @desc    Create claim
const createClaim = asyncHandler(async (req, res) => {
  const { itemId, message, proofDescription } = req.body;

  const item = await Item.findById(itemId).populate('postedBy', 'name email');
  if (!item)             { res.status(404); throw new Error('Item not found'); }
  if (item.status !== 'open') { res.status(400); throw new Error('Item is no longer available for claims'); }
  if (item.postedBy._id.toString() === req.user._id.toString()) {
    res.status(400); throw new Error('You cannot claim your own item');
  }

  const existing = await Claim.findOne({ item: itemId, claimedBy: req.user._id });
  if (existing) { res.status(400); throw new Error('You already submitted a claim for this item'); }

  const claim = await Claim.create({
    item: itemId, claimedBy: req.user._id,
    message, proofDescription: proofDescription || '',
  });
  await claim.populate([{ path: 'item' }, { path: 'claimedBy', select: 'name email avatar' }]);

  // 📧 Notify item owner
  if (item.postedBy?.email) {
    emailService.claimSubmitted({
      ownerEmail:  item.postedBy.email,
      ownerName:   item.postedBy.name,
      claimerName: req.user.name,
      itemTitle:   item.title,
      itemId:      item._id.toString(),
    }).catch(() => {}); // fire-and-forget
  }

  res.status(201).json({ success: true, data: claim });
});

// @desc    Get claims for an item (owner only)
const getItemClaims = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.itemId);
  if (!item) { res.status(404); throw new Error('Item not found'); }

  if (item.postedBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    res.status(403); throw new Error('Not authorized');
  }

  const claims = await Claim.find({ item: req.params.itemId })
    .populate('claimedBy', 'name email avatar phone')
    .sort({ createdAt: -1 });

  res.json({ success: true, data: claims });
});

// @desc    Get user's own claims
const getMyClaims = asyncHandler(async (req, res) => {
  const claims = await Claim.find({ claimedBy: req.user._id })
    .populate({ path: 'item', populate: { path: 'postedBy', select: 'name email avatar' } })
    .sort({ createdAt: -1 });
  res.json({ success: true, data: claims });
});

// @desc    Update claim status (owner approves/rejects)
const updateClaimStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['approved','rejected'].includes(status)) {
    res.status(400); throw new Error('Status must be approved or rejected');
  }

  const claim = await Claim.findById(req.params.id)
    .populate({ path: 'item', populate: { path: 'postedBy', select: 'name email' } })
    .populate('claimedBy', 'name email avatar');

  if (!claim) { res.status(404); throw new Error('Claim not found'); }

  const item = claim.item;
  if (item.postedBy._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    res.status(403); throw new Error('Not authorized');
  }

  claim.status = status;
  await claim.save();

  if (status === 'approved') {
    await Item.findByIdAndUpdate(item._id, { status: 'claimed', resolvedWith: claim._id });
    await Claim.updateMany(
      { item: item._id, _id: { $ne: claim._id }, status: 'pending' },
      { status: 'rejected' }
    );

    // 📧 Notify claimer — approved
    if (claim.claimedBy?.email) {
      emailService.claimApproved({
        claimerEmail: claim.claimedBy.email,
        claimerName:  claim.claimedBy.name,
        itemTitle:    item.title,
        itemId:       item._id.toString(),
        ownerName:    item.postedBy.name,
      }).catch(() => {});
    }
  } else {
    // 📧 Notify claimer — rejected
    if (claim.claimedBy?.email) {
      emailService.claimRejected({
        claimerEmail: claim.claimedBy.email,
        claimerName:  claim.claimedBy.name,
        itemTitle:    item.title,
      }).catch(() => {});
    }
  }

  res.json({ success: true, data: claim });
});

// @desc    Get all claims (admin)
const getAllClaims = asyncHandler(async (req, res) => {
  const claims = await Claim.find()
    .populate('claimedBy', 'name email avatar')
    .populate({ path: 'item', populate: { path: 'postedBy', select: 'name email' } })
    .sort({ createdAt: -1 });
  res.json({ success: true, data: claims });
});

module.exports = { createClaim, getItemClaims, getMyClaims, updateClaimStatus, getAllClaims };
