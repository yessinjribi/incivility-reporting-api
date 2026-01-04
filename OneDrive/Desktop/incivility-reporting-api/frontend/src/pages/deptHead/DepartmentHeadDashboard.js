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
          <div class="mb-8">
            <h1 class="text-3xl font-bold text-dark-gray">${t('deptHead.dashboard')}</h1>
            <p class="text-neutral-gray-600 mt-2">${t('deptHead.welcome')}</p>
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
      </div>
    `;
  }

  async init() {
    const app = document.getElementById('app');
    app.innerHTML = await this.render();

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
