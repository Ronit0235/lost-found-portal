import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { itemsAPI } from '../../services/api';
import StatusBadge from './StatusBadge';

export default function MatchesPanel({ itemId, itemType }) {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen]       = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    itemsAPI.getMatches(itemId)
      .then(r => setMatches(r.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [open, itemId]);

  return (
    <div className="card overflow-hidden">
      {/* Header toggle */}
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-[rgba(255,255,255,0.02)] transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="text-xl">🤖</span>
          <div className="text-left">
            <p className="font-semibold text-[var(--text-1)] text-sm">Smart Matches</p>
            <p className="text-xs text-[var(--text-3)]">
              AI-suggested {itemType === 'lost' ? 'found' : 'lost'} items that may match
            </p>
          </div>
        </div>
        <svg
          className={`w-4 h-4 text-[var(--text-3)] transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          fill="none" stroke="currentColor" viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7"/>
        </svg>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden border-t border-[var(--border)]"
          >
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="w-6 h-6 border-2 border-[var(--border-md)] border-t-brand-500 rounded-full animate-spin" />
              </div>
            ) : matches.length === 0 ? (
              <div className="py-8 px-5 text-center">
                <p className="text-3xl mb-2">🔍</p>
                <p className="text-sm text-[var(--text-2)] font-medium">No strong matches found yet</p>
                <p className="text-xs text-[var(--text-3)] mt-1">
                  As more items are reported, matches will appear here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {matches.map(({ item, score, reasons }) => (
                  <Link
                    key={item._id}
                    to={`/items/${item._id}`}
                    className="flex items-center gap-4 px-5 py-4 hover:bg-[rgba(255,255,255,0.02)] transition-colors group"
                  >
                    {/* Image */}
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-[var(--bg-raised)] flex-shrink-0">
                      {item.image ? (
                        <img src={`http://localhost:5000${item.image}`} alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xl opacity-25">📦</div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <StatusBadge status={item.type} />
                        <span className="text-2xs text-[var(--text-3)]">{item.category}</span>
                      </div>
                      <p className="text-sm font-medium text-[var(--text-1)] truncate group-hover:text-brand-400 transition-colors">
                        {item.title}
                      </p>
                      {reasons.length > 0 && (
                        <p className="text-2xs text-[var(--text-3)] mt-0.5 truncate">
                          ✓ {reasons[0]}{reasons.length > 1 ? ` +${reasons.length - 1} more` : ''}
                        </p>
                      )}
                    </div>

                    {/* Score badge */}
                    <div className="flex-shrink-0 text-right">
                      <div className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold ${
                        score >= 60 ? 'bg-success-500/15 text-success-400 border border-success-500/25' :
                        score >= 35 ? 'bg-brand-500/15 text-brand-400 border border-brand-500/25' :
                                      'bg-[var(--bg-raised)] text-[var(--text-3)] border border-[var(--border)]'
                      }`}>
                        {score}% match
                      </div>
                      <p className="text-2xs text-[var(--text-3)] mt-1">
                        {item.location?.name?.slice(0, 16) || '—'}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
