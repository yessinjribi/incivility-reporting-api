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
          <div class="mb-8">
            <h1 class="text-3xl font-bold text-dark-gray">${t('worker.dashboard')}</h1>
            <p class="text-neutral-gray-600 mt-2">${t('worker.welcome')}</p>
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
                <span class="text-3xl font-bold text-green-600" id="completedCount">0</span>
              </div>
              <p class="text-neutral-gray-600 text-sm">${t('worker.completedToday')}</p>
            </div>
          </div>

          <!-- Tasks List -->
          <div class="bg-white rounded-lg shadow-sm p-6">
            <div class="flex justify-between items-center mb-4">
              <h2 class="text-xl font-semibold text-dark-gray">${t('worker.myTasks')}</h2>
              <select id="taskStatusFilter" class="input-field w-48">
                <option value="all">${t('common.all')}</option>
                <option value="assigned">${t('worker.assigned')}</option>
                <option value="in_progress" selected>${t('worker.inProgress')}</option>
                <option value="completed">${t('worker.completed')}</option>
              </select>
            </div>
            <div id="tasksContainer"></div>
          </div>
        </div>
      </div>

      <!-- Task Details Modal -->
      <div id="taskModal" class="hidden fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 overflow-y-auto">
        <div class="bg-white rounded-lg p-6 max-w-3xl w-full mx-4 my-8">
          <div class="flex justify-between items-start mb-4">
            <h3 class="text-2xl font-semibold text-dark-gray" id="modalTitle"></h3>
            <button id="closeModalBtn" class="text-neutral-gray-500 hover:text-dark-gray text-2xl">×</button>
          </div>

          <div id="modalContent"></div>

          <!-- Map -->
          <div class="mb-6">
            <h4 class="font-semibold text-dark-gray mb-2">${t('worker.location')}</h4>
            <div id="taskMap" class="w-full h-64 rounded-lg"></div>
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
    await this.loadTasks();

    // Setup global function
    window.openTaskDetails = (taskId) => this.openTaskModal(taskId);
  }

  async loadTasks() {
    showLoading();

    try {
      const response = await apiService.worker.getTasks();
      this.tasks = response.tasks || [];
      this.updateStats();
      this.renderTasks();
    } catch (error) {
      console.error('Failed to load tasks:', error);
      showToast(i18next.t('worker.errors.loadFailed'), 'error');
    } finally {
      hideLoading();
    }
  }

  updateStats() {
    const assigned = this.tasks.filter(t => t.status === 'assigned').length;
    const inProgress = this.tasks.filter(t => t.status === 'in_progress').length;
    const completedToday = this.tasks.filter(t => {
      if (t.status !== 'completed') return false;
      const today = new Date().toDateString();
      return new Date(t.completed_at).toDateString() === today;
    }).length;

    document.getElementById('assignedCount').textContent = assigned;
    document.getElementById('inProgressCount').textContent = inProgress;
    document.getElementById('completedCount').textContent = completedToday;
  }

  filterTasks(status) {
    this.renderTasks(status);
  }

  renderTasks(statusFilter = 'in_progress') {
    const container = document.getElementById('tasksContainer');
    if (!container) return;

    let filtered = this.tasks;
    if (statusFilter !== 'all') {
      filtered = this.tasks.filter(t => t.status === statusFilter);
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
    
    return `
      <div class="border border-neutral-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
           onclick="openTaskDetails(${task.id})">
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

        <div class="flex gap-4 text-xs text-neutral-gray-500">
          <span class="text-neutral-gray-500">${task.location || 'N/A'}</span>
          <span class="text-neutral-gray-500">${t('worker.assigned')} ${getRelativeTime(task.assigned_at)}</span>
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

    this.photoUploader = new PhotoUploader(container, {
      maxFiles: 5,
      maxSize: 5 * 1024 * 1024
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

      // If completed, include photos
      if (newStatus === 'completed' && this.photoUploader) {
        const photos = await this.photoUploader.getFiles();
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

  destroy() {
    if (this.map) {
      this.map.remove();
      this.map = null;
    }
    delete window.openTaskDetails;
  }
}

export default WorkerDashboard;
