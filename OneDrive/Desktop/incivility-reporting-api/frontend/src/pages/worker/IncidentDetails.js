import i18next from 'i18next';
import L from 'leaflet';
import apiService from '../../services/api';
import { StatusBadge, SeverityBadge } from '../../components/StatusBadge';
import { formatDate, getRelativeTime } from '../../utils/dateFormatter';
import { showToast } from '../../utils/toast';
import { showLoading, hideLoading } from '../../utils/loading';

const t = i18next.t.bind(i18next);

export class WorkerIncidentDetails {
  constructor(caseId) {
    this.caseId = caseId;
    this.task = null;
    this.map = null;
  }

  async init() {
    const app = document.getElementById('app');
    app.innerHTML = await this.render();
    await this.loadTask();
  }

  async loadTask() {
    showLoading();
    try {
      const resp = await apiService.worker.getTaskDetails(this.caseId);
      const data = resp.data || resp;
      this.task = data.task || data;
      const app = document.getElementById('app');
      app.innerHTML = await this.render();
      this.attachHandlers();
      setTimeout(() => this.initMap(), 100);
    } catch (err) {
      console.error('Failed to load worker task', err);
      showToast(t('common.error') || 'Failed to load task', 'error');
      // fallback to dashboard
      window.router.navigateTo('/worker/dashboard');
    } finally { hideLoading(); }
  }

  render() {
    if (!this.task) {
      return `
        <div class="min-h-screen bg-light-gray flex items-center justify-center">
          <div class="spinner"></div>
        </div>
      `;
    }

    const statusLabel = (i18next.exists && i18next.exists(`reports.status.${this.task.status}`)) ? i18next.t(`reports.status.${this.task.status}`) : (this.task.status || '');

    return `
      <div class="min-h-screen bg-light-gray py-8">
        <div class="max-w-6xl mx-auto px-4">
          <div class="mb-6">
            <button onclick="window.router.navigateTo('/worker/dashboard')" class="text-primary-blue hover:text-blue-700 mb-4">← ${t('common.back') || 'Back to dashboard'}</button>
            <div class="flex justify-between items-start">
              <div>
                <h1 class="text-3xl font-bold text-dark-gray">${this.task.title || t('worker.task')}</h1>
                <p class="text-neutral-gray-600 mt-2">${t('reports.reportedOn') || 'Reported on'} ${formatDate(this.task.created_at || this.task.assigned_at)}</p>
              </div>
              <div class="text-right">
                ${StatusBadge(this.task.status)}
                ${this.task.priority ? SeverityBadge(this.task.priority) : ''}
              </div>
            </div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div class="lg:col-span-2 space-y-6">
              <div class="card">
                <h2 class="text-xl font-semibold text-dark-gray mb-4">${t('reports.details.description')}</h2>
                <div class="text-neutral-gray-700 whitespace-pre-wrap break-words py-1">${this.task.description || ''}</div>
              </div>

              ${this.task.photos && this.task.photos.length > 0 ? `
                <div class="card">
                  <h2 class="text-xl font-semibold text-dark-gray mb-4">${t('reports.details.photos')}</h2>
                  <div class="grid grid-cols-2 md:grid-cols-3 gap-4">
                    ${this.task.photos.map((p, i) => `
                      <div class="rounded-lg overflow-hidden bg-gray-100">
                        <img src="${p}" class="w-full h-40 object-cover" />
                      </div>
                    `).join('')}
                  </div>
                </div>
              ` : ''}

              <div class="card">
                <h2 class="text-xl font-semibold text-dark-gray mb-4">${t('reports.details.location')}</h2>
                <div id="workerTaskMap" class="w-full h-80 rounded-lg"></div>
              </div>

            </div>

            <div class="space-y-6">
              <div class="card">
                <h3 class="font-semibold text-dark-gray mb-4">${t('worker.taskInfo') || 'Task info'}</h3>
                <div class="space-y-3 text-sm">
                  <div class="flex justify-between"><span class="text-neutral-gray-600">${t('reports.caseId') || 'Case'}</span><span class="font-medium text-dark-gray">${this.task.case_id || this.task.id}</span></div>
                  <div class="flex justify-between"><span class="text-neutral-gray-600">${t('worker.assignedAt') || 'Assigned'}</span><span class="font-medium text-dark-gray">${formatDate(this.task.assigned_at)}</span></div>
                  <div class="flex justify-between"><span class="text-neutral-gray-600">${t('worker.status')}</span><span class="font-medium text-dark-gray">${statusLabel}</span></div>
                  <div class="flex justify-between"><span class="text-neutral-gray-600">${t('worker.priority')}</span><span class="font-medium text-dark-gray">${this.task.priority || '-'}</span></div>
                </div>
              </div>

              <div class="card">
                <h3 class="font-semibold text-dark-gray mb-4">${t('common.actions') || 'Actions'}</h3>
                <div class="space-y-2">
                  <button id="worker-mark-in-progress" class="btn-outline w-full">${t('worker.markInProgress') || 'Mark In Progress'}</button>
                  <button id="worker-mark-completed" class="btn-primary w-full">${t('worker.markCompleted') || 'Mark Completed'}</button>
                  <button id="worker-submit-resolution" class="btn-secondary w-full">${t('worker.submitResolution') || 'Submit Resolution'}</button>
                </div>
              </div>

              <div class="card">
                <h3 class="font-semibold text-dark-gray mb-4">${t('reports.details.timeline')}</h3>
                <div class="space-y-4">${this.renderTimeline()}</div>
              </div>
            </div>

          </div>
        </div>
      </div>
    `;
  }

