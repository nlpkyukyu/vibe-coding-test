import { Link } from 'react-router-dom';

export default function SessionCard({ session, isMember, onJoin }) {
  const displayName = session.profiles?.display_name ?? 'Someone';
  const ownerLabel = session.owner_id ? `by ${displayName}` : '';

  return (
    <article className="session-card">
      <div className="session-card-main">
        <Link to={`/sessions/${session.id}`} className="session-card-link">
          <h3 className="session-card-title">{session.title}</h3>
          <p className="session-card-meta">
            {session.author} · {session.chapter_count} chapters {ownerLabel && `· ${ownerLabel}`}
          </p>
        </Link>
        <div className="session-card-actions">
          {isMember ? (
            <Link to={`/sessions/${session.id}`} className="btn btn-secondary">
              Open
            </Link>
          ) : (
            <button type="button" className="btn btn-primary" onClick={onJoin}>
              Join
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
