import React, { useState } from 'react';
import AuthImage from './AuthImage';
import { RATINGS, MAX_PHOTOS_PER_ITEM, MAX_NOTES, MAX_ITEM_NAME, itemKey } from '../api/engineerReport';

// One section of the engineer's report: a collapsible list of items (the checklist + extra problems).
// The page owns the data and the saving; this component only shows it and reports what the engineer did.

const fieldStyle = { width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-strong)', fontSize: '14px', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit', lineHeight: 1.6 };
const linkButton = { border: 'none', background: 'none', padding: 0, fontSize: '12px', fontWeight: '700', color: 'var(--primary)', cursor: 'pointer' };

const isProblem = (rating) => rating === 'NeedsMaintenance' || rating === 'Bad';

function Photos({ photos, name, locked, onDelete, onAdd, uploading, disabled }) {
  return (
    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
      {photos.map((p) => (
        <div key={p.id} style={{ position: 'relative', width: '80px', height: '80px' }}>
          <AuthImage
            src={p.url}
            alt={p.caption || `صورة ${name}`}
            style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '8px', minHeight: '80px' }}
          />
          {!locked && (
            <button
              type="button"
              aria-label="حذف الصورة"
              onClick={() => onDelete(p.id)}
              style={{ position: 'absolute', top: '4px', insetInlineStart: '4px', width: '22px', height: '22px', borderRadius: '50%', backgroundColor: 'rgba(15,23,42,0.75)', color: '#ffffff', fontSize: '13px', lineHeight: '22px', cursor: 'pointer' }}
            >
              ×
            </button>
          )}
        </div>
      ))}

      {!locked && onAdd && photos.length < MAX_PHOTOS_PER_ITEM && (
        <label style={{ border: '1.5px dashed var(--border-strong)', backgroundColor: 'var(--bg-card)', color: 'var(--primary)', padding: '8px 14px', borderRadius: '8px', fontSize: '12px', fontWeight: '700', cursor: disabled ? 'wait' : 'pointer' }}>
          {uploading ? 'جارٍ الرفع…' : '+ صورة'}
          <input
            type="file"
            accept="image/jpeg,image/png"
            disabled={disabled}
            style={{ display: 'none' }}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';             // the same file can be chosen again
              if (file) onAdd(file);
            }}
          />
        </label>
      )}
    </div>
  );
}

