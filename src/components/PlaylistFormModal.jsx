import { useEffect, useState } from 'react';
import { Globe, Loader2, Lock, Plus, X } from 'lucide-react';
import api from '../utils/api';
import { useToast } from '../context/useToast';

const MAX_TITLE = 80;
const MAX_DESC = 500;
const MAX_TAGS = 10;

const PlaylistFormModal = ({ playlist = null, onClose, onSaved }) => {
  const { showToast } = useToast();
  const isEdit = Boolean(playlist?.id);

  const [title, setTitle] = useState(playlist?.title || '');
  const [description, setDescription] = useState(playlist?.description || '');
  const [tags, setTags] = useState(playlist?.tags || []);
  const [tagInput, setTagInput] = useState('');
  const [visibility, setVisibility] = useState(playlist?.visibility || 'private');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, saving]);

  const addTag = (raw) => {
    const cleaned = raw.trim().toLowerCase().slice(0, 30);
    if (!cleaned) return;
    if (tags.includes(cleaned)) {
      setTagInput('');
      return;
    }
    if (tags.length >= MAX_TAGS) {
      setError(`You can add up to ${MAX_TAGS} tags.`);
      return;
    }
    setError('');
    setTags((prev) => [...prev, cleaned]);
    setTagInput('');
  };

  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(tagInput);
    }
  };

  const removeTag = (tagToRemove) => {
    setTags((prev) => prev.filter((t) => t !== tagToRemove));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (cleanTitle.length < 2 || cleanTitle.length > MAX_TITLE) {
      setError('Title must be between 2 and 80 characters.');
      return;
    }

    const pendingTag = tagInput.trim().toLowerCase().slice(0, 30);
    const finalTags =
      pendingTag && !tags.includes(pendingTag) && tags.length < MAX_TAGS
        ? [...tags, pendingTag]
        : tags;

    setSaving(true);
    setError('');
    try {
      const payload = {
        title: cleanTitle,
        description: description.trim(),
        tags: finalTags,
        visibility,
      };
      const { data } = isEdit
        ? await api.patch(`/playlists/${playlist.id}`, payload)
        : await api.post('/playlists', payload);

      showToast({
        message: isEdit ? 'Playlist updated.' : `Created "${data.playlist.title}".`,
      });
      await onSaved?.(data.playlist);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save playlist.');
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
        aria-labelledby="playlist-form-title"
        className="glass-panel max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <h2 id="playlist-form-title" className="text-xl font-bold text-dark-on-surface">
            {isEdit ? 'Edit Playlist' : 'Create Playlist'}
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

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Title */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <label htmlFor="playlist-title" className="font-medium text-dark-on-surface-variant">
                Title
              </label>
              <span className="font-mono text-dark-on-surface-variant">
                {title.length}/{MAX_TITLE}
              </span>
            </div>
            <input
              id="playlist-title"
              type="text"
              maxLength={MAX_TITLE}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Late Night Mind-Benders"
              className="w-full rounded-xl border border-dark-outline-variant/50 bg-dark-surface-container-high px-3.5 py-2.5 text-sm text-dark-on-surface outline-none transition focus:border-accent"
            />
          </div>

          {/* Description */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <label htmlFor="playlist-desc" className="font-medium text-dark-on-surface-variant">
                Description
              </label>
              <span className="font-mono text-dark-on-surface-variant">
                {description.length}/{MAX_DESC}
              </span>
            </div>
            <textarea
              id="playlist-desc"
              rows={3}
              maxLength={MAX_DESC}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What's the vibe of this collection?"
              className="w-full resize-none rounded-xl border border-dark-outline-variant/50 bg-dark-surface-container-high px-3.5 py-2.5 text-sm text-dark-on-surface outline-none transition focus:border-accent"
            />
          </div>

          {/* Tags */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <label htmlFor="playlist-tags" className="font-medium text-dark-on-surface-variant">
                Tags (press Enter or comma)
              </label>
              <span className="font-mono text-dark-on-surface-variant">
                {tags.length}/{MAX_TAGS}
              </span>
            </div>
            <div className="flex gap-2">
              <input
                id="playlist-tags"
                type="text"
                maxLength={30}
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleTagKeyDown}
                placeholder="sci-fi, thriller, cozy..."
                className="flex-1 rounded-xl border border-dark-outline-variant/50 bg-dark-surface-container-high px-3.5 py-2 text-sm text-dark-on-surface outline-none transition focus:border-accent"
              />
              <button
                type="button"
                onClick={() => addTag(tagInput)}
                className="glass-control inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-semibold text-dark-on-surface hover:border-accent/60"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>
            {tags.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-full border border-accent/40 bg-accent/15 px-2.5 py-0.5 text-xs font-medium text-accent"
                  >
                    #{tag}
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      aria-label={`Remove tag ${tag}`}
                      className="hover:text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Visibility */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-dark-on-surface-variant">
              Visibility
            </span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setVisibility('private')}
                className={`flex items-start gap-2.5 rounded-2xl border p-3 text-left transition ${
                  visibility === 'private'
                    ? 'border-accent bg-accent/15'
                    : 'border-dark-outline-variant/40 bg-dark-surface-container hover:border-accent/40'
                }`}
              >
                <Lock className={`mt-0.5 h-4 w-4 shrink-0 ${visibility === 'private' ? 'text-accent' : 'text-dark-on-surface-variant'}`} />
                <div>
                  <p className="text-xs font-bold text-dark-on-surface">Private</p>
                  <p className="mt-0.5 text-[11px] text-dark-on-surface-variant">Only visible to you</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setVisibility('public')}
                className={`flex items-start gap-2.5 rounded-2xl border p-3 text-left transition ${
                  visibility === 'public'
                    ? 'border-accent bg-accent/15'
                    : 'border-dark-outline-variant/40 bg-dark-surface-container hover:border-accent/40'
                }`}
              >
                <Globe className={`mt-0.5 h-4 w-4 shrink-0 ${visibility === 'public' ? 'text-accent' : 'text-dark-on-surface-variant'}`} />
                <div>
                  <p className="text-xs font-bold text-dark-on-surface">Public</p>
                  <p className="mt-0.5 text-[11px] text-dark-on-surface-variant">Searchable &amp; cloneable</p>
                </div>
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="glass-control rounded-full px-5 py-2 text-xs sm:text-sm font-medium text-dark-on-surface"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-2 text-xs sm:text-sm font-semibold text-[#17122b] transition hover:opacity-90 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Playlist'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PlaylistFormModal;
