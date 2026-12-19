// Shared inline styles of the profile page sections
export const card = {
  backgroundColor: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0',
  padding: '28px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
};

export const labelStyle = { display: 'block', fontSize: '13px', fontWeight: '700', color: '#0c232f', marginBottom: '6px' };

export const inputStyle = {
  width: '100%', padding: '11px 14px', borderRadius: '8px', border: '1px solid #cbd5e1',
  fontSize: '14px', backgroundColor: '#ffffff', color: '#1e293b', fontFamily: 'inherit',
};

export const hintStyle = { fontSize: '12px', color: '#64748b', marginTop: '5px' };

export const primaryButton = (disabled) => ({
  padding: '11px 26px', borderRadius: '8px', backgroundColor: '#0d6e75', color: '#ffffff', border: 'none',
  fontSize: '14px', fontWeight: '700', cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.6 : 1,
});

export const errorBox = {
  backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', borderRadius: '8px',
  padding: '10px 14px', fontSize: '13px', fontWeight: '600', marginBottom: '16px',
};

export const successBox = {
  backgroundColor: '#e6f9f0', border: '1px solid #bbf0d3', color: '#15803d', borderRadius: '8px',
  padding: '10px 14px', fontSize: '13px', fontWeight: '600', marginBottom: '16px',
};

export const emptyBox = { ...card, textAlign: 'center', padding: '40px 24px', color: '#64748b', fontSize: '14px' };
