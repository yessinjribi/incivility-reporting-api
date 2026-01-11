/**
 * My Reports Page
 * Display user's submitted reports with filtering and search
 */

import i18next from 'i18next';
import apiService from '../../services/api';
import { StatusBadge, SeverityBadge } from '../../components/StatusBadge';
import { formatDate, getRelativeTime } from '../../utils/dateFormatter';
import { showToast } from '../../utils/toast';
import { showLoading, hideLoading } from '../../utils/loading';
import { router } from '../../router/index.js';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';

export const MyReports = {
  reports: [],
  filters: {
    status: 'all',
    search: '',
    sortBy: 'date_desc'
  },
  langSwitcher: new LanguageSwitcher(),

  async render() {
    const t = i18next.t.bind(i18next);

    return `
      <div class="min-h-screen bg-light-gray py-8">
        <div class="max-w-7xl mx-auto px-4">
          <!-- Header -->
          <div class="flex justify-between items-center mb-8">
            <div>
              <h1 class="text-3xl font-bold text-dark-gray">${t('reports.myReports.title')}</h1>
              <p class="text-neutral-gray-600 mt-2">${t('reports.myReports.subtitle')}</p>
            </div>
            <div class="flex items-center gap-3">
              <div id="my-reports-lang-switcher-container"></div>
              <button onclick="window.router.navigateTo('/citizen/reports/new')" class="btn-primary">
                + ${t('reports.myReports.newReport')}
              </button>
            </div>
          </div>

          <!-- Filters -->
          <div class="bg-white rounded-lg shadow-sm p-6 mb-6">
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
              <!-- Search -->
              <div class="md:col-span-2">
                <input
                  type="text"
                  id="searchInput"
                  class="input-field"
                  placeholder="${t('reports.myReports.searchPlaceholder')}"
                  value="${this.filters.search}"
                >
              </div>
              
              <!-- Status Filter -->
              <div>
                <select id="statusFilter" class="input-field">
                  <option value="all">${t('reports.myReports.filters.all')}</option>
                  <option value="pending" ${this.filters.status === 'pending' ? 'selected' : ''}>${t('reports.status.pending')}</option>
                  <option value="in_progress" ${this.filters.status === 'in_progress' ? 'selected' : ''}>${t('reports.status.in_progress')}</option>
                  <option value="resolved" ${this.filters.status === 'resolved' ? 'selected' : ''}>${t('reports.status.resolved')}</option>
                  <option value="rejected" ${this.filters.status === 'rejected' ? 'selected' : ''}>${t('reports.status.rejected')}</option>
                </select>
              </div>
            </div>
          </div>

          <!-- Reports List -->
          <div id="reportsContainer"></div>
        </div>
      </div>
    `;
  },

  async init() {
    const app = document.getElementById('app');
    app.innerHTML = await this.render();

    // Mount language switcher
    const langContainer = document.getElementById('my-reports-lang-switcher-container');
    if (langContainer) {
      langContainer.innerHTML = this.langSwitcher.render();
      setTimeout(() => {
        this.langSwitcher.mount();
      }, 0);
    }

    // Attach event listeners
    document.getElementById('searchInput')?.addEventListener('input', (e) => {
      this.filters.search = e.target.value;
      this.renderReports();
    });

    document.getElementById('statusFilter')?.addEventListener('change', (e) => {
      this.filters.status = e.target.value;
      this.renderReports();
    });

    // Load reports
    await this.loadReports();
  },

  async loadReports() {
    showLoading();

    try {
      const response = await apiService.reports.getAll();
      this.reports = response.reports || [];
      this.renderReports();
    } catch (error) {
      console.error('Failed to load reports:', error);
      showToast(i18next.t('reports.myReports.errors.loadFailed'), 'error');
      this.reports = [];
      this.renderReports();
    } finally {
      hideLoading();
    }
  },

  renderReports() {
    const container = document.getElementById('reportsContainer');
    if (!container) return;

    const filtered = this.getFilteredReports();
    const t = i18next.t.bind(i18next);

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="bg-white rounded-lg shadow-sm p-12 text-center">
          <div class="text-6xl mb-4">📝</div>
          <h3 class="text-xl font-semibold text-dark-gray mb-2">${t('reports.myReports.noReports')}</h3>
          <p class="text-neutral-gray-600 mb-6">${t('reports.myReports.noReportsHint')}</p>
          <button onclick="window.router.navigateTo('/citizen/reports/new')" class="btn-primary">
            ${t('reports.myReports.createFirstReport')}
          </button>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="grid grid-cols-1 gap-6">
        ${filtered.map(report => this.renderReportCard(report)).join('')}
      </div>
    `;
  },

  renderReportCard(report) {
    const t = i18next.t.bind(i18next);
    
    return `
      <div class="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow overflow-hidden cursor-pointer" 
           onclick="window.router.navigateTo('/citizen/reports/${report.id}')">
        <div class="p-6">
          <div class="flex justify-between items-start mb-4">
            <div class="flex-1">
              <div class="flex items-center gap-2 mb-2">
                ${StatusBadge(report.status)}
                ${report.severity ? SeverityBadge(report.severity) : ''}
                ${report.validated_count > 0 ? `
                  <span class="text-xs text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full">
                    ✓ ${report.validated_count} ${t('reports.validations')}
                  </span>
                ` : ''}
              </div>
                <h3 class="text-xl font-semibold text-dark-gray mb-2 break-words">${report.title}</h3>
                <p class="text-neutral-gray-600 whitespace-normal break-words">${report.description || ''}</p>
            </div>
            
            ${report.photos && report.photos.length > 0 ? `
              <div class="ml-4">
                <img 
                  src="${report.photos[0]}" 
                  alt="${report.title}"
                  class="w-24 h-24 object-cover rounded-lg"
                >
                ${report.photos.length > 1 ? `
                  <div class="text-xs text-center text-neutral-gray-600 mt-1">
                    +${report.photos.length - 1} ${t('reports.morePhotos')}
                  </div>
                ` : ''}
              </div>
            ` : ''}
          </div>

          <div class="flex flex-wrap gap-4 text-sm text-neutral-gray-600">
            <div class="flex items-center gap-1">
              <span>${report.municipality_name || t('common.unknown')}</span>
            </div>
            <div class="flex items-center gap-1">
              <span>${report.category_name || t('common.unknown')}</span>
            </div>
            <div class="flex items-center gap-1">
              <span>${getRelativeTime(report.created_at)}</span>
            </div>
            ${report.assigned_to ? `
              <div class="flex items-center gap-1">
                <span>${t('reports.assigned')}</span>
              </div>
            ` : ''}
          </div>

          ${report.resolution_notes ? `
            <div class="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
              <p class="text-sm text-green-800 font-medium mb-1">${t('reports.resolutionNotes')}:</p>
              <p class="text-sm text-green-700">${report.resolution_notes}</p>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  },

  getFilteredReports() {
    let filtered = [...this.reports];

    // Status filter
    if (this.filters.status !== 'all') {
      filtered = filtered.filter(r => r.status === this.filters.status);
    }

    // Search filter
    if (this.filters.search) {
      const search = this.filters.search.toLowerCase();
      filtered = filtered.filter(r =>
        r.title.toLowerCase().includes(search) ||
        r.description.toLowerCase().includes(search) ||
        r.category_name?.toLowerCase().includes(search) ||
        r.municipality_name?.toLowerCase().includes(search)
      );
    }

    // Sort by date (newest first)
    filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    return filtered;
  }
};

export default MyReports;
