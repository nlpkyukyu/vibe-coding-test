import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import ProgressBar from '../components/ProgressBar';
import Discussion from '../components/Discussion';

const EMOJI_SET = ['👍', '❤️', '😂', '😮', '😢', '🔥'];

export default function SessionDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [session, setSession] = useState(null);
  const [members, setMembers] = useState([]);
  const [progress, setProgress] = useState([]);
  const [isMember, setIsMember] = useState(false);
  const [myChapters, setMyChapters] = useState(0);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [inviteCopied, setInviteCopied] = useState(false);

  useEffect(() => {
    async function load() {
      const { data: sessionData, error: sessionError } = await supabase
        .from('reading_sessions')
        .select('id, title, author, chapter_count, owner_id, created_at, profiles:owner_id(display_name, avatar_url)')
        .eq('id', id)
        .single();

      if (sessionError || !sessionData) {
        setSession(null);
        setLoading(false);
        return;
      }
      setSession(sessionData);

      const { data: membersData } = await supabase
        .from('session_members')
        .select('user_id, profiles:user_id(display_name, avatar_url)')
        .eq('session_id', id);
      setMembers(membersData ?? []);

      const { data: progressData } = await supabase
        .from('member_progress')
        .select('user_id, chapters_completed, profiles:user_id(display_name, avatar_url)')
        .eq('session_id', id);
      setProgress(progressData ?? []);

      if (user) {
        const isIn = (membersData ?? []).some((m) => m.user_id === user.id);
        setIsMember(isIn);
        const myProgress = (progressData ?? []).find((p) => p.user_id === user.id);
        setMyChapters(myProgress?.chapters_completed ?? 0);
      }
      setLoading(false);
    }
    load();
  }, [id, user?.id]);

  async function handleJoin() {
    if (!user || !session) return;
    setJoining(true);
    await supabase.from('session_members').insert({ session_id: id, user_id: user.id });
    await supabase.from('member_progress').insert({
      session_id: id,
      user_id: user.id,
      chapters_completed: 0,
    });
    setIsMember(true);
    setMembers((prev) => [...prev, { user_id: user.id, profiles: { display_name: user.user_metadata?.display_name || 'You', avatar_url: profile?.avatar_url } }]);
    setProgress((prev) => [...prev, { user_id: user.id, chapters_completed: 0, profiles: { display_name: user.user_metadata?.display_name || 'You', avatar_url: profile?.avatar_url } }]);
    setMyChapters(0);
    setJoining(false);
  }

  function handleInviteCopy() {
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
      setInviteCopied(true);
      setTimeout(() => setInviteCopied(false), 2000);
    });
  }

  async function handleProgressChange(value) {
    if (!user || !session || !isMember) return;
    const num = Math.max(0, Math.min(session.chapter_count, parseInt(value, 10) || 0));
    await supabase
      .from('member_progress')
      .upsert(
        { session_id: id, user_id: user.id, chapters_completed: num, updated_at: new Date().toISOString() },
        { onConflict: 'session_id,user_id' }
      );
    setMyChapters(num);
    setProgress((prev) => prev.map((p) => (p.user_id === user.id ? { ...p, chapters_completed: num } : p)));
  }

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" aria-hidden="true" />
        <p>Loading session…</p>
      </div>
    );
  }

  if (!session) {
    return (
      <main className="page">
        <p>Session not found.</p>
        <button type="button" className="btn btn-secondary" onClick={() => navigate('/')}>
          Back to sessions
        </button>
      </main>
    );
  }

  const ownerName = session.profiles?.display_name ?? 'Someone';

  return (
    <main className="page session-detail-page">
      <header className="session-detail-header">
        <div className="session-detail-title-block">
          <h1>{session.title}</h1>
          <p className="session-meta">{session.author} · {session.chapter_count} chapters · by {ownerName}</p>
        </div>
        <div className="session-detail-header-actions">
          {isMember && (
            <button type="button" className="btn btn-secondary" onClick={handleInviteCopy} title="Copy link so others can open and join">
              {inviteCopied ? 'Link copied!' : 'Invite / Share link'}
            </button>
          )}
          {!isMember && user && (
            <button type="button" className="btn btn-primary" onClick={handleJoin} disabled={joining}>
              {joining ? 'Joining…' : 'Join session'}
            </button>
          )}
        </div>
      </header>

      {isMember && (
        <>
          <section className="progress-section card">
            <h2>Your progress</h2>
            <div className="progress-control">
              <ProgressBar current={myChapters} total={session.chapter_count} />
              <div className="progress-input-row">
                <label>
                  <span className="sr-only">Chapters completed</span>
                  <input
                    type="number"
                    min={0}
                    max={session.chapter_count}
                    value={myChapters}
                    onChange={(e) => handleProgressChange(e.target.value)}
                  />
                </label>
                <span className="progress-label">/ {session.chapter_count} chapters</span>
              </div>
            </div>
          </section>

          <section className="members-progress-section card">
            <h2>Members</h2>
            <ul className="members-progress-list">
              {progress.map((p) => (
                <li key={p.user_id} className="member-progress-item">
                  <span className="avatar avatar--sm" aria-hidden="true">
                    {p.profiles?.avatar_url ? (
                      <img src={p.profiles.avatar_url} alt="" />
                    ) : (
                      <span className="avatar-placeholder">{p.profiles?.display_name?.charAt(0)?.toUpperCase() ?? '?'}</span>
                    )}
                  </span>
                  <span className="member-name">{p.profiles?.display_name ?? 'Someone'}</span>
                  <ProgressBar current={p.chapters_completed} total={session.chapter_count} small />
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      {isMember && (
        <Discussion
          sessionId={id}
          currentUserId={user?.id}
          emojiSet={EMOJI_SET}
        />
      )}
    </main>
  );
}
