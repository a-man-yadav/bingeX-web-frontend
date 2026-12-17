import { useState } from 'react';
import { User } from 'lucide-react';

const getInitials = (name) => {
  if (!name || typeof name !== 'string') return '';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase();
};

const UserAvatar = ({
  src,
  name = '',
  className = 'h-9 w-9',
  textClassName = 'text-xs',
  iconClassName = 'h-4 w-4',
}) => {
  const [failedSrc, setFailedSrc] = useState('');
  const showImage = Boolean(src && failedSrc !== src);
  const initials = getInitials(name);

  if (showImage) {
    return (
      <div className={`overflow-hidden rounded-full bg-dark-surface-container-high ${className}`}>
        <img
          src={src}
          alt={name || 'User avatar'}
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(src)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`flex items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#9D8CFF] to-[#5E4CD1] font-bold text-white select-none ${className}`}
      aria-label={name || 'Default avatar'}
    >
      {initials ? (
        <span className={textClassName}>{initials}</span>
      ) : (
        <User className={iconClassName} />
      )}
    </div>
  );
};

export default UserAvatar;
