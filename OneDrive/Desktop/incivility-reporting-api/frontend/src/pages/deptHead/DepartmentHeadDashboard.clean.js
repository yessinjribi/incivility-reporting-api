/**
 * Department Head Dashboard
 * Cleaned replacement to fix parse errors and preserve core behavior.
 */

import i18next from 'i18next';
import apiService from '../../services/api';
import { StatusBadge } from '../../components/StatusBadge';
import { showToast } from '../../utils/toast';
import { showLoading, hideLoading } from '../../utils/loading';
import { formatDate, getDaysHours } from '../../utils/dateFormatter';
import { authService } from '../../services/auth';
import { router } from '../../router/index';

function isBoosted(report) {
  if (!report) return false;
  if (report.is_boosted) return true;
  if (report.manual_priority_boost && Number(report.manual_priority_boost) > 0) return true;
  if (report.boosted_by_mayor) return true;
  const hist = report.status_history || report.history || report.timeline || report.statusHistory || report.updates || [];
  if (Array.isArray(hist) && hist.some(h => {
    const ty = (h.type || h.event || h.action || h.name || '').toString().toLowerCase();
    return ty.includes('boost') || ty.includes('priority_boost') || ty.includes('priorityboost');
  })) return true;
  return false;
}

function safeTranslate(key, fallback) {
  try { const v = i18next.t(key); return (v && v !== key) ? v : fallback; } catch (e) { return fallback; }
}

// compatibility alias used across templates
const safe = safeTranslate;

export class DepartmentHeadDashboard {
  constructor() {
    this.stats = null;
    this.incidents = [];
    this.workers = [];
  }

  normalizeStatus(s) {
    try { return ('' + (s || '')).toString().trim().toLowerCase().replace(/[^a-z0-9]/g, ''); } catch (e) { return ('' + (s || '')).toString().trim().toLowerCase(); }
  }

  isActiveStatus(s) {
    const st = this.normalizeStatus(s);
    return st === 'assigned' || st === 'inprogress' || st === 'validated';
  }

  isResolvedLike(s) {
    const st = this.normalizeStatus(s);
    return st === 'resolved' || st === 'archived';
  }

