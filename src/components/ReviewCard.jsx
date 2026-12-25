import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { createReview, reviewErrorMessage, NAME_DISPLAYS, COMMENT_MAX } from '../api/reviews';
import { formatUtcDate } from '../api/bookings';

const card = { backgroundColor: 'var(--bg-card)', borderRadius: '14px', border: '1px solid var(--border-color)', padding: '20px 24px' };

export function Stars({ value, size = 18 }) {
  return (
    <span aria-label={`${value} من 5`} style={{ color: '#f59e0b', fontSize: `${size}px`, letterSpacing: '2px', whiteSpace: 'nowrap' }}>
      {'★'.repeat(value)}<span style={{ color: 'var(--border-strong)' }}>{'★'.repeat(5 - value)}</span>
    </span>
  );
}

// The client's rating of the office: a form while the booking can be reviewed, the saved review afterwards.
// props: bookingId, canReview, review ({ rating, comment, reviewerName, createdAt } | null), onSaved()
export default function ReviewCard({ bookingId, canReview, review, onSaved }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [nameDisplay, setNameDisplay] = useState('FirstName');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!canReview && !review) return null;

  const title = (
    <h3 style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '14px', textAlign: 'right' }}>تقييمك للشركة</h3>
  );

  if (review) {
    return (
      <div style={card}>
        {title}
        <Stars value={review.rating} size={22} />
        {review.comment && (
          <p style={{ fontSize: '13px', color: 'var(--text-sub)', lineHeight: 1.8, margin: '10px 0 0', whiteSpace: 'pre-wrap' }}>{review.comment}</p>
        )}
        <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '10px 0 0' }}>
          {review.reviewerName ? `يظهر باسم: ${review.reviewerName}` : 'يظهر بدون اسم'} • {formatUtcDate(review.createdAt)}
        </p>
      </div>
    );
  }

  const submit = async () => {
    if (rating < 1) {
      setError('اختر عدد النجوم أولاً.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await createReview(bookingId, { rating, comment: comment.trim() || null, nameDisplay });
      onSaved();
    } catch (err) {
      if (err.status === 401) {
        navigate('/login', { replace: true, state: { from: location.pathname } });
        return;
      }
      setError(reviewErrorMessage(err));
      // already reviewed or not completed: show the booking's real state
      if (err.status === 409 || err.status === 404) onSaved();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={card}>
      {title}
      <div role="radiogroup" aria-label="التقييم" style={{ display: 'flex', gap: '4px', marginBottom: '12px' }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} من 5`}
            onClick={() => setRating(n)} disabled={busy}
            style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontSize: '30px', lineHeight: 1, color: n <= rating ? '#f59e0b' : '#cbd5e1' }}>
            ★
          </button>
        ))}
      </div>
      <textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={COMMENT_MAX} rows={4} disabled={busy}
        placeholder="اكتب تعليقك (اختياري)"
        style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', borderRadius: '8px', border: '1.5px solid var(--border-color)', fontFamily: 'inherit', fontSize: '13px', resize: 'vertical' }} />
      <div style={{ fontSize: '11px', color: 'var(--text-faint)', textAlign: 'left', marginBottom: '10px' }}>{comment.length} / {COMMENT_MAX}</div>
      <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: 'var(--text-sub)', marginBottom: '6px' }}>طريقة ظهور اسمك</label>
      <select value={nameDisplay} onChange={(e) => setNameDisplay(e.target.value)} disabled={busy}
        style={{ width: '100%', padding: '9px 10px', borderRadius: '8px', border: '1.5px solid var(--border-color)', fontFamily: 'inherit', fontSize: '13px', marginBottom: '12px' }}>
        {NAME_DISPLAYS.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
      </select>
      <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: '0 0 12px' }}>لا يمكن تعديل التقييم بعد إرساله.</p>
      {error && (
        <div role="alert" style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger-text)', borderRadius: '8px', padding: '8px 12px', fontSize: '12px', marginBottom: '12px' }}>{error}</div>
      )}
      <button type="button" onClick={submit} disabled={busy}
        style={{ width: '100%', padding: '10px', borderRadius: '8px', border: 'none', backgroundColor: '#0d6e75', color: '#ffffff', fontSize: '13px', fontWeight: '700', cursor: busy ? 'default' : 'pointer', opacity: busy ? 0.6 : 1 }}>
        {busy ? 'جارٍ الإرسال...' : 'إرسال التقييم'}
      </button>
    </div>
  );
}
