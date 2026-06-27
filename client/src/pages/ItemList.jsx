import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { itemsAPI } from '../services/api';
import { useDebounce } from '../hooks/useDebounce';
import ItemCard from '../components/ItemCard';
import { CardGridSkeleton } from '../components/ui/Skeleton';
import EmptyState from '../components/ui/EmptyState';
import StatusBadge from '../components/ui/StatusBadge';
import { useAuth } from '../context/AuthContext';

const CATS = ['Electronics','Clothing','Accessories','Documents','Keys','Wallet','Bag','Pet','Other'];
const TYPES = [{ v:'', label:'All' }, { v:'lost', label:'🔴 Lost' }, { v:'found', label:'🟢 Found' }];
const STATUSES = [
  { v:'', label:'Any Status' }, { v:'open', label:'Open' },
  { v:'claimed', label:'Claimed' }, { v:'resolved', label:'Resolved' },
];
const SORTS = [
  { v:'-createdAt', label:'Newest first' }, { v:'createdAt', label:'Oldest first' },
  { v:'-date', label:'Date (recent)' },     { v:'title', label:'A – Z' },
];

export default function ItemList() {
  const [sp, setSp] = useSearchParams();
  const { user } = useAuth();

  const [items, setItems]           = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [loading, setLoading]       = useState(true);
  const [view, setView]             = useState('grid');
  const [searchRaw, setSearchRaw]   = useState(sp.get('search') || '');
  const search = useDebounce(searchRaw, 380);

  const [filters, setFilters] = useState({
    type: sp.get('type') || '', category: sp.get('category') || '',
    status: sp.get('status') || '', sort: '-createdAt', page: 1,
  });

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const params = { ...filters, limit: 12 };
      if (search)           params.search   = search;
      if (!params.type)     delete params.type;
      if (!params.category) delete params.category;
      if (!params.status)   delete params.status;
      const res = await itemsAPI.getAll(params);
      setItems(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [filters, search]);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  const setFilter = (k, v) => {
    setFilters(p => ({ ...p, [k]: v, page: 1 }));
    if (k !== 'sort') setSp(p => { v ? p.set(k, v) : p.delete(k); return p; });
  };

  const clearAll = () => {
    setFilters({ type:'', category:'', status:'', sort:'-createdAt', page:1 });
    setSearchRaw(''); setSp({});
  };

  const chips = [
    filters.type     && { k:'type',     label: filters.type },
    filters.category && { k:'category', label: filters.category },
    filters.status   && { k:'status',   label: filters.status },
    searchRaw        && { k:'search',   label: `"${searchRaw}"` },
  ].filter(Boolean);

  const buildPages = () => {
    const total = pagination.pages, cur = filters.page, pages = [];
    if (total <= 7) { for (let i=1;i<=total;i++) pages.push(i); }
    else {
      pages.push(1);
      if (cur > 3) pages.push('…');
      for (let i=Math.max(2,cur-1);i<=Math.min(total-1,cur+1);i++) pages.push(i);
      if (cur < total-2) pages.push('…');
      pages.push(total);
    }
    return pages;
  };

  return (
    <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }} className="page">
      {/* Header */}
      <div className="flex items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-brand-400 text-xs font-mono uppercase tracking-widest mb-2">Community board</p>
          <h1 className="font-display text-4xl font-bold text-[var(--text-1)]">Browse Items</h1>
          <p className="text-[var(--text-3)] mt-1 text-sm">
            {loading ? 'Searching…' : `${pagination.total.toLocaleString()} items reported`}
          </p>
        </div>
        {user && (
          <Link to="/report" className="btn-md btn-brand hidden sm:flex flex-shrink-0">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4"/></svg>
            Report Item
          </Link>
        )}
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-3)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
        </svg>
        <input value={searchRaw} onChange={e => { setSearchRaw(e.target.value); setFilters(p=>({...p,page:1})); }}
          placeholder="Search title, description, or location…" className="field-input pl-11 py-3.5 text-sm" />
        <AnimatePresence>
          {searchRaw && (
            <motion.button initial={{opacity:0,scale:0.8}} animate={{opacity:1,scale:1}} exit={{opacity:0,scale:0.8}}
              onClick={() => setSearchRaw('')}
              className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-[var(--bg-raised)] border border-[var(--border-md)] flex items-center justify-center text-[var(--text-3)] hover:text-[var(--text-1)] transition-colors text-xs">
              ✕
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2.5 items-center mb-4">
        <div className="flex gap-1.5">
          {TYPES.map(t => (
            <button key={t.v} onClick={() => setFilter('type', t.v)}
              className={`pill text-xs ${filters.type === t.v ? 'pill-active' : ''}`}>{t.label}</button>
          ))}
        </div>
        <div className="h-4 w-px bg-[var(--border)] hidden sm:block" />
        <select value={filters.category} onChange={e => setFilter('category', e.target.value)}
          className="field-input w-auto py-2 text-xs cursor-pointer">
          <option value="">All Categories</option>
          {CATS.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={filters.status} onChange={e => setFilter('status', e.target.value)}
          className="field-input w-auto py-2 text-xs cursor-pointer">
          {STATUSES.map(s => <option key={s.v} value={s.v}>{s.label}</option>)}
        </select>

        <div className="flex items-center gap-2 ml-auto">
          <select value={filters.sort} onChange={e => setFilter('sort', e.target.value)}
            className="field-input w-auto py-2 text-xs cursor-pointer">
            {SORTS.map(s => <option key={s.v} value={s.v}>{s.label}</option>)}
          </select>
          {/* Grid / List toggle */}
          <div className="flex gap-1 bg-[var(--bg-raised)] border border-[var(--border)] rounded-xl p-1">
            <button onClick={() => setView('grid')}
              className={`p-1.5 rounded-lg transition-all ${view==='grid' ? 'bg-brand-500 text-white' : 'text-[var(--text-3)] hover:text-[var(--text-1)]'}`}>
              <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor">
                <rect x="0" y="0" width="6.5" height="6.5" rx="1.5"/><rect x="9.5" y="0" width="6.5" height="6.5" rx="1.5"/>
                <rect x="0" y="9.5" width="6.5" height="6.5" rx="1.5"/><rect x="9.5" y="9.5" width="6.5" height="6.5" rx="1.5"/>
              </svg>
            </button>
            <button onClick={() => setView('list')}
              className={`p-1.5 rounded-lg transition-all ${view==='list' ? 'bg-brand-500 text-white' : 'text-[var(--text-3)] hover:text-[var(--text-1)]'}`}>
              <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8">
                <line x1="0" y1="3" x2="16" y2="3"/><line x1="0" y1="8" x2="16" y2="8"/><line x1="0" y1="13" x2="16" y2="13"/>
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Active chips */}
      <AnimatePresence>
        {chips.length > 0 && (
          <motion.div initial={{opacity:0,y:-6}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-6}} className="flex flex-wrap gap-2 mb-6">
            {chips.map(chip => (
              <motion.span key={chip.k} initial={{opacity:0,scale:0.9}} animate={{opacity:1,scale:1}} exit={{opacity:0,scale:0.9}}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-brand-500/10 border border-brand-500/25 rounded-full text-xs text-brand-400">
                {chip.label}
                <button onClick={() => chip.k==='search' ? setSearchRaw('') : setFilter(chip.k,'')}
                  className="hover:text-white transition-colors">×</button>
              </motion.span>
            ))}
            <button onClick={clearAll} className="text-xs text-[var(--text-3)] hover:text-danger-400 transition-colors px-1">Clear all</button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Results */}
      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div key="sk" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}>
            {view === 'grid'
              ? <CardGridSkeleton count={12} />
              : <div className="space-y-3">{Array.from({length:6}).map((_,i)=><div key={i} className="skeleton h-20 rounded-2xl"/>)}</div>
            }
          </motion.div>
        ) : items.length > 0 ? (
          <motion.div key={`view-${view}`} initial={{opacity:0}} animate={{opacity:1}}>
            {view === 'grid' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {items.map((item, i) => <ItemCard key={item._id} item={item} index={i} />)}
              </div>
            ) : (
              <div className="space-y-2.5">
                {items.map((item, i) => <ItemRow key={item._id} item={item} index={i} />)}
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div key="empty" initial={{opacity:0}} animate={{opacity:1}}>
            <EmptyState
              icon={chips.length > 0 ? '🎯' : '📭'}
              title={chips.length > 0 ? 'No matches found' : 'No items yet'}
              description={chips.length > 0 ? 'Try different search terms or remove filters.' : 'Be the first to report a lost or found item.'}
              action={chips.length > 0 ? clearAll : undefined}
              actionLabel={chips.length > 0 ? 'Clear all filters' : undefined}
              actionTo={chips.length === 0 ? '/report' : undefined}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pagination */}
      {pagination.pages > 1 && !loading && (
        <motion.div initial={{opacity:0}} animate={{opacity:1}} className="flex items-center justify-center gap-2 mt-12">
          <button onClick={() => setFilters(p=>({...p,page:p.page-1}))} disabled={filters.page<=1}
            className="btn-md btn-surface disabled:opacity-30">← Prev</button>
          <div className="flex gap-1.5">
            {buildPages().map((pg, i) =>
              pg === '…'
                ? <span key={`e${i}`} className="w-10 h-10 flex items-center justify-center text-[var(--text-3)] text-sm">…</span>
                : <button key={pg} onClick={() => setFilters(p=>({...p,page:pg}))}
                    className={`w-10 h-10 rounded-xl text-sm font-medium transition-all ${filters.page===pg ? 'bg-brand-500 text-white shadow-glow-sm' : 'btn-surface'}`}>
                    {pg}
                  </button>
            )}
          </div>
          <button onClick={() => setFilters(p=>({...p,page:p.page+1}))} disabled={filters.page>=pagination.pages}
            className="btn-md btn-surface disabled:opacity-30">Next →</button>
        </motion.div>
      )}
    </motion.div>
  );
}

