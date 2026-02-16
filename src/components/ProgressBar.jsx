export default function ProgressBar({ current, total, small }) {
  const pct = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;
  return (
    <div className={`progress-bar ${small ? 'progress-bar--small' : ''}`} role="progressbar" aria-valuenow={current} aria-valuemin={0} aria-valuemax={total} aria-label={`${current} of ${total} chapters`}>
      <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
      <span className="progress-bar-text">{current} / {total}</span>
    </div>
  );
}
