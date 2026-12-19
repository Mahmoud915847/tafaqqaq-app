import { useEffect, useState } from 'react';
import { getToken, getUser } from '../api/client';
import { addFavorite, listFavorites, removeFavorite } from '../api/profile';

// The offices the logged-in client marked with a heart. Only clients have favourites: for everyone else enabled is false.
//   const fav = useFavorites();
//   fav.has(officeId)            is it a favourite?
//   await fav.toggle(officeId)   adds or removes it (the heart changes at once; it goes back if the server refuses)
//   returns '' on success or an error object
export function useFavorites() {
  const enabled = getUser()?.role === 'Client' && !!getToken();
  const [ids, setIds] = useState(() => new Set());

  useEffect(() => {
    if (!enabled) return undefined;
    let ignore = false;
    listFavorites()
      .then((items) => { if (!ignore) setIds(new Set(items.map((i) => i.id))); })
      .catch(() => {});   // the hearts just stay empty; the call that follows a click shows its own error
    return () => { ignore = true; };
  }, [enabled]);

  const has = (id) => ids.has(id);

  const toggle = async (id) => {
    const adding = !ids.has(id);
    const set = (on) => setIds((prev) => {
      const next = new Set(prev);
      if (on) next.add(id); else next.delete(id);
      return next;
    });
    set(adding);
    try {
      await (adding ? addFavorite(id) : removeFavorite(id));
      return null;
    } catch (err) {
      set(!adding);
      return err;
    }
  };

  return { enabled, has, toggle };
}
