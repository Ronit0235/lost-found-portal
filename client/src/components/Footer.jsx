import { Link } from 'react-router-dom';

const LINKS = {
  Platform: [
    { label: 'Browse Items',  to: '/items' },
    { label: 'Live Map',      to: '/map' },
    { label: 'Report Lost',   to: '/report' },
    { label: 'Report Found',  to: '/report' },
    { label: 'Dashboard',     to: '/dashboard' },
  ],
  Categories: [
    { label: 'Electronics',  to: '/items?category=Electronics' },
    { label: 'Documents',    to: '/items?category=Documents' },
    { label: 'Keys',         to: '/items?category=Keys' },
    { label: 'Accessories',  to: '/items?category=Accessories' },
    { label: 'Pets',         to: '/items?category=Pet' },
  ],
  Account: [
    { label: 'Sign In',    to: '/login' },
    { label: 'Register',   to: '/register' },
    { label: 'My Items',   to: '/dashboard' },
    { label: 'Messages',   to: '/chat' },
  ],
};

export default function Footer() {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--bg-card)] mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="lg:col-span-1">
            <Link to="/" className="flex items-center gap-2.5 mb-4">
              <div className="w-8 h-8 rounded-xl bg-brand-500 flex items-center justify-center shadow-glow-sm">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
                </svg>
              </div>
              <span className="font-display font-bold text-lg text-[var(--text-1)]">
                Find<span className="text-brand-400">It</span>
              </span>
            </Link>
            <p className="text-sm text-[var(--text-3)] leading-relaxed max-w-xs">
              A community-powered platform that reconnects people with their lost belongings through real-time messaging, smart matching, and verified claims.
            </p>

            {/* Feature badges */}
            <div className="flex flex-wrap gap-2 mt-4">
              {['📧 Email Alerts', '🗺️ Live Map', '🤖 Smart Match', '🔒 Rate Limited'].map(f => (
                <span key={f} className="text-2xs px-2 py-1 bg-[var(--bg-raised)] border border-[var(--border)] rounded-full text-[var(--text-3)]">{f}</span>
              ))}
            </div>
          </div>

          {/* Link columns */}
          {Object.entries(LINKS).map(([title, links]) => (
            <div key={title}>
              <h4 className="text-xs font-semibold text-[var(--text-2)] uppercase tracking-widest mb-4">{title}</h4>
              <ul className="space-y-2.5">
                {links.map(l => (
                  <li key={l.label}>
                    <Link to={l.to} className="text-sm text-[var(--text-3)] hover:text-[var(--text-1)] transition-colors">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom */}
        <div className="mt-12 pt-6 border-t border-[var(--border)] flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-[var(--text-3)]">
            © {new Date().getFullYear()} FindIt — MERN Stack · MongoDB · Express · React · Node.js
          </p>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-success-500 animate-pulse" />
              <span className="text-xs text-[var(--text-3)]">All systems operational</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
