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
                Accès réservé aux responsables municipaux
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
              <button type="submit" id="submit-btn" class="w-full btn-secondary">
                🔐 ${t('auth.official_login_btn')}
              </button>

              <!-- Help Text -->
              <p class="text-center text-xs text-neutral-500">
                ${t('auth.first_time')} Utilisez le lien d'invitation reçu par email.
              </p>
            </form>
          </div>

          <!-- Back to Citizen Login -->
          <div class="mt-6 text-center">
            <a href="/auth/login" data-link class="text-primary-500 hover:text-primary-600 text-sm font-medium">
              ← Connexion citoyen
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

        showToast('Connexion réussie', 'success');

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
  }

  destroy() {
    // Cleanup
  }
}
