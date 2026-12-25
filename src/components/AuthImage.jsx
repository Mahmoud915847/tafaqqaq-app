import React, { useEffect, useState } from 'react';
import { apiBlob } from '../api/client';

// An image that needs the login token (for example a report photo).
// <AuthImage src="/api/report-photos/{id}" alt="..." style={{ width: '100%' }} />
// src is a server-root path as the API returns it. The style is used for the image and for the boxes
// shown while loading and on error, so the layout doesn't jump.
export default function AuthImage({ src, alt = '', style }) {
  // { key: the src this result belongs to, url: object URL, error }
  const [result, setResult] = useState({ key: null, url: null, error: false });
  const loading = result.key !== src;

  useEffect(() => {
    let ignore = false;
    let objectUrl = null;
    apiBlob(src)
      .then((blob) => {
        if (ignore) return;
        objectUrl = URL.createObjectURL(blob);
        setResult({ key: src, url: objectUrl, error: false });
      })
      .catch(() => {
        if (!ignore) setResult({ key: src, url: null, error: true });
      });
    return () => {
      ignore = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);   // src changed or unmounted: free the memory
    };
  }, [src]);

  const box = {
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    minHeight: '80px', borderRadius: '8px', fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center',
    ...style,
  };

  if (loading) {
    return <div aria-busy="true" style={{ ...box, backgroundColor: 'var(--bg-muted)' }} />;
  }
  if (result.error) {
    return (
      <div role="img" aria-label={alt || 'تعذّر تحميل الصورة'}
        style={{ ...box, backgroundColor: 'var(--bg-muted)', border: '1px dashed var(--border-strong)' }}>
        تعذّر تحميل الصورة
      </div>
    );
  }
  return (
    <img src={result.url} alt={alt} style={style}
      onError={() => setResult((r) => ({ ...r, url: null, error: true }))} />
  );
}
