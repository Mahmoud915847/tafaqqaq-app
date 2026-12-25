import React, { useCallback, useEffect, useRef, useState } from 'react';
import './FilterControls.css';   // the slider style

// A box to choose the part of a picture that becomes the profile photo.
// Drag the picture to move it, use the slider (or the mouse wheel) to zoom; the circle shows what will be kept.
//   <AvatarCropper file={file} onCancel={() => ...} onConfirm={(croppedFile) => ...} />
// file: a JPG or PNG chosen by the user. onConfirm gets a square 512 x 512 image (a File).
const VIEW = 280;      // size of the square the user looks at, in px
const OUTPUT = 512;    // size of the picture that is saved
const MAX_ZOOM = 4;

export default function AvatarCropper({ file, onCancel, onConfirm }) {
  const [img, setImg] = useState(null);          // { el, nw, nh, url }
  const [loadError, setLoadError] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 }); // how far the picture centre is from the square centre, in px
  const [saving, setSaving] = useState(false);
  const [dragging, setDragging] = useState(false);   // only for the cursor shape
  const drag = useRef(null);
  const dialogRef = useRef(null);

  // read the chosen file
  useEffect(() => {
    let ignore = false;                      // this run was replaced or the box closed: its answer no longer matters
    const url = URL.createObjectURL(file);
    const el = new Image();
    el.onload = () => { if (!ignore) setImg({ el, nw: el.naturalWidth, nh: el.naturalHeight, url }); };
    el.onerror = () => { if (!ignore) setLoadError(true); };
    el.src = url;
    return () => { ignore = true; URL.revokeObjectURL(url); };
  }, [file]);

  // focus the box, and keep the page behind it from scrolling (the mouse wheel zooms here)
  useEffect(() => {
    dialogRef.current?.focus();
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = before; };
  }, []);

  // «cover»: at zoom 1 the picture just fills the square
  const base = img ? Math.max(VIEW / img.nw, VIEW / img.nh) : 1;
  const scale = base * zoom;

  // keep the picture covering the whole square (no empty corners)
  const clamp = useCallback((p, s) => {
    if (!img) return p;
    const maxX = Math.max(0, (img.nw * s - VIEW) / 2);
    const maxY = Math.max(0, (img.nh * s - VIEW) / 2);
    return { x: Math.min(maxX, Math.max(-maxX, p.x)), y: Math.min(maxY, Math.max(-maxY, p.y)) };
  }, [img]);

  const changeZoom = (next) => {
    const z = Math.min(MAX_ZOOM, Math.max(1, next));
    setZoom(z);
    setPos((p) => clamp(p, base * z));
  };

  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, start: pos };
    setDragging(true);
  };
  const onPointerMove = (e) => {
    if (!drag.current) return;
    setPos(clamp({ x: drag.current.start.x + e.clientX - drag.current.x, y: drag.current.start.y + e.clientY - drag.current.y }, scale));
  };
  const onPointerUp = () => { drag.current = null; setDragging(false); };

  const onKeyDown = (e) => {
    const step = 12;
    const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (e.key === 'Escape') { onCancel(); return; }
    if (moves[e.key]) {
      e.preventDefault();
      setPos((p) => clamp({ x: p.x + moves[e.key][0], y: p.y + moves[e.key][1] }, scale));
    }
    if (e.key === '+' || e.key === '=') changeZoom(zoom + 0.2);
    if (e.key === '-') changeZoom(zoom - 0.2);
  };

  const confirm = () => {
    if (!img) return;
    setSaving(true);
    // the part of the original picture that is inside the square
    const sw = VIEW / scale;
    const sx = img.nw / 2 - (VIEW / 2 + pos.x) / scale;
    const sy = img.nh / 2 - (VIEW / 2 + pos.y) / scale;
    const canvas = document.createElement('canvas');
    canvas.width = OUTPUT;
    canvas.height = OUTPUT;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';                       // a transparent PNG gets a white background in a JPEG
    ctx.fillRect(0, 0, OUTPUT, OUTPUT);
    ctx.drawImage(img.el, sx, sy, sw, sw, 0, 0, OUTPUT, OUTPUT);
    const isPng = file.type === 'image/png';
    canvas.toBlob((blob) => {
      if (!blob) { setSaving(false); setLoadError(true); return; }
      onConfirm(new File([blob], isPng ? 'avatar.png' : 'avatar.jpg', { type: blob.type }));
    }, isPng ? 'image/png' : 'image/jpeg', 0.92);
  };

  return (
    <div
      onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) onCancel(); }}
      style={{ position: 'fixed', inset: 0, zIndex: 1000, backgroundColor: 'rgba(12,35,47,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="crop-title"
        tabIndex={-1}
        onKeyDown={onKeyDown}
        style={{ backgroundColor: 'var(--bg-card)', borderRadius: '18px', padding: '24px', width: '100%', maxWidth: '360px', boxShadow: '0 20px 60px rgba(0,0,0,0.25)', direction: 'rtl', fontFamily: 'var(--font-family)', outline: 'none' }}
      >
        <h2 id="crop-title" style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 4px' }}>اختر منطقة الصورة</h2>
        <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '0 0 16px' }}>اسحب الصورة لتحريكها واستخدم الشريط للتكبير.</p>

        {loadError ? (
          <div role="alert" style={{ padding: '40px 12px', textAlign: 'center', fontSize: '13px', color: 'var(--danger-text)', backgroundColor: 'var(--danger-bg)', borderRadius: '12px' }}>
            تعذّر قراءة هذه الصورة. جرّب صورة أخرى.
          </div>
        ) : (
          <div
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onWheel={(e) => changeZoom(zoom - e.deltaY * 0.002)}
            style={{ position: 'relative', width: `${VIEW}px`, height: `${VIEW}px`, maxWidth: '100%', margin: '0 auto', overflow: 'hidden', borderRadius: '12px', backgroundColor: '#e2e8f0', touchAction: 'none', cursor: dragging ? 'grabbing' : 'grab', userSelect: 'none' }}
          >
            {img && (
              <img
                src={img.url}
                alt=""
                draggable={false}
                style={{ position: 'absolute', left: '50%', top: '50%', width: `${img.nw * scale}px`, height: `${img.nh * scale}px`, maxWidth: 'none', transform: `translate(calc(-50% + ${pos.x}px), calc(-50% + ${pos.y}px))`, pointerEvents: 'none' }}
              />
            )}
            {/* the circle: everything outside it is dimmed */}
            <div aria-hidden="true" style={{ position: 'absolute', inset: '12px', borderRadius: '50%', boxShadow: '0 0 0 400px rgba(12,35,47,0.55)', border: '2px solid #ffffff', pointerEvents: 'none' }} />
          </div>
        )}

        {!loadError && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: '16px 4px 0' }}>
            <span aria-hidden="true" style={{ fontSize: '16px', color: 'var(--text-muted)' }}>+</span>
            <input
              type="range" min="1" max={MAX_ZOOM} step="0.01" value={zoom}
              onChange={(e) => changeZoom(Number(e.target.value))}
              aria-label="تكبير الصورة" className="tq-range" style={{ flex: 1, '--tq-fill': `${((zoom - 1) / (MAX_ZOOM - 1)) * 100}%` }}
            />
            <span aria-hidden="true" style={{ fontSize: '14px', color: 'var(--text-muted)' }}>−</span>
          </div>
        )}

        <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
          <button type="button" onClick={confirm} disabled={!img || saving || loadError}
            style={{ flex: 1, padding: '11px', borderRadius: '8px', border: 'none', backgroundColor: '#0d6e75', color: '#ffffff', fontSize: '14px', fontWeight: '700', cursor: !img || saving || loadError ? 'not-allowed' : 'pointer', opacity: !img || saving || loadError ? 0.6 : 1 }}>
            {saving ? 'جارٍ التجهيز…' : 'حفظ الصورة'}
          </button>
          <button type="button" onClick={onCancel} disabled={saving}
            style={{ padding: '11px 20px', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-card)', color: 'var(--text-sub)', fontSize: '14px', fontWeight: '700', cursor: 'pointer' }}>
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
}
