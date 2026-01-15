/**
 * Enhanced Citizen Dashboard
 * Real stats, quick actions, and recent reports
 */

import i18next from 'i18next';
import apiService from '../../services/api';
import { showToast } from '../../utils/toast';
import { showLoading, hideLoading } from '../../utils/loading';
import { formatDate, getRelativeTime } from '../../utils/dateFormatter';
import { StatusBadge } from '../../components/StatusBadge';
import { authService } from '../../services/auth';
import { router } from '../../router/index';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';

export class CitizenDashboard {
  constructor() {
    this.stats = null;
    this.recentReports = [];
    this.langSwitcher = new LanguageSwitcher();
  }

  async render() {
    const t = i18next.t.bind(i18next);

    return `
      <div class="min-h-screen bg-light-gray py-8">
        <div class="max-w-7xl mx-auto px-4">
          <!-- Welcome Header -->
          <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
            <div>
              <h1 class="text-3xl font-bold text-dark-gray">${t('citizen.dashboard')}</h1>
              <p class="text-neutral-gray-600 mt-2">${t('citizen.welcome')}</p>
            </div>
            <div class="flex items-center gap-3">
              <div id="citizen-lang-switcher-container"></div>
              <button id="citizen-dashboard-logout" class="btn-outline h-10 inline-flex items-center justify-center self-center">
                ${t('nav.logout')}
              </button>
            </div>
          </div>

          <!-- Stats Cards -->
          <div class="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
            <div class="bg-white rounded-lg shadow-sm p-6">
              <div class="flex items-center justify-between mb-2">
                <span class="text-2xl">📋</span>
                <span class="text-3xl font-bold text-blue-600" id="totalReportsCount">0</span>
              </div>
              <p class="text-neutral-gray-600 text-sm">${t('citizen.myReports')}</p>
            </div>

            <div class="bg-white rounded-lg shadow-sm p-6">
              <div class="flex items-center justify-between mb-2">
                <span class="text-2xl">✓</span>
                <span class="text-3xl font-bold text-green-600" id="resolvedCount">0</span>
              </div>
              <p class="text-neutral-gray-600 text-sm">${t('citizen.resolved')}</p>
            </div>

            <div class="bg-white rounded-lg shadow-sm p-6">
              <div class="flex items-center justify-between mb-2">
                <span class="text-2xl">🔄</span>
                <span class="text-3xl font-bold text-orange-600" id="validatedCount">0</span>
              </div>
              <p class="text-neutral-gray-600 text-sm">${t('citizen.validated')}</p>
            </div>

            <div class="bg-white rounded-lg shadow-sm p-6">
              <div class="flex items-center justify-between mb-2">
                <span class="text-2xl">👥</span>
                <span class="text-3xl font-bold text-purple-600" id="inProgressCount">0</span>
              </div>
              <p class="text-neutral-gray-600 text-sm">${t('citizen.inProgress')}</p>
            </div>

            <div class="bg-white rounded-lg shadow-sm p-6">
              <div class="flex items-center justify-between mb-2">
                <span class="text-2xl">💬</span>
                <span class="text-3xl font-bold text-teal-600" id="commentsCount">0</span>
              </div>
              <p class="text-neutral-gray-600 text-sm">${t('citizen.comments') || 'Commentaires'}</p>
            </div>
          </div>

          <!-- Quick Actions -->
          <div class="grid grid-cols-1 md:grid-cols-1 gap-6 mb-8">
            <a href="/citizen/reports/new" data-link
               class="bg-primary-orange hover:bg-orange-600 text-white rounded-lg p-6 text-left transition-colors block w-full">
              <div class="text-3xl mb-2">➕</div>
              <h3 class="text-xl font-semibold mb-1">${t('citizen.newReport')}</h3>
              <p class="text-sm opacity-90">${t('citizen.newReportDesc')}</p>
            </a>

                <button id="citizen-dashboard-validate"
                  class="bg-primary-blue hover:bg-blue-700 text-white rounded-lg p-6 text-left transition-colors block w-full">
              <div class="text-3xl mb-2">✓</div>
              <h3 class="text-xl font-semibold mb-1">${t('citizen.validateNearby')}</h3>
              <p class="text-sm opacity-90">${t('citizen.validateNearbyDesc')}</p>
            </button>

            
          </div>

          <!-- Recent Reports -->
          <div class="bg-white rounded-lg shadow-sm p-6">
            <div class="flex justify-between items-center mb-4">
              <h2 class="text-xl font-semibold text-dark-gray">${t('citizen.recentReports')}</h2>
            </div>
            <div id="recentReportsContainer" class="max-h-[32rem] overflow-y-auto space-y-3"></div>
          </div>
        </div>
      </div>
    `;
  }

