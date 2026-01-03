import { t } from '../../i18n/index.js';
import { SimpleHeader } from '../../components/SimpleHeader.js';
import { apiService } from '../../services/api.js';
import { authService } from '../../services/auth.js';
import { showToast } from '../../utils/toast.js';
import { router } from '../../router/index.js';
import { consumeWizardRedirect } from '../../utils/wizardStorage.js';

export class LoginPage {
  constructor() {
    this.header = new SimpleHeader();
  }

  render(container) {
    container.innerHTML = `
      <div class="min-h-screen bg-neutral-100">
        ${this.header.render()}
        
        <div class="max-w-md mx-auto px-4 py-12">
          <div class="bg-white rounded-xl shadow-sm p-8">
            <h1 class="text-3xl font-bold text-center mb-2 text-neutral-800">
              ${t('auth.login_title')}
            </h1>
            <p class="text-center text-neutral-600 mb-8">
              ${t('landing.hero_subtitle')}
            </p>

            <form id="login-form" class="space-y-6">
              <!-- Email -->
              <div>
                <label class="block text-sm font-medium text-neutral-700 mb-2">
                  ${t('auth.email')}
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  required
                  class="input-field"
                  placeholder="exemple@email.com"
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

              <!-- Remember Me & Forgot Password -->
              <div class="flex items-center justify-between text-sm">
                <label class="flex items-center">
                  <input type="checkbox" id="remember_me" class="rounded text-primary-500 focus:ring-primary-400 mr-2 rtl:mr-0 rtl:ml-2">
                  <span class="text-neutral-700">${t('auth.remember_me')}</span>
                </label>
                <a href="/auth/forgot-password" data-link class="text-primary-500 hover:text-primary-600">
                  ${t('auth.forgot_password')}
                </a>
              </div>

              <!-- Submit Button -->
              <button type="submit" id="submit-btn" class="w-full btn-primary">
                ${t('auth.login_btn')}
              </button>

              <!-- Sign Up Link -->
              <p class="text-center text-sm text-neutral-600">
                ${t('auth.no_account')}
                <a href="/auth/register" data-link class="text-primary-500 hover:text-primary-600 font-medium">
                  ${t('auth.signup_btn')}
                </a>
              </p>
            </form>
          </div>

          <!-- Official Login Link -->
          <div class="mt-6 text-center">
            <a href="/officials/login" data-link class="text-secondary-500 hover:text-secondary-600 text-sm font-medium">
              🏛️ ${t('nav.official_login')}
            </a>
          </div>
        </div>
      </div>
    `;

    this.header.mount();
    this.attachEventListeners();
  }

  attachEventListeners() {
    const form = document.getElementById('login-form');
    const submitBtn = document.getElementById('submit-btn');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;

      // Disable button during submission
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<div class="spinner mx-auto"></div>';

      try {
        const response = await apiService.auth.login({ email, password });
        const { access_token, refresh_token } = response.data;

        // Store tokens
        authService.login(access_token, refresh_token, 'citizen');

        // Show success message
        showToast(t('common.success'), 'success');

        // Redirect to citizen dashboard
        setTimeout(() => {
          const redirectTarget = consumeWizardRedirect();
          const destination = redirectTarget?.path || '/citizen/dashboard';
          const state = redirectTarget?.context || undefined;
          router.navigate(destination, { replace: true, state });
        }, 1000);

      } catch (error) {
        submitBtn.disabled = false;
        submitBtn.textContent = t('auth.login_btn');
        
        const message = error.response?.data?.message || t('auth.error_invalid_credentials');
        showToast(message, 'error');
      }
    });
  }

  destroy() {
    // Cleanup
  }
}
