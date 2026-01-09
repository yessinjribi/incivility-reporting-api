/**
 * Incident Heatmap
 * Full-screen map showing all public incidents with clustering and filters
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
import { showToast } from '../../utils/toast';
import { showLoading, hideLoading } from '../../utils/loading';
import { config } from '../../config/index.js';

export class IncidentHeatmap {
  constructor() {
    this.map = null;
    this.reports = [];
    this.markers = [];
    this.filters = {
      status: 'all',
      category: 'all',
      severity: 'all'
    };
    this.categories = [];
    this.municipalities = [];
  }

  async render() {
    const t = i18next.t.bind(i18next);

    // helper to normalize strings for robust matching (remove accents, lowercase)
    window.normalizeString = function (s) {
      if (!s && s !== 0) return '';
      try {
        return s.toString().normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim().replace(/^gouvernorat\s+de\s+/i, '').replace(/^gouvernorat\s+/i, '').replace(/^governorate\s+/i, '');
      } catch (e) {
        return s.toString().toLowerCase().trim();
      }
    };

    return `
      <div class="fixed inset-0 bg-light-gray">
        <!-- Header Bar -->
        <div class="bg-white shadow-sm px-4 py-3 flex items-center justify-between">
          <div class="flex items-center gap-4">
            <button onclick="history.back()" class="text-primary-blue hover:text-blue-700">
              ← ${t('common.back')}
            </button>
            <h1 class="text-xl font-bold text-dark-gray">${t('heatmap.title')}</h1>
          </div>
          <button id="toggleFiltersBtn" class="btn-secondary text-sm">
            🔍 ${t('heatmap.filters')}
          </button>
        </div>

        <!-- Main Content -->
        <div class="relative h-[calc(100vh-60px)]">
          <!-- Map -->
          <div id="heatmapContainer" class="w-full h-full"></div>

          <!-- Filters Sidebar -->
          <div id="filtersSidebar" class="hidden absolute top-4 right-4 bg-white rounded-lg shadow-lg p-6 w-80 max-h-[calc(100vh-100px)] overflow-y-auto" style="z-index:12000;">
            <h3 class="font-semibold text-dark-gray mb-4">${t('heatmap.filtersTitle')}</h3>

            <!-- Governorate Filter -->
            <div class="mb-4">
              <label class="block text-sm font-medium text-dark-gray mb-2">${t('heatmap.governorate')}</label>
              <select id="governorateFilter" class="input-field">
                <option value="all">${t('heatmap.allGovernorates') || t('common.all') || 'All'}</option>
              </select>
            </div>

            <!-- Municipality Filter -->
            <div class="mb-4">
              <label class="block text-sm font-medium text-dark-gray mb-2">${t('heatmap.municipality')}</label>
              <select id="municipalityFilter" class="input-field">
                <option value="all">${t('heatmap.allMunicipalities') || t('common.all') || 'All'}</option>
              </select>
            </div>

            <!-- Status Filter (single-select populated from backend) -->
            <div class="mb-4">
              <label class="block text-sm font-medium text-dark-gray mb-2">${t('heatmap.status')}</label>
              <select id="statusFilter" class="input-field">
                <option value="all">${t('heatmap.allStatuses') || 'Tous'}</option>
              </select>
            </div>

            <!-- Category Filter -->
            <div class="mb-4">
              <label class="block text-sm font-medium text-dark-gray mb-2">${t('heatmap.category')}</label>
              <select id="categoryFilter" class="input-field">
                <option value="all">${t('heatmap.allCategories')}</option>
              </select>
            </div>

            <!-- Apply + Reset Buttons -->
            <div class="flex gap-3">
              <button id="applyFiltersBtn" class="btn-primary flex-1">
                ${t('common.filter')}
              </button>
              <button id="resetFiltersBtn" class="btn-secondary">
                ${t('heatmap.reset') || 'Réinitialiser'}
              </button>
            </div>

            <!-- Stats -->
            <div class="mt-6 pt-6 border-t border-neutral-gray-200">
              <div class="text-sm text-neutral-gray-600 space-y-2">
                <div class="flex justify-between">
                  <span>${t('heatmap.totalReports')}</span>
                  <span id="totalReports" class="font-medium text-dark-gray">0</span>
                </div>
                <div class="flex justify-between">
                  <span>${t('heatmap.visible')}</span>
                  <span id="visibleReports" class="font-medium text-dark-gray">0</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Legend removed as requested -->
        </div>
      </div>
    `;
  }

  async init() {
    const app = document.getElementById('app');
    app.innerHTML = await this.render();

    // Event listeners
    const toggleBtn = document.getElementById('toggleFiltersBtn');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', (e) => {
        console.log('[Heatmap] toggleFiltersBtn clicked');
        const sidebar = document.getElementById('filtersSidebar');
        if (!sidebar) {
          console.warn('[Heatmap] filtersSidebar element not found');
          return;
        }
        // Robust show/hide: ensure z-index and display are set so sidebar appears above map
        const isHidden = sidebar.classList.contains('hidden') || window.getComputedStyle(sidebar).display === 'none';
        if (isHidden) {
          sidebar.classList.remove('hidden');
          sidebar.style.display = 'block';
          sidebar.style.zIndex = '12000';
          toggleBtn.setAttribute('aria-expanded', 'true');
          console.log('[Heatmap] filtersSidebar shown');
        } else {
          sidebar.classList.add('hidden');
          sidebar.style.display = '';
          toggleBtn.setAttribute('aria-expanded', 'false');
          console.log('[Heatmap] filtersSidebar hidden');
          // Ensure map resizes after sidebar hide/show
          try { if (this.map) this.map.invalidateSize(); } catch (e) { console.warn('[Heatmap] invalidateSize failed', e); }
        }
      });
    } else {
      console.warn('[Heatmap] toggleFiltersBtn not found in DOM');
    }

    document.getElementById('applyFiltersBtn')?.addEventListener('click', () => {
      this.applyFilters();
    });
    document.getElementById('resetFiltersBtn')?.addEventListener('click', () => {
      this.resetFilters();
    });

    // Initialize map
    this.initMap();

    // Load data
    await this.loadCategories();
    await this.loadMunicipalities();
    await this.loadStatuses();
    await this.loadReports();
  }

  async loadMunicipalities() {
    try {
      const t = i18next.t.bind(i18next);
      // Attempt to fetch municipalities from API (public endpoint under reports)
      const res = await apiService.reports.getPublicMunicipalities();
      const payload = res?.data ?? res;
      const municipalities = Array.isArray(payload) ? payload : (payload?.municipalities || []);
      // keep copy for repopulation
      this.municipalities = municipalities;

      // Populate governorate select with unique governorates (localized)
      const govMap = new Map();
      const lang = (i18next.language || 'fr').split('-')[0];
      municipalities.forEach(m => {
        // choose governorate field variants
        const gov_fr = m.governorate_fr || null;
        const gov_en = m.governorate_en || m.governorate || null;
        const gov_ar = m.governorate_ar || null;
        let display = gov_fr || gov_en || gov_ar || '';
        if (lang === 'en' && gov_en) display = gov_en;
        else if (lang === 'ar' && gov_ar) display = gov_ar;
        else if (lang === 'fr' && gov_fr) display = gov_fr;
        const norm = (window.normalizeString && typeof window.normalizeString === 'function') ? window.normalizeString(display) : (display || '').toString().toLowerCase().trim();
        if (display) govMap.set(norm, display);
      });

      const governorateFilter = document.getElementById('governorateFilter');
      const municipalityFilter = document.getElementById('municipalityFilter');
      if (governorateFilter) {
        Array.from(governorateFilter.querySelectorAll('option')).forEach(o => { if (o.value !== 'all') o.remove(); });
        govMap.forEach((display, norm) => {
          const opt = document.createElement('option');
          opt.value = norm;
          opt.textContent = display;
          governorateFilter.appendChild(opt);
        });
      }

      if (municipalityFilter) {
        Array.from(municipalityFilter.querySelectorAll('option')).forEach(o => { if (o.value !== 'all') o.remove(); });
        municipalities.forEach(m => {
          const opt = document.createElement('option');
          const name_fr = m.name_fr || m.name || null;
          const name_en = m.name_en || m.name || null;
          const name_ar = m.name_ar || null;
          let display = name_fr || name_en || name_ar || '';
          if (lang === 'en' && name_en) display = name_en;
          else if (lang === 'ar' && name_ar) display = name_ar;
          else if (lang === 'fr' && name_fr) display = name_fr;
          const norm = (window.normalizeString && typeof window.normalizeString === 'function') ? window.normalizeString(display) : (display || '').toString().toLowerCase().trim();
          opt.value = norm;
          opt.textContent = display;
          municipalityFilter.appendChild(opt);
        });
      }

      if (municipalityFilter) {
        // reset - populate from stored municipalities (localized)
        municipalityFilter.innerHTML = '<option value="all">' + (t('heatmap.allMunicipalities') || t('common.all') || 'All') + '</option>';
        const lang = (i18next.language || 'fr').split('-')[0];
        this.municipalities.forEach(m => {
          const name_fr = m.name_fr || m.name || null;
          const name_en = m.name_en || m.name || null;
          const name_ar = m.name_ar || null;
          let display = name_fr || name_en || name_ar || m.display_name || m.id;
          if (lang === 'en' && name_en) display = name_en;
          else if (lang === 'ar' && name_ar) display = name_ar;
          else if (lang === 'fr' && name_fr) display = name_fr;
          const opt = document.createElement('option');
          const norm = (window.normalizeString && typeof window.normalizeString === 'function') ? window.normalizeString(display) : (display || '').toString().toLowerCase().trim();
          opt.value = norm;
          opt.textContent = display;
          municipalityFilter.appendChild(opt);
        });
      }

      // Wire governorate change to filter municipality list (no auto-zoom)
      governorateFilter?.addEventListener('change', (e) => {
        const selected = e.target.value;
        // repopulate municipalities based on governorate selection; if 'all' show all
        municipalityFilter.innerHTML = '<option value="all">Toutes</option>';
        this.municipalities.filter(m => {
          const gov = m.governorate_fr || m.governorate || m.governorate_en || '';
          return selected === 'all' ? true : (gov && ((window.normalizeString && typeof window.normalizeString === 'function') ? window.normalizeString(gov) : gov.toString().toLowerCase().trim()) === selected);
        }).forEach(m => {
          const name = m.name_fr || m.name || m.name_en || m.display_name || m.id;
          const opt = document.createElement('option');
          const norm = (window.normalizeString && typeof window.normalizeString === 'function') ? window.normalizeString(name) : name.toString().toLowerCase().trim();
          opt.value = norm;
          opt.textContent = name;
          municipalityFilter.appendChild(opt);
        });
      });

      // Municipality change only updates selection; actual zoom happens when user clicks 'Filtrer'
      municipalityFilter?.addEventListener('change', () => {});
    } catch (e) {
      console.warn('Failed to load municipalities', e);
    }
  }

  initMap() {
    // Initialize map immediately so markers can be rendered without racing
    console.log('[Heatmap] initMap: creating map instance');
    this.map = L.map('heatmapContainer').setView([36.8065, 10.1815], 8);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(this.map);
    console.log('[Heatmap] initMap: tileLayer added, map ready', this.map ? true : false);
  }

  async loadCategories() {
    try {
      const response = await apiService.categories.getAll();
      const payload = response?.data;
      this.categories = Array.isArray(payload) ? payload : (payload?.categories || []);

      const categoryFilter = document.getElementById('categoryFilter');
      if (categoryFilter) {
        const lang = (i18next.language || 'fr').split('-')[0];
        this.categories.forEach((cat) => {
          const value = cat.key || cat.id;
          if (!value) {
            return;
          }
          const option = document.createElement('option');
          const norm = (window.normalizeString && typeof window.normalizeString === 'function') ? window.normalizeString(value) : value.toString().toLowerCase().trim();
          option.value = norm;
          const name_fr = cat.name_fr || cat.name || null;
          const name_en = cat.name_en || cat.name || null;
          const name_ar = cat.name_ar || null;
          let display = name_fr || name_en || name_ar || value;
          if (lang === 'en' && name_en) display = name_en;
          else if (lang === 'ar' && name_ar) display = name_ar;
          else if (lang === 'fr' && name_fr) display = name_fr;
          option.textContent = display;
          categoryFilter.appendChild(option);
        });
      }
    } catch (error) {
      console.error('Failed to load categories:', error);
    }
  }

  async loadStatuses() {
    try {
      const res = await apiService.reports.getPublicStatuses();
      const payload = res?.data ?? res;
      const statuses = Array.isArray(payload) ? payload : (payload?.statuses || []);
      const statusFilter = document.getElementById('statusFilter');
      if (statusFilter) {
        // Clear existing except 'all'
        Array.from(statusFilter.querySelectorAll('option')).forEach(o => { if (o.value !== 'all') o.remove(); });
        const lang = (i18next.language || 'fr').substring(0,2);
        statuses.forEach(s => {
          const opt = document.createElement('option');
          opt.value = s.key || s;
          // pick label based on current language, fallback to key
          opt.textContent = s[`label_${lang}`] || s.label || s.key || s;
          statusFilter.appendChild(opt);
        });
      }
    } catch (err) {
      console.warn('[Heatmap] failed to load statuses', err);
    }
  }

  async loadReports() {
    showLoading();

    try {
      console.log('[Heatmap] calling apiService.reports.getAll()...');
      const response = await apiService.reports.getAll();
      console.log('[Heatmap] response object:', response);
      console.log('[Heatmap] response.data type:', typeof response?.data, 'isArray:', Array.isArray(response?.data));
      
      const payload = response?.data ?? response;
      console.log('[Heatmap] payload type:', typeof payload, 'isArray:', Array.isArray(payload));
      console.log('[Heatmap] payload keys:', Object.keys(payload || {}));
      
      // Check if payload is an array or has a reports property
      if (Array.isArray(payload)) {
        console.log('[Heatmap] payload IS an array, using directly');
        this.reports = payload;
      } else if (payload.reports && Array.isArray(payload.reports)) {
        console.log('[Heatmap] payload.reports exists and is array');
        this.reports = payload.reports;
      } else {
        console.log('[Heatmap] payload structure unexpected, defaulting to empty array');
        this.reports = [];
      }
      
      console.log('[Heatmap] this.reports length:', this.reports.length);
      if (this.reports && this.reports.length > 0) {
        console.log('[Heatmap] FIRST REPORT:', JSON.stringify(this.reports[0], null, 2));
      }

      this.updateStats();
      this.renderMarkers();
    } catch (error) {
      console.error('Failed to load reports:', error);
      showToast(i18next.t('heatmap.errors.loadFailed'), 'error');
    } finally {
      hideLoading();
    }
  }

  applyFilters() {
    console.log('[Heatmap] applyFilters invoked');
    console.log('[Heatmap] current filters before apply:', JSON.stringify(this.filters));
    // Read status (single-select)
    const statusSelect = document.getElementById('statusFilter');
    if (statusSelect) {
      const selected = statusSelect.value || 'all';
      this.filters.status = selected || 'all';
    } else {
      this.filters.status = 'all';
    }
    this.filters.category = document.getElementById('categoryFilter')?.value || 'all';
    this.filters.governorate = document.getElementById('governorateFilter')?.value || 'all';
    this.filters.municipality = document.getElementById('municipalityFilter')?.value || 'all';
    console.log('[Heatmap] filters selected:', {
      status: this.filters.status,
      category: this.filters.category,
      governorate: this.filters.governorate,
      municipality: this.filters.municipality
    });

    try {
      this.renderMarkers();
    } catch (e) {
      console.error('[Heatmap] renderMarkers failed in applyFilters', e);
      showToast('Erreur lors de l\'application des filtres', 'error');
    }

    // Close sidebar after applying filters
    document.getElementById('filtersSidebar')?.classList.add('hidden');
  }

  resetFilters() {
    try {
      const governorateFilter = document.getElementById('governorateFilter');
      const municipalityFilter = document.getElementById('municipalityFilter');
      const statusFilter = document.getElementById('statusFilter');
      const categoryFilter = document.getElementById('categoryFilter');

      if (governorateFilter) governorateFilter.value = 'all';
      if (municipalityFilter) {
        // repopulate with full list
        municipalityFilter.innerHTML = '<option value="all">Toutes</option>';
        (this.municipalities || []).forEach(m => {
          const opt = document.createElement('option');
          opt.value = m.name_fr || m.name || m.name_en || m.display_name || m.id;
          opt.textContent = m.name_fr || m.name || m.name_en || m.display_name || opt.value;
          municipalityFilter.appendChild(opt);
        });
        municipalityFilter.value = 'all';
      }
      if (statusFilter) statusFilter.value = 'all';
      if (categoryFilter) categoryFilter.value = 'all';

      // Re-render markers with default filters
      this.filters = { status: 'all', category: 'all', severity: 'all' };
      this.renderMarkers();
      document.getElementById('filtersSidebar')?.classList.add('hidden');
    } catch (e) {
      console.warn('[Heatmap] resetFilters failed', e);
    }
  }

  getFilteredReports() {
    const normalize = (s) => {
      if (typeof window !== 'undefined' && typeof window.normalizeString === 'function') {
        try { return window.normalizeString(s); } catch (e) { /* fallthrough */ }
      }
      if (!s && s !== 0) return '';
      try {
        return s.toString().normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim().replace(/^gouvernorat\s+de\s+/i, '').replace(/^gouvernorat\s+/i, '').replace(/^governorate\s+/i, '');
      } catch (e) {
        return s.toString().toLowerCase().trim();
      }
    };

    console.log('[Heatmap] getFilteredReports: active filters:', JSON.stringify(this.filters));
    let matchCount = 0;
    const filtered = this.reports.filter((report, idx) => {
      // Log first report structure to see actual field names
      if (idx === 0) {
        console.log('[Heatmap] FIRST REPORT STRUCTURE:', JSON.stringify({
          id: report.id,
          status: report.status,
          category: report.category,
          category_key: report.category_key,
          category_id: report.category_id,
          category_name: report.category_name,
          governorate: report.governorate,
          governorate_name: report.governorate_name,
          municipality_governorate: report.municipality_governorate,
          municipality: report.municipality,
          municipality_name: report.municipality_name,
          municipality_display: report.municipality_display,
          availableFields: Object.keys(report)
        }, null, 2));
      }

      // Status (allow string or array or 'all')
      if (this.filters.status && this.filters.status !== 'all') {
        if (Array.isArray(this.filters.status)) {
          if (!this.filters.status.includes(report.status)) return false;
        } else {
          const reportStatus = (report.status || '').toString();
          const filterStatus = this.filters.status.toString();
          if (idx < 2) console.log(`[Heatmap] status compare: report="${reportStatus}" filter="${filterStatus}" match=${reportStatus === filterStatus}`);
          if (reportStatus !== filterStatus) return false;
        }
      }

      // Category
      if (this.filters.category && this.filters.category !== 'all') {
        // report.category may be a key string or an object
        let cat = '';
        if (typeof report.category === 'string') cat = report.category;
        else if (report.category && typeof report.category === 'object') cat = report.category.key || report.category.id || report.category.name || '';
        else cat = report.category_key || report.category_id || report.category_name || '';
        const normCat = normalize(cat);
        const normFilter = normalize(this.filters.category);
        if (idx < 2) console.log(`[Heatmap] category compare: cat="${cat}" normCat="${normCat}" filter="${this.filters.category}" normFilter="${normFilter}" match=${normCat === normFilter}`);
        if (normCat !== normFilter) return false;
      }

      // Governorate
      if (this.filters.governorate && this.filters.governorate !== 'all') {
        const gov = report.municipality_governorate || report.governorate || report.governorate_name || '';
        const normGov = normalize(gov);
        const normFilter = normalize(this.filters.governorate);
        if (idx < 2) console.log(`[Heatmap] governorate compare: gov="${gov}" normGov="${normGov}" filter="${this.filters.governorate}" normFilter="${normFilter}" match=${normGov === normFilter}`);
        if (!gov || normGov !== normFilter) return false;
      }

      // Municipality
      if (this.filters.municipality && this.filters.municipality !== 'all') {
        const mun = report.municipality || report.municipality_name || report.municipality_display || '';
        const normMun = normalize(mun);
        const normFilter = normalize(this.filters.municipality);
        if (idx < 2) console.log(`[Heatmap] municipality compare: mun="${mun}" normMun="${normMun}" filter="${this.filters.municipality}" normFilter="${normFilter}" match=${normMun === normFilter}`);
        if (!mun || normMun !== normFilter) return false;
      }

      matchCount++;
      return true;
    });
    console.log('[Heatmap] getFilteredReports: matched', matchCount, 'of', this.reports.length);
    return filtered;
  }

  renderMarkers() {
    if (!this.map) {
      console.warn('[Heatmap] renderMarkers called but map is not initialized');
      return;
    }

    const t = i18next.t.bind(i18next);

    console.log('[Heatmap] rendering markers start');
    // Clear existing markers safely
    try {
      this.markers.forEach(marker => { try { this.map.removeLayer(marker); } catch (e) {} });
    } catch (err) {
      console.warn('[Heatmap] error clearing markers', err);
    }
    this.markers = [];

    const filtered = this.getFilteredReports();
    console.log('[Heatmap] rendering markers: filtered count =', filtered.length);

    filtered.forEach((report, idx) => {
      try {
        const lat = Number(report.latitude);
        const lng = Number(report.longitude);
        console.log('[Heatmap] report', idx, 'coords:', lat, lng, 'id:', report.id || report.case_id);

        if (!isFinite(lat) || !isFinite(lng)) {
          console.warn('[Heatmap] skipping report missing/invalid coords', report.id || report.case_id || report);
          return;
        }

        const marker = L.marker([lat, lng], {
          title: report.title || (report.case_id || report.id)
        }).addTo(this.map);

        marker.bindPopup(this.createPopupContent(report), { maxWidth: 320, keepInView: true });

        // Attach popupopen handler to wire the 'View pics' button inside the popup
        marker.on('popupopen', (e) => {
          try {
            const popupEl = e.popup.getElement();
            if (!popupEl) return;

            // Photos button
            const photosBtn = popupEl.querySelector('.heatmap-view-photos-btn');
            if (photosBtn) {
              photosBtn.replaceWith(photosBtn.cloneNode(true));
              const newPhotosBtn = e.popup.getElement().querySelector('.heatmap-view-photos-btn');
              if (newPhotosBtn) newPhotosBtn.addEventListener('click', () => this.showPhotosModal(report));
            }

            // Validate button
            const validateBtn = popupEl.querySelector('.heatmap-validate-btn');
            if (validateBtn) {
              validateBtn.replaceWith(validateBtn.cloneNode(true));
              const newValidateBtn = e.popup.getElement().querySelector('.heatmap-validate-btn');
              if (newValidateBtn) newValidateBtn.addEventListener('click', () => {
                if (window.openValidateModal && typeof window.openValidateModal === 'function') {
                  window.openValidateModal(report.case_id || report.id);
                } else {
                  showToast(t('validation.validateNearby') || 'Comment nearby reports', 'info');
                }
              });
            }

            // Resolve button
            const resolveBtn = popupEl.querySelector('.heatmap-resolve-btn');
            if (resolveBtn) {
              resolveBtn.replaceWith(resolveBtn.cloneNode(true));
              const newResolveBtn = e.popup.getElement().querySelector('.heatmap-resolve-btn');
              if (newResolveBtn) newResolveBtn.addEventListener('click', () => {
                if (window.openResolveModal && typeof window.openResolveModal === 'function') {
                  window.openResolveModal(report.case_id || report.id);
                } else {
                  showToast(t('validation.proposeResolution') || 'Comment on resolution', 'info');
                }
              });
            }
          } catch (ex) {
            console.warn('[Heatmap] popupopen handler error', ex);
          }
        });

        this.markers.push(marker);
      } catch (e) {
        console.warn('[Heatmap] Skipping report with invalid coords or error', report, e);
      }
    });

    try {
      this.updateStats();
    } catch (e) {
      console.warn('[Heatmap] updateStats failed', e);
    }
    console.log('[Heatmap] rendering markers end');
  }

  
  // Photos modal for heatmap
  showPhotosModal(report) {
    // Remove existing modal if present
    const existing = document.getElementById('heatmap-photos-modal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = 'heatmap-photos-modal';
    modal.style.position = 'fixed';
    modal.style.inset = '0';
    modal.style.background = 'rgba(0,0,0,0.6)';
    modal.style.display = 'flex';
    modal.style.alignItems = 'center';
    modal.style.justifyContent = 'center';
    modal.style.zIndex = '12000';

    const content = document.createElement('div');
    content.style.width = 'min(900px, 95%)';
    content.style.maxHeight = '90%';
    content.style.overflow = 'auto';
    content.style.background = '#fff';
    content.style.borderRadius = '8px';
    content.style.padding = '16px';

    const header = document.createElement('div');
    header.style.display = 'flex';
    header.style.justifyContent = 'space-between';
    header.style.alignItems = 'center';
    header.innerHTML = `<h3 style="margin:0">${report.title || ''}</h3>`;
    const closeBtn = document.createElement('button');
    closeBtn.textContent = 'Close';
    closeBtn.className = 'btn-secondary';
    closeBtn.addEventListener('click', () => modal.remove());
    header.appendChild(closeBtn);

    content.appendChild(header);

    const photosWrap = document.createElement('div');
    photosWrap.style.display = 'grid';
    photosWrap.style.gridTemplateColumns = 'repeat(auto-fit, minmax(200px, 1fr))';
    photosWrap.style.gap = '12px';
    photosWrap.style.marginTop = '12px';

    const photos = (report.photos || []).map(p => {
      let src = (typeof p === 'string') ? p : (p.url || '');
      if (src && !src.startsWith('http')) {
        const backendOrigin = (config.apiBaseUrl || '').replace(/\/api\/v1$/, '');
        src = `${backendOrigin}${src.startsWith('/') ? '' : '/'}${src}`;
      }
      return src;
    });
    if (!photos.length) {
      const p = document.createElement('p');
      p.textContent = 'No photos available';
      photosWrap.appendChild(p);
    } else {
      // If there's only one photo, show a smaller centered image
      if (photos.length === 1) {
        photosWrap.style.gridTemplateColumns = 'minmax(200px, 420px)';
        photosWrap.style.justifyContent = 'center';
      }

      photos.forEach(src => {
        const img = document.createElement('img');
        img.src = src;
        img.style.width = '100%';
        img.style.aspectRatio = '1/1';
        img.style.objectFit = 'cover';
        img.style.borderRadius = '6px';
        if (photos.length === 1) {
          img.style.maxWidth = '420px';
          img.style.maxHeight = '420px';
        }
        photosWrap.appendChild(img);
      });
    }

    content.appendChild(photosWrap);
    modal.appendChild(content);
    document.body.appendChild(modal);
  }

  createPopupContent(report) {
    const t = i18next.t.bind(i18next);
    // Localize municipality/governorate names with robust fallback order:
    // Arabic -> English -> French -> generic fields
    const lang = (i18next.language || 'fr').split('-')[0];
    function pickFromObject(o, keys) {
      for (const k of keys) {
        if (!o) continue;
        if (Object.prototype.hasOwnProperty.call(o, k) && o[k]) return o[k];
      }
      return null;
    }

    function resolveLocalizedName(reportObj, prefixes) {
      // prefixes: array of base keys to try, e.g. ['municipality', 'municipality_name']
      const langOrder = (lang === 'ar') ? ['_ar', '_en', '_fr', ''] : (lang === 'en') ? ['_en', '_fr', '_ar', ''] : ['_fr', '_en', '_ar', ''];

      // 1) If nested object exists (reportObj.municipality), prefer its fields
      for (const base of prefixes) {
        const nested = reportObj[base] && typeof reportObj[base] === 'object' ? reportObj[base] : null;
        if (nested) {
          for (const suf of langOrder) {
            const cand = pickFromObject(nested, [
              `name${suf}`,
              `display_name${suf}`,
              `title${suf}`,
              `label${suf}`
            ]);
            if (cand) return cand;
          }
          // fallback to nested.name or nested.display_name
          const fallback = pickFromObject(nested, ['name', 'display_name', 'title', 'label']);
          if (fallback) return fallback;
        }
      }

      // 2) Try top-level fields on report
      for (const base of prefixes) {
        for (const suf of langOrder) {
          const key = `${base}${suf}`;
          if (Object.prototype.hasOwnProperty.call(reportObj, key) && reportObj[key]) return reportObj[key];
        }
      }

      // 3) Try some common fallbacks
      const fallbackKeys = ['municipality_display', 'municipality', 'municipality_name', 'governorate', 'governorate_name', 'municipality_governorate'];
      for (const k of fallbackKeys) {
        if (Object.prototype.hasOwnProperty.call(reportObj, k) && reportObj[k]) return reportObj[k];
      }

      return '';
    }

    let municipalityName = resolveLocalizedName(report, ['municipality', 'municipality_name', 'name']);
    let governorateName = resolveLocalizedName(report, ['governorate', 'governorate_name', 'municipality_governorate']);

    // If names are still in French (or not localized) try to resolve from loaded municipalities list
    try {
      const normalize = (s) => {
        if (!s && s !== 0) return '';
        try {
          const raw = (window.normalizeString && typeof window.normalizeString === 'function') ? window.normalizeString(s) : s.toString();
          // remove diacritics, lowercase, replace punctuation with space, collapse spaces
          return raw.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
            .replace(/^gouvernorat\s+de\s+/i, '')
            .replace(/^gouvernorat\s+/i, '')
            .replace(/^governorate\s+/i, '')
            .replace(/[^\p{L}\p{N}\u0600-\u06FF]+/gu, ' ')
            .replace(/\s+/g, ' ')
            .trim();
        } catch (e) {
          try { return s.toString().toLowerCase().replace(/[^a-z0-9]+/gi, ' ').replace(/\s+/g, ' ').trim(); } catch (ex) { return '' + s; }
        }
      };

      const reportMunRawFull = report.municipality_name || report.municipality || report.municipality_display || '';
      // If value contains a separator like '—' or '-' and also governorate, take the left part as municipality
      const reportMunLeft = ('' + reportMunRawFull).split(/—|–|-|\||,/)?.[0] || reportMunRawFull;
      const reportGovRaw = report.governorate_name || report.governorate || report.municipality_governorate || '';
      const normReportMun = normalize(reportMunLeft);
      const normReportGov = normalize(reportGovRaw);

      if (( !municipalityName || String(municipalityName).toLowerCase().includes('gouvernorat') || String(municipalityName).includes('—') || String(municipalityName).includes('-') ) && this.municipalities && this.municipalities.length) {
        const matched = this.municipalities.find(m => {
          const candidates = [m.name_fr, m.name_en, m.name, m.display_name, m.id, m.name_ar];
          return candidates.some(c => {
            if (!c) return false;
            const nc = normalize(c);
            return nc === normReportMun || nc.includes(normReportMun) || normReportMun.includes(nc);
          });
        });
        if (matched) {
          if (lang === 'ar' && (matched.name_ar)) municipalityName = matched.name_ar || matched.name_en || matched.name_fr || matched.name || matched.display_name || municipalityName;
          else if (lang === 'en' && (matched.name_en)) municipalityName = matched.name_en || matched.name_fr || matched.name || matched.display_name || municipalityName;
          else municipalityName = matched.name_fr || matched.name_en || matched.name || matched.display_name || municipalityName;

          // governorate from matched municipality if available
          governorateName = (lang === 'ar' && matched.governorate_ar) ? matched.governorate_ar : (lang === 'en' && matched.governorate_en) ? matched.governorate_en : (matched.governorate_fr || matched.governorate_en || matched.governorate || governorateName);
        }
      }

      // If still no gov match, try matching governorate from municipalities list
      if ((!governorateName || String(governorateName).toLowerCase().includes('gouvernorat')) && this.municipalities && this.municipalities.length) {
        const govMatched = this.municipalities.find(m => {
          const govVals = [m.governorate_fr, m.governorate_en, m.governorate, m.governorate_name, m.governorate_ar];
          return govVals.some(g => g && normalize(g) === normReportGov);
        });
        if (govMatched) {
          governorateName = (lang === 'ar' && govMatched.governorate_ar) ? govMatched.governorate_ar : (lang === 'en' && govMatched.governorate_en) ? govMatched.governorate_en : (govMatched.governorate_fr || govMatched.governorate_en || govMatched.governorate || governorateName);
        }
      }
    } catch (e) {
      console.warn('[Heatmap] failed to resolve localized municipality/governorate from list', e);
    }

    return `
      <div class="p-2 min-w-[220px]">
          <div class="mb-2" style="max-width:260px; overflow:hidden;">
          <h3 class="font-semibold text-dark-gray mb-1" style="word-break:break-word;">${report.title || ''}</h3>
          <p class="text-sm text-neutral-gray-600" style="word-break:break-word;white-space:normal;overflow-wrap:break-word;">${(report.description || '').substring(0, 240)}${(report.description || '').length > 240 ? '...' : ''}</p>
        </div>

        <div class="mb-2">
          ${StatusBadge(report.status)}
        </div>

        <div class="text-sm text-neutral-gray-600 mb-3">${municipalityName}${governorateName ? ' — ' + governorateName : ''}</div>

          <div style="display:flex;gap:8px;justify-content:space-between;align-items:center">
            <button class="heatmap-view-photos-btn btn-primary text-sm" style="flex:1;min-width:0;padding:10px 12px;border-radius:10px;display:flex;align-items:center;justify-content:center;line-height:1.1;font-weight:600;text-align:center;white-space:normal;height:44px" ${!(report.photos && report.photos.length) ? 'disabled style="opacity:0.6;pointer-events:none"' : ''}>${t('heatmap.viewPhotos')}</button>
              <button class="heatmap-validate-btn btn-primary text-sm" style="flex:1;min-width:0;padding:10px 12px;border-radius:10px;display:flex;align-items:center;justify-content:center;line-height:1.1;font-weight:600;text-align:center;white-space:normal;height:44px">${t('validation.popupConfirm')}</button>
              <button class="heatmap-resolve-btn btn-secondary text-sm" style="flex:1;min-width:0;padding:10px 12px;border-radius:10px;display:flex;align-items:center;justify-content:center;line-height:1.1;font-weight:600;text-align:center;white-space:normal;height:44px">${t('validation.popupPropose')}</button>
          </div>
      </div>
    `;
  }

  updateStats() {
    const total = this.reports.length;
    const visible = this.getFilteredReports().length;
    const totalEl = document.getElementById('totalReports');
    const visibleEl = document.getElementById('visibleReports');
    if (totalEl) totalEl.textContent = total;
    if (visibleEl) visibleEl.textContent = visible;
  }

  destroy() {
    if (this.map) {
      this.map.remove();
      this.map = null;
    }
  }
}

export default IncidentHeatmap;