  async init() {
    const app = document.getElementById('app');
    app.innerHTML = await this.render();
    const t = i18next.t.bind(i18next);

    // Mount language switcher
    const langContainer = document.getElementById('citizen-lang-switcher-container');
    if (langContainer) {
      langContainer.innerHTML = this.langSwitcher.render();
      setTimeout(() => {
        this.langSwitcher.mount();
      }, 0);
    }

    const logoutBtn = document.getElementById('citizen-dashboard-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        authService.logout();
        showToast(t('nav.logout'), 'success');
        router.navigate('/');
      });
    }

    const validateBtn = document.getElementById('citizen-dashboard-validate');
    validateBtn?.addEventListener('click', () => {
      router.navigate('/citizen/validate');
    });

    const heatmapBtn = document.getElementById('citizen-dashboard-heatmap');
    heatmapBtn?.addEventListener('click', () => {
      router.navigate('/citizen/heatmap');
    });

    // Load data
    await Promise.all([
      this.loadStats(),
      this.loadRecentReports()
    ]);
  }

  async loadStats() {
    try {
      const response = await apiService.citizen.getStats();
      const responseData = response?.data ?? response;
      const statsPayload = responseData.stats ? responseData.stats : responseData;
      this.stats = statsPayload.stats ? statsPayload.stats : statsPayload;

      // Also fetch per-citizen validations and resolution comments to compute accurate comments stat
      try {
        const [validationsResp, resolutionsResp] = await Promise.all([
          apiService.reports.getMyValidations(),
          apiService.reports.getMyComments()
        ]);
        const myValidations = (validationsResp?.data ?? validationsResp) || [];
        const myResolutions = (resolutionsResp?.data ?? resolutionsResp) || [];
        const commentsCount = (Array.isArray(myValidations) ? myValidations.length : 0) + (Array.isArray(myResolutions) ? myResolutions.length : 0);
        this.stats.comments = commentsCount;
      } catch (innerErr) {
        console.warn('Failed to fetch personal validation/resolution lists for comments stat', innerErr);
      }

      this.updateStats();
    } catch (error) {
      console.error('Failed to load stats:', error);
      // Use mock data for demo
      this.stats = {
        total_reports: 0,
        resolved: 0,
        validated: 0,
        in_progress: 0
      };
      this.updateStats();
    }
  }

  updateStats() {
    if (!this.stats) return;
    // Use API-provided statistics as authoritative. Avoid deriving counts from
    // the client-side `recentReports` list to prevent session-based inconsistencies.
    const total = this.stats.total_reports || this.stats.total || 0;
    const validated = this.stats.validated || this.stats.validated_count || 0;
    const inProgress = this.stats.in_progress || this.stats.in_progress_count || 0;
    const resolved = this.stats.resolved || this.stats.resolved_count || 0;

    document.getElementById('totalReportsCount').textContent = total || 0;
    document.getElementById('resolvedCount').textContent = resolved || 0;
    document.getElementById('validatedCount').textContent = validated || 0;
    document.getElementById('inProgressCount').textContent = inProgress || 0;

    // comments stat: prefer 'comments' or 'comments_count' from API (unchanged logic)
    const comments = this.stats.comments || this.stats.comments_count || this.stats.total_comments || 0;
    const commentsEl = document.getElementById('commentsCount');
    if (commentsEl) commentsEl.textContent = comments;
  }

  async loadRecentReports() {
    try {
      const response = await apiService.reports.getMine();
      const responseData = response?.data ?? response;
      const reportsList = Array.isArray(responseData)
        ? responseData
        : responseData.reports || [];
      this.recentReports = reportsList;
      this.renderRecentReports();
    } catch (error) {
      console.error('Failed to load recent reports:', error);
      this.renderRecentReports();
    }
  }

  renderRecentReports() {
    const t = i18next.t.bind(i18next);
    const container = document.getElementById('recentReportsContainer');
    if (!container) return;

    if (!this.recentReports.length) {
      container.innerHTML = `
        <div class="text-center py-12 text-neutral-gray-500 space-y-4">
          <div class="text-4xl">📭</div>
          <p class="text-lg font-semibold">${t('citizen.noReports')}</p>
          <button id="citizen-dashboard-create-report" class="btn-primary mx-auto">
            ${t('citizen.createFirst')}
          </button>
        </div>
      `;
      document
        .getElementById('citizen-dashboard-create-report')
        ?.addEventListener('click', () => router.navigate('/citizen/reports/new'));
      return;
    }

    container.innerHTML = this.recentReports.map(report => `
      <div class="border-l-4 border-primary-blue pl-4 py-3 hover:bg-gray-50 cursor-pointer rounded"
           data-report-card data-case-id="${report.case_id || report.id}">
        <div class="flex justify-between items-start mb-1">
          <h4 class="font-medium text-dark-gray break-words">${report.title}</h4>
          ${StatusBadge(report.status)}
        </div>
        <p class="text-sm text-neutral-gray-600 mb-1 whitespace-normal break-words">${report.description || ''}</p>
        <div class="flex gap-3 text-xs text-neutral-gray-500">
          <span class="whitespace-normal">${getRelativeTime(report.created_at)}</span>
          ${report.validated_count > 0 ? `<span class="text-purple-600">${report.validated_count}</span>` : ''}
        </div>
      </div>
    `).join('');

    container.querySelectorAll('[data-report-card]').forEach(card => {
      const caseId = card.getAttribute('data-case-id');
      card.addEventListener('click', () => {
        if (caseId) {
          router.navigate(`/citizen/reports/${caseId}`);
        }
      });
    });
  }

  destroy() {
    // Cleanup if needed
  }
}
