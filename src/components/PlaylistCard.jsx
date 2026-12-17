import { Link } from 'react-router-dom';
import { Bookmark, Copy, Globe, Heart, Layers, Lock } from 'lucide-react';
import UserAvatar from './UserAvatar';

const PlaylistCard = ({ playlist, onTagClick }) => {
  if (!playlist) return null;

  const posters = (playlist.coverPosters || []).filter(Boolean).slice(0, 4);
  const isPublic = playlist.visibility === 'public';

  return (
    <div className="group glass-panel flex flex-col overflow-hidden rounded-3xl transition hover:border-accent/60">
      {/* 2x2 Poster Collage */}
      <Link
        to={`/playlists/${playlist.id}`}
        className="relative block aspect-[16/10] w-full overflow-hidden bg-dark-surface-container-high"
      >
        {posters.length === 0 ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[radial-gradient(ellipse_at_top_left,_rgba(157,140,255,0.28),_transparent_60%),linear-gradient(135deg,#1d1a2e,#14141c)] text-dark-on-surface-variant">
            <Layers className="h-8 w-8 opacity-65 text-accent" />
            <span className="text-xs font-medium">Empty Playlist</span>
          </div>
        ) : posters.length === 1 ? (
          <img
            src={posters[0]}
            alt={playlist.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : posters.length < 4 ? (
          <div className="grid h-full w-full grid-cols-2 gap-0.5 bg-black/40">
            {posters.slice(0, 2).map((src, idx) => (
              <img
                key={idx}
                src={src}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover"
              />
            ))}
          </div>
        ) : (
          <div className="grid h-full w-full grid-cols-2 grid-rows-2 gap-0.5 bg-black/40">
            {posters.map((src, idx) => (
              <img
                key={idx}
                src={src}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover"
              />
            ))}
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

        {/* Visibility + Cloned Pills */}
        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium backdrop-blur-md ${
              isPublic
                ? 'border-white/20 bg-black/65 text-white'
                : 'border-accent/45 bg-black/75 text-accent'
            }`}
          >
            {isPublic ? <Globe className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
            {isPublic ? 'Public' : 'Private'}
          </span>

          {playlist.clonedFrom && (
            <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/65 px-2 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur-md">
              <Copy className="h-2.5 w-2.5" />
              Cloned
            </span>
          )}
        </div>

        {/* Item Count */}
        <span className="absolute bottom-2.5 right-3 rounded-full border border-white/15 bg-black/70 px-2.5 py-0.5 text-[11px] font-mono text-white backdrop-blur-md">
          {playlist.itemsCount || 0} {playlist.itemsCount === 1 ? 'title' : 'titles'}
        </span>
      </Link>

      {/* Body */}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5 space-y-3">
        <div className="space-y-1.5">
          <Link to={`/playlists/${playlist.id}`} className="block">
            <h3 className="line-clamp-1 text-base sm:text-lg font-bold text-dark-on-surface group-hover:text-accent transition-colors">
              {playlist.title}
            </h3>
          </Link>

          <p className="line-clamp-2 min-h-[2.25rem] text-xs leading-relaxed text-dark-on-surface-variant">
            {playlist.description || 'No description provided.'}
          </p>

          {playlist.tags?.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {playlist.tags.slice(0, 4).map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onTagClick?.(tag)}
                  className="rounded-full border border-dark-outline-variant/40 bg-dark-surface-container-high px-2.5 py-0.5 text-[11px] font-medium text-dark-on-surface-variant transition hover:border-accent/60 hover:text-accent"
                >
                  #{tag}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer: Creator + Stats */}
        <div className="flex items-center justify-between gap-2 border-t border-dark-outline-variant/25 pt-3 text-xs text-dark-on-surface-variant">
          <div className="flex items-center gap-2 min-w-0">
            {playlist.creator?.username ? (
              <>
                <UserAvatar
                  src={playlist.creator.avatar?.url}
                  name={playlist.creator.username}
                  className="h-5 w-5 shrink-0"
                  textClassName="text-[9px]"
                  iconClassName="h-3 w-3"
                />
                <span className="truncate font-medium text-dark-on-surface">
                  {playlist.creator.username}
                </span>
              </>
            ) : (
              <span>{playlist.isOwner ? 'By you' : 'Curated list'}</span>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0 font-mono text-[11px]">
            <span className="inline-flex items-center gap-1" title="Likes">
              <Heart
                className={`h-3.5 w-3.5 ${playlist.isLiked ? 'fill-rose-400 text-rose-400' : ''}`}
              />
              {playlist.likesCount || 0}
            </span>
            <span className="inline-flex items-center gap-1" title="Saves">
              <Bookmark
                className={`h-3.5 w-3.5 ${playlist.isSaved ? 'fill-accent text-accent' : ''}`}
              />
              {playlist.savesCount || 0}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlaylistCard;
