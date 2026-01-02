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

export class NearbyReports {
  constructor() {
    this.reports = [];
    this.map = null;
    this.userLocation = null;
    this.distanceFilter = 5; // km
  }

  async render() {
    const t = i18next.t.bind(i18next);

    return `
      <div class="min-h-screen bg-light-gray py-8">
        <div class="max-w-7xl mx-auto px-4">
          <!-- Header -->
          <div class="mb-8">
            <h1 class="text-3xl font-bold text-dark-gray">${t('validation.title')}</h1>
            <p class="text-neutral-gray-600 mt-2">${t('validation.subtitle')}</p>
          </div>

          <!-- Distance Filter -->
          <div class="bg-white rounded-lg shadow-sm p-6 mb-6">
            <div class="flex items-center gap-4">
              <label class="font-medium text-dark-gray">${t('validation.distance')}:</label>
              <select id="distanceFilter" class="input-field flex-1">
                <option value="1" ${this.distanceFilter === 1 ? 'selected' : ''}>1 km</option>
                <option value="5" ${this.distanceFilter === 5 ? 'selected' : ''}>5 km</option>
                <option value="10" ${this.distanceFilter === 10 ? 'selected' : ''}>10 km</option>
                <option value="25" ${this.distanceFilter === 25 ? 'selected' : ''}>25 km</option>
              </select>
              <button id="detectLocationBtn" class="btn-primary">
                📍 ${t('validation.detectLocation')}
              </button>
            </div>
          </div>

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
    document.getElementById('distanceFilter')?.addEventListener('change', (e) => {
      this.distanceFilter = parseInt(e.target.value);
      this.loadNearbyReports();
    });

    document.getElementById('detectLocationBtn')?.addEventListener('click', () => {
      this.detectUserLocation();
    });

    // Initialize map
    this.initMap();

    // Auto-detect location
    this.detectUserLocation();
  }

  initMap() {
    setTimeout(() => {
      this.map = L.map('nearbyMap').setView([36.8065, 10.1815], 10);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(this.map);
    }, 100);
  }

  detectUserLocation() {
    if (!navigator.geolocation) {
      showToast(i18next.t('validation.errors.geolocationNotSupported'), 'error');
      return;
    }

    showLoading(i18next.t('validation.detectingLocation'));

    navigator.geolocation.getCurrentPosition(
      (position) => {
        this.userLocation = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        };

        // Update map
        if (this.map) {
          this.map.setView([this.userLocation.latitude, this.userLocation.longitude], 13);
          
          // Add user marker
          L.marker([this.userLocation.latitude, this.userLocation.longitude], {
            icon: L.icon({
              iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
              shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
              iconSize: [25, 41],
              iconAnchor: [12, 41]
            })
          }).addTo(this.map).bindPopup('📍 Votre position').openPopup();
        }

        hideLoading();
        this.loadNearbyReports();
      },
      (error) => {
        hideLoading();
        showToast(i18next.t('validation.errors.locationFailed'), 'error');
      }
    );
  }

  async loadNearbyReports() {
    if (!this.userLocation) return;

    showLoading();

    try {
      const response = await apiService.reports.getNearby({
        latitude: this.userLocation.latitude,
        longitude: this.userLocation.longitude,
        radius: this.distanceFilter
      });

      this.reports = response.reports || [];
      this.renderReports();
      this.addMarkersToMap();
    } catch (error) {
      console.error('Failed to load nearby reports:', error);
      showToast(i18next.t('validation.errors.loadFailed'), 'error');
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
    const distance = report.distance ? (report.distance / 1000).toFixed(1) : 'N/A';

    return `
      <div class="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow p-6">
        <div class="flex justify-between items-start mb-4">
          <div class="flex-1">
            <div class="flex items-center gap-2 mb-2">
              ${StatusBadge(report.status)}
              <span class="text-sm text-neutral-gray-600">📍 ${distance} km</span>
            </div>
            <h3 class="text-xl font-semibold text-dark-gray mb-2">${report.title}</h3>
            <p class="text-neutral-gray-600">${report.description}</p>
          </div>
          
          ${report.photos && report.photos.length > 0 ? `
            <img 
              src="${report.photos[0]}" 
              alt="${report.title}"
              class="w-24 h-24 object-cover rounded-lg ml-4"
            >
          ` : ''}
        </div>

        <div class="flex items-center justify-between pt-4 border-t border-neutral-gray-200">
          <div class="flex gap-4 text-sm text-neutral-gray-600">
            <span>📋 ${report.category_name || 'N/A'}</span>
            <span>🕐 ${getRelativeTime(report.created_at)}</span>
            ${report.validated_count > 0 ? `
              <span class="text-purple-600">✓ ${report.validated_count} ${t('reports.validations')}</span>
            ` : ''}
          </div>
          <button 
            onclick="window.openValidateModal(${report.id})"
            class="btn-primary text-sm"
          >
            ✓ ${t('validation.validate')}
          </button>
        </div>
      </div>
    `;
  }

  addMarkersToMap() {
    if (!this.map) return;

    // Clear existing markers (except user location)
    this.map.eachLayer((layer) => {
      if (layer instanceof L.Marker && layer.options.icon?.options?.iconUrl?.includes('marker-icon-2x-red')) {
        this.map.removeLayer(layer);
      }
    });

    // Add report markers
    this.reports.forEach(report => {
      L.marker([report.latitude, report.longitude], {
        icon: L.icon({
          iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
          shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
          iconSize: [25, 41],
          iconAnchor: [12, 41]
        })
      })
      .addTo(this.map)
      .bindPopup(`<b>${report.title}</b><br>${report.description.substring(0, 100)}...`);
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
