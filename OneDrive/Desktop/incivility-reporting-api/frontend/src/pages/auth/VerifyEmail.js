import { t, getCurrentLanguage } from '../../i18n/index.js';
import { SimpleHeader } from '../../components/SimpleHeader.js';
import { apiService } from '../../services/api.js';
import { authService } from '../../services/auth.js';
import { showToast } from '../../utils/toast.js';
import { router } from '../../router/index.js';

const CODE_REGEX = /^\d{6}$/;

export class VerifyEmailPage {
  constructor() {
    this.header = new SimpleHeader();
    const storedAttempts = parseInt(sessionStorage.getItem('pendingVerificationRemaining') || '3', 10);
    this.remainingAttempts = Number.isNaN(storedAttempts) ? 3 : storedAttempts;
  }

  render(container) {
    const email = sessionStorage.getItem('pendingVerificationEmail');
    if (!email) {
      showToast(t('auth.verification_context_missing'), 'error');
      router.navigate('/auth/register');
      return;
    }

    const expiresAtRaw = sessionStorage.getItem('pendingVerificationExpiresAt');
    const currentLanguage = getCurrentLanguage();
    const attemptsLabel = t('auth.code_attempts_left', { count: this.remainingAttempts });
    const expiryNotice = t('auth.code_expiry_notice');
    const expiresAtDate = expiresAtRaw ? new Date(expiresAtRaw) : null;
    const expiryTime = expiresAtDate && !Number.isNaN(expiresAtDate.getTime())
      ? t('auth.code_expires_at', { time: expiresAtDate.toLocaleTimeString(currentLanguage) })
      : '';
    const expiryText = expiryTime ? `${expiryNotice} ${expiryTime}` : expiryNotice;

    container.innerHTML = `
      <div class="min-h-screen bg-neutral-100">
        ${this.header.render()}
        <div class="max-w-md mx-auto px-4 py-12">
          <div class="bg-white rounded-xl shadow-sm p-8">
            <h1 class="text-3xl font-bold text-center mb-2 text-neutral-800">
              ${t('auth.verification_sent')}
            </h1>
            <p class="text-center text-neutral-600 mb-6">
              ${t('auth.code_instructions')}
            </p>
            <div class="text-center mb-6">
              <p class="text-neutral-600">${t('auth.check_email')}</p>
              <p id="verification-email" class="text-lg font-medium text-primary-500">${email}</p>
            </div>

            <form id="verify-code-form" class="space-y-6">
              <div>
                <label class="block text-sm font-medium text-neutral-700 mb-2" for="verification_code">
                  ${t('auth.code_label')}
                </label>
                <input
                  type="text"
                  id="verification_code"
                  name="verification_code"
                  required
                  maxlength="6"
                  inputmode="numeric"
                  pattern="\\d{6}"
                  class="input-field text-center tracking-[0.4em]"
                  placeholder="${t('auth.code_placeholder')}"
                />
                <p class="text-xs text-neutral-500 mt-2" id="code-expiry">${expiryText}</p>
              </div>

              <button type="submit" class="w-full btn-primary h-10" id="submit-code-btn">
                ${t('auth.submit_code')}
              </button>
            </form>

            <div class="mt-8 text-center space-y-2">
              <p id="attempts-left" class="text-sm text-neutral-500">${attemptsLabel}</p>
              <button
                id="resend-code-btn"
                class="btn-outline w-full h-10"
                ${this.remainingAttempts <= 0 ? 'disabled' : ''}
              >
                ${t('auth.resend_email')}
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    this.header.mount();
    this.attachHandlers(email);
  }

  attachHandlers(email) {
    const form = document.getElementById('verify-code-form');
    const codeInput = document.getElementById('verification_code');
    const submitBtn = document.getElementById('submit-code-btn');
    const resendBtn = document.getElementById('resend-code-btn');
    const attemptsLabelEl = document.getElementById('attempts-left');
    const expiryLabelEl = document.getElementById('code-expiry');

    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      const code = codeInput.value.trim();
      if (!CODE_REGEX.test(code)) {
        showToast(t('auth.code_invalid'), 'error');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.innerHTML = '<div class="spinner mx-auto"></div>';

      try {
        const response = await apiService.auth.verifyEmail({ email, code });
        const { access_token: accessToken, refresh_token: refreshToken } = response?.data || {};

        if (!accessToken || !refreshToken) {
          throw new Error('Missing tokens in verification response');
        }

        authService.login(accessToken, refreshToken, 'citizen');
        sessionStorage.removeItem('pendingVerificationEmail');
        sessionStorage.removeItem('pendingVerificationExpiresAt');
        sessionStorage.removeItem('pendingVerificationRemaining');
        sessionStorage.removeItem('pendingVerificationLanguage');

        showToast(t('auth.verification_success'), 'success');
        router.navigate('/citizen/dashboard');
      } catch (error) {
        submitBtn.disabled = false;
        submitBtn.textContent = t('auth.submit_code');

        const status = error.response?.status;
        const message = error.response?.data?.message || error.message;

        if (status === 400 && message?.toLowerCase().includes('expired')) {
          showToast(t('auth.code_expired'), 'error');
        } else if (status === 400) {
          showToast(t('auth.code_invalid'), 'error');
        } else if (status === 404) {
          showToast(t('auth.verification_context_missing'), 'error');
          router.navigate('/auth/register');
        } else {
          showToast(message || t('common.error'), 'error');
        }
      }
    });

    resendBtn.addEventListener('click', async (event) => {
      event.preventDefault();

      if (this.remainingAttempts <= 0) {
        showToast(t('auth.resend_limit_reached'), 'error');
        return;
      }

      resendBtn.disabled = true;
      resendBtn.innerHTML = '<div class="spinner mx-auto"></div>';

      try {
        const response = await apiService.auth.resendVerification({ email });
        const { expires_at: expiresAt, remaining_attempts: remainingAttempts } = response?.data || {};

        if (typeof remainingAttempts === 'number') {
          this.remainingAttempts = remainingAttempts;
          sessionStorage.setItem('pendingVerificationRemaining', String(this.remainingAttempts));
        }

        if (expiresAt) {
          sessionStorage.setItem('pendingVerificationExpiresAt', expiresAt);
          const expiresAtDate = new Date(expiresAt);
          if (!Number.isNaN(expiresAtDate.getTime())) {
            const timeLabel = expiresAtDate.toLocaleTimeString(getCurrentLanguage());
            expiryLabelEl.textContent = `${t('auth.code_expiry_notice')} ${t('auth.code_expires_at', { time: timeLabel })}`;
          }
        }

        attemptsLabelEl.textContent = t('auth.code_attempts_left', { count: this.remainingAttempts });
        showToast(t('auth.resend_email_sent'), 'success');
      } catch (error) {
        const status = error.response?.status;
        const message = error.response?.data?.message || error.message;

        if (status === 429) {
          this.remainingAttempts = 0;
          attemptsLabelEl.textContent = t('auth.code_attempts_left', { count: this.remainingAttempts });
          showToast(t('auth.resend_limit_reached'), 'error');
        } else if (status === 404) {
          showToast(t('auth.verification_context_missing'), 'error');
          router.navigate('/auth/register');
        } else {
          showToast(message || t('common.error'), 'error');
        }
      } finally {
        resendBtn.textContent = t('auth.resend_email');
        resendBtn.disabled = this.remainingAttempts <= 0;
      }
    });
  }

  destroy() {
    // Cleanup if needed in future
  }
}
