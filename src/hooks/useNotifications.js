import { useEffect, useState } from 'react';
import { getToken, getUser } from '../api/client';
import { getSeen, loadNotifications, markSeen, onSeenChange } from '../api/notifications';

// The logged-in client's notifications for the bell. Only clients have them: for everyone else enabled is false.
//   const n = useNotifications();
//   n.items       the notifications (null while loading)     n.error  the thrown API error or null
//   n.unseen      how many the client has not looked at      n.reload()   ask again
//   n.markAllSeen()
export function useNotifications() {
  const enabled = getUser()?.role === 'Client' && !!getToken();
  const [state, setState] = useState({ key: null, items: null, error: null });
  const [reloadKey, setReloadKey] = useState(0);
  const [seen, setSeen] = useState(() => getSeen());

  useEffect(() => {
    if (!enabled) return undefined;
    let ignore = false;
    loadNotifications()
      .then((items) => { if (!ignore) setState({ key: reloadKey, items, error: null }); })
      .catch((error) => { if (!ignore) setState({ key: reloadKey, items: null, error }); });
    return () => { ignore = true; };
  }, [enabled, reloadKey]);

  useEffect(() => onSeenChange(() => setSeen(getSeen())), []);

  const items = state.key === reloadKey ? state.items : null;
  const unseen = items ? items.filter((n) => !seen.has(n.key)).length : 0;

  return {
    enabled,
    items,
    error: state.key === reloadKey ? state.error : null,
    loading: state.key !== reloadKey,
    unseen,
    isSeen: (key) => seen.has(key),
    markAllSeen: () => items && markSeen(items.map((n) => n.key)),
    markSeen: (key) => markSeen([key]),
    reload: () => setReloadKey((k) => k + 1),
  };
}
