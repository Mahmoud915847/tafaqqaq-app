import React, { useEffect, useState } from 'react';
import { apiBlob, displayName } from '../api/client';
import { AVATAR_PATH } from '../api/profile';

// A person's profile photo, or the first letter of their name when they have none (or while it loads).
//   <Avatar user={getUser()} size={34} />
// user: { fullName, nickname, hasAvatar, avatarVersion }. A new avatarVersion loads the photo again.
// letterStyle: colours of the letter circle. radius: '50%' (circle) or a number for rounded squares.
export default function Avatar({ user, name, size = 34, radius = '50%', background = 'var(--primary-light)', color = 'var(--primary-text)', style }) {
  const key = user?.hasAvatar ? `1|${user.avatarVersion ?? ''}` : null;
  const [photo, setPhoto] = useState({ key: null, url: null });

  useEffect(() => {
    if (!key) return undefined;
    let ignore = false;
    let objectUrl = null;
    apiBlob(AVATAR_PATH)
      .then((blob) => {
        if (ignore) return;
        objectUrl = URL.createObjectURL(blob);
        setPhoto({ key, url: objectUrl });
      })
      .catch(() => {});   // no photo -> the letter stays
    return () => {
      ignore = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [key]);

  const box = {
    width: `${size}px`, height: `${size}px`, borderRadius: radius, flexShrink: 0, overflow: 'hidden',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    background, color, fontWeight: 800, fontSize: `${Math.round(size * 0.44)}px`, ...style,
  };

  if (key && photo.key === key && photo.url) {
    return <img src={photo.url} alt="" style={{ ...box, objectFit: 'cover' }} />;
  }
  const letter = (name ?? displayName(user) ?? '').trim().charAt(0) || '؟';
  return <div aria-hidden="true" style={box}>{letter}</div>;
}
