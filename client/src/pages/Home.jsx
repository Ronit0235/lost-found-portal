import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useInView } from 'framer-motion';
import { itemsAPI } from '../services/api';
import ItemCard from '../components/ItemCard';
import { CardGridSkeleton } from '../components/ui/Skeleton';
import StatNumber from '../components/ui/StatNumber';

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09 } },
};
const fadeUp = {
  hidden: { opacity: 0, y: 22 },
  show:   { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } },
};

const STATS = [
  { value: 2400, suffix: '+', label: 'Items Reported',  color: 'text-[var(--text-1)]' },
  { value: 1800, suffix: '+', label: 'Items Reunited',  color: 'text-brand-400' },
  { value: 500,  suffix: '+', label: 'Active Users',    color: 'text-success-400' },
  { value: 50,   suffix: '+', label: 'Cities Covered',  color: 'text-info-400' },
];

const HOW = [
  {
    n: '01', emoji: '📋',
    title: 'Report an Item',
    desc: 'Fill in a quick form — describe the item, choose a category, upload a photo and pin the exact location on an interactive map.',
  },
  {
    n: '02', emoji: '🔍',
    title: 'Browse & Match',
    desc: 'Search by title, filter by category or type. Real-time results help you spot your item instantly.',
  },
  {
    n: '03', emoji: '🤝',
    title: 'Connect & Claim',
    desc: 'Message the poster directly via our built-in chat and submit a verified claim to get reunited.',
  },
];

const CATS = [
  { label: 'Electronics', emoji: '📱' },
  { label: 'Clothing',    emoji: '👕' },
  { label: 'Documents',   emoji: '📄' },
  { label: 'Keys',        emoji: '🔑' },
  { label: 'Wallet',      emoji: '👛' },
  { label: 'Accessories', emoji: '💍' },
  { label: 'Bag',         emoji: '👜' },
  { label: 'Pet',         emoji: '🐾' },
  { label: 'Other',       emoji: '📦' },
];

const FEATURES = [
  { icon: '🗺️', title: 'Map-based Location', desc: 'Pin exact item locations with an interactive map. Zoom in, click to place, or use your device GPS.' },
  { icon: '💬', title: 'Real-time Chat',      desc: 'Socket.io powered one-to-one messaging with typing indicators and online status.' },
  { icon: '✅', title: 'Claim System',        desc: 'Owners review and approve claims with proof descriptions. Full audit trail.' },
  { icon: '🔔', title: 'Instant Toasts',     desc: 'Live feedback on every action — submit, approve, reject — never miss a status update.' },
];

