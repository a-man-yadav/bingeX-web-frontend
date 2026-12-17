import { useEffect, useState } from 'react';
import { Camera, ImagePlus, Loader2, X } from 'lucide-react';
import api from '../utils/api';
import { useToast } from '../context/useToast';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_USERNAME = 15;
const MAX_BIO = 160;

const EditProfileModal = ({ user, onClose, onSaved }) => {
  const { showToast } = useToast();

  const [username, setUsername] = useState(user?.username || '');
  const [bio, setBio] = useState(user?.bio || '');

  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(user?.avatar?.url || '');
  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState(user?.banner?.url || '');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, saving]);

  useEffect(() => {
    return () => {
      if (avatarPreview && avatarPreview.startsWith('blob:')) URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

  useEffect(() => {
    return () => {
      if (bannerPreview && bannerPreview.startsWith('blob:')) URL.revokeObjectURL(bannerPreview);
    };
  }, [bannerPreview]);

  const validateAndPickFile = (file, type) => {
    if (!file) return;
    if (!ALLOWED_TYPES.has(file.type)) {
      setError('Only JPEG, PNG, and WEBP images are allowed.');
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setError('Image size cannot exceed 5 MB.');
      return;
    }

    setError('');
    const objectUrl = URL.createObjectURL(file);
    if (type === 'avatar') {
      setAvatarFile(file);
      setAvatarPreview(objectUrl);
    } else {
      setBannerFile(file);
      setBannerPreview(objectUrl);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanName = username.trim();
    const cleanBio = bio.trim();

    if (cleanName.length < 3 || cleanName.length > MAX_USERNAME) {
      setError('Username must be between 3 and 15 characters.');
      return;
    }
    if (cleanBio.length > MAX_BIO) {
      setError('Bio cannot exceed 160 characters.');
      return;
    }

    const formData = new FormData();
    formData.append('username', cleanName);
    formData.append('bio', cleanBio);
    if (avatarFile) formData.append('avatar', avatarFile);
    if (bannerFile) formData.append('banner', bannerFile);

    setSaving(true);
    setError('');
    try {
      const { data } = await api.patch('/user/profile', formData);
      showToast({ message: 'Profile updated successfully.' });
      await onSaved(data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-6 backdrop-blur-sm"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-profile-title"
        className="glass-panel max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <h2 id="edit-profile-title" className="text-xl font-bold text-dark-on-surface">
            Edit Profile
          </h2>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Close modal"
            className="glass-control inline-flex h-8 w-8 items-center justify-center rounded-full text-dark-on-surface-variant hover:text-dark-on-surface"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {/* Back Poster / Banner Picker */}
          <div>
            <span className="mb-2 block text-xs font-medium text-dark-on-surface-variant">
              Back Poster (JPEG, PNG, WEBP · max 5 MB)
            </span>
            <label className="group relative block h-32 w-full cursor-pointer overflow-hidden rounded-2xl border border-dark-outline-variant/40 bg-dark-surface-container-high">
              {bannerPreview ? (
                <img
                  src={bannerPreview}
                  alt="Banner preview"
                  className="h-full w-full object-cover transition group-hover:opacity-75"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(ellipse_at_top_left,_rgba(157,140,255,0.3),_transparent_60%)]" />
              )}
              <div className="absolute inset-0 flex items-center justify-center bg-black/35 opacity-80 transition group-hover:opacity-100">
                <span className="inline-flex items-center gap-2 rounded-full bg-black/70 px-3.5 py-1.5 text-xs font-medium text-white border border-white/15">
                  <ImagePlus className="h-4 w-4" />
                  Change Banner
                </span>
              </div>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => validateAndPickFile(e.target.files?.[0], 'banner')}
              />
            </label>
          </div>

          {/* Avatar Picker */}
          <div className="flex items-center gap-4">
            <label className="group relative h-20 w-20 shrink-0 cursor-pointer overflow-hidden rounded-full border-2 border-dark-outline-variant/60 bg-dark-surface-container-high">
              {avatarPreview ? (
                <img
                  src={avatarPreview}
                  alt="Avatar preview"
                  className="h-full w-full object-cover transition group-hover:opacity-75"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#9D8CFF] to-[#5E4CD1] text-lg font-bold text-white">
                  {(username || 'BX').slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 transition group-hover:opacity-100">
                <Camera className="h-5 w-5 text-white" />
              </div>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => validateAndPickFile(e.target.files?.[0], 'avatar')}
              />
            </label>
            <div className="text-xs text-dark-on-surface-variant">
              <p className="font-semibold text-dark-on-surface">Profile Picture</p>
              <p className="mt-0.5">Click the avatar to upload a square JPEG, PNG, or WEBP image (up to 5 MB).</p>
            </div>
          </div>

          {/* Username */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <label htmlFor="edit-username" className="font-medium text-dark-on-surface-variant">
                Name
              </label>
              <span className="font-mono text-dark-on-surface-variant">
                {username.length}/{MAX_USERNAME}
              </span>
            </div>
            <input
              id="edit-username"
              type="text"
              maxLength={MAX_USERNAME}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Your display name"
              className="w-full rounded-xl border border-dark-outline-variant/50 bg-dark-surface-container-high px-3.5 py-2.5 text-sm text-dark-on-surface outline-none transition focus:border-accent"
            />
          </div>

          {/* Bio */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <label htmlFor="edit-bio" className="font-medium text-dark-on-surface-variant">
                Bio
              </label>
              <span className="font-mono text-dark-on-surface-variant">
                {bio.length}/{MAX_BIO}
              </span>
            </div>
            <textarea
              id="edit-bio"
              rows={3}
              maxLength={MAX_BIO}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell others what genres, movies, or shows you're into..."
              className="w-full resize-none rounded-xl border border-dark-outline-variant/50 bg-dark-surface-container-high px-3.5 py-2.5 text-sm text-dark-on-surface outline-none transition focus:border-accent"
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="glass-control rounded-full px-5 py-2 text-xs sm:text-sm font-medium text-dark-on-surface transition hover:border-accent/50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-2 text-xs sm:text-sm font-semibold text-[#17122b] transition hover:opacity-90 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditProfileModal;
