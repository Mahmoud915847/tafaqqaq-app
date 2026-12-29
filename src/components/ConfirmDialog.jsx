import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

// A small confirmation box over the page (used for signing out).
//   open, title, message, confirmLabel, cancelLabel, onConfirm, onCancel
//   extraLabel + onExtra (optional): one more main button above the two, for example «الذهاب إلى لوحة التحكم»
export default function ConfirmDialog({ open, title, message, confirmLabel = 'تأكيد', cancelLabel = 'إلغاء', extraLabel, onExtra, onConfirm, onCancel }) {
  const cancelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    cancelRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onCancel(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  // rendered on <body>, so a transformed parent (the mobile drawer) can't trap the fixed overlay
  return createPortal(
    <div
      onClick={onCancel}
      style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', backgroundColor: 'rgba(7, 22, 29, 0.55)', direction: 'rtl', fontFamily: 'var(--font-family)' }}
    >
      <div
        role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-message"
        onClick={(e) => e.stopPropagation()}
        style={{ width: '100%', maxWidth: '400px', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '16px', padding: '24px', boxShadow: '0 20px 50px rgba(0,0,0,0.35)' }}
      >
        <h2 id="confirm-title" style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: '800', color: 'var(--text-main)' }}>{title}</h2>
        <p id="confirm-message" style={{ margin: '0 0 22px', fontSize: '14px', lineHeight: 1.7, color: 'var(--text-sub)', whiteSpace: 'pre-line' }}>{message}</p>
        {extraLabel && (
          <button type="button" onClick={onExtra}
            style={{ width: '100%', marginBottom: '10px', padding: '11px 18px', borderRadius: '10px', backgroundColor: '#0d6e75', color: '#ffffff', fontWeight: '700', fontSize: '14px', cursor: 'pointer' }}>
            {extraLabel}
          </button>
        )}
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-start', flexWrap: 'wrap' }}>
          <button type="button" onClick={onConfirm}
            style={{ flex: 1, minWidth: '120px', padding: '11px 18px', borderRadius: '10px', backgroundColor: '#dc2626', color: '#ffffff', fontWeight: '700', fontSize: '14px', cursor: 'pointer' }}>
            {confirmLabel}
          </button>
          <button type="button" ref={cancelRef} onClick={onCancel}
            style={{ flex: 1, minWidth: '120px', padding: '11px 18px', borderRadius: '10px', border: '1px solid var(--border-strong)', backgroundColor: 'var(--bg-card)', color: 'var(--text-main)', fontWeight: '700', fontSize: '14px', cursor: 'pointer' }}>
            {cancelLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
