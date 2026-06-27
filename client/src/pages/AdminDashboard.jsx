import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { usersAPI, itemsAPI, claimsAPI } from '../services/api';
import { StatSkeleton, RowSkeleton } from '../components/ui/Skeleton';
import StatusBadge from '../components/ui/StatusBadge';
import Avatar from '../components/ui/Avatar';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';
import notify from '../utils/notify';

const TABS = [
  { k:'overview', label:'Overview',  icon:'📊' },
  { k:'users',    label:'Users',     icon:'👥' },
  { k:'items',    label:'Items',     icon:'📦' },
  { k:'claims',   label:'Claims',    icon:'📋' },
];

export default function AdminDashboard() {
  const [tab, setTab]     = useState('overview');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [items, setItems] = useState([]);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [deleteUser, setDeleteUser] = useState(null);
  const [deleteItem, setDeleteItem] = useState(null);
  const [searchUsers, setSearchUsers] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [s, u, it, cl] = await Promise.all([
          usersAPI.getStats(), usersAPI.getAll(),
          itemsAPI.getAll({ limit: 100 }), claimsAPI.getAll(),
        ]);
        setStats(s.data.data);
        setUsers(u.data.data);
        setItems(it.data.data);
        setClaims(cl.data.data);
      } finally { setLoading(false); }
    })();
  }, []);

  const toggleUser = async (id) => {
    try {
      const res = await usersAPI.toggleStatus(id);
      setUsers(p => p.map(u => u._id === id ? res.data.data : u));
      notify.success(res.data.message);
    } catch { notify.error('Failed to update user'); }
  };

  const doDeleteUser = async () => {
    try {
      await usersAPI.delete(deleteUser);
      setUsers(p => p.filter(u => u._id !== deleteUser));
      notify.success('User deleted.');
    } catch { notify.error('Failed to delete user'); }
  };

  const doDeleteItem = async () => {
    try {
      await itemsAPI.delete(deleteItem);
      setItems(p => p.filter(i => i._id !== deleteItem));
      notify.success('Item deleted.');
    } catch { notify.error('Failed to delete item'); }
  };

  const updateClaim = async (id, status) => {
    try {
      await claimsAPI.updateStatus(id, status);
      setClaims(p => p.map(c => c._id === id ? { ...c, status } : c));
      notify.success(`Claim ${status}.`);
    } catch { notify.error('Failed to update claim'); }
  };

  const filteredUsers = users.filter(u =>
    !searchUsers ||
    u.name.toLowerCase().includes(searchUsers.toLowerCase()) ||
    u.email.toLowerCase().includes(searchUsers.toLowerCase())
  );

  const STAT_CARDS = stats ? [
    { label:'Total Users',    value: stats.totalUsers,    icon:'👥',  color:'text-info-400',    sub: `${users.filter(u=>u.isActive).length} active` },
    { label:'Total Items',    value: stats.totalItems,    icon:'📦',  color:'text-[var(--text-1)]', sub: `${stats.recentItems} this week` },
    { label:'Lost Items',     value: stats.lostItems,     icon:'🔴',  color:'text-danger-400',  sub: `${stats.openItems} open` },
    { label:'Found Items',    value: stats.foundItems,    icon:'🟢',  color:'text-success-400', sub: `${stats.resolvedItems} resolved` },
    { label:'Total Claims',   value: stats.totalClaims,   icon:'📋',  color:'text-brand-400',   sub: `${stats.pendingClaims} pending` },
  ] : [];

  return (
    <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }} className="page">
      <div className="mb-8">
        <div className="inline-flex items-center gap-2 bg-brand-500/10 border border-brand-500/30 rounded-full px-3 py-1 text-brand-400 text-xs font-medium mb-4">
          🔐 Administrator Access
        </div>
        <h1 className="font-display text-4xl font-bold text-[var(--text-1)]">Admin Panel</h1>
        <p className="text-[var(--text-3)] mt-1 text-sm">Platform overview and management</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-[var(--bg-raised)] border border-[var(--border)] rounded-2xl p-1.5 mb-8 w-fit overflow-x-auto">
        {TABS.map(t => (
          <button key={t.k} onClick={() => setTab(t.k)}
            className={`px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all duration-200 flex items-center gap-2 ${
              tab === t.k ? 'bg-brand-500 text-white shadow-glow-sm' : 'text-[var(--text-2)] hover:text-[var(--text-1)]'
            }`}>
            {t.icon}
            <span className="hidden sm:inline">{t.label}</span>
            {t.k==='users'  && !loading && <span className="text-2xs opacity-70">({users.length})</span>}
            {t.k==='items'  && !loading && <span className="text-2xs opacity-70">({items.length})</span>}
            {t.k==='claims' && !loading && (
              <span className={`text-2xs ${claims.filter(c=>c.status==='pending').length > 0 ? 'text-warning-400 font-bold' : 'opacity-70'}`}>
                ({claims.length})
              </span>
            )}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* ── Overview ── */}
        {tab === 'overview' && (
          <motion.div key="ov" initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}>
            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mb-8">{[0,1,2,3,4].map(i=><StatSkeleton key={i}/>)}</div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
                {STAT_CARDS.map((s, i) => (
                  <motion.div key={s.label} initial={{ opacity:0, y:12 }} animate={{ opacity:1, y:0 }}
                    transition={{ delay: i * 0.07 }} className="stat-card">
                    <div className="text-2xl mb-1">{s.icon}</div>
                    <p className={`font-display text-3xl font-bold ${s.color}`}>{s.value.toLocaleString()}</p>
                    <p className="text-[var(--text-3)] text-xs mt-0.5">{s.label}</p>
                    {s.sub && <p className="text-2xs text-[var(--text-3)] mt-0.5 opacity-70">{s.sub}</p>}
                  </motion.div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="card p-5">
                <h3 className="font-display text-lg font-bold text-[var(--text-1)] mb-4">Recent Users</h3>
                <div className="space-y-3">
                  {users.slice(0,6).map(u => (
                    <div key={u._id} className="flex items-center gap-3">
                      <Avatar name={u.name} size="sm" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-[var(--text-1)] truncate">{u.name}</p>
                        <p className="text-xs text-[var(--text-3)] truncate">{u.email}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className={`w-1.5 h-1.5 rounded-full ${u.isActive ? 'bg-success-400' : 'bg-danger-400'}`}/>
                        <span className={`text-2xs px-2 py-0.5 rounded-full border ${
                          u.role==='admin' ? 'bg-brand-500/15 text-brand-400 border-brand-500/30' : 'bg-[var(--bg-raised)] text-[var(--text-3)] border-[var(--border)]'
                        }`}>{u.role}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card p-5">
                <h3 className="font-display text-lg font-bold text-[var(--text-1)] mb-4">
                  Pending Claims
                  {stats?.pendingClaims > 0 && (
                    <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-warning-500/15 text-warning-400 border border-warning-500/25">
                      {stats.pendingClaims} pending
                    </span>
                  )}
                </h3>
                <div className="space-y-3">
                  {claims.filter(c=>c.status==='pending').slice(0,5).map(c => (
                    <div key={c._id} className="flex items-center gap-3">
                      <StatusBadge status="pending" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-[var(--text-1)] truncate">{c.item?.title || 'Deleted item'}</p>
                        <p className="text-xs text-[var(--text-3)]">by {c.claimedBy?.name}</p>
                      </div>
                      <div className="flex gap-1.5">
                        <button onClick={() => updateClaim(c._id, 'approved')}
                          className="text-xs px-2 py-1 rounded-lg bg-success-500/10 border border-success-500/25 text-success-400 hover:bg-success-500/20 transition-colors">✓</button>
                        <button onClick={() => updateClaim(c._id, 'rejected')}
                          className="text-xs px-2 py-1 rounded-lg bg-danger-500/10 border border-danger-500/25 text-danger-400 hover:bg-danger-500/20 transition-colors">✕</button>
                      </div>
                    </div>
                  ))}
                  {claims.filter(c=>c.status==='pending').length === 0 && (
                    <p className="text-[var(--text-3)] text-sm">No pending claims 🎉</p>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* ── Users ── */}
        {tab === 'users' && (
          <motion.div key="users" initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}>
            <div className="mb-4">
              <input value={searchUsers} onChange={e => setSearchUsers(e.target.value)}
                placeholder="Search by name or email…" className="field-input max-w-sm" />
            </div>
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border)]">
                      {['User','Email','Role','Status','Joined','Actions'].map(h => (
                        <th key={h} className="text-left px-5 py-3.5 text-2xs font-semibold text-[var(--text-3)] uppercase tracking-widest">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {loading ? [0,1,2,3].map(i=><RowSkeleton key={i} cols={6}/>) :
                      filteredUsers.map(u => (
                        <tr key={u._id} className="group hover:bg-[rgba(255,255,255,0.02)] transition-colors">
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <Avatar name={u.name} size="sm" online={u.isActive} />
                              <span className="font-medium text-[var(--text-1)]">{u.name}</span>
                            </div>
                          </td>
                          <td className="px-5 py-4 text-[var(--text-3)] text-xs">{u.email}</td>
                          <td className="px-5 py-4">
                            <span className={`text-2xs px-2.5 py-1 rounded-full border font-semibold ${
                              u.role==='admin' ? 'bg-brand-500/15 text-brand-400 border-brand-500/30' : 'bg-[var(--bg-raised)] text-[var(--text-3)] border-[var(--border)]'
                            }`}>{u.role}</span>
                          </td>
                          <td className="px-5 py-4">
                            <span className={`text-xs font-medium flex items-center gap-1.5 ${u.isActive ? 'text-success-400' : 'text-danger-400'}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${u.isActive ? 'bg-success-400' : 'bg-danger-400'}`}/>
                              {u.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-[var(--text-3)] text-xs">{format(new Date(u.createdAt),'MMM d, yyyy')}</td>
                          <td className="px-5 py-4">
                            <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => toggleUser(u._id)}
                                className={`btn-sm text-xs ${u.isActive ? 'btn-danger' : 'btn-surface text-success-400 border-success-500/25 hover:bg-success-500/10'}`}>
                                {u.isActive ? 'Deactivate' : 'Activate'}
                              </button>
                              <button onClick={() => setDeleteUser(u._id)} className="btn-sm btn-danger text-xs">Delete</button>
                            </div>
                          </td>
                        </tr>
                      ))
                    }
                  </tbody>
                </table>
                {filteredUsers.length === 0 && !loading && (
                  <div className="py-10 text-center text-[var(--text-3)] text-sm">No users match your search</div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* ── Items ── */}
        {tab === 'items' && (
          <motion.div key="items" initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}>
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border)]">
                      {['Item','Type','Category','Status','Posted By','Date',''].map(h => (
                        <th key={h} className="text-left px-5 py-3.5 text-2xs font-semibold text-[var(--text-3)] uppercase tracking-widest">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {loading ? [0,1,2,3].map(i=><RowSkeleton key={i} cols={7}/>) :
                      items.map(it => (
                        <tr key={it._id} className="group hover:bg-[rgba(255,255,255,0.02)] transition-colors">
                          <td className="px-5 py-4 max-w-[200px]">
                            <p className="font-medium text-[var(--text-1)] truncate">{it.title}</p>
                          </td>
                          <td className="px-5 py-4"><StatusBadge status={it.type} /></td>
                          <td className="px-5 py-4 text-[var(--text-3)] text-xs">{it.category}</td>
                          <td className="px-5 py-4"><StatusBadge status={it.status} /></td>
                          <td className="px-5 py-4 text-[var(--text-3)] text-xs">{it.postedBy?.name}</td>
                          <td className="px-5 py-4 text-[var(--text-3)] text-xs whitespace-nowrap">{format(new Date(it.createdAt),'MMM d, yyyy')}</td>
                          <td className="px-5 py-4">
                            <button onClick={() => setDeleteItem(it._id)}
                              className="btn-sm btn-danger text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))
                    }
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {/* ── Claims ── */}
        {tab === 'claims' && (
          <motion.div key="claims" initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}>
            {loading ? (
              <div className="space-y-3">{[0,1,2].map(i=><div key={i} className="skeleton h-20 rounded-2xl"/>)}</div>
            ) : claims.length === 0 ? (
              <EmptyState icon="📋" title="No claims yet" />
            ) : (
              <div className="space-y-3">
                {claims.map(c => (
                  <div key={c._id} className="card p-5 flex flex-wrap items-start gap-4 justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <StatusBadge status={c.status} />
                        {c.item?.type && <StatusBadge status={c.item.type} />}
                      </div>
                      <p className="font-semibold text-[var(--text-1)] truncate">{c.item?.title || 'Item removed'}</p>
                      <p className="text-xs text-[var(--text-3)] mt-0.5">
                        Claimed by <span className="text-[var(--text-2)]">{c.claimedBy?.name}</span>
                        {' · '}Posted by <span className="text-[var(--text-2)]">{c.item?.postedBy?.name}</span>
                      </p>
                      <p className="text-xs text-[var(--text-3)] mt-1.5 italic line-clamp-2">"{c.message}"</p>
                    </div>
                    {c.status === 'pending' && (
                      <div className="flex gap-2 flex-shrink-0">
                        <button onClick={() => updateClaim(c._id, 'approved')}
                          className="btn-sm text-xs bg-success-500/10 border border-success-500/25 text-success-400 hover:bg-success-500/20 rounded-xl transition-colors">
                          ✅ Approve
                        </button>
                        <button onClick={() => updateClaim(c._id, 'rejected')}
                          className="btn-sm btn-danger text-xs">
                          ❌ Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmDialog open={Boolean(deleteUser)} onClose={() => setDeleteUser(null)} onConfirm={doDeleteUser}
        title="Delete User" message="Permanently delete this user and all their items and claims? This cannot be undone." danger />
      <ConfirmDialog open={Boolean(deleteItem)} onClose={() => setDeleteItem(null)} onConfirm={doDeleteItem}
        title="Delete Item" message="Permanently delete this item and all its claims? This cannot be undone." danger />
    </motion.div>
  );
}
