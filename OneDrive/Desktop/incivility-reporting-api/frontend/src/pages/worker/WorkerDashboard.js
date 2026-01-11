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
import { categorizeAndDedupPhotos } from '../../utils/photoUtils';
import { authService } from '../../services/auth';
import { router } from '../../router/index';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';
import { config } from '../../config';

export class WorkerDashboard {
  constructor() {
    this.tasks = [];
    this.selectedTask = null;
    this.map = null;
    this.photoUploader = null;
    this.langSwitcher = new LanguageSwitcher();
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
            <div class="flex items-center gap-3">
              <div id="worker-lang-switcher-container"></div>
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
              <div>
                <label for="taskStatusFilter" class="sr-only">${t('worker.filterByStatus')}</label>
                <select id="taskStatusFilter" class="input-field w-48">
                  <option value="all">${t('common.all')}</option>
                  <option value="assigned" selected>${t('worker.assigned')}</option>
                  <option value="in_progress">${t('worker.inProgress')}</option>
                  <option value="completed">${t('worker.completed')}</option>
                </select>
              </div>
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
            <div class="mb-3">
              <label for="statusUpdateSelect" class="block text-sm font-medium text-neutral-700 mb-1">${t('worker.newStatus')}</label>
              <select id="statusUpdateSelect" class="input-field">
                <option value="assigned">${t('worker.assigned')}</option>
                <option value="in_progress">${t('worker.inProgress')}</option>
                <option value="completed">${t('worker.completed')}</option>
              </select>
            </div>
            <div>
              <label for="progressNotes" class="block text-sm font-medium text-neutral-700 mb-1">${t('worker.progressNotes')}</label>
              <textarea id="progressNotes" class="input-field" rows="3" placeholder="${t('worker.addNotes')}"></textarea>
            </div>
          </div>

          <!-- Completion Photos -->
          <div id="photoSection" class="mb-6 hidden">
            <h4 class="font-semibold text-dark-gray mb-2">${t('worker.completionPhotos')}</h4>
            <div id="photoUploaderContainer"></div>
          </div>

          <!-- Actions -->
          <div class="flex gap-3">
            <button id="cancelTaskBtn" class="btn-secondary flex-1 h-10">${t('common.cancel')}</button>
            <button id="saveTaskBtn" class="btn-primary flex-1 h-10">${t('common.save')}</button>
          </div>
        </div>
      </div>
    `;
  }

  async init() {
    const app = document.getElementById('app');
    app.innerHTML = await this.render();

    // Mount language switcher
    const langContainer = document.getElementById('worker-lang-switcher-container');
    if (langContainer) {
      langContainer.innerHTML = this.langSwitcher.render();
      setTimeout(() => {
        this.langSwitcher.mount();
      }, 0);
    }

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

    // Listen for updates from other tabs/components and reload tasks/stats
    window.addEventListener('storage', (e) => {
      if (!e || !e.key) return;
      if (e.key === 'incidents_updated') {
        console.log('Detected incidents_updated in storage, reloading tasks and stats');
        try { this.loadTasks(); } catch (err) { console.warn('Failed to reload tasks on external update', err); }
        try { this.loadStats(); } catch (err) { console.warn('Failed to reload stats on external update', err); }
      }
    });

    // Also listen for internal in-tab updates dispatched after actions so the originating page updates immediately
    window.addEventListener('incidents_updated_internal', () => {
      console.log('Detected internal incidents update, reloading tasks and stats');
      try { this.loadTasks(); } catch (err) { console.warn('Failed to reload tasks on internal update', err); }
      try { this.loadStats(); } catch (err) { console.warn('Failed to reload stats on internal update', err); }
    });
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
      console.debug('Worker stats received:', this.stats);
      this.updateStats();
    } catch (error) {
      // If no worker stats endpoint is available on backend, silently continue
      console.warn('Worker stats not available from API', error);
    }
  }

  

  updateStats() {
    // Prefer API-provided stats if available; otherwise compute from `this.tasks`.
    let totalAssigned;
    // Prefer the overall total_assigned field (historical assignments). Fall back to assigned_count (currently assigned) for compatibility.
    if (this.stats && (this.stats.total_assigned !== undefined && this.stats.total_assigned !== null)) {
      totalAssigned = this.stats.total_assigned;
    } else if (this.stats && (this.stats.assigned_count !== undefined && this.stats.assigned_count !== null)) {
      totalAssigned = this.stats.assigned_count;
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

  async openTaskModal(taskId) {
    // Find existing shallow task and then fetch full details to ensure photos and confirmations are available
    this.selectedTask = this.tasks.find(t => t.id === taskId);
    if (!this.selectedTask) return;

    const modal = document.getElementById('taskModal');
    const title = document.getElementById('modalTitle');
    const content = document.getElementById('modalContent');

    title.textContent = this.selectedTask.title;

    // Fetch full task details (may include photos, confirmations, resolution_submissions)
    try {
      showLoading();
      if (apiService.worker && apiService.worker.getTaskDetails) {
        const response = await apiService.worker.getTaskDetails(taskId);
        const detail = (response && response.data) ? response.data : response;
        // Merge fields from detail into selectedTask (preserve existing fields)
        this.selectedTask = Object.assign({}, this.selectedTask, detail);
      }
    } catch (err) {
      console.warn('Failed to fetch task details, proceeding with shallow task', err);
      showToast(i18next.t('worker.errors.loadFailed'), 'error');
    } finally {
      hideLoading();
    }

    // Render modal content (photos rendered from merged selectedTask)
    const photosHtml = this.renderPhotosSection();
    console.log('Selected task photos after detail fetch:', this.selectedTask.photos, 'photosHtml length:', photosHtml ? photosHtml.length : 0);

    content.innerHTML = `
      <div class="mb-6">
        <div class="flex gap-2 mb-3">
          ${StatusBadge(this.selectedTask.status)}
          ${this.selectedTask.priority ? SeverityBadge(this.selectedTask.priority) : ''}
        </div>
        <p class="text-neutral-gray-700">${this.selectedTask.description}</p>
      </div>

      ${photosHtml || `<div class="mb-6 text-sm text-neutral-gray-600">${i18next.t('worker.noPhotos', 'Aucune photo disponible')}</div>`}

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
    } else {
      document.getElementById('photoSection')?.classList.add('hidden');
    }

