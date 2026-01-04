/**
 * Department Head Dashboard
 * Manage department incidents, assign workers, track resources
 */

import i18next from 'i18next';
import apiService from '../../services/api';
import { showToast } from '../../utils/toast';
import { showLoading, hideLoading } from '../../utils/loading';
import { formatDate, getRelativeTime } from '../../utils/dateFormatter';
import { StatusBadge, SeverityBadge } from '../../components/StatusBadge';
import { authService } from '../../services/auth';
import { router } from '../../router/index';

export class DepartmentHeadDashboard {
  constructor() {
    this.stats = null;
    this.incidents = [];
    this.workers = [];
    this.selectedIncident = null;
  }

  async render() {
    const t = i18next.t.bind(i18next);

    return `
      <div class="min-h-screen bg-light-gray py-8">
        <div class="max-w-7xl mx-auto px-4">
          <!-- Header -->
          <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
            <div>
              <h1 class="text-3xl font-bold text-dark-gray">${t('deptHead.dashboard')}</h1>
              <p class="text-neutral-gray-600 mt-2">${t('deptHead.welcome')}</p>
            </div>
            <div class="flex items-center gap-3">
              <button id="dept-head-add-worker" data-action="add-worker" class="btn-primary md:inline-block">➕ ${t('deptHead.addWorker') || 'Add Worker'}</button>
              <button id="dept-head-dashboard-logout" class="btn-outline self-start md:self-center">${t('nav.logout')}</button>
            </div>
          </div>

          <!-- Stats -->
          <div id="statsGrid" class="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            ${this.renderSkeletonCards(4)}
          </div>

          <!-- Main Content -->
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <!-- Incidents List -->
            <div class="lg:col-span-2">
              <div class="bg-white rounded-lg shadow-sm p-6">
                <div class="flex justify-between items-center mb-4">
                  <h2 class="text-xl font-semibold text-dark-gray">${t('deptHead.assignedIncidents')}</h2>
                  <select id="statusFilterSelect" class="input-field w-48">
                    <option value="all">${t('common.all')}</option>
                    <option value="pending">${t('reports.status.pending')}</option>
                    <option value="in_progress" selected>${t('reports.status.in_progress')}</option>
                    <option value="resolved">${t('reports.status.resolved')}</option>
                  </select>
                </div>
                <div id="incidentsContainer"></div>
              </div>
            </div>

            <!-- Sidebar -->
            <div class="space-y-6">
              <!-- Workers -->
              <div class="bg-white rounded-lg shadow-sm p-6">
                <h3 class="font-semibold text-dark-gray mb-4">👷 ${t('deptHead.workers')}</h3>
                <div id="workersContainer"></div>
              </div>

              <!-- Resources -->
              <div class="bg-white rounded-lg shadow-sm p-6">
                <h3 class="font-semibold text-dark-gray mb-4">🚛 ${t('deptHead.resources')}</h3>
                <div id="resourcesContainer"></div>
              </div>

              <!-- Quick Actions -->
              <div class="bg-white rounded-lg shadow-sm p-6">
                <h3 class="font-semibold text-dark-gray mb-4">${t('deptHead.quickActions')}</h3>
                <div class="space-y-2">
                  <button onclick="window.router.navigateTo('/dept-head/reports')" class="w-full btn-secondary text-left">
                    📋 ${t('deptHead.allReports')}
                  </button>
                  <button onclick="window.router.navigateTo('/dept-head/workers')" class="w-full btn-secondary text-left">
                    👷 ${t('deptHead.manageWorkers')}
                  </button>
                  <button onclick="window.router.navigateTo('/dept-head/resources')" class="w-full btn-secondary text-left">
                    🚛 ${t('deptHead.manageResources')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Assignment Modal -->
      <div id="assignModal" class="hidden fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4">
          <h3 class="text-xl font-semibold text-dark-gray mb-4">${t('deptHead.assignWorker')}</h3>
          <div class="mb-4">
            <label class="block text-sm font-medium text-dark-gray mb-2">${t('deptHead.selectWorker')}</label>
            <select id="workerSelect" class="input-field">
              <option value="">${t('common.select')}</option>
            </select>
          </div>
          <div class="mb-4">
            <label class="block text-sm font-medium text-dark-gray mb-2">${t('deptHead.priority')}</label>
            <select id="prioritySelect" class="input-field">
              <option value="1">${t('reports.severity.low')}</option>
              <option value="2" selected>${t('reports.severity.medium')}</option>
              <option value="3">${t('reports.severity.high')}</option>
              <option value="4">${t('reports.severity.critical')}</option>
            </select>
          </div>
          <div class="mb-6">
            <label class="block text-sm font-medium text-dark-gray mb-2">${t('deptHead.notes')}</label>
            <textarea id="notesTextarea" class="input-field" rows="3" placeholder="${t('deptHead.notesPlaceholder')}"></textarea>
          </div>
          <div class="flex gap-3">
            <button id="cancelAssignBtn" class="btn-secondary flex-1">${t('common.cancel')}</button>
            <button id="confirmAssignBtn" class="btn-primary flex-1">${t('deptHead.assign')}</button>
          </div>
        </div>

          <!-- Add Worker Modal -->
          <div id="addWorkerModal" class="hidden fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <h3 class="text-lg font-semibold mb-4">${t('deptHead.addWorker') || 'Add Worker'}</h3>
              <form id="add-worker-form" class="space-y-4">
                <div>
                  <label class="block text-sm font-medium text-neutral-700">${t('auth.official_email') || 'Email'}</label>
                  <input type="email" id="add-worker-email" class="input-field" required />
                </div>
                <div>
                  <label class="block text-sm font-medium text-neutral-700">${t('auth.full_name') || 'Full name'}</label>
                  <input type="text" id="add-worker-fullname" class="input-field" required />
                </div>
                <div class="flex gap-3">
                  <button type="button" id="add-worker-cancel" class="btn-secondary flex-1">${t('common.cancel') || 'Cancel'}</button>
                  <button type="submit" id="add-worker-submit" class="btn-primary flex-1">${t('deptHead.add') || 'Add'}</button>
                </div>
              </form>
            </div>
          </div>
      </div>
    `;
  }

