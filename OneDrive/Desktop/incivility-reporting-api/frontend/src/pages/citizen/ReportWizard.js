/**
 * Report Wizard - Multi-step Report Creation Form
 * Steps: Municipality → Location → Category → Details → Photos
 */

import i18next from 'i18next';
import { MapPicker } from '../../components/MapPicker.js';
import { PhotoUploader } from '../../components/PhotoUploader.js';
import { showToast } from '../../utils/toast.js';
import { showLoading, hideLoading } from '../../utils/loading.js';
import apiService from '../../services/api.js';
import { router } from '../../router/index.js';
import { authService } from '../../services/auth.js';
import { config } from '../../config/index.js';
import { LanguageSwitcher } from '../../components/LanguageSwitcher.js';
import { saveWizardDraft, loadWizardDraft, clearWizardDraft, setWizardRedirect, hasWizardRedirect, consumeWizardRedirect } from '../../utils/wizardStorage.js';

const GOVERNORATE_COORDINATES = {
  "Gouvernorat de Tunis": { latitude: 36.8065, longitude: 10.1815 },
  "Gouvernorat de l'Ariana": { latitude: 36.8625, longitude: 10.1955 },
  "Gouvernorat de Ben Arous": { latitude: 36.7531, longitude: 10.2329 },
  "Gouvernorat de la Manouba": { latitude: 36.8085, longitude: 10.0865 },
  "Gouvernorat de Nabeul": { latitude: 36.4513, longitude: 10.7360 },
  "Gouvernorat de Zaghouan": { latitude: 36.4029, longitude: 10.1423 },
  "Gouvernorat de Bizerte": { latitude: 37.2746, longitude: 9.8739 },
  "Gouvernorat de Béja": { latitude: 36.7333, longitude: 9.1844 },
  "Gouvernorat de Jendouba": { latitude: 36.5030, longitude: 8.7800 },
  "Gouvernorat du Kef": { latitude: 36.1829, longitude: 8.7147 },
  "Gouvernorat de Siliana": { latitude: 36.0884, longitude: 9.3644 },
  "Gouvernorat de Sousse": { latitude: 35.8256, longitude: 10.6417 },
  "Gouvernorat de Monastir": { latitude: 35.7794, longitude: 10.8262 },
  "Gouvernorat de Mahdia": { latitude: 35.5047, longitude: 10.9947 },
  "Gouvernorat de Sfax": { latitude: 34.7406, longitude: 10.7603 },
  "Gouvernorat de Kairouan": { latitude: 35.6769, longitude: 10.1010 },
  "Gouvernorat de Kasserine": { latitude: 35.1676, longitude: 8.8369 },
  "Gouvernorat de Sidi Bouzid": { latitude: 35.0382, longitude: 9.4840 },
  "Gouvernorat de Gafsa": { latitude: 34.4229, longitude: 8.7841 },
  "Gouvernorat de Tozeur": { latitude: 33.9197, longitude: 8.1335 },
  "Gouvernorat de Kebili": { latitude: 33.7070, longitude: 8.9715 },
  "Gouvernorat de Gabès": { latitude: 33.8881, longitude: 10.0972 },
  "Gouvernorat de Médenine": { latitude: 33.3547, longitude: 10.5055 },
  "Gouvernorat de Tataouine": { latitude: 32.9297, longitude: 10.4518 }
};

const MUNICIPALITY_COORDINATES = {
  tunis: { latitude: 36.8065, longitude: 10.1815 },
  sidi_hassine: { latitude: 36.773, longitude: 10.0926 },
  la_marsa: { latitude: 36.8781, longitude: 10.3244 },
  le_kram: { latitude: 36.8344, longitude: 10.323 },
  le_bardo: { latitude: 36.807, longitude: 10.141 },
  la_goulette: { latitude: 36.818, longitude: 10.309 },
  carthage: { latitude: 36.8625, longitude: 10.3317 },
  sidi_bou_said: { latitude: 36.8731, longitude: 10.3414 },
  ariana: { latitude: 36.8665, longitude: 10.1647 },
  la_soukra: { latitude: 36.8773, longitude: 10.2574 },
  raoued: { latitude: 36.9475, longitude: 10.1695 },
  mnihla: { latitude: 36.8446, longitude: 10.1443 },
  ettadhamen: { latitude: 36.8314, longitude: 10.1048 },
  kalaat_el_andalous: { latitude: 37.163, longitude: 10.1238 },
  sidi_thabet: { latitude: 36.9357, longitude: 10.0431 },
  sfax: { latitude: 34.7398, longitude: 10.760 },
  sakiet_ezzit: { latitude: 34.786, longitude: 10.7606 },
  el_ain: { latitude: 34.873, longitude: 10.501 },
  thyna: { latitude: 34.6779, longitude: 10.68 },
  sousse: { latitude: 35.8256, longitude: 10.6411 },
  msaken: { latitude: 35.728, longitude: 10.5832 },
  kalaa_kebira: { latitude: 35.8754, longitude: 10.5414 },
  gabes: { latitude: 33.8815, longitude: 10.0982 },
  el_hamma: { latitude: 33.8864, longitude: 9.796 },
  kairouan: { latitude: 35.6769, longitude: 10.101 },
  sbikha: { latitude: 35.934, longitude: 10.0344 },
  bizerte: { latitude: 37.2746, longitude: 9.8739 },
  sidi_bouzid: { latitude: 35.046, longitude: 9.4845 },
  meknassy: { latitude: 34.3078, longitude: 9.7993 },
  kebili: { latitude: 33.707, longitude: 8.9715 },
  douz: { latitude: 33.4466, longitude: 9.0222 }
};

const MUNICIPALITY_GEOCODE_CACHE_KEY = 'reportWizardMunicipalityGeocodeCache';

