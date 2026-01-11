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

export class DeptHeadIncidentDetails {
  constructor(caseId) {
    this.caseId = caseId;
    this.report = null;
    this.map = null;
    this.categoriesMap = {};
    this.langSwitcher = new LanguageSwitcher();
  }

  // Normalize text into a slug suitable for translation namespace lookups
  slugify(text) {
    if (!text) return '';
    try {
      return text.toString().normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}_]+/gu, '_').replace(/^_|_$/g,'');
    } catch (e) {
      return text.toString().toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');
    }
  }

  // Remove common label prefixes (e.g., 'Gouvernorat de') to extract core name
  stripCommonLabelPrefixes(txt) {
    if (!txt) return '';
    try {
      const cleaned = txt.replace(/^(gouvernorat\s+de\s+|governorate\s+of\s+|wilaya\s+|ولاية\s+|municipalit\w*\s+de\s+|municipality\s+of\s+|commune\s+de\s+)/i, '');
      return cleaned.trim();
    } catch (e) {
      return txt;
    }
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

    // helper to pick a localized name from an entity object or string
    const loc = (entity, key = 'name', ns = null) => {
      if (!entity) return '';
      const lang = (i18next.language || 'fr').split('-')[0];

      // if it's already a string, try to lookup a translation by slug in the provided namespace,
      // also try a cleaned label (strip common prefixes) and try maps (municipalities/governorates)
      if (typeof entity === 'string') {
        const raw = entity;
        const tryKeys = [this.slugify(raw), this.slugify(this.stripCommonLabelPrefixes(raw))];

        // check maps first
        if (ns === 'municipalities' && this.municipalitiesMap) {
          for (const k of tryKeys) {
            if (this.municipalitiesMap[k]) {
              const m = this.municipalitiesMap[k];
              return m[`name_${lang}`] || m.name || m.label || m.title || raw;
            }
          }
        }
        if (ns === 'governorates' && this.governoratesMap) {
          for (const k of tryKeys) {
            if (this.governoratesMap[k]) {
              const g = this.governoratesMap[k];
              return g[`name_${lang}`] || g.name || g.label || g.title || raw;
            }
          }
        }

        if (ns && i18next.exists) {
          for (const k of tryKeys) {
            try { if (i18next.exists(`${ns}.${k}`)) return i18next.t(`${ns}.${k}`); } catch (e) {}
          }
        }
        return entity;
      }

      // If the backend provides label-like fields, prefer them (but avoid returning raw keys before localized names)
      const labelCandidates = [
        entity.label, entity.label_en, entity.label_fr, entity.label_ar,
        entity.display_name, entity.displayName, entity.title
      ];
      for (const c of labelCandidates) { if (c) return c; }

      // check common translation containers
      if (entity.translations && typeof entity.translations === 'object' && entity.translations[lang]) return entity.translations[lang];

      // 2) direct keyed names: name_en, name_fr, name_ar
      const keyed = `${key}_${lang}`;
      if (entity[keyed]) return entity[keyed];
      // 3) nested object: name: { en: '', fr: '' }
      if (entity[key] && typeof entity[key] === 'object' && entity[key][lang]) return entity[key][lang];
      // 4) plural/names map: names: { en: '', fr: '' }
      if (entity.names && entity.names[lang]) return entity.names[lang];
      // 5) fallback fields with language code as key
      if (entity[lang]) return entity[lang];
      // 6) fall back to plain key or common fields
      if (entity[key]) return entity[key];
      if (entity.display_name) return entity.display_name;
      if (entity.name) return entity.name;

      // If entity.key exists, try namespace translation before returning raw key
      if (entity.key) {
        try {
          if (ns && i18next.exists && i18next.exists(`${ns}.${entity.key}`)) return i18next.t(`${ns}.${entity.key}`);
        } catch (e) {}
        return entity.key;
      }

      // final fallback to JSON string
      try { return String(entity); } catch (e) { return '';}
    };

    

    const categoryName = loc(this.report.category, 'name', 'categories') || loc(this.report.category, 'name') || this.report.category_name || this.report.category_label || this.report.categoryLabel || this.report.category || '';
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

    const municipalityName = loc(this.report.municipality, 'name', 'municipalities') || loc(this.report.municipality, 'name') || this.report.municipality_name || this.report.municipality_label || this.report.municipalityLabel || this.report.municipality || this.report.municipality_display || '';

    // governorate: prefer municipality-level localized governorate fields returned by backend
    const lang = (i18next.language || 'fr').split('-')[0];
    let governorateName = '';
    try {
      if (this.report.municipality) {
        const govField = this.report.municipality[`governorate_${lang}`] || this.report.municipality.governorate || this.report.municipality.governorate_fr || this.report.municipality.governorate_en || this.report.municipality.governorate_ar;
        if (govField) governorateName = govField;
      }
    } catch (e) { governorateName = ''; }

    if (!governorateName) {
      governorateName = loc(this.report.municipality && this.report.municipality.governorate ? { name: this.report.municipality.governorate } : (this.report.governorate || this.report.governorate_name || this.report.municipality_governorate || this.report.governorate_label || this.report.governorateLabel), 'name', 'governorates') || loc(this.report.governorate, 'name') || this.report.governorate_name || this.report.governorate_label || this.report.municipality_governorate || this.report.governorateLabel || '';
    }

    return `
      <div class="min-h-screen bg-light-gray py-8">
        <div class="max-w-6xl mx-auto px-4">
          <!-- Top row: back button (left) + language switcher (right) -->
          <div class="mb-6 flex items-center justify-between">
            <button onclick="window.router.navigateTo(authService.getUserRole() === 'mayor' ? '/mayor/dashboard' : '/dept-head/dashboard')" class="text-primary-blue hover:text-blue-700">
              ← ${t('reports.details.backToDashboard') || 'Retour au tableau de bord'}
            </button>
            <div id="dept-head-incident-details-lang-switcher-container" class="inline-block"></div>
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
                  <div class="text-neutral-gray-700 whitespace-pre-wrap max-h-60 overflow-auto break-words py-1">${this.report.description || ''}</div>
                </div>

                <!-- Photos -->
                ${this.renderPhotosSection()}

                <!-- Map -->
                <div class="card">
                  <h2 class="text-xl font-semibold text-dark-gray mb-4">${t('reports.details.location')}</h2>
                  <div id="reportMap" class="w-full h-80 rounded-lg"></div>
                  <p class="text-sm text-neutral-gray-600 mt-2">📍 ${this.report.location?.latitude ? this.report.location.latitude.toFixed(6) : ''}, ${this.report.location?.longitude ? this.report.location.longitude.toFixed(6) : ''}</p>
                </div>

              </div>
            </div>

            <!-- Sidebar -->
            <div class="space-y-6 lg:mx-auto lg:max-w-sm">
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
                  ${(() => {
                    const at = this.report.assigned_to;
                    const assignedName = (at && (at.full_name || at.name || at.display_name || at.first_name && at.last_name && `${at.first_name} ${at.last_name}`)) || this.report.assigned_to_name || (typeof at === 'string' ? at : '');
                    const showAssigned = (at || this.report.assigned_to_name) && ['assigned','in_progress','resolved','archived'].includes((this.report.status || '').toString());
                    return `
                      <div class="flex justify-between">
                        <span class="text-neutral-gray-600">${t('reports.details.assignedTo') || 'Assigné à'}</span>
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

              ${this.canAssignWorker() ? `
                <div class="card">
                  <div class="flex items-center justify-between mb-4">
                    <h3 class="font-semibold text-dark-gray">${t('common.actions') || 'Actions'}</h3>
                  </div>
                  <button id="dept-head-assign-workers-incident" type="button" class="btn-secondary h-10 text-sm inline-flex items-center justify-center w-full">
                    ${t('deptHead.assignWorker') || 'Assigner un agent'}
                  </button>
                </div>
              ` : ''}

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
        console.log('Token present, making request to detail endpoint');
      }
      const response = await apiService.deptHead.getIncidentDetails(this.caseId);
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

      // municipalities / governorates mapping (best-effort)
      try {
        const munRes = await apiService.municipalities.getAll();
        const munPayload = munRes?.data ?? munRes;
        const municipalities = Array.isArray(munPayload) ? munPayload : (munPayload?.municipalities || munPayload?.items || []);
        this.municipalitiesMap = this.municipalitiesMap || {};
        this.governoratesMap = this.governoratesMap || {};
        const locale = (i18next.language || 'fr').split('-')[0];
        municipalities.forEach(m => {
          const nameKey = `name_${locale}`;
          const displayName = m[nameKey] || m.name_fr || m.name_en || m.name_ar || m.title || m.label || m.name || m.key || m.id;
          if (m.key) this.municipalitiesMap[m.key] = m;
          if (m.id) this.municipalitiesMap[m.id] = m;
          // also store by slug of name/label for fuzzy lookup
          const slug = this.slugify(m.name || m.label || displayName || m.key || m.id);
          if (slug) this.municipalitiesMap[slug] = m;

          // governorate link (if provided)
          const gov = m.governorate || m.governorate_id || m.governorate_key || m.region || null;
          if (gov) {
            const govObj = typeof gov === 'object' ? gov : { name: gov, key: gov, id: gov };
            const govSlug = this.slugify(govObj.name || govObj.key || govObj.id);
            this.governoratesMap[govSlug] = govObj;
            if (govObj.key) this.governoratesMap[govObj.key] = govObj;
            if (govObj.id) this.governoratesMap[govObj.id] = govObj;
          }
        });
      } catch (e) { console.warn('Failed to load municipalities for mapping', e); }

      const app = document.getElementById('app');
      app.innerHTML = await this.render();

      // Mount language switcher
      const langContainer = document.getElementById('dept-head-incident-details-lang-switcher-container');
      if (langContainer) {
        langContainer.innerHTML = this.langSwitcher.render();
        setTimeout(() => {
          this.langSwitcher.mount();
        }, 0);
      }

      // Attach photo click handlers
      setTimeout(() => {
        document.querySelectorAll('.dept-head-photo').forEach(img => {
          img.addEventListener('click', (e) => {
            this.showImageViewer(e.target.src);
          });
        });
      }, 10);

      // Add event listeners
      const assignBtn = document.getElementById('dept-head-assign-workers-incident');
      console.log('Looking for assign button, canAssignWorker():', this.canAssignWorker());
      console.log('Report status:', this.report?.status);
      console.log('Assign button element:', assignBtn);
      if (assignBtn) {
        console.log('Attaching event listener to assign button');
        // Remove any existing listeners first
        const handleClick = (e) => {
          console.log('Assign button clicked - preventing default and stopping propagation');
          e.preventDefault();
          e.stopImmediatePropagation();
          console.log('Assign button clicked, calling showAssignWorkerModal');
          this.showAssignWorkerModal();
          return false;
        };
        assignBtn.addEventListener('click', handleClick);
        console.log('Event listener attached successfully');
      } else {
        console.log('Assign button not found - checking if it should be rendered');
        console.log('Button HTML should be:', this.canAssignWorker() ? 'present' : 'not present');
      }

      // init map
      this.initMap();
      // listen for updates from other tabs/components and reload details
      window.addEventListener('storage', (e) => {
        if (!e || !e.key) return;
        if (e.key === 'incidents_updated') {
          console.log('Detected incidents_updated, reloading incident details');
          try { this.loadIncidentDetails(); } catch (err) { console.warn('reload failed', err); }
        }
      });
    } catch (err) {
      console.error('Failed to load dept-head incident', err);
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
      
      // Destroy existing map instance if it exists
      if (this.map) {
        try {
          this.map.remove();
          this.map = null;
        } catch (e) {
          console.warn('Error removing existing map:', e);
        }
      }
      
      // Ensure the container is clean
      if (mapContainer && mapContainer._leaflet_id) {
        // Container still has a map, force cleanup
        try {
          const existingMap = Object.values(L.Util.stamp).find(obj => obj._container === mapContainer);
          if (existingMap) {
            existingMap.remove();
          }
          // Clear the container
          mapContainer.innerHTML = '';
        } catch (e) {
          console.warn('Error cleaning map container:', e);
        }
      }
      
      this.map = L.map('reportMap').setView([lat, lng], 15);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap contributors' }).addTo(this.map);
      L.marker([lat, lng]).addTo(this.map);
    }, 50);
  }

  async loadIncidentDetails() {
    try {
      const response = await apiService.deptHead.getIncidentDetails(this.caseId);
      const data = response?.data ?? response;
      this.report = data.original_report ?? data.report ?? data;

      // Re-render the page with updated data
      const app = document.getElementById('app');
      app.innerHTML = await this.render();

      // Re-add event listeners
      const assignBtn = document.getElementById('dept-head-assign-workers-incident');
      if (assignBtn) {
        assignBtn.addEventListener('click', () => this.showAssignWorkerModal());
      }

      // Re-init map
      this.initMap();
    } catch (error) {
      console.error('Failed to reload incident details:', error);
      showToast('Erreur lors du rechargement des détails', 'error');
    }
  }

  async showAssignWorkerModal() {
    try {
      const response = await apiService.deptHead.getAvailableWorkers();
      const workers = response.data.workers || [];

      const availableWorkers = workers.filter(w => w.is_available);
      
      if (availableWorkers.length === 0) {
        showToast(t('deptHead.noAgentsAvailable') || 'Aucun agent disponible dans votre département', 'warning');
        return;
      }

      // Create modal HTML
      const modalHtml = `
        <div id="assign-worker-modal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 class="text-lg font-semibold text-dark-gray mb-4">${t('deptHead.assignWorker') || 'Assigner un agent'}</h3>
            <p class="text-sm text-neutral-gray-600 mb-4">
              ${t('deptHead.selectWorker') || 'Sélectionnez un agent disponible pour traiter ce signalement.'}
            </p>
            
            <form id="assign-worker-form" class="space-y-2 mb-6">
              ${availableWorkers.map(worker => `
                <label class="flex items-center p-3 border rounded-lg cursor-pointer hover:bg-light-gray">
                  <input type="radio" name="worker" value="${worker.id}" class="mr-3" required>
                  <div>
                    <div class="font-medium text-dark-gray">${worker.full_name}</div>
                    <div class="text-sm text-neutral-gray-600">${worker.email}</div>
                  </div>
                </label>
              `).join('')}
            </form>
            
            <div class="flex gap-3">
              <button id="cancel-assign" type="button" class="btn-secondary flex-1 h-10">${t('common.cancel') || 'Annuler'}</button>
              <button id="confirm-assign" type="submit" form="assign-worker-form" class="btn-primary flex-1 h-10" disabled>${t('deptHead.assign') || 'Assigner'}</button>
            </div>
          </div>
        </div>
      `;

      document.body.insertAdjacentHTML('beforeend', modalHtml);

      // Add event listeners
      const modal = document.getElementById('assign-worker-modal');
      const form = document.getElementById('assign-worker-form');
      const cancelBtn = document.getElementById('cancel-assign');
      const confirmBtn = document.getElementById('confirm-assign');
      const radioButtons = modal.querySelectorAll('input[name="worker"]');

      radioButtons.forEach(radio => {
        radio.addEventListener('change', () => {
          confirmBtn.disabled = false;
        });
      });

      cancelBtn.addEventListener('click', () => {
        modal.remove();
      });

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        
        const selectedWorker = modal.querySelector('input[name="worker"]:checked');
        if (!selectedWorker) return;

        try {
          showLoading();
          console.log('Assigning worker:', selectedWorker.value, 'to incident:', this.caseId);
          
          const response = await apiService.deptHead.assignWorkerToIncident(this.caseId, {
            worker_id: selectedWorker.value
          });
          
          console.log('Assignment response:', response);
          showToast(t('deptHead.assignmentSuccess') || 'Agent assigné avec succès', 'success');
          modal.remove();
          
          // Reload incident details to show updated status
          await this.loadIncidentDetails();
          
        } catch (error) {
          console.error('Failed to assign worker:', error);
          showToast(t('deptHead.errors.assignFailed') || 'Erreur lors de l\'assignation de l\'agent', 'error');
        } finally {
          hideLoading();
        }
      });

    } catch (error) {
      console.error('Failed to load available workers:', error);
      showToast(t('deptHead.errors.loadFailed') || 'Erreur lors du chargement des agents disponibles', 'error');
    }
  }

  canAssignWorker() {
    // Can assign worker if status is 'validated' and no worker is assigned yet
    return this.report && this.report.status === 'validated' && !this.report.assigned_to;
  }

  renderPhotosSection() {
    const t = i18next.t.bind(i18next);
    if (!this.report) return '';

    // Helper function to build photo grid HTML
    const buildPhotoGrid = (items, showMetadata = false) => {
      if (!items || items.length === 0) return '';

      const resolveSrc = (p) => {
        if (!p) return '';
        if (typeof p === 'string') return p;
        const src = p.url || p.path || p.filename || '';
        if (!src) return '';
        if (src.startsWith('http')) return src;
        const backendOrigin = (config.apiBaseUrl || '').replace(/\/api\/v1$/, '') || window.location.origin;
        return `${backendOrigin}${src}`;
      };

      let html = '<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 8px; margin-top: 8px;">';

      items.forEach(it => {
        const src = resolveSrc(it);
        if (!src) return;

        let itemHtml = '<div style="width: 100%; position: relative;">';
        itemHtml += '<div style="padding-top: 100%; position: relative; overflow: hidden; border-radius: 6px; background: #f5f5f5;">';
        itemHtml += `<img src="${src}" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; object-fit: cover; display: block; cursor: zoom-in;" class="dept-head-photo" />`;
        itemHtml += '</div>';

        if (showMetadata && it.metadata) {
          itemHtml += '<div style="margin-top: 4px; padding: 4px; background: #f8f9fa; border-radius: 4px; font-size: 10px; line-height: 1.2;">';
          itemHtml += `<div style="font-weight: 600; color: #2563eb;">${it.metadata.author}</div>`;

          const date = new Date(it.metadata.created_at);
          const dateText = isNaN(date.getTime()) ? t('photos.dateUnavailable') : date.toLocaleString(i18next.language || 'fr');
          itemHtml += `<div style="color: #666; margin-top: 1px;">${dateText}</div>`;

          const commentText = (it.metadata.comment || '').trim();
          const displayComment = commentText && !commentText.includes('=') && commentText.length < 100 ? commentText : t('photos.noComment');
          itemHtml += `<div style="margin-top: 2px; color: #333;">${displayComment}</div>`;
          itemHtml += '</div>';
        }

        itemHtml += '</div>';
        html += itemHtml;
      });

      html += '</div>';
      return html;
    };
    const originalPhotos = (this.report.photos || []).filter(p => !p.type || p.type === 'report').map(photo => ({
      ...photo,
      metadata: {
        author: this.report.reporter?.name || 'Anonymous',
        comment: this.report.description || '',
        created_at: this.report.created_at,
        action_id: 'original'
      }
    }));
    
    // Validation photos with metadata
    const validationPhotos = [];
    (this.report.citizen_confirmations || []).forEach(conf => {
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
    
    // Use shared photo categorization to include resolution submissions with metadata
    const categorized = categorizeAndDedupPhotos ? categorizeAndDedupPhotos(this.report, this.report.citizen_confirmations || []) : null;
    const resolutionPhotos = categorized ? categorized.resolutionPhotos : [];
    const originalPhotosFull = categorized ? categorized.originalPhotos : originalPhotos;
    const validationPhotosFull = categorized ? categorized.validationPhotos : validationPhotos;

    const allPhotos = [...originalPhotosFull, ...validationPhotosFull, ...resolutionPhotos];
    if (!allPhotos.length) return '';

    return `
      <div class="card">
        <h2 class="text-xl font-semibold text-dark-gray mb-4">
          ${t('reports.details.photos')} (${allPhotos.length})
        </h2>
        ${originalPhotos.length > 0 ? `<h4 style="margin: 12px 0 8px 0; font-size: 14px; font-weight: 600;">${t('photos.original') || 'Photos originales'}</h4>` : ''}
        ${buildPhotoGrid(originalPhotos, true)}
        ${validationPhotos.length > 0 ? `<h4 style="margin: 12px 0 8px 0; font-size: 14px; font-weight: 600;">${t('photos.validation') || 'Photos de validation'}</h4>` : ''}
        ${buildPhotoGrid(validationPhotos, true)}
        ${resolutionPhotos.length > 0 ? `<h4 style="margin: 12px 0 8px 0; font-size: 14px; font-weight: 600;">${t('photos.resolution') || 'Photos de résolution'}</h4>` : ''}
        ${buildPhotoGrid(resolutionPhotos, true)}
      </div>
    `;
  }

  showImageViewer(src) {
    const existing = document.getElementById('depthead-image-viewer');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'depthead-image-viewer';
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

export default DeptHeadIncidentDetails;