    modal?.classList.remove('hidden');

    // Initialize map
    setTimeout(() => this.initTaskMap(), 100);

    // Initialize photo uploader (only relevant if completed)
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

  _readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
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

      // If completed, include photos (prepare payloads with base64 data so backend can persist)
      if (newStatus === 'completed' && this.photoUploader) {
        const files = await this.photoUploader.getPhotos();
        if (files && files.length) {
          const photosPayload = [];
          for (const file of files) {
            const dataUrl = await this._readFileAsDataUrl(file);
            photosPayload.push({ data: dataUrl, filename: file.name, type: 'resolution' });
          }
          // Use 'photos' and 'comment' keys expected by the backend resolution endpoint
          updateData.photos = photosPayload;
          if (notes) updateData.comment = notes;
        }
      }

      await apiService.worker.updateTask(this.selectedTask.id, updateData);

      showToast(i18next.t('worker.updateSuccess'), 'success');
      this.closeTaskModal();
      await this.loadTasks();
      // Refresh stats in the current tab so the UI updates immediately
      try { await this.loadStats(); } catch (e) { console.warn('Failed to reload stats after task update', e); }
      // Notify other dashboards/tabs that incidents changed so they can refresh their stats
      try { localStorage.setItem('incidents_updated', String(Date.now())); } catch (e) { /* ignore */ }
      // Also dispatch internal event so same-tab listeners update immediately
      try { window.dispatchEvent(new Event('incidents_updated_internal')); } catch (e) { /* ignore */ }
    } catch (error) {
      console.error('Failed to update task:', error);
      showToast(i18next.t('worker.errors.updateFailed'), 'error');
    } finally {
      hideLoading();
    }
  }

  renderPhotosSection() {
    if (!this.selectedTask) return '';

    // Normalize photo URLs
    const normalizePhotoUrl = (photo) => {
      const backendOrigin = (config.apiBaseUrl || '').replace(/\/api\/v1$/, '');
      let src = (typeof photo === 'string') ? photo : (photo.url || '');
      if (src && !src.startsWith('http')) src = `${backendOrigin}${src.startsWith('/') ? '' : '/'}${src}`;
      return src;
    };

    // Use shared categorizer so resolution photos (and their metadata) are detected consistently
    const categorized = categorizeAndDedupPhotos(this.selectedTask || {}, this.selectedTask?.citizen_confirmations || []);

    const originals = categorized.originalPhotos || [];
    const validations = categorized.validationPhotos || [];
    const resolutions = categorized.resolutionPhotos || [];

    let html = '';

    if (originals.length > 0) {
      html += `
        <div class="mb-6">
          <h4 class="font-semibold text-dark-gray mb-2">${i18next.t('worker.originalPhotos', 'Photos originales')}</h4>
          <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            ${originals.map(p => {
              const src = p.url || p.filename || '';
              return `
                <div class="relative group">
                  <img src="${normalizePhotoUrl(src)}" class="w-full h-24 object-cover rounded-lg border border-neutral-gray-200 cursor-pointer hover:opacity-80 transition-opacity" onclick="window.open('${normalizePhotoUrl(src)}', '_blank')" />
                  <div class="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all rounded-lg flex items-center justify-center">
                    <span class="text-white opacity-0 group-hover:opacity-100 text-xs">📷</span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    if (validations.length > 0) {
      html += `
        <div class="mb-6">
          <h4 class="font-semibold text-dark-gray mb-2">${i18next.t('worker.validationPhotos', 'Photos de validation')}</h4>
          <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            ${validations.map(p => {
              const src = p.url || p.filename || '';
              return `
                <div class="relative group">
                  <img src="${normalizePhotoUrl(src)}" class="w-full h-24 object-cover rounded-lg border border-neutral-gray-200 cursor-pointer hover:opacity-80 transition-opacity" onclick="window.open('${normalizePhotoUrl(src)}', '_blank')" />
                  <div class="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all rounded-lg flex items-center justify-center">
                    <span class="text-white opacity-0 group-hover:opacity-100 text-xs">✓</span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    if (resolutions.length > 0) {
      html += `
        <div class="mb-6">
          <h4 class="font-semibold text-dark-gray mb-2">${i18next.t('worker.resolutionPhotos', 'Photos de résolution')}</h4>
          <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            ${resolutions.map(p => {
              const src = p.url || p.filename || '';
              const meta = p.metadata || {};
              const comment = meta.comment ? `<p class="text-xs text-neutral-gray-600 mt-1">${meta.comment}</p>` : '';
              return `
                <div class="relative group">
                  <img src="${normalizePhotoUrl(src)}" class="w-full h-24 object-cover rounded-lg border border-neutral-gray-200 cursor-pointer hover:opacity-80 transition-opacity" onclick="window.open('${normalizePhotoUrl(src)}', '_blank')" />
                  <div class="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all rounded-lg flex items-center justify-center">
                    <span class="text-white opacity-0 group-hover:opacity-100 text-xs">✅</span>
                  </div>
                  ${comment}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    return html;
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
