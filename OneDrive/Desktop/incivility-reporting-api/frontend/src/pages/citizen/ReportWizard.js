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

export const ReportWizard = {
  currentStep: 1,
  totalSteps: 5,
  formData: {
    municipality_id: null,
    location: null,
    category_id: null,
    title: '',
    description: '',
    photos: []
  },
  municipalities: [],
  categories: [],
  mapPicker: null,
  photoUploader: null,

  async render() {
    const t = i18next.t.bind(i18next);
    
    return `
      <div class="min-h-screen bg-light-gray py-8">
        <div class="max-w-4xl mx-auto px-4">
          <!-- Header -->
          <div class="mb-8">
            <button onclick="history.back()" class="text-primary-blue hover:text-blue-700 mb-4">
              ← ${t('common.back')}
            </button>
            <h1 class="text-3xl font-bold text-dark-gray">${t('reports.create.title')}</h1>
            <p class="text-neutral-gray-600 mt-2">${t('reports.create.subtitle')}</p>
          </div>

          <!-- Progress Indicator -->
          <div class="bg-white rounded-lg shadow-sm p-6 mb-6">
            <div class="flex items-center justify-between mb-4">
              ${this.renderProgressSteps()}
            </div>
            <div class="w-full bg-neutral-gray-200 rounded-full h-2">
              <div class="bg-primary-blue h-2 rounded-full transition-all duration-300" style="width: ${(this.currentStep / this.totalSteps) * 100}%"></div>
            </div>
          </div>

          <!-- Step Content -->
          <div class="bg-white rounded-lg shadow-sm p-8">
            <div id="stepContent"></div>

            <!-- Navigation Buttons -->
            <div class="flex justify-between mt-8 pt-6 border-t border-neutral-gray-200">
              <button 
                id="prevBtn" 
                class="btn-secondary"
                ${this.currentStep === 1 ? 'disabled' : ''}
              >
                ${t('common.previous')}
              </button>
              <button 
                id="nextBtn" 
                class="btn-primary"
              >
                ${this.currentStep === this.totalSteps ? t('reports.create.submit') : t('common.next')}
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  renderProgressSteps() {
    const t = i18next.t.bind(i18next);
    const steps = [
      { num: 1, label: t('reports.create.steps.municipality') },
      { num: 2, label: t('reports.create.steps.location') },
      { num: 3, label: t('reports.create.steps.category') },
      { num: 4, label: t('reports.create.steps.details') },
      { num: 5, label: t('reports.create.steps.photos') }
    ];

    return steps.map(step => {
      const isActive = step.num === this.currentStep;
      const isComplete = step.num < this.currentStep;
      
      return `
        <div class="flex-1 text-center">
          <div class="flex flex-col items-center">
            <div class="w-10 h-10 rounded-full flex items-center justify-center font-semibold mb-2
              ${isComplete ? 'bg-green-500 text-white' : isActive ? 'bg-primary-blue text-white' : 'bg-neutral-gray-200 text-neutral-gray-600'}">
              ${isComplete ? '✓' : step.num}
            </div>
            <span class="text-xs ${isActive ? 'text-primary-blue font-semibold' : 'text-neutral-gray-600'}">${step.label}</span>
          </div>
        </div>
      `;
    }).join('');
  },

  async init() {
    const app = document.getElementById('app');
    app.innerHTML = await this.render();

    // Load data
    await this.loadMunicipalities();
    await this.loadCategories();

    // Render first step
    this.renderStep();

    // Attach navigation listeners
    document.getElementById('prevBtn')?.addEventListener('click', () => this.prevStep());
    document.getElementById('nextBtn')?.addEventListener('click', () => this.nextStep());
  },

  async loadMunicipalities() {
    try {
      const response = await apiService.municipalities.getAll();
      this.municipalities = response.data.municipalities || [];
    } catch (error) {
      console.error('Failed to load municipalities:', error);
      showToast(i18next.t('reports.create.errors.loadMunicipalitiesFailed'), 'error');
    }
  },

  async loadCategories() {
    try {
      const response = await apiService.categories.getAll();
      this.categories = response.data.categories || [];
    } catch (error) {
      console.error('Failed to load categories:', error);
      showToast(i18next.t('reports.create.errors.loadCategoriesFailed'), 'error');
    }
  },

  renderStep() {
    const stepContent = document.getElementById('stepContent');
    if (!stepContent) return;

    // Clean up previous step
    if (this.mapPicker) {
      this.mapPicker.destroy();
      this.mapPicker = null;
    }

    switch (this.currentStep) {
      case 1:
        stepContent.innerHTML = this.renderMunicipalityStep();
        this.attachMunicipalityListeners();
        break;
      case 2:
        stepContent.innerHTML = this.renderLocationStep();
        this.initMap();
        break;
      case 3:
        stepContent.innerHTML = this.renderCategoryStep();
        this.attachCategoryListeners();
        break;
      case 4:
        stepContent.innerHTML = this.renderDetailsStep();
        this.attachDetailsListeners();
        break;
      case 5:
        stepContent.innerHTML = this.renderPhotosStep();
        this.initPhotoUploader();
        break;
    }

    // Update progress
    const progressContainer = document.querySelector('.bg-white.rounded-lg.shadow-sm.p-6.mb-6');
    if (progressContainer) {
      const firstChild = progressContainer.firstElementChild;
      if (firstChild) {
        firstChild.innerHTML = this.renderProgressSteps();
      }
    }
  },

  renderMunicipalityStep() {
    const t = i18next.t.bind(i18next);
    return `
      <div>
        <h2 class="text-2xl font-bold text-dark-gray mb-4">${t('reports.create.selectMunicipality')}</h2>
        <p class="text-neutral-gray-600 mb-6">${t('reports.create.municipalityHint')}</p>
        
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${this.municipalities.map(muni => `
            <div class="municipality-card p-4 border-2 rounded-lg cursor-pointer hover:border-primary-blue transition-colors
              ${this.formData.municipality_id === muni.id ? 'border-primary-blue bg-blue-50' : 'border-neutral-gray-300'}"
              data-municipality-id="${muni.id}">
              <div class="flex items-center gap-3">
                <div class="text-3xl">🏛️</div>
                <div class="flex-1">
                  <h3 class="font-semibold text-dark-gray">${muni.name}</h3>
                  <p class="text-sm text-neutral-gray-600">${muni.governorate || ''}</p>
                </div>
                ${this.formData.municipality_id === muni.id ? '<span class="text-primary-blue">✓</span>' : ''}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  attachMunicipalityListeners() {
    document.querySelectorAll('.municipality-card').forEach(card => {
      card.addEventListener('click', (e) => {
        const municipalityId = parseInt(card.dataset.municipalityId);
        this.formData.municipality_id = municipalityId;
        this.renderStep();
      });
    });
  },

  renderLocationStep() {
    const t = i18next.t.bind(i18next);
    return `
      <div>
        <h2 class="text-2xl font-bold text-dark-gray mb-4">${t('reports.create.pinLocation')}</h2>
        <p class="text-neutral-gray-600 mb-6">${t('reports.create.locationHint')}</p>
        
        <div id="mapContainer" class="w-full h-96 rounded-lg shadow-sm"></div>
        
        ${this.formData.location ? `
          <div class="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
            <p class="text-green-800 font-medium">✓ ${t('reports.create.locationSelected')}</p>
            <p class="text-sm text-green-700">
              ${t('reports.create.coordinates')}: ${this.formData.location.latitude.toFixed(6)}, ${this.formData.location.longitude.toFixed(6)}
            </p>
          </div>
        ` : ''}
      </div>
    `;
  },

  initMap() {
    setTimeout(() => {
      this.mapPicker = new MapPicker('mapContainer', {
        center: [36.8065, 10.1815],
        zoom: 10,
        onLocationSelect: (location) => {
          this.formData.location = location;
          this.renderStep();
        }
      });
      this.mapPicker.init();

      // Restore previous location
      if (this.formData.location) {
        this.mapPicker.setLocation(this.formData.location.latitude, this.formData.location.longitude);
      }
    }, 100);
  },

  renderCategoryStep() {
    const t = i18next.t.bind(i18next);
    return `
      <div>
        <h2 class="text-2xl font-bold text-dark-gray mb-4">${t('reports.create.selectCategory')}</h2>
        <p class="text-neutral-gray-600 mb-6">${t('reports.create.categoryHint')}</p>
        
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${this.categories.map(cat => `
            <div class="category-card p-5 border-2 rounded-lg cursor-pointer hover:border-primary-orange transition-colors
              ${this.formData.category_id === cat.id ? 'border-primary-orange bg-orange-50' : 'border-neutral-gray-300'}"
              data-category-id="${cat.id}">
              <div class="flex items-start gap-3">
                <div class="text-3xl">${this.getCategoryIcon(cat.name)}</div>
                <div class="flex-1">
                  <h3 class="font-semibold text-dark-gray">${cat.name}</h3>
                  ${cat.description ? `<p class="text-sm text-neutral-gray-600 mt-1">${cat.description}</p>` : ''}
                </div>
                ${this.formData.category_id === cat.id ? '<span class="text-primary-orange">✓</span>' : ''}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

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
  },

  attachCategoryListeners() {
    document.querySelectorAll('.category-card').forEach(card => {
      card.addEventListener('click', () => {
        const categoryId = parseInt(card.dataset.categoryId);
        this.formData.category_id = categoryId;
        this.renderStep();
      });
    });
  },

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
            <input
              type="text"
              id="reportTitle"
              class="input-field"
              placeholder="${t('reports.create.titlePlaceholder')}"
              value="${this.formData.title}"
              maxlength="100"
            >
            <p class="text-xs text-neutral-gray-500 mt-1">${t('reports.create.titleHint')}</p>
          </div>
          
          <div>
            <label for="reportDescription" class="block text-sm font-medium text-dark-gray mb-2">
              ${t('reports.create.descriptionLabel')} *
            </label>
            <textarea
              id="reportDescription"
              rows="6"
              class="input-field"
              placeholder="${t('reports.create.descriptionPlaceholder')}"
              maxlength="500"
            >${this.formData.description}</textarea>
            <p class="text-xs text-neutral-gray-500 mt-1">${t('reports.create.descriptionHint')}</p>
          </div>
        </div>
      </div>
    `;
  },

  attachDetailsListeners() {
    const titleInput = document.getElementById('reportTitle');
    const descInput = document.getElementById('reportDescription');

    titleInput?.addEventListener('input', (e) => {
      this.formData.title = e.target.value;
    });

    descInput?.addEventListener('input', (e) => {
      this.formData.description = e.target.value;
    });
  },

  renderPhotosStep() {
    const t = i18next.t.bind(i18next);
    return `
      <div>
        <h2 class="text-2xl font-bold text-dark-gray mb-4">${t('reports.create.addPhotos')}</h2>
        <p class="text-neutral-gray-600 mb-6">${t('reports.create.photosHint')}</p>
        
        <div id="photoUploadContainer"></div>
      </div>
    `;
  },

  initPhotoUploader() {
    setTimeout(() => {
      const container = document.getElementById('photoUploadContainer');
      if (container) {
        container.innerHTML = '<div id="photoUploader"></div>';
        
        this.photoUploader = new PhotoUploader('photoUploader', {
          maxPhotos: 10,
          onChange: (photos) => {
            this.formData.photos = photos;
          }
        });
        
        // Make it globally accessible for remove button
        window.photoUploader = this.photoUploader;
        
        this.photoUploader.render();
      }
    }, 100);
  },

  async nextStep() {
    // Validate current step
    if (!this.validateStep()) {
      return;
    }

    if (this.currentStep < this.totalSteps) {
      this.currentStep++;
      this.renderStep();
      window.scrollTo(0, 0);
    } else {
      // Submit report
      await this.submitReport();
    }
  },

  prevStep() {
    if (this.currentStep > 1) {
      this.currentStep--;
      this.renderStep();
      window.scrollTo(0, 0);
    }
  },

  validateStep() {
    const t = i18next.t.bind(i18next);

    switch (this.currentStep) {
      case 1:
        if (!this.formData.municipality_id) {
          showToast(t('reports.create.errors.selectMunicipality'), 'error');
          return false;
        }
        break;
      case 2:
        if (!this.formData.location) {
          showToast(t('reports.create.errors.selectLocation'), 'error');
          return false;
        }
        break;
      case 3:
        if (!this.formData.category_id) {
          showToast(t('reports.create.errors.selectCategory'), 'error');
          return false;
        }
        break;
      case 4:
        if (!this.formData.title.trim()) {
          showToast(t('reports.create.errors.enterTitle'), 'error');
          return false;
        }
        if (!this.formData.description.trim()) {
          showToast(t('reports.create.errors.enterDescription'), 'error');
          return false;
        }
        if (this.formData.title.length < 5) {
          showToast(t('reports.create.errors.titleTooShort'), 'error');
          return false;
        }
        if (this.formData.description.length < 10) {
          showToast(t('reports.create.errors.descriptionTooShort'), 'error');
          return false;
        }
        break;
      case 5:
        // Photos are optional
        break;
    }

    return true;
  },

  async submitReport() {
    const t = i18next.t.bind(i18next);
    showLoading(t('reports.create.submitting'));

    try {
      // Prepare form data
      const formData = new FormData();
      formData.append('municipality_id', this.formData.municipality_id);
      formData.append('category_id', this.formData.category_id);
      formData.append('title', this.formData.title);
      formData.append('description', this.formData.description);
      formData.append('latitude', this.formData.location.latitude);
      formData.append('longitude', this.formData.location.longitude);

      // Add photos
      const photos = this.photoUploader?.getPhotos() || [];
      photos.forEach((photo, index) => {
        formData.append('photos', photo);
      });

      // Submit
      const response = await apiService.reports.create(formData);

      hideLoading();
      showToast(t('reports.create.success'), 'success');

      // Redirect to report details or my reports
      setTimeout(() => {
        router.navigateTo(`/citizen/reports/${response.report_id}`);
      }, 1500);

    } catch (error) {
      hideLoading();
      console.error('Failed to submit report:', error);
      showToast(error.message || t('reports.create.errors.submitFailed'), 'error');
    }
  }
};

export default ReportWizard;
