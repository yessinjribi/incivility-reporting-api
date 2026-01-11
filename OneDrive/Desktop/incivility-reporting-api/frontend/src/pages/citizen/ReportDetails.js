/**
 * Report Details Page
 * Full view of a single report with map, photos, timeline, and comments
 */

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

export class ReportDetails {
  constructor(reportId) {
    this.reportId = reportId;
    this.report = null;
    this.map = null;
    this.categoriesMap = {};
    this.langSwitcher = new LanguageSwitcher();
  }

  async render() {
    const t = i18next.t.bind(i18next);

    function isBoosted(report) {
      if (!report) return false;
      if (report.is_boosted) return true;
      if (report.manual_priority_boost && Number(report.manual_priority_boost) > 0) return true;
      if (report.boosted_by_mayor) return true;
      if (report.manual_boost) return true;
      const hist = report.status_history || report.history || report.timeline || [];
      if (Array.isArray(hist) && hist.some(h => {
        const ty = (h.type || h.event || h.action || h.name || '').toString().toLowerCase();
        return ty.includes('boost') || ty.includes('priority_boost') || ty.includes('priorityboost');
      })) return true;
      return false;
    }
    
    if (!this.report) {
      return `
        <div class="min-h-screen bg-light-gray flex items-center justify-center">
          <div class="spinner"></div>
        </div>
      `;
    }

    // Resolve category name: prefer mapped name, then name/title, then i18n translations, otherwise turn key into title case
    let categoryKey = this.report.category || this.report.category_key || this.report.category_id;
    let categoryName = '';
    if (categoryKey) {
      categoryName = this.categoriesMap[categoryKey] || this.report.category_name || this.report.category_title || '';
      // try i18n categories.<key> if present
      try {
        if (!categoryName && i18next.exists && i18next.exists(`categories.${categoryKey}`)) {
          categoryName = i18next.t(`categories.${categoryKey}`);
        }
      } catch (e) {
        // ignore
      }
      if (!categoryName) {
        // fallback: convert snake_case or keys to Title Case
        categoryName = String(categoryKey).replace(/[_-]+/g, ' ').replace(/\b\w/g, ch => ch.toUpperCase());
      }
    }

    // Priority display: prefer numeric score, then numeric priority, otherwise show N/A
    const priorityDisplay = this.report.priority_score != null
      ? Number(this.report.priority_score).toFixed(1)
      : (this.report.priority != null ? String(this.report.priority) : 'N/A');

    // Status label: prefer i18n, fallback to French 'Reçu' for received status
    let statusLabel = '';
    try {
      if (i18next.exists && i18next.exists(`reports.status.${this.report.status}`)) {
        statusLabel = i18next.t(`reports.status.${this.report.status}`);
      } else if (this.report.status === 'received') {
        statusLabel = 'Reçu';
      } else {
        statusLabel = this.report.status || '';
      }
    } catch (e) {
      statusLabel = this.report.status || '';
    }

    // Municipality + governorate
    const municipalityName = this.report.municipality_name || this.report.municipality || this.report.municipality_display || '';
    const governorateName = this.report.governorate_name || this.report.governorate || this.report.municipality_governorate || '';

    return `
      <div class="min-h-screen bg-light-gray py-8">
        <div class="max-w-6xl mx-auto px-4">
          <!-- Top row: back button (left) + language switcher (right) -->
          <div class="mb-6 flex items-center justify-between">
            <button onclick="window.router.navigateTo('${authService.getUserRole && authService.getUserRole() === 'mayor' ? '/mayor/dashboard' : '/citizen/dashboard'}')" class="text-primary-blue hover:text-blue-700">
              ← ${t('reports.details.backToDashboard')}
            </button>
            <div id="report-details-lang-switcher-container" class="inline-block"></div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <!-- Main Content (narrowed with inner padding) -->
            <div class="lg:col-span-2">
              <div class="max-w-3xl mx-auto space-y-6 px-4">
                <!-- Title section -->
                <div class="mb-6">
                  <h1 class="text-3xl font-bold text-dark-gray">${t('reports.details.reportInfo') || 'Informations du signalement'}</h1>
                  <p class="text-neutral-gray-600 mt-2">
                    ${t('reports.reportedOn')} ${formatDate(this.report.created_at, 'long')}
                  </p>
                </div>

                <!-- Description -->
                <div class="card">
                  <h2 class="text-xl font-semibold text-dark-gray mb-4">${t('reports.details.description')}</h2>
                  <div class="text-neutral-gray-700 whitespace-pre-wrap max-h-60 overflow-auto break-words py-1">${this.report.description}</div>
                </div>

                <!-- Photos -->
                ${this.renderPhotosSection()}

                <!-- Map -->
              <div class="card">
                <h2 class="text-xl font-semibold text-dark-gray mb-4">${t('reports.details.location')}</h2>
                <div id="reportMap" class="w-full h-80 rounded-lg" style="height: 320px;"></div>
                <p class="text-sm text-neutral-gray-600 mt-2">
                  📍 ${this.report.latitude.toFixed(6)}, ${this.report.longitude.toFixed(6)}
                </p>
              </div>

              <!-- Validation Info -->
              ${this.report.validated_count > 0 ? `
                <div class="card bg-purple-50 border border-purple-200">
                  <div class="flex items-center gap-3">
                    <div class="text-4xl">✓</div>
                    <div>
                      <h3 class="font-semibold text-purple-900">
                        ${t('reports.details.validatedBy', { count: this.report.validated_count })}
                      </h3>
                      <p class="text-sm text-purple-700">${t('reports.details.communityConfirmed')}</p>
                    </div>
                  </div>
                </div>
              ` : ''}

              <!-- Resolution Notes -->
              ${this.report.resolution_notes ? `
                <div class="card bg-green-50 border border-green-200">
                  <h2 class="text-xl font-semibold text-green-900 mb-3">${t('reports.details.resolutionNotes')}</h2>
                  <p class="text-green-800 whitespace-pre-wrap">${this.report.resolution_notes}</p>
                  ${this.report.resolved_at ? `
                    <p class="text-sm text-green-700 mt-3">
                      ${t('reports.details.resolvedOn')} ${formatDate(this.report.resolved_at, 'long')}
                    </p>
                  ` : ''}
                </div>
              ` : ''}
              </div>
            </div>

            <!-- Sidebar -->
            <div class="space-y-6">
              <!-- Report Info -->
              <div class="card">
                <div class="flex items-center justify-between mb-4">
                  <h3 class="font-semibold text-dark-gray">${t('reports.details.reportInfo') || 'Informations du signalement'}</h3>
                </div>
                <div class="space-y-3 text-sm">
                  <div class="flex justify-between">
                    <span class="text-neutral-gray-600">${t('reports.details.reportId') || 'N° de signalement'}</span>
                    <span class="font-medium text-dark-gray">${this.report.case_id}</span>
                  </div>
                  ${governorateName ? `
                    <div class="flex justify-between">
                      <span class="text-neutral-gray-600">${t('reports.create.governorateLabel') || t('mayor.governorateLabel') || 'Gouvernorat'}</span>
                      <span class="font-medium text-dark-gray">${governorateName}</span>
                    </div>
                  ` : ''}
                  <div class="flex justify-between">
                    <span class="text-neutral-gray-600">${t('reports.details.municipality') || 'Municipalité'}</span>
                    <span class="font-medium text-dark-gray">${municipalityName}</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-neutral-gray-600">${t('reports.details.category') || 'Catégorie'}</span>
                    <span class="font-medium text-dark-gray">${categoryName}</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-neutral-gray-600">${t('reports.details.priority') || 'Priorité'}</span>
                    <span class="font-medium text-dark-gray">${priorityDisplay}</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-neutral-gray-600">${t('reports.statusLabel') || 'État'}</span>
                    <span class="font-medium text-dark-gray">${statusLabel}</span>
                  </div>
                  ${this.report.assigned_to ? `
                    <div class="flex justify-between">
                      <span class="text-neutral-gray-600">${t('reports.details.assignedTo')}</span>
                      <span class="font-medium text-dark-gray">👷 ${t('reports.details.worker')}</span>
                    </div>
                  ` : ''}
                  
                  <!-- Boost info visible only to municipality officials (mayor / dept_head / worker roles excluded for citizens) -->
                  ${ (authService.getUserRole() ? authService.getUserRole() !== 'citizen' : window.location.pathname && window.location.pathname.includes('/mayor')) ? `
                    <div class="flex justify-between">
                      <span class="text-neutral-gray-600">${t('mayor.boostedByMayor') || 'Boosté par le maire'}</span>
                      <span class="font-medium text-dark-gray">${isBoosted(this.report) ? (t('common.yes') || 'Oui') : (t('common.no') || 'Non')}</span>
                    </div>
                  ` : ''}
                </div>
              </div>

              <!-- Timeline -->
              <div class="card">
                <h3 class="font-semibold text-dark-gray mb-4">${t('reports.details.timeline')}</h3>
                <div class="space-y-4">
                  ${this.renderTimeline()}
                </div>
              </div>

              <!-- Actions -->
              ${this.report.status === 'resolved' ? `
                <button class="btn-primary w-full" onclick="window.openCommentModal()">
                  💬 ${t('reports.details.addComment')}
                </button>
              ` : ''}
            </div>
          </div>
        </div>
      </div>

      <!-- Photo Lightbox -->
      <div id="photoLightbox" class="hidden fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center p-4" style="z-index:12000">
        <button onclick="window.closePhotoLightbox()" class="absolute top-4 right-4 text-white text-4xl hover:text-gray-300">
          ×
        </button>
        <img id="lightboxImage" src="" alt="" class="max-w-full max-h-full object-contain">
        <div id="lightboxMetadata" class="absolute bottom-4 left-4 right-4 bg-black bg-opacity-50 p-3 rounded hidden"></div>
      </div>
    `;
  }