  render() {
    const headerAdd = safeTranslate('deptHead.addWorker', 'Add Worker');
    const headerLogout = safeTranslate('nav.logout', 'Logout');
    const incidentsLabel = safeTranslate('deptHead.assignedIncidents', 'Incidents');
    const workersLabel = safeTranslate('deptHead.workers', 'Workers');
    const resourcesLabel = safeTranslate('deptHead.resources', 'Resources');

    return `
      <div class="min-h-screen bg-light-gray py-8">
        <div class="max-w-7xl mx-auto px-4">
          <div class="flex items-center justify-between mb-6">
            <h1 class="text-2xl font-bold">${safeTranslate('deptHead.dashboard','Tableau de bord - Chef de département')}</h1>
            <div class="flex items-center gap-3">
              <div class="relative inline-block">
                <button id="dept-head-lang-switcher-btn" class="h-10 px-6 py-3 text-secondary-600 hover:text-secondary-700 font-medium transition-colors border border-secondary-300 rounded-lg hover:bg-secondary-50 flex items-center space-x-2 rtl:space-x-reverse">
                  <span>${i18next.language === 'en' ? 'English' : i18next.language === 'fr' ? 'Français' : 'العربية'}</span>
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
                  </svg>
                </button>
                
                <div id="dept-head-lang-menu" class="hidden absolute right-0 rtl:right-auto rtl:left-0 mt-2 w-48 bg-white rounded-lg shadow-lg py-2 z-[1000] border border-secondary-300">
                  <button class="lang-option w-full text-left px-4 py-2 text-secondary-600 hover:text-secondary-700 hover:bg-secondary-50 transition font-medium ${i18next.language === 'en' ? 'bg-primary-50 text-primary-600 border-l-4 border-primary-600' : ''}" data-lang="en">English</button>
                  <button class="lang-option w-full text-left px-4 py-2 text-secondary-600 hover:text-secondary-700 hover:bg-secondary-50 transition font-medium ${i18next.language === 'fr' ? 'bg-primary-50 text-primary-600 border-l-4 border-primary-600' : ''}" data-lang="fr">Français</button>
                  <button class="lang-option w-full text-left px-4 py-2 text-secondary-600 hover:text-secondary-700 hover:bg-secondary-50 transition font-medium ${i18next.language === 'ar' ? 'bg-primary-50 text-primary-600 border-l-4 border-primary-600' : ''}" data-lang="ar">العربية</button>
                </div>
              </div>
              <button id="dept-head-add-worker" data-action="add-worker" class="btn-primary h-10 text-sm inline-flex items-center justify-center w-full sm:w-auto px-4 gap-2">
                <span class="hidden sm:inline">➕</span>
                <span>${headerAdd}</span>
              </button>
              <button id="dept-head-dashboard-logout" class="btn-outline h-10 text-sm inline-flex items-center justify-center self-center">${headerLogout}</button>
            </div>
          </div>

          <div id="statsGrid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            ${this.renderSkeletonCards(4)}
          </div>

          <div class="grid grid-cols-1 gap-6">
            <div>
              <div class="bg-white rounded-lg shadow-sm p-6">
                <div class="flex justify-between items-center mb-4">
                  <h2 class="text-xl font-semibold text-dark-gray">${incidentsLabel}</h2>
                </div>
                <!-- Scrollable incidents list -->
                <div id="incidentsContainer" class="max-h-[60vh] overflow-y-auto pr-2"></div>
              </div>
            </div>

            <div>
              <div class="bg-white rounded-lg shadow-sm p-6 h-full">
                <h3 class="font-semibold text-dark-gray mb-4">👷 ${workersLabel}</h3>
                <div id="workersContainer" class="max-h-80 overflow-y-auto"></div>
              </div>
            </div>

            <div>
              <div class="bg-white rounded-lg shadow-sm p-6 h-full">
                <h3 class="font-semibold text-dark-gray mb-4">🚛 ${resourcesLabel}</h3>
                <div id="resourcesContainer" class="max-h-80 overflow-y-auto"></div>
              </div>
            </div>
          </div>
        </div>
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

  async loadIncidents(params = {}) {
    showLoading();
    try {
      const response = await apiService.deptHead.getIncidents(params);
      this.incidents = response.incidents || [];
      this.renderIncidents();
      try { this.renderWorkers(); } catch (e) { console.warn('renderWorkers after loadIncidents failed', e); }
    } catch (error) {
      console.error('Failed to load incidents:', error);
      showToast(safeTranslate('deptHead.errors.loadFailed', 'Failed to load stats'), 'error');
    } finally { hideLoading(); }
  }

  async loadWorkers() {
    try {
      const response = await apiService.deptHead.getWorkers();
      this.workers = response.workers || [];
      this.renderWorkers();
      this.populateWorkerSelect();
    } catch (error) {
      console.error('Failed to load workers:', error);
    }
  }

  renderStats() {
    const t = i18next.t.bind(i18next);
    const container = document.getElementById('statsGrid');
    if (!container || !this.stats) return;

    // Prefer API-provided statistics. Only fall back to client-side derivation when
    // the API value is missing or undefined.
    const normalizeStatus = s => ('' + (s || '')).toString().trim().toLowerCase();

    const localActive = Array.isArray(this.incidents) ? this.incidents.filter(i => {
      const st = normalizeStatus(i.status);
      return ['validated','assigned','in_progress','inprogress','in progress','in-progress'].includes(st);
    }).length : null;

    const resolvedLocal = Array.isArray(this.incidents) ? this.incidents.filter(i => {
      const st = normalizeStatus(i.status);
      return st === 'resolved' || st === 'archived';
    }).length : null;

    let avgResolutionHoursLocal = null;
    if (Array.isArray(this.incidents)) {
      const resolvedIncidents = this.incidents.filter(i => {
        const st = normalizeStatus(i.status);
        return (st === 'resolved' || st === 'archived') && i.resolved_at && i.created_at;
      });
      if (resolvedIncidents.length > 0) {
        const totalHours = resolvedIncidents.reduce((sum, inc) => {
          try {
            const created = new Date(inc.created_at);
            const resolved = new Date(inc.resolved_at);
            const hours = (resolved - created) / 3600000;
            return sum + (hours > 0 ? hours : 0);
          } catch (e) { return sum; }
        }, 0);
        avgResolutionHoursLocal = Math.round((totalHours / resolvedIncidents.length) * 10) / 10;
      }
    }

    const stats = [
      { label: t('mayor.totalReports'), value: (this.stats.total_reports != null ? this.stats.total_reports : 0), icon: '📋', color: 'blue' },
      { label: t('mayor.activeIncidents'), value: (this.stats.active_incidents != null ? this.stats.active_incidents : (localActive != null ? localActive : 0)), icon: '🚨', color: 'orange' },
      { label: t('mayor.resolvedThisMonth') || 'Résolus', value: (this.stats.resolved_count != null ? this.stats.resolved_count : (resolvedLocal != null ? resolvedLocal : 0)), icon: '✓', color: 'green' },
      { label: t('mayor.avgResolutionTime'), value: `${(this.stats.avg_resolution_hours != null ? this.stats.avg_resolution_hours : (avgResolutionHoursLocal != null ? avgResolutionHoursLocal : 0))}h`, icon: '⏱', color: 'purple' }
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

  renderIncidents(statusFilter = 'all') {
    const container = document.getElementById('incidentsContainer');
    if (!container) return;

    let filtered = this.incidents;
    if (statusFilter !== 'all') filtered = this.incidents.filter(inc => inc.status === statusFilter);

    if (!filtered || filtered.length === 0) {
      container.innerHTML = `<div class="text-center py-8 text-neutral-gray-500"><div class="text-4xl mb-2">📭</div><p>${safeTranslate('deptHead.noIncidents','No incidents')}</p></div>`;
      return;
    }

    container.innerHTML = `<div class="space-y-4">${filtered.map(inc => this.renderIncidentCard(inc)).join('')}</div>`;
    this.attachIncidentStatusHandlers();
    // Attach navigation handlers for "More details" buttons inserted above
    document.querySelectorAll('.dept-more-details').forEach(btn => {
      btn.removeEventListener('click', this._deptMoreDetailsHandler);
      this._deptMoreDetailsHandler = (e) => {
        const url = e.currentTarget?.getAttribute('data-case-url');
        if (url && window.router && window.router.navigateTo) window.router.navigateTo(url);
      };
      btn.addEventListener('click', this._deptMoreDetailsHandler);
    });
  }

  renderIncidentCard(incident) {
    const t = i18next.t.bind(i18next);
    const caseId = incident.case_id || incident.caseId || incident.id || '';
    const safeCaseIdForUrl = encodeURIComponent(String(caseId || ''));
    const boosted = isBoosted(incident) ? `<span class="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-800">${t('mayor.boostedByMayor') || 'Boosté par le maire'}</span>` : '';

    return `
      <div class="border border-neutral-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
        <div class="flex justify-between items-start mb-3">
          <div class="flex-1">
            <div class="flex items-center gap-2 mb-1">
              <h4 class="font-semibold text-dark-gray break-words">${incident.title || caseId}</h4>
              ${incident.assigned_to_name ? `<span class="text-sm text-neutral-gray-600">· 👷 ${incident.assigned_to_name}</span>` : ''}
            </div>
            <p class="text-sm text-neutral-gray-600 whitespace-normal break-words mb-2">${incident.description || ''}</p>
            <div class="flex items-center gap-2 mb-2">${boosted}</div>
            <div class="flex gap-3 text-xs text-neutral-gray-500">
              <span>${typeof incident.location === 'object' ? (incident.location.address || incident.location.name || '') : (incident.location || '')}</span>
              <span><span dir="auto">${formatDate(incident.created_at)}</span> · <span dir="auto">${getDaysHours(incident.created_at)}</span></span>
              ${incident.assigned_to ? `<span>${(this.isActiveStatus(incident.status) ? incident.assigned_to_name || incident.assigned_to : (safeTranslate('deptHead.na','N/A')))}</span>` : ''}
            </div>
          </div>

          <div class="flex flex-col items-end gap-3 ml-4">
            <div class="mt-2 w-36">
              <label class="sr-only">${t('reports.statusLabel') || 'Status'}</label>
              <select data-case-id="${caseId}" class="incident-status-select input-field h-10 text-sm w-36 inline-flex items-center px-3 leading-none box-border">
                <option value="received" ${incident.status === 'received' ? 'selected' : ''}>${safeTranslate('reports.status.received','Reçu')}</option>
                <option value="validated" ${incident.status === 'validated' ? 'selected' : ''}>${safeTranslate('reports.status.validated','Validé')}</option>
                <option value="assigned" ${incident.status === 'assigned' ? 'selected' : ''}>${safeTranslate('reports.status.assigned','Assigné')}</option>
                <option value="in_progress" ${incident.status === 'in_progress' ? 'selected' : ''}>${safeTranslate('reports.status.in_progress','En cours')}</option>
                <option value="resolved" ${incident.status === 'resolved' ? 'selected' : ''}>${safeTranslate('reports.status.resolved','Résolu')}</option>
                <option value="archived" ${incident.status === 'archived' ? 'selected' : ''}>${safeTranslate('reports.status.archived','Archivé')}</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  

  renderWorkers() {
    const container = document.getElementById('workersContainer');
    if (!container) return;

    if (!this.workers || this.workers.length === 0) {
      container.innerHTML = `<p class="text-neutral-gray-500 text-sm">${safeTranslate('deptHead.noAgentsAvailable','Aucun agent disponible')}</p>`;
      return;
    }

    const html = this.workers.map(worker => {
      const name = worker.full_name || worker.name || worker.email || safeTranslate('common.unknown','Unknown');
      const assignedReports = (this.incidents || []).filter(r => {
        const at = r.assigned_to || r.assigned_to_official_id || r.assigned_to_id || r.assigned_worker_id || r.assigned_to_name;
        if (!at) return false;
        if (typeof at === 'object') return String(at.id) === String(worker.id) || String(at.worker_id) === String(worker.id);
        return String(at) === String(worker.id) || String(at) === String(worker.email) || String(at) === String(worker.full_name);
      });

    // --- Request modals and handlers ---
      const reportsHtml = assignedReports.map(rep => `
        <div class="border p-2 rounded bg-gray-50">
          <div class="font-medium text-sm text-dark-gray">${rep.title || rep.case_id}</div>
          <div class="text-xs text-neutral-gray-600">${(rep.description||'').substring(0,120)}</div>
          <div class="mt-2 text-xs text-neutral-gray-600">${safeTranslate('reports.status.'+rep.status, rep.status || '')}</div>
        </div>
      `).join('');

      return `
        <div class="w-full border border-neutral-gray-200 rounded p-3">
          <div class="flex items-start justify-between">
            <div><p class="font-medium text-sm text-dark-gray">${name}</p></div>
            <div class="text-right">
              <div class="text-sm ${isAvailable ? 'text-green-600' : 'text-orange-500'}">${isAvailable ? safeTranslate('deptHead.available','Disponible') : safeTranslate('deptHead.busy','Occupé')}</div>
              <div class="text-xs text-neutral-gray-500">${worker.email || ''}</div>
            </div>
          </div>
          <div class="mt-2 space-y-2 max-h-40 overflow-auto">${reportsHtml}</div>
        </div>
      `;
    }).join('');

    container.innerHTML = `<div class="space-y-4">${html}</div>`;
  }

  populateWorkerSelect() {
    const select = document.getElementById('workerSelect');
    if (!select) return;
    select.innerHTML = '';
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = (i18next && i18next.t) ? i18next.t('common.select') : 'Select';
    select.appendChild(placeholder);

    const seen = new Set();
    (this.workers || []).forEach(worker => {
      if (!worker || !worker.id) return;
      if (seen.has(worker.id)) return; seen.add(worker.id);
      const option = document.createElement('option');
      option.value = worker.id;
      const name = worker.full_name || worker.name || worker.display_name || worker.email || (i18next && i18next.t ? i18next.t('common.unknown') : 'Unknown');
      option.textContent = name;
      select.appendChild(option);
    });
  }

  // --- Request modals and handlers ---
  openRequestResourceModal(caseId) {
    this.requestingCase = caseId;
    const modal = document.getElementById('requestResourceModal');
    const select = document.getElementById('request-resource-select');
    const incidentSelect = document.getElementById('request-resource-incident-select');
    const qty = document.getElementById('request-resource-quantity');
    if (!modal || !select || !qty || !incidentSelect) return;
    // populate resource select from loaded resources (if available)
    select.innerHTML = this.resources && this.resources.length ? this.resources.map(r => {
      const localizedName = i18next.t(`common.resources.${r.name}`, r.name);
      return `<option value="${r.resource_id}">${localizedName} (${r.available || 0} available)</option>`;
    }).join('') : '<option value="">No resources</option>';
    // populate incident select with current incidents (so user can choose which incident it'll be used for)
    incidentSelect.innerHTML = '<option value="">-- '+(i18next.t('common.select')||'Select')+' --</option>' + (this.incidents && this.incidents.length ? this.incidents.map(inc => {
      const cid = inc.case_id || inc.caseId || inc.id; return `<option value="${cid}">${cid} - ${((inc.title||inc.description)||'').substring(0,50)}</option>`; }).join('') : '');
    // if caller passed a caseId, preselect it
    if (caseId) {
      try { incidentSelect.value = caseId; } catch (e) {}
    }
    qty.value = 1;
    modal.classList.remove('hidden'); modal.style.display = 'flex';
  }

  openRequestResourceSimpleModal(caseId, resourceId, resourceName) {
    console.log('openRequestResourceSimpleModal called', { caseId, resourceId, resourceName });
    this.requestingCase = caseId;
    this.requestingResourceId = resourceId;
    this.requestingResourceName = resourceName || '';
    const modal = document.getElementById('requestResourceSimpleModal');
    const nameEl = document.getElementById('request-resource-simple-name');
    const qty = document.getElementById('request-resource-simple-quantity');
    console.log('Modal elements:', { modalExists: !!modal, nameElExists: !!nameEl, qtyExists: !!qty });
    if (!modal || !nameEl || !qty) return;
    // Ensure modal is attached to document.body so fixed positioning and z-index behave reliably
    try {
      if (modal.parentElement !== document.body) {
        document.body.appendChild(modal);
        console.log('Moved modal to document.body for proper stacking');
      }
      // Ensure high z-index
      modal.style.zIndex = modal.style.zIndex || '9999';
    } catch (e) { console.warn('Failed to move modal to body', e); }
    // Localize the resource label and compose a localized name line
    const resLabel = i18next.t('deptHead.resource') || (i18next.t('deptHead.resource') === '' ? '' : 'Ressource');
    const localizedResourceName = i18next.t(`common.resources.${this.requestingResourceName}`, this.requestingResourceName);
    nameEl.textContent = `${resLabel}: ${localizedResourceName} — ${caseId}`;
    qty.value = 1;
    modal.classList.remove('hidden'); modal.style.display = 'flex';
    setTimeout(() => { try { qty.focus(); qty.select(); } catch (e) {} }, 50);
  }

  openRequestBudgetModal(caseId) {
    this.requestingCase = caseId;
    const modal = document.getElementById('requestBudgetModal');
    const amt = document.getElementById('request-budget-amount');
    const just = document.getElementById('request-budget-justification');
    if (!modal || !amt || !just) return;
    amt.value = '';
    just.value = '';
    modal.classList.remove('hidden'); modal.style.display = 'flex';
  }

  async submitResourceRequest(ev) {
    ev.preventDefault();
    const select = document.getElementById('request-resource-select');
    const incidentSelect = document.getElementById('request-resource-incident-select');
    const qty = Number(document.getElementById('request-resource-quantity')?.value) || 0;
    if (!select || !select.value || qty <= 0) { showToast(i18next.t('common.error') || 'Invalid', 'error'); return; }
    showLoading();
    try {
      // Include the incident in the description so the mayor/approver knows where it will be used
      const incidentCase = incidentSelect?.value || this.requestingCase || null;
      const payload = { request_type: 'resource', resource_id: select.value, requested_quantity: qty, description: incidentCase ? `For incident ${incidentCase}` : undefined };
      await apiService.deptHeadCreate.createResourceRequest(payload);
      showToast(i18next.t('deptHead.requestSubmitted') || 'Request submitted', 'success');
      document.getElementById('requestResourceModal')?.classList.add('hidden');
      await this.loadResources();
    } catch (err) {
      console.error('Failed to submit resource request', err);
      const msg = err?.response?.data?.message || i18next.t('common.error') || 'Failed';
      showToast(msg, 'error');
    } finally { hideLoading(); }
  }

  async submitSimpleResourceRequest(ev) {
    ev.preventDefault();
    const qty = Number(document.getElementById('request-resource-simple-quantity')?.value) || 0;
    if (!this.requestingResourceId || !this.requestingCase || qty <= 0) { showToast(i18next.t('common.error') || 'Invalid', 'error'); return; }
    showLoading();
    try {
      const payload = { request_type: 'resource', resource_id: this.requestingResourceId, requested_quantity: qty, description: `For incident ${this.requestingCase}` };
      const resp = await apiService.deptHeadCreate.createResourceRequest(payload);
      console.log('createResourceRequest response:', resp && resp.data ? resp.data : resp);
      showToast(i18next.t('deptHead.requestSubmitted') || 'Demande soumise avec succès', 'success');
      const m = document.getElementById('requestResourceSimpleModal'); if (m) { m.classList.add('hidden'); m.style.display='none'; m.setAttribute('aria-hidden', 'true'); }
      // small delay to allow backend to commit, then refresh resources to show the new request
      await new Promise(r => setTimeout(r, 250));
      await this.loadResources();
    } catch (err) {
      console.error('Failed to submit simple resource request', err);
      const msg = err?.response?.data?.message || i18next.t('common.error') || 'Failed';
      showToast(msg, 'error');
    } finally { hideLoading(); }
  }

  async submitBudgetRequest(ev) {
    ev.preventDefault();
    const amt = Number(document.getElementById('request-budget-amount')?.value) || 0;
    const just = document.getElementById('request-budget-justification')?.value || '';
    if (amt <= 0) { showToast(i18next.t('common.error') || 'Invalid amount', 'error'); return; }
    showLoading();
    try {
      const payload = { request_type: 'budget', requested_budget_amount: amt, budget_justification: just };
      await apiService.deptHeadCreate.createResourceRequest(payload);
      showToast(i18next.t('deptHead.requestSubmitted') || 'Request submitted', 'success');
      document.getElementById('requestBudgetModal')?.classList.add('hidden');
    } catch (err) {
      console.error('Failed to submit budget request', err);
      const msg = err?.response?.data?.message || i18next.t('common.error') || 'Failed';
      showToast(msg, 'error');
    } finally { hideLoading(); }
  }

  async init() {
    // Store instance globally for onclick handlers
    window.__deptHeadDashboardInstance = this;
    
    const app = document.getElementById('app');
    app.innerHTML = await this.render();
    const t = i18next.t.bind(i18next);

    // Event listeners
    document.getElementById('statusFilterSelect')?.addEventListener('change', (e) => {
      this.filterIncidents(e.target.value);
    });

    // Header buttons

    document.getElementById('cancelQuickAssignBtn')?.addEventListener('click', () => {
      this.closeQuickAssignModal();
    });

    document.getElementById('confirmQuickAssignBtn')?.addEventListener('click', () => {
      this.confirmQuickAssignment();
    });

    document.getElementById('cancelAssignBtn')?.addEventListener('click', () => {
      this.closeAssignModal();
    });

    document.getElementById('confirmAssignBtn')?.addEventListener('click', () => {
      this.confirmAssignment();
    });

    // Initialize stats controls and load data
    this.initStatsControls();

    // Listen for internal in-tab update events to refresh immediately
    window.addEventListener('incidents_updated_internal', () => {
      console.log('DeptHead detected internal incidents update (global listener), reloading incidents/workers/stats');
      try { this.loadIncidents(); } catch (err) { console.warn('Failed to reload incidents on internal update', err); }
      try { this.loadWorkers(); } catch (err) { console.warn('Failed to reload workers on internal update', err); }
      try { this.loadStats && this.loadStats(); } catch (err) { console.warn('Failed to reload stats on internal update', err); }
    });

    await Promise.all([
      this.loadStats(),
      this.loadIncidents(),
      this.loadWorkers(),
      this.loadResources()
    ]);
    // Load approvals separately so the approvals panel can render
    await this.loadApprovals();

    // Attach incident status handlers after initial load
    this.attachIncidentStatusHandlers();

    // Recent quick-range buttons for incidents (7/30/90) + status filter
    const recent7 = document.getElementById('recent-last-7');
    const recent30 = document.getElementById('recent-last-30');
    const recent90 = document.getElementById('recent-last-90');
    const statusSelect = document.getElementById('statusFilterSelect');
    // Ensure the header status selector defaults to 'all' (Tous)
    if (statusSelect) statusSelect.value = 'all';
    const toISODate = (d) => d.toISOString().slice(0,10);
    const applyIncidentsRange = async (days) => {
      const now = new Date();
      const prior = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
      const params = { start_date: toISODate(prior), end_date: toISODate(now), per_page: 100 };
      if (statusSelect && statusSelect.value && statusSelect.value !== 'all') params.status = statusSelect.value;
      await this.loadIncidents(params);
    };
    recent7?.addEventListener('click', () => applyIncidentsRange(7));
    recent30?.addEventListener('click', () => applyIncidentsRange(30));
    recent90?.addEventListener('click', () => applyIncidentsRange(90));

    // Wire status select to client-side filter when changed
    statusSelect?.addEventListener('change', (e) => {
      const val = e.target.value || 'all';
      this.renderIncidents(val === 'all' ? 'all' : val);
    });

    // Logout button
    const logoutBtn = document.getElementById('dept-head-dashboard-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        authService.logout();
        showToast(t('nav.logout'), 'success');
        router.navigate('/');
      });
    }

