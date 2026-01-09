/**
 * Field Worker Dashboard
 * View assigned tasks, update status, upload completion photos
 */

import i18next from 'i18next';
import L from 'leaflet';
import apiService from '../../services/api';
import { showToast } from '../../utils/toast';
import { showLoading, hideLoading } from '../../utils/loading';
import { formatDate, getRelativeTime } from '../../utils/dateFormatter';
import { StatusBadge, SeverityBadge } from '../../components/StatusBadge';
import { PhotoUploader } from '../../components/PhotoUploader';
import { authService } from '../../services/auth';
import { router } from '../../router/index';

export class WorkerDashboard {
  constructor() {
    this.tasks = [];
    this.selectedTask = null;
    this.map = null;
    this.photoUploader = null;
  }

  async render() {
    const t = i18next.t.bind(i18next);

    return `
      <div class="min-h-screen bg-light-gray py-8">
        <div class="max-w-7xl mx-auto px-4">
          <!-- Header -->
          <div class="mb-8 flex items-center justify-between">
            <div>
              <h1 class="text-3xl font-bold text-dark-gray">${t('worker.dashboard')}</h1>
              <p class="text-neutral-gray-600 mt-2">${t('worker.welcome')}</p>
            </div>
            <div>
              <button id="worker-dashboard-logout" class="btn-outline h-10 inline-flex items-center justify-center text-sm font-semibold">${t('nav.logout')}</button>
            </div>
          </div>

          <!-- Stats -->
          <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div class="bg-white rounded-lg shadow-sm p-6">
              <div class="flex items-center justify-between mb-2">
                <span class="text-2xl">📋</span>
                <span class="text-3xl font-bold text-blue-600" id="assignedCount">0</span>
              </div>
              <p class="text-neutral-gray-600 text-sm">${t('worker.assignedTasks')}</p>
            </div>

            <div class="bg-white rounded-lg shadow-sm p-6">
              <div class="flex items-center justify-between mb-2">
                <span class="text-2xl">🔄</span>
                <span class="text-3xl font-bold text-orange-600" id="inProgressCount">0</span>
              </div>
              <p class="text-neutral-gray-600 text-sm">${t('worker.inProgress')}</p>
            </div>

            <div class="bg-white rounded-lg shadow-sm p-6">
              <div class="flex items-center justify-between mb-2">
                <span class="text-2xl">✓</span>
                <span class="text-3xl font-bold text-green-600" id="resolvedCount">0</span>
              </div>
              <p class="text-neutral-gray-600 text-sm">${t('worker.totalResolved') || 'Resolved (total)'}</p>
            </div>
          </div>

          <!-- Tasks List -->
          <div class="bg-white rounded-lg shadow-sm p-6">
            <div class="flex justify-between items-center mb-4">
              <h2 class="text-xl font-semibold text-dark-gray">${t('worker.myTasks')}</h2>
              <select id="taskStatusFilter" class="input-field w-48">
                <option value="all">${t('common.all')}</option>
                <option value="assigned" selected>${t('worker.assigned')}</option>
                <option value="in_progress">${t('worker.inProgress')}</option>
                <option value="completed">${t('worker.completed')}</option>
              </select>
            </div>
            <div id="tasksContainer"></div>
          </div>
        </div>
      </div>

      <!-- Task Details Modal -->
      <div id="taskModal" class="hidden fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 overflow-y-auto">
        <div class="bg-white rounded-lg p-6 max-w-3xl w-full mx-4 my-8 max-h-[80vh] overflow-y-auto">
          <div class="flex justify-between items-start mb-4">
            <h3 class="text-2xl font-semibold text-dark-gray" id="modalTitle"></h3>
            <button id="closeModalBtn" class="text-neutral-gray-500 hover:text-dark-gray text-2xl">×</button>
          </div>

          <div id="modalContent"></div>

          <!-- Map -->
          <div class="mb-6">
            <h4 class="font-semibold text-dark-gray mb-2">${t('worker.location')}</h4>
            <div id="taskMap" class="w-full h-48 rounded-lg"></div>
          </div>

          <!-- Status Update -->
          <div class="mb-6">
            <h4 class="font-semibold text-dark-gray mb-2">${t('worker.updateStatus')}</h4>
            <select id="statusUpdateSelect" class="input-field mb-3">
              <option value="assigned">${t('worker.assigned')}</option>
              <option value="in_progress">${t('worker.inProgress')}</option>
              <option value="completed">${t('worker.completed')}</option>
            </select>
            <textarea id="progressNotes" class="input-field" rows="3" placeholder="${t('worker.addNotes')}"></textarea>
          </div>

          <!-- Completion Photos -->
          <div id="photoSection" class="mb-6 hidden">
            <h4 class="font-semibold text-dark-gray mb-2">${t('worker.completionPhotos')}</h4>
            <div id="photoUploaderContainer"></div>
          </div>

          <!-- Actions -->
          <div class="flex gap-3">
            <button id="cancelTaskBtn" class="btn-secondary flex-1">${t('common.cancel')}</button>
            <button id="saveTaskBtn" class="btn-primary flex-1">${t('common.save')}</button>
          </div>
        </div>
      </div>
    `;
  }

