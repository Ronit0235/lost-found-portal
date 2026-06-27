import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

export default function NotFound() {
  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="text-center max-w-md"
      >
        {/* Glowing 404 */}
        <div className="relative mb-8">
          <div className="absolute inset-0 bg-brand-500/15 rounded-full blur-3xl" />
          <p className="relative font-display text-[8rem] sm:text-[10rem] font-bold leading-none text-transparent bg-clip-text bg-gradient-to-b from-brand-400 to-brand-600 select-none">
            404
          </p>
        </div>

        <h1 className="font-display text-3xl font-bold text-[var(--text-1)] mb-3">
          Page Not Found
        </h1>
        <p className="text-[var(--text-3)] mb-8 leading-relaxed">
          The page you're looking for doesn't exist, or it may have been moved.
          Let's get you back on track.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link to="/" className="btn-lg btn-brand">
            ← Back to Home
          </Link>
          <Link to="/items" className="btn-lg btn-surface">
            Browse Items
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