    // Language selector
    const langBtn = document.getElementById('dept-head-lang-switcher-btn');
    const langMenu = document.getElementById('dept-head-lang-menu');
    if (langBtn && langMenu) {
      // Toggle menu on button click
      langBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        langMenu.classList.toggle('hidden');
      });
      
      // Handle language selection
      langMenu.addEventListener('click', async (e) => {
        const option = e.target.closest('.lang-option');
        if (option) {
          const lang = option.getAttribute('data-lang');
          await i18next.changeLanguage(lang);
          // Re-render the dashboard to update all labels
          const app = document.getElementById('app');
          app.innerHTML = await this.render();
          // Re-attach all handlers
          await this.init();
        }
      });
      
      // Close menu when clicking outside
      document.addEventListener('click', (e) => {
        if (!langBtn.contains(e.target) && !langMenu.contains(e.target)) {
          langMenu.classList.add('hidden');
        }
      });
    }

    // Add worker button and handlers
    const addWorkerBtn = document.getElementById('dept-head-add-worker');
    let addWorkerModal = document.getElementById('addWorkerModal');
    let addWorkerCancel = document.getElementById('add-worker-cancel');
    let addWorkerForm = document.getElementById('add-worker-form');

    // If modal markup doesn't exist (we render a simplified skeleton), create a minimal modal so handlers work
    if (!addWorkerModal) {
      try {
        addWorkerModal = document.createElement('div');
        addWorkerModal.id = 'addWorkerModal';
        addWorkerModal.className = 'hidden fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50';
        addWorkerModal.setAttribute('aria-hidden', 'true');
        addWorkerModal.innerHTML = `
          <div class="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 class="text-lg font-semibold mb-4">${safe('deptHead.addWorker','Add Worker')}</h3>
            <form id="add-worker-form" class="space-y-4">
              <div>
                <label for="add-worker-email" class="block text-sm font-medium text-neutral-700 mb-2">${safe('deptHead.workerEmail','Email')}</label>
                <input type="email" id="add-worker-email" placeholder="${safe('deptHead.workerEmailPlaceholder','name@example.com')}" class="input-field" required />
              </div>
              <div>
                <label for="add-worker-fullname" class="block text-sm font-medium text-neutral-700 mb-2">${safe('deptHead.workerFullName','Full name')}</label>
                <input type="text" id="add-worker-fullname" placeholder="${safe('deptHead.workerFullNamePlaceholder','John Doe')}" class="input-field" required />
              </div>
              <div class="flex gap-3">
                <button type="button" id="add-worker-cancel" class="btn-secondary">${safe('common.cancel','Cancel')}</button>
                <button type="submit" class="btn-primary">${safe('deptHead.addWorker','Add Worker')}</button>
              </div>
            </form>
          </div>`;
        document.body.appendChild(addWorkerModal);
        addWorkerCancel = addWorkerModal.querySelector('#add-worker-cancel');
        addWorkerForm = addWorkerModal.querySelector('#add-worker-form');
      } catch (e) { console.warn('Failed to create addWorkerModal dynamically', e); }
    }

    // Ensure assign modal exists so assign flows work (created dynamically if missing)
    let assignModal = document.getElementById('assignModal');
    let workerSelect = document.getElementById('workerSelect');
    let prioritySelect = document.getElementById('prioritySelect');
    let notesTextarea = document.getElementById('notesTextarea');
    if (!assignModal) {
      try {
        assignModal = document.createElement('div');
        assignModal.id = 'assignModal';
        assignModal.className = 'hidden fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50';
        assignModal.setAttribute('aria-hidden', 'true');
        assignModal.innerHTML = `
          <div class="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 class="text-lg font-semibold mb-3">${safe('deptHead.assignModalTitle','Assign Workers')}</h3>
            <form id="assign-form" class="space-y-3">
              <div>
                <label class="block text-sm font-medium text-neutral-700 mb-2">${safe('deptHead.selectWorkers','Select worker(s)')}</label>
                <div id="workerCheckboxList" class="space-y-2 max-h-60 overflow-y-auto border rounded p-3"></div>
              </div>
              <div class="flex gap-3 justify-end">
                <button type="button" id="assign-cancel" class="btn-secondary">${safe('common.cancel','Cancel')}</button>
                <button type="submit" class="btn-primary">${safe('deptHead.assign','Assign')}</button>
              </div>
            </form>
          </div>`;
        document.body.appendChild(assignModal);
        workerSelect = document.getElementById('workerSelect');
        const assignForm = assignModal.querySelector('#assign-form');
        const assignCancel = assignModal.querySelector('#assign-cancel');
        assignForm?.addEventListener('submit', (e) => { e.preventDefault(); this.confirmAssignment(); });
        assignCancel?.addEventListener('click', () => { this.closeAssignModal(); });
      } catch (e) { console.warn('Failed to create assignModal dynamically', e); }
    }

    // Ensure request resource modals exist (create minimal versions if missing)
    let requestResourceModal = document.getElementById('requestResourceModal');
    if (!requestResourceModal) {
      try {
        requestResourceModal = document.createElement('div');
        requestResourceModal.id = 'requestResourceModal';
        requestResourceModal.className = 'hidden fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50';
        requestResourceModal.setAttribute('aria-hidden', 'true');
        requestResourceModal.innerHTML = `
          <div class="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 class="text-lg font-semibold mb-3">${safe('deptHead.requestResourceTitle','Request Resource')}</h3>
            <form id="request-resource-form" class="space-y-3">
              <div>
                <label class="block text-sm font-medium mb-1">${safe('deptHead.selectResource','Resource')}</label>
                <select id="request-resource-select" class="input-field w-full"></select>
              </div>
              <div>
                <label class="block text-sm font-medium mb-1">${safe('mayor.selectIncident','Incident')}</label>
                <select id="request-resource-incident-select" class="input-field w-full"></select>
              </div>
              <div>
                <label class="block text-sm font-medium mb-1">${safe('deptHead.quantity','Quantity')}</label>
                <input id="request-resource-quantity" type="number" min="1" value="1" class="input-field w-full" />
              </div>
              <div class="flex gap-3 justify-end">
                <button type="button" id="request-resource-cancel" class="btn-secondary">${safe('common.cancel','Cancel')}</button>
                <button type="submit" class="btn-primary">${safe('deptHead.request','Request')}</button>
              </div>
            </form>
          </div>`;
        document.body.appendChild(requestResourceModal);
        // Attach handlers
        requestResourceModal.querySelector('#request-resource-cancel')?.addEventListener('click', () => {
          requestResourceModal.classList.add('hidden'); requestResourceModal.style.display = 'none';
          try { (document.getElementById('dept-head-request-resource') || document.body).focus(); } catch (e) { /* noop */ }
        });
        requestResourceModal.querySelector('#request-resource-form')?.addEventListener('submit', (e) => this.submitResourceRequest(e));
      } catch (e) { console.warn('Failed to create requestResourceModal dynamically', e); }
    }

    let requestResourceSimpleModal = document.getElementById('requestResourceSimpleModal');
    if (!requestResourceSimpleModal) {
      try {
        requestResourceSimpleModal = document.createElement('div');
        requestResourceSimpleModal.id = 'requestResourceSimpleModal';
        requestResourceSimpleModal.className = 'hidden fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50';
        requestResourceSimpleModal.setAttribute('aria-hidden', 'true');
        requestResourceSimpleModal.innerHTML = `
          <div class="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 class="text-lg font-semibold mb-3">${safe('deptHead.requestResourceSimpleTitle','Request Resource')}</h3>
            <form id="request-resource-simple-form" class="space-y-3">
              <div id="request-resource-simple-name" class="text-sm text-neutral-700"></div>
              <div>
                <label class="block text-sm font-medium mb-1">${safe('deptHead.quantity','Quantity')}</label>
                <input id="request-resource-simple-quantity" type="number" min="1" value="1" class="input-field w-full" />
              </div>
              <div class="flex gap-3 justify-end">
                <button type="button" id="request-resource-simple-cancel" class="btn-secondary">${safe('common.cancel','Cancel')}</button>
                <button type="submit" class="btn-primary">${safe('deptHead.request','Request')}</button>
              </div>
            </form>
          </div>`;
        document.body.appendChild(requestResourceSimpleModal);
        requestResourceSimpleModal.querySelector('#request-resource-simple-cancel')?.addEventListener('click', () => {
          requestResourceSimpleModal.classList.add('hidden'); requestResourceSimpleModal.style.display = 'none';
          try { (document.getElementById('dept-head-request-resource-simple') || document.body).focus(); } catch (e) { /* noop */ }
        });
        requestResourceSimpleModal.querySelector('#request-resource-simple-form')?.addEventListener('submit', (e) => this.submitSimpleResourceRequest(e));
      } catch (e) { console.warn('Failed to create requestResourceSimpleModal dynamically', e); }
    }

    if (addWorkerBtn && addWorkerModal) {
      addWorkerBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        console.log('Add worker button clicked');
        if (!addWorkerModal.classList.contains('hidden')) {
          console.log('Modal already visible');
          try {
            const cs = window.getComputedStyle(addWorkerModal);
            console.log('ComputedStyle', { display: cs.display, visibility: cs.visibility, opacity: cs.opacity, zIndex: cs.zIndex });
            console.log('ClassList', addWorkerModal.className);
            const inner = addWorkerModal.querySelector('div');
            if (inner) console.log('Inner element computedStyle', window.getComputedStyle(inner));
          } catch (err) {
            console.error('Error reading computed style', err);
          }
          return;
        }

        // Move modal to document.body to avoid ancestor clipping/stacking contexts
        try {
          if (addWorkerModal.parentElement !== document.body) {
            document.body.appendChild(addWorkerModal);
          }
          addWorkerModal.style.position = 'fixed';
          addWorkerModal.style.top = '0';
          addWorkerModal.style.left = '0';
          addWorkerModal.style.right = '0';
          addWorkerModal.style.bottom = '0';
        } catch (err) {
          console.error('Failed to reparent modal to body', err);
        }

        // Force show with explicit styles and high z-index
        addWorkerModal.classList.remove('hidden');
        addWorkerModal.style.display = 'flex';
        addWorkerModal.style.opacity = '1';
        addWorkerModal.style.visibility = 'visible';
        addWorkerModal.style.zIndex = '99999';
        addWorkerModal.setAttribute('aria-hidden', 'false');
        // Ensure inner panel is visible
        try {
          const panel = addWorkerModal.querySelector('div');
          if (panel) {
            panel.style.background = 'white';
            panel.style.zIndex = '100000';
          }
        } catch (err) {
          console.error('Error forcing panel styles', err);
        }

        // Focus first input for UX
        setTimeout(() => {
          const input = document.getElementById('add-worker-email');
          if (input) input.focus();
        }, 50);
      });
    } else {
      console.error('Add worker button or modal not found', { btn: !!addWorkerBtn, modal: !!addWorkerModal });
    }

    // Delegated handler as a fallback in case the element is replaced by hot reload
    document.addEventListener('click', (ev) => {
      const target = ev.target.closest && ev.target.closest('[data-action="add-worker"]');
      if (target) {
        const modal = document.getElementById('addWorkerModal');
        if (modal) {
          if (!modal.classList.contains('hidden')) {
            console.log('Delegated: modal already visible');
            try { console.log('Delegated computed style', window.getComputedStyle(modal)); } catch (e) {}
            return;
          }
          console.log('Delegated: opening addWorkerModal');
          try {
            if (modal.parentElement !== document.body) {
              document.body.appendChild(modal);
            }
            modal.style.position = 'fixed';
            modal.style.top = '0';
            modal.style.left = '0';
            modal.style.right = '0';
            modal.style.bottom = '0';
          } catch (err) {
            console.error('Failed to reparent delegated modal to body', err);
          }
          modal.classList.remove('hidden');
          modal.style.display = 'flex';
          modal.style.opacity = '1';
          modal.style.visibility = 'visible';
          modal.style.zIndex = '99999';
          modal.setAttribute('aria-hidden', 'false');
          try {
            const panel = modal.querySelector('div');
            if (panel) {
              panel.style.background = 'white';
              panel.style.zIndex = '100000';
            }
          } catch (err) { console.error(err); }
          setTimeout(() => {
            const input = document.getElementById('add-worker-email');
            if (input) input.focus();
          }, 50);
        } else {
          console.error('Delegated handler: addWorkerModal not found');
        }
      }
    });

    addWorkerCancel?.addEventListener('click', () => {
      if (addWorkerModal) {
        addWorkerModal.classList.add('hidden');
        addWorkerModal.style.display = 'none';
        addWorkerModal.style.visibility = 'hidden';
        addWorkerModal.setAttribute('aria-hidden', 'true');
      }
      try {
        (addWorkerBtn || document.getElementById('dept-head-add-worker') || document.body).focus();
      } catch (e) { /* noop */ }
    });

    addWorkerForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('add-worker-email')?.value.trim();
      const fullName = document.getElementById('add-worker-fullname')?.value.trim();

      if (!email || !fullName) {
        showToast(t('deptHead.errors.missingFields') || 'Please provide email and full name', 'error');
        return;
      }

      showLoading();
      try {
        // Ensure we have the authenticated official details (municipality + department)
        let municipalityId = authService.getUserMunicipality();
        let departmentKey = authService.getUserDepartment();
        if (!municipalityId || !departmentKey) {
          try {
            const meResp = await apiService.officialsSelf.me();
            const me = meResp.data || meResp;
            municipalityId = municipalityId || me.work_municipality_id;
            departmentKey = departmentKey || me.department_key;
          } catch (meErr) {
            console.error('Failed to fetch current official details', meErr);
          }
        }

        const payload = {
          email,
          full_name: fullName,
          work_municipality_id: municipalityId,
          department_key: departmentKey,
          is_department_head: false
        };

        // Close modal immediately to avoid blocking UI
        const previousValues = { email, fullName };
        if (addWorkerModal) {
          addWorkerModal.classList.add('hidden');
          addWorkerModal.style.display = 'none';
          addWorkerModal.style.visibility = 'hidden';
          addWorkerModal.setAttribute('aria-hidden', 'true');
        }
        try { addWorkerForm.reset(); } catch (e) {}

        // Perform invite request; refresh workers in background to keep UI responsive
        await apiService.officialsAdmin.invite(payload);
        showToast(t('deptHead.addWorkerSuccess') || 'Worker invited successfully', 'success');
        // Refresh workers but don't await to avoid UI freeze
        this.loadWorkers().catch(err => console.error('Background loadWorkers failed', err));
        const workersContainer = document.getElementById('workersContainer');
        if (workersContainer) {
          workersContainer.scrollIntoView({ behavior: 'smooth' });
          workersContainer.focus?.();
        }
      } catch (err) {
        console.error('Failed to invite worker:', err);
        const msg = err.response?.data?.message || t('deptHead.errors.addWorkerFailed') || 'Failed to add worker';
        showToast(msg, 'error');
      } finally {
        hideLoading();
      }
    });

    // Setup global function for assignment
    window.openAssignModal = (incidentId) => this.openAssignModal(incidentId);

    // Request buttons delegation
    document.addEventListener('click', (e) => {
      const reqRes = e.target.closest && e.target.closest('.btn-request-resources');
      if (reqRes) {
        const caseId = reqRes.getAttribute('data-case-id');
        this.openRequestResourceModal(caseId);
      }
      const reqBud = e.target.closest && e.target.closest('.btn-request-budget');
      if (reqBud) {
        const caseId = reqBud.getAttribute('data-case-id');
        this.openRequestBudgetModal(caseId);
      }
    });

    // Listen for requests updates from other tabs (mayor approvals etc.)
    window.addEventListener('storage', (e) => {
      if (!e || !e.key) return;
      if (e.key === 'requests_updated') {
        console.log('Detected requests_updated in storage, reloading resources and approvals');
        try { this.loadResources(); } catch (err) {}
        try { this.loadApprovals && this.loadApprovals(); } catch (err) {}
      }
    });

    // Delegated handler for case-bound "Demander +" buttons (robust across re-renders)
    document.addEventListener('click', (e) => {
      const btn = e.target.closest && e.target.closest('.btn-request-resource-case');
      if (btn) {
        e.preventDefault();
        const rid = btn.getAttribute('data-resource-id');
        const cid = btn.getAttribute('data-case-id');
        const rname = btn.getAttribute('data-resource-name') || '';
        console.log('Delegated Demander+ click', { rid, cid, rname });
        // open simple modal bound to resource+case
        try { this.openRequestResourceSimpleModal(cid, rid, rname); } catch (err) { console.error('Failed to open simple request modal', err); }
      }
    });

    // Expose a global function for inline onclick handlers
    // Note: onclick passes (resourceId, caseId, resourceName) but openRequestResourceSimpleModal expects (caseId, resourceId, resourceName)
    window.__deptHeadRequestResource = (resourceId, caseId, resourceName) => {
      console.log('__deptHeadRequestResource called:', { resourceId, caseId, resourceName });
      const instance = window.__deptHeadDashboardInstance;
      if (instance) {
        // Swap caseId and resourceId to match the method signature
        instance.openRequestResourceSimpleModal(caseId, resourceId, resourceName || '');
      } else {
        console.error('Dashboard instance not found');
      }
    };

    // Modal cancel buttons
    document.getElementById('request-resource-cancel')?.addEventListener('click', () => {
      const m = document.getElementById('requestResourceModal'); if (m) { m.classList.add('hidden'); m.style.display='none'; }
    });
    document.getElementById('request-budget-cancel')?.addEventListener('click', () => {
      const m = document.getElementById('requestBudgetModal'); if (m) { m.classList.add('hidden'); m.style.display='none'; }
    });

    // Modal form submissions (guard to avoid double-binding)
    const _reqResForm = document.getElementById('request-resource-form');
    if (_reqResForm && !_reqResForm._deptBound) { _reqResForm.addEventListener('submit', (e) => this.submitResourceRequest(e)); _reqResForm._deptBound = true; }
    const _reqBudForm = document.getElementById('request-budget-form');
    if (_reqBudForm && !_reqBudForm._deptBound) { _reqBudForm.addEventListener('submit', (e) => this.submitBudgetRequest(e)); _reqBudForm._deptBound = true; }
    // Simple request modal handlers
    const _reqSimpleCancel = document.getElementById('request-resource-simple-cancel');
    _reqSimpleCancel?.addEventListener('click', () => { const m = document.getElementById('requestResourceSimpleModal'); if (m) { m.classList.add('hidden'); m.style.display='none'; } });
    const _reqSimpleForm = document.getElementById('request-resource-simple-form');
    if (_reqSimpleForm && !_reqSimpleForm._deptBound) { _reqSimpleForm.addEventListener('submit', (e) => this.submitSimpleResourceRequest(e)); _reqSimpleForm._deptBound = true; }

    // Approvals actions (accept / reject) - delegated to handle dynamic content
    document.addEventListener('click', async (e) => {
      const btn = e.target.closest && e.target.closest('.btn-approval-action');
      if (!btn) return;
      e.preventDefault();
      const action = btn.getAttribute('data-action');
      const reqId = btn.getAttribute('data-request-id');
      if (!reqId || !action) return;
      try {
        showLoading();
        if (action === 'approve') {
          // Use mayor approve endpoint if available; some backends require mayor privileges
          await apiService.mayor.approveRequest(reqId, { note: 'Approved via dept head UI' });
          // Optimistically update local copies if possible
          try {
            const req = (this.pendingApprovals || []).find(r => ((r.id || r.request_id || '') + '') === (reqId + ''));
            if (req && req.resource_id) {
              const rid = req.resource_id;
              const qty = Number(req.requested_quantity || req.quantity || 0);
              if (qty > 0 && this.resources && Array.isArray(this.resources)) {
                const r = this.resources.find(x => (x.resource_id || x.id || x.resourceId) == rid);
                if (r && typeof r.total_allocated === 'number') {
                  r.total_allocated = Math.max(0, (r.total_allocated || 0) - qty);
                }
                if (r && typeof r.quantity_on_hand === 'number') {
                  r.quantity_on_hand = Math.max(0, (r.quantity_on_hand || 0) - qty);
                }
              }
            }
          } catch (inner) { console.warn('Optimistic inventory update failed', inner); }
          showToast(i18next.t('deptHead.approvalApproved') || 'Request approved', 'success');
        } else if (action === 'reject') {
          await apiService.mayor.denyRequest(reqId, { note: 'Rejected via dept head UI' });
          showToast(i18next.t('deptHead.approvalRejected') || 'Request rejected', 'success');
        }
        // Refresh local lists
        await this.loadResources();
        await this.loadApprovals();
      } catch (err) {
        console.error('Approval action failed', err);
        const msg = err?.response?.data?.message || i18next.t('common.error') || 'Failed';
        showToast(msg, 'error');
      } finally { hideLoading(); }
    });
  }

  async loadApprovals() {
    try {
      // Try dept-head resource requests first (requests made by this head). If none, try mayor pending requests.
      let resp = await apiService.deptHead.getResourceRequests({ status: 'pending', per_page: 50 }).catch(() => null);
      if (!resp || !(resp.requests && resp.requests.length)) {
        const mayorResp = await apiService.mayor.getPendingApprovals().catch(() => null);
        resp = mayorResp ? { requests: mayorResp.approvals || [] } : resp || { requests: [] };
      }
      this.pendingApprovals = resp.requests || [];
      console.log('Loaded pending approvals:', (this.pendingApprovals || []).length, this.pendingApprovals.slice(0,5));
      this.renderApprovals();
    } catch (err) {
      console.error('Failed to load approvals', err);
      this.pendingApprovals = this.pendingApprovals || [];
      this.renderApprovals();
    }
  }

  renderApprovals() {
    const container = document.getElementById('approvalsContainer');
    if (!container) return;
    const approvals = this.pendingApprovals || [];
    if (approvals.length === 0) {
      container.innerHTML = `<div class="text-sm text-neutral-gray-500">${i18next.t('deptHead.noApprovals') || 'Aucune approbation en attente'}</div>`;
      return;
    }
    // Build cards with robust field extraction
    const rows = approvals.map(req => {
      const id = req.id || req.request_id || req.requestId || '';
      // Extract case id from description or dedicated field
      let caseId = 'unknown';
      if (req.description && typeof req.description === 'string') {
        const m = req.description.match(/(?:For incident|For case)\s+(\S+)/i);
        if (m && m[1]) caseId = m[1];
      }
      caseId = caseId === 'unknown' ? (req.case_id || req.caseId || req.incident_case_id || req.report_case_id || 'unknown') : caseId;
      const title = String(req.incident_title || req.report_title || (req.report && req.report.title) || req.title || '').trim() || 'unknown';
      const requester = String(req.requested_by_name || req.requester_name || req.requester?.full_name || req.created_by || req.created_by_name || '').trim() || (i18next.t('deptHead.unknownRequester') || 'unknown');
      const date = String(this.formatRequestDate(req.created_at || req.requested_at || req.createdAt || req.created) || '').trim();
      const resourceName = String(req.resource_name || (req.resource && req.resource.name) || req.resource?.name || req.resource_id || '').trim();
      const qty = Number(req.requested_quantity || req.requestedQuantity || req.quantity || 0) || 0;

      const safeCase = String(caseId || '').trim() || 'unknown';
      const safeTitle = title || 'unknown';
      const safeRequester = requester || (i18next.t('deptHead.unknownRequester') || 'unknown');
      const safeDate = date || '';
      const safeResource = resourceName || '';

      return `
        <div class="text-sm p-2 border border-neutral-gray-200 rounded hover:bg-gray-50">
          <div class="flex items-start justify-between">
            <div>
              <p class="font-medium text-dark-gray">${safeCase} — ${safeTitle}</p>
              <p class="text-xs text-neutral-gray-500 mt-1">${safeResource}${safeResource ? ' · ' : ''}${qty} ${this.formatUnit(qty, req.unit || req.resource?.unit || '')}</p>
              <p class="text-xs text-neutral-gray-400 mt-1">${i18next.t('deptHead.requestedBy') || 'Requested by'}: ${safeRequester}${safeDate ? ' · ' + safeDate : ''}</p>
            </div>
            <div class="ml-3 flex flex-col items-end gap-2">
              <button class="btn-outline btn-approval-action" data-request-id="${id}" data-action="reject">${i18next.t('common.reject') || 'Reject'}</button>
              <button class="btn-primary btn-approval-action" data-request-id="${id}" data-action="approve">${i18next.t('common.accept') || 'Accept'}</button>
            </div>
          </div>
        </div>`;
    }).join('');

    container.innerHTML = `<div class="space-y-2">${rows}</div>`;
  }

  async loadStats(params = {}) {
    try {
      const response = await apiService.deptHead.getStats(params);
      this.stats = response.stats;
      this.renderStats();
    } catch (error) {
      console.error('Failed to load stats:', error);
      showToast(i18next.t('deptHead.errors.loadFailed') || 'Failed to load stats', 'error');
    }
  }

  initStatsControls() {
    const startInput = document.getElementById('stats-start-date');
    const endInput = document.getElementById('stats-end-date');
    const applyBtn = document.getElementById('apply-stats-range');
    const last7Btn = document.getElementById('stats-last-7');
    const last30Btn = document.getElementById('stats-last-30');
    const last90Btn = document.getElementById('stats-last-90');
    const resetBtn = document.getElementById('stats-reset');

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

    const now = new Date();
    const prior = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    if (startInput) startInput.value = formatFrench(prior.toISOString().slice(0,10));
    if (endInput) endInput.value = formatFrench(now.toISOString().slice(0,10));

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
    } catch (e) { console.warn('flatpickr init failed for deptHead dashboard', e); }

    applyBtn?.addEventListener('click', async () => {
      const s = parseFrenchToIso(startInput.value);
      const e = parseFrenchToIso(endInput.value);
      if (!s || !e) { showToast('Veuillez sélectionner une plage de dates au format JJ/MM/AAAA', 'error'); return; }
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
      const now = new Date();
      const prior = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      startInput.value = formatFrench(prior.toISOString().slice(0,10));
      endInput.value = formatFrench(now.toISOString().slice(0,10));
      await this.loadStats({ start_date: parseFrenchToIso(startInput.value), end_date: parseFrenchToIso(endInput.value) });
    });
  }

  

  async loadIncidents(params = {}) {
    showLoading();

    try {
      const response = await apiService.deptHead.getIncidents(params);
      this.incidents = response.incidents || [];
      this.renderIncidents();
      // Re-render workers so availability is recalculated based on freshly loaded incidents
      try { this.renderWorkers(); } catch (e) { console.warn('renderWorkers after loadIncidents failed', e); }
    } catch (error) {
      console.error('Failed to load incidents:', error);
      showToast(i18next.t('deptHead.errors.loadFailed'), 'error');
    } finally {
      hideLoading();
    }
  }

  filterIncidents(status) {
    this.renderIncidents(status);
  }

  renderIncidents(statusFilter = 'all') {
    const container = document.getElementById('incidentsContainer');
    if (!container) return;

    let filtered = this.incidents;
    if (statusFilter !== 'all') {
      filtered = this.incidents.filter(inc => inc.status === statusFilter);
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="text-center py-8 text-neutral-gray-500">
          <div class="text-4xl mb-2">📭</div>
          <p>${i18next.t('deptHead.noIncidents')}</p>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="space-y-4">
        ${filtered.map(incident => this.renderIncidentCard(incident)).join('')}
      </div>
    `;

    // After rendering, attach handlers for the new status controls
    this.attachIncidentStatusHandlers();
    // Attach navigation handlers for "More details" buttons inserted above
    document.querySelectorAll('.dept-more-details').forEach(btn => {
      btn.removeEventListener('click', this._deptMoreDetailsHandler);
      this._deptMoreDetailsHandler = (e) => {
        const url = e.currentTarget && e.currentTarget.getAttribute('data-case-url');
        if (url && window.router && window.router.navigateTo) window.router.navigateTo(url);
      };
      btn.addEventListener('click', this._deptMoreDetailsHandler);
    });
  }

  attachIncidentStatusHandlers() {
    // Auto-apply status when the select changes (no update button click required)
    document.querySelectorAll('select.incident-status-select').forEach(select => {
      // store previous value so we can revert if assignment is cancelled
      try { select._previousValue = select.value; } catch (e) { select._previousValue = select.value; }
      // remove any prior listener if present by replacing the element listener
      const caseId = select.getAttribute('data-case-id');
      const handler = async (e) => {
        const status = e.target.value;
        try {
          // If user is attempting to set status to 'assigned', prompt to assign a worker instead
          if ((status || '').toString() === 'assigned') {
            showToast(i18next.t('deptHead.assignRequired') || 'You must assign a worker when marking Assigned', 'info');
            // Ensure worker list is fresh, then open the assign modal to choose a worker (user can pick the same or another)
            try { await this.loadWorkers(); } catch (e) { console.warn('Failed to refresh workers before opening assign modal', e); }
            // mark pending select so we can revert if cancelled
            this._pendingAssignSelect = select;
            this._pendingAssignPrevious = select._previousValue;
            try { select.value = select._previousValue; } catch (e) {}
            this.openAssignModal(caseId);
            return;
          }

          showLoading();
          await apiService.deptHead.updateIncidentStatus(caseId, { status });
          showToast(i18next.t('common.success') || 'Updated', 'success');

          // Optimistically update local incident and worker state to reflect new status
          try {
            const inc = (this.incidents || []).find(i => String(i.case_id || i.caseId || i.id) === String(caseId));
            if (inc) {
              const previousStatus = inc.status;
              inc.status = status;
              // If transitioning to assigned/in_progress, mark assigned worker busy
              const workerId = inc.assigned_to && (inc.assigned_to.id || inc.assigned_to.worker_id || inc.assigned_to_official_id) || inc.assigned_to || inc.assigned_to_name || null;
              if (this.isActiveStatus(status)) {
                if (workerId) {
                  const w = (this.workers || []).find(x => String(x.id) === String(workerId) || String(x.id) === String(inc.assigned_to?.id));
                  if (w) {
                    w.is_available = false;
                    // only increment if previous status was not already active
                    w.active_tasks = (w.active_tasks || 0) + (previousStatus && this.isActiveStatus(previousStatus) ? 0 : 1);
                    this.renderWorkers();
                  }
                }
              }
              // If resolved or archived, free the worker and decrement tasks
              if (this.isResolvedLike(status)) {
                if (workerId) {
                  const w = (this.workers || []).find(x => String(x.id) === String(workerId));
                  if (w) {
                    // only decrement if previous status was not already resolved/archived
                    w.active_tasks = Math.max(0, (w.active_tasks || 1) - (previousStatus && this.isResolvedLike(previousStatus) ? 0 : 1));
                    if ((w.active_tasks || 0) === 0) w.is_available = true;
                    this.renderWorkers();
                  }
                }
              }
              // update incidents list UI
              this.renderIncidents();
            }
          } catch (e) { console.warn('Optimistic status update failed', e); }

          // Refresh incidents, workers and stats so UI reflects the status change
          await this.loadIncidents();
          try { await this.loadWorkers(); } catch (e) { console.warn('loadWorkers failed after status change', e); }
          await this.loadStats();
        } catch (err) {
          console.error('Failed to auto-update status', err);
          const msg = err?.response?.data?.message || i18next.t('common.error') || 'Failed';
          showToast(msg, 'error');
        } finally { hideLoading(); }
      };
      select.removeEventListener('change', select._deptBoundChange);
      select._deptBoundChange = handler;
      select.addEventListener('change', handler);
    });
  }

  renderIncidentCard(incident) {
    const t = i18next.t.bind(i18next);
    const caseId = incident.case_id || incident.caseId || incident.id;
    const safeCaseIdForUrl = encodeURIComponent(String(caseId || ''));
    
    // Get assigned worker names (support both multiple workers and old single assignment)
    let workerNames = '';
    if (incident.assigned_workers && Array.isArray(incident.assigned_workers)) {
      workerNames = incident.assigned_workers.map(w => w.name).join(', ');
    } else if (incident.assigned_to_name) {
      workerNames = incident.assigned_to_name;
    } else if (incident.assigned_to && incident.assigned_to.name) {
      workerNames = incident.assigned_to.name;
    }

    return `
      <div class="border border-neutral-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
        <div class="flex justify-between items-start mb-3">
          <div class="flex-1">
            <div class="flex items-center gap-2 mb-1">
              <h4 class="font-semibold text-dark-gray break-words">${incident.title}</h4>
              ${workerNames ? `<span class="text-sm text-neutral-gray-600">· 👷 ${workerNames}</span>` : ''}
            </div>
            <p class="text-sm text-neutral-gray-600 whitespace-normal break-words mb-2">${incident.description || ''}</p>

            <div class="flex items-center gap-2 mb-2">
              ${StatusBadge(incident.status)}
              ${isBoosted(incident) ? `<span class="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-800">${t('mayor.boostedByMayor') || 'Boosté par le maire'}</span>` : ''}
            </div>

            <div class="flex gap-3 text-xs text-neutral-gray-500">
              <span class="text-neutral-gray-500">${typeof incident.location === 'object' ? (incident.location.address || incident.location.name || '') : (incident.location || '')}</span>
              <span class="text-neutral-gray-500">${formatDate(incident.created_at)} · ${getDaysHours(incident.created_at)}</span>
              ${workerNames && this.isActiveStatus(incident.status) ? `<span class="text-neutral-gray-500">${workerNames}</span>` : ''}
            </div>
          </div>

          <div class="flex flex-col items-end gap-3 ml-4">
              <div class="flex flex-col w-36 gap-2">
              <button data-case-url="/dept-head/incidents/${safeCaseIdForUrl}" class="btn-secondary h-10 w-36 inline-flex items-center justify-center text-sm dept-more-details">${safe('deptHead.moreDetails','Plus de détails')}</button>
            </div>

            <div class="mt-2 w-36">
              <label class="sr-only">${t('reports.statusLabel') || 'État'}</label>
              <select data-case-id="${caseId}" class="incident-status-select input-field h-10 text-sm w-36 inline-flex items-center px-3 leading-none box-border">
                <option value="received" ${incident.status === 'received' ? 'selected' : ''}>${safe('reports.status.received','Reçu')}</option>
                <option value="validated" ${incident.status === 'validated' ? 'selected' : ''}>${safe('reports.status.validated','Validé')}</option>
                <option value="assigned" ${incident.status === 'assigned' ? 'selected' : ''}>${safe('reports.status.assigned','Assigné')}</option>
                <option value="in_progress" ${incident.status === 'in_progress' ? 'selected' : ''}>${safe('reports.status.in_progress','En cours')}</option>
                <option value="resolved" ${incident.status === 'resolved' ? 'selected' : ''}>${safe('reports.status.resolved','Résolu')}</option>
                <option value="archived" ${incident.status === 'archived' ? 'selected' : ''}>${safe('reports.status.archived','Archivé')}</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  async loadWorkers() {
    try {
      const response = await apiService.deptHead.getWorkers();
      this.workers = response.workers || [];
      this.renderWorkers();
      this.populateWorkerSelect();
    } catch (error) {
      console.error('Failed to load workers:', error);
    }
  }

  renderWorkers() {
    const t = i18next.t.bind(i18next);
    const container = document.getElementById('workersContainer');
    if (!container) return;

    if (this.workers.length === 0) {
      container.innerHTML = `<p class="text-neutral-gray-500 text-sm">${t('deptHead.noAgentsAvailable') || 'Aucun agent disponible'}</p>`;
      return;
    }
    // Build worker cards showing availability and reports worked on
    container.innerHTML = `
      <div class="space-y-4">
        ${this.workers.map(worker => {
          const name = worker.full_name || worker.name || worker.email || (t('common.unknown') || 'Nom indisponible');
          // Robust assigned reports detection across possible payload shapes
          const assignedReports = (this.incidents || []).filter(r => {
            // Check new assigned_workers array first
            if (Array.isArray(r.assigned_workers)) {
              return r.assigned_workers.some(w => String(w.id) === String(worker.id));
            }
            // Fallback to old single assignment
            const at = r.assigned_to || r.assigned_to_official_id || r.assigned_to_id || r.assigned_to_official;
            if (!at) return false;
            if (typeof at === 'object') return (String(at.id) === String(worker.id) || String(at.worker_id) === String(worker.id));
            return (String(at) === String(worker.id));
          });

          // Worker is unavailable ONLY if they have tasks with status 'assigned' or 'in_progress'
          const assignedActiveReports = assignedReports.filter(r => {
            const st = this.normalizeStatus(r.status);
            return st === 'assigned' || st === 'inprogress';
          });
          // Worker becomes available ONLY when all their tasks are no longer assigned/in_progress
          const isAvailable = assignedActiveReports.length === 0;
          worker.is_available = isAvailable;
          // Ensure worker.active_tasks reflects number of active assigned reports for UI accuracy
          worker.active_tasks = assignedActiveReports.length;

          const reportsHtml = `
            <div class="mt-2 space-y-2 max-h-40 overflow-auto">
              ${assignedReports.map(rep => {
                    // Compute resolution time relative to the assignment time (not creation)
                    let resolutionInfo = '';
                    if (rep.status === 'resolved' && rep.resolved_at && rep.assigned_at) {
                      try {
                        const assigned = new Date(rep.assigned_at);
                        const resolved = new Date(rep.resolved_at);
                        const hours = Math.round(((resolved - assigned) / 3600000) * 10) / 10;
                        resolutionInfo = `<div class=\\"text-xs text-neutral-gray-500\\">${i18next.t('deptHead.resolutionSinceAssigned') || 'Temps de résolution depuis assignation'} ${hours}h</div>`;
                      } catch (e) { resolutionInfo = ''; }
                    }
                    const statusLabel = (i18next && i18next.exists && i18next.exists(`reports.status.${rep.status}`)) ? i18next.t(`reports.status.${rep.status}`) : (rep.status || '');
                    const assignedAt = rep.assigned_at ? (formatDate(rep.assigned_at) || rep.assigned_at) : '';
                    const assignedInfo = assignedAt ? `<div class=\\"text-xs text-neutral-gray-500\\">${safe('deptHead.assignedAt', 'Assigné le')} ${assignedAt}</div>` : '';
                    return `
                      <div class="border p-2 rounded bg-gray-50">
                        <div class="font-medium text-sm text-dark-gray">${rep.title || rep.case_id}</div>
                        <div class="text-xs text-neutral-gray-600">${(rep.description||'').substring(0,120)}</div>
                        <div class="mt-2 text-xs text-neutral-gray-600">${statusLabel}</div>
                        <div class="flex items-center justify-between mt-2 text-xs">
                          ${assignedInfo}
                          ${resolutionInfo}
                        </div>
                      </div>`;
                  }).join('')}
            </div>`;

          return `
            <div class="w-full border border-neutral-gray-200 rounded p-3">
              <div class="flex items-start justify-between">
                <div>
                  <p class="font-medium text-sm text-dark-gray">${name}</p>
                </div>
                <div class="text-right">
                  <div class="text-sm ${isAvailable ? 'text-green-600' : 'text-orange-500'}">${isAvailable ? (t('deptHead.available') || 'Disponible') : (t('deptHead.busy') || 'Occupé')}</div>
                  <div class="text-xs text-neutral-gray-500">${worker.email || ''}</div>
                </div>
              </div>
              ${reportsHtml}
            </div>`;
        }).join('')}
      </div>
    `;
  }

  populateWorkerSelect() {
    const container = document.getElementById('workerCheckboxList');
    if (!container) return;

    // Clear existing checkboxes
    container.innerHTML = '';

    // Deduplicate workers by id and populate with robust name resolution
    const seen = new Set();
    (this.workers || []).forEach(worker => {
      if (!worker || !worker.id) return;
      if (seen.has(worker.id)) return;
      seen.add(worker.id);

      const label = document.createElement('label');
      label.className = 'flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer';
      
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.value = worker.id;
      checkbox.className = 'worker-checkbox';
      checkbox.id = `worker-checkbox-${worker.id}`;
      
      const nameSpan = document.createElement('span');
      nameSpan.className = 'text-sm';
      nameSpan.textContent = worker.full_name || worker.name || worker.email || worker.id;
      
      label.appendChild(checkbox);
      label.appendChild(nameSpan);
      container.appendChild(label);
    });
  }

  async loadResources() {
    try {
      // Load resource allocations and resource requests in parallel
      const [allocResp, requestsResp] = await Promise.all([
        apiService.deptHead.getResourceAllocations().catch(err => ({ resources: [] })),
        apiService.deptHead.getResourceRequests().catch(err => ({ requests: [] }))
      ]);
      
      const resources = allocResp.resources || [];
      this.resourceRequests = requestsResp.requests || [];
      console.log('Loaded resource requests:', (this.resourceRequests || []).length, this.resourceRequests.slice(0,3));
      
      if (resources && resources.length > 0) {
        this.resources = resources;
        this.renderResources(resources);
        return;
      }

      // Fallback: if server didn't return allocations, fallback to inventory endpoint
      const response = await apiService.deptHead.getResources();
      const inv = response.resources || [];
      this.resources = inv;
      this.renderResources(inv);
    } catch (error) {
      console.error('Failed to load resources:', error);
    }
  }

  formatUnit(q, unit) {
    // Stronger pluralization handling with explicit language fallbacks
    if (!unit) return '';
    try {
      const unitStr = (typeof unit === 'string' ? unit : unit?.name || unit?.unit || 'unit');
      const raw = ('' + unitStr).trim();
      const normalized = raw.toLowerCase().replace(/\./g,'').replace(/s$/,'');
      
      // Direct string matching for common backend values
      const directMap = {
        'unit': 'unit',
        'units': 'unit',
        'unité': 'unit',
        'unités': 'unit',
        'unite': 'unit',
        'unites': 'unit',
        'piece': 'piece',
        'pièce': 'piece',
        'pieces': 'piece',
        'pièces': 'piece',
        'pcs': 'piece',
        'pc': 'piece',
        'each': 'piece',
        'kg': 'kg',
        'kilo': 'kg',
        'litre': 'litre',
        'l': 'litre',
        'lt': 'litre'
      };
      
      const keyBase = directMap[normalized] || directMap[raw.toLowerCase()] || 'unit';
      console.log('formatUnit keyBase:', keyBase, 'quantity:', q);

      // Always use fallbacks for reliability
      const lang = (i18next.language || 'fr').split('-')[0];
      const fallbacks = {
        fr: { unit: ['unité','unités'], piece: ['pièce','pièces'], kg: ['kg','kg'], litre: ['litre','litres'] },
        en: { unit: ['unit','units'], piece: ['piece','pieces'], kg: ['kg','kg'], litre: ['litre','litres'] },
        ar: { unit: ['وحدة','وحدات'], piece: ['قطعة','قطع'], kg: ['كغ','كغ'], litre: ['لتر','لترات'] }
      };
      const sets = fallbacks[lang] || fallbacks['en'];
      const result = sets[keyBase] ? (q > 1 ? sets[keyBase][1] : sets[keyBase][0]) : (q > 1 ? (raw + 's') : raw);
      return result;
    } catch (e) {
      console.error('Unit translation failed', e);
      return q > 1 ? (unit + 's') : unit;
    }
  }

  formatRequestDate(iso) {
    if (!iso) return '';
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return iso;
      const lang = (i18next.language || 'fr').split('-')[0];
      if (lang === 'fr') {
        const dd = String(d.getDate()).padStart(2,'0');
        const mm = String(d.getMonth()+1).padStart(2,'0');
        const yyyy = d.getFullYear();
        const hh = String(d.getHours()).padStart(2,'0');
        const min = String(d.getMinutes()).padStart(2,'0');
        return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
      }
      // default ISO-ish
      return d.toLocaleString();
    } catch (e) { return iso; }
  }

  renderResources(resources) {
    const container = document.getElementById('resourcesContainer');
    if (!container) return;
    if (!resources || resources.length === 0) {
      container.innerHTML = `<p class="text-neutral-gray-500 text-sm">${safe('deptHead.noAllocatedResources','Aucune ressource allouée aux incidents')}</p>`;
      return;
    }

    // Simplified rendering: requests and request buttons removed because request flows were disabled server-side.
    const self = this;
    container.innerHTML = `
      <div class="space-y-3">
        ${resources.map(res => {
          const resourceNameRaw = res.resource_name || res.name || safe('deptHead.unknownResource','Ressource inconnue');
          const resourceSlug = (resourceNameRaw || '').toString().toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/g,'_').replace(/^_|_$/g,'');
          const translatedResource = (i18next && i18next.t) ? i18next.t('resourceNames.' + resourceSlug) : null;
          const resourceName = (translatedResource && !translatedResource.startsWith('resourceNames.')) ? translatedResource : resourceNameRaw;
          const totalLabel = safe('deptHead.totalAllocated','Total allocated');

          return `
          <div class="border p-3 rounded">
            <div class="flex items-center justify-between mb-2">
              <div class="font-medium text-sm text-dark-gray">${resourceName}</div>
              <div class="text-sm font-medium text-neutral-gray-600">${totalLabel}: ${res.total_allocated || 0}</div>
            </div>
            <div class="space-y-2">
              ${ (res.allocations || []).map(a => {
                const unitLabel = self.formatUnit(a.quantity, a.unit);
                const statusLabel = safe('reports.status.'+((a.incident_status||'').toString()), a.incident_status || '');
                const isResolved = ((a.incident_status||'').toString().toLowerCase().replace(/[^a-z0-9]/g,'')) === 'resolved' || ((a.incident_status||'').toString().toLowerCase().replace(/[^a-z0-9]/g,'')) === 'archived';
                const allocStatus = (a.status || a.allocation_status || '').toString().toLowerCase();
                const isConsumed = !!a.consumed || /consum|consomm|مستهلك/.test(allocStatus);

                return `
                <div class="flex items-start justify-between text-sm bg-gray-50 p-2 rounded">
                  <div class="flex-1">
                    <div class="font-medium">${a.case_id}${a.incident_title ? ' — ' + a.incident_title : ''}</div>
                    <div class="text-xs text-neutral-gray-600">${safe('mayor.quantityLabel','Quantité')}: ${a.quantity} ${unitLabel}${a.raw_quantity !== a.quantity ? ' ('+safe('deptHead.original','original')+' '+a.raw_quantity+')' : ''}</div>
                    <div class="text-xs text-neutral-gray-500">${safe('reports.statusLabel','Statut')}: ${statusLabel}</div>
                  </div>
                  <div class="ml-3 flex flex-col items-end gap-2">
                    ${isResolved || isConsumed ? `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-neutral-gray-600">${safe('deptHead.resourceConsumed','Consumed')}</span>` : ''}
                  </div>
                </div>
              `; }).join('') }
            </div>
          </div>
        `; }).join('') }
      </div>
    `;
  }

  async openSimpleResourceRequestModal() {
    const modal = document.getElementById('requestResourceSimpleModal');
    if (!modal) return;
    const qtyInput = document.getElementById('request-resource-simple-quantity');
    if (qtyInput) qtyInput.value = '1'; // default to 1
    modal.classList.remove('hidden');
    modal.style.display = 'flex';
    modal.setAttribute('aria-hidden', 'false');
  }
  async openAssignModal(incidentId) {
    // incidentId may be numeric id or case_id string; try multiple match strategies
    this.selectedIncident = this.incidents.find(inc => {
      if (!inc) return false;
      const cid = incidentId;
      return (inc.id && String(inc.id) === String(cid))
        || (inc.case_id && String(inc.case_id) === String(cid))
        || (inc.caseId && String(inc.caseId) === String(cid))
        || (inc.case_id && inc.case_id === cid);
    });
    // If not found locally, attempt to fetch the incident details as fallback
    if (!this.selectedIncident) {
      try {
        // try treating incidentId as case_id first
        const resp = await apiService.deptHead.getIncidentDetails(incidentId);
        const data = resp?.data ?? resp;
        this.selectedIncident = data.original_report ?? data.report ?? data;
      } catch (e) {
        console.warn('openAssignModal: failed to fetch incident by id/case_id', e);
      }
    }
    
    // If still no incident found, show error and return
    if (!this.selectedIncident) {
      showToast('Incident introuvable', 'error');
      return;
    }
    
    // Ensure assign modal exists and worker select is populated
    let modal = document.getElementById('assignModal');
    if (!modal) {
      // create minimal modal if it's missing
      try {
        const temp = document.getElementById('assignModal');
        modal = temp || document.querySelector('#assignModal');
      } catch (e) { modal = null; }
    }

    // If modal exists, ensure it's in DOM and the select is populated after it's present
    if (modal) {
      try {
        if (modal.parentElement !== document.body) document.body.appendChild(modal);
        
        // Update modal labels with current translations
        const modalTitle = modal.querySelector('h3');
        const selectLabel = modal.querySelector('label[class*="text-sm"]');
        const cancelBtn = modal.querySelector('#assign-cancel');
        const assignBtn = modal.querySelector('button[type="submit"]');

        // Listen for in-tab updates to refresh UI immediately
        window.addEventListener('incidents_updated_internal', () => {
          console.log('DeptHead detected internal incidents update, reloading incidents/workers/stats');
          try { this.loadIncidents(); } catch (err) { console.warn('Failed to reload incidents on internal update', err); }
          try { this.loadWorkers(); } catch (err) { console.warn('Failed to reload workers on internal update', err); }
          try { this.loadStats && this.loadStats(); } catch (err) { console.warn('Failed to reload stats on internal update', err); }
        });
        if (assignBtn) assignBtn.textContent = safe('deptHead.assign', 'Assign');
        
        // Populate worker select now that modal is attached
        try { this.populateWorkerSelect(); } catch (e) { console.warn('populateWorkerSelect failed', e); }
        modal.style.position = 'fixed';
        modal.style.zIndex = '99999';
        modal.classList.remove('hidden');
        modal.setAttribute('aria-hidden', 'false');
      } catch (err) { console.warn('Failed to show assign modal', err); }
    } else {
      // As a fallback, try populating worker select in document in case the dynamic modal created a select
      try { this.populateWorkerSelect(); } catch (e) { console.warn('populateWorkerSelect failed fallback', e); }
    }
    // New assign not yet confirmed
    this._assignConfirmed = false;
  }

  closeAssignModal() {
    this.selectedIncident = null;
    const modal = document.getElementById('assignModal');
    if (modal) {
      modal.classList.add('hidden');
      modal.style.opacity = '';
      modal.style.visibility = '';
      modal.setAttribute('aria-hidden', 'true');
    }

    // Move focus away from modal content to avoid aria-hidden on a focused element
    try {
      if (this._pendingAssignSelect) {
        this._pendingAssignSelect.focus();
      } else {
        document.body.focus();
      }
    } catch (e) { /* noop */ }

    // If there was a pending status-select that we opened the modal for and the assignment
    // was NOT confirmed, revert the select back to its previous value
    try {
      if (this._pendingAssignSelect) {
        if (!this._assignConfirmed && this._pendingAssignPrevious != null) {
          try {
            this._pendingAssignSelect.value = this._pendingAssignPrevious;
            // also trigger change handler to refresh UI if necessary
            const evt = new Event('change', { bubbles: true });
            this._pendingAssignSelect.dispatchEvent(evt);
          } catch (err) { console.warn('Failed to revert pending assign select', err); }
        }
        // clear pending markers
        this._pendingAssignSelect = null;
        this._pendingAssignPrevious = null;
        this._assignConfirmed = false;
      }
    } catch (err) { console.warn('Error handling pending assign revert', err); }
  }

  async openQuickAssignModal() {
    try {
      // Load validated incidents
      const validatedIncidents = this.incidents.filter(inc => inc.status === 'validated' && !inc.assigned_to);
      
      if (validatedIncidents.length === 0) {
        showToast(t('mayor.noValidatedIncidents') || 'Aucun incident validé disponible pour assignation', 'warning');
        return;
      }

      // Load available workers
      const workersRes = await apiService.deptHead.getAvailableWorkers();
      const workers = workersRes.data.workers || [];
      const availableWorkers = workers.filter(w => w.is_available);

      if (availableWorkers.length === 0) {
        showToast(t('deptHead.noAgentsAvailable') || 'Aucun agent disponible', 'warning');
        return;
      }

      // Populate incidents dropdown
      const incidentSelect = document.getElementById('quickAssignIncidentSelect');
      incidentSelect.innerHTML = `<option value="">${t('mayor.selectIncident') || 'Sélectionner un incident'}</option>`;
      validatedIncidents.forEach(inc => {
        const option = document.createElement('option');
        const caseId = inc.case_id || inc.caseId || inc.id;
        option.value = caseId; // Store case_id directly as value
        option.textContent = `${caseId} - ${inc.description?.substring(0, 50) || (t('reports.noDescription') || 'Sans description')}`;
        incidentSelect.appendChild(option);
      });

      // Populate workers dropdown
      const workerSelect = document.getElementById('quickAssignWorkerSelect');
      workerSelect.innerHTML = `<option value="">${(i18next && i18next.t) ? i18next.t('common.select') : 'Sélectionner'}</option>`;
      availableWorkers.forEach(worker => {
        const option = document.createElement('option');
        option.value = worker.id;
        option.textContent = `${worker.full_name} - ${worker.email}`;
        workerSelect.appendChild(option);
      });

      document.getElementById('quickAssignModal')?.classList.remove('hidden');
    } catch (error) {
      console.error('Error opening quick assign modal:', error);
      showToast('Erreur lors du chargement des données', 'error');
    }
  }

  closeQuickAssignModal() {
    document.getElementById('quickAssignModal')?.classList.add('hidden');
    document.getElementById('quickAssignIncidentSelect').value = '';
    document.getElementById('quickAssignWorkerSelect').value = '';
  }

  async confirmQuickAssignment() {
    const caseId = document.getElementById('quickAssignIncidentSelect')?.value;
    const workerId = document.getElementById('quickAssignWorkerSelect')?.value;

    if (!caseId) {
      showToast(t('mayor.selectIncidentRequired') || 'Veuillez sélectionner un incident', 'error');
      return;
    }

    if (!workerId) {
      showToast(t('deptHead.selectWorker') || 'Veuillez sélectionner un agent', 'error');
      return;
    }

    showLoading();

    try {
      await apiService.deptHead.assignWorkerToIncident(caseId, {
        worker_id: workerId
      });

      showToast(t('deptHead.assignmentSuccess') || 'Agent assigné avec succès', 'success');
      this.closeQuickAssignModal();
      
      // Optimistically update local state so UI reflects assignment immediately
      try {
        const w = (this.workers || []).find(x => String(x.id) === String(workerId));
        if (w) {
          w.is_available = false;
          w.active_tasks = (w.active_tasks || 0) + 1;
          this.renderWorkers();
        }
        // Update incident in place if present
        const inc = (this.incidents || []).find(i => String((i.case_id || i.caseId || i.id)) === String(caseId));
        if (inc) {
          inc.assigned_to = inc.assigned_to || {};
          inc.assigned_to.id = workerId;
          inc.assigned_to_name = (w && (w.full_name || w.name)) || inc.assigned_to_name || '';
          inc.status = 'assigned';
          inc.assigned_at = new Date().toISOString();
          // leave boost flags as-is; renderIncidentCard uses isBoosted helper
          this.renderIncidents();
        }
      } catch (e) { console.warn('Optimistic UI update failed', e); }

      // Reload data
      await this.loadIncidents();
    } catch (error) {
      console.error('Error assigning worker:', error);
      showToast('Erreur lors de l\'assignation', 'error');
    } finally {
      hideLoading();
    }
  }

  async confirmAssignment() {
    // Collect all checked worker IDs
    const checkedBoxes = document.querySelectorAll('.worker-checkbox:checked');
    const workerIds = Array.from(checkedBoxes).map(cb => cb.value);

    if (!workerIds || workerIds.length === 0) {
      showToast(i18next.t('deptHead.errors.selectWorker') || 'Please select at least one worker', 'error');
      return;
    }

    showLoading();

    try {
      if (!this.selectedIncident) {
        showToast(i18next.t('deptHead.errors.noIncidentSelected') || 'No incident selected', 'error');
        hideLoading();
        return;
      }
      const incidentIdentifier = this.selectedIncident.id || this.selectedIncident.case_id || this.selectedIncident.caseId;
      if (!incidentIdentifier) {
        showToast(i18next.t('deptHead.errors.missingIncidentIdentifier') || 'Selected incident missing identifier', 'error');
        hideLoading();
        return;
      }

      // Send worker_ids array to support multiple workers
      if (apiService.deptHead.assignWorkerToIncident) {
        await apiService.deptHead.assignWorkerToIncident(incidentIdentifier, { worker_ids: workerIds });
      } else {
        await apiService.deptHead.assignIncident(incidentIdentifier, { worker_ids: workerIds });
      }

      showToast(i18next.t('deptHead.assignmentSuccess'), 'success');
      this._assignConfirmed = true;
      this.closeAssignModal();

      // Optimistic UI update for multiple workers
      try {
        workerIds.forEach(workerId => {
          const w = (this.workers || []).find(x => String(x.id) === String(workerId));
          if (w) {
            w.is_available = false;
            w.active_tasks = (w.active_tasks || 0) + 1;
          }
        });
        this.renderWorkers();
        
        const inc = (this.incidents || []).find(i => String(i.id || i.case_id || i.caseId) === String(incidentIdentifier));
        if (inc) {
          // Store all assigned workers
          inc.assigned_workers = workerIds.map(wid => {
            const w = (this.workers || []).find(x => String(x.id) === String(wid));
            return {
              id: wid,
              name: w ? (w.full_name || w.name) : wid
            };
          });
          inc.assigned_to_name = inc.assigned_workers.map(w => w.name).join(', ');
          inc.status = 'assigned';
          inc.assigned_at = new Date().toISOString();
          this.renderIncidents();
        }
      } catch (e) { console.warn('Optimistic UI update failed', e); }

      await this.loadIncidents();
      try { localStorage.setItem('incidents_updated', String(Date.now())); } catch (e) {}
      try { window.dispatchEvent(new Event('incidents_updated_internal')); } catch (e) {}
    } catch (error) {
      console.error('Failed to assign incident:', error);
      showToast(i18next.t('deptHead.errors.assignFailed'), 'error');
    } finally {
      hideLoading();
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

  destroy() {
    delete window.openAssignModal;
  }
}

export default DepartmentHeadDashboard;