export default function Home() {
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    itemsAPI.getAll({ limit: 6 })
      .then(r => setRecent(r.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="overflow-x-hidden">
      {/* ─────────────────── HERO ─────────────────── */}
      <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden">
        {/* Grid + glow background */}
        <div className="absolute inset-0 pointer-events-none select-none" aria-hidden>
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-brand-500/8 rounded-full blur-[80px]" />
          <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-brand-700/6 rounded-full blur-[60px]" />
          <div className="absolute inset-0" style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.02) 1px,transparent 1px),' +
              'linear-gradient(90deg,rgba(255,255,255,0.02) 1px,transparent 1px)',
            backgroundSize: '56px 56px',
          }} />
          {/* Floating orbs */}
          {[
            { size: 320, x: '10%',  y: '20%', color: 'rgba(255,128,18,0.04)', dur: '18s' },
            { size: 240, x: '75%',  y: '60%', color: 'rgba(34,197,94,0.03)',  dur: '24s' },
            { size: 180, x: '50%',  y: '80%', color: 'rgba(59,130,246,0.03)', dur: '20s' },
          ].map((o, i) => (
            <div key={i} className="absolute rounded-full blur-3xl animate-float"
              style={{ width: o.size, height: o.size, left: o.x, top: o.y, background: o.color, animationDuration: o.dur, animationDelay: `${i * 3}s` }} />
          ))}
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center w-full">
          {/* Pill badge */}
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 border border-brand-500/30 bg-brand-500/10 backdrop-blur-sm rounded-full px-4 py-1.5 text-brand-300 text-xs font-medium mb-8 shadow-inner-glow"
          >
            <span className="w-1.5 h-1.5 bg-brand-400 rounded-full animate-pulse-brand flex-shrink-0" />
            Community-powered Lost & Found Platform
            <span className="opacity-40">·</span>
            <span className="text-brand-400 font-mono">v2.0</span>
          </motion.div>

          {/* Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08, duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="font-display text-5xl sm:text-6xl lg:text-7xl xl:text-[5.5rem] font-bold leading-[1.04] tracking-tight text-[var(--text-1)] mb-6 text-balance"
          >
            Lost something?
            <br />
            <span className="relative inline-block">
              <span className="text-brand-400">We'll find it</span>
              <motion.span
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 0.6, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="absolute -bottom-1 left-0 right-0 h-0.5 bg-brand-500/40 rounded-full origin-left"
              />
            </span>{' '}together.
          </motion.h1>

          {/* Sub */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18, duration: 0.5 }}
            className="text-[var(--text-2)] text-lg sm:text-xl max-w-2xl mx-auto mb-10 leading-relaxed"
          >
            Report lost & found items, browse the community board, pin locations on a live map, and chat directly with item owners — all in one place.
          </motion.p>

          {/* CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.26, duration: 0.5 }}
            className="flex flex-col sm:flex-row gap-4 justify-center mb-20"
          >
            <Link to="/report" className="btn-lg btn-brand shadow-glow-brand group">
              <svg className="w-4 h-4 group-hover:rotate-90 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              Report an Item
            </Link>
            <Link to="/items" className="btn-lg btn-surface group">
              Browse Community Board
              <svg className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </Link>
          </motion.div>

          {/* Animated stat counters */}
          <motion.div
            variants={stagger}
            initial="hidden"
            animate="show"
            className="grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-2xl mx-auto"
          >
            {STATS.map(s => (
              <motion.div key={s.label} variants={fadeUp}>
                <StatNumber value={s.value} suffix={s.suffix} label={s.label} color={s.color} />
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ─────────────────── HOW IT WORKS ─────────────────── */}
      <Section label="How it works" title="Three steps to reunion">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {HOW.map((h, i) => (
            <RevealCard key={h.n} delay={i * 0.1}>
              <div className="card p-6 h-full group hover:border-brand-500/30 transition-colors duration-300 flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <div className="w-12 h-12 bg-[var(--bg-raised)] border border-[var(--border-md)] rounded-2xl flex items-center justify-center text-2xl group-hover:scale-110 group-hover:border-brand-500/40 transition-all duration-300">
                    {h.emoji}
                  </div>
                  <span className="font-mono text-xs text-[var(--text-3)] bg-[var(--bg-raised)] px-2.5 py-1 rounded-full border border-[var(--border)]">{h.n}</span>
                </div>
                <div>
                  <h3 className="font-display text-lg font-semibold text-[var(--text-1)] mb-1.5">{h.title}</h3>
                  <p className="text-[var(--text-3)] text-sm leading-relaxed">{h.desc}</p>
                </div>
              </div>
            </RevealCard>
          ))}
        </div>
      </Section>

      {/* ─────────────────── FEATURES ─────────────────── */}
      <section className="py-24 border-t border-[var(--border)] bg-[var(--bg-card)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader label="Platform features" title="Everything you need" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {FEATURES.map((f, i) => (
              <RevealCard key={f.title} delay={i * 0.08}>
                <div className="card-raised p-5 h-full flex flex-col gap-3 hover:border-brand-500/25 transition-colors">
                  <div className="w-10 h-10 rounded-xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center text-xl">
                    {f.icon}
                  </div>
                  <div>
                    <h4 className="font-display font-semibold text-[var(--text-1)] mb-1">{f.title}</h4>
                    <p className="text-[var(--text-3)] text-sm leading-relaxed">{f.desc}</p>
                  </div>
                </div>
              </RevealCard>
            ))}
          </div>
        </div>
      </section>

      {/* ─────────────────── CATEGORIES ─────────────────── */}
      <Section label="Browse by type" title="Find what you need">
        <div className="flex flex-wrap justify-center gap-3">
          {CATS.map((c, i) => (
            <motion.div
              key={c.label}
              initial={{ opacity: 0, scale: 0.88 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, margin: '-30px' }}
              transition={{ delay: i * 0.05, duration: 0.3 }}
            >
              <Link
                to={`/items?category=${c.label}`}
                className="flex items-center gap-2 px-4 py-2.5 rounded-2xl border border-[var(--border-md)] bg-[var(--bg-card)] text-sm text-[var(--text-2)] hover:border-brand-500/50 hover:text-brand-400 hover:bg-brand-500/5 transition-all duration-200"
              >
                <span>{c.emoji}</span>
                {c.label}
              </Link>
            </motion.div>
          ))}
        </div>
      </Section>

      {/* ─────────────────── RECENT ITEMS ─────────────────── */}
      <section className="py-24 border-t border-[var(--border)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-10 gap-4">
            <div>
              <p className="text-brand-400 text-xs font-mono uppercase tracking-widest mb-2">Live community board</p>
              <h2 className="font-display text-4xl font-bold text-[var(--text-1)]">Recent Reports</h2>
            </div>
            <Link to="/items" className="btn-md btn-surface hidden sm:flex flex-shrink-0">
              View all →
            </Link>
          </div>

          {loading ? (
            <CardGridSkeleton count={6} />
          ) : recent.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {recent.map((item, i) => <ItemCard key={item._id} item={item} index={i} />)}
            </div>
          ) : (
            <div className="text-center py-20">
              <p className="text-6xl mb-4 animate-float">📭</p>
              <p className="text-[var(--text-3)]">No items reported yet — be the first!</p>
              <Link to="/report" className="btn-md btn-brand mt-5 inline-flex">Report Item</Link>
            </div>
          )}

          <div className="text-center mt-8 sm:hidden">
            <Link to="/items" className="btn-md btn-surface">View all items →</Link>
          </div>
        </div>
      </section>

      {/* ─────────────────── CTA ─────────────────── */}
      <section className="py-28 border-t border-[var(--border)] relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-brand-500/4 to-transparent pointer-events-none" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[250px] bg-brand-500/8 rounded-full blur-3xl pointer-events-none" />

        <div className="relative max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          >
            <p className="text-brand-400 text-xs font-mono uppercase tracking-widest mb-4">Get started today</p>
            <h2 className="font-display text-4xl sm:text-5xl font-bold text-[var(--text-1)] mb-5 text-balance">
              Help your community, help yourself
            </h2>
            <p className="text-[var(--text-2)] mb-10 max-w-xl mx-auto leading-relaxed">
              Join thousands of people who've already reunited with lost items through FindIt. Free to use, forever.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/register" className="btn-lg btn-brand shadow-glow-brand">
                Create Free Account →
              </Link>
              <Link to="/items" className="btn-lg btn-surface">
                Browse Items
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}

// ── Helpers ──────────────────────────────────────

function SectionHeader({ label, title }) {
  return (
    <div className="text-center mb-14">
      <p className="text-brand-400 text-xs font-mono uppercase tracking-widest mb-3">{label}</p>
      <h2 className="font-display text-4xl font-bold text-[var(--text-1)]">{title}</h2>
    </div>
  );
}

function Section({ label, title, children }) {
  return (
    <section className="py-24 border-t border-[var(--border)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader label={label} title={title} />
        {children}
      </div>
    </section>
  );
}

function RevealCard({ children, delay = 0 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  return (
    <motion.div ref={ref}
      initial={{ opacity: 0, y: 24 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ delay, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}
