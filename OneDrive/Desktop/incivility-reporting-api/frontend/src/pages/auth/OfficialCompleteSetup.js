import { t } from '../../i18n/index.js';
import { SimpleHeader } from '../../components/SimpleHeader.js';
import { apiService } from '../../services/api.js';
import { authService } from '../../services/auth.js';
import { showToast } from '../../utils/toast.js';
import { router } from '../../router/index.js';

export class OfficialCompleteSetupPage {
  constructor() {
    this.header = new SimpleHeader();
  }

  async render(container, params = {}) {
    const emailParam = params.email || new URLSearchParams(window.location.search).get('email') || '';
    container.innerHTML = `
      <div class="min-h-screen bg-neutral-100">
        ${this.header.render()}
        <div class="max-w-md mx-auto px-4 py-12">
          <div class="bg-white rounded-xl shadow-sm p-8">
            <h1 class="text-2xl font-semibold mb-4">${t('auth.complete_setup_title') || 'Complete account setup'}</h1>
            <form id="complete-setup-form" class="space-y-4">
              <div>
                <label class="block text-sm font-medium text-neutral-700">${t('auth.official_email')}</label>
                <input type="email" id="setup-email" class="input-field" required value="${emailParam}" />
              </div>

              <div>
                <label class="block text-sm font-medium text-neutral-700">${t('auth.password')}</label>
                <input type="password" id="setup-password" class="input-field" required />
              </div>

              <div>
                <label class="block text-sm font-medium text-neutral-700">${t('auth.home_municipality')}</label>
                <select id="setup-home-municipality" class="input-field"></select>
              </div>

              <div class="flex gap-3">
                <button type="button" id="setup-cancel" class="btn-secondary flex-1">${t('common.cancel') || 'Cancel'}</button>
                <button type="submit" id="setup-submit" class="btn-primary flex-1">${t('auth.complete_setup_btn') || 'Complete setup'}</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    `;

    this.header.mount();
    this.attachListeners();
    this.loadMunicipalities();
  }

  attachListeners() {
    document.getElementById('setup-cancel')?.addEventListener('click', () => {
      router.navigate('/officials/login');
    });

    document.getElementById('complete-setup-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('setup-email').value.trim();
      const password = document.getElementById('setup-password').value;
      const home_municipality_id = document.getElementById('setup-home-municipality').value;
      const submitBtn = document.getElementById('setup-submit');
      submitBtn.disabled = true;

      try {
        // 1) Set password
        await apiService.officials.setPassword({ email, password });

        // 2) Set home municipality and receive tokens
        const resp = await apiService.officials.setHomeMunicipality({ email, password, home_municipality_id });
        const data = resp.data || resp;

        if (data && data.access_token && data.refresh_token) {
          const role = data.official?.role || 'mayor';
          const department = data.official?.department_key || null;
          authService.login(data.access_token, data.refresh_token, role, department);
          showToast(t('auth.complete_setup_success') || 'Setup complete. Redirecting...', 'success');
          router.navigate(authService.getRoleDashboardPath());
        } else {
          showToast(t('auth.complete_setup_success') || 'Setup complete. Please login.', 'success');
          router.navigate('/officials/login');
        }
      } catch (err) {
        const msg = err.response?.data?.message || t('auth.complete_setup_failed') || 'Setup failed';
        showToast(msg, 'error');
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  async loadMunicipalities() {
    try {
      const resp = await apiService.municipalities.getAll();
      const list = resp.data || resp || [];
      const sel = document.getElementById('setup-home-municipality');
      sel.innerHTML = list.map(m => `<option value="${m.id}">${m.name_en || m.name}</option>`).join('');
    } catch (err) {
      console.error('Failed to load municipalities', err);
    }
  }
}

export default OfficialCompleteSetupPage;
