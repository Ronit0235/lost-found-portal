import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { format, isToday, isYesterday } from 'date-fns';
import { messagesAPI } from '../services/api';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { getSocket } from '../socket/socket';
import { ConvSkeleton } from '../components/ui/Skeleton';
import Avatar from '../components/ui/Avatar';
import EmptyState from '../components/ui/EmptyState';

function formatDay(date) {
  if (isToday(new Date(date)))     return 'Today';
  if (isYesterday(new Date(date))) return 'Yesterday';
  return format(new Date(date), 'EEEE, MMM d');
}

export default function Chat() {
  const { userId: paramUserId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const socket = getSocket();

  const [conversations, setConversations] = useState([]);
  const [messages, setMessages]           = useState([]);
  const [activeUserId, setActiveUserId]   = useState(paramUserId || null);
  const [activeUser, setActiveUser]       = useState(null);
  const [inputText, setInputText]         = useState('');
  const [loading, setLoading]             = useState(true);
  const [msgLoading, setMsgLoading]       = useState(false);
  const [onlineUsers, setOnlineUsers]     = useState([]);
  const [isTyping, setIsTyping]           = useState(false);
  const [typingTimer, setTypingTimer]     = useState(null);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // ── Auto-scroll ──────────────────────────────────────────
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ── Load conversations + resolve activeUser ──────────────
  useEffect(() => {
    (async () => {
      try {
        const res = await messagesAPI.getConversations();
        const convs = res.data.data;
        setConversations(convs);

        if (paramUserId) {
          // Try to find user in existing conversations first
          const existing = convs.find(c => c.otherUser._id === paramUserId);
          if (existing) {
            setActiveUser(existing.otherUser);
          } else {
            // ✅ FIX: User not in conversations yet (fresh chat from item page)
            // Fetch their profile from the API so we can show the chat header
            try {
              const userRes = await api.get(`/auth/user/${paramUserId}`);
              setActiveUser(userRes.data.user);
            } catch {
              // Fallback: construct a minimal user object from location state
              // so at least the name shows while we load
              if (location.state?.itemTitle) {
                setActiveUser({
                  _id: paramUserId,
                  name: location.state?.ownerName || 'User',
                  email: '',
                });
              }
            }
          }
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [paramUserId]);

  // ── Load messages when active user changes ───────────────
  useEffect(() => {
    if (!activeUserId) return;
    setMsgLoading(true);
    setMessages([]);
    (async () => {
      try {
        const res = await messagesAPI.getMessages(activeUserId);
        setMessages(res.data.data);
        // Clear unread count for this conversation
        setConversations(p =>
          p.map(c => c.otherUser._id === activeUserId ? { ...c, unreadCount: 0 } : c)
        );
      } finally {
        setMsgLoading(false);
      }
    })();
    setTimeout(() => inputRef.current?.focus(), 100);
  }, [activeUserId]);

  // ── Socket events ────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;

    socket.on('users:online', setOnlineUsers);

    socket.on('message:receive', msg => {
      const senderId   = msg.sender._id || msg.sender;
      const receiverId = msg.receiver._id || msg.receiver;
      const other = senderId === user._id ? receiverId : senderId;

      if (other === activeUserId || senderId === activeUserId) {
        setMessages(p => p.find(m => m._id === msg._id) ? p : [...p, msg]);
      }

      // Update or add conversation entry
      setConversations(p => {
        const exists = p.find(c => c.conversationId === msg.conversationId);
        if (exists) {
          return p.map(c =>
            c.conversationId === msg.conversationId ? { ...c, lastMessage: msg } : c
          );
        }
        // New conversation — add it to the list
        return [{
          conversationId: msg.conversationId,
          otherUser: senderId === user._id ? msg.receiver : msg.sender,
          lastMessage: msg,
          unreadCount: senderId !== user._id ? 1 : 0,
        }, ...p];
      });
    });

    socket.on('message:sent', msg => {
      setMessages(p => p.find(m => m._id === msg._id) ? p : [...p, msg]);

      // Also update conversations so it shows in sidebar
      setConversations(p => {
        const exists = p.find(c => c.conversationId === msg.conversationId);
        if (exists) {
          return p.map(c =>
            c.conversationId === msg.conversationId ? { ...c, lastMessage: msg } : c
          );
        }
        const otherUser = activeUser;
        if (!otherUser) return p;
        return [{
          conversationId: msg.conversationId,
          otherUser,
          lastMessage: msg,
          unreadCount: 0,
        }, ...p];
      });
    });

    socket.on('typing:start', ({ senderId }) => {
      if (senderId === activeUserId) setIsTyping(true);
    });
    socket.on('typing:stop', ({ senderId }) => {
      if (senderId === activeUserId) setIsTyping(false);
    });

    return () => {
      socket.off('users:online');
      socket.off('message:receive');
      socket.off('message:sent');
      socket.off('typing:start');
      socket.off('typing:stop');
    };
  }, [socket, activeUserId, user._id, activeUser]);

  // ── Helpers ──────────────────────────────────────────────
  const selectConv = (conv) => {
    setActiveUserId(conv.otherUser._id);
    setActiveUser(conv.otherUser);
    navigate(`/chat/${conv.otherUser._id}`, { replace: true });
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    const content = inputText.trim();
    if (!content || !activeUserId) return;
    setInputText('');

    if (socket) {
      socket.emit('typing:stop', { senderId: user._id, receiverId: activeUserId });
      if (socket.connected) {
        socket.emit('message:send', {
          senderId:  user._id,
          receiverId: activeUserId,
          content,
          itemRef: location.state?.itemId || null,
        });
        return;
      }
    }
    // REST fallback
    const res = await messagesAPI.send({ receiverId: activeUserId, content });
    setMessages(p => [...p, res.data.data]);
  };

  const handleTyping = (e) => {
    setInputText(e.target.value);
    if (!socket || !activeUserId) return;
    socket.emit('typing:start', { senderId: user._id, receiverId: activeUserId });
    if (typingTimer) clearTimeout(typingTimer);
    setTypingTimer(setTimeout(() => {
      socket.emit('typing:stop', { senderId: user._id, receiverId: activeUserId });
    }, 1500));
  };

  const isOnline = id => onlineUsers.includes(id);

  // ── Render ───────────────────────────────────────────────
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="h-[calc(100vh-4rem)] flex overflow-hidden"
    >
      {/* ════════ Sidebar ════════ */}
      <div className={`
        ${activeUserId ? 'hidden sm:flex' : 'flex'}
        w-full sm:w-72 lg:w-80 flex-col flex-shrink-0
        border-r border-[var(--border)] bg-[var(--bg-card)]
      `}>
        <div className="px-4 py-5 border-b border-[var(--border)]">
          <h2 className="font-display text-lg font-bold text-[var(--text-1)]">Messages</h2>
          <p className="text-xs text-[var(--text-3)] mt-0.5">{conversations.length} conversation{conversations.length !== 1 ? 's' : ''}</p>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => <ConvSkeleton key={i} />)
          ) : conversations.length === 0 ? (
            <EmptyState
              icon="💬"
              title="No conversations yet"
              description="Go to an item page and click 'Message Owner' to start chatting."
            />
          ) : (
            conversations.map(conv => (
              <button
                key={conv.conversationId}
                onClick={() => selectConv(conv)}
                className={`
                  w-full flex items-center gap-3 px-4 py-3.5 text-left
                  hover:bg-[rgba(255,255,255,0.03)] transition-colors
                  border-b border-[var(--border)]
                  ${activeUserId === conv.otherUser._id
                    ? 'bg-brand-500/8 border-l-2 border-l-brand-500'
                    : ''}
                `}
              >
                <Avatar name={conv.otherUser.name} size="md" online={isOnline(conv.otherUser._id)} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold text-[var(--text-1)] truncate">{conv.otherUser.name}</p>
                    <p className="text-2xs text-[var(--text-3)] flex-shrink-0">
                      {conv.lastMessage ? format(new Date(conv.lastMessage.createdAt), 'HH:mm') : ''}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <p className="text-xs text-[var(--text-3)] truncate">
                      {conv.lastMessage?.content || 'Start a conversation'}
                    </p>
                    {conv.unreadCount > 0 && (
                      <span className="flex-shrink-0 w-4 h-4 bg-brand-500 text-white text-2xs font-bold rounded-full flex items-center justify-center">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* ════════ Chat Area ════════ */}
      <div className={`
        ${!activeUserId ? 'hidden sm:flex' : 'flex'}
        flex-1 flex-col bg-[var(--bg)] min-w-0
      `}>
        {/* ── Case 1: user selected but profile still loading ── */}
        {activeUserId && !activeUser && (
          <div className="flex-1 flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-[var(--border-md)] border-t-brand-500 rounded-full animate-spin" />
          </div>
        )}

        {/* ── Case 2: user selected AND profile loaded → show chat ── */}
        {activeUserId && activeUser && (
          <>
            {/* Chat Header */}
            <div className="flex items-center gap-3 px-5 py-4 border-b border-[var(--border)] bg-[var(--bg-card)] flex-shrink-0">
              {/* Mobile back button */}
              <button
                onClick={() => { setActiveUserId(null); setActiveUser(null); navigate('/chat', { replace: true }); }}
                className="sm:hidden p-1.5 rounded-xl hover:bg-[rgba(255,255,255,0.05)] text-[var(--text-2)] transition-colors mr-1"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/>
                </svg>
              </button>

              <Avatar name={activeUser.name} size="md" online={isOnline(activeUser._id)} />

              <div className="flex-1 min-w-0">
                <p className="font-semibold text-[var(--text-1)]">{activeUser.name}</p>
                <p className="text-xs text-[var(--text-3)]">
                  {isOnline(activeUser._id)
                    ? <span className="text-success-400">● Online</span>
                    : 'Offline'}
                </p>
              </div>

              {/* Item reference banner */}
              {location.state?.itemTitle && (
                <div className="hidden sm:flex items-center gap-2 bg-brand-500/10 border border-brand-500/25 rounded-xl px-3 py-1.5 flex-shrink-0">
                  <span className="text-xs text-brand-400 truncate max-w-[180px]">
                    📦 {location.state.itemTitle}
                  </span>
                </div>
              )}
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-1" style={{ scrollbarWidth: 'thin' }}>
              {msgLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="w-6 h-6 border-2 border-[var(--border-md)] border-t-brand-500 rounded-full animate-spin" />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex items-center justify-center h-full text-center py-16">
                  <div>
                    <div className="text-5xl mb-4 animate-float">👋</div>
                    <p className="text-[var(--text-1)] font-semibold mb-1">
                      Start a conversation with {activeUser.name}
                    </p>
                    {location.state?.itemTitle && (
                      <p className="text-[var(--text-3)] text-sm mt-1">
                        About: <span className="text-brand-400">{location.state.itemTitle}</span>
                      </p>
                    )}
                    <p className="text-[var(--text-3)] text-xs mt-3">
                      Type a message below and press Enter to send
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  {messages.map((msg, idx) => {
                    const senderId  = msg.sender._id || msg.sender;
                    const isMine    = senderId === user._id;
                    const prevMsg   = messages[idx - 1];
                    const prevSenderId = prevMsg ? (prevMsg.sender._id || prevMsg.sender) : null;
                    const showDay   = !prevMsg ||
                      format(new Date(prevMsg.createdAt), 'yyyy-MM-dd') !==
                      format(new Date(msg.createdAt), 'yyyy-MM-dd');
                    const sameAuthor = prevMsg && prevSenderId === senderId && !showDay;

                    return (
                      <div key={msg._id || idx}>
                        {showDay && (
                          <div className="flex items-center gap-3 my-5">
                            <div className="flex-1 h-px bg-[var(--border)]" />
                            <span className="text-2xs text-[var(--text-3)] bg-[var(--bg-raised)] px-3 py-1 rounded-full border border-[var(--border)]">
                              {formatDay(msg.createdAt)}
                            </span>
                            <div className="flex-1 h-px bg-[var(--border)]" />
                          </div>
                        )}

                        <div className={`flex ${isMine ? 'justify-end' : 'justify-start'} ${sameAuthor ? 'mt-0.5' : 'mt-3'}`}>
                          <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 4 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            transition={{ duration: 0.18 }}
                            className={`
                              max-w-[75%] sm:max-w-[65%] rounded-2xl px-4 py-2.5
                              ${isMine
                                ? 'bg-brand-500 text-white rounded-br-sm'
                                : 'bg-[var(--bg-raised)] text-[var(--text-1)] rounded-bl-sm border border-[var(--border)]'
                              }
                            `}
                          >
                            <p className="text-sm leading-relaxed break-words">{msg.content}</p>
                            <p className={`text-2xs mt-1 ${isMine ? 'text-white/60 text-right' : 'text-[var(--text-3)]'}`}>
                              {format(new Date(msg.createdAt), 'HH:mm')}
                            </p>
                          </motion.div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Typing indicator */}
                  <AnimatePresence>
                    {isTyping && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 6 }}
                        className="flex justify-start mt-2"
                      >
                        <div className="bg-[var(--bg-raised)] border border-[var(--border)] rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-1.5">
                          {[0, 150, 300].map(d => (
                            <span
                              key={d}
                              className="w-1.5 h-1.5 bg-[var(--text-3)] rounded-full animate-bounce"
                              style={{ animationDelay: `${d}ms` }}
                            />
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div ref={messagesEndRef} />
                </>
              )}
            </div>

            {/* Input bar */}
            <div className="px-4 py-4 border-t border-[var(--border)] bg-[var(--bg-card)] flex-shrink-0">
              <form onSubmit={sendMessage} className="flex gap-3">
                <input
                  ref={inputRef}
                  type="text"
                  value={inputText}
                  onChange={handleTyping}
                  placeholder={`Message ${activeUser.name}…`}
                  className="field-input flex-1 py-3"
                  maxLength={1000}
                  autoComplete="off"
                />
                <motion.button
                  type="submit"
                  disabled={!inputText.trim()}
                  whileTap={{ scale: 0.9 }}
                  className="w-11 h-11 bg-brand-500 hover:bg-brand-400 disabled:opacity-30 rounded-xl flex items-center justify-center transition-colors flex-shrink-0 shadow-glow-sm"
                >
                  <svg className="w-5 h-5 text-white rotate-45" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                </motion.button>
              </form>
            </div>
          </>
        )}

        {/* ── Case 3: no user selected ── */}
        {!activeUserId && (
          <div className="flex-1 flex items-center justify-center">
            <EmptyState
              icon="💬"
              title="Select a conversation"
              description="Pick someone from the left, or go to an item page and click 'Message Owner' to start."
            />
          </div>
        )}
      </div>
    </motion.div>
  );
}
