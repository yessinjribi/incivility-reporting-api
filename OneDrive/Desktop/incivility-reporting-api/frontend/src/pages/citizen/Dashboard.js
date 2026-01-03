/**
 * Enhanced Citizen Dashboard
 * Real stats, quick actions, recent reports, and notifications
 */

import i18next from 'i18next';
import apiService from '../../services/api';
import { showToast } from '../../utils/toast';
import { showLoading, hideLoading } from '../../utils/loading';
import { formatDate, getRelativeTime } from '../../utils/dateFormatter';
import { StatusBadge } from '../../components/StatusBadge';
import { authService } from '../../services/auth';
import { router } from '../../router/index';

export class CitizenDashboard {
  constructor() {
    this.stats = null;
    this.recentReports = [];
    this.notifications = [];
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
            <button id="citizen-dashboard-logout" class="btn-outline self-start md:self-center">
              ${t('nav.logout')}
            </button>
          </div>

          <!-- Stats Cards -->
          <div class="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div class="bg-white rounded-lg shadow-sm p-6">
              <div class="flex items-center justify-between mb-2">
                <span class="text-2xl">📋</span>
                <span class="text-3xl font-bold text-blue-600" id="myReportsCount">0</span>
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
                <span class="text-3xl font-bold text-orange-600" id="pendingCount">0</span>
              </div>
              <p class="text-neutral-gray-600 text-sm">${t('citizen.pending')}</p>
            </div>

            <div class="bg-white rounded-lg shadow-sm p-6">
              <div class="flex items-center justify-between mb-2">
                <span class="text-2xl">👥</span>
                <span class="text-3xl font-bold text-purple-600" id="validationsCount">0</span>
              </div>
              <p class="text-neutral-gray-600 text-sm">${t('citizen.validations')}</p>
            </div>
          </div>

          <!-- Quick Actions -->
          <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <button onclick="window.router.navigateTo('/citizen/reports/new')" 
                    class="bg-primary-orange hover:bg-orange-600 text-white rounded-lg p-6 text-left transition-colors">
              <div class="text-3xl mb-2">➕</div>
              <h3 class="text-xl font-semibold mb-1">${t('citizen.newReport')}</h3>
              <p class="text-sm opacity-90">${t('citizen.newReportDesc')}</p>
            </button>

            <button onclick="window.router.navigateTo('/citizen/validate')" 
                    class="bg-primary-blue hover:bg-blue-700 text-white rounded-lg p-6 text-left transition-colors">
              <div class="text-3xl mb-2">✓</div>
              <h3 class="text-xl font-semibold mb-1">${t('citizen.validateNearby')}</h3>
              <p class="text-sm opacity-90">${t('citizen.validateNearbyDesc')}</p>
            </button>

            <button onclick="window.router.navigateTo('/citizen/heatmap')" 
                    class="bg-purple-600 hover:bg-purple-700 text-white rounded-lg p-6 text-left transition-colors">
              <div class="text-3xl mb-2">🗺️</div>
              <h3 class="text-xl font-semibold mb-1">${t('citizen.viewHeatmap')}</h3>
              <p class="text-sm opacity-90">${t('citizen.viewHeatmapDesc')}</p>
            </button>
          </div>

          <!-- Recent Reports -->
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div class="lg:col-span-2">
              <div class="bg-white rounded-lg shadow-sm p-6">
                <div class="flex justify-between items-center mb-4">
                  <h2 class="text-xl font-semibold text-dark-gray">${t('citizen.recentReports')}</h2>
                  <button onclick="window.router.navigateTo('/citizen/reports')" 
                          class="text-primary-blue hover:underline text-sm">
                    ${t('common.viewAll')} →
                  </button>
                </div>
                <div id="recentReportsContainer"></div>
              </div>
            </div>

            <!-- Notifications -->
            <div class="bg-white rounded-lg shadow-sm p-6">
              <h3 class="font-semibold text-dark-gray mb-4">🔔 ${t('citizen.notifications')}</h3>
              <div id="notificationsContainer"></div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  async init() {
    const app = document.getElementById('app');
    app.innerHTML = await this.render();
    const t = i18next.t.bind(i18next);

    const logoutBtn = document.getElementById('citizen-dashboard-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        authService.logout();
        showToast(t('nav.logout'), 'success');
        router.navigate('/');
      });
    }

