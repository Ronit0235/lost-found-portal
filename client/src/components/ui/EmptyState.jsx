import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';

export default function EmptyState({
  icon = '🔍',
  title = 'Nothing here yet',
  description = '',
  action,
  actionLabel,
  actionTo,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col items-center justify-center py-20 px-6 text-center"
    >
      {/* Floating icon */}
      <div className="relative mb-6">
        <div className="absolute inset-0 bg-brand-500/10 rounded-full blur-2xl scale-150" />
        <div className="relative w-20 h-20 bg-[var(--bg-raised)] border border-[var(--border-md)] rounded-3xl flex items-center justify-center text-4xl animate-float shadow-inner-glow">
          {icon}
        </div>
      </div>

      <h3 className="font-display text-xl font-semibold text-[var(--text-1)] mb-2">
        {title}
      </h3>

      {description && (
        <p className="text-[var(--text-3)] text-sm max-w-xs leading-relaxed mb-6">
          {description}
        </p>
      )}

      {(action || actionTo) && (
        <div>
          {actionTo ? (
            <Link to={actionTo} className="btn-md btn-brand">
              {actionLabel}
            </Link>
          ) : (
            <button onClick={action} className="btn-md btn-surface">
              {actionLabel}
            </button>
          )}
        </div>
      )}
    </motion.div>
  );
}