  renderTimeline() {
    const t = i18next.t.bind(i18next);
    const events = [];

    // Created
    events.push({
      icon: '📝',
      label: t('reports.timeline.created'),
      time: this.report.created_at,
      color: 'blue'
    });

    // Validated
    if (this.report.validated_count > 0) {
      events.push({
        icon: '✓',
        label: t('reports.timeline.validated'),
        time: this.report.created_at,
        color: 'purple'
      });
    }

    // Assigned
    if (this.report.assigned_at) {
      events.push({
        icon: '👷',
        label: t('reports.timeline.assigned'),
        time: this.report.assigned_at,
        color: 'orange'
      });
    }

    // In Progress
    if (this.report.status === 'in_progress') {
      events.push({
        icon: '🔄',
        label: t('reports.timeline.inProgress'),
        time: this.report.updated_at,
        color: 'blue'
      });
    }

    // Resolved
    if (this.report.resolved_at) {
      events.push({
        icon: '✅',
        label: t('reports.timeline.resolved'),
        time: this.report.resolved_at,
        color: 'green'
      });
    }

    // Also include events from status_history / history / timeline if present
    const candidates = this.report.status_history || this.report.history || this.report.timeline || [];
    if (Array.isArray(candidates)) {
      for (const ev of candidates) {
        const raw = (ev.status || ev.name || ev.event || ev.action || '').toString().toLowerCase();
        const ts = ev.created_at || ev.timestamp || ev.time || ev.at || ev.date || ev.date_at || ev.updated_at;
        if (!ts) continue;

        // skip if time already represented
        if (events.some(e => e.time && String(e.time) === String(ts))) continue;

        if (raw.includes('in_progress') || raw.includes('in progress') || raw.includes('started')) {
          events.push({ icon: '🔄', label: t('reports.timeline.inProgress'), time: ts, color: 'blue' });
        } else if (raw.includes('resolved') || raw.includes('completed') || raw.includes('done')) {
          events.push({ icon: '✅', label: t('reports.timeline.resolved'), time: ts, color: 'green' });
        } else if (raw.includes('assigned')) {
          events.push({ icon: '👷', label: t('reports.timeline.assigned'), time: ts, color: 'orange' });
        } else if (raw.includes('validated')) {
          events.push({ icon: '✓', label: t('reports.timeline.validated'), time: ts, color: 'purple' });
        } else {
          // generic event
          events.push({ icon: 'ℹ️', label: ev.title || ev.label || (ev.message || raw), time: ts, color: 'gray' });
        }
      }
    }

    // sort by time ascending
    events.sort((a, b) => new Date(a.time) - new Date(b.time));

    return events.map(event => {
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
      // Fetch report details
      const response = await apiService.reports.getById(this.reportId);
      const responseData = response?.data ?? response;
      this.report = responseData.original_report ?? responseData.report ?? responseData;
      // Normalize photo sources so thumbnails and lightbox use absolute URLs
      const backendOrigin = (config.apiBaseUrl || '').replace(/\/api\/v1$/, '');
      this.photoSrcs = (this.report.photos || []).map(p => {
        let src = (typeof p === 'string') ? p : (p.url || '');
        if (src && !src.startsWith('http')) {
          // ensure leading slash preserved
          src = `${backendOrigin}${src.startsWith('/') ? '' : '/'}${src}`;
        }
        return src;
      });
      
      // Try to fetch categories to resolve keys to human names in current locale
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
      } catch (e) {
        // silent - fallback will display raw category
        console.warn('Failed to load categories for mapping', e);
      }

      // Render page
      const app = document.getElementById('app');
      app.innerHTML = await this.render();

      // Mount language switcher
      const langContainer = document.getElementById('report-details-lang-switcher-container');
      if (langContainer) {
        langContainer.innerHTML = this.langSwitcher.render();
        setTimeout(() => {
          this.langSwitcher.mount();
        }, 0);
      }

      // Listen for external updates to incidents and reload if necessary
      window.addEventListener('storage', (e) => {
        if (!e || !e.key) return;
        if (e.key === 'incidents_updated') {
          console.log('Detected incidents_updated, reloading report details');
          try { this.init(); } catch (err) { console.warn('Failed to reload report on external update', err); }
        }
      });

      // Initialize map
      this.initMap();

      // Set up photo lightbox
      this.setupPhotoLightbox();

    } catch (error) {
      console.error('Failed to load report:', error);
      showToast(i18next.t('reports.details.errors.loadFailed'), 'error');
      setTimeout(() => history.back(), 2000);
    } finally {
      hideLoading();
    }
  }