  renderTimeline() {
    const events = [];
    if (this.task.created_at) events.push({ icon: '📝', label: t('reports.timeline.created'), time: this.task.created_at });
    if (this.task.assigned_at) events.push({ icon: '👷', label: t('reports.timeline.assigned'), time: this.task.assigned_at });
    if (this.task.started_at) events.push({ icon: '🔄', label: t('reports.timeline.inProgress'), time: this.task.started_at });
    if (this.task.completed_at) events.push({ icon: '✅', label: t('reports.timeline.resolved'), time: this.task.completed_at });

    // Include events from history arrays
    const candidates = this.task.status_history || this.task.history || this.task.timeline || [];
    if (Array.isArray(candidates)) {
      for (const ev of candidates) {
        const raw = (ev.status || ev.name || ev.event || ev.action || '').toString().toLowerCase();
        const ts = ev.created_at || ev.timestamp || ev.time || ev.at || ev.date || ev.date_at || ev.updated_at;
        if (!ts) continue;
        if (events.some(e => String(e.time) === String(ts))) continue;
        if (raw.includes('in_progress') || raw.includes('in progress') || raw.includes('started')) {
          events.push({ icon: '🔄', label: t('reports.timeline.inProgress'), time: ts });
        } else if (raw.includes('resolved') || raw.includes('completed') || raw.includes('done')) {
          events.push({ icon: '✅', label: t('reports.timeline.resolved'), time: ts });
        } else if (raw.includes('assigned')) {
          events.push({ icon: '👷', label: t('reports.timeline.assigned'), time: ts });
        } else if (raw.includes('validated')) {
          events.push({ icon: '✓', label: t('reports.timeline.validated'), time: ts });
        } else {
          events.push({ icon: 'ℹ️', label: ev.title || ev.label || raw, time: ts });
        }
      }
    }

    events.sort((a,b) => new Date(a.time) - new Date(b.time));

    return events.map(e => `<div class="flex items-start gap-3"><div class="text-xl">${e.icon}</div><div><div class="font-medium">${e.label}</div><div class="text-xs text-neutral-gray-500">${formatDate(e.time)}</div></div></div>`).join('');
  }

  attachHandlers() {
    document.getElementById('worker-mark-in-progress')?.addEventListener('click', () => this.updateStatus('in_progress'));
    document.getElementById('worker-mark-completed')?.addEventListener('click', () => this.updateStatus('completed'));
    document.getElementById('worker-submit-resolution')?.addEventListener('click', () => this.openResolutionModal());
  }

  async updateStatus(status) {
    showLoading();
    try {
      await apiService.worker.updateTaskStatus(this.caseId, { status });
      showToast(t('worker.updateSuccess') || 'Updated', 'success');
      await this.loadTask();
    } catch (err) {
      console.error('Update failed', err);
      showToast(t('common.error') || 'Failed to update', 'error');
    } finally { hideLoading(); }
  }

  openResolutionModal() {
    // Minimal prompt flow to submit resolution
    const notes = prompt(t('worker.resolutionNotes') || 'Enter resolution notes');
    if (notes === null) return;
    const confirmMsg = confirm(t('worker.confirmSubmitResolution') || 'Submit resolution and finalize?');
    if (!confirmMsg) return;
    this.submitResolution({ notes });
  }

  async submitResolution(payload) {
    showLoading();
    try {
      await apiService.worker.submitResolution(this.caseId, payload);
      showToast(t('worker.resolutionSubmitted') || 'Resolution submitted', 'success');
      await this.loadTask();
    } catch (err) {
      console.error('Resolution submit failed', err);
      showToast(t('common.error') || 'Failed to submit resolution', 'error');
    } finally { hideLoading(); }
  }

  initMap() {
    try {
      if (!this.task || !this.task.location) return;
      const mapContainer = document.getElementById('workerTaskMap');
      if (!mapContainer) return;

      if (this.map) {
        try { this.map.remove(); this.map = null; } catch (e) { /* ignore */ }
      }

      const lat = this.task.location.latitude || this.task.latitude || this.task.lat;
      const lng = this.task.location.longitude || this.task.longitude || this.task.lng;
      if (!lat || !lng) return;

      this.map = L.map('workerTaskMap').setView([lat, lng], 15);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap contributors' }).addTo(this.map);
      L.marker([lat, lng]).addTo(this.map);
    } catch (e) { console.warn('Map init error', e); }
  }

  destroy() {
    if (this.map) { try { this.map.remove(); } catch (e) {} this.map = null; }
  }
}

export default WorkerIncidentDetails;
