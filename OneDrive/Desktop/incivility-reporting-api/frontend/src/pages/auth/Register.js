import { t } from '../../i18n/index.js';
import { SimpleHeader } from '../../components/SimpleHeader.js';
import { apiService, api } from '../../services/api.js';
import { authService } from '../../services/auth.js';
import { showToast } from '../../utils/toast.js';
import { router } from '../../router/index.js';
import { config } from '../../config/index.js';

export class RegisterPage {
  constructor() {
    this.header = new SimpleHeader();
    this.municipalities = [];
  }

  async render(container) {
    container.innerHTML = `
      <div class="min-h-screen bg-neutral-100">
        ${this.header.render()}
        
        <div class="max-w-md mx-auto px-4 py-12">
          <div class="bg-white rounded-xl shadow-sm p-8">
            <h1 class="text-3xl font-bold text-center mb-2 text-neutral-800">
              ${t('auth.signup_title')}
            </h1>
            <p class="text-center text-neutral-600 mb-8">
              ${t('landing.btn_signup')}
            </p>

            <form id="register-form" class="space-y-6">
              <!-- Full Name -->
              <div>
                <label class="block text-sm font-medium text-neutral-700 mb-2">
                  ${t('auth.full_name')}
                </label>
                <input
                  type="text"
                  id="full_name"
                  name="full_name"
                  required
                  class="input-field"
                  placeholder="Ahmed Ben Salem"
                />
              </div>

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

              <!-- Municipality -->
              <div>
                <label class="block text-sm font-medium text-neutral-700 mb-2">
                  ${t('auth.municipality')}
                </label>
                <select
                  id="home_municipality_id"
                  name="home_municipality_id"
                  required
                  class="input-field"
                >
                  <option value="">${t('auth.select_municipality')}</option>
                </select>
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
                  minlength="8"
                  class="input-field"
                />
                <p class="text-xs text-neutral-500 mt-1">
                  ${t('auth.password_requirements')}
                </p>
              </div>

              <!-- Confirm Password -->
              <div>
                <label class="block text-sm font-medium text-neutral-700 mb-2">
                  ${t('auth.confirm_password')}
                </label>
                <input
                  type="password"
                  id="confirm_password"
                  name="confirm_password"
                  required
                  class="input-field"
                />
              </div>

              <!-- Terms Acceptance -->
              <label class="flex items-start">
                <input type="checkbox" id="accept_terms" required class="mt-1 rounded text-primary-500 focus:ring-primary-400 mr-2 rtl:mr-0 rtl:ml-2">
                <span class="text-sm text-neutral-700">${t('auth.accept_terms')}</span>
              </label>

              <!-- Submit Button -->
              <button type="submit" id="submit-btn" class="w-full btn-primary">
                ${t('auth.signup_btn')}
              </button>

              <!-- Login Link -->
              <p class="text-center text-sm text-neutral-600">
                ${t('auth.have_account')}
                <a href="/auth/login" data-link class="text-primary-500 hover:text-primary-600 font-medium">
                  ${t('auth.login_btn')}
                </a>
              </p>
            </form>
          </div>
        </div>
      </div>
    `;

    this.header.mount();
    await this.loadMunicipalities();
    this.attachEventListeners();
  }

  async loadMunicipalities() {
    try {
      // Fetch municipalities from backend public endpoint
      const response = await api.get('/reports/public/municipalities');
      this.municipalities = response.data || [];

      const select = document.getElementById('home_municipality_id');
      if (select) {
        // Get current language
        const currentLang = document.documentElement.lang || 'fr';
        
        this.municipalities.forEach(mun => {
          const option = document.createElement('option');
          option.value = mun.id;
          
          // Use name based on current language
          let displayName = mun.name_fr;
          if (currentLang === 'en') {
            displayName = mun.name_en || mun.name_fr;
          } else if (currentLang === 'ar') {
            displayName = mun.name_ar || mun.name_fr;
          }
          
          option.textContent = displayName;
          select.appendChild(option);
        });
      }
    } catch (error) {
      console.error('Failed to load municipalities:', error);
      showToast(t('common.error'), 'error');
    }
  }

