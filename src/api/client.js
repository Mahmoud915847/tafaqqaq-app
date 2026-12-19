const API_URL = import.meta.env.VITE_API_URL;

const TOKEN_KEY = 'tafaqqad_token';
const USER_KEY = 'tafaqqad_user';

// ---------- saved login ----------
export function saveSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY));
  } catch {
    return null;
  }
}

// Changes some fields of the saved user (after the profile was edited) and tells the navbar / portal header.
const USER_EVENT = 'tafaqqad-user-change';
export function updateSavedUser(patch) {
  const user = getUser();
  if (!user) return;
  localStorage.setItem(USER_KEY, JSON.stringify({ ...user, ...patch }));
  window.dispatchEvent(new Event(USER_EVENT));
}

// Calls fn whenever updateSavedUser changes the saved user. Returns the function that stops listening.
export function onUserChange(fn) {
  window.addEventListener(USER_EVENT, fn);
  return () => window.removeEventListener(USER_EVENT, fn);
}

// The name shown in the navbar and headers: the nickname when there is one, else the full name.
export function displayName(user) {
  return (user?.nickname || user?.fullName || '').trim();
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

// ---------- reading errors ----------
function firstValidationMessage(data) {
  // ASP.NET validation errors look like: { errors: { Email: ["..."], Password: ["..."] } }
  if (!data || !data.errors) return null;
  const first = Object.values(data.errors)[0];
  return Array.isArray(first) ? first[0] : null;
}

// ---------- the one function every page uses ----------
// api('/auth/login', { method: 'POST', body: { email, password } })
// api('/office-requests', { method: 'POST', form: formData })      <- file uploads
export async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: form ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });
  } catch {
    // the server is off, the address is wrong, or the browser blocked the call
    throw { status: 0, message: 'تعذّر الاتصال بالخادم. تأكد أنه يعمل.' };
  }

  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    // an old or invalid token: forget it, so the pages treat the user as logged out
    if (res.status === 401 && token) clearSession();

    throw {
      status: res.status,
      code: data?.code,          // e.g. EMAIL_NOT_VERIFIED
      message: data?.message ?? firstValidationMessage(data) ?? 'حدث خطأ غير متوقع.',
      errors: data?.errors,
      retryAfterSeconds: data?.retryAfterSeconds,   // only on 429 from the rate limiter
    };
  }

  return data;
}

// ---------- files that need the login token ----------
// An <img src> can't send the Authorization header, so we fetch the file ourselves and use the Blob.
// path is a server-root path exactly as the API returns it, e.g. '/api/report-photos/{id}'
// (it already contains /api, so it is joined to the server origin, not to VITE_API_URL).
// Returns the Blob. Errors have the same shape as api().
export async function apiBlob(path) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${new URL(API_URL).origin}${path}`, { headers });
  } catch {
    throw { status: 0, message: 'تعذّر الاتصال بالخادم. تأكد أنه يعمل.' };
  }

  if (!res.ok) {
    if (res.status === 401 && token) clearSession();

    let data;
    try {
      data = JSON.parse(await res.text());
    } catch {
      data = null;                   // not JSON (or empty)
    }
    throw {
      status: res.status,
      code: data?.code,
      message: data?.message ?? 'حدث خطأ غير متوقع.',
    };
  }

  return res.blob();
}
