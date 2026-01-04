/**
 * Nearby Reports / Validation Interface
 * Show unvalidated incidents near user's location for community validation
 */

import i18next from 'i18next';
import L from 'leaflet';
import apiService from '../../services/api';
import { StatusBadge } from '../../components/StatusBadge';
import { formatDate, getRelativeTime } from '../../utils/dateFormatter';
import { showToast } from '../../utils/toast';
import { showLoading, hideLoading } from '../../utils/loading';
import { router } from '../../router/index';
import { config } from '../../config/index.js';

export class NearbyReports {
  constructor() {
    this.reports = [];
    this.map = null;
    this._reportLayerGroup = null;
    this.categoriesMap = {};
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
            <div>
              <button id="nearby-back-btn" class="btn-secondary">◀ ${t('common.back')}</button>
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

    // Event listeners
    // (Removed distance selector and detect button listeners)

    // Initialize map
    this.initMap();

    // Load categories (for friendly labels) then reports (show pins like landing heatmap)
    await this.loadCategories();
    await this.loadReports();
    // Expose modal openers for report cards
    window.openValidateModal = (caseId) => this.openValidateModal(caseId);
    window.openResolveModal = (caseId) => this.openResolveModal(caseId);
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

      // Only include statuses relevant for citizen validation
      const allowedStatuses = ['received', 'validated', 'assigned', 'in_progress'];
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
              <button onclick="window.openValidateModal('${report.case_id || report.id}')" class="btn-primary text-sm" style="flex:1;min-width:0;padding:10px 12px;height:44px;border-radius:10px;display:flex;align-items:center;justify-content:center;line-height:1.1;font-weight:600;text-align:center;white-space:normal;">${t('validation.popupConfirm')}</button>
              <button onclick="window.openResolveModal('${report.case_id || report.id}')" class="btn-secondary text-sm" style="flex:1;min-width:0;padding:10px 12px;height:44px;border-radius:10px;display:flex;align-items:center;justify-content:center;line-height:1.1;font-weight:600;text-align:center;white-space:normal;">${t('validation.popupPropose')}</button>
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
            <button onclick="window.openValidateModal('${report.case_id || report.id}')" class="btn-primary text-sm" style="flex:1;min-width:0;padding:10px 12px;height:44px;border-radius:10px;display:flex;align-items:center;justify-content:center;gap:8px;font-weight:600;line-height:1.1">${i18next.t('validation.popupConfirm') || 'Confirmer'}</button>
            <button onclick="window.openResolveModal('${report.case_id || report.id}')" class="btn-secondary text-sm" style="flex:1;min-width:0;padding:10px 12px;height:44px;border-radius:10px;display:flex;align-items:center;justify-content:center;gap:8px;font-weight:600;line-height:1.1">${i18next.t('validation.popupPropose') || 'Proposer'}</button>
          </div>
        </div>
      `;

      const marker = L.marker([lat, lon], {
        icon: L.icon({
          iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
          shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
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
  showPhotosModal(report) {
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

    // Categorize photos
    const originalPhotos = (report.photos || []).filter(p => !p.type || p.type === 'report');
    // validations: from citizen_confirmations proof_photos
    const validationPhotos = [];
    (report.citizen_confirmations || []).forEach(conf => {
      (conf.proof_photos || []).forEach(pp => validationPhotos.push(pp));
    });
    // resolutions: from resolution_submissions photos
    const resolutionPhotos = [];
    (report.resolution_submissions || []).forEach(res => {
      (res.photos || []).forEach(p => resolutionPhotos.push(p));
    });

    const section = (title, items) => {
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
        // slightly larger square when there's only one image
        container.style.paddingTop = items.length === 1 ? '100%' : '100%';
        container.style.position = 'relative';
        container.style.overflow = 'hidden';
        container.style.borderRadius = '6px';
        container.style.background = '#f5f5f5';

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
        container.appendChild(img);
        grid.appendChild(container);
      });

      wrap.appendChild(grid);
      return wrap;
    };

    // Append categorized sections with clearer titles
    content.appendChild(section(i18next.t('photos.original') || 'Photos originales', originalPhotos));
    content.appendChild(section(i18next.t('photos.validation') || 'Photos de validation', validationPhotos));
    content.appendChild(section(i18next.t('photos.resolution') || 'Photos de résolution', resolutionPhotos));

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
      reader.onload = () => resolve(reader.result);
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
        showToast(t('validation.errors.submitFailed'), 'error');
      } finally {
        hideLoading();
      }
    });
  }

  async openResolveModal(caseId) {
    const t = i18next.t.bind(i18next);
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black/40 flex items-center justify-center';
    modal.style.zIndex = '20000';
    modal.innerHTML = `
      <div class="bg-white rounded-lg p-6 w-[520px] max-w-full">
        <h3 class="text-lg font-semibold mb-2">${t('validation.proposeResolution')}</h3>
        <p class="text-sm text-neutral-gray-600 mb-4">${t('validation.proposeResolutionHint')}</p>
        <div class="mb-3">
          <label class="block text-sm font-medium mb-1">${t('reports.photos')}</label>
          <input id="resolvePhotosInput" type="file" accept="image/*" multiple />
        </div>
        <div class="mb-3">
          <label class="block text-sm font-medium mb-1">${t('validation.comment')}</label>
          <textarea id="resolveComment" class="input-field w-full" rows="4"></textarea>
        </div>
        <div class="flex justify-end gap-3">
          <button id="resolveCancel" class="btn-secondary">${t('common.cancel')}</button>
          <button id="resolveSubmit" class="btn-primary">${t('validation.submitResolution')}</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
    const cleanup = () => { try { modal.remove(); } catch (e) {} };
    document.getElementById('resolveCancel').addEventListener('click', cleanup);

    const toBase64 = (file) => new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

    document.getElementById('resolveSubmit').addEventListener('click', async () => {
      const files = Array.from(document.getElementById('resolvePhotosInput').files || []);
      const comment = document.getElementById('resolveComment').value || '';
      if (!files.length) {
        showToast(t('validation.errors.photosRequired'), 'error');
        return;
      }
      if (!comment.trim()) {
        showToast(t('validation.errors.commentRequired'), 'error');
        return;
      }
      showLoading();
      try {
        const photos = await Promise.all(files.map(async (f) => ({ data: await toBase64(f), filename: f.name })));
        const payload = { photos, comment };
        const res = await apiService.reports.resolve(caseId, payload);
        showToast(t('validation.success.resolved'), 'success');
        cleanup();
        await this.loadReports();
      } catch (err) {
        console.error('Resolution submit failed', err);
        showToast(t('validation.errors.submitFailed'), 'error');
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
    delete window.openResolveModal;
  }
}

export default NearbyReports;
