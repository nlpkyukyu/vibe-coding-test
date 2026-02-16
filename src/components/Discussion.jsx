import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export default function Discussion({ sessionId, currentUserId, emojiSet }) {
  const [comments, setComments] = useState([]);
  const [reactions, setReactions] = useState([]);
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    async function load() {
      const { data: commentsData } = await supabase
        .from('comments')
        .select('id, session_id, user_id, body, created_at, profiles:user_id(display_name, avatar_url)')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: true });
      setComments(commentsData ?? []);

      const commentIds = (commentsData ?? []).map((c) => c.id);
      const { data: reactionsData } = commentIds.length
        ? await supabase.from('reactions').select('id, comment_id, user_id, emoji').in('comment_id', commentIds)
        : { data: [] };
      setReactions(reactionsData ?? []);
      setLoading(false);
    }
    load();

    const channel = supabase
      .channel(`comments:${sessionId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'comments', filter: `session_id=eq.${sessionId}` }, () => load())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reactions' }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [sessionId]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!body.trim() || !currentUserId) return;
    setPosting(true);
    await supabase.from('comments').insert({ session_id: sessionId, user_id: currentUserId, body: body.trim() });
    setBody('');
    setPosting(false);
  }

  async function toggleReaction(commentId, emoji) {
    if (!currentUserId) return;
    const existing = reactions.find((r) => r.comment_id === commentId && r.user_id === currentUserId && r.emoji === emoji);
    if (existing) {
      await supabase.from('reactions').delete().eq('id', existing.id);
      setReactions((prev) => prev.filter((r) => r.id !== existing.id));
    } else {
      const { data } = await supabase.from('reactions').insert({ comment_id: commentId, user_id: currentUserId, emoji }).select('id, comment_id, user_id, emoji').single();
      if (data) setReactions((prev) => [...prev, data]);
    }
  }

  function getReactionCounts(commentId) {
    const byEmoji = {};
    reactions.filter((r) => r.comment_id === commentId).forEach((r) => {
      byEmoji[r.emoji] = (byEmoji[r.emoji] || 0) + 1;
    });
    return byEmoji;
  }

  function userHasReaction(commentId, emoji) {
    return reactions.some((r) => r.comment_id === commentId && r.user_id === currentUserId && r.emoji === emoji);
  }

  if (loading) {
    return (
      <section className="discussion-section card">
        <h2>Discussion</h2>
        <p>Loading…</p>
      </section>
    );
  }

  return (
    <section className="discussion-section card">
      <h2>Discussion</h2>
      <form onSubmit={handleSubmit} className="comment-form">
        <label>
          <span className="sr-only">Add a comment</span>
          <textarea
            placeholder="Add a comment…"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={2}
            disabled={posting}
          />
        </label>
        <button type="submit" className="btn btn-primary" disabled={posting || !body.trim()}>
          {posting ? 'Posting…' : 'Post'}
        </button>
      </form>
      <ul className="comment-list">
        {comments.map((c) => (
          <li key={c.id} className="comment">
            <div className="comment-header">
              <span className="avatar avatar--sm" aria-hidden="true">
                {c.profiles?.avatar_url ? (
                  <img src={c.profiles.avatar_url} alt="" />
                ) : (
                  <span className="avatar-placeholder">{c.profiles?.display_name?.charAt(0)?.toUpperCase() ?? '?'}</span>
                )}
              </span>
              <span className="comment-author">{c.profiles?.display_name ?? 'Someone'}</span>
              <span className="comment-date">{new Date(c.created_at).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })}</span>
            </div>
            <p className="comment-body">{c.body}</p>
            <div className="comment-reactions">
              {emojiSet.map((emoji) => {
                const count = getReactionCounts(c.id)[emoji] || 0;
                const active = userHasReaction(c.id, emoji);
                return (
                  <button
                    key={emoji}
                    type="button"
                    className={`reaction-btn ${active ? 'reaction-btn--active' : ''}`}
                    onClick={() => toggleReaction(c.id, emoji)}
                    title={emoji}
                    aria-pressed={active}
                  >
                    <span className="reaction-emoji">{emoji}</span>
                    {count > 0 && <span className="reaction-count">{count}</span>}
                  </button>
                );
              })}
            </div>
          </li>
        ))}
      </ul>
      {comments.length === 0 && <p className="empty-state">No comments yet. Start the discussion!</p>}
    </section>
  );
}
