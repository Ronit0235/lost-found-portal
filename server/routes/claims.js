const express = require('express');
const router = express.Router();
const { createClaim, getItemClaims, getMyClaims, updateClaimStatus, getAllClaims } = require('../controllers/claimController');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/', protect, adminOnly, getAllClaims);
router.post('/', protect, createClaim);
router.get('/my', protect, getMyClaims);
router.get('/item/:itemId', protect, getItemClaims);
router.put('/:id', protect, updateClaimStatus);

module.exports = router;
