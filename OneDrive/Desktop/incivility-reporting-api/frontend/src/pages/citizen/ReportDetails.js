/**
 * Report Details Page
 * Full view of a single report with map, photos, timeline, and comments
 */

import i18next from 'i18next';
import L from 'leaflet';
import apiService from '../../services/api';
import { StatusBadge, SeverityBadge } from '../../components/StatusBadge';
import { formatDate, getRelativeTime } from '../../utils/dateFormatter';
import { showToast } from '../../utils/toast';
import { showLoading, hideLoading } from '../../utils/loading';

export class ReportDetails {
  constructor(reportId) {
    this.reportId = reportId;
    this.report = null;
    this.map = null;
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

    return `
      <div class="min-h-screen bg-light-gray py-8">
        <div class="max-w-6xl mx-auto px-4">
          <!-- Header -->
          <div class="mb-6">
            <button onclick="history.back()" class="text-primary-blue hover:text-blue-700 mb-4">
              ← ${t('common.back')}
            </button>
            <div class="flex justify-between items-start">
              <div>
                <div class="flex items-center gap-2 mb-2">
                  ${StatusBadge(this.report.status)}
                  ${this.report.severity ? SeverityBadge(this.report.severity) : ''}
                </div>
                <h1 class="text-3xl font-bold text-dark-gray">${this.report.title}</h1>
                <p class="text-neutral-gray-600 mt-2">
                  ${t('reports.reportedOn')} ${formatDate(this.report.created_at, 'long')}
                </p>
              </div>
              ${this.report.status === 'pending' ? `
                <button class="btn-secondary text-sm">
                  ${t('reports.details.editReport')}
                </button>
              ` : ''}
            </div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <!-- Main Content -->
            <div class="lg:col-span-2 space-y-6">
              <!-- Description -->
              <div class="card">
                <h2 class="text-xl font-semibold text-dark-gray mb-4">${t('reports.details.description')}</h2>
                <p class="text-neutral-gray-700 whitespace-pre-wrap">${this.report.description}</p>
              </div>

              <!-- Photos -->
              ${this.report.photos && this.report.photos.length > 0 ? `
                <div class="card">
                  <h2 class="text-xl font-semibold text-dark-gray mb-4">
                    ${t('reports.details.photos')} (${this.report.photos.length})
                  </h2>
                  <div class="grid grid-cols-2 md:grid-cols-3 gap-4">
                    ${this.report.photos.map((photo, index) => `
                      <div class="cursor-pointer" onclick="window.openPhotoLightbox(${index})">
                        <img 
                          src="${photo}" 
                          alt="Photo ${index + 1}"
                          class="w-full h-40 object-cover rounded-lg hover:opacity-90 transition-opacity"
                        >
                      </div>
                    `).join('')}
                  </div>
                </div>
              ` : ''}

              <!-- Map -->
              <div class="card">
                <h2 class="text-xl font-semibold text-dark-gray mb-4">${t('reports.details.location')}</h2>
                <div id="reportMap" class="w-full h-80 rounded-lg"></div>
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

            <!-- Sidebar -->
            <div class="space-y-6">
              <!-- Report Info -->
              <div class="card">
                <h3 class="font-semibold text-dark-gray mb-4">${t('reports.details.reportInfo')}</h3>
                <div class="space-y-3 text-sm">
                  <div class="flex justify-between">
                    <span class="text-neutral-gray-600">${t('reports.details.reportId')}</span>
                    <span class="font-medium text-dark-gray">#${this.report.id}</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-neutral-gray-600">${t('reports.details.municipality')}</span>
                    <span class="font-medium text-dark-gray">${this.report.municipality_name}</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-neutral-gray-600">${t('reports.details.category')}</span>
                    <span class="font-medium text-dark-gray">${this.report.category_name}</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-neutral-gray-600">${t('reports.details.priority')}</span>
                    <span class="font-medium text-dark-gray">${this.report.priority_score?.toFixed(1) || 'N/A'}</span>
                  </div>
                  ${this.report.assigned_to ? `
                    <div class="flex justify-between">
                      <span class="text-neutral-gray-600">${t('reports.details.assignedTo')}</span>
                      <span class="font-medium text-dark-gray">👷 ${t('reports.details.worker')}</span>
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
      <div id="photoLightbox" class="hidden fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4">
        <button onclick="window.closePhotoLightbox()" class="absolute top-4 right-4 text-white text-4xl hover:text-gray-300">
          ×
        </button>
        <img id="lightboxImage" src="" alt="" class="max-w-full max-h-full object-contain">
        <div class="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex gap-2">
          <button onclick="window.prevPhoto()" class="bg-white bg-opacity-20 text-white px-4 py-2 rounded hover:bg-opacity-30">
            ← ${t('common.previous')}
          </button>
          <button onclick="window.nextPhoto()" class="bg-white bg-opacity-20 text-white px-4 py-2 rounded hover:bg-opacity-30">
            ${t('common.next')} →
          </button>
        </div>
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

    return events.map(event => `
      <div class="flex gap-3">
        <div class="text-2xl">${event.icon}</div>
        <div class="flex-1">
          <p class="font-medium text-dark-gray">${event.label}</p>
          <p class="text-xs text-neutral-gray-600">${getRelativeTime(event.time)}</p>
        </div>
      </div>
    `).join('');
  }

  async init() {
    showLoading();

    try {
      // Fetch report details
      const response = await apiService.reports.getById(this.reportId);
      this.report = response.report;

      // Render page
      const app = document.getElementById('app');
      app.innerHTML = await this.render();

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

      // Add marker
      L.marker([this.report.latitude, this.report.longitude])
        .addTo(this.map)
        .bindPopup(`<b>${this.report.title}</b><br>${this.report.description.substring(0, 100)}...`)
        .openPopup();
    }, 100);
  }

  setupPhotoLightbox() {
    if (!this.report.photos || this.report.photos.length === 0) return;

    let currentPhotoIndex = 0;

    window.openPhotoLightbox = (index) => {
      currentPhotoIndex = index;
      const lightbox = document.getElementById('photoLightbox');
      const image = document.getElementById('lightboxImage');
      image.src = this.report.photos[currentPhotoIndex];
      lightbox.classList.remove('hidden');
    };

    window.closePhotoLightbox = () => {
      document.getElementById('photoLightbox').classList.add('hidden');
    };

    window.prevPhoto = () => {
      currentPhotoIndex = (currentPhotoIndex - 1 + this.report.photos.length) % this.report.photos.length;
      document.getElementById('lightboxImage').src = this.report.photos[currentPhotoIndex];
    };

    window.nextPhoto = () => {
      currentPhotoIndex = (currentPhotoIndex + 1) % this.report.photos.length;
      document.getElementById('lightboxImage').src = this.report.photos[currentPhotoIndex];
    };

    // Close on Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') window.closePhotoLightbox();
      if (e.key === 'ArrowLeft') window.prevPhoto();
      if (e.key === 'ArrowRight') window.nextPhoto();
    });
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
