import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { itemsAPI, claimsAPI, authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { RowSkeleton, StatSkeleton } from '../components/ui/Skeleton';
import StatusBadge from '../components/ui/StatusBadge';
import Avatar from '../components/ui/Avatar';
import EmptyState from '../components/ui/EmptyState';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import notify from '../utils/notify';

const STATUS_CYCLE = { open: 'claimed', claimed: 'resolved', resolved: 'open' };

export default function Dashboard() {
  const { user, updateUser } = useAuth();
  const [tab, setTab]           = useState('items');
  const [items, setItems]       = useState([]);
  const [claims, setClaims]     = useState([]);
  const [loading, setLoading]   = useState(true);
  const [profile, setProfile]   = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [profileLoading, setProfileLoading] = useState(false);
  const [deleteTarget, setDeleteTarget]     = useState(null);
  const [statusUpdating, setStatusUpdating] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const [ir, cr] = await Promise.all([itemsAPI.getMy(), claimsAPI.getMy()]);
        setItems(ir.data.data);
        setClaims(cr.data.data);
      } finally { setLoading(false); }
    })();
  }, []);

  const handleDelete = async () => {
    try {
      await itemsAPI.delete(deleteTarget);
      setItems(p => p.filter(i => i._id !== deleteTarget));
      notify.success('Item deleted.');
    } catch { notify.error('Failed to delete item'); }
    setDeleteTarget(null);
  };

  const handleQuickStatus = async (itemId, currentStatus) => {
    const nextStatus = STATUS_CYCLE[currentStatus] || 'open';
    setStatusUpdating(itemId);
    try {
      const res = await itemsAPI.updateStatus(itemId, nextStatus);
      setItems(p => p.map(i => i._id === itemId ? res.data.data : i));
      notify.success(`Marked as ${nextStatus}`);
    } catch (err) {
      notify.error(err.response?.data?.message || 'Failed to update status');
    } finally { setStatusUpdating(null); }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileLoading(true);
    try {
      const res = await authAPI.updateProfile(profile);
      updateUser(res.data.user);
      notify.success('Profile updated!');
    } catch (err) { notify.error(err.response?.data?.message || 'Update failed'); }
    finally { setProfileLoading(false); }
  };

  const stats = [
    { label: 'Total',   value: items.length,                              color: 'text-[var(--text-1)]' },
    { label: 'Lost',    value: items.filter(i=>i.type==='lost').length,   color: 'text-danger-400' },
    { label: 'Found',   value: items.filter(i=>i.type==='found').length,  color: 'text-success-400' },
    { label: 'Active',  value: items.filter(i=>i.status==='open').length, color: 'text-info-400' },
  ];

  const pendingClaims = claims.filter(c => c.status === 'pending').length;

  const TABS = [
    { k:'items',   label:'My Items',   icon:'📦', count: items.length },
    { k:'claims',  label:'My Claims',  icon:'📋', count: pendingClaims || null },
    { k:'profile', label:'Profile',    icon:'👤', count: null },
  ];

  return (
    <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }} className="page">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <p className="text-brand-400 text-xs font-mono uppercase tracking-widest mb-2">Your account</p>
          <h1 className="font-display text-4xl font-bold text-[var(--text-1)]">Dashboard</h1>
          <p className="text-[var(--text-3)] mt-1 text-sm">Welcome back, {user?.name?.split(' ')[0]} 👋</p>
        </div>
        <Link to="/report" className="btn-md btn-brand">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4"/>
          </svg>
          <span className="hidden sm:inline">Report Item</span>
          <span className="sm:hidden">+</span>
        </Link>
      </div>

      {/* Stats */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          {[0,1,2,3].map(i => <StatSkeleton key={i} />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          {stats.map((s, i) => (
            <motion.div key={s.label}
              initial={{ opacity:0, y:12 }} animate={{ opacity:1, y:0 }}
              transition={{ delay: i * 0.06 }}
              className="stat-card hover:border-[var(--border-md)] transition-colors">
              <p className="text-[var(--text-3)] text-xs uppercase tracking-wide">{s.label}</p>
              <p className={`font-display text-3xl font-bold ${s.color}`}>{s.value}</p>
            </motion.div>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 bg-[var(--bg-raised)] border border-[var(--border)] rounded-2xl p-1.5 mb-6 w-fit">
        {TABS.map(t => (
          <button key={t.k} onClick={() => setTab(t.k)}
            className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 flex items-center gap-2 relative ${
              tab === t.k ? 'bg-brand-500 text-white shadow-glow-sm' : 'text-[var(--text-2)] hover:text-[var(--text-1)]'
            }`}>
            <span>{t.icon}</span>
            <span className="hidden sm:inline">{t.label}</span>
            {t.count != null && (
              <span className={`text-2xs font-bold rounded-full w-4 h-4 flex items-center justify-center ${
                tab === t.k ? 'bg-white/20 text-white' : 'bg-brand-500 text-white'
              }`}>{t.count}</span>
            )}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* ── My Items ── */}
        {tab === 'items' && (
          <motion.div key="items" initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}>
            {loading ? (
              <div className="card overflow-hidden">
                <table className="w-full"><tbody>{[0,1,2].map(i=><RowSkeleton key={i} cols={5}/>)}</tbody></table>
              </div>
            ) : items.length === 0 ? (
              <EmptyState icon="📦" title="No items reported yet"
                description="Start by reporting a lost item or something you found."
                actionTo="/report" actionLabel="Report First Item" />
            ) : (
              <div className="card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border)]">
                        {['Item','Type','Status','Date','Actions'].map(h => (
                          <th key={h} className="text-left px-5 py-3.5 text-2xs font-semibold text-[var(--text-3)] uppercase tracking-widest first:pl-5">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {items.map((it) => (
                        <motion.tr key={it._id} initial={{ opacity:0 }} animate={{ opacity:1 }}
                          className="group hover:bg-[rgba(255,255,255,0.02)] transition-colors">
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl overflow-hidden bg-[var(--bg-raised)] flex-shrink-0">
                                {it.image
                                  ? <img src={`http://localhost:5000${it.image}`} className="w-full h-full object-cover" />
                                  : <div className="w-full h-full flex items-center justify-center text-lg opacity-25">📦</div>
                                }
                              </div>
                              <div className="min-w-0">
                                <p className="font-medium text-[var(--text-1)] truncate max-w-[140px]">{it.title}</p>
                                <p className="text-2xs text-[var(--text-3)]">{it.category}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4"><StatusBadge status={it.type} /></td>
                          <td className="px-5 py-4">
                            {/* Clickable status badge to quick-cycle */}
                            <button
                              onClick={() => handleQuickStatus(it._id, it.status)}
                              disabled={statusUpdating === it._id}
                              title="Click to cycle status"
                              className="flex items-center gap-1 group/status"
                            >
                              <StatusBadge status={it.status} />
                              {statusUpdating === it._id
                                ? <span className="w-3 h-3 border border-[var(--text-3)] border-t-transparent rounded-full animate-spin ml-1"/>
                                : <svg className="w-3 h-3 text-[var(--text-3)] opacity-0 group-hover/status:opacity-100 transition-opacity ml-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
                                  </svg>
                              }
                            </button>
                          </td>
                          <td className="px-5 py-4 text-[var(--text-3)] text-xs whitespace-nowrap">
                            {format(new Date(it.createdAt), 'MMM d, yyyy')}
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Link to={`/items/${it._id}`} className="btn-sm btn-ghost text-xs">View</Link>
                              <Link to={`/report/${it._id}`} className="btn-sm btn-surface text-xs">Edit</Link>
                              <button onClick={() => setDeleteTarget(it._id)} className="btn-sm btn-danger text-xs">Del</button>
                            </div>
                          </td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* ── My Claims ── */}
        {tab === 'claims' && (
          <motion.div key="claims" initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}>
            {loading ? (
              <div className="space-y-3">{[0,1,2].map(i=><div key={i} className="skeleton h-20 rounded-2xl"/>)}</div>
            ) : claims.length === 0 ? (
              <EmptyState icon="📋" title="No claims submitted"
                description="Browse items and submit a claim when you find yours."
                actionTo="/items" actionLabel="Browse Items" />
            ) : (
              <div className="space-y-3">
                {claims.map(c => (
                  <motion.div key={c._id} initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }}
                    className="card p-4 flex items-start gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <StatusBadge status={c.status} />
                        {c.item && <StatusBadge status={c.item.type} />}
                      </div>
                      {c.item ? (
                        <Link to={`/items/${c.item._id}`}
                          className="font-semibold text-[var(--text-1)] hover:text-brand-400 transition-colors block truncate">
                          {c.item.title}
                        </Link>
                      ) : (
                        <p className="font-semibold text-[var(--text-3)] italic">Item removed</p>
                      )}
                      <p className="text-xs text-[var(--text-3)] mt-0.5 line-clamp-1">"{c.message}"</p>
                      <p className="text-2xs text-[var(--text-3)] mt-1">{format(new Date(c.createdAt), 'MMM d, yyyy')}</p>
                    </div>
                    {c.status === 'pending' && (
                      <span className="flex-shrink-0 text-xs text-warning-400 bg-warning-500/10 border border-warning-500/20 px-2.5 py-1 rounded-full font-medium">
                        Awaiting review
                      </span>
                    )}
                    {c.status === 'approved' && (
                      <span className="flex-shrink-0 text-xs text-success-400 bg-success-500/10 border border-success-500/20 px-2.5 py-1 rounded-full font-medium">
                        ✅ Approved!
                      </span>
                    )}
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* ── Profile ── */}
        {tab === 'profile' && (
          <motion.div key="profile" initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}
            className="max-w-lg">
            <div className="card p-6">
              <div className="flex items-center gap-4 mb-6 pb-6 border-b border-[var(--border)]">
                <Avatar name={user?.name} size="xl" />
                <div>
                  <h3 className="font-display text-xl font-bold text-[var(--text-1)]">{user?.name}</h3>
                  <p className="text-[var(--text-3)] text-sm">{user?.email}</p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className={`px-2.5 py-0.5 rounded-full text-2xs font-semibold uppercase tracking-wide border ${
                      user?.role === 'admin'
                        ? 'bg-brand-500/15 text-brand-400 border-brand-500/30'
                        : 'bg-[var(--bg-raised)] text-[var(--text-3)] border-[var(--border)]'
                    }`}>{user?.role}</span>
                    <span className="text-2xs text-[var(--text-3)]">
                      Member since {user?.createdAt ? format(new Date(user.createdAt), 'MMM yyyy') : '—'}
                    </span>
                  </div>
                </div>
              </div>

              <form onSubmit={handleProfileSave} className="space-y-4">
                <div>
                  <label className="field-label">Full Name</label>
                  <input type="text" value={profile.name}
                    onChange={e => setProfile({ ...profile, name: e.target.value })}
                    className="field-input" required />
                </div>
                <div>
                  <label className="field-label">Email</label>
                  <input type="email" value={user?.email || ''} className="field-input opacity-40 cursor-not-allowed" disabled />
                  <p className="text-2xs text-[var(--text-3)] mt-1">Email cannot be changed</p>
                </div>
                <div>
                  <label className="field-label">Phone</label>
                  <input type="tel" value={profile.phone}
                    onChange={e => setProfile({ ...profile, phone: e.target.value })}
                    className="field-input" placeholder="+91 98765 43210" />
                </div>
                <button type="submit" disabled={profileLoading} className="btn-md btn-brand w-full">
                  {profileLoading
                    ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Saving…</>
                    : 'Save Changes'
                  }
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Item"
        message="This will permanently delete the item and all associated claims. This cannot be undone."
        danger
      />
    </motion.div>
  );
}
