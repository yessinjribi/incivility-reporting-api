/**
 * Mayor Dashboard
 * Municipality-wide analytics, AI suggestions, budget tracking, and approval workflows
 */

import i18next from 'i18next';
import apiService from '../../services/api';
import { showToast } from '../../utils/toast';
import { showLoading, hideLoading } from '../../utils/loading';
import { formatDate } from '../../utils/dateFormatter';
import { StatusBadge, SeverityBadge } from '../../components/StatusBadge';
import { authService } from '../../services/auth';
import { router } from '../../router/index';

export class MayorDashboard {
  constructor() {
    this.stats = null;
    this.recentReports = [];
    this.aiSuggestions = [];
  }

  async render() {
    const t = i18next.t.bind(i18next);

    return `
      <div class="min-h-screen bg-light-gray py-8">
        <div class="max-w-7xl mx-auto px-4">
          <!-- Header -->
          <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
            <div>
              <h1 class="text-3xl font-bold text-dark-gray">${t('mayor.dashboard')}</h1>
              <p class="text-neutral-gray-600 mt-2">${t('mayor.welcome')}</p>
            </div>
            <button id="mayor-dashboard-logout" class="btn-outline self-start md:self-center">
              ${t('nav.logout')}
            </button>
          </div>

          <!-- Stats Grid -->
          <div id="statsGrid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            ${this.renderSkeletonCards(4)}
          </div>

          <!-- Main Grid -->
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <!-- AI Suggestions -->
            <div class="lg:col-span-2">
              <div class="bg-white rounded-lg shadow-sm p-6">
                <h2 class="text-xl font-semibold text-dark-gray mb-4">🤖 ${t('mayor.aiSuggestions')}</h2>
                <div id="aiSuggestionsContainer"></div>
              </div>

              <!-- Recent Reports -->
              <div class="bg-white rounded-lg shadow-sm p-6 mt-6">
                <div class="flex justify-between items-center mb-4">
                  <h2 class="text-xl font-semibold text-dark-gray">${t('mayor.recentReports')}</h2>
                  <button onclick="window.router.navigateTo('/mayor/reports')" class="text-primary-blue hover:underline">
                    ${t('common.viewAll')} →
                  </button>
                </div>
                <div id="recentReportsContainer"></div>
              </div>
            </div>

            <!-- Sidebar -->
            <div class="space-y-6">
              <!-- Budget Overview -->
              <div class="bg-white rounded-lg shadow-sm p-6">
                <h3 class="font-semibold text-dark-gray mb-4">💰 ${t('mayor.budget')}</h3>
                <div id="budgetContainer"></div>
              </div>

              <!-- Quick Actions -->
              <div class="bg-white rounded-lg shadow-sm p-6">
                <h3 class="font-semibold text-dark-gray mb-4">${t('mayor.quickActions')}</h3>
                <div class="space-y-2">
                  <button onclick="window.router.navigateTo('/mayor/reports')" class="w-full btn-secondary text-left">
                    📊 ${t('mayor.viewReports')}
                  </button>
                  <button onclick="window.router.navigateTo('/mayor/departments')" class="w-full btn-secondary text-left">
                    🏢 ${t('mayor.manageDepartments')}
                  </button>
                  <button onclick="window.router.navigateTo('/mayor/resources')" class="w-full btn-secondary text-left">
                    🚛 ${t('mayor.manageResources')}
                  </button>
                  <button onclick="window.router.navigateTo('/mayor/analytics')" class="w-full btn-secondary text-left">
                    📈 ${t('mayor.analytics')}
                  </button>
                </div>
              </div>

              <!-- Pending Approvals -->
              <div class="bg-white rounded-lg shadow-sm p-6">
                <h3 class="font-semibold text-dark-gray mb-4">⏳ ${t('mayor.pendingApprovals')}</h3>
                <div id="approvalsContainer"></div>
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
    const t = i18next.t.bind(i18next);

    const logoutBtn = document.getElementById('mayor-dashboard-logout');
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
      this.loadAISuggestions(),
      this.loadBudget(),
      this.loadPendingApprovals()
    ]);
  }

  async loadStats() {
    try {
      const response = await apiService.mayor.getStats();
      this.stats = response.stats;
      this.renderStats();
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  }

  renderStats() {
    const t = i18next.t.bind(i18next);
    const container = document.getElementById('statsGrid');
    if (!container || !this.stats) return;

    const stats = [
      { label: t('mayor.totalReports'), value: this.stats.total_reports || 0, icon: '📋', color: 'blue' },
      { label: t('mayor.activeIncidents'), value: this.stats.active_incidents || 0, icon: '🚨', color: 'orange' },
      { label: t('mayor.resolvedThisMonth'), value: this.stats.resolved_this_month || 0, icon: '✓', color: 'green' },
      { label: t('mayor.avgResolutionTime'), value: `${this.stats.avg_resolution_hours || 0}h`, icon: '⏱', color: 'purple' }
    ];

    container.innerHTML = stats.map(stat => `
      <div class="bg-white rounded-lg shadow-sm p-6">
        <div class="flex items-center justify-between mb-2">
          <span class="text-2xl">${stat.icon}</span>
          <span class="text-3xl font-bold text-${stat.color}-600">${stat.value}</span>
        </div>
        <p class="text-neutral-gray-600 text-sm">${stat.label}</p>
      </div>
    `).join('');
  }

  async loadRecentReports() {
    try {
      const response = await apiService.mayor.getRecentReports({ limit: 5 });
      this.recentReports = response.reports || [];
      this.renderRecentReports();
    } catch (error) {
      console.error('Failed to load recent reports:', error);
    }
  }

  renderRecentReports() {
    const container = document.getElementById('recentReportsContainer');
    if (!container) return;

    if (this.recentReports.length === 0) {
      container.innerHTML = '<p class="text-neutral-gray-500 text-center py-4">Aucun rapport récent</p>';
      return;
    }

    container.innerHTML = `
      <div class="space-y-3">
        ${this.recentReports.map(report => `
          <div class="border-l-4 border-${this.getSeverityColorClass(report.severity)} pl-4 py-2 hover:bg-gray-50 cursor-pointer"
               onclick="window.router.navigateTo('/mayor/reports/${report.id}')">
            <div class="flex justify-between items-start mb-1">
              <h4 class="font-medium text-dark-gray break-words">${report.title}</h4>
              ${StatusBadge(report.status)}
            </div>
            <p class="text-sm text-neutral-gray-600 mb-1 whitespace-normal break-words">${report.description || ''}</p>
            <div class="flex gap-3 text-xs text-neutral-gray-500">
              <span class="text-neutral-gray-500">${report.municipality_name || 'N/A'}</span>
              <span class="text-neutral-gray-500">${formatDate(report.created_at)}</span>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  async loadAISuggestions() {
    try {
      const response = await apiService.mayor.getAISuggestions();
      this.aiSuggestions = response.suggestions || [];
      this.renderAISuggestions();
    } catch (error) {
      console.error('Failed to load AI suggestions:', error);
      // Fallback to mock data for demo
      this.aiSuggestions = [
        {
          id: 1,
          priority: 'high',
          title: 'Augmentation des rapports de nids-de-poule',
          description: 'Les rapports de nids-de-poule ont augmenté de 45% ce mois-ci dans le quartier Centre-Ville.',
          action: 'Considérer une inspection routière systématique',
          category: 'Infrastructure'
        },
        {
          id: 2,
          priority: 'medium',
          title: 'Efficacité de la collecte des déchets',
          description: 'Le taux de résolution des incidents liés aux déchets est de 20% supérieur à la moyenne.',
          action: 'Partager les meilleures pratiques avec autres départements',
          category: 'Déchets'
        }
      ];
      this.renderAISuggestions();
    }
  }

  renderAISuggestions() {
    const container = document.getElementById('aiSuggestionsContainer');
    if (!container) return;

    if (this.aiSuggestions.length === 0) {
      container.innerHTML = '<p class="text-neutral-gray-500 text-center py-4">Aucune suggestion disponible</p>';
      return;
    }

    container.innerHTML = `
      <div class="space-y-4">
        ${this.aiSuggestions.map(suggestion => `
          <div class="border-l-4 ${this.getPriorityBorderClass(suggestion.priority)} bg-gray-50 p-4 rounded">
            <div class="flex items-start justify-between mb-2">
              <h4 class="font-semibold text-dark-gray">${suggestion.title}</h4>
              <span class="text-xs px-2 py-1 rounded-full ${this.getPriorityClass(suggestion.priority)}">
                ${suggestion.priority}
              </span>
            </div>
            <p class="text-sm text-neutral-gray-600 mb-2">${suggestion.description}</p>
            <div class="flex justify-between items-center">
              <span class="text-xs text-neutral-gray-500">📁 ${suggestion.category}</span>
              <button class="text-sm text-primary-blue hover:underline">
                ${suggestion.action} →
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  async loadBudget() {
    try {
      const response = await apiService.mayor.getBudget();
      const budget = response.budget;
      this.renderBudget(budget);
    } catch (error) {
      console.error('Failed to load budget:', error);
      // Mock data
      this.renderBudget({
        total: 500000,
        used: 320000,
        remaining: 180000
      });
    }
  }

  renderBudget(budget) {
    const container = document.getElementById('budgetContainer');
    if (!container || !budget) return;

    const percentage = Math.round((budget.used / budget.total) * 100);

    container.innerHTML = `
      <div class="space-y-3">
        <div>
          <div class="flex justify-between text-sm mb-1">
            <span class="text-neutral-gray-600">Budget utilisé</span>
            <span class="font-medium">${percentage}%</span>
          </div>
          <div class="h-2 bg-gray-200 rounded-full overflow-hidden">
            <div class="h-full bg-primary-blue" style="width: ${percentage}%"></div>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p class="text-neutral-gray-500">Total</p>
            <p class="font-semibold text-dark-gray">${this.formatCurrency(budget.total)}</p>
          </div>
          <div>
            <p class="text-neutral-gray-500">Restant</p>
            <p class="font-semibold text-green-600">${this.formatCurrency(budget.remaining)}</p>
          </div>
        </div>
      </div>
    `;
  }

  async loadPendingApprovals() {
    try {
      const response = await apiService.mayor.getPendingApprovals();
      const approvals = response.approvals || [];
      this.renderApprovals(approvals);
    } catch (error) {
      console.error('Failed to load pending approvals:', error);
      this.renderApprovals([]);
    }
  }

  renderApprovals(approvals) {
    const t = i18next.t.bind(i18next);
    const container = document.getElementById('approvalsContainer');
    if (!container) return;

    if (approvals.length === 0) {
      container.innerHTML = '<p class="text-neutral-gray-500 text-sm text-center py-2">Aucune approbation en attente</p>';
      return;
    }

    container.innerHTML = `
      <div class="space-y-2">
        ${approvals.map(approval => `
          <div class="text-sm p-2 border border-neutral-gray-200 rounded hover:bg-gray-50">
            <p class="font-medium text-dark-gray">${approval.title}</p>
            <p class="text-xs text-neutral-gray-500 mt-1">${approval.department}</p>
          </div>
        `).join('')}
      </div>
    `;
  }

  renderSkeletonCards(count) {
    return Array(count).fill(0).map(() => `
      <div class="bg-white rounded-lg shadow-sm p-6 animate-pulse">
        <div class="h-8 bg-gray-200 rounded mb-2"></div>
        <div class="h-4 bg-gray-200 rounded w-2/3"></div>
      </div>
    `).join('');
  }

  getSeverityColorClass(severity) {
    const colors = { 1: 'gray-400', 2: 'yellow-400', 3: 'orange-500', 4: 'red-600' };
    return colors[severity] || 'gray-400';
  }

  getPriorityBorderClass(priority) {
    const classes = { high: 'border-red-500', medium: 'border-yellow-500', low: 'border-blue-500' };
    return classes[priority] || 'border-gray-300';
  }

  getPriorityClass(priority) {
    const classes = { 
      high: 'bg-red-100 text-red-700', 
      medium: 'bg-yellow-100 text-yellow-700', 
      low: 'bg-blue-100 text-blue-700' 
    };
    return classes[priority] || 'bg-gray-100 text-gray-700';
  }

  formatCurrency(amount) {
    return new Intl.NumberFormat('fr-TN', { style: 'currency', currency: 'TND' }).format(amount);
  }

  destroy() {
    // Cleanup if needed
  }
}

export default MayorDashboard;
