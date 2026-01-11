import i18next from 'i18next';
import L from 'leaflet';
import apiService from '../../services/api';
import { authService } from '../../services/auth.js';
import { config } from '../../config/index.js';
import { StatusBadge, SeverityBadge } from '../../components/StatusBadge';
import { formatDate, getRelativeTime, getDaysHours } from '../../utils/dateFormatter';
import { showToast } from '../../utils/toast';
import { showLoading, hideLoading } from '../../utils/loading';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';
import { categorizeAndDedupPhotos } from '../../utils/photoUtils';

const t = i18next.t.bind(i18next);

function isBoosted(report) {
  if (!report) return false;
  if (report.is_boosted) return true;
  if (report.manual_priority_boost && Number(report.manual_priority_boost) > 0) return true;
  if (report.boosted_by_mayor) return true;
  if (report.manual_boost) return true;
  // check various history/timeline/status arrays for boost actions
  const hist = report.status_history || report.history || report.timeline || [];
  if (Array.isArray(hist) && hist.some(h => {
    const ty = (h.type || h.event || h.action || h.name || '').toString().toLowerCase();
    return ty.includes('boost') || ty.includes('priority_boost') || ty.includes('priorityboost');
  })) return true;
  return false;
}

export class MayorReportDetails {
  constructor(caseId) {
    this.caseId = caseId;
    this.report = null;
    this.map = null;
    this.categoriesMap = {};
    this.langSwitcher = new LanguageSwitcher();
  }

