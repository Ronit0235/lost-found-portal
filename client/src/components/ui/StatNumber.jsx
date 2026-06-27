import { useRef } from 'react';
import { useInView } from 'framer-motion';
import { useCountUp } from '../../hooks/useCountUp';

export default function StatNumber({ value, suffix = '', label, color = 'text-[var(--text-1)]' }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const { count } = useCountUp(value, 1400, inView);

  return (
    <div ref={ref} className="stat-card text-center items-center">
      <p className={`font-display text-3xl font-bold ${color}`}>
        {count.toLocaleString()}{suffix}
      </p>
      <p className="text-[var(--text-3)] text-xs mt-0.5">{label}</p>
    </div>
  );
}
