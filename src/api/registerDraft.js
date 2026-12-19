// What the client typed on the register page, kept only in memory so that «تعديل البريد الإلكتروني» on the OTP page
// can bring the form back filled in. It is never written to localStorage or the router state (it holds the password),
// so a page reload, or the OTP step succeeding, drops it.
let draft = null;

export function saveRegisterDraft(values) {
  draft = { ...values };
}

export function getRegisterDraft() {
  return draft;
}

export function clearRegisterDraft() {
  draft = null;
}