function ItemRow({ item, index }) {
  const imageUrl = item.image ? `http://localhost:5000${item.image}` : null;
  return (
    <motion.div initial={{opacity:0,y:8}} animate={{opacity:1,y:0}}
      transition={{delay:index*0.03, duration:0.35, ease:[0.16,1,0.3,1]}}>
      <Link to={`/items/${item._id}`}
        className="card flex items-center gap-4 p-4 hover:border-[var(--border-md)] transition-all duration-200 group">
        <div className="w-14 h-14 rounded-xl overflow-hidden bg-[var(--bg-raised)] flex-shrink-0">
          {imageUrl
            ? <img src={imageUrl} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"/>
            : <div className="w-full h-full flex items-center justify-center text-xl opacity-20">📦</div>
          }
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <StatusBadge status={item.type} />
            <StatusBadge status={item.status} />
            <span className="text-2xs text-[var(--text-3)] hidden sm:inline">{item.category}</span>
          </div>
          <h3 className="font-semibold text-[var(--text-1)] truncate group-hover:text-brand-400 transition-colors">{item.title}</h3>
          <p className="text-xs text-[var(--text-3)] truncate mt-0.5">{item.description}</p>
        </div>
        <div className="text-right flex-shrink-0 hidden md:block">
          <p className="text-xs text-[var(--text-3)]">{item.location?.name || '—'}</p>
          <p className="text-2xs text-[var(--text-3)] mt-0.5">{format(new Date(item.date), 'MMM d, yyyy')}</p>
        </div>
        <svg className="w-4 h-4 text-[var(--text-3)] group-hover:text-brand-400 group-hover:translate-x-0.5 transition-all flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/>
        </svg>
      </Link>
    </motion.div>
  );
}
