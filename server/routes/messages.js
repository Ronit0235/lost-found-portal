const express = require('express');
const router = express.Router();
const { getMessages, sendMessage, getConversations, getUnreadCount } = require('../controllers/messageController');
const { protect } = require('../middleware/auth');

router.get('/conversations', protect, getConversations);
router.get('/unread', protect, getUnreadCount);
router.get('/:userId', protect, getMessages);
router.post('/', protect, sendMessage);

module.exports = router;
