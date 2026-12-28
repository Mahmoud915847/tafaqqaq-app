import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { createReview, reviewErrorMessage, COMMENT_MAX } from '../api/reviews';
import { formatUtcDate } from '../api/bookings';

const card = { backgroundColor: 'var(--bg-card)', borderRadius: '14px', border: '1px solid var(--border-color)', padding: '20px 24px' };

export function Stars({ value, size = 18 }) {
  return (
    <span aria-label={`${value} من 5`} style={{ color: '#f59e0b', fontSize: `${size}px`, letterSpacing: '2px', whiteSpace: 'nowrap' }}>
      {'★'.repeat(value)}<span style={{ color: 'var(--border-strong)' }}>{'★'.repeat(5 - value)}</span>
    </span>
  );
}

// What the face and the word under the stars say for each rating
const MOODS = {
  1: { face: '😞', word: 'ضعيف', ask: 'ما الذي نقدر نحسّنه؟' },
  2: { face: '😕', word: 'مقبول', ask: 'ما الذي نقدر نحسّنه؟' },
  3: { face: '😐', word: 'جيد', ask: 'ما الذي أعجبك وما الذي ينقص؟' },
  4: { face: '🙂', word: 'جيد جداً', ask: 'ما الذي أعجبك؟' },
  5: { face: '😍', word: 'ممتاز', ask: 'ما الذي أعجبك؟' },
};

// Tap a phrase to add it to the comment (the backend only stores the comment text)
const GOOD_TAGS = ['محترف', 'وصل في الوقت', 'تقرير مفصّل وواضح', 'سعر مناسب', 'تواصل ممتاز', 'سأحجز معهم مجدداً'];
const BAD_TAGS = ['تأخر عن الموعد', 'التقرير غير واضح', 'السعر مرتفع', 'التواصل ضعيف', 'لن أحجز معهم مجدداً'];

// The client's rating of the office: a form while the booking can be reviewed, the saved review afterwards.
// props: bookingId, canReview, review ({ rating, comment, reviewerName, createdAt } | null), onSaved()
export default function ReviewCard({ bookingId, canReview, review, onSaved }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [picked, setPicked] = useState([]);   // tapped phrases: kept apart from the comment box
  const [hover, setHover] = useState(0);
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

  const shown = hover || rating;
  const mood = MOODS[shown];
  const tags = rating > 0 && rating <= 2 ? BAD_TAGS : rating >= 4 ? GOOD_TAGS : [...GOOD_TAGS.slice(0, 3), ...BAD_TAGS.slice(0, 2)];
  const toggleTag = (tag) => setPicked((list) => (list.includes(tag) ? list.filter((t) => t !== tag) : [...list, tag]));

  const submit = async () => {
    if (rating < 1) {
      setError('اختر عدد النجوم أولاً.');
      return;
    }
    // the backend stores one comment text: the tapped phrases go in front of what the client wrote
    const fullComment = [...picked.filter((t) => tags.includes(t)), comment.trim()].filter(Boolean).join('، ');
    if (fullComment.length > COMMENT_MAX) {
      setError('التعليق طويل جداً. اختصره قليلاً.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await createReview(bookingId, { rating, comment: fullComment || null, nameDisplay: 'FullName' });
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
      <div role="radiogroup" aria-label="التقييم" onMouseLeave={() => setHover(0)} style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '12px' }}>
        {[5, 4, 3, 2, 1].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} من 5`}
            onClick={() => setRating(n)} onMouseEnter={() => setHover(n)} disabled={busy}
            style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontSize: '30px', lineHeight: 1, color: n <= shown ? '#f59e0b' : '#cbd5e1' }}>
            ★
          </button>
        ))}
        {mood && (
          <span aria-live="polite" style={{ marginRight: '10px', fontSize: '13px', fontWeight: '700', color: 'var(--text-sub)' }}>
            <span style={{ fontSize: '22px', verticalAlign: 'middle', marginLeft: '6px' }}>{mood.face}</span>{mood.word}
          </span>
        )}
      </div>
      {rating > 0 && (
        <>
          <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-sub)', marginBottom: '8px' }}>{MOODS[rating].ask}</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '10px' }}>
            {tags.map((tag) => {
              const on = picked.includes(tag);
              return (
                <button key={tag} type="button" onClick={() => toggleTag(tag)} disabled={busy}
                  style={{ padding: '5px 12px', borderRadius: '16px', fontSize: '12px', fontWeight: '600', cursor: 'pointer',
                    border: '1px solid var(--border-strong)', backgroundColor: on ? 'var(--primary-light)' : 'var(--bg-card)', color: on ? 'var(--primary-text)' : 'var(--text-sub)' }}>
                  {on ? '✓ ' : '+ '}{tag}
                </button>
              );
            })}
          </div>
        </>
      )}
      <textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={COMMENT_MAX} rows={4} disabled={busy}
        placeholder="اكتب تعليقك (اختياري)"
        style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', borderRadius: '8px', border: '1.5px solid var(--border-color)', fontFamily: 'inherit', fontSize: '13px', resize: 'none', height: '110px', overflowY: 'auto', backgroundColor: 'var(--bg-card)', color: 'var(--text-main)' }} />
      <div style={{ fontSize: '11px', color: 'var(--text-faint)', textAlign: 'left', marginBottom: '10px' }}>{comment.length} / {COMMENT_MAX}</div>
      <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: '0 0 12px' }}>سيظهر تقييمك باسمك الكامل. لا يمكن تعديل التقييم بعد إرساله.</p>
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
