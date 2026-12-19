// The password rules, shown live by PasswordChecklist and checked again when the form is submitted.
// The backend checks 8 to 100 characters, one letter and one number; «starts with a capital letter» is a frontend-only rule.
export const PASSWORD_RULES = [
  { key: 'capital', label: 'يبدأ بحرف إنجليزي كبير (A-Z)', test: (p) => /^[A-Z]/.test(p) },
  { key: 'length', label: '8 أحرف على الأقل', test: (p) => p.length >= 8 },
  { key: 'letter', label: 'حرف إنجليزي واحد على الأقل (A-Z)', test: (p) => /[A-Za-z]/.test(p) },
  { key: 'digit', label: 'رقم واحد على الأقل (0-9)', test: (p) => /\d/.test(p) },
];

export const PASSWORD_MESSAGE = 'كلمة المرور يجب أن تبدأ بحرف إنجليزي كبير، وتكون 8 أحرف على الأقل، وتحتوي على حرف ورقم.';

export const isPasswordValid = (p) => p.length <= 100 && PASSWORD_RULES.every((rule) => rule.test(p));

export const MATCH_RULE = { key: 'match', label: 'كلمتا المرور متطابقتان' };
