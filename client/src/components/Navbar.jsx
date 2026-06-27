import { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { messagesAPI } from '../services/api';
import Avatar from './ui/Avatar';

const NAV_LINKS = [
  { to: '/',      label: 'Home',   end: true },
  { to: '/items', label: 'Browse', end: false },
  { to: '/map',   label: 'Map',  end: false },
];

const AUTH_LINKS = [
  { to: '/report',    label: 'Report',   hasUnread: false },
  { to: '/dashboard', label: 'Dashboard',hasUnread: false },
  { to: '/chat',      label: 'Messages', hasUnread: true  },
];

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const navigate     = useNavigate();
  const location     = useLocation();
  const [menuOpen, setMenuOpen]       = useState(false);
  const [unread, setUnread]           = useState(0);
  const [scrolled, setScrolled]       = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => { setMenuOpen(false); setUserMenuOpen(false); }, [location.pathname]);

  useEffect(() => {
    if (!user) return;
    const fetchUnread = async () => {
      try { const r = await messagesAPI.getUnreadCount(); setUnread(r.data.count); } catch {}
    };
    fetchUnread();
    const t = setInterval(fetchUnread, 30000);
    return () => clearInterval(t);
  }, [user]);

  const handleLogout = () => { logout(); navigate('/'); };

  const navLinkClass = ({ isActive }) =>
    `nav-item text-sm ${isActive ? 'nav-item-active' : ''}`;

  return (
    <header className={`sticky top-0 z-40 transition-all duration-300 flex-shrink-0 ${
      scrolled ? 'bg-[var(--bg)]/95 backdrop-blur-md border-b border-[var(--border)] shadow-[0_1px_0_rgba(255,255,255,0.04)]' : 'bg-transparent'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center h-16 gap-4">

          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 flex-shrink-0 group">
            <div className="w-8 h-8 rounded-xl bg-brand-500 flex items-center justify-center shadow-glow-sm group-hover:shadow-glow-brand transition-shadow">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <span className="font-display font-bold text-lg text-[var(--text-1)] tracking-tight">
              Find<span className="text-brand-400">It</span>
            </span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-1 flex-1">
            {NAV_LINKS.map(l => (
              <NavLink key={l.to} to={l.to} end={l.end} className={navLinkClass}>{l.label}</NavLink>
            ))}
            {user && AUTH_LINKS.map(l => (
              <NavLink key={l.to} to={l.to} className={({ isActive }) => `nav-item text-sm ${isActive ? 'nav-item-active' : ''} relative`}>
                {l.label}
                {l.hasUnread && unread > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-brand-500 text-white text-2xs font-bold rounded-full flex items-center justify-center">
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </NavLink>
            ))}
            {isAdmin && (
              <div className="flex items-center gap-1">
                <NavLink to="/admin"      className={navLinkClass}>Admin</NavLink>
                <NavLink to="/analytics"  className={navLinkClass}>Analytics</NavLink>
              </div>
            )}
          </nav>

          {/* Desktop right */}
          <div className="hidden md:flex items-center gap-2 ml-auto flex-shrink-0">
            {user ? (
              <>
                <Link to="/report" className="btn-sm btn-brand">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4"/>
                  </svg>
                  Report
                </Link>
                <div className="relative" ref={userMenuRef}>
                  <button
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-[rgba(255,255,255,0.05)] transition-colors"
                  >
                    <Avatar name={user.name} size="sm" />
                    <span className="text-sm text-[var(--text-2)] hidden lg:block max-w-[80px] truncate">
                      {user.name.split(' ')[0]}
                    </span>
                    <svg className={`w-3.5 h-3.5 text-[var(--text-3)] transition-transform duration-200 ${userMenuOpen ? 'rotate-180' : ''}`}
                      fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7"/>
                    </svg>
                  </button>

                  <AnimatePresence>
                    {userMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: -4 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: -4 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 top-full mt-2 w-52 card-raised shadow-modal z-50 overflow-hidden"
                      >
                        {/* User info */}
                        <div className="px-4 py-3 border-b border-[var(--border)]">
                          <p className="text-sm font-semibold text-[var(--text-1)] truncate">{user.name}</p>
                          <p className="text-xs text-[var(--text-3)] truncate">{user.email}</p>
                          <span className={`inline-block mt-1.5 px-2 py-0.5 rounded-full text-2xs font-semibold uppercase tracking-wide border ${
                            user.role === 'admin'
                              ? 'bg-brand-500/15 text-brand-400 border-brand-500/30'
                              : 'bg-[var(--bg-raised)] text-[var(--text-3)] border-[var(--border)]'
                          }`}>{user.role}</span>
                        </div>

                        {/* Menu items */}
                        <div className="p-1.5 space-y-0.5">
                          <DropdownLink to="/dashboard"  onClick={() => setUserMenuOpen(false)}>📊 Dashboard</DropdownLink>
                          <DropdownLink to="/report"     onClick={() => setUserMenuOpen(false)}>📋 Report Item</DropdownLink>
                          <DropdownLink to="/chat"       onClick={() => setUserMenuOpen(false)}>
                            💬 Messages
                            {unread > 0 && (
                              <span className="ml-auto bg-brand-500 text-white text-2xs px-1.5 py-0.5 rounded-full font-bold">{unread}</span>
                            )}
                          </DropdownLink>
                          <DropdownLink to="/map"        onClick={() => setUserMenuOpen(false)}>🗺️ Live Map</DropdownLink>
                          {isAdmin && (
                            <>
                              <div className="h-px bg-[var(--border)] my-1" />
                              <DropdownLink to="/admin"     onClick={() => setUserMenuOpen(false)}>🔐 Admin Panel</DropdownLink>
                              <DropdownLink to="/analytics" onClick={() => setUserMenuOpen(false)}>📈 Analytics</DropdownLink>
                            </>
                          )}
                          <div className="h-px bg-[var(--border)] my-1" />
                          <button
                            onClick={() => { setUserMenuOpen(false); handleLogout(); }}
                            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-danger-400 hover:bg-danger-500/10 rounded-lg transition-colors"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
                            </svg>
                            Sign Out
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </>
            ) : (
              <>
                <Link to="/login"    className="btn-sm btn-ghost">Sign in</Link>
                <Link to="/register" className="btn-sm btn-brand">Get Started</Link>
              </>
            )}
          </div>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden ml-auto p-2 rounded-xl text-[var(--text-2)] hover:bg-[rgba(255,255,255,0.05)] transition-colors"
          >
            <motion.div animate={menuOpen ? 'open' : 'closed'} className="flex flex-col justify-center gap-[5px] w-5 h-5">
              <motion.span variants={{ open:{rotate:45,y:7}, closed:{rotate:0,y:0} }}    className="block h-0.5 w-full bg-current rounded-full origin-center transition-all" />
              <motion.span variants={{ open:{opacity:0,scaleX:0}, closed:{opacity:1,scaleX:1} }} className="block h-0.5 w-4 bg-current rounded-full transition-all" />
              <motion.span variants={{ open:{rotate:-45,y:-7}, closed:{rotate:0,y:0} }}  className="block h-0.5 w-full bg-current rounded-full origin-center transition-all" />
            </motion.div>
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity:0, height:0 }}
            animate={{ opacity:1, height:'auto' }}
            exit={{ opacity:0, height:0 }}
            transition={{ duration: 0.25, ease:[0.16,1,0.3,1] }}
            className="md:hidden overflow-hidden border-t border-[var(--border)] bg-[var(--bg)]"
          >
            <div className="px-4 py-4 space-y-1 max-h-[75vh] overflow-y-auto">
              {/* Nav links */}
              {NAV_LINKS.map(l => (
                <MobileLink key={l.to} to={l.to} end={l.end}>{l.label}</MobileLink>
              ))}
              {user && (
                <>
                  {AUTH_LINKS.map(l => (
                    <MobileLink key={l.to} to={l.to}>
                      {l.label}
                      {l.hasUnread && unread > 0 && (
                        <span className="ml-auto bg-brand-500 text-white text-2xs px-1.5 py-0.5 rounded-full font-bold">{unread}</span>
                      )}
                    </MobileLink>
                  ))}
                  {isAdmin && (
                    <>
                      <div className="h-px bg-[var(--border)] my-2" />
                      <p className="text-2xs text-[var(--text-3)] uppercase tracking-widest px-3 py-1">Admin</p>
                      <MobileLink to="/admin">🔐 Admin Panel</MobileLink>
                      <MobileLink to="/analytics">📈 Analytics</MobileLink>
                    </>
                  )}
                  <div className="h-px bg-[var(--border)] my-2" />
                  <div className="flex items-center gap-3 px-3 py-2">
                    <Avatar name={user.name} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--text-1)] truncate">{user.name}</p>
                      <p className="text-xs text-[var(--text-3)] truncate">{user.email}</p>
                    </div>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-3 py-2.5 text-sm text-danger-400 hover:bg-danger-500/10 rounded-xl transition-colors"
                  >
                    Sign Out
                  </button>
                </>
              )}
              {!user && (
                <div className="pt-2 flex flex-col gap-2">
                  <MobileLink to="/login">Sign In</MobileLink>
                  <Link to="/register" className="btn-md btn-brand w-full justify-center">Get Started →</Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

function DropdownLink({ to, children, onClick }) {
  return (
    <Link to={to} onClick={onClick}
      className="flex items-center gap-2 px-3 py-2 text-sm text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[rgba(255,255,255,0.05)] rounded-lg transition-colors">
      {children}
    </Link>
  );
}

function MobileLink({ to, end, children }) {
  return (
    <NavLink to={to} end={end}
      className={({ isActive }) =>
        `flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
          isActive
            ? 'bg-brand-500/10 text-brand-400'
            : 'text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[rgba(255,255,255,0.04)]'
        }`
      }
    >
      {children}
    </NavLink>
  );
}
