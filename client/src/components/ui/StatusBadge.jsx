const cfg = {
  lost:     { label: 'Lost',     cls: 'badge-lost',     dot: 'bg-danger-400'  },
  found:    { label: 'Found',    cls: 'badge-found',    dot: 'bg-success-400' },
  open:     { label: 'Open',     cls: 'badge-open',     dot: 'bg-info-400'    },
  claimed:  { label: 'Claimed',  cls: 'badge-claimed',  dot: 'bg-warning-400' },
  resolved: { label: 'Resolved', cls: 'badge-resolved', dot: 'bg-surface-500' },
  pending:  { label: 'Pending',  cls: 'badge-pending',  dot: 'bg-warning-400' },
  approved: { label: 'Approved', cls: 'badge-approved', dot: 'bg-success-400' },
  rejected: { label: 'Rejected', cls: 'badge-rejected', dot: 'bg-danger-400'  },
};

export default function StatusBadge({ status }) {
  const { label, cls, dot } = cfg[status] || cfg.open;
  return (
    <span className={cls}>
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
}
