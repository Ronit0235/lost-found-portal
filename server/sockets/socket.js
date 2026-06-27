const Message = require('../models/Message');

const onlineUsers = new Map(); // userId -> socketId

const initSocket = (io) => {
  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // User joins with their userId
    socket.on('user:join', (userId) => {
      onlineUsers.set(userId, socket.id);
      socket.userId = userId;
      io.emit('users:online', Array.from(onlineUsers.keys()));
      console.log(`👤 User ${userId} is online`);
    });

    // Send a message
    socket.on('message:send', async (data) => {
      const { senderId, receiverId, content, itemRef } = data;

      try {
        const conversationId = [senderId, receiverId].sort().join('_');

        const message = await Message.create({
          conversationId,
          sender: senderId,
          receiver: receiverId,
          content,
          itemRef: itemRef || null,
        });

        await message.populate('sender', 'name avatar');
        await message.populate('receiver', 'name avatar');

        // Send to receiver if online
        const receiverSocketId = onlineUsers.get(receiverId);
        if (receiverSocketId) {
          io.to(receiverSocketId).emit('message:receive', message);
        }

        // Echo back to sender
        socket.emit('message:sent', message);
      } catch (err) {
        socket.emit('message:error', { message: err.message });
      }
    });

    // Typing indicators
    socket.on('typing:start', ({ senderId, receiverId }) => {
      const receiverSocketId = onlineUsers.get(receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('typing:start', { senderId });
      }
    });

    socket.on('typing:stop', ({ senderId, receiverId }) => {
      const receiverSocketId = onlineUsers.get(receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('typing:stop', { senderId });
      }
    });

    // Mark messages as read
    socket.on('messages:read', async ({ conversationId, userId }) => {
      try {
        await Message.updateMany(
          { conversationId, receiver: userId, read: false },
          { read: true }
        );
        socket.emit('messages:read:ack', { conversationId });
      } catch (err) {
        console.error('Error marking messages as read:', err);
      }
    });

    // Disconnect
    socket.on('disconnect', () => {
      if (socket.userId) {
        onlineUsers.delete(socket.userId);
        io.emit('users:online', Array.from(onlineUsers.keys()));
        console.log(`👤 User ${socket.userId} went offline`);
      }
      console.log(`🔌 Socket disconnected: ${socket.id}`);
    });
  });
};

module.exports = { initSocket };
