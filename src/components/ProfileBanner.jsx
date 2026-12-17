import { BadgeCheck, Calendar, LogOut, Pencil } from 'lucide-react';

const formatMemberSince = (dateValue) => {
  if (!dateValue) return null;
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(parsed);
};

const getInitials = (name) => {
  if (!name) return 'BX';
  return name.trim().slice(0, 2).toUpperCase();
};

const ProfileBanner = ({ user, loading = false, onEdit, onLogout, loggingOut = false }) => {
  if (loading) {
    return (
      <section className="overflow-hidden rounded-3xl border border-dark-outline-variant/30 bg-dark-surface-container animate-pulse">
        <div className="h-44 sm:h-60 w-full bg-dark-surface-container-high" />
        <div className="p-6 sm:p-8 pt-14 space-y-3">
          <div className="h-7 w-44 rounded-lg bg-dark-surface-container-high" />
          <div className="h-4 w-72 max-w-full rounded-lg bg-dark-surface-container-high" />
        </div>
      </section>
    );
  }

  if (!user) return null;

  const memberSince = formatMemberSince(user.createdAt);
  const isVerified = Boolean(user.isEmailVerified || user.isPhoneVerified);
  const bannerUrl = user.banner?.url;
  const avatarUrl = user.avatar?.url;

  return (
    <section className="glass-panel overflow-hidden rounded-3xl">
      {/* Back Poster / Banner */}
      <div className="relative h-44 sm:h-64 w-full overflow-hidden bg-dark-surface-container-high">
        {bannerUrl ? (
          <img
            src={bannerUrl}
            alt={`${user.username} banner`}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="h-full w-full bg-[radial-gradient(ellipse_at_top_left,_rgba(157,140,255,0.42),_transparent_55%),radial-gradient(ellipse_at_bottom_right,_rgba(94,76,209,0.36),_transparent_60%),linear-gradient(135deg,#1d1a2e,#12121a)]" />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
      </div>

      {/* Profile Identity Row */}
      <div className="relative px-5 pb-6 pt-0 sm:px-8 sm:pb-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          {/* Avatar + Name */}
          <div className="flex flex-col sm:flex-row sm:items-end gap-4 -mt-12 sm:-mt-14">
            <div className="relative h-24 w-24 sm:h-28 sm:w-28 shrink-0 overflow-hidden rounded-full border-4 border-dark-surface-container bg-dark-surface-container-high shadow-xl">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={user.username}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#9D8CFF] to-[#5E4CD1] text-2xl sm:text-3xl font-bold text-white">
                  {getInitials(user.username)}
                </div>
              )}
            </div>

            <div className="space-y-1 sm:pb-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-dark-on-surface">
                  {user.username}
                </h1>
                {isVerified && (
                  <span
                    title="Verified account"
                    className="inline-flex items-center gap-1 rounded-full bg-accent/15 border border-accent/35 px-2.5 py-0.5 text-[11px] font-medium text-accent"
                  >
                    <BadgeCheck className="h-3.5 w-3.5" />
                    Verified
                  </span>
                )}
              </div>

              {memberSince && (
                <p className="inline-flex items-center gap-1.5 text-xs text-dark-on-surface-variant">
                  <Calendar className="h-3.5 w-3.5 text-accent" />
                  Member since {memberSince}
                </p>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2 text-xs sm:text-sm font-semibold text-[#17122b] shadow-md shadow-accent/20 transition hover:opacity-90"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Profile
            </button>
            <button
              type="button"
              disabled={loggingOut}
              onClick={onLogout}
              className="glass-control inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs sm:text-sm font-medium text-dark-on-surface transition hover:border-rose-400/50 hover:text-rose-400 disabled:opacity-60"
            >
              <LogOut className="h-3.5 w-3.5" />
              {loggingOut ? 'Logging out...' : 'Log Out'}
            </button>
          </div>
        </div>

        {/* Bio */}
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-dark-on-surface-variant">
          {user.bio ? user.bio : 'No bio yet — click Edit Profile to share what you love to binge.'}
        </p>
      </div>
    </section>
  );
};

export default ProfileBanner;