// The engineer's rough repair cost of a section with a problem (optional, in dinars). Saved when a field loses focus.
function RepairCost({ section, cost, locked, onChange, onBlur }) {
  const field = (key, label) => (
    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--text-sub)' }}>
      {label}
      <input
        type="text"
        inputMode="numeric"
        dir="ltr"
        maxLength={7}
        aria-label={`${label} تكلفة الإصلاح ${section.nameAr}`}
        value={cost[key]}
        onChange={(e) => onChange({ [key]: e.target.value.replace(/\D/g, '') })}
        onBlur={onBlur}
        style={{ ...fieldStyle, width: '120px', textAlign: 'center' }}
      />
      د.أ
    </label>
  );
  return (
    <div style={{ borderTop: '1px solid var(--border-light)', padding: '14px 0', display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <span style={{ fontSize: '13px', color: 'var(--text-main)', fontWeight: '700' }}>تكلفة الإصلاح التقريبية (اختياري)</span>
      {locked ? (
        <span style={{ fontSize: '14px', color: 'var(--text-main)' }}>من {section.repairCostMin} إلى {section.repairCostMax} د.أ</span>
      ) : (
        <>
          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
            {field('min', 'من')}
            {field('max', 'إلى')}
          </div>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>تقدير تقريبي بالدينار، وليس عرض سعر. يراه العميل والمكتب في التقرير.</span>
        </>
      )}
    </div>
  );
}

function ItemRow({ item, value, locked, uploadingKey, busyUpload, onRate, onNotes, onNotesBlur, onAddPhoto, onDeletePhoto, onDeleteItem }) {
  const [opened, setOpened] = useState(false);          // note and photos opened by hand
  const [confirmDelete, setConfirmDelete] = useState(false);
  const key = itemKey(item);
  const problem = isProblem(value.rating);
  const showDetails = opened || problem || Boolean(value.notes) || item.photos.length > 0;
  const needsNote = problem && !value.notes.trim();

  return (
    <div style={{ borderTop: '1px solid var(--border-light)', padding: '14px 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-main)' }}>{item.nameAr}</span>
          {item.isCustom && (
            <span style={{ backgroundColor: 'var(--warning-bg)', color: 'var(--warning-text)', fontSize: '11px', fontWeight: '700', padding: '1px 8px', borderRadius: '10px' }}>
              مشكلة إضافية
            </span>
          )}
          {item.isCustom && !locked && (confirmDelete ? (
            <span style={{ fontSize: '12px', color: 'var(--danger-text)' }}>
              حذفها مع صورها؟{' '}
              <button type="button" onClick={() => onDeleteItem(item)} style={{ ...linkButton, color: 'var(--danger-text)' }}>نعم</button>
              {' / '}
              <button type="button" onClick={() => setConfirmDelete(false)} style={{ ...linkButton, color: 'var(--text-sub)' }}>لا</button>
            </span>
          ) : (
            <button type="button" onClick={() => setConfirmDelete(true)} style={{ ...linkButton, color: 'var(--danger-text)' }}>حذف</button>
          ))}
        </div>

        <div role="group" aria-label={`تقييم ${item.nameAr}`} style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {RATINGS.map((r) => {
            const on = value.rating === r.key;
            return (
              <button
                key={r.key}
                type="button"
                aria-pressed={on}
                disabled={locked}
                onClick={() => onRate(key, on ? null : r.key)}
                style={{
                  padding: '5px 12px',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: '700',
                  cursor: locked ? 'not-allowed' : 'pointer',
                  border: on ? `1px solid ${r.color}` : '1px solid var(--border-color)',
                  backgroundColor: on ? r.color : '#ffffff',
                  color: on ? '#ffffff' : 'var(--text-muted)'
                }}
              >
                {r.label}
              </button>
            );
          })}
        </div>
      </div>

      {showDetails ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
          {(!locked || value.notes) && (
            <textarea
              aria-label={`ملاحظة ${item.nameAr}`}
              placeholder={problem ? 'اشرح المشكلة (مطلوبة)' : 'ملاحظة (اختيارية)'}
              rows={2}
              maxLength={MAX_NOTES}
              disabled={locked}
              value={value.notes}
              onChange={(e) => onNotes(key, e.target.value)}
              onBlur={() => onNotesBlur(key)}
              style={{ ...fieldStyle, borderColor: needsNote ? '#f59e0b' : 'var(--border-strong)' }}
            />
          )}
          <Photos
            photos={item.photos}
            name={item.nameAr}
            locked={locked}
            uploading={uploadingKey === key}
            disabled={busyUpload}
            onAdd={(file) => onAddPhoto(key, file)}
            onDelete={onDeletePhoto}
          />
        </div>
      ) : (
        !locked && (
          <button type="button" onClick={() => setOpened(true)} style={{ ...linkButton, marginTop: '6px' }}>+ ملاحظة / صورة</button>
        )
      )}
    </div>
  );
}

