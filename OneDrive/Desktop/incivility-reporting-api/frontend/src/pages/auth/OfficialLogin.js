import { t } from '../../i18n/index.js';
import { SimpleHeader } from '../../components/SimpleHeader.js';
import { apiService } from '../../services/api.js';
import { authService } from '../../services/auth.js';
import { showToast } from '../../utils/toast.js';
import { router } from '../../router/index.js';

export class OfficialLoginPage {
  constructor() {
    this.header = new SimpleHeader();
  }

  render(container) {
    container.innerHTML = `
      <div class="min-h-screen bg-neutral-100">
        ${this.header.render()}
        
        <div class="max-w-md mx-auto px-4 py-12">
          <div class="bg-white rounded-xl shadow-sm p-8">
            <div class="text-center mb-8">
              <div class="text-6xl mb-4">🏛️</div>
              <h1 class="text-3xl font-bold text-neutral-800 mb-2">
                ${t('auth.official_login_title')}
              </h1>
              <p class="text-neutral-600">
                ${t('auth.official_access_notice')}
              </p>
            </div>

            <form id="official-login-form" class="space-y-6">
              <!-- Email -->
              <div>
                <label class="block text-sm font-medium text-neutral-700 mb-2">
                  ${t('auth.official_email')}
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  required
                  class="input-field"
                  placeholder="official@municipality.tn"
                />
              </div>

              <!-- Password -->
              <div>
                <label class="block text-sm font-medium text-neutral-700 mb-2">
                  ${t('auth.password')}
                </label>
                <input
                  type="password"
                  id="password"
                  name="password"
                  required
                  class="input-field"
                />
              </div>

              <!-- Submit Button -->
              <button type="submit" id="submit-btn" class="w-full btn-secondary h-10">
                🔐 ${t('auth.official_login_btn')}
              </button> 

              <!-- Help Text -->
              <p class="text-center text-xs text-neutral-500">
                ${t('auth.first_time')} ${t('auth.first_time_instructions')}
              </p>
            </form>

            <!-- First-time connection -->
            <div class="mt-4 text-center">
              <button id="first-time-btn" class="text-sm text-primary-600 hover:underline">${t('auth.first_time_button') || 'First-time connection'}</button>
            </div>

            <!-- Verify Code Modal -->
            <div id="verifyModal" class="hidden fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
              <div class="bg-white rounded-lg p-6 w-full max-w-md mx-4">
                <h3 class="text-lg font-semibold mb-4">${t('auth.verify_code_title') || 'Enter verification code'}</h3>
                <form id="verify-code-form" class="space-y-4">
                  <div>
                    <label class="block text-sm font-medium text-neutral-700">${t('auth.official_email')}</label>
                    <input type="email" id="verify-email" class="input-field" required />
                  </div>
                  <div>
                    <label class="block text-sm font-medium text-neutral-700">${t('auth.verification_code')}</label>
                    <input type="text" id="verify-code" class="input-field" required maxlength="6" />
                  </div>
                  <div class="flex gap-3">
                    <button type="button" id="verify-cancel" class="btn-secondary h-10 flex-1">${t('common.cancel') || 'Cancel'}</button>
                    <button type="submit" id="verify-submit" class="btn-primary h-10 flex-1">${t('auth.verify') || 'Verify'}</button>
                  </div> 
                </form>
              </div>
            </div>
          </div>

          <!-- Back to Citizen Login -->
          <div class="mt-6 text-center">
            <a href="/auth/login" data-link class="text-primary-500 hover:text-primary-600 text-sm font-medium">
              ${t('auth.back_to_citizen_login')}
            </a>
          </div>
        </div>
      </div>
    `;

    this.header.mount();
    this.attachEventListeners();
  }

  attachEventListeners() {
    const form = document.getElementById('official-login-form');
    const submitBtn = document.getElementById('submit-btn');

    const firstTimeBtn = document.getElementById('first-time-btn');
    const verifyModal = document.getElementById('verifyModal');
    const verifyForm = document.getElementById('verify-code-form');
    const verifyCancel = document.getElementById('verify-cancel');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;

      submitBtn.disabled = true;
      submitBtn.innerHTML = '<div class="spinner mx-auto"></div>';

      try {
        const response = await apiService.officials.login({ email, password });
        const { access_token, refresh_token, role, department_key } = response.data;

        // Store tokens and role
        authService.login(access_token, refresh_token, role, department_key);

        // Reset button state before redirect
        submitBtn.disabled = false;
        submitBtn.innerHTML = `🔐 ${t('auth.official_login_btn')}`;

        showToast(t('auth.login_success'), 'success');

        // Redirect based on role
        setTimeout(() => {
          router.navigate(authService.getRoleDashboardPath(), { replace: true });
        }, 1000);

      } catch (error) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = `🔐 ${t('auth.official_login_btn')}`;
        
        const message = error.response?.data?.message || t('auth.error_invalid_credentials');
        showToast(message, 'error');
      }
    });

    // First-time connection flow
    firstTimeBtn?.addEventListener('click', () => {
      verifyModal.classList.remove('hidden');
    });

    verifyCancel?.addEventListener('click', () => {
      verifyModal.classList.add('hidden');
    });

    verifyForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('verify-email').value.trim();
      const code = document.getElementById('verify-code').value.trim();
      const submit = document.getElementById('verify-submit');
      submit.disabled = true;
      try {
        await apiService.officials.verifyCode({ email, code });
        showToast(t('auth.verify_success') || 'Verification successful', 'success');
        verifyModal.classList.add('hidden');
        // Navigate to complete setup page with email param
        router.navigate(`/officials/complete-setup?email=${encodeURIComponent(email)}`);
      } catch (err) {
        const msg = err.response?.data?.message || t('auth.verify_failed') || 'Verification failed';
        showToast(msg, 'error');
      } finally {
        submit.disabled = false;
      }
    });
  }

  destroy() {
    // Reset button state if component is destroyed during loading
    const submitBtn = document.getElementById('submit-btn');
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `🔐 ${t('auth.official_login_btn')}`;
    }
  }
}
