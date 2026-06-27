import toast from 'react-hot-toast';

const baseStyle = {
  background: '#2a2622',
  color: '#f5f0eb',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: '0.875rem',
  fontSize: '0.875rem',
  fontFamily: 'Outfit, sans-serif',
  padding: '12px 16px',
  boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
  maxWidth: '360px',
};

export const notify = {
  success: (msg) => toast.success(msg, {
    style: { ...baseStyle, borderLeft: '3px solid #22c55e' },
    iconTheme: { primary: '#22c55e', secondary: '#2a2622' },
    duration: 3000,
  }),
  error: (msg) => toast.error(msg, {
    style: { ...baseStyle, borderLeft: '3px solid #ef4444' },
    iconTheme: { primary: '#ef4444', secondary: '#2a2622' },
    duration: 4000,
  }),
  loading: (msg) => toast.loading(msg, {
    style: { ...baseStyle, borderLeft: '3px solid #ff8012' },
    iconTheme: { primary: '#ff8012', secondary: '#2a2622' },
  }),
  info: (msg) => toast(msg, {
    style: { ...baseStyle, borderLeft: '3px solid #3b82f6' },
    icon: 'ℹ️',
    duration: 3000,
  }),
  promise: (promise, msgs) => toast.promise(promise, msgs, {
    style: baseStyle,
    success: { style: { ...baseStyle, borderLeft: '3px solid #22c55e' } },
    error:   { style: { ...baseStyle, borderLeft: '3px solid #ef4444' } },
    loading: { style: { ...baseStyle, borderLeft: '3px solid #ff8012' } },
  }),
};

export default notify;
