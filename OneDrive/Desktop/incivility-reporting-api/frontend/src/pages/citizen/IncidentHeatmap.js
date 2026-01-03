/**
 * Incident Heatmap
 * Full-screen map showing all public incidents with clustering and filters
 */

import i18next from 'i18next';
import L from 'leaflet';
import apiService from '../../services/api';
import { StatusBadge, SeverityBadge } from '../../components/StatusBadge';
import { showToast } from '../../utils/toast';
import { showLoading, hideLoading } from '../../utils/loading';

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
  }

  async render() {
    const t = i18next.t.bind(i18next);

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
          <div id="filtersSidebar" class="hidden absolute top-4 right-4 bg-white rounded-lg shadow-lg p-6 w-80 max-h-[calc(100vh-100px)] overflow-y-auto">
            <h3 class="font-semibold text-dark-gray mb-4">${t('heatmap.filtersTitle')}</h3>
            
            <!-- Status Filter -->
            <div class="mb-4">
              <label class="block text-sm font-medium text-dark-gray mb-2">${t('heatmap.status')}</label>
              <select id="statusFilter" class="input-field">
                <option value="all">${t('heatmap.allStatuses')}</option>
                <option value="pending">${t('reports.status.pending')}</option>
                <option value="in_progress">${t('reports.status.in_progress')}</option>
                <option value="resolved">${t('reports.status.resolved')}</option>
              </select>
            </div>

            <!-- Category Filter -->
            <div class="mb-4">
              <label class="block text-sm font-medium text-dark-gray mb-2">${t('heatmap.category')}</label>
              <select id="categoryFilter" class="input-field">
                <option value="all">${t('heatmap.allCategories')}</option>
              </select>
            </div>

            <!-- Severity Filter -->
            <div class="mb-4">
              <label class="block text-sm font-medium text-dark-gray mb-2">${t('heatmap.severity')}</label>
              <select id="severityFilter" class="input-field">
                <option value="all">${t('heatmap.allSeverities')}</option>
                <option value="1">${t('reports.severity.low')}</option>
                <option value="2">${t('reports.severity.medium')}</option>
                <option value="3">${t('reports.severity.high')}</option>
                <option value="4">${t('reports.severity.critical')}</option>
              </select>
            </div>

            <!-- Apply Button -->
            <button id="applyFiltersBtn" class="btn-primary w-full">
              ${t('common.filter')}
            </button>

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

          <!-- Legend -->
          <div class="absolute bottom-4 left-4 bg-white rounded-lg shadow-lg p-4">
            <h4 class="font-semibold text-dark-gray mb-2">${t('heatmap.legend')}</h4>
            <div class="space-y-1 text-sm">
              <div class="flex items-center gap-2">
                <div class="w-3 h-3 rounded-full bg-gray-400"></div>
                <span>${t('reports.severity.low')}</span>
              </div>
              <div class="flex items-center gap-2">
                <div class="w-3 h-3 rounded-full bg-yellow-400"></div>
                <span>${t('reports.severity.medium')}</span>
              </div>
              <div class="flex items-center gap-2">
                <div class="w-3 h-3 rounded-full bg-orange-500"></div>
                <span>${t('reports.severity.high')}</span>
              </div>
              <div class="flex items-center gap-2">
                <div class="w-3 h-3 rounded-full bg-red-600"></div>
                <span>${t('reports.severity.critical')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  async init() {
    const app = document.getElementById('app');
    app.innerHTML = await this.render();

    // Event listeners
    document.getElementById('toggleFiltersBtn')?.addEventListener('click', () => {
      const sidebar = document.getElementById('filtersSidebar');
      sidebar?.classList.toggle('hidden');
    });

    document.getElementById('applyFiltersBtn')?.addEventListener('click', () => {
      this.applyFilters();
    });

    // Initialize map
    this.initMap();

    // Load data
    await this.loadCategories();
    await this.loadReports();
  }

  initMap() {
    setTimeout(() => {
      this.map = L.map('heatmapContainer').setView([36.8065, 10.1815], 8);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(this.map);
    }, 100);
  }

  async loadCategories() {
    try {
      const response = await apiService.categories.getAll();
      const payload = response?.data;
      this.categories = Array.isArray(payload) ? payload : (payload?.categories || []);

      const categoryFilter = document.getElementById('categoryFilter');
      if (categoryFilter) {
        this.categories.forEach((cat) => {
          const value = cat.key || cat.id;
          if (!value) {
            return;
          }
          const option = document.createElement('option');
          option.value = value;
          option.textContent = cat.name || cat.name_fr || cat.name_en || cat.name_ar || value;
          categoryFilter.appendChild(option);
        });
      }
    } catch (error) {
      console.error('Failed to load categories:', error);
    }
  }

  async loadReports() {
    showLoading();

    try {
      const response = await apiService.reports.getAll();
      this.reports = response.reports || [];
      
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
    this.filters.status = document.getElementById('statusFilter')?.value || 'all';
    this.filters.category = document.getElementById('categoryFilter')?.value || 'all';
    this.filters.severity = document.getElementById('severityFilter')?.value || 'all';

    this.renderMarkers();
    document.getElementById('filtersSidebar')?.classList.add('hidden');
  }

  getFilteredReports() {
    return this.reports.filter(report => {
      if (this.filters.status !== 'all' && report.status !== this.filters.status) return false;
      if (this.filters.category !== 'all' && report.category !== this.filters.category) return false;
      if (this.filters.severity !== 'all' && report.severity !== parseInt(this.filters.severity)) return false;
      return true;
    });
  }

  renderMarkers() {
    if (!this.map) return;

    // Clear existing markers
    this.markers.forEach(marker => this.map.removeLayer(marker));
    this.markers = [];

    const filtered = this.getFilteredReports();

    filtered.forEach(report => {
      const color = this.getSeverityColor(report.severity);
      
      const marker = L.circleMarker([report.latitude, report.longitude], {
        radius: 8,
        fillColor: color,
        color: '#fff',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.8
      }).addTo(this.map);

      marker.bindPopup(this.createPopupContent(report));
      this.markers.push(marker);
    });

    this.updateStats();
  }

  getSeverityColor(severity) {
    const colors = {
      1: '#9ca3af', // gray
      2: '#fbbf24', // yellow
      3: '#f97316', // orange
      4: '#dc2626'  // red
    };
    return colors[severity] || colors[1];
  }

  createPopupContent(report) {
    const t = i18next.t.bind(i18next);
    return `
      <div class="p-2 min-w-[200px]">
        <h3 class="font-semibold text-dark-gray mb-1">${report.title}</h3>
        <p class="text-sm text-neutral-gray-600 mb-2">${report.description.substring(0, 100)}...</p>
        <div class="flex gap-2 mb-2">
          ${StatusBadge(report.status)}
          ${report.severity ? SeverityBadge(report.severity) : ''}
        </div>
        <button 
          onclick="window.router.navigateTo('/citizen/reports/${report.id}')"
          class="text-sm text-primary-blue hover:underline"
        >
          ${t('heatmap.viewDetails')} →
        </button>
      </div>
    `;
  }

  updateStats() {
    const total = this.reports.length;
    const visible = this.getFilteredReports().length;

    document.getElementById('totalReports').textContent = total;
    document.getElementById('visibleReports').textContent = visible;
  }

  destroy() {
    if (this.map) {
      this.map.remove();
      this.map = null;
    }
  }
}

export default IncidentHeatmap;
