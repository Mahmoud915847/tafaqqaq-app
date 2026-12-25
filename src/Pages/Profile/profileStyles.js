// Shared inline styles of the profile page sections
export const card = {
  backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-color)',
  padding: '28px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
};

export const labelStyle = { display: 'block', fontSize: '13px', fontWeight: '700', color: 'var(--text-main)', marginBottom: '6px' };

export const inputStyle = {
  width: '100%', padding: '11px 14px', borderRadius: '8px', border: '1px solid var(--border-strong)',
  fontSize: '14px', backgroundColor: 'var(--bg-card)', color: 'var(--text-main)', fontFamily: 'inherit',
};

export const hintStyle = { fontSize: '12px', color: 'var(--text-muted)', marginTop: '5px' };

export const primaryButton = (disabled) => ({
  padding: '11px 26px', borderRadius: '8px', backgroundColor: '#0d6e75', color: '#ffffff', border: 'none',
  fontSize: '14px', fontWeight: '700', cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.6 : 1,
});

export const errorBox = {
  backgroundColor: 'var(--danger-bg)', border: '1px solid var(--danger-border)', color: 'var(--danger-text)', borderRadius: '8px',
  padding: '10px 14px', fontSize: '13px', fontWeight: '600', marginBottom: '16px',
};

export const successBox = {
  backgroundColor: 'var(--success-bg)', border: '1px solid var(--success-border)', color: 'var(--success-text)', borderRadius: '8px',
  padding: '10px 14px', fontSize: '13px', fontWeight: '600', marginBottom: '16px',
};

export const emptyBox = { ...card, textAlign: 'center', padding: '40px 24px', color: 'var(--text-muted)', fontSize: '14px' };
