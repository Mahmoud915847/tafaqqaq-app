import { PASSWORD_RULES, MATCH_RULE } from '../api/passwordRules';

// The rules a password must meet, each with a mark that turns from red to green as soon as it is met.
// It opens under the fields while the user is typing in them and folds away when they leave (visible).
//   const pw = useFocusWithin();
//   <div {...pw.bind}> …password fields… </div>
//   <PasswordChecklist password={password} confirm={confirmPassword} visible={pw.focused} />
// confirm is optional: with it, «both fields match» is checked too. style goes on the outer box (for spacing).
export default function PasswordChecklist({ password, confirm, visible, style }) {
  const rules = PASSWORD_RULES.map((rule) => ({ key: rule.key, label: rule.label, ok: rule.test(password) }));
  if (confirm !== undefined) {
    rules.push({ key: MATCH_RULE.key, label: MATCH_RULE.label, ok: password !== '' && password === confirm });
  }

  return (
    <div
      aria-hidden={!visible}
      style={{
        display: 'grid',
        gridTemplateRows: visible ? '1fr' : '0fr',      // animates the height from 0 to the full list
        opacity: visible ? 1 : 0,
        visibility: visible ? 'visible' : 'hidden',     // hidden after the fold, so it can't be tabbed or read
        transition: `grid-template-rows 0.25s ease, opacity 0.2s ease, visibility 0s linear ${visible ? '0s' : '0.25s'}`,
        ...style,
      }}
    >
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, minHeight: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', gap: '6px' }}>
        {rules.map((rule, i) => (
          <li
            key={rule.key}
            style={{
              display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', fontWeight: '600',
              color: rule.ok ? 'var(--success-text)' : 'var(--danger-text)', transition: 'color 0.2s ease',
              // spacing lives on the items, not the list: a folded list must have no height at all
              marginTop: i === 0 ? '10px' : 0, marginBottom: i === rules.length - 1 ? '4px' : 0,
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: '18px', height: '18px', borderRadius: '50%', flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                backgroundColor: rule.ok ? 'var(--success-bg)' : 'var(--danger-bg)', transition: 'background-color 0.2s ease',
              }}
            >
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                {rule.ok ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <path d="M6 6l12 12M18 6L6 18" />}
              </svg>
            </span>
            <span>{rule.label}</span>
            <span className="tq-sr-only">{rule.ok ? '(متحقق)' : '(غير متحقق)'}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
