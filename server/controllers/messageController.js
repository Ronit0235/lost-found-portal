const Message = require('../models/Message');
const User = require('../models/User');
const { asyncHandler } = require('../middleware/errorHandler');

// @desc    Get conversation messages
// @route   GET /api/messages/:userId
// @access  Private
const getMessages = asyncHandler(async (req, res) => {
  const conversationId = Message.getConversationId(req.user._id, req.params.userId);

  const messages = await Message.find({ conversationId })
    .populate('sender', 'name avatar')
    .populate('receiver', 'name avatar')
    .sort({ createdAt: 1 });

  // Mark messages as read
  await Message.updateMany(
    { conversationId, receiver: req.user._id, read: false },
    { read: true }
  );

  res.json({ success: true, data: messages });
});

// @desc    Send message
// @route   POST /api/messages
// @access  Private
const sendMessage = asyncHandler(async (req, res) => {
  const { receiverId, content, itemRef } = req.body;

  const receiver = await User.findById(receiverId);
  if (!receiver) {
    res.status(404);
    throw new Error('Receiver not found');
  }

  const conversationId = Message.getConversationId(req.user._id, receiverId);

  const message = await Message.create({
    conversationId,
    sender: req.user._id,
    receiver: receiverId,
    content,
    itemRef: itemRef || null,
  });

  await message.populate('sender', 'name avatar');
  await message.populate('receiver', 'name avatar');

  res.status(201).json({ success: true, data: message });
});

// @desc    Get all conversations for user
// @route   GET /api/messages/conversations
// @access  Private
const getConversations = asyncHandler(async (req, res) => {
  const messages = await Message.find({
    $or: [{ sender: req.user._id }, { receiver: req.user._id }],
  })
    .sort({ createdAt: -1 })
    .populate('sender', 'name avatar email')
    .populate('receiver', 'name avatar email');

  // Group by conversation
  const conversationMap = new Map();

  for (const msg of messages) {
    if (!conversationMap.has(msg.conversationId)) {
      const otherUser = msg.sender._id.toString() === req.user._id.toString()
        ? msg.receiver
        : msg.sender;

      const unreadCount = await Message.countDocuments({
        conversationId: msg.conversationId,
        receiver: req.user._id,
        read: false,
      });

      conversationMap.set(msg.conversationId, {
        conversationId: msg.conversationId,
        otherUser,
        lastMessage: msg,
        unreadCount,
      });
    }
  }

  res.json({ success: true, data: Array.from(conversationMap.values()) });
});

// @desc    Get unread count
// @route   GET /api/messages/unread
// @access  Private
const getUnreadCount = asyncHandler(async (req, res) => {
  const count = await Message.countDocuments({ receiver: req.user._id, read: false });
  res.json({ success: true, count });
});

module.exports = { getMessages, sendMessage, getConversations, getUnreadCount };
