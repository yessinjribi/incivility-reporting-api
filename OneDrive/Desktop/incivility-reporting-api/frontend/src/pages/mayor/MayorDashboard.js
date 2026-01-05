/**
 * Mayor Dashboard
 * Municipality-wide analytics, AI suggestions, budget tracking, and approval workflows
 */

import i18next from 'i18next';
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

export class MayorDashboard {
  constructor() {
    this.stats = null;
    this.recentReports = [];
    this.aiSuggestions = [];
  }

  async render() {
    const t = i18next.t.bind(i18next);

    return `
      <div class="min-h-screen bg-light-gray py-8">
        <div class="max-w-7xl mx-auto px-4">
          <!-- Header -->
          <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
            <div>
              <h1 class="text-3xl font-bold text-dark-gray">Tableau de bord - Maire</h1>
              <p class="text-neutral-gray-600 mt-2">${t('mayor.welcome')}</p>
            </div>
            <div class="flex items-center gap-3">
              <button id="create-official-in-header" class="btn-primary inline-block">➕ ${t('mayor.createOfficial') || 'Create Official'}</button>
              <button id="mayor-dashboard-logout" class="btn-outline self-start md:self-center">
                ${t('nav.logout')}
              </button>
            </div>
          </div>

          <!-- Stats Controls -->
          <div class="mb-6">
            <div class="flex items-end gap-4 flex-wrap">
              <div class="flex items-center gap-3">
                <div class="flex flex-col text-sm">
                  <label class="text-xs text-neutral-gray-600 mb-1">Date début</label>
                  <input type="text" id="stats-start-date" placeholder="JJ/MM/AAAA" class="input-field h-10 w-40 text-sm" />
                </div>
                <div class="flex flex-col text-sm">
                  <label class="text-xs text-neutral-gray-600 mb-1">Date fin</label>
                  <input type="text" id="stats-end-date" placeholder="JJ/MM/AAAA" class="input-field h-10 w-40 text-sm" />
                </div>
              </div>

              <div class="flex items-center gap-2">
                <button id="stats-last-7" class="inline-flex items-center justify-center h-10 w-12 text-sm btn-outline box-border leading-none py-2 px-3">7j</button>
                <button id="stats-last-30" class="inline-flex items-center justify-center h-10 w-12 text-sm btn-outline box-border leading-none py-2 px-3">30j</button>
                <button id="stats-last-90" class="inline-flex items-center justify-center h-10 w-12 text-sm btn-outline box-border leading-none py-2 px-3">90j</button>
                <button id="apply-stats-range" class="inline-flex items-center justify-center h-10 w-36 text-sm btn-secondary box-border leading-none py-2 px-3">Appliquer</button>
                <button id="stats-reset" class="inline-flex items-center justify-center h-10 w-36 text-sm btn-outline box-border leading-none py-2 px-3">Réinitialiser</button>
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

            <!-- Sidebar widgets below -->
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
              <div class="bg-white rounded-lg shadow-sm p-6">
                <div class="flex items-center justify-between mb-4">
                    <div class="text-left">
                      <h3 class="font-semibold text-dark-gray">💰 ${t('mayor.budget')}</h3>
                    </div>
                    <div class="text-right">
                      <button id="manage-budget-btn" class="btn-secondary h-10 px-4 text-sm font-semibold" style="min-width:140px;max-width:40%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" onclick="window.router.navigateTo('/mayor/budget')">${t('mayor.manageBudgetTitle') || t('mayor.manageBudget') || 'Manage budget'}</button>
                    </div>
                  </div>
                  <div id="budgetContainer"></div>
                  <div id="budgetAlertsContainer" class="mt-3"></div>
              </div>

              <div class="bg-white rounded-lg shadow-sm p-6">
                <div class="flex items-center justify-between mb-2">
                  <h3 class="font-semibold text-dark-gray">🚛 ${t('mayor.quickActions')}</h3>
                  <button id="update-resources-btn" class="btn-secondary h-14 w-36 px-3 text-sm font-semibold leading-tight text-center flex items-center justify-center">${t('mayor.updateResources') || 'Update resources'}</button>
                </div>
                <div id="quickResourcesContainer" class="max-h-36 overflow-auto mt-2 space-y-2"></div>
              </div>

              <div class="bg-white rounded-lg shadow-sm p-6">
                <h3 class="font-semibold text-dark-gray mb-4">⏳ ${t('mayor.pendingApprovals')}</h3>
                <div id="approvalsContainer"></div>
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
    } catch (err) {
      console.error('Failed to load quick resources:', err);
      // fallback empty
      this.renderQuickResources([]);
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
              <span class="text-sm font-medium ${r.available > 0 ? 'text-green-600' : 'text-red-600'}">${r.available || 0}/${r.total || 0}</span>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  getLocalizedName(item) {
    if (!item) return '';
    const langFull = i18next.language || '';
    const lang = (langFull || '').split('-')[0];
    // prefer explicit lang field, then fallbacks
    return item[`name_${lang}`] || item.name_fr || item.name_en || item.name_ar || item.name || item.title || item.key || item.id || '';
  }

  attachQuickResourcesHandlers() {
    const container = document.getElementById('quickResourcesContainer');
    const updateBtn = document.getElementById('update-resources-btn');

    if (!container) return;
    if (updateBtn) {
      updateBtn.addEventListener('click', () => window.router.navigateTo('/mayor/resources'));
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

    // Initialize flatpickr with French format
    try {
      const lang = (i18next.language || '').startsWith('fr') ? 'fr' : undefined;
      if (startInput) flatpickr(startInput, { dateFormat: 'd/m/Y', defaultDate: startInput.value, locale: lang });
      if (endInput) flatpickr(endInput, { dateFormat: 'd/m/Y', defaultDate: endInput.value, locale: lang });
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
      startInput.value = toISODate(prior);
      endInput.value = toISODate(now);
      await this.loadStats({ start_date: startInput.value, end_date: endInput.value });
    });

    last90Btn?.addEventListener('click', async () => {
      const now = new Date();
      const prior = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
      startInput.value = toISODate(prior);
      endInput.value = toISODate(now);
      await this.loadStats({ start_date: startInput.value, end_date: endInput.value });
    });

    resetBtn?.addEventListener('click', async () => {
      // Reset to default last 7 days
      const now = new Date();
      const prior = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      startInput.value = toISODate(prior);
      endInput.value = toISODate(now);
      await this.loadStats({ start_date: startInput.value, end_date: endInput.value });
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
          showToast(n === 0 ? 'Aucun rapport' : `${n} rapports chargés`, 'info');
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
      container.innerHTML = '<p class="text-neutral-gray-500 text-center py-4">Aucun rapport</p>';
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
      const muni = report.municipality_name;
      const date = formatDate(report.created_at);
      const colorClass = this.getSeverityColorClass(report.severity);
      const caseId = report.case_id || report.id;
      const boostedExists = Boolean(
        report.is_boosted ||
        (Array.isArray(report.status_history) && report.status_history.some(s => s.action === 'priority_boosted')) ||
        (report.manual_priority_boost && Number(report.manual_priority_boost) > 0)
      );

      return (
        '<div class="border-l-4 border-' + colorClass + ' pl-4 py-2 hover:bg-gray-50 cursor-pointer rounded" data-report-card data-case-id="' + caseId + '">' +
            '<div class="flex justify-between items-start mb-1">' +
            '<h4 class="font-medium text-dark-gray break-words">' + title + '</h4>' +
            '<div class="flex items-center gap-2">' +
              badge +
              (boostedExists ? ('<span class="text-xs px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">' + (t('mayor.boostedByMayor') || 'Boosted by mayor') + '</span>') : ('<button data-case-id="' + caseId + '" class="boost-priority-btn text-xs btn-outline px-2 py-1">' + (t('mayor.boostPriority') || 'Boost') + '</button>')) +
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
          router.navigate(`/mayor/reports/${caseId}`);
        }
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
          id: 1,
          priority: 'high',
          title: 'Augmentation des rapports de nids-de-poule',
          description: 'Les rapports de nids-de-poule ont augmenté de 45% ce mois-ci dans le quartier Centre-Ville.',
          action: 'Considérer une inspection routière systématique',
          category: 'Infrastructure'
        },
        {
          id: 2,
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
      container.innerHTML = '<p class="text-neutral-gray-500 text-center py-4">Aucune suggestion disponible</p>';
      return;
    }

    container.innerHTML = `
      <div class="space-y-4">
        ${this.aiSuggestions.map(suggestion => `
          <div class="border-l-4 ${this.getPriorityBorderClass(suggestion.priority)} bg-gray-50 p-4 rounded">
            <div class="flex items-start justify-between mb-2">
              <h4 class="font-semibold text-dark-gray">${suggestion.title}</h4>
              <span class="text-xs px-2 py-1 rounded-full ${this.getPriorityClass(suggestion.priority)}">
                ${suggestion.priority}
              </span>
            </div>
            <p class="text-sm text-neutral-gray-600 mb-2">${suggestion.description}</p>
            <div class="flex justify-between items-center">
              <span class="text-xs text-neutral-gray-500">📁 ${suggestion.category}</span>
              <button class="text-sm text-primary-blue hover:underline">
                ${suggestion.action} →
              </button>
            </div>
          </div>
        `).join('')}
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
    // Prefer rendering into the inline alerts list if present, otherwise fallback to the sidebar container
    const inline = document.getElementById('budgetAlertsList');
    const container = inline || document.getElementById('budgetAlertsContainer');
    if (!container) return;

    const t = i18next.t.bind(i18next);
    const alerts = (analytics && analytics.alerts) || [];
    if (!alerts || alerts.length === 0) {
      container.innerHTML = `<p class="text-sm text-neutral-gray-500">${t('common.noAlerts') || 'No alerts'}</p>`;
      return;
    }

    container.innerHTML = `
      <div class="space-y-2">
        ${alerts.map(a => `
          <div class="p-2 border-l-4 ${a.alert_level === 'critical' || a.level === 'critical' ? 'border-red-500' : a.alert_level === 'warning' || a.level === 'warning' ? 'border-yellow-400' : 'border-gray-300'} bg-white rounded">
            <div class="flex justify-between items-start">
              <div>
                <p class="text-sm font-medium text-dark-gray">${a.department ? a.department : ''}</p>
                <p class="text-xs text-neutral-gray-600">${a.message || a.type || ''}</p>
              </div>
              ${a.projected_date ? `<p class="text-xs text-red-600">${new Date(a.projected_date).toLocaleDateString()}</p>` : ''}
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  async loadPendingApprovals() {
    try {
      const response = await apiService.mayor.getPendingApprovals();
      const approvals = response.approvals || [];
      this.renderApprovals(approvals);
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
      container.innerHTML = '<p class="text-neutral-gray-500 text-sm text-center py-2">Aucune approbation en attente</p>';
      return;
    }

    container.innerHTML = `
      <div class="space-y-2">
        ${approvals.map(approval => `
          <div class="text-sm p-2 border border-neutral-gray-200 rounded hover:bg-gray-50">
            <p class="font-medium text-dark-gray">${approval.title}</p>
            <p class="text-xs text-neutral-gray-500 mt-1">${approval.department}</p>
          </div>
        `).join('')}
      </div>
    `;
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
