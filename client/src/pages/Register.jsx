import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import notify from '../utils/notify';
import FloatingInput from '../components/ui/FloatingInput';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm]       = useState({ name: '', email: '', password: '', phone: '' });
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState('');

  const set = (field) => (value) => setForm(prev => ({ ...prev, [field]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) {
      notify.error('Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    try {
      await register(form);
      notify.success('Account created! Welcome to FindIt.');
      navigate('/');
    } catch (err) {
      notify.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-16 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[500px] h-[300px] bg-brand-500/8 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -16 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-sm"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-brand-500 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-glow-brand">
            <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-1)]">Create account</h1>
          <p className="text-[var(--text-3)] mt-1.5 text-sm">Join thousands helping each other</p>
        </div>

        <div className="card-raised p-6 shadow-modal">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>

            <FloatingInput
              id="name"
              label="Full Name"
              value={form.name}
              onChange={set('name')}
              placeholder="John Doe"
              required
              focused={focused === 'name'}
              onFocus={() => setFocused('name')}
              onBlur={() => setFocused('')}
              autoComplete="name"
            />

            <FloatingInput
              id="email"
              label="Email address"
              type="email"
              value={form.email}
              onChange={set('email')}
              placeholder="you@example.com"
              required
              focused={focused === 'email'}
              onFocus={() => setFocused('email')}
              onBlur={() => setFocused('')}
              autoComplete="email"
            />

            <FloatingInput
              id="phone"
              label="Phone (optional)"
              type="tel"
              value={form.phone}
              onChange={set('phone')}
              placeholder="+91 98765 43210"
              focused={focused === 'phone'}
              onFocus={() => setFocused('phone')}
              onBlur={() => setFocused('')}
              autoComplete="tel"
            />

            <FloatingInput
              id="password"
              label="Password"
              type="password"
              value={form.password}
              onChange={set('password')}
              placeholder="Min. 6 characters"
              required
              focused={focused === 'password'}
              onFocus={() => setFocused('password')}
              onBlur={() => setFocused('')}
              autoComplete="new-password"
            />

            <button type="submit" disabled={loading} className="btn-lg btn-brand w-full mt-2">
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Creating account…
                </>
              ) : 'Create Account →'}
            </button>
          </form>

          <p className="text-center text-sm text-[var(--text-3)] mt-5">
            Already have an account?{' '}
            <Link to="/login" className="text-brand-400 hover:text-brand-300 font-medium transition-colors">
              Sign in
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