  async init() {
    const app = document.getElementById('app');
    app.innerHTML = await this.render();
    const t = i18next.t.bind(i18next);

    // Event listeners
    document.getElementById('statusFilterSelect')?.addEventListener('change', (e) => {
      this.filterIncidents(e.target.value);
    });

    document.getElementById('cancelAssignBtn')?.addEventListener('click', () => {
      this.closeAssignModal();
    });

    document.getElementById('confirmAssignBtn')?.addEventListener('click', () => {
      this.confirmAssignment();
    });

    // Load data
    await Promise.all([
      this.loadStats(),
      this.loadIncidents(),
      this.loadWorkers(),
      this.loadResources()
    ]);

    // Logout button
    const logoutBtn = document.getElementById('dept-head-dashboard-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        authService.logout();
        showToast(t('nav.logout'), 'success');
        router.navigate('/');
      });
    }

    // Add worker button and handlers
    const addWorkerBtn = document.getElementById('dept-head-add-worker');
    const addWorkerModal = document.getElementById('addWorkerModal');
    const addWorkerCancel = document.getElementById('add-worker-cancel');
    const addWorkerForm = document.getElementById('add-worker-form');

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
  }

  async loadStats() {
    try {
      const response = await apiService.deptHead.getStats();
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
      { label: t('deptHead.assignedToMe'), value: this.stats.assigned_count || 0, icon: '📋', color: 'blue' },
      { label: t('deptHead.inProgress'), value: this.stats.in_progress || 0, icon: '🔄', color: 'orange' },
      { label: t('deptHead.resolvedToday'), value: this.stats.resolved_today || 0, icon: '✓', color: 'green' },
      { label: t('deptHead.activeWorkers'), value: this.stats.active_workers || 0, icon: '👷', color: 'purple' }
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

  async loadIncidents() {
    showLoading();

    try {
      const response = await apiService.deptHead.getIncidents();
      this.incidents = response.incidents || [];
      this.renderIncidents();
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

  renderIncidents(statusFilter = 'in_progress') {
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
  }

  renderIncidentCard(incident) {
    const t = i18next.t.bind(i18next);
    
    return `
      <div class="border border-neutral-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
        <div class="flex justify-between items-start mb-3">
            <div class="flex-1">
            <h4 class="font-semibold text-dark-gray mb-1 break-words">${incident.title}</h4>
            <p class="text-sm text-neutral-gray-600 whitespace-normal break-words">${incident.description || ''}</p>
          </div>
          ${incident.photos && incident.photos[0] ? `
            <img src="${incident.photos[0]}" class="w-16 h-16 object-cover rounded ml-4" />
          ` : ''}
        </div>

        <div class="flex items-center gap-2 mb-3">
          ${StatusBadge(incident.status)}
          ${incident.severity ? SeverityBadge(incident.severity) : ''}
        </div>

        <div class="flex gap-3 text-xs text-neutral-gray-500 mb-3">
          <span class="text-neutral-gray-500">${incident.location || 'N/A'}</span>
          <span class="text-neutral-gray-500">${getRelativeTime(incident.created_at)}</span>
          ${incident.assigned_to ? `<span class="text-neutral-gray-500">${incident.assigned_to_name}</span>` : ''}
        </div>

        <div class="flex gap-2">
          ${!incident.assigned_to ? `
            <button onclick="openAssignModal(${incident.id})" class="btn-primary text-sm">
              ${t('deptHead.assign')}
            </button>
          ` : `
            <button onclick="window.router.navigateTo('/dept-head/incidents/${incident.id}')" class="btn-secondary text-sm">
              ${t('common.viewDetails')}
            </button>
          `}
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
    const container = document.getElementById('workersContainer');
    if (!container) return;

    if (this.workers.length === 0) {
      container.innerHTML = '<p class="text-neutral-gray-500 text-sm">Aucun agent disponible</p>';
      return;
    }

    container.innerHTML = `
      <div class="space-y-2">
        ${this.workers.map(worker => `
          <div class="flex items-center justify-between p-2 border border-neutral-gray-200 rounded">
            <div>
              <p class="font-medium text-sm text-dark-gray">${worker.name}</p>
              <p class="text-xs text-neutral-gray-500">${worker.active_tasks || 0} tâches</p>
            </div>
            <span class="${worker.status === 'available' ? 'text-green-500' : 'text-orange-500'}">●</span>
          </div>
        `).join('')}
      </div>
    `;
  }

  populateWorkerSelect() {
    const select = document.getElementById('workerSelect');
    if (!select) return;

    this.workers.forEach(worker => {
      const option = document.createElement('option');
      option.value = worker.id;
      option.textContent = `${worker.name} (${worker.active_tasks || 0} tâches)`;
      select.appendChild(option);
    });
  }

  async loadResources() {
    try {
      const response = await apiService.deptHead.getResources();
      const resources = response.resources || [];
      this.renderResources(resources);
    } catch (error) {
      console.error('Failed to load resources:', error);
    }
  }

  renderResources(resources) {
    const container = document.getElementById('resourcesContainer');
    if (!container) return;

    if (resources.length === 0) {
      container.innerHTML = '<p class="text-neutral-gray-500 text-sm">Aucune ressource</p>';
      return;
    }

    container.innerHTML = `
      <div class="space-y-2">
        ${resources.map(res => `
          <div class="flex justify-between items-center text-sm">
            <span class="text-dark-gray">${res.name}</span>
            <span class="font-medium ${res.available > 0 ? 'text-green-600' : 'text-red-600'}">
              ${res.available}/${res.total}
            </span>
          </div>
        `).join('')}
      </div>
    `;
  }

  openAssignModal(incidentId) {
    this.selectedIncident = this.incidents.find(inc => inc.id === incidentId);
    document.getElementById('assignModal')?.classList.remove('hidden');
  }

  closeAssignModal() {
    this.selectedIncident = null;
    document.getElementById('assignModal')?.classList.add('hidden');
  }

  async confirmAssignment() {
    const workerId = document.getElementById('workerSelect')?.value;
    const priority = document.getElementById('prioritySelect')?.value;
    const notes = document.getElementById('notesTextarea')?.value;

    if (!workerId) {
      showToast(i18next.t('deptHead.errors.selectWorker'), 'error');
      return;
    }

    showLoading();

    try {
      await apiService.deptHead.assignIncident(this.selectedIncident.id, {
        worker_id: workerId,
        priority: parseInt(priority),
        notes
      });

      showToast(i18next.t('deptHead.assignmentSuccess'), 'success');
      this.closeAssignModal();
      await this.loadIncidents();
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