export default function ReportSectionEditor({
  section, open, onToggle, locked, valueOf, sectionNote, uploadingKey, cost,
  onRate, onNotes, onNotesBlur, onCost, onCostBlur, onSectionNote, onSectionNoteBlur, onAddPhoto, onDeletePhoto, onDeleteItem, onAddProblem,
}) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');

  const rated = section.items.filter((i) => valueOf(i).rating).length;
  const badge = RATINGS.find((r) => r.key === section.rating);
  // what was written before the report had items: a note or photos on the section itself
  const itemPhotoIds = new Set(section.items.flatMap((i) => i.photos.map((p) => p.id)));
  const sectionPhotos = section.photos.filter((p) => !itemPhotoIds.has(p.id));

  const addProblem = async (e) => {
    e.preventDefault();
    const text = name.trim();
    if (!text) return;
    if (await onAddProblem(text)) {
      setName('');
      setAdding(false);
    }
  };

  return (
    <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-color)', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', padding: '18px 24px', border: 'none', background: 'none', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'right' }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-main)' }}>{section.nameAr}</span>
          {badge && (
            <span style={{ backgroundColor: badge.color, color: '#ffffff', fontSize: '12px', fontWeight: '700', padding: '2px 10px', borderRadius: '12px' }}>
              {badge.label}
            </span>
          )}
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-muted)', fontSize: '13px', flexShrink: 0 }}>
          {section.items.length > 0 && <span>{rated} من {section.items.length}</span>}
          <span aria-hidden="true">{open ? '▲' : '▼'}</span>
        </span>
      </button>

      {open && (
        <div style={{ padding: '0 24px 18px' }}>
          {section.items.map((item) => (
            <ItemRow
              key={itemKey(item)}
              item={item}
              value={valueOf(item)}
              locked={locked}
              uploadingKey={uploadingKey}
              busyUpload={uploadingKey !== null}
              onRate={onRate}
              onNotes={onNotes}
              onNotesBlur={onNotesBlur}
              onAddPhoto={onAddPhoto}
              onDeletePhoto={onDeletePhoto}
              onDeleteItem={onDeleteItem}
            />
          ))}

          {isProblem(section.rating) && (!locked || section.repairCostMin != null) && (
            <RepairCost section={section} cost={cost} locked={locked} onChange={onCost} onBlur={onCostBlur} />
          )}

          {(sectionNote || sectionPhotos.length > 0) && (
            <div style={{ borderTop: '1px solid var(--border-light)', padding: '14px 0', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <span style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: '700' }}>ملاحظة عامة على البند</span>
              {sectionNote && (
                <textarea
                  aria-label={`ملاحظة عامة ${section.nameAr}`}
                  rows={2}
                  maxLength={MAX_NOTES}
                  disabled={locked}
                  value={sectionNote.text}
                  onChange={(e) => onSectionNote(e.target.value)}
                  onBlur={onSectionNoteBlur}
                  style={fieldStyle}
                />
              )}
              <Photos photos={sectionPhotos} name={section.nameAr} locked={locked} onDelete={onDeletePhoto} />
            </div>
          )}

          {!locked && (adding ? (
            <form onSubmit={addProblem} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', borderTop: '1px solid var(--border-light)', paddingTop: '14px' }}>
              <input
                type="text"
                aria-label="اسم المشكلة"
                placeholder="اسم المشكلة"
                maxLength={MAX_ITEM_NAME}
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{ ...fieldStyle, flex: 1, minWidth: '200px', width: 'auto' }}
              />
              <button type="submit" disabled={!name.trim()} style={{ padding: '8px 18px', borderRadius: '8px', backgroundColor: name.trim() ? 'var(--primary)' : '#94a3b8', color: '#ffffff', fontSize: '13px', fontWeight: '700', cursor: 'pointer' }}>
                إضافة
              </button>
              <button type="button" onClick={() => { setAdding(false); setName(''); }} style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid var(--border-strong)', backgroundColor: 'var(--bg-card)', color: 'var(--text-sub)', fontSize: '13px', fontWeight: '700', cursor: 'pointer' }}>
                إلغاء
              </button>
            </form>
          ) : (
            <button type="button" onClick={() => setAdding(true)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1.5px dashed var(--border-strong)', backgroundColor: 'var(--bg-card)', color: 'var(--primary)', fontSize: '13px', fontWeight: '700', cursor: 'pointer' }}>
              + مشكلة أخرى
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
