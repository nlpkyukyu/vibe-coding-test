import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export default function NewSession() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [chapterCount, setChapterCount] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    const chapters = parseInt(chapterCount, 10);
    if (!title.trim() || !author.trim() || !Number.isInteger(chapters) || chapters < 1) {
      setError('Please enter a title, author, and a valid number of chapters (at least 1).');
      return;
    }
    setLoading(true);
    const { data: session, error: insertError } = await supabase
      .from('reading_sessions')
      .insert({
        owner_id: user.id,
        title: title.trim(),
        author: author.trim(),
        chapter_count: chapters,
      })
      .select('id')
      .single();

    if (insertError) {
      setError(insertError.message);
      setLoading(false);
      return;
    }

    await supabase.from('session_members').insert({
      session_id: session.id,
      user_id: user.id,
    });
    await supabase.from('member_progress').insert({
      session_id: session.id,
      user_id: user.id,
      chapters_completed: 0,
    });
    setLoading(false);
    navigate(`/sessions/${session.id}`, { replace: true });
  }

  return (
    <main className="page form-page">
      <header className="page-header">
        <h1>New reading session</h1>
        <p className="tagline">One book per session. Others can join and track progress.</p>
      </header>
      <form onSubmit={handleSubmit} className="card form-card">
        {error && <p className="form-error" role="alert">{error}</p>}
        <label>
          <span>Book title</span>
          <input
            type="text"
            placeholder="e.g. The Great Gatsby"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            disabled={loading}
          />
        </label>
        <label>
          <span>Author</span>
          <input
            type="text"
            placeholder="e.g. F. Scott Fitzgerald"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            required
            disabled={loading}
          />
        </label>
        <label>
          <span>Number of chapters</span>
          <input
            type="number"
            min={1}
            placeholder="e.g. 9"
            value={chapterCount}
            onChange={(e) => setChapterCount(e.target.value)}
            required
            disabled={loading}
          />
        </label>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Creating…' : 'Create session'}
          </button>
        </div>
      </form>
    </main>
  );
}
