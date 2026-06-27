import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { format, parseISO } from 'date-fns';
import { analyticsAPI } from '../services/api';
import { StatSkeleton } from '../components/ui/Skeleton';

const BRAND  = '#ff8012';
const LOST   = '#ef4444';
const FOUND  = '#22c55e';
const PIE_COLORS = ['#ff8012','#ef4444','#22c55e','#3b82f6','#a855f7','#f59e0b','#06b6d4','#ec4899'];

const tooltipStyle = {
  backgroundColor: '#2a2622',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: 10,
  color: '#f5f0eb',
  fontSize: 12,
  fontFamily: 'Outfit, sans-serif',
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={tooltipStyle} className="px-3 py-2">
      <p className="text-[var(--text-3)] text-xs mb-1">{label}</p>
      {payload.map(p => (
        <p key={p.name} style={{ color: p.color }} className="text-xs font-medium">
          {p.name}: <strong>{p.value}</strong>
        </p>
      ))}
    </div>
  );
};

export default function AnalyticsPage() {
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsAPI.get()
      .then(r => setData(r.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="page">
      <div className="mb-8">
        <div className="skeleton h-6 w-40 mb-2 rounded" />
        <div className="skeleton h-9 w-64 rounded" />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        {[0,1,2,3].map(i => <StatSkeleton key={i} />)}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[0,1,2,3].map(i => <div key={i} className="skeleton h-72 rounded-2xl" />)}
      </div>
    </div>
  );

  if (!data) return null;

  // ── Transform items-per-day for dual-line chart ──────────
  const dayMap = {};
  data.itemsPerDay.forEach(({ _id, count }) => {
    const { date, type } = _id;
    if (!dayMap[date]) dayMap[date] = { date, lost: 0, found: 0 };
    dayMap[date][type] = count;
  });
  const itemsChartData = Object.values(dayMap)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(d => ({ ...d, label: format(parseISO(d.date), 'MMM d') }));

  // ── Users per day ────────────────────────────────────────
  const usersChartData = data.usersPerDay.map(d => ({
    label: format(parseISO(d._id), 'MMM d'),
    users: d.count,
  }));

  // ── Category pie ─────────────────────────────────────────
  const catData = data.categoryBreakdown.map(c => ({ name: c._id, value: c.count }));

  // ── Status pie ───────────────────────────────────────────
  const statusColors = { open: '#3b82f6', claimed: '#f59e0b', resolved: '#22c55e' };
  const statusData   = data.statusBreakdown.map(s => ({ name: s._id, value: s.count, color: statusColors[s._id] || '#7a7068' }));

  // ── Claim outcomes ───────────────────────────────────────
  const claimColors  = { pending: '#f59e0b', approved: '#22c55e', rejected: '#ef4444' };
  const claimData    = data.claimOutcomes.map(c => ({ name: c._id, value: c.count, color: claimColors[c._id] || '#7a7068' }));

  const { summary } = data;

  const summaryCards = [
    { label: 'Total Items',      value: summary.total,           color: 'text-[var(--text-1)]', icon: '📦' },
    { label: 'Resolution Rate',  value: `${summary.resolutionRate}%`, color: 'text-success-400', icon: '✅' },
    { label: 'This Week',        value: summary.weekItems,        color: 'text-brand-400',     icon: '📈' },
    { label: 'New Users (week)', value: summary.weekUsers,        color: 'text-info-400',      icon: '👥' },
  ];

  const axisStyle = { fill: '#7a7068', fontSize: 11, fontFamily: 'Outfit, sans-serif' };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="page">
      <div className="mb-8">
        <p className="text-brand-400 text-xs font-mono uppercase tracking-widest mb-2">Platform insights</p>
        <h1 className="font-display text-4xl font-bold text-[var(--text-1)]">Analytics</h1>
        <p className="text-[var(--text-3)] mt-1 text-sm">Last 30 days · Live data</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        {summaryCards.map((s, i) => (
          <motion.div key={s.label} initial={{ opacity:0, y:12 }} animate={{ opacity:1, y:0 }}
            transition={{ delay: i * 0.07 }} className="stat-card">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xl">{s.icon}</span>
            </div>
            <p className={`font-display text-3xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-[var(--text-3)] text-xs mt-0.5">{s.label}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Items Reported Over Time */}
        <div className="card p-5">
          <h3 className="font-display text-base font-bold text-[var(--text-1)] mb-1">Items Reported (30 days)</h3>
          <p className="text-[var(--text-3)] text-xs mb-4">Lost vs Found over time</p>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={itemsChartData} margin={{ left: -20 }}>
              <defs>
                <linearGradient id="lostGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor={LOST}  stopOpacity={0.3}/>
                  <stop offset="95%" stopColor={LOST}  stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="foundGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor={FOUND} stopOpacity={0.3}/>
                  <stop offset="95%" stopColor={FOUND} stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="label" tick={axisStyle} axisLine={false} tickLine={false} interval={4} />
              <YAxis tick={axisStyle} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12, color: '#b5ada5' }} />
              <Area type="monotone" dataKey="lost"  stroke={LOST}  fill="url(#lostGrad)"  strokeWidth={2} dot={false} name="Lost" />
              <Area type="monotone" dataKey="found" stroke={FOUND} fill="url(#foundGrad)" strokeWidth={2} dot={false} name="Found" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* New Users Over Time */}
        <div className="card p-5">
          <h3 className="font-display text-base font-bold text-[var(--text-1)] mb-1">New Registrations (30 days)</h3>
          <p className="text-[var(--text-3)] text-xs mb-4">User growth trend</p>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={usersChartData} margin={{ left: -20 }}>
              <defs>
                <linearGradient id="userGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor={BRAND} stopOpacity={0.35}/>
                  <stop offset="95%" stopColor={BRAND} stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="label" tick={axisStyle} axisLine={false} tickLine={false} interval={4} />
              <YAxis tick={axisStyle} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="users" stroke={BRAND} fill="url(#userGrad)" strokeWidth={2} dot={false} name="New Users" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Category Breakdown */}
        <div className="card p-5">
          <h3 className="font-display text-base font-bold text-[var(--text-1)] mb-1">Items by Category</h3>
          <p className="text-[var(--text-3)] text-xs mb-4">Distribution across categories</p>
          <div className="flex items-center gap-4">
            <ResponsiveContainer width="50%" height={200}>
              <PieChart>
                <Pie data={catData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                  {catData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex-1 space-y-1.5">
              {catData.slice(0, 6).map((c, i) => (
                <div key={c.name} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                    <span className="text-xs text-[var(--text-2)] truncate">{c.name}</span>
                  </div>
                  <span className="text-xs font-mono text-[var(--text-3)]">{c.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Status + Claims side by side */}
        <div className="card p-5">
          <h3 className="font-display text-base font-bold text-[var(--text-1)] mb-1">Item Status & Claims</h3>
          <p className="text-[var(--text-3)] text-xs mb-4">Open, claimed, resolved + claim outcomes</p>
          <div className="grid grid-cols-2 gap-4">
            {/* Status */}
            <div>
              <p className="text-xs text-[var(--text-3)] mb-3 text-center">Item Status</p>
              <ResponsiveContainer width="100%" height={150}>
                <PieChart>
                  <Pie data={statusData} cx="50%" cy="50%" outerRadius={60} paddingAngle={3} dataKey="value">
                    {statusData.map((s, i) => <Cell key={i} fill={s.color} />)}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1 mt-2">
                {statusData.map(s => (
                  <div key={s.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />
                      <span className="text-[var(--text-2)] capitalize">{s.name}</span>
                    </div>
                    <span className="font-mono text-[var(--text-3)]">{s.value}</span>
                  </div>
                ))}
              </div>
            </div>
            {/* Claims */}
            <div>
              <p className="text-xs text-[var(--text-3)] mb-3 text-center">Claim Outcomes</p>
              <ResponsiveContainer width="100%" height={150}>
                <PieChart>
                  <Pie data={claimData} cx="50%" cy="50%" outerRadius={60} paddingAngle={3} dataKey="value">
                    {claimData.map((c, i) => <Cell key={i} fill={c.color} />)}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1 mt-2">
                {claimData.map(c => (
                  <div key={c.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full" style={{ background: c.color }} />
                      <span className="text-[var(--text-2)] capitalize">{c.name}</span>
                    </div>
                    <span className="font-mono text-[var(--text-3)]">{c.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Top Locations */}
        {data.topLocations.length > 0 && (
          <div className="card p-5 lg:col-span-2">
            <h3 className="font-display text-base font-bold text-[var(--text-1)] mb-1">Top Locations</h3>
            <p className="text-[var(--text-3)] text-xs mb-4">Most active areas by number of reports</p>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={data.topLocations.map(l => ({ name: l._id.slice(0, 22), count: l.count }))} margin={{ left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="name" tick={{ ...axisStyle, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={axisStyle} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" fill={BRAND} radius={[6,6,0,0]} name="Reports" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </motion.div>
  );
}
