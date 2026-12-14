import { useEffect, useState } from 'react';
import { Stars } from './ReviewCard';
import { reviewsLoadErrorMessage } from '../api/reviews';
import { formatUtcDate } from '../api/bookings';

const card = { backgroundColor: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '20px 24px' };

// A paged list of reviews (10 per page, «عرض المزيد» appends the next page).
// props: fetchPage(page) -> { total, items, ratingAvg, ratingCount } (keep it stable with useCallback),
//        emptyText, renderExtra(review) (optional: something under each review, e.g. its id)
export default function ReviewList({ fetchPage, emptyText, renderExtra }) {
  const [state, setState] = useState({ fetchPage: null, page: 1, items: [], total: 0, summary: null, error: null });
  const [nextPage, setNextPage] = useState({ fetchPage, page: 1 });

  // a new source (another office) starts again from page 1
  const page = nextPage.fetchPage === fetchPage ? nextPage.page : 1;
  const fresh = state.fetchPage === fetchPage;
  const loading = !fresh || (page > state.page && !state.error);

  useEffect(() => {
    let ignore = false;
    fetchPage(page)
      .then((data) => {
        if (ignore) return;
        setState((prev) => ({
          fetchPage,
          page,
          items: page === 1 || prev.fetchPage !== fetchPage ? data.items : [...prev.items, ...data.items],
          total: data.total,
          summary: { avg: data.ratingAvg, count: data.ratingCount },
          error: null,
        }));
      })
      .catch((err) => {
        if (!ignore) setState((prev) => ({ ...prev, fetchPage, page, error: err }));
      });
    return () => { ignore = true; };
  }, [fetchPage, page]);

  if (!fresh && !state.error) {
    return <div style={{ ...card, textAlign: 'center', color: '#64748b', fontSize: '13px' }}>جارٍ تحميل الآراء…</div>;
  }
  if (state.error && state.items.length === 0) {
    return (
      <div role="alert" style={{ ...card, textAlign: 'center', color: '#b91c1c', fontSize: '13px' }}>
        {reviewsLoadErrorMessage(state.error)}
      </div>
    );
  }
  if (state.items.length === 0) {
    return <div style={{ ...card, textAlign: 'center', color: '#64748b', fontSize: '13px' }}>{emptyText}</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {state.summary && state.summary.count > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: '#475569' }}>
          <Stars value={Math.round(state.summary.avg)} size={20} />
          <span style={{ fontWeight: '800', color: '#0c232f' }}>{Number(state.summary.avg).toFixed(1)} من 5</span>
          <span>({state.summary.count} تقييم)</span>
        </div>
      )}
      {state.items.map((r) => (
        <div key={r.id} style={card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', marginBottom: r.comment ? '8px' : 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Stars value={r.rating} />
              <span style={{ fontSize: '13px', fontWeight: '700', color: '#0c232f' }}>{r.reviewerName || 'عميل مجهول'}</span>
            </div>
            <span style={{ fontSize: '12px', color: '#64748b' }}>{formatUtcDate(r.createdAt)}</span>
          </div>
          {r.comment && (
            <p style={{ fontSize: '13px', color: '#334155', lineHeight: 1.8, margin: 0, whiteSpace: 'pre-wrap' }}>{r.comment}</p>
          )}
          {renderExtra && renderExtra(r)}
        </div>
      ))}
      {state.items.length < state.total && (
        <button type="button" onClick={() => setNextPage({ fetchPage, page: state.page + 1 })} disabled={loading}
          style={{ alignSelf: 'center', padding: '9px 24px', borderRadius: '8px', border: '1.5px solid #0d6e75', backgroundColor: '#ffffff', color: '#0d6e75', fontSize: '13px', fontWeight: '700', cursor: loading ? 'default' : 'pointer', opacity: loading ? 0.6 : 1 }}>
          {loading ? 'جارٍ التحميل…' : 'عرض المزيد'}
        </button>
      )}
      {state.error && (
        <div role="alert" style={{ textAlign: 'center', color: '#b91c1c', fontSize: '12px' }}>{reviewsLoadErrorMessage(state.error)}</div>
      )}
    </div>
  );
}
