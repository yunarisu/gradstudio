const tones = {
  SCHEDULED: 'status-success',
  COMPLETED: 'status-success',
  ACCEPTED: 'status-success',
  DECLINED: 'status-declined',
};

export function StatusBadge({ status, labels, announce = false }) {
  return (
    <span className={`status-badge ${tones[status] ?? ''}`} role={announce ? 'status' : undefined}>
      {labels[status] ?? status}
    </span>
  );
}