  initMap() {
    setTimeout(() => {
      const mapContainer = document.getElementById('reportMap');
      if (!mapContainer || !this.report) return;

      this.map = L.map('reportMap').setView(
        [this.report.latitude, this.report.longitude],
        15
      );

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(this.map);

      // Add marker with constrained popup to avoid overflow
      L.marker([this.report.latitude, this.report.longitude])
        .addTo(this.map)
        .bindPopup(
          L.popup({ maxWidth: 300, keepInView: true }).setContent(
            `<div style="max-width:260px;word-wrap:break-word;"><b>${this.report.title}</b><br>${this.report.description.substring(0, 200)}...</div>`
          )
        )
        .openPopup();
    }, 100);
  }

  setupPhotoLightbox() {
    if (!this.report.photos || this.report.photos.length === 0) return;

    let currentPhotoIndex = 0;

    window.openPhotoLightbox = (src, type, metadata) => {
      const lightbox = document.getElementById('photoLightbox');
      const image = document.getElementById('lightboxImage');
      const metadataDiv = document.getElementById('lightboxMetadata');
      
      image.src = src;
      // If metadata was passed as an encoded string, decode and parse it
      try {
        if (typeof metadata === 'string' && metadata.length) {
          const decoded = decodeURIComponent(metadata);
          metadata = JSON.parse(decoded);
        }
      } catch (e) {
        try { metadata = JSON.parse(metadata); } catch (e2) { metadata = metadata; }
      }
      
      // Update metadata display
      if (metadata && metadataDiv) {
        const t = i18next.t.bind(i18next);
        const date = new Date(metadata.created_at);
        const dateText = isNaN(date.getTime()) ? (t('photos.dateUnavailable') || 'Date unavailable') : date.toLocaleString(i18next.language || 'fr');
        
        let typeLabel = '';
        switch(type) {
          case 'original': typeLabel = t('photos.original') || 'Original'; break;
          case 'validation': typeLabel = t('photos.validation') || 'Validation'; break;
          case 'resolution': typeLabel = t('photos.resolution') || 'Resolution'; break;
          default: typeLabel = type || 'Unknown';
        }
        
        metadataDiv.innerHTML = `
          <div class="text-sm text-white/90">
            <div class="font-semibold text-white mb-1">${typeLabel}</div>
            <div class="mb-1"><strong>${t('photos.author') || 'Author'}:</strong> ${metadata.author || (t('photos.anonymous') || 'Anonymous')}</div>
            <div class="mb-1"><strong>${t('photos.date') || 'Date'}:</strong> ${dateText}</div>
            ${metadata.comment ? `<div class="mb-1"><strong>${t('photos.comment') || 'Comment'}:</strong> ${metadata.comment}</div>` : ''}
          </div>
        `;
        metadataDiv.style.display = 'block';
      } else if (metadataDiv) {
        metadataDiv.style.display = 'none';
      }
      
      lightbox.classList.remove('hidden');
    };

    window.closePhotoLightbox = () => {
      document.getElementById('photoLightbox').classList.add('hidden');
    };

    window.prevPhoto = () => {
      // For now, just close since we don't have navigation in the new format
      window.closePhotoLightbox();
    };

    window.nextPhoto = () => {
      // For now, just close since we don't have navigation in the new format
      window.closePhotoLightbox();
    };

    // Close on Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') window.closePhotoLightbox();
    });
  }

  renderPhotosSection() {
    const t = i18next.t.bind(i18next);
    
    if (!this.report.photos || this.report.photos.length === 0) {
      return '';
    }

    // Helper to resolve photo URLs
    const resolveSrc = (p) => {
      if (!p) return '';
      if (typeof p === 'string') return p;
      const src = p.url || p.path || p.filename || '';
      if (!src) return '';
      if (src.startsWith('http')) return src;
      const backendOrigin = (config.apiBaseUrl || '').replace(/\/api\/v1$/, '') || window.location.origin;
      return `${backendOrigin}${src.startsWith('/') ? '' : '/'}${src}`;
    };

    // Use the shared photo categorization utility
    const categorizedPhotos = categorizeAndDedupPhotos(this.report, this.report.citizen_confirmations || []);

    const renderPhotoSection = (title, photos, showMetadata = false) => {
      if (!photos || photos.length === 0) return '';
      
      return `
        <div class="mb-6">
          <h3 class="text-lg font-semibold text-dark-gray mb-3">${title} (${photos.length})</h3>
          <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            ${photos.map((photo, index) => {
              const src = resolveSrc(photo);
              if (!src) return '';
              
              return `
                <div class="cursor-pointer group" onclick="window.openPhotoLightbox('${src}', '${photo.metadata?.type || 'unknown'}', '${encodeURIComponent(JSON.stringify(photo.metadata || {}))}')">
                  <div class="rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center border-2 border-transparent group-hover:border-primary-300 transition-colors">
                    <img
                      src="${src}"
                      alt="${title} ${index + 1}"
                      class="w-full h-32 md:h-40 object-cover"
                      style="display:block"
                      onerror="this.onerror=null;this.src='data:image/svg+xml;utf8,%3csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22400%22 height=%22300%22%3e%3crect width=%22100%25%22 height=%22100%25%22 fill=%22%23e5e7eb%22/%3e%3ctext x=%2250%25%22 y=%2250%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 fill=%22%23737474%22 font-size=%2220%22%3eImage unavailable%3c/text%3e%3c/svg%3e'; console.warn('Failed to load image', this.src);"
                    />
                  </div>
                  ${showMetadata && photo.metadata ? `
                    <div class="mt-2 p-2 bg-gray-50 rounded text-xs">
                      <div class="font-medium text-primary-600">${photo.metadata.author}</div>
                      <div class="text-gray-500 mt-1">
                        ${new Date(photo.metadata.created_at).toLocaleDateString(i18next.language || 'fr')}
                      </div>
                      ${photo.metadata.comment ? `
                        <div class="text-gray-700 mt-1 italic">
                          "${(photo.metadata.comment || '').length > 50 ? (photo.metadata.comment || '').substring(0, 50) + '...' : (photo.metadata.comment || '')}"
                        </div>
                      ` : ''}
                    </div>
                  ` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    };

    return `
      <div class="card">
        <h2 class="text-xl font-semibold text-dark-gray mb-4">${t('reports.details.photos')}</h2>
        ${renderPhotoSection(t('photos.original') || 'Photos originales', categorizedPhotos.originalPhotos, true)}
        ${renderPhotoSection(t('photos.validation') || 'Photos de validation', categorizedPhotos.validationPhotos, true)}
        ${renderPhotoSection(t('photos.resolution') || 'Photos de résolution', categorizedPhotos.resolutionPhotos, true)}
      </div>
    `;
  }

  destroy() {
    if (this.map) {
      this.map.remove();
      this.map = null;
    }
    // Clean up global functions
    delete window.openPhotoLightbox;
    delete window.closePhotoLightbox;
    delete window.prevPhoto;
    delete window.nextPhoto;
  }
}

export default ReportDetails;