    // Load data
    await Promise.all([
      this.loadStats(),
      this.loadRecentReports(),
      this.loadNotifications()
    ]);
  }

  async loadStats() {
    try {
      const response = await apiService.citizen.getStats();
      this.stats = response.stats;
      this.updateStats();
    } catch (error) {
      console.error('Failed to load stats:', error);
      // Use mock data for demo
      this.stats = {
        total_reports: 0,
        resolved: 0,
        pending: 0,
        validations: 0
      };
      this.updateStats();
    }
  }

  updateStats() {
    if (!this.stats) return;

    document.getElementById('myReportsCount').textContent = this.stats.total_reports || 0;
    document.getElementById('resolvedCount').textContent = this.stats.resolved || 0;
    document.getElementById('pendingCount').textContent = this.stats.pending || 0;
    document.getElementById('validationsCount').textContent = this.stats.validations || 0;
  }

  async loadRecentReports() {
    try {
      const response = await apiService.reports.getAll({ limit: 5 });
      this.recentReports = response.reports || [];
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

    if (this.recentReports.length === 0) {
      container.innerHTML = `
        <div class="text-center py-8 text-neutral-gray-500">
          <div class="text-4xl mb-2">📭</div>
          <p class="mb-4">${t('citizen.noReports')}</p>
          <button onclick="window.router.navigateTo('/citizen/reports/new')" class="btn-primary">
            ${t('citizen.createFirst')}
          </button>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="space-y-3">
        ${this.recentReports.map(report => `
          <div class="border-l-4 border-primary-blue pl-4 py-2 hover:bg-gray-50 cursor-pointer rounded"
               onclick="window.router.navigateTo('/citizen/reports/${report.id}')">
            <div class="flex justify-between items-start mb-1">
              <h4 class="font-medium text-dark-gray">${report.title}</h4>
              ${StatusBadge(report.status)}
            </div>
            <p class="text-sm text-neutral-gray-600 mb-1">${report.description.substring(0, 80)}...</p>
            <div class="flex gap-3 text-xs text-neutral-gray-500">
              <span>🕐 ${getRelativeTime(report.created_at)}</span>
              ${report.validated_count > 0 ? `<span class="text-purple-600">✓ ${report.validated_count}</span>` : ''}
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  async loadNotifications() {
    try {
      const response = await apiService.citizen.getNotifications();
      this.notifications = response.notifications || [];
      this.renderNotifications();
    } catch (error) {
      console.error('Failed to load notifications:', error);
      this.renderNotifications();
    }
  }

  renderNotifications() {
    const t = i18next.t.bind(i18next);
    const container = document.getElementById('notificationsContainer');
    if (!container) return;

    if (this.notifications.length === 0) {
      container.innerHTML = `
        <p class="text-neutral-gray-500 text-sm text-center py-4">
          ${t('citizen.noNotifications')}
        </p>
      `;
      return;
    }

    container.innerHTML = `
      <div class="space-y-2">
        ${this.notifications.map(notif => `
          <div class="text-sm p-3 border border-neutral-gray-200 rounded hover:bg-gray-50">
            <p class="font-medium text-dark-gray mb-1">${notif.title}</p>
            <p class="text-xs text-neutral-gray-600">${notif.message}</p>
            <p class="text-xs text-neutral-gray-400 mt-1">${getRelativeTime(notif.created_at)}</p>
          </div>
        `).join('')}
      </div>
    `;
  }

  destroy() {
    // Cleanup if needed
  }
}
