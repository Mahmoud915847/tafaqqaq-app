import { api } from './client';

// ---------- password reset (no login needed) ----------

// POST /auth/forgot-password -> always 200, so nobody can discover which emails exist.
// A link (valid 1 hour, works once) is emailed only to an active account.
export function forgotPassword(email) {
  return api('/auth/forgot-password', { method: 'POST', body: { email } });
}

// One reset email per 60 seconds: the server enforces it per account; this remembers it in the browser so the page can say so.
const RESET_KEY = 'tafaqqad_reset_sent_at';
export const RESET_COOLDOWN_SECONDS = 60;

export function markResetSent() {
  try { sessionStorage.setItem(RESET_KEY, String(Date.now())); } catch { /* not remembered: the server still limits */ }
}

// Seconds left before another reset email may be requested (0 = now)
export function resetWaitSeconds(now = Date.now()) {
  let sentAt = 0;
  try { sentAt = Number(sessionStorage.getItem(RESET_KEY)) || 0; } catch { /* nothing remembered */ }
  return Math.max(0, Math.ceil((sentAt + RESET_COOLDOWN_SECONDS * 1000 - now) / 1000));
}

// POST /auth/reset-password -> 400 = the link is invalid, expired or already used
export function resetPassword(token, password) {
  return api('/auth/reset-password', { method: 'POST', body: { token, password } });
}

// ---------- register form ----------

// GET /auth/email-available?email=... -> { available: true|false }; 400 = not a valid email; 429 = asked too often
export function isEmailAvailable(email) {
  return api(`/auth/email-available?email=${encodeURIComponent(email)}`).then((res) => res.available);
}

// ---------- the logged-in account ----------

// GET /auth/me -> { id, fullName, email, role }
export function getMe() {
  return api('/auth/me');
}

// ---------- errors ----------

// One Arabic message for the errors any auth call can return
export function authErrorMessage(err) {
  if (err?.status === 0) return err.message;                 // server unreachable (already Arabic)
  if (err?.status === 429) {
    const minutes = Math.max(1, Math.ceil((err.retryAfterSeconds ?? 60) / 60));
    return `حاولت كثيراً، حاول مجدداً بعد ${minutes} دقيقة.`;
  }
  return 'حدث خطأ غير متوقع. حاول مرة أخرى.';
}
