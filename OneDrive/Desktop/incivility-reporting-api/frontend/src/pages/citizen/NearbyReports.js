/**
 * Nearby Reports / Validation Interface
 * Show unvalidated incidents near user's location for community validation
 */

import i18next from 'i18next';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
// Ensure Leaflet default marker images load from local imports
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});
import apiService from '../../services/api';
import { StatusBadge } from '../../components/StatusBadge';
import { formatDate, getRelativeTime } from '../../utils/dateFormatter';
import { showToast } from '../../utils/toast';
import { showLoading, hideLoading } from '../../utils/loading';
import { router } from '../../router/index';
import { config } from '../../config/index.js';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';

export class NearbyReports {
  constructor() {
    this.reports = [];
    this.map = null;
    this._reportLayerGroup = null;
    this.categoriesMap = {};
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
              <h1 class="text-3xl font-bold text-dark-gray">${t('validation.title')}</h1>
              <p class="text-neutral-gray-600 mt-2">${t('validation.subtitle')}</p>
            </div>
            <div class="flex items-center gap-3">
              <div id="nearby-reports-lang-switcher-container"></div>
              <button id="nearby-back-btn" class="btn-secondary h-10 flex items-center justify-center">◀ ${t('common.back')}</button>
            </div>
          </div>

          <!-- (Removed distance selector and detect button - show all pins) -->

          <!-- Map View -->
          <div class="bg-white rounded-lg shadow-sm p-6 mb-6">
            <div id="nearbyMap" class="w-full h-96 rounded-lg"></div>
          </div>

          <!-- Reports List -->
          <div id="reportsContainer"></div>
        </div>
      </div>
    `;
  }

  async init() {
    const app = document.getElementById('app');
    app.innerHTML = await this.render();

    // Mount language switcher
    const langContainer = document.getElementById('nearby-reports-lang-switcher-container');
    if (langContainer) {
      langContainer.innerHTML = this.langSwitcher.render();
      setTimeout(() => {
        this.langSwitcher.mount();
      }, 0);
    }

    // Event listeners
    // (Removed distance selector and detect button listeners)

    // Initialize map
    this.initMap();

    // Load categories (for friendly labels) then reports (show pins like landing heatmap)
    await this.loadCategories();
    await this.loadReports();
    // Expose modal openers for report cards
    window.openValidateModal = (caseId) => this.openValidateModal(caseId);
    window.openReportPhotos = (caseId) => {
      const r = this.reports.find(x => (x.case_id || x.id || '') + '' === (caseId + ''));
      if (r) this.showPhotosModal(r);
    };
    // Back button to dashboard
    document.getElementById('nearby-back-btn')?.addEventListener('click', () => {
      router.navigate('/citizen/dashboard');
    });
  }

  // Load categories to map keys/ids to human-friendly names
  async loadCategories() {
    try {
      const res = await apiService.categories.getAll();
      const payload = res?.data ?? res;
      const categories = Array.isArray(payload) ? payload : (payload?.categories || []);
      const locale = (i18next.language || 'fr').split('-')[0];
      categories.forEach(c => {
        const nameKey = `name_${locale}`;
        const displayName = c[nameKey] || c.name_fr || c.name_en || c.name_ar || c.title || c.key || c.id;
        if (c.key) this.categoriesMap[c.key] = displayName;
        if (c.id) this.categoriesMap[c.id] = displayName;
      });
    } catch (e) {
      console.warn('[Nearby] Failed to load categories for mapping', e);
    }
  }

  initMap() {
    // Create map synchronously so subsequent loading can add markers immediately
    this.map = L.map('nearbyMap').setView([36.8065, 10.1815], 8);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(this.map);
    // create layer group for report markers
    this._reportLayerGroup = L.layerGroup().addTo(this.map);
  }

  
  // Load all public reports and render markers (like the landing heatmap)
  async loadReports() {
    showLoading();
    try {
      const response = await apiService.reports.getAll();
      const payload = response?.data ?? response;
      let all = [];
      if (Array.isArray(payload)) all = payload;
      else if (payload && Array.isArray(payload.reports)) all = payload.reports;
      else all = [];

      // Only include reports in 'received' status for citizen validation (citizens should only validate received reports)
      const allowedStatuses = ['received'];
      this.reports = all.filter(r => allowedStatuses.includes(((r.status||'') + '').toString()));

      this.renderReports();
      this.addMarkersToMap();
    } catch (err) {
      console.error('Failed to load reports for NearbyReports', err);
      showToast(i18next.t('validation.errors.loadFailed') || 'Failed to load reports', 'error');
    } finally {
      hideLoading();
    }
  }



  renderReports() {
    const container = document.getElementById('reportsContainer');
    if (!container) return;

    const t = i18next.t.bind(i18next);

    if (this.reports.length === 0) {
      container.innerHTML = `
        <div class="bg-white rounded-lg shadow-sm p-12 text-center">
          <div class="text-6xl mb-4">✓</div>
          <h3 class="text-xl font-semibold text-dark-gray mb-2">${t('validation.noReports')}</h3>
          <p class="text-neutral-gray-600">${t('validation.noReportsHint')}</p>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="grid grid-cols-1 gap-6">
        ${this.reports.map(report => this.renderReportCard(report)).join('')}
      </div>
    `;
  }

  renderReportCard(report) {
    const t = i18next.t.bind(i18next);
    // Resolve category: try mapped categories, then common fields, then i18n, then title-case fallback
    let categoryKey = report.category || report.category_key || report.category_id || (report.category && (report.category.key || report.category.id));
    let categoryName = '';
    if (categoryKey) {
      categoryName = this.categoriesMap[categoryKey] || report.category_name || report.category_title || '';
      try {
        if (!categoryName && i18next.exists && i18next.exists(`categories.${categoryKey}`)) {
          categoryName = i18next.t(`categories.${categoryKey}`);
        }
      } catch (e) {
        // ignore
      }
      if (!categoryName) {
        categoryName = String(categoryKey).replace(/[_-]+/g, ' ').replace(/\b\w/g, ch => ch.toUpperCase());
      }
    } else {
      categoryName = report.category_name || report.category_title || report.category || 'N/A';
    }

    // Robust date fallback for list payloads
    const dateField = report.created_at || report.created || report.createdAt || report.submitted_at || report.submittedAt || report.timestamp || report.reported_at;
    const reportedOn = dateField ? formatDate(dateField) : 'N/A';
    return `
      <div class="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow p-6">
        <div class="flex justify-between items-start mb-4">
          <div class="flex-1">
            <div class="flex items-center gap-2 mb-2">
              ${StatusBadge(report.status)}
            </div>
              <h3 class="text-xl font-semibold text-dark-gray mb-2" style="word-break:break-word;overflow-wrap:break-word;">${report.title}</h3>
              <p class="text-neutral-gray-600" style="white-space:normal;word-break:break-word;overflow-wrap:break-word;">${(report.description||'').replace(/</g,'&lt;')}</p>
          </div>
          
          <div class="ml-4">
            <button onclick="window.openReportPhotos('${report.case_id || report.id}')" class="btn-primary text-sm" style="flex:1;min-width:0;padding:10px 12px;border-radius:10px;display:flex;align-items:center;justify-content:center;line-height:1.1;font-weight:600;text-align:center;white-space:normal;height:44px" ${!(report.photos && report.photos.length) ? 'disabled style="opacity:0.6;pointer-events:none"' : ''}>${i18next.t('heatmap.viewPhotos') || 'Voir photos'}</button>
          </div>
        </div>

        <div class="flex items-center justify-between pt-4 border-t border-neutral-gray-200">
          <div class="flex gap-4 text-sm text-neutral-gray-600">
            <span>${t('reports.details.category') || 'Catégorie'}: ${categoryName}</span>
            <span>${t('reports.reportedOn') || 'Signalé le'}: ${reportedOn}</span>
            ${report.validated_count > 0 ? `
              <span class="text-purple-600">✓ ${report.validated_count} ${t('reports.validations')}</span>
            ` : ''}
          </div>
          <div class="flex gap-2 items-center" style="min-width:200px">
              <button onclick="window.openValidateModal('${report.case_id || report.id}')" class="btn-primary text-sm" style="flex:1;min-width:0;padding:10px 12px;height:44px;border-radius:10px;display:flex;align-items:center;justify-content:center;line-height:1.1;font-weight:600;text-align:center;white-space:normal;" ${report.status !== 'received' ? 'disabled style="opacity:0.5;cursor:not-allowed"' : ''}>${t('validation.popupConfirm')}</button>
          </div>
        </div>
      </div>
    `;
  }

  addMarkersToMap() {
    if (!this.map) return;

    console.log('[Nearby] addMarkersToMap: reports count =', this.reports.length);

    // Clear previous report markers
    try {
      if (this._reportLayerGroup) {
        this._reportLayerGroup.clearLayers();
      } else {
        this._reportLayerGroup = L.layerGroup().addTo(this.map);
      }
    } catch (err) {
      console.warn('[Nearby] error clearing report layer group', err);
      this._reportLayerGroup = L.layerGroup().addTo(this.map);
    }

    const latlngs = [];

    this.reports.forEach(report => {
      const lat = Number(report.latitude);
      const lon = Number(report.longitude);
      if (!isFinite(lat) || !isFinite(lon)) {
        console.warn('[Nearby] skipping report with invalid coords', report);
        return;
      }

      const shortTitle = ((report.title||'').replace(/</g,'&lt;'));
      const truncatedTitle = shortTitle.length > 45 ? (shortTitle.substring(0,45) + '…') : shortTitle;
      const popupHtml = `
        <div style="min-width:220px;max-width:340px">
          <div style="font-weight:600;margin-bottom:6px;word-break:break-word;white-space:normal;">${truncatedTitle}</div>
          <div style="font-size:12px;color:#444;margin-bottom:8px;word-break:break-word;white-space:normal;overflow:auto;overflow-wrap:break-word;">${(report.description||'').replace(/</g,'&lt;')}</div>
          <div class="text-sm text-neutral-gray-600" style="margin-bottom:8px">${(report.municipality_name||report.municipality||'')}${(report.municipality_governorate||report.governorate? ' — ' + (report.municipality_governorate||report.governorate) : '')}</div>
          <div style="display:flex;gap:8px;justify-content:space-between;align-items:center">
            <button class="nearby-view-photos-btn btn-primary text-sm" style="flex:1;min-width:0;padding:10px 12px;height:44px;border-radius:10px;display:flex;align-items:center;justify-content:center;gap:8px;font-weight:600;line-height:1.1" ${!(report.photos && report.photos.length) ? 'disabled style="opacity:0.6;pointer-events:none"' : ''}>${i18next.t('heatmap.viewPhotos') || 'Voir photos'}</button>
            <button onclick="window.openValidateModal('${report.case_id || report.id}')" class="btn-primary text-sm" style="flex:1;min-width:0;padding:10px 12px;height:44px;border-radius:10px;display:flex;align-items:center;justify-content:center;gap:8px;font-weight:600;line-height:1.1" ${report.status !== 'received' ? 'disabled style="opacity:0.5;cursor:not-allowed"' : ''}>${i18next.t('validation.popupConfirm') || 'Confirmer'}</button>
          </div>
        </div>
      `;

      const marker = L.marker([lat, lon], {
        icon: L.icon({
          iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
          shadowUrl: markerShadow,
          iconSize: [25, 41],
          iconAnchor: [12, 41]
        })
      }).bindPopup(popupHtml, { maxWidth: 320, keepInView: true });

      // Attach handler for 'Voir photos' button inside popup
      marker.on('popupopen', (e) => {
        try {
          const popupEl = e.popup.getElement();
          if (!popupEl) return;
          const btn = popupEl.querySelector('.nearby-view-photos-btn');
          if (btn) {
            btn.replaceWith(btn.cloneNode(true));
            const newBtn = e.popup.getElement().querySelector('.nearby-view-photos-btn');
            if (newBtn) newBtn.addEventListener('click', () => this.showPhotosModal(report));
          }
        } catch (ex) {
          console.warn('[Nearby] popupopen handler error', ex);
        }
      });

      this._reportLayerGroup.addLayer(marker);
      latlngs.push([lat, lon]);
    });

    // Fit map to markers if any
    if (latlngs.length === 1) {
      this.map.setView(latlngs[0], 14);
    } else if (latlngs.length > 1) {
      try { this.map.fitBounds(latlngs, { padding: [40, 40] }); } catch (e) { console.warn('[Nearby] fitBounds failed', e); }
    }
  }

  // Photos modal for nearby reports
  async showPhotosModal(report) {
    const t = i18next.t.bind(i18next);
    
    // Fetch detailed report data including confirmations
    let detailedReport = report;
    try {
      const response = await apiService.reports.getById(report.case_id || report.id);
      console.log('[NearbyReports] API response:', response);
      console.log('[NearbyReports] Response keys:', response ? Object.keys(response) : 'null');
      console.log('[NearbyReports] Response.data:', response?.data);
      console.log('[NearbyReports] Response structure check:', {
        hasOriginalReport: !!response?.original_report,
        hasConfirmations: !!response?.confirmations,
        hasData: !!response?.data,
        hasCitizenConfirmations: !!response?.citizen_confirmations,
        hasCrowdValidations: !!response?.crowd_validations
      });
      
      // Handle different response structures
      const actualData = response?.data ?? response;
      if (actualData && actualData.original_report) {
        detailedReport = { ...report, ...actualData.original_report };
        if (actualData.confirmations) {
          detailedReport.citizen_confirmations = actualData.confirmations;
          console.log('[NearbyReports] Mapped confirmations from actualData:', actualData.confirmations);
        }
      } else if (actualData) {
        // Response is the report itself
        detailedReport = { ...report, ...actualData };
        // Check for confirmations in various possible field names
        if (actualData.confirmations) {
          detailedReport.citizen_confirmations = actualData.confirmations;
        } else if (actualData.citizen_confirmations) {
          detailedReport.citizen_confirmations = actualData.citizen_confirmations;
        } else if (actualData.crowd_validations) {
          detailedReport.citizen_confirmations = actualData.crowd_validations;
        }
        console.log('[NearbyReports] Using direct response as report');
      }
      console.log('[NearbyReports] Detailed report:', detailedReport);
      console.log('[NearbyReports] Confirmations field:', detailedReport.citizen_confirmations);
      console.log('[NearbyReports] Photos array:', detailedReport.photos);
      console.log('[NearbyReports] Photos with type validation:', detailedReport.photos?.filter(p => p.type === 'validation'));
    } catch (err) {
      console.warn('Failed to fetch detailed report data, using cached data', err);
    }
    
    const existing = document.getElementById('nearby-photos-modal');
    if (existing) existing.remove();
    const modal = document.createElement('div');
    modal.id = 'nearby-photos-modal';
    modal.className = 'fixed inset-0 bg-black/40 flex items-center justify-center';
    modal.style.zIndex = '22000';

    const content = document.createElement('div');
    content.style.width = 'min(980px, 96%)';
    content.style.maxHeight = '88%';
    content.style.overflow = 'auto';
    content.style.background = '#fff';
    content.style.borderRadius = '8px';
    content.style.padding = '16px';
    content.style.boxSizing = 'border-box';

    const header = document.createElement('div');
    header.style.display = 'flex';
    header.style.justifyContent = 'space-between';
    header.style.alignItems = 'center';
    header.innerHTML = `
      <div style="flex:1;min-width:0">
        <h3 style="margin:0;font-size:18px;line-height:1.2;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;">${(report.title || '').replace(/</g,'&lt;')}</h3>
        <p style="margin:6px 0 0;color:#666;font-size:13px;overflow:hidden;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;">${(report.description || '').replace(/</g,'&lt;')}</p>
      </div>
    `;
    const closeBtn = document.createElement('button');
    closeBtn.textContent = i18next.t('common.close') || 'Close';
    closeBtn.className = 'btn-secondary';
    closeBtn.addEventListener('click', () => modal.remove());
    header.appendChild(closeBtn);

    content.appendChild(header);

    // Helpers to resolve photo URLs
    const resolveSrc = (p) => {
      if (!p) return '';
      if (typeof p === 'string') return p;
      const src = p.url || p.path || p.filename || '';
      if (!src) return '';
      if (src.startsWith('http')) return src;
      const backendOrigin = (config.apiBaseUrl || '').replace(/\/api\/v1$/, '');
      return `${backendOrigin}${src.startsWith('/') ? '' : '/'}${src}`;
    };

    // Categorize and deduplicate photos across report and confirmations
    let originalPhotos, validationPhotos, resolutionPhotos;
    try {
      const { categorizeAndDedupPhotos } = await import('../../utils/photoUtils');
      const categorized = categorizeAndDedupPhotos(detailedReport, detailedReport.citizen_confirmations || []);
      originalPhotos = categorized.originalPhotos;
      validationPhotos = categorized.validationPhotos;
      resolutionPhotos = categorized.resolutionPhotos;
      console.log('[NearbyReports] Categorized photos (deduped):');
      console.log('  - Original:', originalPhotos.length, originalPhotos);
      console.log('  - Validation:', validationPhotos.length, validationPhotos);
      console.log('  - Resolution:', resolutionPhotos.length, resolutionPhotos);
    } catch (err) {
      console.error('[NearbyReports] Failed to load photoUtils:', err);
      originalPhotos = (detailedReport.photos || []).filter(p => !p.type || p.type === 'report').map(photo => ({
        ...photo,
        metadata: {
          author: detailedReport.reporter?.name || 'Anonymous',
          comment: detailedReport.description || '',
          created_at: detailedReport.created_at,
          action_id: 'original'
        }
      }));
      validationPhotos = [];
      (detailedReport.citizen_confirmations || []).forEach(conf => {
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
      resolutionPhotos = (detailedReport.photos || []).filter(p => p.type === 'resolution').map(photo => ({
        ...photo,
        metadata: {
          author: detailedReport.reporter?.name || 'Anonymous',
          comment: photo.comment || '',
          created_at: photo.created_at || detailedReport.resolved_at,
          action_id: 'resolution'
        }
      }));
    }

    const section = (title, items, showMetadata = false) => {
      const wrap = document.createElement('div');
      wrap.style.marginTop = '12px';
      const h = document.createElement('h4');
      h.textContent = title;
      h.style.margin = '6px 0';
      h.style.fontSize = '14px';
      h.style.fontWeight = '600';
      wrap.appendChild(h);

      if (!items || items.length === 0) {
        const p = document.createElement('div');
        p.textContent = '—';
        p.style.color = '#666';
        wrap.appendChild(p);
        return wrap;
      }
      
      const grid = document.createElement('div');
      grid.style.display = 'grid';
      // smaller thumbnails when there are 1-2 images
      if (items.length === 1) {
        // make a single image noticeably larger (about the width of two thumbnails)
        grid.style.gridTemplateColumns = 'repeat(1, minmax(180px, 320px))';
      } else if (items.length <= 2) {
        grid.style.gridTemplateColumns = 'repeat(auto-fit, minmax(90px, 1fr))';
      } else {
        grid.style.gridTemplateColumns = 'repeat(auto-fit, minmax(100px, 1fr))';
      }
      grid.style.gap = '6px';

      items.forEach(it => {
        const src = resolveSrc(it);
        if (!src) return;
        
        const container = document.createElement('div');
        container.style.width = '100%';
        container.style.position = 'relative';
        
        // Photo container
        const photoContainer = document.createElement('div');
        // slightly larger square when there's only one image
        photoContainer.style.paddingTop = items.length === 1 ? '100%' : '100%';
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
          metadataDiv.style.padding = '6px';
          metadataDiv.style.background = '#f8f9fa';
          metadataDiv.style.borderRadius = '4px';
          metadataDiv.style.fontSize = '11px';
          metadataDiv.style.lineHeight = '1.3';
          metadataDiv.style.wordWrap = 'break-word';
          metadataDiv.style.overflowWrap = 'break-word';
          
          const authorSpan = document.createElement('div');
          authorSpan.style.fontWeight = '600';
          authorSpan.style.color = '#2563eb';
          authorSpan.style.wordWrap = 'break-word';
          authorSpan.style.overflowWrap = 'break-word';
          authorSpan.textContent = it.metadata.author;
          
          const dateSpan = document.createElement('div');
          dateSpan.style.color = '#666';
          dateSpan.style.marginTop = '2px';
          dateSpan.style.wordWrap = 'break-word';
          dateSpan.style.overflowWrap = 'break-word';
          // Parse date more robustly - handle both Date objects and ISO strings
          let dateText = 'Date unavailable';
          try {
            const dateValue = it.metadata.created_at;
            console.log('[NearbyReports] Parsing date:', dateValue, 'type:', typeof dateValue);
            if (dateValue) {
              // Handle ISO string format like "2026-01-10T14:22:08.397480Z"
              let date;
              if (typeof dateValue === 'string') {
                // Parse ISO string directly - JavaScript can handle the Z suffix
                date = new Date(dateValue);
                console.log('[NearbyReports] Parsed from string:', date, 'valid:', !isNaN(date.getTime()));
              } else if (dateValue instanceof Date) {
                date = dateValue;
                console.log('[NearbyReports] Already a Date object:', date);
              } else {
                date = new Date(dateValue);
                console.log('[NearbyReports] Parsed from unknown type:', date);
              }
              
              if (!isNaN(date.getTime())) {
                dateText = date.toLocaleString(i18next.language || 'fr', {
                  year: 'numeric',
                  month: '2-digit',
                  day: '2-digit',
                  hour: '2-digit',
                  minute: '2-digit'
                });
                console.log('[NearbyReports] Formatted date:', dateText);
              }
            }
          } catch (e) {
            console.error('[NearbyReports] Date parsing error:', e, 'for value:', it.metadata.created_at);
          }
          dateSpan.textContent = dateText;
          
          const commentDiv = document.createElement('div');
          commentDiv.style.marginTop = '2px';
          commentDiv.style.color = '#333';
          commentDiv.style.wordWrap = 'break-word';
          commentDiv.style.overflowWrap = 'break-word';
          commentDiv.style.whiteSpace = 'normal';
          const commentText = (it.metadata.comment || '').trim();
          const displayComment = commentText && !commentText.includes('=') ? commentText : '';
          if (displayComment) {
            commentDiv.textContent = displayComment;
          }
          
          metadataDiv.appendChild(authorSpan);
          metadataDiv.appendChild(dateSpan);
          if (displayComment) {
            metadataDiv.appendChild(commentDiv);
          }
          
          container.appendChild(metadataDiv);
        }
        
        grid.appendChild(container);
      });

      wrap.appendChild(grid);
      return wrap;
    };

    // Append categorized sections with clearer titles
    content.appendChild(section(i18next.t('photos.original') || 'Photos originales', originalPhotos, true));
    content.appendChild(section(i18next.t('photos.validation') || 'Photos de validation', validationPhotos, true));
    content.appendChild(section(i18next.t('photos.resolution') || 'Photos de résolution', resolutionPhotos, true));

    modal.appendChild(content);
    document.body.appendChild(modal);
  }

  // Fullscreen image viewer
  showImageViewer(src) {
    const existing = document.getElementById('nearby-image-viewer');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'nearby-image-viewer';
    overlay.className = 'fixed inset-0 bg-black/80 flex items-center justify-center';
    overlay.style.zIndex = '23000';
    overlay.style.cursor = 'zoom-out';

    const imgWrap = document.createElement('div');
    imgWrap.style.maxWidth = '96%';
    imgWrap.style.maxHeight = '96%';
    imgWrap.style.display = 'flex';
    imgWrap.style.alignItems = 'center';
    imgWrap.style.justifyContent = 'center';

    const img = document.createElement('img');
    img.src = src;
    img.style.maxWidth = '100%';
    img.style.maxHeight = '100%';
    img.style.objectFit = 'contain';

    imgWrap.appendChild(img);
    overlay.appendChild(imgWrap);

    const remove = () => { try { overlay.remove(); } catch (e) {} };
    overlay.addEventListener('click', remove);
    document.body.appendChild(overlay);
  }

  async openValidateModal(caseId) {
    const t = i18next.t.bind(i18next);
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black/40 flex items-center justify-center';
    modal.style.zIndex = '20000';
    modal.innerHTML = `
      <div class="bg-white rounded-lg p-6 w-[520px] max-w-full">
        <h3 class="text-lg font-semibold mb-2">${t('validation.validateReport')}</h3>
        <p class="text-sm text-neutral-gray-600 mb-4">${t('validation.validateHint')}</p>
        <div class="mb-3">
          <label class="block text-sm font-medium mb-1">${t('reports.photos')}</label>
          <input id="validatePhotosInput" type="file" accept="image/*" multiple />
        </div>
        <div class="mb-3">
          <label class="block text-sm font-medium mb-1">${t('validation.description')}</label>
          <textarea id="validateDescription" class="input-field w-full" rows="3"></textarea>
        </div>
        <div class="flex justify-end gap-3">
          <button id="validateCancel" class="btn-secondary">${t('common.cancel')}</button>
          <button id="validateSubmit" class="btn-primary">${t('validation.validate')}</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    const cleanup = () => { try { modal.remove(); } catch (e) {} };
    document.getElementById('validateCancel').addEventListener('click', cleanup);

    const toBase64 = (file) => new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

      document.getElementById('validateSubmit').addEventListener('click', async () => {
      const files = Array.from(document.getElementById('validatePhotosInput').files || []);
      if (!files.length) {
        showToast(t('validation.errors.photosRequired'), 'error');
        return;
      }
      showLoading();
      try {
        const photos = await Promise.all(files.map(async (f) => ({ data: await toBase64(f), filename: f.name })));
        const payload = { photos, description: document.getElementById('validateDescription').value || null };
        const res = await apiService.reports.confirm(caseId, payload);
        showToast(t('validation.success.confirmed'), 'success');
        cleanup();
        await this.loadReports();
      } catch (err) {
        console.error('Validation failed', err);
        const errorMessage = err?.response?.data?.message || err?.message || '';
        if (errorMessage.includes('cannot validate your own reports') || errorMessage.includes('cannot validate their own reports')) {
          showToast(t('validation.errors.selfValidation'), 'error');
        } else {
          showToast(t('validation.errors.submitFailed'), 'error');
        }
      } finally {
        hideLoading();
      }
    });
  }

  destroy() {
    if (this.map) {
      this.map.remove();
      this.map = null;
    }
    delete window.openValidateModal;
  }
}

export default NearbyReports;
