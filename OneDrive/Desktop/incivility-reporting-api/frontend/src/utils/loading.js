const GLOBAL_OVERLAY_ID = 'app-global-loading-overlay';
const GLOBAL_MESSAGE_SELECTOR = '[data-loading-message]';
const DEFAULT_LOADING_MESSAGE = 'Chargement...';

function getDefaultContainer() {
  return document.getElementById('app') || document.body;
}

function ensureGlobalOverlay(message) {
  let overlay = document.getElementById(GLOBAL_OVERLAY_ID);

  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = GLOBAL_OVERLAY_ID;
    overlay.className = 'fixed inset-0 z-50 flex items-center justify-center bg-neutral-900 bg-opacity-60';
    overlay.innerHTML = `
      <div class="flex flex-col items-center gap-4 text-white">
        <div class="spinner" aria-live="polite" aria-busy="true"></div>
        <p class="text-sm font-medium" data-loading-message></p>
      </div>
    `;
    const container = getDefaultContainer();
    container.appendChild(overlay);
  }

  const messageEl = overlay.querySelector(GLOBAL_MESSAGE_SELECTOR);
  if (messageEl) {
    messageEl.textContent = message || DEFAULT_LOADING_MESSAGE;
  }

  overlay.style.display = 'flex';
  return overlay;
}

export function showLoading(targetOrMessage, optionalMessage) {
  if (typeof window === 'undefined') {
    return;
  }

  const isHTMLElement = targetOrMessage instanceof HTMLElement;
  const hasExplicitMessage = typeof optionalMessage === 'string' && optionalMessage.length > 0;
  const messageHint = typeof targetOrMessage === 'string' ? targetOrMessage : (hasExplicitMessage ? optionalMessage : null);

  if (!isHTMLElement) {
    ensureGlobalOverlay(messageHint);
    return;
  }

  const container = targetOrMessage;
  const message = hasExplicitMessage ? optionalMessage : DEFAULT_LOADING_MESSAGE;

  container.innerHTML = `
    <div class="flex flex-col justify-center items-center min-h-[200px] gap-4">
      <div class="spinner" aria-live="polite" aria-busy="true"></div>
      <p class="text-sm text-neutral-gray-700 font-medium">${message}</p>
    </div>
  `;
}

export function hideLoading(target) {
  if (typeof window === 'undefined') {
    return;
  }

  const isHTMLElement = target instanceof HTMLElement;

  if (!isHTMLElement) {
    const overlay = document.getElementById(GLOBAL_OVERLAY_ID);
    if (overlay) {
      overlay.style.display = 'none';
    }
    return;
  }

  const spinner = target.querySelector('.spinner');
  if (spinner && spinner.parentElement) {
    spinner.parentElement.remove();
  }
}