  async init() {
    const app = document.getElementById('app');
    app.innerHTML = await this.render();

    // Event listeners
    document.getElementById('taskStatusFilter')?.addEventListener('change', (e) => {
      this.filterTasks(e.target.value);
    });

    const logoutBtn = document.getElementById('worker-dashboard-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        authService.logout();
        showToast(i18next.t('nav.logout'), 'success');
        router.navigate('/');
      });
    }

    document.getElementById('closeModalBtn')?.addEventListener('click', () => {
      this.closeTaskModal();
    });

    document.getElementById('cancelTaskBtn')?.addEventListener('click', () => {
      this.closeTaskModal();
    });

    document.getElementById('saveTaskBtn')?.addEventListener('click', () => {
      this.saveTaskUpdate();
    });

    document.getElementById('statusUpdateSelect')?.addEventListener('change', (e) => {
      if (e.target.value === 'completed') {
        document.getElementById('photoSection')?.classList.remove('hidden');
      } else {
        document.getElementById('photoSection')?.classList.add('hidden');
      }
    });

    // Load tasks
    // Load current user profile so we can highlight tasks assigned to me
    try {
      const meResp = await apiService.officialsSelf.me();
      this.currentUser = meResp.data || meResp;
    } catch (e) {
      this.currentUser = null;
    }

    await Promise.all([this.loadTasks(), this.loadStats()]);

    // Setup global function
    window.openTaskDetails = (taskId) => this.openTaskModal(taskId);
  }

  async loadTasks() {
    showLoading();

    try {
      const response = await apiService.worker.getTasks();
      const data = (response && response.data) ? response.data : response;
      this.tasks = data.tasks || [];
      this.updateStats();
      this.renderTasks();
    } catch (error) {
      console.error('Failed to load tasks:', error);
      showToast(i18next.t('worker.errors.loadFailed'), 'error');
    } finally {
      hideLoading();
    }
  }

  async loadStats() {
    try {
      if (!apiService.worker || !apiService.worker.getStats) return;
      const response = await apiService.worker.getStats();
      let data = {};
      if (response && response.stats !== undefined && response.stats !== null) {
        data = response.stats;
      } else if (response && response.data !== undefined && response.data !== null) {
        data = response.data;
      } else if (response !== undefined && response !== null) {
        data = response;
      } else {
        data = {};
      }
      this.stats = data;
      this.updateStats();
    } catch (error) {
      // If no worker stats endpoint is available on backend, silently continue
      console.warn('Worker stats not available from API', error);
    }
  }

  

  updateStats() {
    // Prefer API-provided stats if available; otherwise compute from `this.tasks`.
    let totalAssigned;
    if (this.stats && (this.stats.assigned_count !== undefined && this.stats.assigned_count !== null)) {
      totalAssigned = this.stats.assigned_count;
    } else if (this.stats && (this.stats.total_assigned !== undefined && this.stats.total_assigned !== null)) {
      totalAssigned = this.stats.total_assigned;
    } else if (this.stats && (this.stats.total_tasks !== undefined && this.stats.total_tasks !== null)) {
      totalAssigned = this.stats.total_tasks;
    } else {
      totalAssigned = Array.isArray(this.tasks) ? this.tasks.length : 0;
    }

    let inProgress;
    if (this.stats && (this.stats.in_progress !== undefined && this.stats.in_progress !== null)) {
      inProgress = this.stats.in_progress;
    } else if (this.stats && (this.stats.in_progress_count !== undefined && this.stats.in_progress_count !== null)) {
      inProgress = this.stats.in_progress_count;
    } else {
      inProgress = Array.isArray(this.tasks) ? this.tasks.filter(t => t.status === 'in_progress').length : 0;
    }

    let resolvedTotal;
    if (this.stats && (this.stats.resolved_count !== undefined && this.stats.resolved_count !== null)) {
      resolvedTotal = this.stats.resolved_count;
    } else if (this.stats && (this.stats.completed_count !== undefined && this.stats.completed_count !== null)) {
      resolvedTotal = this.stats.completed_count;
    } else {
      resolvedTotal = Array.isArray(this.tasks) ? this.tasks.filter(t => t.status === 'completed' || t.status === 'resolved').length : 0;
    }

    document.getElementById('assignedCount').textContent = totalAssigned;
    document.getElementById('inProgressCount').textContent = inProgress;
    const resolvedEl = document.getElementById('resolvedCount') || document.getElementById('completedCount');
    if (resolvedEl) resolvedEl.textContent = resolvedTotal;
  }

  filterTasks(status) {
    this.renderTasks(status);
  }

  renderTasks(statusFilter = 'assigned') {
    const container = document.getElementById('tasksContainer');
    if (!container) return;

    let filtered = this.tasks;
    if (statusFilter !== 'all') {
      if (statusFilter === 'completed') {
        filtered = this.tasks.filter(t => t.status === 'completed' || t.status === 'resolved');
      } else {
        filtered = this.tasks.filter(t => t.status === statusFilter);
      }
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="text-center py-8 text-neutral-gray-500">
          <div class="text-4xl mb-2">📭</div>
          <p>${i18next.t('worker.noTasks')}</p>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="space-y-4">
        ${filtered.map(task => this.renderTaskCard(task)).join('')}
      </div>
    `;
  }

  renderTaskCard(task) {
    const t = i18next.t.bind(i18next);

    // Extract additional timestamps from possible history arrays
    const candidates = task.status_history || task.history || task.timeline || [];
    let inProgressAt = null;
    let resolvedAt = null;
    if (Array.isArray(candidates)) {
      for (const ev of candidates) {
        const st = (ev.status || ev.name || ev.event || ev.action || '').toString().toLowerCase();
        const ts = ev.created_at || ev.timestamp || ev.time || ev.at || ev.date || ev.date_at;
        if (!ts) continue;
        if (!inProgressAt && (st.includes('in_progress') || st.includes('in progress') || st.includes('inprogress') || st.includes('inprogress'))) {
          inProgressAt = ts;
        }
        if (!resolvedAt && (st.includes('resolved') || st.includes('completed') || st.includes('done'))) {
          resolvedAt = ts;
        }
        if (inProgressAt && resolvedAt) break;
      }
    }

    return `
       <div class="border border-neutral-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
         onclick="openTaskDetails('${task.id}')">
        <div class="flex justify-between items-start mb-3">
          <div class="flex-1">
            <div class="flex items-center gap-2 mb-2">
              ${StatusBadge(task.status)}
              ${task.priority ? SeverityBadge(task.priority) : ''}
            </div>
            <h4 class="font-semibold text-dark-gray mb-1 break-words">${task.title}</h4>
            <p class="text-sm text-neutral-gray-600 whitespace-normal break-words">${task.description || ''}</p>
          </div>
          ${task.photos && task.photos[0] ? `
            <img src="${task.photos[0]}" class="w-20 h-20 object-cover rounded ml-4" />
          ` : ''}
        </div>

          <div class="flex flex-col gap-1 text-xs text-neutral-gray-500">
              ${task.reported_at ? `<span class="text-neutral-gray-500">${t('worker.reported')} ${formatDate(task.reported_at, 'long')}</span>` : ''}
              ${task.assigned_at ? `<span class="text-neutral-gray-500">${t('worker.assigned')} ${formatDate(task.assigned_at, 'long')}</span>` : ''}
              ${inProgressAt ? `<span class="text-neutral-gray-500">${t('worker.inProgress')} ${formatDate(inProgressAt, 'long')}</span>` : ''}
              ${resolvedAt ? `<span class="text-neutral-gray-500">${t('worker.completed')} ${formatDate(resolvedAt, 'long')}</span>` : ''}
            </div>
      </div>
    `;
  }

  openTaskModal(taskId) {
    this.selectedTask = this.tasks.find(t => t.id === taskId);
    if (!this.selectedTask) return;

    const modal = document.getElementById('taskModal');
    const title = document.getElementById('modalTitle');
    const content = document.getElementById('modalContent');

    title.textContent = this.selectedTask.title;

    content.innerHTML = `
      <div class="mb-6">
        <div class="flex gap-2 mb-3">
          ${StatusBadge(this.selectedTask.status)}
          ${this.selectedTask.priority ? SeverityBadge(this.selectedTask.priority) : ''}
        </div>
        <p class="text-neutral-gray-700">${this.selectedTask.description}</p>
      </div>

      ${this.selectedTask.photos && this.selectedTask.photos.length > 0 ? `
        <div class="mb-6">
          <h4 class="font-semibold text-dark-gray mb-2">${i18next.t('worker.reportPhotos')}</h4>
          <div class="grid grid-cols-3 gap-2">
            ${this.selectedTask.photos.map(photo => `
              <img src="${photo}" class="w-full h-24 object-cover rounded" />
            `).join('')}
          </div>
        </div>
      ` : ''}

      ${this.selectedTask.notes ? `
        <div class="mb-6">
          <h4 class="font-semibold text-dark-gray mb-2">${i18next.t('worker.instructions')}</h4>
          <p class="text-sm text-neutral-gray-600">${this.selectedTask.notes}</p>
        </div>
      ` : ''}
    `;

    // Set current status
    document.getElementById('statusUpdateSelect').value = this.selectedTask.status;

    // Show/hide photo section based on status
    if (this.selectedTask.status === 'completed') {
      document.getElementById('photoSection')?.classList.remove('hidden');
    }

    modal?.classList.remove('hidden');

    // Initialize map
    setTimeout(() => this.initTaskMap(), 100);

    // Initialize photo uploader
    this.initPhotoUploader();
  }

  closeTaskModal() {
    document.getElementById('taskModal')?.classList.add('hidden');
    if (this.map) {
      this.map.remove();
      this.map = null;
    }
    this.selectedTask = null;
  }

  initTaskMap() {
    if (!this.selectedTask) return;

    const mapContainer = document.getElementById('taskMap');
    if (!mapContainer) return;

    this.map = L.map('taskMap').setView(
      [this.selectedTask.latitude, this.selectedTask.longitude], 
      15
    );

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(this.map);

    L.marker([this.selectedTask.latitude, this.selectedTask.longitude])
      .addTo(this.map)
      .bindPopup(this.selectedTask.title)
      .openPopup();
  }

  initPhotoUploader() {
    const container = document.getElementById('photoUploaderContainer');
    if (!container) return;

    // PhotoUploader expects an element id string; pass the id and render
    this.photoUploader = new PhotoUploader('photoUploaderContainer', {
      maxPhotos: 5,
      onChange: (photos) => {}
    });
    // Expose globally for inline remove buttons
    window.photoUploader = this.photoUploader;
    this.photoUploader.render();
  }

  async saveTaskUpdate() {
    const newStatus = document.getElementById('statusUpdateSelect')?.value;
    const notes = document.getElementById('progressNotes')?.value;

    if (!this.selectedTask) return;

    showLoading();

    try {
      const updateData = {
        status: newStatus,
        notes
      };

      // If completed, include photos
      if (newStatus === 'completed' && this.photoUploader) {
        const photos = await this.photoUploader.getPhotos();
        updateData.completion_photos = photos;
      }

      await apiService.worker.updateTask(this.selectedTask.id, updateData);

      showToast(i18next.t('worker.updateSuccess'), 'success');
      this.closeTaskModal();
      await this.loadTasks();
    } catch (error) {
      console.error('Failed to update task:', error);
      showToast(i18next.t('worker.errors.updateFailed'), 'error');
    } finally {
      hideLoading();
    }
  }

  getLocationText(task) {
    if (!task) return 'N/A';
    if (task.location && typeof task.location === 'string') return task.location;
    if (task.location && typeof task.location === 'object') {
      return task.location.address || task.location.label || JSON.stringify(task.location);
    }
    if (task.latitude && task.longitude) return `${task.latitude.toFixed(5)}, ${task.longitude.toFixed(5)}`;
    return 'N/A';
  }

  getReportedTimestamp(task) {
    const reported = task.reported_at || task.created_at || task.created || task.reported_on || task.reportedAt;
    return reported ? formatDate(reported, 'long') : '';
  }

  destroy() {
    if (this.map) {
      this.map.remove();
      this.map = null;
    }
    delete window.openTaskDetails;
  }
}

export default WorkerDashboard;