  attachEventListeners() {
    const form = document.getElementById('register-form');
    const submitBtn = document.getElementById('submit-btn');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const fullName = document.getElementById('full_name').value.trim();
      const email = document.getElementById('email').value.trim();
      const municipalityId = document.getElementById('home_municipality_id').value;
      const password = document.getElementById('password').value;
      const confirmPassword = document.getElementById('confirm_password').value;

      // Validate passwords match
      if (password !== confirmPassword) {
        showToast('Les mots de passe ne correspondent pas', 'error');
        submitBtn.disabled = false;
        submitBtn.textContent = t('auth.signup_btn');
        return;
      }

      // Validate password strength (at least one uppercase, lowercase, and symbol)
      const passwordRegex = /(?=.*[a-z])(?=.*[A-Z])(?=.*\W)/;
      if (!passwordRegex.test(password)) {
        showToast('Le mot de passe doit contenir une lettre majuscule, minuscule et un symbole', 'error');
        submitBtn.disabled = false;
        submitBtn.textContent = t('auth.signup_btn');
        return;
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        showToast('Veuillez entrer une adresse email valide', 'error');
        submitBtn.disabled = false;
        submitBtn.textContent = t('auth.signup_btn');
        return;
      }

      // Validate full name is not empty
      if (fullName.length < 3) {
        showToast('Veuillez entrer un nom complet valide', 'error');
        submitBtn.disabled = false;
        submitBtn.textContent = t('auth.signup_btn');
        return;
      }

      // Validate municipality is selected
      if (!municipalityId) {
        showToast('Veuillez sélectionner une municipalité', 'error');
        submitBtn.disabled = false;
        submitBtn.textContent = t('auth.signup_btn');
        return;
      }

      // Disable button
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<div class="spinner mx-auto"></div>';

      try {
        const payload = {
          full_name: fullName,
          email: email,
          home_municipality_id: municipalityId,
          password: password,
          verification_redirect_uri: `${config.frontendUrl}/auth/verify-email`
        };
        
        console.log('Sending registration payload:', payload);
        
        await apiService.auth.register(payload);

        // Show success message
        showToast(t('auth.verification_sent'), 'success');

        // Show verification pending screen
        this.showVerificationPending(email);

      } catch (error) {
        submitBtn.disabled = false;
        submitBtn.textContent = t('auth.signup_btn');
        
        console.error('Registration error details:', {
          status: error.response?.status,
          data: error.response?.data,
          message: error.message
        });
        
        let message = t('common.error');
        
        if (error.response?.data?.message) {
          message = error.response.data.message;
        } else if (error.response?.data?.messages) {
          message = 'Erreur de validation: ' + JSON.stringify(error.response.data.messages);
        } else if (error.response?.status === 409) {
          message = 'Cet email est déjà utilisé';
        } else if (error.response?.status === 404) {
          message = 'Municipalité non trouvée';
        } else if (error.response?.status === 400) {
          message = 'Erreur de validation: ' + (error.response.data?.message || 'Données invalides');
        }
        
        showToast(message, 'error');
      }
    });
  }

  showVerificationPending(email) {
    const container = document.getElementById('register-form').parentElement;
    container.innerHTML = `
      <div class="text-center">
        <div class="w-20 h-20 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <span class="text-5xl">✉️</span>
        </div>
        <h2 class="text-2xl font-bold mb-4">${t('auth.verification_sent')}</h2>
        <p class="text-neutral-600 mb-2">${t('auth.check_email')}</p>
        <p class="text-lg font-medium text-primary-500 mb-6">${email}</p>
        <p class="text-sm text-neutral-500 mb-8">
          Cliquez sur le lien dans l'email pour activer votre compte.
        </p>
        <button onclick="window.location.reload()" class="btn-outline">
          ${t('auth.resend_email')}
        </button>
      </div>
    `;
  }

  destroy() {
    // Cleanup
  }
}
