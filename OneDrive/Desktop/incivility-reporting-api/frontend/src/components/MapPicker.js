/**
 * Map Picker Component
 * Interactive map for selecting incident location using Leaflet
 */

import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import i18next from 'i18next';
import { showToast } from '../utils/toast';

// Fix Leaflet default marker icon issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

export class MapPicker {
  constructor(containerId, options = {}) {
    this.containerId = containerId;
    this.map = null;
    this.marker = null;
    this.selectedLocation = null;
    this.pendingLocation = null;
    this.onLocationSelect = options.onLocationSelect || (() => {});
    this.initialCenter = options.center || [36.8065, 10.1815]; // Tunisia center
    this.initialZoom = options.zoom || 7;
  }

  init() {
    const container = document.getElementById(this.containerId);
    if (!container) {
      console.error(`Map container #${this.containerId} not found`);
      return;
    }

    // Initialize map
    this.map = L.map(this.containerId).setView(this.initialCenter, this.initialZoom);

    // Add OpenStreetMap tiles (free, no API key needed)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19
    }).addTo(this.map);

    // Add click handler
    this.map.on('click', (e) => {
      this.setLocation(e.latlng.lat, e.latlng.lng);
    });

    // Add current location button
    this.addCurrentLocationButton();

    if (this.pendingLocation) {
      const { lat, lng, emit } = this.pendingLocation;
      this.pendingLocation = null;
      this.setLocation(lat, lng, { emit });
    }
  }

  setLocation(lat, lng, options = {}) {
    const { emit = true } = options;
    this.selectedLocation = { latitude: lat, longitude: lng };

    if (!this.map) {
      this.pendingLocation = { lat, lng, emit };
      return;
    }

    // Remove existing marker
    if (this.marker) {
      this.map.removeLayer(this.marker);
    }

    // Add new marker
    this.marker = L.marker([lat, lng]).addTo(this.map);

    // Pan to location
    this.map.setView([lat, lng], 15);

    // Notify callback
    if (emit) {
      this.onLocationSelect(this.selectedLocation);
    }
  }

  getCurrentLocation() {
    if (!navigator.geolocation) {
      showToast(i18next.t('reports.create.errors.geolocationNotSupported'), 'error');
      return;
    }

    showToast(i18next.t('reports.create.gettingLocation'), 'info');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        this.setLocation(latitude, longitude);
        showToast(i18next.t('reports.create.locationDetected'), 'success');
      },
      (error) => {
        console.error('Geolocation error:', error);
        showToast(i18next.t('reports.create.errors.geolocationFailed'), 'error');
      }
    );
  }

  addCurrentLocationButton() {
    const button = L.control({ position: 'topright' });

    button.onAdd = () => {
      const div = L.DomUtil.create('div', 'leaflet-bar leaflet-control');
      div.innerHTML = `
        <a href="#" class="leaflet-control-button" title="${i18next.t('reports.create.useMyLocation')}">
          <span style="font-size: 20px;">📍</span>
        </a>
      `;

      L.DomEvent.on(div, 'click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.getCurrentLocation();
      });

      return div;
    };

    button.addTo(this.map);
  }

  getLocation() {
    return this.selectedLocation;
  }

  destroy() {
    if (this.map) {
      this.map.remove();
      this.map = null;
    }
    this.pendingLocation = null;
  }
}

export default MapPicker;
