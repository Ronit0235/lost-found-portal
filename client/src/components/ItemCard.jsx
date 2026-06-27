import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { format } from 'date-fns';

const CAT_ICON = {
  Electronics:'📱', Clothing:'👕', Accessories:'💍', Documents:'📄',
  Keys:'🔑', Wallet:'👛', Bag:'👜', Pet:'🐾', Other:'📦',
};
const CAT_COLOR = {
  Electronics:'from-blue-500/20 to-blue-600/5',
  Clothing:'from-purple-500/20 to-purple-600/5',
  Accessories:'from-yellow-500/20 to-yellow-600/5',
  Documents:'from-sky-500/20 to-sky-600/5',
  Keys:'from-amber-500/20 to-amber-600/5',
  Wallet:'from-green-500/20 to-green-600/5',
  Bag:'from-rose-500/20 to-rose-600/5',
  Pet:'from-orange-500/20 to-orange-600/5',
  Other:'from-surface-600/30 to-surface-700/5',
};

export default function ItemCard({ item, index = 0 }) {
  const imageUrl = item.image ? `http://localhost:5000${item.image}` : null;
  const gradient = CAT_COLOR[item.category] || CAT_COLOR.Other;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.05, ease: [0.22, 1, 0.36, 1] }}
    >
      <Link
        to={`/items/${item._id}`}
        className="group block card hover:border-[var(--border-md)] transition-all duration-300 hover:shadow-card-hover hover:-translate-y-1"
      >
        {/* Image / Placeholder */}
        <div className={`relative h-48 overflow-hidden bg-gradient-to-br ${gradient}`}>
          {imageUrl ? (
            <>
              <img
                src={imageUrl}
                alt={item.title}
                className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
            </>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2">
              <span className="text-5xl filter drop-shadow-lg group-hover:scale-110 transition-transform duration-300">
                {CAT_ICON[item.category] || '📦'}
              </span>
              <span className="text-xs text-[var(--text-3)] font-mono">{item.category}</span>
            </div>
          )}

          {/* Type + Status badges */}
          <div className="absolute top-3 left-3 flex gap-1.5">
            <span className={item.type === 'lost' ? 'badge badge-lost' : 'badge badge-found'}>
              <span className={`w-1.5 h-1.5 rounded-full ${item.type === 'lost' ? 'bg-danger-400' : 'bg-success-400'}`} />
              {item.type === 'lost' ? 'Lost' : 'Found'}
            </span>
          </div>
          <div className="absolute top-3 right-3">
            <span className={`badge badge-${item.status}`}>
              {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
            </span>
          </div>

          {/* Category bottom-right on image */}
          {imageUrl && (
            <div className="absolute bottom-3 right-3 w-8 h-8 rounded-lg bg-black/40 backdrop-blur-sm flex items-center justify-center text-lg">
              {CAT_ICON[item.category] || '📦'}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="p-4 space-y-3">
          <div>
            <h3 className="font-display font-semibold text-[var(--text-1)] text-base leading-snug line-clamp-1 group-hover:text-brand-300 transition-colors duration-200">
              {item.title}
            </h3>
            <p className="text-xs text-[var(--text-3)] line-clamp-2 mt-1 leading-relaxed">
              {item.description}
            </p>
          </div>

          {/* Meta row */}
          <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]">
            <div className="flex items-center gap-1 text-xs text-[var(--text-3)]">
              <svg className="w-3 h-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0zM15 11a3 3 0 11-6 0 3 3 0 016 0z"/>
              </svg>
              <span className="truncate max-w-[100px]">{item.location?.name || 'No location'}</span>
            </div>
            <span className="text-xs text-[var(--text-3)] font-mono">
              {format(new Date(item.date), 'MMM d')}
            </span>
          </div>

          {/* Poster */}
          {item.postedBy && (
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-md bg-brand-500/20 flex items-center justify-center flex-shrink-0">
                <span className="text-brand-400 font-bold" style={{ fontSize: '9px' }}>
                  {item.postedBy.name?.charAt(0).toUpperCase()}
                </span>
              </div>
              <span className="text-xs text-[var(--text-3)] truncate">{item.postedBy.name}</span>
            </div>
          )}
        </div>
      </Link>
    </motion.div>
  );
}
