import { useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

const AVATAR_BUCKET = 'avatars';
const MAX_SIZE_BYTES = 2 * 1024 * 1024; // 2MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

function getExtension(mimeType) {
  const map = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };
  return map[mimeType] || 'jpg';
}

export default function Profile() {
  const { user, profile, refreshProfile } = useAuth();
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);

  async function handleAvatarChange(e) {
    const file = e.target.files?.[0];
    if (!file || !user?.id) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Please choose a JPEG, PNG, WebP, or GIF image.');
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setError('Image must be 2 MB or smaller.');
      return;
    }

    setError(null);
    setUploading(true);

    const ext = getExtension(file.type);
    const path = `${user.id}/avatar.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from(AVATAR_BUCKET)
      .upload(path, file, { upsert: true });

    if (uploadError) {
      setError(uploadError.message || 'Upload failed.');
      setUploading(false);
      return;
    }

    const { data: urlData } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path);
    const avatarUrl = urlData?.publicUrl ?? null;

    const { error: updateError } = await supabase
      .from('profiles')
      .update({ avatar_url: avatarUrl, updated_at: new Date().toISOString() })
      .eq('id', user.id);

    if (updateError) {
      setError(updateError.message || 'Failed to update profile.');
      setUploading(false);
      return;
    }

    await refreshProfile();
    setUploading(false);
    e.target.value = '';
  }

  if (!user) return null;

  return (
    <main className="page">
      <div className="page-header">
        <h1>Profile</h1>
        <p className="tagline">Update your avatar</p>
      </div>

      <section className="card profile-card">
        <div className="profile-avatar-block">
          <div className="avatar avatar--large" aria-hidden="true">
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt="" />
            ) : (
              <span className="avatar-placeholder">{profile?.display_name?.charAt(0)?.toUpperCase() || user.email?.charAt(0)?.toUpperCase() || '?'}</span>
            )}
          </div>
          <div className="profile-avatar-actions">
            <input
              ref={fileInputRef}
              type="file"
              accept={ALLOWED_TYPES.join(',')}
              onChange={handleAvatarChange}
              disabled={uploading}
              className="sr-only"
              id="avatar-upload"
              aria-label="Upload avatar image"
            />
            <label htmlFor="avatar-upload" className="btn btn-secondary profile-upload-label">
              {uploading ? 'Uploading…' : 'Change avatar'}
            </label>
            <p className="profile-avatar-hint">JPEG, PNG, WebP or GIF. Max 2 MB.</p>
          </div>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <p className="profile-display-name">
          <strong>Display name:</strong> {profile?.display_name || user.email || '—'}
        </p>
      </section>
    </main>
  );
}