function normalizeMunicipalityName(value) {
  if (!value) {
    return '';
  }
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/['’]/g, '')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

function resolveMunicipalityCoordinates(municipality) {
  if (!municipality) {
    return null;
  }

  const candidates = [
    municipality.name_fr,
    municipality.name_en,
    municipality.name_ar,
    municipality.name,
    municipality.display_name
  ];

  for (const candidate of candidates) {
    const key = normalizeMunicipalityName(candidate);
    if (key && MUNICIPALITY_COORDINATES[key]) {
      return MUNICIPALITY_COORDINATES[key];
    }
  }

  return null;
}

export class ReportWizard {
  constructor() {
    this.app = null;
    this.currentStep = 1;
    this.totalSteps = 6;
    this.langSwitcher = new LanguageSwitcher();
    this.formData = {
      municipality_id: null,
      governorate_key: null,
      location: null,
      category_id: null,
      title: '',
      description: '',
      photos: []
    };
    this.municipalities = [];
    this.governorates = [];
    this.municipalityById = new Map();
    this.categories = [];
    this.mapPicker = null;
    this.photoUploader = null;
    this.draftRestored = false;
    this.preserveDraftOnLeave = false;
    this.handleBeforeUnload = null;
    this.initialPath = this.getCurrentPath();
    this.controlledRouting = this.initialPath === '/reports/start';

    const loggedIn = authService.isLoggedIn();
    if (this.initialPath === '/reports/anonymous') {
      this.isAnonymous = true;
    } else if (this.initialPath === '/citizen/reports/new') {
      this.isAnonymous = false;
    } else if (this.controlledRouting) {
      this.isAnonymous = null;
    } else {
      this.isAnonymous = loggedIn ? false : true;
    }

    this.pendingLoginRedirect = false;
    this.municipalityCoordinateCache = new Map();
    this.restoreMunicipalityGeocodeCache();
  }

  progressPercentage() {
    return (this.currentStep / this.totalSteps) * 100;
  }

  restoreDraft() {
    const draft = loadWizardDraft();
    if (!draft) {
      return;
    }

    const currentPath = typeof window !== 'undefined' ? window.location.pathname : '';
    const allowedRoutes = new Set(['/reports/start', '/reports/anonymous', '/citizen/reports/new']);
    if (draft.route && currentPath && draft.route !== currentPath && !allowedRoutes.has(currentPath)) {
      return;
    }

    const loggedIn = authService.isLoggedIn();
    const draftForm = draft.formData || {};
    let resetToFirstStep = false;

    this.formData = {
      ...this.formData,
      ...draftForm,
      photos: []
    };

    if (!draftForm.location) {
      this.formData.location = null;
    }

    if (typeof draft.currentStep === 'number') {
      const nextStep = Math.min(this.totalSteps, Math.max(1, draft.currentStep));
      this.currentStep = nextStep;
    }

    if (Object.prototype.hasOwnProperty.call(draft, 'isAnonymous')) {
      if (draft.isAnonymous === null) {
        this.isAnonymous = null;
        resetToFirstStep = true;
      } else if (draft.isAnonymous === false && !loggedIn) {
        this.isAnonymous = null;
        resetToFirstStep = true;
      } else {
        this.isAnonymous = draft.isAnonymous ? true : false;
      }
    }

    if (resetToFirstStep) {
      this.currentStep = 1;
    }

    this.draftRestored = true;
  }

  persistDraft(extra = {}) {
    const sanitizedForm = {
      ...this.formData,
      photos: []
    };

    if (sanitizedForm.location) {
      sanitizedForm.location = {
        latitude: sanitizedForm.location.latitude,
        longitude: sanitizedForm.location.longitude
      };
    }

    const payload = {
      formData: sanitizedForm,
      currentStep: this.currentStep,
      isAnonymous: this.isAnonymous,
      route: typeof window !== 'undefined' ? window.location.pathname : '',
      ...extra
    };

    saveWizardDraft(payload);
  }

  async init() {
    console.log('[ReportWizard] Initializing...');
    
    this.app = document.getElementById('app');
    if (!this.app) {
      return;
    }

    this.restoreDraft();

    const historyContext = this.getWizardResumeContext();
    console.log('[ReportWizard] History context on init:', historyContext);
    let resumedFromLogin = false;
    if (historyContext?.wizardResume) {
      console.log('[ReportWizard] Resuming from login redirect');
      const resumeStep = Number(historyContext.currentStep);
      if (!Number.isNaN(resumeStep)) {
        console.log('[ReportWizard] Setting step to:', resumeStep);
        this.currentStep = Math.min(this.totalSteps, Math.max(1, resumeStep));
        resumedFromLogin = true;
      }
      if (historyContext.isAnonymous === false) {
        console.log('[ReportWizard] Setting anonymous to false');
        this.isAnonymous = false;
      }
      try {
        const sanitizedState = { ...historyContext, wizardResume: false };
        window.history.replaceState(sanitizedState, '', window.location.pathname);
      } catch (error) {
        console.warn('Unable to clear wizard resume state:', error);
      }
    }

    // Only reset step if we're not resuming from login
    if (this.controlledRouting && !this.draftRestored && !resumedFromLogin) {
      this.isAnonymous = null;
      this.currentStep = 1;
    }

    const loggedIn = authService.isLoggedIn();
    if (!loggedIn && !resumedFromLogin) {
      if (this.isAnonymous === false) {
        this.isAnonymous = null;
      }
      if (this.isAnonymous !== true) {
        this.currentStep = 1;
      }
    } else {
      if (this.controlledRouting && !resumedFromLogin) {
        if (this.isAnonymous === null) {
          this.currentStep = 1;
        }
      } else if (this.isAnonymous === false && this.currentStep < 2 && !resumedFromLogin) {
        this.currentStep = 2;
      }
    }
    this.app.innerHTML = await this.render();

    // Mount language switcher
    const langContainer = document.getElementById('report-wizard-lang-switcher-container');
    if (langContainer) {
      langContainer.innerHTML = this.langSwitcher.render();
      setTimeout(() => {
        this.langSwitcher.mount();
      }, 0);
    }

    await Promise.all([this.loadMunicipalities(), this.loadCategories()]);

    this.renderStep();
    this.attachNavigationHandlers();
  }

  async render() {
    const t = i18next.t.bind(i18next);

    return `
      <div class="min-h-screen bg-light-gray py-8">
        <div class="max-w-4xl mx-auto px-4">
          <!-- Header with Language Selector -->
          <div class="mb-8 flex items-center justify-between">
            <div>
              <button onclick="history.back()" class="text-primary-blue hover:text-blue-700 mb-4">
                ← ${t('common.back')}
              </button>
              <h1 class="text-3xl font-bold text-dark-gray">${t('reports.create.title')}</h1>
              <p class="text-neutral-gray-600 mt-2">${t('reports.create.subtitle')}</p>
            </div>
            <div id="report-wizard-lang-switcher-container"></div>
          </div>

          <div class="bg-white rounded-lg shadow-sm p-6 mb-6">
            <div id="wizardProgressSteps" class="flex items-center justify-between mb-4">
              ${this.renderProgressSteps()}
            </div>
            <div class="w-full bg-neutral-gray-200 rounded-full h-2">
              <div id="wizardProgressBar" class="bg-primary-blue h-2 rounded-full transition-all duration-300" style="width: ${this.progressPercentage()}%"></div>
            </div>
          </div>

          <div class="bg-white rounded-lg shadow-sm p-8">
            <div id="stepContent"></div>

            <div class="flex justify-between mt-8 pt-6 border-t border-neutral-gray-200">
              <button id="prevBtn" class="btn-secondary" ${this.currentStep === 1 ? 'disabled' : ''}>
                ${t('common.previous')}
              </button>
              <button id="nextBtn" class="btn-primary">
                ${this.currentStep === this.totalSteps ? t('reports.create.submit') : t('common.next')}
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  renderProgressSteps() {
    const t = i18next.t.bind(i18next);
    const steps = [
      { num: 1, label: t('reports.create.steps.mode') },
      { num: 2, label: t('reports.create.steps.municipality') },
      { num: 3, label: t('reports.create.steps.location') },
      { num: 4, label: t('reports.create.steps.category') },
      { num: 5, label: t('reports.create.steps.details') },
      { num: 6, label: t('reports.create.steps.photos') }
    ];

    return steps.map((step) => {
      const isActive = step.num === this.currentStep;
      const isComplete = step.num < this.currentStep;

      return `
        <div class="flex-1 text-center">
          <div class="flex flex-col items-center">
            <div class="w-10 h-10 rounded-full flex items-center justify-center font-semibold mb-2 ${isComplete ? 'bg-green-500 text-white' : isActive ? 'bg-primary-blue text-white' : 'bg-neutral-gray-200 text-neutral-gray-600'}">
              ${isComplete ? '✓' : step.num}
            </div>
            <span class="text-xs ${isActive ? 'text-primary-blue font-semibold' : 'text-neutral-gray-600'}">${step.label}</span>
          </div>
        </div>
      `;
    }).join('');
  }

  attachNavigationHandlers() {
    document.getElementById('prevBtn')?.addEventListener('click', () => this.prevStep());
    document.getElementById('nextBtn')?.addEventListener('click', () => this.nextStep());
  }

  async loadMunicipalities() {
    try {
      const request = apiService.reports.getPublicMunicipalities
        ? apiService.reports.getPublicMunicipalities()
        : apiService.municipalities.getAll();
      const { data } = await request;
      const collection = Array.isArray(data) ? data : (data?.municipalities || data || []);
      this.municipalities = collection.map((municipality) => {
        if (!municipality) {
          return municipality;
        }
        const coords = resolveMunicipalityCoordinates(municipality);
        if (!coords) {
          return municipality;
        }
        if (municipality.latitude && municipality.longitude) {
          this.memoizeMunicipalityCoordinates(municipality, {
            latitude: municipality.latitude,
            longitude: municipality.longitude
          });
          return municipality;
        }
        const enriched = {
          ...municipality,
          latitude: coords.latitude,
          longitude: coords.longitude
        };
        this.memoizeMunicipalityCoordinates(enriched, coords);
        return enriched;
      });
      this.buildMunicipalityIndex();
    } catch (error) {
      console.error('Failed to load municipalities:', error);
      this.municipalities = [];
      showToast(i18next.t('reports.create.errors.loadMunicipalitiesFailed'), 'error');
    }
  }

  async loadCategories() {
    try {
      const response = await apiService.categories.getAll();
      const payload = response?.data;
      const categories = Array.isArray(payload) ? payload : (payload?.categories || []);

      this.categories = categories
        .filter(Boolean)
        .map((category) => ({
          ...category,
          id: category.id || category.category_id || category.uuid || null
        }))
        .filter((category) => Boolean(category.id));

      this.categories.sort((a, b) => {
        const nameA = this.getLocalizedValue(a, 'name');
        const nameB = this.getLocalizedValue(b, 'name');
        return nameA.localeCompare(nameB, undefined, { sensitivity: 'accent' });
      });
    } catch (error) {
      console.error('Failed to load categories:', error);
      this.categories = [];
      showToast(i18next.t('reports.create.errors.loadCategoriesFailed'), 'error');
    }
  }

  buildMunicipalityIndex() {
    this.municipalityById.clear();
    const governorateBuckets = new Map();

    this.municipalities.forEach((municipality) => {
      if (!municipality) {
        return;
      }

      const id = municipality.id || municipality.municipality_id;
      if (!id) {
        return;
      }

      this.municipalityById.set(id, municipality);

      const key = this.getGovernorateKey(municipality);
      if (!key) {
        return;
      }

      const normalized = this.normalizeGovernorateKey(key);
      if (!normalized) {
        return;
      }

      if (!governorateBuckets.has(normalized)) {
        const localizedName = this.getLocalizedValue(municipality, 'governorate') || key;
        governorateBuckets.set(normalized, {
          key,
          normalized,
          name: localizedName,
          municipalities: []
        });
      }

      governorateBuckets.get(normalized).municipalities.push(municipality);
    });

    this.governorates = Array.from(governorateBuckets.values()).sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'accent' }));
    this.governorates.forEach((group) => {
      group.municipalities.sort((a, b) => this.getLocalizedValue(a, 'name').localeCompare(this.getLocalizedValue(b, 'name'), undefined, { sensitivity: 'accent' }));
    });
  }

  getGovernorateKey(municipality) {
    if (!municipality) {
      return null;
    }

    const candidates = [
      municipality.governorate_fr,
      municipality.governorate_en,
      municipality.governorate_ar,
      municipality.governorate,
      municipality.governorate_name,
      municipality.governorateName
    ];

    const rawName = candidates.find((value) => typeof value === 'string' && value.trim().length > 0);
    return rawName ? rawName.trim() : null;
  }

  getGovernorates() {
    return this.governorates;
  }

  findGovernorateGroup(governorateKey) {
    if (!governorateKey) {
      return null;
    }
    const normalized = this.normalizeGovernorateKey(governorateKey);
    if (!normalized) {
      return null;
    }
    return this.governorates.find((entry) => entry.normalized === normalized) || null;
  }

  getMunicipalitiesForGovernorate(governorateKey) {
    const group = this.findGovernorateGroup(governorateKey);
    return group ? group.municipalities : [];
  }

  ensureMunicipalityCoordinates(municipality) {
    if (!municipality) {
      return null;
    }

    if (municipality.latitude && municipality.longitude) {
      const coords = {
        latitude: municipality.latitude,
        longitude: municipality.longitude
      };
      this.memoizeMunicipalityCoordinates(municipality, coords);
      return coords;
    }

    const cacheKey = this.getMunicipalityCacheKey(municipality);
    if (cacheKey && this.municipalityCoordinateCache.has(cacheKey)) {
      const cached = this.municipalityCoordinateCache.get(cacheKey);
      municipality.latitude = cached.latitude;
      municipality.longitude = cached.longitude;
      return cached;
    }

    const coords = resolveMunicipalityCoordinates(municipality);
    if (coords) {
      municipality.latitude = coords.latitude;
      municipality.longitude = coords.longitude;
      this.memoizeMunicipalityCoordinates(municipality, coords);
      return coords;
    }

    return null;
  }

  getMunicipalityCacheKey(municipality) {
    if (!municipality) {
      return null;
    }
    return (
      municipality.id ||
      municipality.municipality_id ||
      normalizeMunicipalityName(this.getLocalizedValue(municipality, 'name')) ||
      null
    );
  }

  memoizeMunicipalityCoordinates(municipality, coords) {
    const key = this.getMunicipalityCacheKey(municipality);
    if (!key || !coords) {
      return;
    }
    const rounded = {
      latitude: Number.parseFloat(coords.latitude),
      longitude: Number.parseFloat(coords.longitude)
    };
    if (Number.isNaN(rounded.latitude) || Number.isNaN(rounded.longitude)) {
      return;
    }
    this.municipalityCoordinateCache.set(key, rounded);
    this.persistMunicipalityGeocodeCache();
  }

  restoreMunicipalityGeocodeCache() {
    if (typeof window === 'undefined' || !window.sessionStorage) {
      return;
    }
    try {
      const raw = window.sessionStorage.getItem(MUNICIPALITY_GEOCODE_CACHE_KEY);
      if (!raw) {
        return;
      }
      const saved = JSON.parse(raw);
      if (!saved || typeof saved !== 'object') {
        return;
      }
      Object.entries(saved).forEach(([key, value]) => {
        if (!value) {
          return;
        }
        const latitude = Number.parseFloat(value.latitude);
        const longitude = Number.parseFloat(value.longitude);
        if (!Number.isNaN(latitude) && !Number.isNaN(longitude)) {
          this.municipalityCoordinateCache.set(key, { latitude, longitude });
        }
      });
    } catch (error) {
      console.warn('Unable to restore municipality geocode cache:', error);
    }
  }

  persistMunicipalityGeocodeCache() {
    if (typeof window === 'undefined' || !window.sessionStorage) {
      return;
    }
    try {
      const snapshot = Object.fromEntries(this.municipalityCoordinateCache);
      window.sessionStorage.setItem(MUNICIPALITY_GEOCODE_CACHE_KEY, JSON.stringify(snapshot));
    } catch (error) {
      console.warn('Unable to persist municipality geocode cache:', error);
    }
  }

  getCurrentPath() {
    if (typeof window === 'undefined' || !window.location) {
      return '';
    }
    return window.location.pathname || '';
  }

  getWizardResumeContext() {
    if (typeof window === 'undefined' || !window.history) {
      return null;
    }
    const state = window.history.state;
    if (!state || typeof state !== 'object') {
      return null;
    }
    return state;
  }

  determineWizardPath() {
    if (!this.controlledRouting) {
      return null;
    }

    if (this.currentStep <= 1) {
      return '/reports/start';
    }

    if (this.isAnonymous === true) {
      return '/reports/anonymous';
    }

    if (this.isAnonymous === false && authService.isLoggedIn()) {
      return '/citizen/reports/new';
    }

    return '/reports/start';
  }

  updateLocationPath(path) {
    if (!this.controlledRouting || !path || typeof window === 'undefined') {
      return;
    }

    const current = this.getCurrentPath();
    if (current === path) {
      return;
    }

    try {
      const state = window.history.state || {};
      window.history.replaceState(state, '', path);
    } catch (error) {
      console.warn('Unable to update report wizard path:', error);
    }
  }

  syncPathWithState() {
    const targetPath = this.determineWizardPath();
    if (targetPath) {
      this.updateLocationPath(targetPath);
    }
  }

  async fetchMunicipalityCoordinates(municipality) {
    if (!municipality) {
      return null;
    }

    const cached = this.ensureMunicipalityCoordinates(municipality);
    if (cached) {
      return cached;
    }

    const name = this.getLocalizedValue(municipality, 'name');
    const governorateLabel = this.getGovernorateDisplayLabel(this.getGovernorateKey(municipality));
    const queryParts = [name, governorateLabel, 'Tunisia'].filter(Boolean);
    if (!queryParts.length) {
      return null;
    }

    const params = new URLSearchParams({
      format: 'json',
      limit: '1',
      countrycodes: 'tn',
      q: queryParts.join(', ')
    });

    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
        headers: {
          Accept: 'application/json',
          'Accept-Language': i18next.language || 'fr'
        }
      });

      if (!response.ok) {
        throw new Error(`Geocoding failed with status ${response.status}`);
      }

      const results = await response.json();
      const [match] = Array.isArray(results) ? results : [];
      if (match && match.lat && match.lon) {
        const coords = {
          latitude: Number.parseFloat(match.lat),
          longitude: Number.parseFloat(match.lon)
        };
        if (!Number.isNaN(coords.latitude) && !Number.isNaN(coords.longitude)) {
          municipality.latitude = coords.latitude;
          municipality.longitude = coords.longitude;
          this.memoizeMunicipalityCoordinates(municipality, coords);
          return coords;
        }
      }
    } catch (error) {
      console.warn('Failed to geocode municipality:', error);
    }

    return null;
  }

  async ensureMapCentered() {
    if (!this.mapPicker || !this.mapPicker.map) {
      return;
    }

    if (this.formData.location) {
      return;
    }

    const municipality = this.getSelectedMunicipality();
    if (!municipality) {
      return;
    }

    const coords = await this.fetchMunicipalityCoordinates(municipality);
    if (coords && this.mapPicker.map) {
      this.mapPicker.map.setView([coords.latitude, coords.longitude], this.getPreferredMapZoom());
    }
  }

  normalizeGovernorateKey(governorateKey) {
    if (!governorateKey) {
      return '';
    }
    return governorateKey
      .toLowerCase()
      .normalize('NFD')
      .replace(/['’]/g, '')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
  }

  getGovernorateTranslationKey(governorateKey) {
    if (!governorateKey) {
      return null;
    }
    const slug = this.normalizeGovernorateKey(governorateKey);
    return slug ? `reports.create.fields.governorates.${slug}.name` : null;
  }

  getGovernorateCoordinates(governorateKey) {
    if (!governorateKey) {
      return null;
    }

    if (GOVERNORATE_COORDINATES[governorateKey]) {
      return GOVERNORATE_COORDINATES[governorateKey];
    }

    const normalizedTarget = this.normalizeGovernorateKey(governorateKey);
    const matchingEntry = Object.entries(GOVERNORATE_COORDINATES).find(([key]) => {
      return this.normalizeGovernorateKey(key) === normalizedTarget;
    });

    return matchingEntry ? matchingEntry[1] : null;
  }

  getGovernorateDisplayLabel(governorateKey) {
    if (!governorateKey) {
      return '';
    }

    const group = this.findGovernorateGroup(governorateKey);
    const fallback = group?.name || governorateKey;
    const translationKey = this.getGovernorateTranslationKey(governorateKey);
    return this.translateWithFallback(translationKey, fallback);
  }

  getSelectedMunicipality() {
    if (!this.formData.municipality_id) {
      return null;
    }
    return this.municipalityById.get(this.formData.municipality_id) || null;
  }

  translateWithFallback(key, fallback) {
    if (!key) {
      return fallback;
    }
    const translation = i18next.t(key, { defaultValue: fallback, fallbackLng: false });
    return translation || fallback;
  }

  updateLocationSummary() {
    const summary = document.getElementById('locationSummary');
    if (!summary) {
      return;
    }

    const t = i18next.t.bind(i18next);
    const location = this.formData.location;

    if (!location) {
      summary.innerHTML = `
        <div class="p-4 bg-neutral-gray-100 border border-neutral-gray-300 rounded-lg">
          <p class="text-sm text-neutral-gray-700">${t('reports.create.noLocationSelected')}</p>
        </div>
      `;
      return;
    }

    summary.innerHTML = `
      <div class="p-4 bg-green-50 border border-green-200 rounded-lg">
        <p class="text-green-800 font-medium">✓ ${t('reports.create.locationSelected')}</p>
        <p class="text-sm text-green-700">${t('reports.create.coordinates')}: ${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}</p>
      </div>
    `;
  }

  getPreferredMapCenter() {
    if (this.formData.location) {
      const { latitude, longitude } = this.formData.location;
      return [latitude, longitude];
    }

    const selectedMunicipality = this.getSelectedMunicipality();
    const municipalityCoords = this.ensureMunicipalityCoordinates(selectedMunicipality);
    if (municipalityCoords) {
      return [municipalityCoords.latitude, municipalityCoords.longitude];
    }

    const governorateKey = this.formData.governorate_key;
    const coordinates = this.getGovernorateCoordinates(governorateKey);
    if (coordinates) {
      return [coordinates.latitude, coordinates.longitude];
    }

    return config.map?.defaultCenter || [36.8065, 10.1815];
  }

  getPreferredMapZoom() {
    if (this.formData.location) {
      return 16;
    }

    if (this.formData.municipality_id) {
      return 13;
    }

    return config.map?.defaultZoom || 10;
  }

  clearLocationSelection() {
    this.formData.location = null;
    if (this.mapPicker) {
      if (this.mapPicker.marker && this.mapPicker.map) {
        this.mapPicker.map.removeLayer(this.mapPicker.marker);
      }
      this.mapPicker.marker = null;
      this.mapPicker.selectedLocation = null;
    }
    this.updateLocationSummary();
    this.persistDraft();
  }

  renderStep() {
    const stepContent = document.getElementById('stepContent');
    if (!stepContent) {
      return;
    }

    const loginRequired = !authService.isLoggedIn() && this.isAnonymous === false;
    const preservedStep = this.currentStep;
    if (loginRequired && this.currentStep > 1) {
      this.currentStep = 1;
    }

    if (this.mapPicker) {
      this.mapPicker.destroy();
      this.mapPicker = null;
    }

    switch (this.currentStep) {
      case 1:
        stepContent.innerHTML = this.renderSubmissionModeStep();
        console.log('[DEBUG] Step 1 rendered, calling attachSubmissionModeHandlers');
        // Use setTimeout to ensure DOM is ready
        setTimeout(() => {
          this.attachSubmissionModeHandlers();
        }, 0);
        break;
      case 2:
        stepContent.innerHTML = this.renderMunicipalityStep();
        this.attachMunicipalitySelectors();
        break;
      case 3:
        stepContent.innerHTML = this.renderLocationStep();
        this.updateLocationSummary();
        this.initMap();
        break;
      case 4:
        stepContent.innerHTML = this.renderCategoryStep();
        this.attachCategoryListeners();
        break;
      case 5:
        stepContent.innerHTML = this.renderDetailsStep();
        this.attachDetailsListeners();
        break;
      case 6:
        stepContent.innerHTML = this.renderPhotosStep();
        this.initPhotoUploader();
        break;
      default:
        break;
    }

    if (loginRequired) {
      this.initiateLoginRedirect(preservedStep);
    }

    this.syncPathWithState();
    this.persistDraft({ currentStep: preservedStep });
    this.updateProgressIndicator();
    this.updateNavigationButtons();

    if (loginRequired) {
      this.currentStep = preservedStep;
    }
  }

  updateProgressIndicator() {
    const stepsContainer = document.getElementById('wizardProgressSteps');
    if (stepsContainer) {
      stepsContainer.innerHTML = this.renderProgressSteps();
    }
    const bar = document.getElementById('wizardProgressBar');
    if (bar) {
      bar.style.width = `${this.progressPercentage()}%`;
    }
  }

  updateNavigationButtons() {
    const t = i18next.t.bind(i18next);
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');

    if (prevBtn) {
      prevBtn.disabled = this.currentStep === 1;
    }

    if (nextBtn) {
      nextBtn.textContent = this.currentStep === this.totalSteps
        ? t('reports.create.submit')
        : t('common.next');
      const requiresLogin = this.currentStep === 1 && this.isAnonymous === false && !authService.isLoggedIn();
      nextBtn.disabled = this.currentStep === 1 && (this.isAnonymous === null || requiresLogin);
    }
  }

  renderSubmissionModeStep() {
    const t = i18next.t.bind(i18next);
    const loggedIn = authService.isLoggedIn();
    const anonymousSelected = this.isAnonymous === true;
    const accountSelected = this.isAnonymous === false;

    return `
      <div>
        <h2 class="text-2xl font-bold text-dark-gray mb-4">${t('reports.create.chooseModeTitle')}</h2>
        <p class="text-neutral-gray-600 mb-6">${t('reports.create.chooseModeHint')}</p>
        <div class="grid gap-4 md:grid-cols-2">
          <button type="button" id="mode-choice-anonymous" class="mode-choice block w-full border-2 rounded-lg text-left p-5 transition-colors ${anonymousSelected ? 'border-primary-orange bg-orange-50 shadow-sm' : 'border-neutral-gray-300 hover:border-primary-orange'}">
            <div class="flex items-start gap-3">
              <span class="text-2xl" aria-hidden="true">🕵️</span>
              <div>
                <span class="block font-semibold text-dark-gray">${t('reports.create.privacyAnonymousLabel')}</span>
                <span class="text-sm text-neutral-gray-600">${t('reports.create.privacyAnonymousHint')}</span>
              </div>
            </div>
          </button>
          <button type="button" id="mode-choice-account" class="mode-choice block w-full border-2 rounded-lg text-left p-5 transition-colors ${accountSelected ? 'border-primary-orange bg-orange-50 shadow-sm' : 'border-neutral-gray-300 hover:border-primary-orange'}">
            <div class="flex items-start gap-3">
              <span class="text-2xl" aria-hidden="true">👤</span>
              <div>
                <span class="block font-semibold text-dark-gray">${t('reports.create.privacyLoginLabel')}</span>
                <span class="text-sm text-neutral-gray-600">${t('reports.create.privacyLoginHint')}</span>
                ${!loggedIn && accountSelected ? `<span class="block text-xs text-red-600 mt-2">${t('reports.create.loginRedirecting')}</span>` : ''}
              </div>
            </div>
          </button>
        </div>
      </div>
    `;
  }

  attachSubmissionModeHandlers() {
    console.log('[DEBUG] attachSubmissionModeHandlers called');
    const anonymousBtn = document.getElementById('mode-choice-anonymous');
    const accountBtn = document.getElementById('mode-choice-account');
    console.log('[DEBUG] anonymousBtn:', anonymousBtn);
    console.log('[DEBUG] accountBtn:', accountBtn);

    if (anonymousBtn) {
      anonymousBtn.addEventListener('click', () => {
        console.log('[DEBUG] Anonymous button clicked');
        this.isAnonymous = true;
        if (this.currentStep < 2) {
          this.currentStep = 2;
        }
        this.syncPathWithState();
        this.persistDraft();
        this.renderStep();
        window.scrollTo(0, 0);
      });
      console.log('[DEBUG] Anonymous button listener attached');
    }

    if (accountBtn) {
      accountBtn.addEventListener('click', (e) => {
        console.log('[DEBUG] Account button CLICKED!');
        console.log('[DEBUG] Event:', e);
        console.log('[DEBUG] this:', this);
        console.log('[DEBUG] authService:', authService);
        
        this.isAnonymous = false;
        // ensure we advance to step 2 when choosing account mode so resume goes to step 2
        if (this.currentStep < 2) {
          this.currentStep = 2;
        }
        this.syncPathWithState();
        this.persistDraft({
          targetMode: 'account',
          currentStep: this.currentStep
        });
        this.updateNavigationButtons();
        
        console.log('[DEBUG] isLoggedIn result:', authService.isLoggedIn());
        if (authService.isLoggedIn()) {
          console.log('[DEBUG] User is logged in, proceeding to step 2');
          if (this.currentStep < 2) {
            this.currentStep = 2;
          }
          this.renderStep();
          window.scrollTo(0, 0);
          return;
        }

        console.log('[DEBUG] User not logged in, calling initiateLoginRedirect');
        this.initiateLoginRedirect(2);
        console.log('[DEBUG] initiateLoginRedirect returned');
      });
      console.log('[DEBUG] Account button listener attached');
    } else {
      console.error('[DEBUG] Account button NOT FOUND!');
    }

    // CTA button inside the account card (explicit sign-in)
    const privacyLoginCta = document.getElementById('privacy-login-cta');
    privacyLoginCta?.addEventListener('click', (e) => {
      e.stopPropagation();
      // make sure the wizard is set to account mode and step 2 before redirecting
      this.isAnonymous = false;
      if (this.currentStep < 2) {
        this.currentStep = 2;
      }
      this.persistDraft({ targetMode: 'account', currentStep: this.currentStep });
      this.initiateLoginRedirect(2);
    });
  }

  renderMunicipalityStep() {
    const t = i18next.t.bind(i18next);

    if (!this.municipalities.length) {
      return `
        <div class="text-center py-12 text-neutral-gray-500">
          ${t('reports.create.errors.loadMunicipalitiesFailed')}
        </div>
      `;
    }

    if (this.formData.municipality_id && !this.formData.governorate_key) {
      const selected = this.getSelectedMunicipality();
      const inferredKey = this.getGovernorateKey(selected);
      if (inferredKey) {
        this.formData.governorate_key = inferredKey;
      }
    }

    const selectedGovernorateKey = this.formData.governorate_key;
    const selectedMunicipalityId = this.formData.municipality_id;
    const governorates = this.getGovernorates();

    const governorateOptions = [
      `<option value="">${t('reports.create.selectGovernoratePlaceholder')}</option>`,
      ...governorates.map((group) => {
        const label = this.getGovernorateDisplayLabel(group.key);
        const isSelected = this.findGovernorateGroup(selectedGovernorateKey)?.normalized === group.normalized;
        return `<option value="${group.key}" ${isSelected ? 'selected' : ''}>${label}</option>`;
      })
    ].join('');

    const municipalityOptions = selectedGovernorateKey
      ? this.getMunicipalitiesForGovernorate(selectedGovernorateKey).map((municipality) => {
          const id = municipality.id || municipality.municipality_id || '';
          const name = this.getLocalizedValue(municipality, 'name') || t('common.unknown');
          const isSelected = selectedMunicipalityId === id;
          return `<option value="${id}" ${isSelected ? 'selected' : ''}>${name}</option>`;
        })
      : [];

    const municipalitySelectOptions = [
      `<option value="">${t('reports.create.selectMunicipalityPlaceholder')}</option>`,
      ...municipalityOptions
    ].join('');

    const selectedMunicipality = selectedMunicipalityId ? this.getSelectedMunicipality() : null;
    const selectedGovernorateLabel = selectedGovernorateKey
      ? this.getGovernorateDisplayLabel(selectedGovernorateKey)
      : null;

    return `
      <div>
        <h2 class="text-2xl font-bold text-dark-gray mb-4">${t('reports.create.selectMunicipality')}</h2>
        <p class="text-neutral-gray-600 mb-6">${t('reports.create.municipalityHint')}</p>
        <div class="grid gap-6 md:grid-cols-2">
          <div>
            <label for="governorateSelect" class="block text-sm font-medium text-neutral-gray-700 mb-2">${t('reports.create.governorateLabel')}</label>
            <select id="governorateSelect" class="w-full border border-neutral-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-blue" aria-label="${t('reports.create.governorateLabel')}">
              ${governorateOptions}
            </select>
          </div>
          <div>
            <label for="municipalitySelect" class="block text-sm font-medium text-neutral-gray-700 mb-2">${t('reports.create.municipalityLabel')}</label>
            <select id="municipalitySelect" class="w-full border border-neutral-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-blue" aria-label="${t('reports.create.municipalityLabel')}" ${selectedGovernorateKey ? '' : 'disabled'}>
              ${municipalitySelectOptions}
            </select>
          </div>
        </div>
        ${selectedMunicipality ? `
          <div class="mt-6 p-4 bg-blue-50 border border-primary-blue rounded-lg">
            <p class="text-sm font-medium text-primary-blue">${t('reports.create.selectedMunicipalitySummary')}</p>
            <p class="text-sm text-dark-gray mt-1">${this.getLocalizedValue(selectedMunicipality, 'name')}</p>
            ${selectedGovernorateLabel ? `<p class="text-xs text-neutral-gray-600 mt-1">${selectedGovernorateLabel}</p>` : ''}
          </div>
        ` : ''}
      </div>
    `;
  }

  attachMunicipalitySelectors() {
    const governorateSelect = document.getElementById('governorateSelect');
    const municipalitySelect = document.getElementById('municipalitySelect');

    if (governorateSelect) {
      governorateSelect.addEventListener('change', (event) => {
        const nextGovernorateKey = event.target.value || null;
        const hasChanged = nextGovernorateKey !== this.formData.governorate_key;
        this.formData.governorate_key = nextGovernorateKey;
        if (hasChanged) {
          this.formData.municipality_id = null;
          this.clearLocationSelection();
        }
        this.persistDraft();
        this.renderStep();
      });
    }

    if (municipalitySelect) {
      municipalitySelect.addEventListener('change', (event) => {
        const previousMunicipalityId = this.formData.municipality_id;
        const municipalityId = event.target.value || null;
        this.formData.municipality_id = municipalityId;

        if (municipalityId) {
          const municipality = this.municipalityById.get(municipalityId);
          this.ensureMunicipalityCoordinates(municipality);
          const governorateKey = this.getGovernorateKey(municipality);
          if (governorateKey) {
            this.formData.governorate_key = governorateKey;
          }
          void this.fetchMunicipalityCoordinates(municipality);
        }

        if (municipalityId !== previousMunicipalityId) {
          this.clearLocationSelection();
        }

        this.persistDraft();
        this.renderStep();
      });
    }
  }

  initiateLoginRedirect(resumeStep = this.currentStep) {
    console.log('[REDIRECT] initiateLoginRedirect called with step:', resumeStep);
    console.log('[REDIRECT] pendingLoginRedirect:', this.pendingLoginRedirect);
    if (this.pendingLoginRedirect) {
      console.log('[REDIRECT] pendingLoginRedirect is true, returning');
      return;
    }
    const t = i18next.t.bind(i18next);
    this.pendingLoginRedirect = true;
    this.preserveDraftOnLeave = true;
    console.log('[REDIRECT] Calling setWizardRedirect');
    try {
      setWizardRedirect('/citizen/reports/new', {
        currentStep: resumeStep,
        wizardResume: true,
        isAnonymous: false
      });
      console.log('[REDIRECT] setWizardRedirect completed');
    } catch (error) {
      console.error('[REDIRECT] setWizardRedirect error:', error);
    }
    console.log('[REDIRECT] Showing toast');
    try {
      showToast(t('reports.create.loginRedirecting'), 'info');
      console.log('[REDIRECT] Toast shown');
    } catch (error) {
      console.error('[REDIRECT] showToast error:', error);
    }
    console.log('[REDIRECT] REDIRECTING NOW with window.location.href');
    window.location.href = '/auth/login';
    console.log('[REDIRECT] window.location.href executed (this may not print)');
  }

  renderLocationStep() {
    const t = i18next.t.bind(i18next);
    const selectedMunicipality = this.getSelectedMunicipality();
    const selectedGovernorateKey = this.formData.governorate_key;
    const selectedGovernorateLabel = selectedGovernorateKey
      ? this.getGovernorateDisplayLabel(selectedGovernorateKey)
      : null;

    return `
      <div>
        <h2 class="text-2xl font-bold text-dark-gray mb-4">${t('reports.create.pinLocation')}</h2>
        <p class="text-neutral-gray-600 mb-6">${t('reports.create.locationHint')}</p>
        ${selectedMunicipality ? `
          <div class="mb-4 p-4 bg-blue-50 border border-blue-100 rounded-lg">
            <p class="text-sm font-medium text-primary-blue">${t('reports.create.locationMunicipalitySummary')}</p>
            <p class="text-sm text-dark-gray mt-1">${this.getLocalizedValue(selectedMunicipality, 'name')}</p>
            ${selectedGovernorateLabel ? `<p class="text-xs text-neutral-gray-600 mt-1">${selectedGovernorateLabel}</p>` : ''}
          </div>
        ` : ''}
        <div id="mapContainer" class="w-full h-96 rounded-lg shadow-sm"></div>
        <div id="locationSummary" class="mt-4"></div>
      </div>
    `;
  }

  initMap() {
    setTimeout(() => {
      this.mapPicker = new MapPicker('mapContainer', {
        center: this.getPreferredMapCenter(),
        zoom: this.getPreferredMapZoom(),
        onLocationSelect: (location) => {
          this.formData.location = location;
          this.updateLocationSummary();
          this.persistDraft();
        }
      });
      this.mapPicker.init();

      if (!this.mapPicker) {
        return;
      }

      if (this.formData.location) {
        this.mapPicker.setLocation(this.formData.location.latitude, this.formData.location.longitude, { emit: false });
      } else {
        const municipality = this.getSelectedMunicipality();
        const municipalityCoords = this.ensureMunicipalityCoordinates(municipality);
        if (municipalityCoords) {
          this.mapPicker.map?.setView([municipalityCoords.latitude, municipalityCoords.longitude], this.getPreferredMapZoom());
        } else if (this.mapPicker.map) {
          const coordinates = this.getGovernorateCoordinates(this.formData.governorate_key);
          if (coordinates) {
            this.mapPicker.map.setView([coordinates.latitude, coordinates.longitude], this.getPreferredMapZoom());
          }
          void this.ensureMapCentered();
        }
      }

      this.updateLocationSummary();
    }, 100);
  }

  renderCategoryStep() {
    const t = i18next.t.bind(i18next);

    if (!this.categories || !this.categories.length) {
      return `
        <div class="text-center py-12 text-neutral-gray-500">
          ${t('reports.create.errors.loadCategoriesFailed')}
        </div>
      `;
    }

    const cards = this.categories.map((cat) => {
      const id = cat.id || cat.category_id || '';
      const name = cat.name || this.getLocalizedValue(cat, 'name');
      const description = cat.description || this.getLocalizedValue(cat, 'description');
      const isSelected = this.formData.category_id === id;

      return `
        <div class="category-card p-5 border-2 rounded-lg cursor-pointer transition-colors ${isSelected ? 'border-primary-orange bg-orange-50' : 'border-neutral-gray-300 hover-border-primary-orange'}" data-category-id="${id}">
          <div class="flex items-start gap-3">
            <div class="text-3xl">${this.getCategoryIcon(name)}</div>
            <div class="flex-1">
              <h3 class="font-semibold text-dark-gray">${name || t('common.unknown')}</h3>
              ${description ? `<p class="text-sm text-neutral-gray-600 mt-1">${description}</p>` : ''}
            </div>
            ${isSelected ? '<span class="text-primary-orange">✓</span>' : ''}
          </div>
        </div>
      `;
    }).join('');

    return `
      <div>
        <h2 class="text-2xl font-bold text-dark-gray mb-4">${t('reports.create.selectCategory')}</h2>
        <p class="text-neutral-gray-600 mb-6">${t('reports.create.categoryHint')}</p>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${cards}
        </div>
      </div>
    `;
  }

  getCategoryIcon(categoryName) {
    const icons = {
      'Trous': '🕳️',
      'Éclairage': '💡',
      'Propreté': '🗑️',
      'Déchets': '♻️',
      'Stationnement': '🚗',
      'Bruit': '🔊',
      'Voirie': '🛣️',
      'Végétation': '🌳',
      'Signalisation': '🚦',
      'Sécurité': '⚠️'
    };
    return icons[categoryName] || '📋';
  }

  attachCategoryListeners() {
    document.querySelectorAll('.category-card').forEach((card) => {
      card.addEventListener('click', () => {
        const categoryId = card.dataset.categoryId;
        this.formData.category_id = categoryId;
        this.persistDraft();
        this.renderStep();
      });
    });
  }

  renderDetailsStep() {
    const t = i18next.t.bind(i18next);

    return `
      <div>
        <h2 class="text-2xl font-bold text-dark-gray mb-4">${t('reports.create.addDetails')}</h2>
        <p class="text-neutral-gray-600 mb-6">${t('reports.create.detailsHint')}</p>
        <div class="space-y-6">
          <div>
            <label for="reportTitle" class="block text-sm font-medium text-dark-gray mb-2">
              ${t('reports.create.titleLabel')} *
            </label>
            <input type="text" id="reportTitle" class="input-field" placeholder="${t('reports.create.titlePlaceholder')}" value="${this.formData.title}" maxlength="50">
            <p class="text-xs text-neutral-gray-500 mt-1">${t('reports.create.titleHint')}</p>
          </div>
          <div>
            <label for="reportDescription" class="block text-sm font-medium text-dark-gray mb-2">
              ${t('reports.create.descriptionLabel')} *
            </label>
            <textarea id="reportDescription" rows="6" class="input-field" placeholder="${t('reports.create.descriptionPlaceholder')}" maxlength="500">${this.formData.description}</textarea>
            <p class="text-xs text-neutral-gray-500 mt-1">${t('reports.create.descriptionHint')}</p>
          </div>
        </div>
      </div>
    `;
  }

  attachDetailsListeners() {
    const titleInput = document.getElementById('reportTitle');
    const descriptionInput = document.getElementById('reportDescription');

    titleInput?.addEventListener('input', (event) => {
      this.formData.title = event.target.value;
      this.persistDraft();
    });

    descriptionInput?.addEventListener('input', (event) => {
      this.formData.description = event.target.value;
      this.persistDraft();
    });
  }

  renderPhotosStep() {
    const t = i18next.t.bind(i18next);
    const loggedIn = authService.isLoggedIn();

    const modeLabel = this.isAnonymous
      ? t('reports.create.privacyAnonymousLabel')
      : t('reports.create.privacyLoginLabel');

    const modeDescription = this.isAnonymous
      ? t('reports.create.privacyAnonymousHint')
      : loggedIn
        ? t('reports.create.privacyAccountNotice')
        : t('reports.create.privacyLoginHint');

    const lockNotice = t('reports.create.modeLockNotice', {
      defaultValue: 'This option can no longer be changed at this step.'
    });

    const privacyContent = `
      <div class="space-y-2" role="status">
        <p class="font-medium text-dark-gray">${modeLabel}</p>
        <p class="text-sm text-neutral-gray-600">${modeDescription}</p>
        <p class="text-xs text-neutral-gray-500">${lockNotice}</p>
      </div>
    `;

    return `
      <div>
        <h2 class="text-2xl font-bold text-dark-gray mb-4">${t('reports.create.addPhotos')}</h2>
        <p class="text-neutral-gray-600 mb-6">${t('reports.create.photosHint')}</p>
        <div id="photoUploadContainer"></div>
        <div class="mt-8 p-6 bg-blue-50 border border-blue-100 rounded-lg">
          <h3 class="text-lg font-semibold text-dark-gray mb-3">${t('reports.create.privacyTitle')}</h3>
          ${privacyContent}
        </div>
      </div>
    `;
  }

  initPhotoUploader() {
    const container = document.getElementById('photoUploadContainer');
    if (!container) {
      return;
    }

    container.innerHTML = '<div id="photoUploader"></div>';

    if (!this.photoUploader) {
      this.photoUploader = new PhotoUploader('photoUploader', {
        maxPhotos: config.maxPhotosPerReport,
        onChange: (photos) => {
          this.formData.photos = photos;
        }
      });
    } else {
      this.photoUploader.containerId = 'photoUploader';
    }

    this.photoUploader.render();
    window.photoUploader = this.photoUploader;
  }

  async nextStep() {
    if (!this.validateStep()) {
      return;
    }

    if (this.currentStep < this.totalSteps) {
      this.currentStep += 1;
      this.syncPathWithState();
      this.persistDraft();
      this.renderStep();
      window.scrollTo(0, 0);
      return;
    }

    await this.submitReport();
  }

  prevStep() {
    if (this.currentStep === 1) {
      this.preserveDraftOnLeave = false;
      this.handleBeforeUnload = () => {
        if (!this.preserveDraftOnLeave) {
          clearWizardDraft();
        }
      };
      window.addEventListener('beforeunload', this.handleBeforeUnload);
      this.syncPathWithState();
      return;
    }
    this.currentStep -= 1;
    this.syncPathWithState();
    this.persistDraft();
    this.renderStep();
    window.scrollTo(0, 0);
  }

  validateStep() {
    const t = i18next.t.bind(i18next);

    switch (this.currentStep) {
      case 1:
        if (this.isAnonymous === null) {
          showToast(t('reports.create.errors.selectSubmissionMode'), 'error');
          return false;
        }
        if (this.isAnonymous === false && !authService.isLoggedIn()) {
          this.persistDraft({ targetMode: 'account' });
          this.initiateLoginRedirect(Math.max(this.currentStep, 2));
          return false;
        }
        break;
      case 2:
        if (!this.formData.municipality_id) {
          showToast(t('reports.create.errors.selectMunicipality'), 'error');
          return false;
        }
        break;
      case 3:
        if (!this.formData.location) {
          showToast(t('reports.create.errors.selectLocation'), 'error');
          return false;
        }
        break;
      case 4:
        if (!this.formData.category_id) {
          showToast(t('reports.create.errors.selectCategory'), 'error');
          return false;
        }
        break;
      case 5: {
        const title = this.formData.title.trim();
        const description = this.formData.description.trim();
        if (!title) {
          showToast(t('reports.create.errors.enterTitle'), 'error');
          return false;
        }
        if (!description) {
          showToast(t('reports.create.errors.enterDescription'), 'error');
          return false;
        }
        if (title.length < 10) {
          showToast(t('reports.create.errors.titleTooShort'), 'error');
          return false;
        }
        if (description.length < 50) {
          showToast(t('reports.create.errors.descriptionTooShort'), 'error');
          return false;
        }
        break;
      }
      case 6: {
        const photos = (this.photoUploader && typeof this.photoUploader.getPhotos === 'function')
          ? this.photoUploader.getPhotos()
          : (this.formData.photos || []);
        if (!photos || photos.length === 0) {
          showToast(t('reports.create.errors.photosRequired'), 'error');
          return false;
        }
        break;
      }
      default:
        break;
    }

    return true;
  }

  async submitReport() {
    const t = i18next.t.bind(i18next);

    showLoading(t('reports.create.submitting'));

    try {
      const photos = await this.preparePhotoPayloads();

      const payload = {
        is_anonymous: this.isAnonymous === true,
        municipality_id: this.formData.municipality_id,
        category_id: this.formData.category_id,
        title: this.formData.title.trim(),
        description: this.formData.description.trim(),
        latitude: this.formData.location.latitude,
        longitude: this.formData.location.longitude,
        photos
      };

      const response = await apiService.reports.create(payload);
      const data = response?.data || {};

      hideLoading();

      showToast(t('reports.create.success'), 'success');
      clearWizardDraft();

      const caseId = data.case_id;
      if (this.isAnonymous === false) {
        consumeWizardRedirect();
        this.renderCitizenSuccess(caseId);
        return;
      }

      this.renderAnonymousSuccess(caseId);
    } catch (error) {
      hideLoading();
      console.error('Failed to submit report:', error);
      const message = error.response?.data?.message || error.message;
      showToast(message || t('reports.create.errors.submitFailed'), 'error');
    }
  }

  async preparePhotoPayloads() {
    const files = this.photoUploader && typeof this.photoUploader.getPhotos === 'function'
      ? this.photoUploader.getPhotos()
      : [];
    if (!files?.length) {
      return [];
    }

    const payloads = [];
    for (const file of files) {
      const dataUrl = await this.readFileAsDataUrl(file);
      payloads.push({
        data: dataUrl,
        filename: file.name,
        type: 'report'
      });
    }
    return payloads;
  }

  readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  }

  renderAnonymousSuccess(caseId) {
    const t = i18next.t.bind(i18next);
    const target = document.getElementById('app');
    if (!target) {
      router.navigate('/');
      return;
    }

    const copyLabel = t('reports.create.copyCaseId', { defaultValue: 'Copier le numéro' });
    const caseMarkup = caseId ? `
      <div class="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <div class="flex items-center justify-between gap-4">
          <div>
            <p class="text-sm text-neutral-gray-600">${t('reports.details.reportId')}</p>
            <p class="text-lg font-semibold text-primary-blue">#${caseId}</p>
          </div>
          <button id="anonymousCopyCaseId" class="btn-secondary text-xs px-3 py-1 whitespace-nowrap">${copyLabel}</button>
        </div>
      </div>
    ` : '';

    target.innerHTML = `
      <div class="min-h-screen bg-light-gray flex items-center justify-center py-12">
        <div class="bg-white rounded-xl shadow-sm p-8 max-w-xl mx-auto text-center">
          <h1 class="text-3xl font-bold text-dark-gray mb-4">${t('reports.create.success')}</h1>
          <p class="text-neutral-gray-600 mb-6">${t('reports.create.anonymousSubmitInfo')}</p>
          ${caseMarkup}
          <button id="anonymousReturnHome" class="btn-primary w-full">${t('common.back')}</button>
        </div>
      </div>
    `;

    document.getElementById('anonymousReturnHome')?.addEventListener('click', () => router.navigate('/'));
    document.getElementById('anonymousCopyCaseId')?.addEventListener('click', () => {
      void this.copyCaseIdToClipboard(caseId);
    });
  }

  async copyCaseIdToClipboard(caseId) {
    if (!caseId) {
      return;
    }
    const t = i18next.t.bind(i18next);
    const toastMessage = t('reports.create.caseIdCopied', { defaultValue: 'Numéro copié dans le presse-papiers.' });
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(caseId);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = caseId;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'absolute';
        textarea.style.left = '-9999px';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      showToast(toastMessage, 'success');
    } catch (error) {
      console.warn('Failed to copy case id:', error);
      showToast(toastMessage, 'success');
    }
  }

  renderCitizenSuccess(caseId) {
    const t = i18next.t.bind(i18next);
    const target = document.getElementById('app');
    if (!target) {
      router.navigate('/citizen/dashboard');
      return;
    }

    const copyLabel = t('reports.create.copyCaseId', { defaultValue: 'Copier le numéro' });
    const caseMarkup = caseId ? `
      <div class="mb-6 p-4 bg-blue-50 border border-blue-100 rounded-lg">
        <div class="flex items-center justify-between gap-4">
          <div>
            <p class="text-sm text-neutral-gray-600">${t('reports.details.reportId')}</p>
            <p class="text-lg font-semibold text-primary-blue">#${caseId}</p>
          </div>
          <button id="citizenSuccessCopyCaseId" class="btn-secondary text-xs px-3 py-1 whitespace-nowrap">${copyLabel}</button>
        </div>
      </div>
    ` : '';

    const infoText = t('reports.create.citizenSubmitInfo', { defaultValue: 'Vous pouvez copier ce numéro pour référence.' });
    const homeLabel = t('common.home', { defaultValue: 'Accueil' });
    const dashboardLabel = t('citizen.dashboard.title', { defaultValue: 'Dashboard citoyen' });

    target.innerHTML = `
      <div class="min-h-screen bg-light-gray flex items-center justify-center py-12">
        <div class="bg-white rounded-xl shadow-sm p-8 max-w-xl mx-auto text-center space-y-6">
          <h1 class="text-3xl font-bold text-dark-gray">${t('reports.create.success')}</h1>
          <p class="text-neutral-gray-600">${infoText}</p>
          ${caseMarkup}
          <div class="flex gap-4 flex-wrap">
            <button id="citizenSuccessReturnHome" class="btn-secondary flex-1">${homeLabel}</button>
            <button id="citizenSuccessGoDashboard" class="btn-primary flex-1">${dashboardLabel}</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('citizenSuccessReturnHome')?.addEventListener('click', () => {
      router.navigate('/');
    });
    document.getElementById('citizenSuccessGoDashboard')?.addEventListener('click', () => {
      router.navigate('/citizen/dashboard');
    });
    document.getElementById('citizenSuccessCopyCaseId')?.addEventListener('click', () => {
      void this.copyCaseIdToClipboard(caseId);
    });
  }

  getLocalizedValue(entity, baseKey) {
    if (!entity) {
      return '';
    }

    if (entity[baseKey]) {
      return entity[baseKey];
    }

    const lang = (i18next.language || 'fr').split('-')[0];
    const byLang = {
      fr: entity[`${baseKey}_fr`],
      en: entity[`${baseKey}_en`],
      ar: entity[`${baseKey}_ar`]
    };

    if (lang === 'ar' && byLang.ar) {
      return byLang.ar;
    }
    if (lang === 'en' && byLang.en) {
      return byLang.en;
    }
    return byLang.fr || byLang.en || byLang.ar || '';
  }

  destroy() {
    if (this.mapPicker) {
      this.mapPicker.destroy();
      this.mapPicker = null;
    }
    if (this.photoUploader) {
      this.photoUploader = null;
      delete window.photoUploader;
    }
    if (this.handleBeforeUnload) {
      window.removeEventListener('beforeunload', this.handleBeforeUnload);
      this.handleBeforeUnload = null;
    }

    if (!this.preserveDraftOnLeave && !hasWizardRedirect()) {
      clearWizardDraft();
    }
  }
}

export default ReportWizard;
