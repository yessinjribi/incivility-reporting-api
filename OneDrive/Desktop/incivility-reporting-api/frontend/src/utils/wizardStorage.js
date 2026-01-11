const DRAFT_KEY = 'reportWizardDraft';
const REDIRECT_KEY = 'reportWizardRedirect';
const DRAFT_VERSION = 1;
const DAY_IN_MS = 24 * 60 * 60 * 1000;

function hasWindow() {
  return typeof window !== 'undefined' && typeof window.sessionStorage !== 'undefined';
}

function safeParse(value) {
  if (!value) {
    return null;
  }
  try {
    return JSON.parse(value);
  } catch (error) {
    console.warn('Unable to parse report wizard state:', error);
    return null;
  }
}

export function saveWizardDraft(payload) {
  if (!hasWindow()) {
    return;
  }

  const draft = {
    version: DRAFT_VERSION,
    timestamp: Date.now(),
    ...payload
  };

  try {
    window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch (error) {
    console.warn('Unable to persist report wizard state:', error);
  }
}

export function loadWizardDraft() {
  if (!hasWindow()) {
    return null;
  }

  const raw = window.sessionStorage.getItem(DRAFT_KEY);
  const draft = safeParse(raw);
  if (!draft || draft.version !== DRAFT_VERSION) {
    return null;
  }

  if (draft.timestamp && Date.now() - draft.timestamp > DAY_IN_MS) {
    window.sessionStorage.removeItem(DRAFT_KEY);
    return null;
  }

  return draft;
}

export function clearWizardDraft() {
  if (!hasWindow()) {
    return;
  }
  window.sessionStorage.removeItem(DRAFT_KEY);
}

export function setWizardRedirect(path, context = {}) {
  if (!hasWindow()) {
    return;
  }

  const payload = {
    path,
    context,
    createdAt: Date.now()
  };

  console.log('[WizardStorage] Setting redirect:', payload);
  try {
    window.sessionStorage.setItem(REDIRECT_KEY, JSON.stringify(payload));
    console.log('[WizardStorage] Redirect stored successfully');
  } catch (error) {
    console.warn('Unable to persist wizard redirect target:', error);
  }
}

export function consumeWizardRedirect() {
  if (!hasWindow()) {
    return null;
  }

  const raw = window.sessionStorage.getItem(REDIRECT_KEY);
  const redirect = safeParse(raw);
  console.log('[WizardStorage] Consuming redirect:', redirect);
  if (!redirect) {
    return null;
  }

  // Check if redirect is too old (same as draft expiration)
  if (redirect.createdAt && Date.now() - redirect.createdAt > DAY_IN_MS) {
    console.log('[WizardStorage] Redirect expired, removing');
    window.sessionStorage.removeItem(REDIRECT_KEY);
    return null;
  }

  window.sessionStorage.removeItem(REDIRECT_KEY);
  console.log('[WizardStorage] Redirect consumed and removed from storage');
  return redirect;
}

export function hasWizardRedirect() {
  if (!hasWindow()) {
    return false;
  }

  const raw = window.sessionStorage.getItem(REDIRECT_KEY);
  const redirect = safeParse(raw);
  return Boolean(redirect);
}
