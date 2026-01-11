import i18next from 'i18next';
import L from 'leaflet';
import apiService from '../../services/api';
import { StatusBadge, SeverityBadge } from '../../components/StatusBadge';
import { formatDate, getRelativeTime } from '../../utils/dateFormatter';
import { showToast } from '../../utils/toast';
import { showLoading, hideLoading } from '../../utils/loading';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';

const t = i18next.t.bind(i18next);

export class WorkerIncidentDetails {
  constructor(caseId) {
    this.caseId = caseId;
    this.task = null;
    this.map = null;
    this.langSwitcher = new LanguageSwitcher();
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

      // Mount language switcher
      const langContainer = document.getElementById('worker-incident-details-lang-switcher-container');
      if (langContainer) {
        langContainer.innerHTML = this.langSwitcher.render();
        setTimeout(() => {
          this.langSwitcher.mount();
        }, 0);
      }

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
          <div class="mb-6 flex items-center justify-between">
            <button onclick="window.router.navigateTo('/worker/dashboard')" class="text-primary-blue hover:text-blue-700">← ${t('common.back') || 'Back to dashboard'}</button>
            <div id="worker-incident-details-lang-switcher-container"></div>
          </div>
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

              ${this.renderPhotosSection()}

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
                  <button id="worker-mark-in-progress" class="btn-outline w-full h-10">${t('worker.markInProgress') || 'Mark In Progress'}</button>
                  <button id="worker-mark-completed" class="btn-primary w-full h-10">${t('worker.markCompleted') || 'Mark Completed'}</button>
                  <button id="worker-submit-resolution" class="btn-secondary w-full h-10">${t('worker.submitResolution') || 'Submit Resolution'}</button>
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

  renderPhotosSection() {
    const t = i18next.t.bind(i18next);
    if (!this.task) return '';

    // Categorize photos with metadata
    const originalPhotos = (this.task.photos || []).filter(p => !p.type || p.type === 'report').map(photo => ({
      ...photo,
      metadata: {
        author: 'Reporter',
        comment: this.task.description || '',
        created_at: this.task.reported_at || this.task.created_at,
        action_id: 'original'
      }
    }));
    
    // Validation photos with metadata
    const validationPhotos = [];
    (this.task.citizen_confirmations || []).forEach(conf => {
      const metadata = {
        author: conf.validator_full_name || 'Anonymous',
        comment: conf.comment || conf.description || '',
        created_at: conf.created_at,
        action_id: conf.action_id
      };
      (conf.proof_photos || []).forEach(pp => {
        validationPhotos.push({
          ...pp,
          metadata
        });
      });
    });
    
    // Resolution photos - currently not supported as field was removed
    const resolutionPhotos = [];

    const allPhotos = [...originalPhotos, ...validationPhotos, ...resolutionPhotos];
    if (!allPhotos.length) return '';

    const resolveSrc = (p) => {
      if (!p) return '';
      if (typeof p === 'string') return p;
      const src = p.url || p.path || p.filename || '';
      if (!src) return '';
      if (src.startsWith('http')) return src;
      const backendOrigin = (config.apiBaseUrl || '').replace(/\/api\/v1$/, '');
      return `${backendOrigin}${src.startsWith('/') ? '' : '/'}${src}`;
    };

    const section = (title, items, showMetadata = false) => {
      if (!items || items.length === 0) return '';
      
      const grid = document.createElement('div');
      grid.style.display = 'grid';
      grid.style.gridTemplateColumns = 'repeat(auto-fit, minmax(120px, 1fr))';
      grid.style.gap = '8px';
      grid.style.marginTop = '8px';

      items.forEach(it => {
        const src = resolveSrc(it);
        if (!src) return;
        
        const container = document.createElement('div');
        container.style.width = '100%';
        container.style.position = 'relative';
        
        // Photo container
        const photoContainer = document.createElement('div');
        photoContainer.style.paddingTop = '100%';
        photoContainer.style.position = 'relative';
        photoContainer.style.overflow = 'hidden';
        photoContainer.style.borderRadius = '6px';
        photoContainer.style.background = '#f5f5f5';

        const img = document.createElement('img');
        img.src = src;
        img.style.position = 'absolute';
        img.style.top = '0';
        img.style.left = '0';
        img.style.width = '100%';
        img.style.height = '100%';
        img.style.objectFit = 'cover';
        img.style.display = 'block';
        img.style.cursor = 'zoom-in';
        img.addEventListener('click', () => this.showImageViewer(src));
        photoContainer.appendChild(img);
        container.appendChild(photoContainer);
        
        // Metadata for validation and resolution photos
        if (showMetadata && it.metadata) {
          const metadataDiv = document.createElement('div');
          metadataDiv.style.marginTop = '4px';
          metadataDiv.style.padding = '4px';
          metadataDiv.style.background = '#f8f9fa';
          metadataDiv.style.borderRadius = '4px';
          metadataDiv.style.fontSize = '10px';
          metadataDiv.style.lineHeight = '1.2';
          
          const authorSpan = document.createElement('div');
          authorSpan.style.fontWeight = '600';
          authorSpan.style.color = '#2563eb';
          authorSpan.textContent = it.metadata.author;
          
          const dateSpan = document.createElement('div');
          dateSpan.style.color = '#666';
          dateSpan.style.marginTop = '1px';
          const date = new Date(it.metadata.created_at);
          const dateText = isNaN(date.getTime()) ? t('photos.dateUnavailable') : date.toLocaleString(i18next.language || 'fr');
          dateSpan.textContent = dateText;
          
          const commentDiv = document.createElement('div');
          commentDiv.style.marginTop = '2px';
          commentDiv.style.color = '#333';
          commentDiv.textContent = it.metadata.comment || t('photos.noComment');
          
          metadataDiv.appendChild(authorSpan);
          metadataDiv.appendChild(dateSpan);
          metadataDiv.appendChild(commentDiv);
          
          container.appendChild(metadataDiv);
        }
        
        grid.appendChild(container);
      });

      const wrap = document.createElement('div');
      wrap.style.marginTop = '12px';
      const h = document.createElement('h4');
      h.textContent = title;
      h.style.margin = '0 0 8px 0';
      h.style.fontSize = '14px';
      h.style.fontWeight = '600';
      wrap.appendChild(h);
      wrap.appendChild(grid);
      return wrap.outerHTML;
    };

    return `
      <div class="card">
        <h2 class="text-xl font-semibold text-dark-gray mb-4">
          ${t('reports.details.photos')} (${allPhotos.length})
        </h2>
        ${section(t('photos.original') || 'Photos originales', originalPhotos, true)}
        ${section(t('photos.validation') || 'Photos de validation', validationPhotos, true)}
        ${section(t('photos.resolution') || 'Photos de résolution', resolutionPhotos, true)}
      </div>
    `;
  }

  showImageViewer(src) {
    const existing = document.getElementById('worker-image-viewer');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'worker-image-viewer';
    overlay.className = 'fixed inset-0 bg-black/80 flex items-center justify-center';
    overlay.style.zIndex = '23000';
    overlay.style.cursor = 'zoom-out';
    
    const img = document.createElement('img');
    img.src = src;
    img.style.maxWidth = '90%';
    img.style.maxHeight = '90%';
    img.style.objectFit = 'contain';
    
    overlay.appendChild(img);
    overlay.addEventListener('click', () => overlay.remove());
    document.body.appendChild(overlay);
  }

  destroy() {
    if (this.map) { try { this.map.remove(); } catch (e) {} this.map = null; }
  }
}

export default WorkerIncidentDetails;
