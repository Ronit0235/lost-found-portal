const express = require('express');
const router = express.Router();
const { getAllUsers, toggleUserStatus, getStats, deleteUser } = require('../controllers/userController');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/', protect, adminOnly, getAllUsers);
router.get('/stats', protect, adminOnly, getStats);
router.put('/:id/toggle', protect, adminOnly, toggleUserStatus);
router.delete('/:id', protect, adminOnly, deleteUser);

module.exports = router;
