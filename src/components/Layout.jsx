import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function Layout({ children }) {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();

  function handleSignOut() {
    signOut();
    navigate('/login', { replace: true });
  }

  return (
    <div className="layout">
      <header className="app-header">
        <Link to="/" className="app-logo">Books & Friends</Link>
        <nav className="app-nav">
          {user ? (
            <>
              <Link to="/">Sessions</Link>
              <Link to="/sessions/new">New session</Link>
              <Link to="/profile" className="nav-profile-link" title="Profile">
                <span className="avatar avatar--nav" aria-hidden="true">
                  {profile?.avatar_url ? (
                    <img src={profile.avatar_url} alt="" />
                  ) : (
                    <span className="avatar-placeholder">{profile?.display_name?.charAt(0)?.toUpperCase() || user.email?.charAt(0)?.toUpperCase() || '?'}</span>
                  )}
                </span>
                <span className="nav-user">{profile?.display_name || user.email}</span>
              </Link>
              <button type="button" className="btn btn-ghost" onClick={handleSignOut}>
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link to="/login">Sign in</Link>
              <Link to="/register">Sign up</Link>
            </>
          )}
        </nav>
      </header>
      <div className="layout-main">{children}</div>
    </div>
  );
}
