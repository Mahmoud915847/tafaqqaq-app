// The «failed to load» card: what went wrong (in Arabic) and a retry button.
//   <LoadError message={officeErrorMessage(err)} onRetry={() => setReloadKey((k) => k + 1)} />
// message: the Arabic text from the page's own error-message function. title: optional headline.
export default function LoadError({ message, onRetry, title = 'تعذّر تحميل البيانات' }) {
  return (
    <div
      role="alert"
      style={{
        backgroundColor: 'var(--bg-card)', borderRadius: '14px', border: '1px solid var(--danger-border)',
        padding: '36px 24px', textAlign: 'center',
      }}
    >
      <div
        aria-hidden="true"
        style={{
          width: '48px', height: '48px', borderRadius: '50%', margin: '0 auto 14px',
          backgroundColor: 'var(--danger-bg)', color: 'var(--danger-text)', display: 'flex', alignItems: 'center',
          justifyContent: 'center', fontSize: '24px', fontWeight: '800',
        }}
      >
        !
      </div>
      <div style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '6px' }}>{title}</div>
      {message && <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: '0 0 18px', lineHeight: 1.8 }}>{message}</p>}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="tq-btn-outline"
          style={{
            padding: '9px 22px', borderRadius: '8px', border: '1.5px solid #0d6e75',
            backgroundColor: 'var(--bg-card)', color: 'var(--primary-text)', fontSize: '13px', fontWeight: '700', cursor: 'pointer',
          }}
        >
          إعادة المحاولة
        </button>
      )}
    </div>
  );
}