  async render() {
    const t = i18next.t.bind(i18next);
    if (!this.report) {
      return `
        <div class="min-h-screen bg-light-gray flex items-center justify-center">
          <div class="spinner"></div>
        </div>
      `;
    }

    const categoryName = this.report.category?.name || this.report.category_name || this.report.category || '';
    const priorityDisplay = this.report.priority_score != null ? Number(this.report.priority_score).toFixed(1) : (this.report.priority != null ? String(this.report.priority) : 'N/A');

    let statusLabel = '';
    try {
      if (i18next.exists && i18next.exists(`reports.status.${this.report.status}`)) {
        statusLabel = i18next.t(`reports.status.${this.report.status}`);
      } else if (this.report.status === 'received') {
        statusLabel = 'Reçu';
      } else {
        statusLabel = this.report.status || '';
      }
    } catch (e) { statusLabel = this.report.status || ''; }

    const municipalityName = this.report.municipality?.name || this.report.municipality_name || this.report.municipality || this.report.municipality_display || '';
    const governorateName = this.report.municipality?.governorate || this.report.governorate_name || this.report.governorate || this.report.municipality_governorate || '';

    return `
      <div class="min-h-screen bg-light-gray py-8">
        <div class="max-w-6xl mx-auto px-4">
          <!-- Header -->
          <div class="mb-6 flex items-center justify-between">
            <button onclick="window.router.navigateTo('/mayor/dashboard')" class="text-primary-blue hover:text-blue-700">
              ← ${t('reports.details.backToDashboard')}
            </button>
            <div id="mayor-report-details-lang-switcher-container"></div>
          </div>
          <div class="flex justify-between items-start">
            <div>
              <h1 class="text-3xl font-bold text-dark-gray">Informations du signalement</h1>
                <p class="text-neutral-gray-600 mt-2">
                  ${t('reports.reportedOn')} ${formatDate(this.report.created_at, 'long')}
                </p>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <!-- Main Content -->
            <div class="lg:col-span-2 space-y-6">
              <!-- Description Card -->
              <div class="card">
                <h2 class="text-xl font-semibold text-dark-gray mb-4">${t('reports.details.description')}</h2>
                <div class="text-neutral-gray-700 whitespace-pre-wrap max-h-60 overflow-auto break-words py-1">${this.report.description || ''}</div>
              </div>

              <!-- Photos Card -->
              ${this.renderPhotosSection()}

              <!-- Location Card -->
              <div class="card">
                <h2 class="text-xl font-semibold text-dark-gray mb-4">${t('reports.details.location')}</h2>
                <div id="reportMap" class="w-full h-80 rounded-lg"></div>
                <p class="text-sm text-neutral-gray-600 mt-2">📍 ${this.report.location?.latitude ? this.report.location.latitude.toFixed(6) : ''}, ${this.report.location?.longitude ? this.report.location.longitude.toFixed(6) : ''}</p>
              </div>
            </div>

            <!-- Sidebar -->
            <div class="space-y-6">
              <!-- Report Info Card -->
              <div class="card">
                <div class="flex items-center justify-between mb-4">
                  <h3 class="font-semibold text-dark-gray">Informations du signalement</h3>
                </div>
                <div class="space-y-3 text-sm">
                  <div class="flex justify-between">
                    <span class="text-neutral-gray-600">N° de signalement</span>
                    <span class="font-medium text-dark-gray">${this.report.case_id}</span>
                  </div>
                  ${governorateName ? `
                    <div class="flex justify-between">
                      <span class="text-neutral-gray-600">Gouvernorat</span>
                      <span class="font-medium text-dark-gray">${governorateName}</span>
                    </div>
                  ` : ''}
                  <div class="flex justify-between">
                    <span class="text-neutral-gray-600">Municipalité</span>
                    <span class="font-medium text-dark-gray">${municipalityName}</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-neutral-gray-600">Catégorie</span>
                    <span class="font-medium text-dark-gray">${categoryName}</span>
                  </div>
                  ${(() => {
                    const deptKey = this.report.department_key || this.report.department || '';
                    const deptName = deptKey ? (t(`departments.${deptKey}`) || deptKey) : 'N/A';
                    return `
                      <div class="flex justify-between">
                        <span class="text-neutral-gray-600">Département</span>
                        <span class="font-medium text-dark-gray">${deptName}</span>
                      </div>
                    `;
                  })()}
                  <div class="flex justify-between">
                    <span class="text-neutral-gray-600">Priorité</span>
                    <span class="font-medium text-dark-gray">${priorityDisplay}</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-neutral-gray-600">État</span>
                    <span class="font-medium text-dark-gray">${statusLabel}</span>
                  </div>
                  ${(() => {
                    const at = this.report.assigned_to;
                    const assignedName = (at && (at.full_name || at.name || at.display_name || at.first_name && at.last_name && `${at.first_name} ${at.last_name}`)) || this.report.assigned_to_name || (typeof at === 'string' ? at : '');
                    const showAssigned = (at || this.report.assigned_to_name) && ['assigned','in_progress','resolved','archived'].includes((this.report.status || '').toString());
                    return `
                      <div class="flex justify-between">
                        <span class="text-neutral-gray-600">${t('reports.details.assignedTo') || 'Agent assigné'}</span>
                        <span class="font-medium text-dark-gray">${showAssigned ? (assignedName || (t('deptHead.assignedToWorker') || 'Assigné')) : (t('deptHead.na') || 'N/A')}</span>
                      </div>
                    `;
                  })()}

                  <div class="flex justify-between">
                    <span class="text-neutral-gray-600">${t('mayor.boostedByMayor') || 'Boosté par le maire'}</span>
                    ${(() => {
                      const boosted = isBoosted(this.report);
                      return `<span class="font-medium text-dark-gray">${boosted ? (t('common.yes') || 'Oui') : (t('common.no') || 'Non')}</span>`;
                    })()}
                  </div>
                </div>
              </div>

              <!-- Actions Card (Mayor can boost priority and allocate resources) -->
              ${(() => {
                const canBoost = !isBoosted(this.report) && ['pending','validated','assigned','in_progress'].includes(this.report.status);
                const canAllocate = ['validated','assigned','in_progress'].includes((this.report.status || '').toString());
                const hasAllocated = Boolean(this.report.resources_allocated || this.report.allocated || (this.report.resources && this.report.resources.length) || (this.report.allocations && this.report.allocations.length));
                
                if (!canBoost && !canAllocate) return '';
                
                return `
                  <div class="card">
                    <div class="flex items-center justify-between mb-4">
                      <h3 class="font-semibold text-dark-gray">${t('common.actions') || 'Actions'}</h3>
                    </div>
                    <div class="space-y-2">
                      ${canBoost ? `
                        <button id="mayor-boost-priority-btn" type="button" class="btn-secondary h-10 text-sm inline-flex items-center justify-center w-full">
                          ${t('mayor.boostPriority') || 'Augmenter la priorité'}
                        </button>
                      ` : ''}
                      ${canAllocate && !hasAllocated ? `
                        <button id="mayor-allocate-resources-btn" type="button" class="btn-primary h-10 text-sm inline-flex items-center justify-center w-full">
                          ${t('mayor.allocateResources') || 'Allouer ressources'}
                        </button>
                      ` : ''}
                      ${hasAllocated ? `
                        <div class="inline-flex items-center px-3 py-2 rounded-lg text-sm font-medium bg-green-100 text-green-800 w-full justify-center">
                          ${t('mayor.resourcesAllocated') || 'Ressources allouées'}
                        </div>
                      ` : ''}
                    </div>
                  </div>
                `;
              })()}

              <!-- Timeline Card -->
              <div class="card">
                <h3 class="font-semibold text-dark-gray mb-4">${t('reports.details.timeline')}</h3>
                <div class="space-y-4">
                  ${this.renderTimeline()}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  renderTimeline() {
    const t = i18next.t.bind(i18next);
    const events = [];
    
    // Always build base timeline from report timestamps
    if (this.report.created_at) {
      events.push({ icon: '📝', label: t('reports.timeline.created'), time: this.report.created_at, order: 1 });
    }
    
    if (this.report.validated_count > 0 && this.report.created_at) {
      events.push({ icon: '✓', label: t('reports.timeline.validated'), time: this.report.created_at, order: 2 });
    }
    
    if (this.report.assigned_at) {
      const workerNames = (this.report.assigned_workers && this.report.assigned_workers.map(w => w.name).join(', ')) || this.report.assigned_to_name || '';
      events.push({ icon: '👷', label: t('reports.timeline.assigned') + (workerNames ? ` · ${workerNames}` : ''), time: this.report.assigned_at, order: 3 });
    }
    
    if (this.report.status === 'in_progress' && this.report.updated_at) {
      events.push({ icon: '🔄', label: t('reports.timeline.inProgress'), time: this.report.updated_at, order: 4 });
    }
    
    if (this.report.resolved_at) {
      events.push({ icon: '✅', label: t('reports.timeline.resolved'), time: this.report.resolved_at, order: 5 });
    }
    
    if (this.report.archived_at) {
      events.push({ icon: '🗄️', label: t('reports.timeline.archived') || 'Archivé', time: this.report.archived_at, order: 6 });
    }
    
    // Add additional events from status_history (like boosts, manual changes)
    const candidates = [];
    if (Array.isArray(this.report.timeline)) candidates.push(...this.report.timeline);
    if (Array.isArray(this.report.history)) candidates.push(...this.report.history);
    if (Array.isArray(this.report.status_history)) candidates.push(...this.report.status_history);
    if (Array.isArray(this.report.statusHistory)) candidates.push(...this.report.statusHistory);
    if (Array.isArray(this.report.events)) candidates.push(...this.report.events);
    if (Array.isArray(this.report.updates)) candidates.push(...this.report.updates);
    
    if (candidates.length > 0) {
      // Add special events from status_history (like boosts)
      candidates.forEach(item => {
        const time = item.timestamp || item.time || item.created_at || item.at || item.date || item.ts || item.createdAt || item.created;
        if (!time) return;
        
        const type = (item.type || item.event || item.name || item.action || '').toString().toLowerCase();
        const actor = item.actor || item.user || item.by || item.actor_name || item.requested_by_name || item.official_name || '';
        let actorText = actor ? ` · ${actor}` : '';
        
        // Only add special events that aren't already in the base timeline
        if (type === 'priority_boosted' || type === 'boosted') {
          events.push({ 
            icon: '⬆️', 
            label: (t('mayor.boostedByMayor') || 'Boosté par le maire') + actorText, 
            time: time, 
            order: 3.5 // Between assigned and in_progress
          });
        }
      });
    }
    
    // Sort by time and remove duplicates
    const sortedEvents = events
      .filter(e => e.time)
      .sort((a, b) => {
        const timeCompare = new Date(a.time) - new Date(b.time);
        return timeCompare !== 0 ? timeCompare : (a.order || 0) - (b.order || 0);
      });

    return sortedEvents.map(event => {
      const abs = formatDate(event.time, 'short');
      const dh = getDaysHours(event.time);
      const composite = dh ? `<span dir="auto">${abs}</span> · <span dir="auto">${dh}</span>` : `<span dir="auto">${abs}</span>`;
      return `
        <div class="flex gap-3">
          <div class="text-2xl">${event.icon}</div>
          <div class="flex-1">
            <p class="font-medium text-dark-gray">${event.label}</p>
            <p class="text-xs text-neutral-gray-600">${composite}</p>
          </div>
        </div>
      `;
    }).join('');
  }

  async init() {
    showLoading();
    try {
      // Debug: check if token exists before request
      const token = authService.getAccessToken();
      if (!token) {
        console.warn('No authorization token found; request will likely fail with 401');
      } else {
        console.log('Token present, making request to mayor report detail endpoint');
      }
      
      const response = await apiService.mayor.getReportDetails(this.caseId);
      const data = response?.data ?? response;
      this.report = data.original_report ?? data.report ?? data;

      // Normalize photos
      const backendOrigin = (config.apiBaseUrl || '').replace(/\/api\/v1$/, '');
      this.photoSrcs = (this.report.photos || []).map(p => {
        let src = (typeof p === 'string') ? p : (p.url || '');
        if (src && !src.startsWith('http')) src = `${backendOrigin}${src.startsWith('/') ? '' : '/'}${src}`;
        return src;
      });

      // categories mapping (best-effort)
      try {
        const catRes = await apiService.categories.getAll();
        const catPayload = catRes?.data ?? catRes;
        const categories = Array.isArray(catPayload) ? catPayload : (catPayload?.categories || []);
        const locale = (i18next.language || 'fr').split('-')[0];
        categories.forEach(c => {
          const nameKey = `name_${locale}`;
          const displayName = c[nameKey] || c.name_fr || c.name_en || c.name_ar || c.title || c.key || c.id;
          if (c.key) this.categoriesMap[c.key] = displayName;
          if (c.id) this.categoriesMap[c.id] = displayName;
        });
      } catch (e) { console.warn('Failed to load categories for mapping', e); }

      const app = document.getElementById('app');
      app.innerHTML = await this.render();

      // Mount language switcher
      const langContainer = document.getElementById('mayor-report-details-lang-switcher-container');
      if (langContainer) {
        langContainer.innerHTML = this.langSwitcher.render();
        setTimeout(() => {
          this.langSwitcher.mount();
        }, 0);
      }

      // Add event listeners
      const boostBtn = document.getElementById('mayor-boost-priority-btn');
      if (boostBtn) {
        boostBtn.addEventListener('click', () => this.handleBoostPriority());
      }
      
      const allocateBtn = document.getElementById('mayor-allocate-resources-btn');
      if (allocateBtn) {
        allocateBtn.addEventListener('click', () => this.handleAllocateResources());
      }

      // init map
      this.initMap();
      
      // listen for updates from other tabs/components and reload details
      window.addEventListener('storage', (e) => {
        if (!e || !e.key) return;
        if (e.key === 'reports_updated' || e.key === 'incidents_updated') {
          console.log('Detected reports/incidents update, reloading report details');
          try { this.loadReportDetails(); } catch (err) { console.warn('reload failed', err); }
        }
      });
    } catch (err) {
      console.error('Failed to load mayor report details', err);
      const errMsg = err?.response?.status === 401 ? 'Session expired, please log in again' : (err?.response?.data?.message || i18next.t('reports.details.errors.loadFailed'));
      showToast(errMsg, 'error');
      if (err?.response?.status === 401) {
        setTimeout(() => window.location.href = '/auth/login', 2000);
      } else {
        setTimeout(() => history.back(), 1500);
      }
    } finally { hideLoading(); }
  }

  initMap() {
    setTimeout(() => {
      const mapContainer = document.getElementById('reportMap');
      if (!mapContainer || !this.report || !this.report.location) return;
      
      const lat = this.report.location.latitude;
      const lng = this.report.location.longitude;
      
      // Check if coordinates are valid
      if (lat == null || lng == null || isNaN(lat) || isNaN(lng)) {
        console.warn('Invalid coordinates, hiding map');
        mapContainer.style.display = 'none';
        return;
      }
      
      this.map = L.map('reportMap').setView([lat, lng], 15);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap contributors' }).addTo(this.map);
      L.marker([lat, lng]).addTo(this.map);
    }, 50);
  }

  async loadReportDetails() {
    try {
      const response = await apiService.mayor.getReportDetails(this.caseId);
      const data = response?.data ?? response;
      this.report = data.original_report ?? data.report ?? data;

      // Re-render the page with updated data
      const app = document.getElementById('app');
      app.innerHTML = await this.render();

      // Re-add event listeners
      const boostBtn = document.getElementById('mayor-boost-priority-btn');
      if (boostBtn) {
        boostBtn.addEventListener('click', () => this.handleBoostPriority());
      }
      
      const allocateBtn = document.getElementById('mayor-allocate-resources-btn');
      if (allocateBtn) {
        allocateBtn.addEventListener('click', () => this.handleAllocateResources());
      }

      // Re-init map
      this.initMap();
    } catch (error) {
      console.error('Failed to reload report details:', error);
      showToast('Erreur lors du rechargement des détails', 'error');
    }
  }

  async handleBoostPriority() {
    try {
      showLoading();
      await apiService.mayor.boostPriority(this.caseId, {});
      showToast(t('mayor.boostPrioritySuccess') || 'Priorité augmentée avec succès', 'success');
      
      // Reload report details to show updated status
      await this.loadReportDetails();
      // Notify other dashboards that incidents/reports changed
      try { localStorage.setItem('incidents_updated', String(Date.now())); } catch (e) { /* ignore */ }
      try { localStorage.setItem('reports_updated', String(Date.now())); } catch (e) { /* ignore */ }
      // Dispatch internal events to update dashboards in same tab
      try { window.dispatchEvent(new Event('incidents_updated_internal')); } catch (e) { /* ignore */ }
      try { window.dispatchEvent(new Event('reports_updated_internal')); } catch (e) { /* ignore */ }
      
    } catch (error) {
      console.error('Failed to boost priority:', error);
      const status = error?.response?.status;
      if (status === 400) {
        showToast(t('mayor.boostAlready') || 'La priorité a déjà été augmentée', 'error');
      } else {
        const msg = error?.response?.data?.message || error.message || t('common.error') || 'Échec de l\'augmentation de la priorité';
        showToast(msg, 'error');
      }
    } finally {
      hideLoading();
    }
  }
  
  async handleAllocateResources() {
    try {
      showLoading();
      const payload = { case_id: this.caseId, use_defaults: true };
      const resp = await apiService.mayor.allocateResources(payload);
      const errors = resp.data?.errors || resp.errors || [];
      
      if (errors && errors.length > 0) {
        // Show allocation errors
        let errorMsg = 'Erreurs d\'allocation:\n';
        errors.forEach(e => {
          const name = e.resource_name || e.resource_id || 'Ressource';
          errorMsg += `${name}: ${e.error || 'Erreur'}\n`;
        });
        showToast(errorMsg, 'error');
      } else {
        showToast(t('mayor.allocateSuccess') || 'Ressources allouées avec succès', 'success');
        // Reload report details to show updated status
        await this.loadReportDetails();
        // Notify other dashboards that incidents/reports changed
        try { localStorage.setItem('incidents_updated', String(Date.now())); } catch (e) { /* ignore */ }
        try { localStorage.setItem('reports_updated', String(Date.now())); } catch (e) { /* ignore */ }
        // Dispatch internal events for same-tab updates
        try { window.dispatchEvent(new Event('incidents_updated_internal')); } catch (e) { /* ignore */ }
        try { window.dispatchEvent(new Event('reports_updated_internal')); } catch (e) { /* ignore */ }
      }
    } catch (error) {
      console.error('Failed to allocate resources:', error);
      const msg = error?.response?.data?.message || error.message || t('common.error') || 'Échec de l\'allocation des ressources';
      showToast(msg, 'error');
    } finally {
      hideLoading();
    }
  }

  renderPhotosSection() {
    const t = i18next.t.bind(i18next);
    if (!this.report) return '';

    // Use the shared photo categorization utility
    const categorizedPhotos = categorizeAndDedupPhotos(this.report, this.report.citizen_confirmations || []);

    const allPhotos = [...categorizedPhotos.originalPhotos, ...categorizedPhotos.validationPhotos, ...categorizedPhotos.resolutionPhotos];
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
          const commentText = (it.metadata.comment || '').trim();
          const displayComment = commentText && !commentText.includes('=') && commentText.length < 100 ? commentText : t('photos.noComment');
          commentDiv.textContent = displayComment;
          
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
        ${section(t('photos.original') || 'Photos originales', categorizedPhotos.originalPhotos, true)}
        ${section(t('photos.validation') || 'Photos de validation', categorizedPhotos.validationPhotos, true)}
        ${section(t('photos.resolution') || 'Photos de résolution', categorizedPhotos.resolutionPhotos, true)}
      </div>
    `;
  }

  showImageViewer(src) {
    const existing = document.getElementById('mayor-image-viewer');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'mayor-image-viewer';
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
}

export default MayorReportDetails;
