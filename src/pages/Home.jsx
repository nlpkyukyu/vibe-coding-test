import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import SessionCard from '../components/SessionCard';

export default function Home() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [memberSessionIds, setMemberSessionIds] = useState(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const { data: sessionsData } = await supabase
        .from('reading_sessions')
        .select('id, title, author, chapter_count, owner_id, created_at, profiles:owner_id(display_name)')
        .order('created_at', { ascending: false });
      setSessions(sessionsData ?? []);

      if (user?.id) {
        const { data: membersData } = await supabase
          .from('session_members')
          .select('session_id')
          .eq('user_id', user.id);
        setMemberSessionIds(new Set((membersData ?? []).map((m) => m.session_id)));
      }
      setLoading(false);
    }
    load();
  }, [user?.id]);

  async function handleJoin(sessionId) {
    if (!user) return;
    await supabase.from('session_members').insert({ session_id: sessionId, user_id: user.id });
    setMemberSessionIds((prev) => new Set([...prev, sessionId]));
  }

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" aria-hidden="true" />
        <p>Loading sessions…</p>
      </div>
    );
  }

  return (
    <main className="page home-page">
      <header className="page-header">
        <h1>Books & Friends</h1>
        <p className="tagline">Read together, share progress, discuss.</p>
        <div className="page-actions">
          <Link to="/sessions/new" className="btn btn-primary">
            New reading session
          </Link>
        </div>
      </header>

      <section className="sessions-section">
        <h2>Sessions</h2>
        {sessions.length === 0 ? (
          <p className="empty-state">No reading sessions yet. Create one to get started.</p>
        ) : (
          <ul className="session-list">
            {sessions.map((s) => (
              <li key={s.id}>
                <SessionCard
                  session={s}
                  isMember={memberSessionIds.has(s.id)}
                  onJoin={() => handleJoin(s.id)}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
