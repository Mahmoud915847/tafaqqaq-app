import { useEffect, useState } from 'react';

// Loads data once when the page opens (and again on reload()), in the shape every page here uses.
//   const { data, error, loading, reload, setData } = useLoad(listMyReviews);
// loader must be a stable function (for example one exported from src/api). error is the thrown API error object.
export function useLoad(loader) {
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState({ key: null, data: null, error: null });

  useEffect(() => {
    let ignore = false;
    loader()
      .then((data) => { if (!ignore) setResult({ key: reloadKey, data, error: null }); })
      .catch((error) => { if (!ignore) setResult({ key: reloadKey, data: null, error }); });
    return () => { ignore = true; };
  }, [loader, reloadKey]);

  return {
    data: result.data,
    error: result.error,
    loading: result.key !== reloadKey,
    reload: () => setReloadKey((k) => k + 1),
    // change the loaded data without asking the server again: setData(newValue) or setData((old) => newValue)
    setData: (next) => setResult((r) => ({ ...r, data: typeof next === 'function' ? next(r.data) : next })),
  };
}
