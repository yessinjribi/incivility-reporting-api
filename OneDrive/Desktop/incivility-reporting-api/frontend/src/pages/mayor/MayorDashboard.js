/**
 * Mayor Dashboard
 * Municipality-wide analytics, AI suggestions, budget tracking, and approval workflows
 */

import i18next from 'i18next';
import { translations } from '../../i18n/translations.js';
import { config } from '../../config/index.js';
import flatpickr from 'flatpickr';
import 'flatpickr/dist/flatpickr.css';
import 'flatpickr/dist/l10n/fr.js';
import apiService from '../../services/api';
import { showToast } from '../../utils/toast';
import { showLoading, hideLoading } from '../../utils/loading';
import { formatDate } from '../../utils/dateFormatter';
import { StatusBadge, SeverityBadge } from '../../components/StatusBadge';
import { authService } from '../../services/auth';
import { router } from '../../router/index';

// Safe translation helper: returns fallback when key missing
function local(key, fallback, vars) {
  try {
    const v = i18next.t(key, vars || {});
    return (v && v !== key) ? v : (fallback || key);
  } catch (e) {
    return fallback || key;
  }
}

// Date utility functions
function formatFrench(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

function parseFrenchToIso(frenchDate) {
  if (!frenchDate) return null;
  const parts = frenchDate.split('/');
  if (parts.length !== 3) return null;
  const [day, month, year] = parts;
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
}

export class MayorDashboard {
  constructor() {
    this.stats = null;
    this.recentReports = [];
    this.aiSuggestions = [];
    this.locallyAllocatedCases = new Set();
    try {
      const json = localStorage.getItem('mayor_allocated_cases');
      if (json) JSON.parse(json).forEach(id => this.locallyAllocatedCases.add(id));
    } catch (e) { /* ignore */ }
  }

  getLocalizedMunicipalityName(name) {
    if (!name) return '';
    const lang = (i18next.language || 'fr').split('-')[0];
    // Simple mapping for known municipalities
    const municipalityMap = {
      'Ksibet el-Médiouni': {
        fr: 'Ksibet el-Médiouni',
        en: 'Ksibet el-Médiouni',
        ar: 'قصيبة المديوني'
      }
      // Add more as needed
    };
    const mapping = municipalityMap[name];
    return mapping ? (mapping[lang] || name) : name;
  }

  async render() {
    const t = i18next.t.bind(i18next);

    return `
      <div class="min-h-screen bg-light-gray py-8">
        <div class="max-w-7xl mx-auto px-4">
          <!-- Header -->
          <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
            <div>
              <h1 class="text-3xl font-bold text-dark-gray">${t('mayor.dashboard')}</h1>
              <p class="text-neutral-gray-600 mt-2">${t('mayor.welcome')}</p>
            </div>
            <div class="flex items-center gap-3">
              <button id="create-official-in-header" class="btn-primary h-10 inline-flex items-center justify-center text-sm font-semibold">➕ ${t('mayor.createOfficial') || 'Create Official'}</button>
              <button id="manage-budget-btn" class="btn-secondary h-10 px-4 text-sm font-semibold inline-flex items-center justify-center text-center" style="min-width:140px;max-width:40%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${t('mayor.manageBudgetTitle') || t('mayor.manageBudget') || 'Gérer le budget'}</button>
              <button id="mayor-dashboard-logout" class="btn-outline h-10 inline-flex items-center justify-center text-sm font-semibold">
                <span class="text-center w-full">${t('nav.logout')}</span>
              </button>
            </div>
          </div>

          <!-- Stats Controls -->
          <div class="mb-6">
            <div class="flex items-end gap-4 flex-wrap">
              <div class="flex items-center gap-3">
                <div class="flex flex-col text-sm">
                  <label class="text-xs text-neutral-gray-600 mb-1">${t('mayor.startDateLabel')}</label>
                  <input type="text" id="stats-start-date" placeholder="${t('mayor.datePlaceholder') || 'JJ/MM/AAAA'}" class="input-field h-10 w-40 text-sm" />
                </div>
                <div class="flex flex-col text-sm">
                  <label class="text-xs text-neutral-gray-600 mb-1">${t('mayor.endDateLabel')}</label>
                  <input type="text" id="stats-end-date" placeholder="${t('mayor.datePlaceholder') || 'JJ/MM/AAAA'}" class="input-field h-10 w-40 text-sm" />
                </div>
              </div>

              <div class="flex items-center gap-2">
                <button id="stats-last-7" class="inline-flex items-center justify-center h-10 w-12 text-sm btn-outline box-border leading-none py-2 px-3">${t('mayor.quickRange.last7')}</button>
                <button id="stats-last-30" class="inline-flex items-center justify-center h-10 w-12 text-sm btn-outline box-border leading-none py-2 px-3">${t('mayor.quickRange.last30')}</button>
                <button id="stats-last-90" class="inline-flex items-center justify-center h-10 w-12 text-sm btn-outline box-border leading-none py-2 px-3">${t('mayor.quickRange.last90')}</button>
                <button id="apply-stats-range" class="inline-flex items-center justify-center h-10 w-36 text-sm btn-secondary box-border leading-none py-2 px-3">${t('mayor.apply')}</button>
                <button id="stats-reset" class="inline-flex items-center justify-center h-10 w-36 text-sm btn-outline box-border leading-none py-2 px-3">${t('mayor.reset')}</button>
              </div>
            </div>
          </div>

          <!-- Stats Grid -->
          <div id="statsGrid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            ${this.renderSkeletonCards(4)}
          </div>

          <!-- Centered More Analytics Button (same color as Appliquer) -->
            <div class="mb-6 flex justify-center">
              <button id="more-analytics-btn" onclick="window.router.navigateTo('/mayor/analytics')" class="btn-secondary h-12 w-56 inline-flex items-center justify-center text-base whitespace-nowrap">
                ${t('mayor.moreAnalytic') || 'Plus de statistiques'}
              </button>
            </div>

            <div class="mb-6">
              <div class="bg-white rounded-lg shadow-sm p-6">
                <h4 class="text-sm font-medium text-dark-gray">${local('mayor.alerts', 'Alertes')}</h4>
                <div id="budgetAlertsList" class="mt-2"><p class="text-sm text-neutral-gray-500">${local('mayor.noAlerts', 'Aucune alerte')}</p></div>
              </div>
            </div>

          <!-- Main Grid: Recent Reports (left) + AI Suggestions (right) + Sidebar -->
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <!-- Recent Reports (left) -->
              <div>
                <div class="bg-white rounded-lg shadow-sm p-6 h-80 flex flex-col">
                  <div class="flex justify-between items-center mb-4">
                    <h2 class="text-xl font-semibold text-dark-gray">${t('mayor.recentReports')}</h2>
                    <div class="flex items-center gap-3">
                      <select id="recent-department-filter" class="input-field text-sm w-1/2 h-10 text-center">
                        <option value="">${t('mayor.allDepartments') || 'All departments'}</option>
                        <option value="parks_green_spaces">${t('departments.parks_green_spaces')}</option>
                        <option value="urban_planning">${t('departments.urban_planning')}</option>
                        <option value="sanitation_health">${t('departments.sanitation_health')}</option>
                        <option value="shared_services">${t('departments.shared_services')}</option>
                      </select>
                      <div id="recent-quick-range" class="flex items-center gap-2">
                        <button id="recent-last-7" class="inline-flex items-center justify-center h-10 px-3 text-sm btn-outline">7j</button>
                        <button id="recent-last-30" class="inline-flex items-center justify-center h-10 px-3 text-sm btn-outline">30j</button>
                        <button id="recent-last-90" class="inline-flex items-center justify-center h-10 px-3 text-sm btn-outline">90j</button>
                      </div>
                    </div>
                  </div>
                  <div id="recentReportsContainer" class="flex-1 overflow-auto"></div>
                </div>
              </div>

              <!-- AI Suggestions (right) -->
              <div>
                <div class="bg-white rounded-lg shadow-sm p-6 h-80 flex flex-col">
                  <h2 class="text-xl font-semibold text-dark-gray mb-4">${t('mayor.dataDrivenRecommendations') || 'Recommandations prioritaires'}</h2>
                  <div id="aiSuggestionsContainer" class="flex-1 overflow-auto"></div>
                </div>
              </div>
            </div>

            <!-- Sidebar widgets below: Resources and Pending approvals split the screen with scrollable content -->
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
              <div class="bg-white rounded-lg shadow-sm p-6 h-96 flex flex-col">
                <div class="flex items-center justify-between mb-2">
                  <h3 class="font-semibold text-dark-gray">🚛 ${t('mayor.quickActions')}</h3>
                </div>
                <div id="quickResourcesContainer" class="flex-1 overflow-auto mt-2 space-y-2"></div>
              </div>

              <div class="bg-white rounded-lg shadow-sm p-6 h-96 flex flex-col">
                <h3 class="font-semibold text-dark-gray mb-4">⏳ ${t('mayor.pendingApprovals')}</h3>
                <div id="approvalsContainer" class="flex-1 overflow-auto"></div>
              </div>
            </div>
        </div>
      </div>
      <!-- Create Official Modal -->
      <div id="createOfficialModal" class="hidden fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
            <div class="bg-white rounded-lg p-6 w-full max-w-lg mx-4">
          <h3 class="text-lg font-semibold mb-4">${t('mayor.createOfficial') || 'Create Official'}</h3>
          <form id="create-official-form" class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-neutral-700">${t('auth.official_email') || 'Email'}</label>
              <input type="email" id="create-email" class="input-field" required />
            </div>
            <div>
              <label class="block text-sm font-medium text-neutral-700">${t('auth.full_name') || 'Full name'}</label>
              <input type="text" id="create-fullname" class="input-field" required />
            </div>
            <div id="municipality-field-container" style="display: block;">
              <label class="block text-sm font-medium text-neutral-700">${t('mayor.workMunicipality') || 'Work municipality'}</label>
              <div id="create-work-municipality-display" class="text-sm text-neutral-gray-700 py-2 hidden"></div>
              <div id="create-work-municipality-container"></div>
              <input type="hidden" id="create-work-municipality-hidden" />
            </div>
            <div>
              <label class="block text-sm font-medium text-neutral-700">${t('mayor.departmentKey') || 'Department'}</label>
              <select id="create-department-key" class="input-field">
                <option value="parks_green_spaces">${t('departments.parks_green_spaces') || 'Parks & Green Spaces'}</option>
                <option value="urban_planning">${t('departments.urban_planning') || 'Urban Planning'}</option>
                <option value="sanitation_health">${t('departments.sanitation_health') || 'Sanitation & Health'}</option>
                <option value="shared_services">${t('departments.shared_services') || 'Shared Services'}</option>
              </select>
            </div>
            <div class="flex items-center gap-3">
              <input type="checkbox" id="create-is-dept-head" />
              <label class="text-sm">${t('mayor.isDepartmentHead') || 'Is department head'}</label>
            </div>
            <div class="flex gap-3">
              <button type="button" id="create-cancel" class="btn-secondary flex-1">${t('common.cancel') || 'Cancel'}</button>
              <button type="submit" id="create-submit" class="btn-primary flex-1">${t('mayor.create') || 'Create'}</button>
            </div>
          </form>
        </div>
      </div>
        <!-- Resource Modals -->
        <div id="setResourceModal" class="hidden fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div class="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 class="text-lg font-semibold mb-4">${i18next.t('mayor.setLevel') || 'Set Level'}</h3>
            <form id="set-resource-form" class="space-y-4">
              <input type="hidden" id="set-resource-id" />
              <div>
                <label class="block text-sm font-medium text-neutral-700">${i18next.t('mayor.quantity') || 'Quantity'}</label>
                <input type="number" id="set-resource-quantity" class="input-field" min="0" step="1" />
              </div>
              <div class="flex gap-3 justify-end">
                <button type="button" id="set-resource-cancel" class="btn-secondary">${i18next.t('common.cancel') || 'Cancel'}</button>
                <button type="submit" id="set-resource-save" class="btn-primary">${i18next.t('common.save') || 'Save'}</button>
              </div>
            </form>
          </div>
        </div>

          <div id="assignResourceModal" class="hidden fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div class="bg-white rounded-lg p-6 w-full max-w-lg mx-4">
            <h3 class="text-lg font-semibold mb-4">${i18next.t('mayor.assignToIncident') || 'Assign to Incident'}</h3>
            <form id="assign-resource-form" class="space-y-4">
              <input type="hidden" id="assign-resource-id" />
              <div>
                <label class="block text-sm font-medium text-neutral-700">${i18next.t('mayor.selectIncident') || 'Select validated incident'}</label>
                <select id="assign-incident-select" class="input-field w-full"></select>
              </div>
              <div class="flex gap-3 justify-end">
                <button type="button" id="assign-resource-cancel" class="btn-secondary">${i18next.t('common.cancel') || 'Cancel'}</button>
                <button type="submit" id="assign-resource-save" class="btn-primary">${i18next.t('common.confirm') || 'Confirm'}</button>
              </div>
            </form>
          </div>
        </div>
        </div>

        <!-- Allocation Errors Modal -->
        <div id="allocationErrorsModal" class="hidden fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div class="bg-white rounded-lg p-6 w-full max-w-lg mx-4">
            <h3 id="allocationErrorsTitle" class="text-lg font-semibold mb-4">${local('mayor.allocationErrors','Allocation issues')}</h3>
            <div id="allocationErrorsList" class="text-sm text-neutral-gray-700 mb-4 max-h-48 overflow-auto"></div>
            <div class="flex gap-3 justify-end">
              <button id="allocationErrorsDismiss" class="btn-secondary">${local('common.dismiss','Dismiss')}</button>
              <button id="allocationErrorsTopup" class="btn-primary">${local('mayor.openSetLevel','Top-up inventory')}</button>
            </div>
          </div>
        </div>
    `;
  }

  async init() {
    const app = document.getElementById('app');
    app.innerHTML = await this.render();
    const t = i18next.t.bind(i18next);

    const logoutBtn = document.getElementById('mayor-dashboard-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        authService.logout();
        showToast(t('nav.logout'), 'success');
        router.navigate('/');
      });
    }

    // Update department option labels (modal + recent filter) and subscribe to language changes
    const updateDepartmentOptions = () => {
      try {
        const lang = i18next.language || (i18next.options && i18next.options.lng) || 'fr';
        console.log('updateDepartmentOptions: running for lang=', lang);
        const selIds = ['create-department-key','recent-department-filter'];
        selIds.forEach(id => {
          const sel = document.getElementById(id);
          if (!sel) return;
          Array.from(sel.options).forEach(opt => {
            try {
              if (!opt || typeof opt.value !== 'string') return;
              if (opt.value === '') {
                // keep placeholder/select all option
                if (id === 'recent-department-filter') opt.textContent = t('mayor.allDepartments') || opt.textContent;
                return;
              }
              const key = `departments.${opt.value}`;
              const key2 = `department.${opt.value}`;
              let name = null;
              try {
                // Prefer explicit lookup in the current language (avoid fallback to 'fr')
                if (i18next.exists && i18next.exists(key, { lng: lang })) {
                  name = i18next.t(key, { lng: lang });
                  console.log('updateDepartmentOptions: use i18next key', key, '->', name);
                } else if (i18next.exists && i18next.exists(key2, { lng: lang })) {
                  name = i18next.t(key2, { lng: lang });
                  console.log('updateDepartmentOptions: use i18next key', key2, '->', name);
                } else {
                  // Try static translations object for exact language
                  name = translations[lang] && translations[lang].translation && (translations[lang].translation.departments && translations[lang].translation.departments[opt.value] || translations[lang].translation.department && translations[lang].translation.department[opt.value]);
                  if (name) console.log('updateDepartmentOptions: use static translations', opt.value, '->', name);
                }
              } catch (e) { /* ignore */ }
              if (!name) name = opt.textContent || opt.value;
              console.log('updateDepartmentOptions: set', id, opt.value, '->', name);
              opt.textContent = name;
            } catch (e) { /* ignore per-option errors */ }
          });
        });
      } catch (e) { console.warn('Failed to update department options', e); }
    };

    // Initial update and subscribe
    try { updateDepartmentOptions(); } catch (e) {}
    if (i18next && typeof i18next.on === 'function') i18next.on('languageChanged', updateDepartmentOptions);

    // Update suggestions and title when language changes
    const updateSuggestionsAndTitle = () => {
      try {
        this.renderAISuggestions();
        // Update the suggestions title
        const titleEl = document.querySelector('#aiSuggestionsContainer').parentElement.querySelector('h2');
        if (titleEl) {
          titleEl.textContent = i18next.t('mayor.dataDrivenRecommendations', 'Priority Recommendations');
        }
      } catch (e) { console.warn('Failed to update suggestions and title on language change', e); }
    };
    if (i18next && typeof i18next.on === 'function') i18next.on('languageChanged', updateSuggestionsAndTitle);

    // Update recent reports when language changes
    const updateRecentReports = () => {
      try {
        this.renderRecentReports();
      } catch (e) { console.warn('Failed to update recent reports on language change', e); }
    };
    if (i18next && typeof i18next.on === 'function') i18next.on('languageChanged', updateRecentReports);

    // Manage budget button in header
    const manageBtn = document.getElementById('manage-budget-btn');
    if (manageBtn) {
      manageBtn.addEventListener('click', () => router.navigate('/mayor/budget'));
    }

    // Load data
    // Initialize stats controls and load initial data
    this.initStatsControls();
    await Promise.all([
      this.loadStats(),
      this.loadRecentReports(),
      this.loadAISuggestions(),
      this.loadBudget(),
      this.loadPendingApprovals(),
      this.loadQuickResources()
    ]);

    // Attach create official handlers
    this.attachCreateOfficialHandlers();

    // recent 'view all' removed because dashboard lists incidents directly

    // Attach handlers for recent filters (quick-range buttons + department select)
    this.attachRecentFiltersHandlers();
    // Attach handlers for quick resources area
    this.attachQuickResourcesHandlers();
  }

  async loadQuickResources() {
    try {
      // ask for available resources; backend may accept a param like available=true
      const resp = await apiService.mayor.getResources({ available: true, per_page: 50 });
      const resources = resp.data?.resources || resp.resources || resp || [];
      this.renderQuickResources(resources);
      // reattach handlers for newly rendered buttons
      try { this.attachQuickResourcesHandlers(); } catch (e) { /* ignore */ }
    } catch (err) {
      console.error('Failed to load quick resources:', err);
      // fallback empty
      this.renderQuickResources([]);
      try { this.attachQuickResourcesHandlers(); } catch (e) { /* ignore */ }
    }
  }

  renderQuickResources(resources) {
    const t = i18next.t.bind(i18next);
    const container = document.getElementById('quickResourcesContainer');
    if (!container) return;

    if (!resources || resources.length === 0) {
      container.innerHTML = `<p class="text-neutral-gray-500 text-sm text-center py-4">${t('common.noResources') || 'No available resources'}</p>`;
      return;
    }

    container.innerHTML = `
      <div class="space-y-2">
        ${resources.map(r => `
          <div class="flex items-center justify-between p-2 border rounded bg-white">
            <div class="flex-1 min-w-0">
              <p class="text-sm font-medium text-dark-gray truncate">${this.getLocalizedName(r)}</p>
              <p class="text-xs text-neutral-gray-500">${r.department || ''}</p>
            </div>
              <div class="flex items-center gap-3 ml-3">
              <span class="text-sm font-medium ${ (r.quantity_on_hand || 0) > 0 ? 'text-green-600' : 'text-red-600'}">${r.quantity_on_hand || 0}</span>
              <button data-resource-id="${r.resource_id}" class="btn-secondary btn-set-level flex items-center justify-center text-center text-xs h-8 px-2">${i18next.t('mayor.setLevel') || 'Set Level'}</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  getLocalizedName(item) {
    if (!item) return '';
    // First try to use our translation mapping
    const translatedName = i18next.t(`common.resources.${item.name}`, item.name);
    if (translatedName !== item.name) {
      return translatedName;
    }
    // Fallback to the original logic
    const langFull = i18next.language || '';
    const lang = (langFull || '').split('-')[0];
    // prefer explicit lang field, then fallbacks
    return item[`name_${lang}`] || item.name_fr || item.name_en || item.name_ar || item.name || item.title || item.key || item.id || '';
  }

  attachQuickResourcesHandlers() {
    const container = document.getElementById('quickResourcesContainer');
    if (!container) return;

    // Delegate buttons inside quick resources list
    container.querySelectorAll('.btn-set-level').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = btn.getAttribute('data-resource-id');
        this.openSetLevelModal(id);
      });
    });

    container.querySelectorAll('.btn-assign-incident').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = btn.getAttribute('data-resource-id');
        this.openAssignModal(id);
      });
    });
  }

  openSetLevelModal(resourceId) {
    const modal = document.getElementById('setResourceModal');
    const hid = document.getElementById('set-resource-id');
    const qty = document.getElementById('set-resource-quantity');
    if (!modal || !hid || !qty) return;
    hid.value = resourceId || '';
    // Prefill with current total if present in DOM
    let currentTotal = '';
    const el = document.querySelector(`[data-resource-id="${resourceId}"]`);
    if (el) {
      try {
        const span = el.closest('.flex')?.querySelector('span');
        if (span) currentTotal = span.textContent.trim().split('/')[0] || '';
      } catch (e) { currentTotal = ''; }
    }
    // If a suggestedTopup was provided as second arg, accept it via arguments
    const suggestedTopup = (arguments && arguments[1]) ? Number(arguments[1]) : null;
    if (suggestedTopup && suggestedTopup > 0) {
      // If currentTotal is numeric, prefill with current + suggested, else prefill suggested
      const curNum = Number(currentTotal) || 0;
      qty.value = curNum + suggestedTopup;
    } else {
      qty.value = currentTotal || '';
    }
    modal.classList.remove('hidden'); modal.style.display = 'flex';

    const cancel = document.getElementById('set-resource-cancel');
    cancel?.addEventListener('click', () => { modal.classList.add('hidden'); modal.style.display = 'none'; }, { once: true });

    const form = document.getElementById('set-resource-form');
    if (form) {
      form.onsubmit = async (ev) => {
        ev.preventDefault();
        const resourceIdField = document.getElementById('set-resource-id').value;
        const q = Number(document.getElementById('set-resource-quantity').value) || 0;
        if (!resourceIdField) { showToast(i18next.t('common.error') || 'Invalid resource', 'error'); return; }
        try {
          showLoading();
          await apiService.mayor.updateResource(resourceIdField, { quantity_on_hand: q });
          showToast(i18next.t('mayor.setLevelSuccess') || 'Resource level updated', 'success');
          modal.classList.add('hidden'); modal.style.display = 'none';
          await this.loadQuickResources();
        } catch (err) {
          console.error('Failed to set resource level', err);
          const msg = err?.response?.data?.message || i18next.t('common.error') || 'Failed';
          showToast(msg, 'error');
        } finally { hideLoading(); }
      };
    }
  }

  async openAssignModal(resourceId) {
    const modal = document.getElementById('assignResourceModal');
    const hid = document.getElementById('assign-resource-id');
    const sel = document.getElementById('assign-incident-select');
    if (!modal || !hid || !sel) return;
    hid.value = resourceId;
    sel.innerHTML = `<option>${i18next.t('common.loading') || 'Loading...'}</option>`;
    modal.classList.remove('hidden'); modal.style.display = 'flex';

    // Load incidents that are validated or beyond (assigned / in_progress / resolved)
    try {
      const resp = await apiService.mayor.getReports({ per_page: 200 });
      const list = (resp.data && resp.data.reports) ? resp.data.reports : (resp.reports || resp || []);
      const allowed = new Set(['validated', 'assigned', 'in_progress', 'resolved']);
      const filtered = (list || []).filter(r => allowed.has((r.status || '').toString()));
      const options = (filtered || []).map(r => {
        const caseId = r.case_id || r.id || r.caseId || '';
        return `<option value="${caseId}">${r.title || caseId} — ${r.municipality_name || ''}</option>`;
      }).join('');
      sel.innerHTML = options || `<option value="">${i18next.t('mayor.noValidatedIncidents') || 'No validated incidents'}</option>`;
    } catch (err) {
      console.warn('Failed to load incidents, falling back to recent reports', err);
      try {
        const r2 = await apiService.mayor.getRecentReports({ per_page: 200 });
        const list = r2.reports || [];
        const allowed = new Set(['validated', 'assigned', 'in_progress', 'resolved']);
        const filtered = (list || []).filter(x => allowed.has((x.status || '').toString()));
        sel.innerHTML = (filtered.map(r => {
          const caseId = r.case_id || r.id || r.caseId || '';
          return `<option value="${caseId}">${r.title || caseId}</option>`;
        }).join('')) || `<option value="">${i18next.t('mayor.noValidatedIncidents') || 'No validated incidents'}</option>`;
      } catch (e) {
        sel.innerHTML = `<option value="">${i18next.t('mayor.noValidatedIncidents') || 'No validated incidents'}</option>`;
      }
    }

    const cancel = document.getElementById('assign-resource-cancel');
    cancel?.addEventListener('click', () => { modal.classList.add('hidden'); modal.style.display = 'none'; });

    const form = document.getElementById('assign-resource-form');
    if (form) {
      form.onsubmit = async (ev) => {
        ev.preventDefault();
        const incidentId = document.getElementById('assign-incident-select').value;
        if (!incidentId) { showToast(i18next.t('mayor.selectIncidentRequired') || 'Select an incident', 'error'); return; }
        try {
          showLoading();
          // Use defaults from DB where possible
          const payload = { case_id: incidentId, use_defaults: true };
          const resp = await apiService.mayor.allocateResources(payload);
          // backend may return errors array for partial failures
          const errors = resp.data?.errors || resp.errors || [];
          if (errors && errors.length > 0) {
            // Populate allocation errors modal with clean lines and suggested top-up amounts
            const listEl = document.getElementById('allocationErrorsList');
            listEl.innerHTML = errors.map(e => {
              const name = e.resource_name || e.resource_id || e.resourceId || 'Unknown';
              // Try to parse numbers from error message if available
              const match = (e.error || '').match(/available:\s*(\d+(?:\.\d+)?),?\s*requested:\s*(\d+(?:\.\d+)?)/i);
              let available = null, requested = null, topup = null;
              if (match) { available = Number(match[1]); requested = Number(match[2]); topup = Math.max(0, Math.ceil(requested - available)); }
              // Use localized template if available
              const message = (available !== null && requested !== null)
                ? local('mayor.insufficientQuantity', `Insufficient quantity (available: ${available}, requested: ${requested})`, { available, requested })
                : (e.error || local('mayor.unknownAllocationError','Allocation error'));
              const suggested = (topup && topup > 0) ? (local('mayor.suggestedTopup','Suggested top-up: {{topup}}', { topup }) ) : '';
              return `<div class="mb-2"><div class="font-medium">${name}</div><div class="text-xs text-neutral-gray-600">${message}</div><div class="text-xs text-neutral-gray-500">${suggested}</div></div>`;
            }).join('');

            // store first failing resource id and suggested topup on modal buttons for later
            const first = errors[0];
            const modalBtn = document.getElementById('allocationErrorsTopup');
            modalBtn.dataset.resourceId = first?.resource_id || first?.resourceId || '';
            // parse suggested topup for first
            const m = (first?.error || '').match(/available:\s*(\d+(?:\.\d+)?),?\s*requested:\s*(\d+(?:\.\d+)?)/i);
            modalBtn.dataset.suggestedTopup = m ? String(Math.max(0, Math.ceil(Number(m[2]) - Number(m[1])))) : '';

            document.getElementById('allocationErrorsModal')?.classList.remove('hidden');
            // Wire modal buttons (dismiss + topup)
            document.getElementById('allocationErrorsDismiss')?.addEventListener('click', () => {
              document.getElementById('allocationErrorsModal')?.classList.add('hidden');
            }, { once: true });

            document.getElementById('allocationErrorsTopup')?.addEventListener('click', (e) => {
              const rid = e.currentTarget.dataset.resourceId;
              const suggested = Number(e.currentTarget.dataset.suggestedTopup) || null;
              document.getElementById('allocationErrorsModal')?.classList.add('hidden');
              // Open setResourceModal prefilled for top-up
              this.openSetLevelModal(rid, suggested);
            }, { once: true });
          } else {
            showToast(i18next.t('mayor.allocateSuccess') || 'Resources allocated', 'success');
            document.getElementById('allocationErrorsModal')?.classList.add('hidden');
          }
          modal.classList.add('hidden'); modal.style.display = 'none';
          await this.loadQuickResources();
        } catch (err) {
          console.error('Failed to allocate resources', err);
          const msg = err?.response?.data?.message || i18next.t('common.error') || 'Failed';
          showToast(msg, 'error');
        } finally { hideLoading(); }
      };
    }
  }

  attachCreateOfficialHandlers() {
    const headerCreateBtn = document.getElementById('create-official-in-header');
    const modal = document.getElementById('createOfficialModal');
    const cancel = document.getElementById('create-cancel');
    const form = document.getElementById('create-official-form');

    if (!modal || !form) return;

    let currentUser = null;

    const openModal = async () => {
      try {
        const meResp = await apiService.officialsSelf.me();
        const me = meResp.data || meResp;
        currentUser = me;

        const resp = await apiService.municipalities.getAll();
        const list = resp.data || resp || [];
        let sel = document.getElementById('create-work-municipality');
        const display = document.getElementById('create-work-municipality-display');
        const hidden = document.getElementById('create-work-municipality-hidden');

        const municipalityFieldContainer = document.getElementById('municipality-field-container');
        const container = document.getElementById('create-work-municipality-container');
        
        console.log('Debug - User role:', me?.role, 'Municipality ID:', me?.work_municipality_id);
        console.log('Debug - Container found:', !!municipalityFieldContainer);
        
        if (me && me.role && me.role.toUpperCase() === 'MAYOR' && me.work_municipality_id) {
          console.log('Debug - Hiding municipality field for mayor');
          // Hide entire municipality field for mayors
          if (municipalityFieldContainer) {
            municipalityFieldContainer.style.display = 'none';
            municipalityFieldContainer.style.visibility = 'hidden';
            municipalityFieldContainer.setAttribute('aria-hidden', 'true');
          }
          
          // Set hidden value to mayor's municipality
          if (hidden) hidden.value = String(me.work_municipality_id);
        } else {
          console.log('Debug - Showing municipality field for non-mayor');
          // Show municipality field for non-mayors
          if (municipalityFieldContainer) {
            municipalityFieldContainer.style.display = 'block';
          }
          
          // Create select for non-mayors
          if (container) {
            container.innerHTML = '';
            const newSel = document.createElement('select');
            newSel.id = 'create-work-municipality';
            newSel.className = 'input-field';
            newSel.innerHTML = list.map(m => `<option value="${m.id}">${m.name_en || m.name_fr || m.name}</option>`).join('');
            container.appendChild(newSel);
          }
        }
      } catch (err) {
        console.error('Failed to load municipalities or current user', err);
      }
      modal.classList.remove('hidden');
    };

    if (headerCreateBtn) headerCreateBtn.addEventListener('click', openModal);

    cancel.addEventListener('click', () => modal.classList.add('hidden'));

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submit = document.getElementById('create-submit');
      submit.disabled = true;
      // Determine work municipality: prefer hidden input (set for mayors), fall back to select
      const hiddenMun = document.getElementById('create-work-municipality-hidden')?.value;
      const selectedMun = document.getElementById('create-work-municipality')?.value;
      const workMunId = hiddenMun && hiddenMun.length > 0 ? hiddenMun : selectedMun;

      const payload = {
        email: document.getElementById('create-email').value.trim(),
        full_name: document.getElementById('create-fullname').value.trim(),
        work_municipality_id: workMunId,
        department_key: document.getElementById('create-department-key').value,
        is_department_head: document.getElementById('create-is-dept-head').checked
      };
      try {
        const resp = await apiService.officialsAdmin.invite(payload);
        showToast('Invitation sent', 'success');
        modal.classList.add('hidden');
      } catch (err) {
        const msg = err.response?.data?.message || 'Failed to invite official';
        showToast(msg, 'error');
      } finally {
        submit.disabled = false;
      }
    });
  }

  initStatsControls() {
    const startInput = document.getElementById('stats-start-date');
    const endInput = document.getElementById('stats-end-date');
    const applyBtn = document.getElementById('apply-stats-range');
    const last7Btn = document.getElementById('stats-last-7');
    const last30Btn = document.getElementById('stats-last-30');
    const last90Btn = document.getElementById('stats-last-90');
    const resetBtn = document.getElementById('stats-reset');

    // Helpers for French DD/MM/YYYY display
    const formatFrench = (iso) => {
      try {
        const d = new Date(iso);
        if (isNaN(d.getTime())) return '';
        const dd = String(d.getDate()).padStart(2,'0');
        const mm = String(d.getMonth()+1).padStart(2,'0');
        const yyyy = d.getFullYear();
        return `${dd}/${mm}/${yyyy}`;
      } catch (e) { return ''; }
    };
    const parseFrenchToIso = (s) => {
      if (!s || typeof s !== 'string') return null;
      const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
      if (!m) return null;
      const dd = m[1], mm = m[2], yyyy = m[3];
      const iso = `${yyyy}-${mm}-${dd}`;
      const d = new Date(iso);
      if (isNaN(d.getTime())) return null;
      return iso;
    };

    // Set defaults: last 7 days (display as DD/MM/YYYY)
    const now = new Date();
    const prior = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    startInput.value = formatFrench(prior.toISOString().slice(0,10));
    endInput.value = formatFrench(now.toISOString().slice(0,10));

    // Initialize flatpickr with French format (only pass locale when defined)
    try {
      const isFr = (i18next.language || '').startsWith('fr');
      if (startInput) {
        const opts = { dateFormat: 'd/m/Y', defaultDate: startInput.value };
        if (isFr) opts.locale = 'fr';
        flatpickr(startInput, opts);
      }
      if (endInput) {
        const opts2 = { dateFormat: 'd/m/Y', defaultDate: endInput.value };
        if (isFr) opts2.locale = 'fr';
        flatpickr(endInput, opts2);
      }
    } catch (e) {
      console.warn('flatpickr init failed for mayor dashboard', e);
    }

    applyBtn?.addEventListener('click', async () => {
      const s = parseFrenchToIso(startInput.value);
      const e = parseFrenchToIso(endInput.value);
      if (!s || !e) {
        showToast('Veuillez sélectionner une plage de dates au format JJ/MM/AAAA', 'error');
        return;
      }
      await this.loadStats({ start_date: s, end_date: e });
    });

    last7Btn?.addEventListener('click', async () => {
      const now = new Date();
      const prior = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      startInput.value = formatFrench(prior.toISOString().slice(0,10));
      endInput.value = formatFrench(now.toISOString().slice(0,10));
      await this.loadStats({ start_date: parseFrenchToIso(startInput.value), end_date: parseFrenchToIso(endInput.value) });
    });

    last30Btn?.addEventListener('click', async () => {
      const now = new Date();
      const prior = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      startInput.value = formatFrench(prior.toISOString().slice(0,10));
      endInput.value = formatFrench(now.toISOString().slice(0,10));
      await this.loadStats({ start_date: parseFrenchToIso(startInput.value), end_date: parseFrenchToIso(endInput.value) });
    });

    last90Btn?.addEventListener('click', async () => {
      const now = new Date();
      const prior = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
      startInput.value = formatFrench(prior.toISOString().slice(0,10));
      endInput.value = formatFrench(now.toISOString().slice(0,10));
      await this.loadStats({ start_date: parseFrenchToIso(startInput.value), end_date: parseFrenchToIso(endInput.value) });
    });

    resetBtn?.addEventListener('click', async () => {
      // Reset to default last 7 days
      const now = new Date();
      const prior = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      startInput.value = formatFrench(prior.toISOString().slice(0,10));
      endInput.value = formatFrench(now.toISOString().slice(0,10));
      await this.loadStats({ start_date: parseFrenchToIso(startInput.value), end_date: parseFrenchToIso(endInput.value) });
    });
  }

  async loadStats(params = {}) {
    try {
      const response = await apiService.mayor.getStats(params);
      this.stats = response.stats;
      this.renderStats();
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  }

  renderStats() {
    const t = i18next.t.bind(i18next);
    const container = document.getElementById('statsGrid');
    if (!container || !this.stats) return;

    const stats = [
      { label: t('mayor.totalReports'), value: this.stats.total_reports || 0, icon: '📋', color: 'blue' },
      { label: t('mayor.activeIncidents'), value: this.stats.active_incidents || 0, icon: '🚨', color: 'orange' },
      { label: t('mayor.resolvedThisMonth') || 'Résolus', value: this.stats.resolved_count || 0, icon: '✓', color: 'green' },
      { label: t('mayor.avgResolutionTime'), value: `${this.stats.avg_resolution_hours || 0}h`, icon: '⏱', color: 'purple' }
    ];

    container.innerHTML = stats.map(stat => `
      <div class="bg-white rounded-lg shadow-sm p-6">
        <div class="flex items-center justify-between mb-2">
          <span class="text-2xl">${stat.icon}</span>
          <span class="text-3xl font-bold text-${stat.color}-600">${stat.value}</span>
        </div>
        <p class="text-neutral-gray-600 text-sm">${stat.label}</p>
      </div>
    `).join('');
  }

  async loadRecentReports(params = {}) {
    try {
      const defaultParams = { per_page: 100, page: 1 };
      const merged = Object.assign({}, defaultParams, params);
      console.log('MayorDashboard: loading recent reports with', merged);
      const response = await apiService.mayor.getRecentReports(merged);
      this.recentReports = response.reports || [];
      console.log('MayorDashboard: received', (response.reports || []).length, 'reports');
      this.renderRecentReports();
      // Re-attach handlers in case DOM was updated elsewhere
      this.attachRecentFiltersHandlers();
      if (this._recentTriggeredByQuickRange) {
        try {
          const n = (response.reports || []).length;
          const message = n === 0 ? i18next.t('mayor.noReports', 'No recent reports') : i18next.t('mayor.reportsLoaded', '{{count}} reports loaded', { count: n });
          showToast(message, 'info');
        } catch (e) {}
        this._recentTriggeredByQuickRange = false;
      }
    } catch (error) {
      console.error('Failed to load recent reports:', error);
    }
  }

  attachRecentFiltersHandlers() {
    console.log('MayorDashboard: attachRecentFiltersHandlers invoked');
    const tryAttach = () => {
      try {
        const quickRangeContainer = document.getElementById('recent-quick-range');
        const recentDept = document.getElementById('recent-department-filter');

        if (quickRangeContainer && !quickRangeContainer.__mayorAttached) {
          quickRangeContainer.addEventListener('click', (e) => {
            const btn = e.target.closest('button');
            if (!btn) return;
            const id = btn.id;
            console.log('MayorDashboard: quick-range clicked', id);
            if (id === 'recent-last-7') return this.applyRecentRange(7);
            if (id === 'recent-last-30') return this.applyRecentRange(30);
            if (id === 'recent-last-90') return this.applyRecentRange(90);
          });
          quickRangeContainer.__mayorAttached = true;
          console.log('MayorDashboard: attached quick-range handler');
        }

        if (recentDept && !recentDept.__mayorDeptAttached) {
          recentDept.addEventListener('change', (e) => {
            console.debug('MayorDashboard: department select changed', recentDept.value);
            return this.applyRecentRange(7);
          });
          recentDept.__mayorDeptAttached = true;
          console.log('MayorDashboard: attached department select handler');
        }

        // Return true if either element was found/attached
        return !!(quickRangeContainer || recentDept);
      } catch (err) {
        console.error('Failed to attach recent filters handlers', err);
        return false;
      }
    };

    // Try immediately, otherwise poll briefly for DOM elements
    if (tryAttach()) return;

    let attempts = 0;
    const interval = setInterval(() => {
      attempts += 1;
      const attached = tryAttach();
      if (attached || attempts >= 20) {
        clearInterval(interval);
        if (!attached) {
          // Final fallback: document-level listener (property-guarded)
          if (!document.__mayorQuickRangeAttached) {
            document.addEventListener('click', (e) => {
              const btn = e.target.closest('button');
              if (!btn) return;
              const id = btn.id;
              if (id === 'recent-last-7' || id === 'recent-last-30' || id === 'recent-last-90') {
                      console.log('MayorDashboard: fallback quick-range clicked', id);
                if (id === 'recent-last-7') return this.applyRecentRange(7);
                if (id === 'recent-last-30') return this.applyRecentRange(30);
                if (id === 'recent-last-90') return this.applyRecentRange(90);
              }
            });
            document.__mayorQuickRangeAttached = true;
            console.log('MayorDashboard: attached fallback quick-range handler');
          }
        }
      }
    }, 250);
  }

  async applyRecentRange(days) {
    try {
      const recentDept = document.getElementById('recent-department-filter');
      const toISODate = (d) => d.toISOString().slice(0, 10);
      const now = new Date();
      const prior = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
      const params = { start_date: toISODate(prior), end_date: toISODate(now), per_page: 100 };
      const deptVal = recentDept?.value;
      if (deptVal) params.department_key = deptVal;
      console.log('MayorDashboard: applyRecentRange', days, params);
      this._recentTriggeredByQuickRange = true;
      await this.loadRecentReports(params);
    } catch (err) {
      console.error('applyRecentRange failed', err);
    }
  }

  renderRecentReports() {
    const t = i18next.t.bind(i18next);
    const container = document.getElementById('recentReportsContainer');
    if (!container) return;

    if (this.recentReports.length === 0) {
      container.innerHTML = `<p class="text-neutral-gray-500 text-center py-4">${t('mayor.noReports', 'No recent reports')}</p>`;
      return;
    }

    // Ensure most-recent first
    try {
      this.recentReports.sort((a, b) => {
        const da = new Date(a.created_at || a.updated_at || a.id || 0).getTime();
        const db = new Date(b.created_at || b.updated_at || b.id || 0).getTime();
        return db - da;
      });
    } catch (e) {
      // ignore sort errors
    }

    const items = this.recentReports.map(report => {
      const badge = StatusBadge(report.status) || '';
      const title = report.title || '';
      const desc = report.description || '';
      const muni = this.getLocalizedMunicipalityName(report.municipality_name);
      const date = formatDate(report.created_at);
      const colorClass = this.getSeverityColorClass(report.severity);
      const caseId = report.case_id || report.id;
      // Debug: log allocation-related flags for problematic reports
      if (caseId === 'TUN-2026-01031203-BD045B') {
        console.log('MayorDashboard: report debug', {
          caseId,
          resources_allocated: report.resources_allocated,
          allocated: report.allocated,
          resources_array_length: report.resources ? report.resources.length : undefined,
          allocations_length: report.allocations ? report.allocations.length : undefined,
          report
        });
      }
      const boostedExists = Boolean(
        report.is_boosted ||
        (Array.isArray(report.status_history) && report.status_history.some(s => s.action === 'priority_boosted')) ||
        (report.manual_priority_boost && Number(report.manual_priority_boost) > 0)
      );

      // Allocation logic:
      // - resolved/archived: always show label
      // - validated/assigned/in_progress: show button (if not allocated) or label (if allocated)
      // - other statuses: show nothing
      const status = (report.status||'').toString();
      const isResolved = ['resolved','archived'].includes(status);
      const canAllocate = ['validated','assigned','in_progress'].includes(status);
      const hasAllocFlag = Boolean(report.resources_allocated || report.allocated || (report.resources && report.resources.length) || (report.allocations && report.allocations.length) || this.locallyAllocatedCases.has(caseId));
      
      let allocationUI = '';
      if (isResolved) {
        // Always show label for resolved/archived
        allocationUI = '<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">' + (t('mayor.resourcesAllocated') || 'Ressources allouées') + '</span>';
      } else if (canAllocate) {
        // Show button or label based on allocation status
        if (hasAllocFlag) {
          allocationUI = '<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">' + (t('mayor.resourcesAllocated') || 'Ressources allouées') + '</span>';
        } else {
          allocationUI = '<button data-case-id="' + caseId + '" class="allocate-resources-btn text-xs btn-primary px-2 py-1 ml-2">' + (t('mayor.allocateResources') || 'Allouer ressources') + '</button>';
        }
      }

      return (
        '<div class="border-l-4 border-' + colorClass + ' pl-4 py-2 hover:bg-gray-50 cursor-pointer rounded" data-report-card data-case-id="' + caseId + '">' +
            '<div class="flex justify-between items-start mb-1">' +
            '<h4 class="font-medium text-dark-gray break-words">' + title + '</h4>' +
            '<div class="flex items-center gap-2">' +
              badge +
              (boostedExists ? ('<span class="text-xs px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">' + (t('mayor.boostedByMayor') || 'Boosted by mayor') + '</span>') : ('<button data-case-id="' + caseId + '" class="boost-priority-btn text-xs btn-outline px-2 py-1">' + (t('mayor.boostPriority') || 'Boost') + '</button>')) +
              allocationUI +
            '</div>' +
          '</div>' +
          '<p class="text-sm text-neutral-gray-600 mb-1 whitespace-normal break-words">' + desc + '</p>' +
            '<div class="flex gap-3 text-xs text-neutral-gray-500">' +
            (muni ? ('<span class="text-neutral-gray-500">' + muni + '</span>') : '') +
            '<span class="text-neutral-gray-500">' + date + '</span>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    container.innerHTML = '<div class="space-y-3">' + items + '</div>';

    container.querySelectorAll('[data-report-card]').forEach(card => {
      const caseId = card.getAttribute('data-case-id');
      card.addEventListener('click', () => {
        if (caseId) {
          // Redirect to the department-head incident details page for full incident view
          router.navigate(`/dept-head/incidents/${caseId}`);
        }
      });
    });

    // Attach allocate handlers
    container.querySelectorAll('.allocate-resources-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const caseId = btn.getAttribute('data-case-id');
        if (!caseId) return;
        try {
          showLoading();
          const payload = { case_id: caseId, use_defaults: true };
          const resp = await apiService.mayor.allocateResources(payload);
          const errors = resp.data?.errors || resp.errors || [];
          if (errors && errors.length > 0) {
            // Reuse allocation errors modal
            const listEl = document.getElementById('allocationErrorsList');
            listEl.innerHTML = errors.map(e => {
              const name = e.resource_name || e.resource_id || e.resourceId || 'Unknown';
              const match = (e.error || '').match(/available:\s*(\d+(?:\.\d+)?),?\s*requested:\s*(\d+(?:\.\d+)?)/i);
              let available = null, requested = null;
              if (match) { available = Number(match[1]); requested = Number(match[2]); }
              const message = (available !== null && requested !== null)
                ? local('mayor.insufficientQuantity', `Insufficient quantity (available: ${available}, requested: ${requested})`, { available, requested })
                : (e.error || local('mayor.unknownAllocationError','Allocation error'));
              return `<div class="mb-2"><div class="font-medium">${name}</div><div class="text-xs text-neutral-gray-600">${message}</div></div>`;
            }).join('');
            const modalBtn = document.getElementById('allocationErrorsTopup');
            modalBtn.dataset.resourceId = errors[0]?.resource_id || errors[0]?.resourceId || '';
            modalBtn.dataset.suggestedTopup = (() => { const m = (errors[0]?.error||'').match(/available:\s*(\d+(?:\.\d+)?),?\s*requested:\s*(\d+(?:\.\d+)?)/i); return m ? String(Math.max(0, Math.ceil(Number(m[2]) - Number(m[1])))) : ''; })();
            document.getElementById('allocationErrorsModal')?.classList.remove('hidden');
            document.getElementById('allocationErrorsDismiss')?.addEventListener('click', () => { document.getElementById('allocationErrorsModal')?.classList.add('hidden'); }, { once: true });
            document.getElementById('allocationErrorsTopup')?.addEventListener('click', (ev) => {
              const rid = ev.currentTarget.dataset.resourceId;
              const suggested = Number(ev.currentTarget.dataset.suggestedTopup) || null;
              document.getElementById('allocationErrorsModal')?.classList.add('hidden');
              this.openSetLevelModal(rid, suggested);
            }, { once: true });
          } else {
            showToast(i18next.t('mayor.allocateSuccess') || 'Resources allocated', 'success');
            // persist allocation locally so UI reflects allocation even if backend doesn't return a flag
            try {
              this.locallyAllocatedCases.add(caseId);
              localStorage.setItem('mayor_allocated_cases', JSON.stringify(Array.from(this.locallyAllocatedCases)));
            } catch (e) { /* ignore */ }
            // mark card as allocated and replace the button with a label
            const card = document.querySelector(`[data-report-card][data-case-id="${caseId}"]`);
            if (card) {
              const allocBtn = card.querySelector('.allocate-resources-btn');
              if (allocBtn) {
                const label = document.createElement('span');
                label.className = 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800';
                label.textContent = i18next.t('mayor.resourcesAllocated') || 'Ressources allouées';
                allocBtn.replaceWith(label);
              }
            }
          }
          await this.loadQuickResources();
        } catch (err) {
          console.error('Allocation failed', err);
          const msg = err?.response?.data?.message || i18next.t('common.error') || 'Failed';
          showToast(msg, 'error');
        } finally { hideLoading(); }
      });
    });

    // Attach boost priority handlers (prevent bubbling to card click)
    container.querySelectorAll('.boost-priority-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-case-id');
        if (!id) return;
        try {
          btn.disabled = true;
          showLoading();
          await apiService.mayor.boostPriority(id, {});
          showToast(t('mayor.boostPrioritySuccess') || 'Priority boosted', 'success');
          // Replace the button with a persistent 'Boosted by mayor' label
          const card = btn.closest('[data-report-card]');
          if (card) {
            const wrapper = btn.parentElement;
            if (wrapper) {
              wrapper.removeChild(btn);
              const label = document.createElement('span');
              label.className = 'text-xs px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800';
              label.textContent = t('mayor.boostedByMayor') || 'Boosted by mayor';
              wrapper.appendChild(label);
            }
          }
        } catch (err) {
          console.error('Failed to boost priority', err);
          // If backend signals already-boosted, show localized message
          const status = err?.response?.status;
          if (status === 400) {
            showToast(t('mayor.boostAlready') || 'Priority has already been boosted', 'error');
            // If backend signals already-boosted, show localized message and replace button with label
            try {
              const card = btn.closest('[data-report-card]');
              if (card) {
                const wrapper = btn.parentElement;
                if (wrapper) {
                  wrapper.removeChild(btn);
                  const label = document.createElement('span');
                  label.className = 'text-xs px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800';
                  label.textContent = t('mayor.boostedByMayor') || 'Boosted by mayor';
                  wrapper.appendChild(label);
                }
              }
            } catch (e) {}
          } else {
            const msg = err?.response?.data?.message || err.message || t('common.error') || 'Failed to boost priority';
            showToast(msg, 'error');
          }
        } finally {
          hideLoading();
          btn.disabled = false;
        }
      });
    });
  }

  async loadAISuggestions() {
    try {
      const response = await apiService.mayor.getAISuggestions();
      this.aiSuggestions = response.suggestions || [];
      this.renderAISuggestions();
    } catch (error) {
      console.error('Failed to load AI suggestions:', error);
      // Fallback to mock data for demo
      this.aiSuggestions = [
        {
          id: 'potholes',
          priority: 'high',
          title: 'Augmentation des rapports de nids-de-poule',
          description: 'Les rapports de nids-de-poule ont augmenté de 45% ce mois-ci dans le quartier Centre-Ville.',
          action: 'Considérer une inspection routière systématique',
          category: 'Infrastructure'
        },
        {
          id: 'waste',
          priority: 'medium',
          title: 'Efficacité de la collecte des déchets',
          description: 'Le taux de résolution des incidents liés aux déchets est de 20% supérieur à la moyenne.',
          action: 'Partager les meilleures pratiques avec autres départements',
          category: 'Déchets'
        }
      ];
      this.renderAISuggestions();
    }
  }

  renderAISuggestions() {
    const container = document.getElementById('aiSuggestionsContainer');
    if (!container) return;

    if (this.aiSuggestions.length === 0) {
      container.innerHTML = `<p class="text-neutral-gray-500 text-center py-4">${i18next.t('mayor.noSuggestions', 'No suggestions available')}</p>`;
      return;
    }

    container.innerHTML = `
      <div class="space-y-4">
        ${this.aiSuggestions.map(suggestion => {
          // Try to translate using demo suggestions keys, fallback to raw data
          const titleKey = `mayor.demoSuggestions.${suggestion.id}.title`;
          const descKey = `mayor.demoSuggestions.${suggestion.id}.description`;
          const actionKey = `mayor.demoSuggestions.${suggestion.id}.action`;
          const categoryKey = `mayor.demoSuggestions.${suggestion.id}.category`;
          
          const title = i18next.t(titleKey, suggestion.title);
          const description = i18next.t(descKey, suggestion.description);
          const action = i18next.t(actionKey, suggestion.action);
          const category = i18next.t(categoryKey, suggestion.category);
          
          return `
          <div class="border-l-4 ${this.getPriorityBorderClass(suggestion.priority)} bg-gray-50 p-4 rounded">
            <div class="flex items-start justify-between mb-2">
              <h4 class="font-semibold text-dark-gray">${title}</h4>
              <span class="text-xs px-2 py-1 rounded-full ${this.getPriorityClass(suggestion.priority)}">
                ${i18next.t(`mayor.priority.${suggestion.priority}`, suggestion.priority)}
              </span>
            </div>
            <p class="text-sm text-neutral-gray-600 mb-2">${description}</p>
            <div class="flex justify-between items-center">
              <span class="text-xs text-neutral-gray-500">📁 ${category}</span>
              <button class="text-sm text-primary-blue hover:underline">
                ${action} →
              </button>
            </div>
          </div>
        `}).join('')}
      </div>
    `;
  }

  async loadBudget() {
    try {
      const response = await apiService.mayor.getBudget();
      const budget = response.budget;
      this.renderBudget(budget);
      // fetch analytics alerts
      try {
        const analytics = await apiService.mayor.getBudgetAnalytics();
        this.renderBudgetAlerts(analytics);
      } catch (e) {
        console.warn('Failed to load budget analytics:', e);
      }
    } catch (error) {
      console.error('Failed to load budget:', error);
      // Mock data
      this.renderBudget({
        total: 500000,
        used: 320000,
        remaining: 180000
      });
      // clear alerts area
      const alertsEl = document.getElementById('budgetAlertsContainer');
      if (alertsEl) alertsEl.innerHTML = '';
    }
  }

  renderBudget(budget) {
    const container = document.getElementById('budgetContainer');
    const t = i18next.t.bind(i18next);
    if (!container || !budget) return;
    const total = Number(budget.total || 0);
    const used = Number(budget.used || 0);
    const remaining = Number(budget.remaining || (total - used));
    const percentage = total > 0 ? Math.round((used / total) * 100) : 0;

    // SVG donut params
    const radius = 36;
    const circumference = 2 * Math.PI * radius;
    const filled = Math.min(Math.max(percentage, 0), 100);
    const offset = Math.round(circumference * (1 - filled / 100));

    container.innerHTML = `
      <div class="flex items-center gap-4">
        <div style="width:96px;height:96px;display:flex;align-items:center;justify-content:center;">
          <svg width="96" height="96" viewBox="0 0 96 96">
            <defs>
              <linearGradient id="budgetGrad" x1="0%" x2="100%">
                <stop offset="0%" stop-color="#3b82f6" />
                <stop offset="100%" stop-color="#06b6d4" />
              </linearGradient>
            </defs>
            <g transform="translate(48,48)">
              <circle r="${radius}" fill="none" stroke="#eef2f7" stroke-width="12" />
              <circle r="${radius}" fill="none" stroke="url(#budgetGrad)" stroke-width="12" stroke-dasharray="${circumference}" stroke-dashoffset="${offset}" stroke-linecap="round" transform="rotate(-90)" />
              <text x="0" y="4" text-anchor="middle" font-size="14" fill="#111827" font-weight="600">${filled}%</text>
            </g>
          </svg>
        </div>
        <div class="flex-1">
          <div class="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p class="text-neutral-gray-500">Total</p>
              <p class="font-semibold text-dark-gray">${this.formatCurrency(total)}</p>
            </div>
            <div>
              <p class="text-neutral-gray-500">Restant</p>
              <p class="font-semibold text-green-600">${this.formatCurrency(remaining)}</p>
            </div>
          </div>
          <div class="mt-3">
            <h4 class="text-sm font-medium text-dark-gray">${t('mayor.alerts') || 'Alerts'}</h4>
            <div id="budgetAlertsList" class="mt-2"></div>
          </div>
        </div>
      </div>
    `;
  }

  renderBudgetAlerts(analytics) {
    // Prefer the inline `budgetAlertsList` (full-width box), otherwise fallback to older containers
    const inline = document.getElementById('budgetAlertsList');
    const container = inline || document.getElementById('globalAlertsContainer') || document.getElementById('budgetAlertsContainer');
    if (!container) return;

    const t = i18next.t.bind(i18next);
    const alerts = (analytics && analytics.alerts) || [];
    if (!alerts || alerts.length === 0) {
      container.innerHTML = `<p class="text-sm text-neutral-gray-500">${t('common.noAlerts') || 'No alerts'}</p>`;
      return;
    }

    container.innerHTML = `
      <div class="space-y-2">
        ${alerts.map(a => {
          const level = a.alert_level || a.level || 'normal';
          const levelText = t(`mayor.alertLevels.${level}`) || level;
          return `
          <div class="p-2 border-l-4 ${level === 'critical' ? 'border-red-500' : level === 'warning' ? 'border-yellow-400' : 'border-gray-300'} bg-white rounded">
            <div class="flex justify-between items-start">
              <div>
                <p class="text-sm font-medium text-dark-gray">${a.department ? a.department : ''}</p>
                <p class="text-xs text-neutral-gray-600">${a.message || a.type || ''}</p>
                <p class="text-xs font-medium ${level === 'critical' ? 'text-red-600' : level === 'warning' ? 'text-yellow-600' : 'text-gray-600'}">${levelText}</p>
              </div>
              ${a.projected_date ? `<p class="text-xs text-red-600">${new Date(a.projected_date).toLocaleDateString()}</p>` : ''}
            </div>
          </div>
        `}).join('')}
      </div>
    `;
  }

  async loadPendingApprovals() {
    try {
      const response = await apiService.mayor.getPendingApprovals();
      const approvals = response.approvals || [];
      // Enrich approvals: if title missing, try fetching the report by case id
      const enriched = await Promise.all(approvals.map(async (a) => {
        try {
          const caseId = a.case_id || a.caseId || a.incident_case_id || (a.description && typeof a.description === 'string' && ((a.description.match(/(?:For incident|For case|Case|Cas|N°|No\.|N°)\s*[:#-]?\s*([A-Z0-9-]+)/i) || [])[1])) || '';
          if (!caseId) return a;
          // If approval already contains a title, skip
          if (a.incident_title || a.report_title || a.title || (a.report && (a.report.title || a.report_title))) return a;
          // Try to fetch report info (use getReports as backend may expose listing by case_id)
          const resp = await apiService.mayor.getReports({ case_id: caseId, per_page: 1 });
          const rpt = (resp && (resp.data && resp.data.reports)) ? (resp.data.reports[0]) : (resp.reports && resp.reports[0]) || (resp && resp[0]);
          if (rpt) {
            a.incident_title = rpt.title || rpt.report_title || rpt.incident_title || a.incident_title;
            a.incident_title_fr = rpt.title_fr || rpt.incident_title_fr || a.incident_title_fr;
            a.incident_title_ar = rpt.title_ar || rpt.incident_title_ar || a.incident_title_ar;
          }
        } catch (e) {
          // ignore enrichment errors
        }
        // If resource name isn't localized, try fetching resource by id
        try {
          const langShort = (i18next.language || 'en').split('-')[0];
          const hasResObj = a.resource && typeof a.resource === 'object';
          const rawResName = a.resource_name || a.resourceName || (hasResObj && (a.resource.name || a.resource.resource_name)) || '';
          const hasLocalized = (langShort === 'fr' && (a.resource_name_fr || (hasResObj && a.resource.name_fr))) || (langShort === 'ar' && (a.resource_name_ar || (hasResObj && a.resource.name_ar)));
          const rid = a.resource_id || a.resourceId || (hasResObj && (a.resource.resource_id || a.resource.id));
          if (!hasLocalized && rid) {
            try {
              const rresp = await apiService.mayor.getResources({ resource_id: rid, per_page: 1 });
              const rdata = (rresp && rresp.data && rresp.data.resources) ? rresp.data.resources[0] : (rresp.resources && rresp.resources[0]) || (rresp && rresp[0]);
              if (rdata) {
                // attach resource object for later use in rendering
                a.resource = rdata;
                // also provide language-specific fallbacks
                if (!a.resource_name_fr && rdata.name_fr) a.resource_name_fr = rdata.name_fr;
                if (!a.resource_name_ar && rdata.name_ar) a.resource_name_ar = rdata.name_ar;
                if (!a.resource_name && rdata.name) a.resource_name = rdata.name;
              }
            } catch (e) {
              // ignore resource fetch errors
            }
          }
        } catch (e) { /* ignore */ }

        return a;
      }));

      this.renderApprovals(enriched);
    } catch (error) {
      console.error('Failed to load pending approvals:', error);
      this.renderApprovals([]);
    }
  }

  renderApprovals(approvals) {
    const t = i18next.t.bind(i18next);
    const container = document.getElementById('approvalsContainer');
    if (!container) return;

    if (approvals.length === 0) {
      container.innerHTML = `<p class="text-neutral-gray-500 text-sm text-center py-2">${t('mayor.noApprovals') || 'Aucune approbation en attente'}</p>`;
      return;
    }

    // Render detailed approval cards with actions
    const rows = approvals.map(a => {
      const id = a.id || a.request_id || '';
      // Robust case id extraction from multiple possible fields, fallback to regex in description
      let caseId = a.case_id || a.caseId || a.incident_case_id || (a.report && (a.report.case_id || a.report.caseId)) || '';
      if (!caseId && a.description && typeof a.description === 'string') {
        const m = a.description.match(/(?:For incident|For case|Case|Cas|N°|No\.|N°)\s*[:#-]?\s*([A-Z0-9-]+)/i);
        if (m && m[1]) caseId = m[1];
      }

      // Title: prefer incident/report title fields, then deeper objects
      const rawTitle = a.incident_title || a.report_title || a.title || (a.report && (a.report.title || a.report.report_title)) || (a.incident && (a.incident.title || a.incident.report_title)) || '';
      // If still empty, try other descriptive fields
      let maybeTitleFallback = rawTitle;
      if (!maybeTitleFallback) maybeTitleFallback = a.summary || a.description || (a.report && a.report.summary) || '';
      const langShort = (i18next.language || 'en').split('-')[0];
      let titleLocalized = rawTitle || maybeTitleFallback;
      if (langShort === 'fr') titleLocalized = a.incident_title_fr || a.report_title_fr || (a.report && a.report.title_fr) || titleLocalized;
      if (langShort === 'ar') titleLocalized = a.incident_title_ar || a.report_title_ar || (a.report && a.report.title_ar) || titleLocalized;

      // Resource name: prefer structured `resource` object and use getLocalizedName helper
      let resourceNameLocalized = '';
      if (a.resource && typeof a.resource === 'object') {
        resourceNameLocalized = this.getLocalizedName(a.resource) || (a.resource.name || '');
      } else {
        // Fallback to language-specific flat fields
        const rawRes = a.resource_name || a.resourceName || a.requested_resource_name || a.requested_name || a.resource_label || '';
        if (langShort === 'fr') resourceNameLocalized = a.resource_name_fr || rawRes;
        else if (langShort === 'ar') resourceNameLocalized = a.resource_name_ar || rawRes;
        else resourceNameLocalized = rawRes;
      }
      // final fallback: sometimes API returns resource info under `requested_for` or `item`
      if (!resourceNameLocalized) resourceNameLocalized = this.getLocalizedName(a) || a.requested_for || a.item_name || '';

      const qty = a.requested_quantity || a.requestedQuantity || a.quantity || 0;
      const requester = a.department_head || a.requester_name || (a.requester && a.requester.full_name) || a.created_by_name || '';
      const date = (a.created_at || a.requested_at || a.createdAt) ? new Date(a.created_at || a.requested_at || a.createdAt).toLocaleString() : '';

      // Get localized button labels with direct fallback map
      let rejectLabel = t('common.reject');
      let acceptLabel = t('common.accept');
      
      // If t() returns the key, use direct language map
      if (rejectLabel === 'common.reject' || !rejectLabel) {
        const langShort = (i18next.language || 'fr').split('-')[0];
        rejectLabel = langShort === 'fr' ? 'Rejeter' : langShort === 'ar' ? 'رفض' : 'Reject';
      }
      if (acceptLabel === 'common.accept' || !acceptLabel) {
        const langShort = (i18next.language || 'fr').split('-')[0];
        acceptLabel = langShort === 'fr' ? 'Accepter' : langShort === 'ar' ? 'قبول' : 'Accept';
      }

      return `
        <div class="text-sm p-2 border border-neutral-gray-200 rounded hover:bg-gray-50">
          <div class="flex items-start justify-between">
            <div class="flex-1 min-w-0">
              <p class="font-medium text-dark-gray truncate">${caseId ? caseId + ' — ' : ''}${titleLocalized || rawTitle || maybeTitleFallback || ''}</p>
              <p class="text-xs text-neutral-gray-500 mt-1">${resourceNameLocalized || t('common.unknown')} · ${qty}</p>
              <p class="text-xs text-neutral-gray-400 mt-1">${t('deptHead.requestedBy') || 'Requested by'}: ${requester || t('common.unknown')} · ${date}</p>
            </div>
            <div class="ml-3 flex flex-col items-end gap-2">
              <button class="btn-outline approval-btn btn-approval-action" data-request-id="${id}" data-action="deny">${rejectLabel}</button>
              <button class="btn-primary approval-btn btn-approval-action" data-request-id="${id}" data-action="approve">${acceptLabel}</button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    container.innerHTML = `<div class="space-y-2">${rows}</div>`;

    // Runtime fix: replace any literal translation keys rendered as text
    const fixApprovalButtonLabels = (root) => {
      try {
        root.querySelectorAll('.btn-approval-action').forEach(b => {
          const txt = (b.textContent || '').trim();
          if (!txt) return;
          // If the button text looks like a translation key (e.g., 'common.reject'), translate it
          if (/^[a-z0-9_]+\.[a-z0-9_]+$/i.test(txt)) {
            try {
              let translated = i18next.t(txt);
              // If i18next returns the key, fall back to the static translations object
              if (!translated || translated === txt) {
                try {
                  const parts = txt.split('.');
                  const ns = parts[0];
                  const key = parts[1];
                  const lang = (i18next.language || config.defaultLanguage || 'fr').split('-')[0];
                  if (translations && translations[lang] && translations[lang].translation && translations[lang].translation[ns] && translations[lang].translation[ns][key]) {
                    translated = translations[lang].translation[ns][key];
                  }
                } catch (ee) { /* ignore */ }
              }
              if (translated && translated !== txt) b.textContent = translated;
            } catch (e) { /* ignore */ }
          }
        });
      } catch (e) { /* ignore */ }
    };
    // Apply fix to the freshly-rendered container
    try { fixApprovalButtonLabels(container); } catch (e) {}
    // Also apply after short delays to catch late initialization
    setTimeout(() => { try { fixApprovalButtonLabels(container); } catch (e) {} }, 200);
    setTimeout(() => { try { fixApprovalButtonLabels(container); } catch (e) {} }, 1000);
    // Observe container for future changes and re-apply fixes (handles re-renders)
    try {
      if (window.__mayorApprovalObserver) {
        // reuse existing observer
      } else if (container) {
        const observer = new MutationObserver((mutations) => {
          try {
            mutations.forEach(m => {
              if (m.addedNodes && m.addedNodes.length > 0) {
                fixApprovalButtonLabels(container);
              }
            });
          } catch (e) { /* ignore */ }
        });
        observer.observe(container, { childList: true, subtree: true });
        window.__mayorApprovalObserver = observer;
      }
    } catch (e) { /* ignore */ }

    // Attach delegated handlers for the rendered buttons
    if (!container.__approvalsHandlersAttached) {
      container.addEventListener('click', async (e) => {
        const btn = e.target.closest('.btn-approval-action');
        if (!btn) return;
        e.stopPropagation();
        const action = btn.getAttribute('data-action');
        const reqId = btn.getAttribute('data-request-id');
        if (!reqId || !action) return;
        try {
          showLoading();
          if (action === 'approve' || action === 'accept') {
            await apiService.mayor.approveRequest(reqId, { notes: 'Approved by mayor UI' });
            showToast(t('mayor.requestApproved') || 'Request approved', 'success');
          } else {
            await apiService.mayor.denyRequest(reqId, { notes: 'Denied by mayor UI' });
            showToast(t('mayor.requestDenied') || 'Request denied', 'success');
          }
          // Notify other tabs/components that requests changed
          try { localStorage.setItem('requests_updated', String(Date.now())); } catch (e) {}
          // Refresh local panels
          await this.loadPendingApprovals();
          await this.loadQuickResources();
        } catch (err) {
          console.error('Approval action failed', err);
          const msg = err?.response?.data?.message || t('common.error') || 'Failed';
          showToast(msg, 'error');
        } finally { hideLoading(); }
      });
      container.__approvalsHandlersAttached = true;
    }
  }

  renderSkeletonCards(count) {
    return Array(count).fill(0).map(() => `
      <div class="bg-white rounded-lg shadow-sm p-6 animate-pulse">
        <div class="h-8 bg-gray-200 rounded mb-2"></div>
        <div class="h-4 bg-gray-200 rounded w-2/3"></div>
      </div>
    `).join('');
  }

  getSeverityColorClass(severity) {
    const colors = { 1: 'gray-400', 2: 'yellow-400', 3: 'orange-500', 4: 'red-600' };
    return colors[severity] || 'gray-400';
  }

  getPriorityBorderClass(priority) {
    const classes = { high: 'border-red-500', medium: 'border-yellow-500', low: 'border-blue-500' };
    return classes[priority] || 'border-gray-300';
  }

  getPriorityClass(priority) {
    const classes = { 
      high: 'bg-red-100 text-red-700', 
      medium: 'bg-yellow-100 text-yellow-700', 
      low: 'bg-blue-100 text-blue-700' 
    };
    return classes[priority] || 'bg-gray-100 text-gray-700';
  }

  formatCurrency(amount) {
    return new Intl.NumberFormat('fr-TN', { style: 'currency', currency: 'TND' }).format(amount);
  }

  destroy() {
    // Cleanup if needed
  }
}

export default MayorDashboard;
