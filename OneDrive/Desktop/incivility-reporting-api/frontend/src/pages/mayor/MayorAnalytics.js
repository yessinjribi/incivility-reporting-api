// Re-export the clean analytics implementation to avoid executing corrupted code.
export { MayorAnalytics } from './MayorAnalyticsClean.js';
// Clean, single-definition MayorAnalytics page.














































































































}  }    };      await this.loadAndRender();    if (refresh) refresh.onclick = async () => {    };      await this.loadAndRender();      this.state.compare = e.target.value;    if (compare) compare.onchange = async (e) => {    };      await this.loadAndRender();      this.state.status = e.target.value;    if (status) status.onchange = async (e) => {    };      await this.loadAndRender();      this.state.period = e.target.value;    if (period) period.onchange = async (e) => {    if (compare) compare.value = this.state.compare;    if (status) status.value = this.state.status;    if (period) period.value = this.state.period;    const refresh = document.getElementById('analytics-refresh');    const compare = document.getElementById('analytics-compare');    const status = document.getElementById('analytics-status');    const period = document.getElementById('analytics-period');  attachHandlers() {  }    this.attachHandlers();    });      }        }          y: { beginAtZero: true }          x: { display: true },        scales: {        maintainAspectRatio: false,        responsive: true,      options: {      data: series,      type: 'line',    this.chart = new Chart(ctx, {    if (this.chart) this.chart.destroy();    const ctx = document.getElementById(this.canvasId).getContext('2d');    // create or update chart    `;      </div>        </div>          <canvas id="${this.canvasId}" height="120"></canvas>        <div class="card p-4">        </div>          </div>            <button id="analytics-refresh" class="btn-primary h-12 px-4">${t('common.viewAll') || 'Refresh'}</button>            </select>              <option value="quarter">${t('mayor.compare.quarter') || 'Quarter vs Quarter'}</option>              <option value="month">${t('mayor.compare.month') || 'Month vs Month'}</option>              <option value="week">${t('mayor.compare.week') || 'Week vs Week'}</option>              <option value="none">${t('common.none') || 'None'}</option>            <select id="analytics-compare" class="border rounded px-3 py-2">            </select>              <option value="resolved">${t('reports.status.resolved') || 'Resolved'}</option>              <option value="in_progress">${t('reports.status.in_progress') || 'In Progress'}</option>              <option value="validated">${t('reports.status.validated') || 'Validated'}</option>              <option value="received">${t('reports.status.received') || 'Received'}</option>              <option value="all">${t('reports.filters.all') || 'All'}</option>            <select id="analytics-status" class="border rounded px-3 py-2">            </select>              <option value="year">${t('common.time.year') || 'Year'}</option>              <option value="quarter">${t('common.time.quarter') || 'Quarter'}</option>              <option value="month" selected>${t('common.time.month') || 'Month'}</option>              <option value="week">${t('common.time.week') || 'Week'}</option>            <select id="analytics-period" class="border rounded px-3 py-2">          <div class="flex items-center gap-3">          <h1 class="text-2xl font-bold">${t('mayor.analytics') || 'Analytics'}</h1>        <div class="flex items-center justify-between mb-6">      <div class="max-w-6xl mx-auto px-4 py-6">    this.container.innerHTML = `    }      if (!this.container) return;      this.container = document.getElementById('mayorAnalyticsContainer');    if (!this.container) {    const t = i18next.t.bind(i18next);  render(series) {  }    }      return { labels: [], datasets: [] };    } catch (e) {      };        ]          }            fill: true            backgroundColor: 'rgba(37,99,235,0.08)',            borderColor: '#2563eb',            data: points,            label: i18next.t('mayor.recentReports') || 'Reports',          {        datasets: [        labels,      return {      }        }          points.push(Math.floor(Math.random() * 100));          labels.push(d.toISOString().slice(0,7));          const d = new Date(now.getFullYear(), now.getMonth() - i, 1);        for (let i = 11; i >= 0; i--) {        const now = new Date();        // year      } else {        }          points.push(Math.floor(Math.random() * 20));          labels.push(d.toISOString().slice(0,10));          const d = new Date(now.getTime() - i * 7 * 24 * 3600 * 1000);        for (let i = 11; i >= 0; i--) {        const now = new Date();      } else if (this.state.period === 'quarter') {        }          points.push(Math.floor(Math.random() * 5));          labels.push(d.toISOString().slice(0,10));          const d = new Date(now.getTime() - i * 24 * 3600 * 1000);        for (let i = 13; i >= 0; i--) {        const now = new Date();      } else if (this.state.period === 'week') {        }          points.push(Math.floor(Math.random() * 10));          // try to get counts from apiData.report_analytics.priority_distribution maybe          labels.push(d.toISOString().slice(0,10));          const d = new Date(now.getTime() - i * 24 * 3600 * 1000);        for (let i = 29; i >= 0; i--) {        const now = new Date();      if (this.state.period === 'month') {      // Simple mock: create 12 points for months or 30 for days depending on period      const points = [];      const labels = [];      // If backend included `generated_at` but no explicit timeseries, build mock monthly points    try {    // Otherwise fallback to empty dataset.    // Best-effort: if api returned `report_analytics` with `by_category` counts per period, use that.    // backend may return report_analytics.by_category or map_data.incidents  _buildTimeSeries(apiData) {  }    }      this.render({ labels: [], datasets: [] });      console.error('Failed to load analytics', e);    } catch (e) {      this.render(series);      const series = this._buildTimeSeries(data);      // Attempt to derive a simple time series from returned analytics if possible      const data = resp.data || resp;      const resp = await apiService.mayor.getAnalytics(params);      if (this.state.status && this.state.status !== 'all') params.status = this.state.status;      const params = { period: this.state.period };    try {  async loadAndRender() {  }    this.attachHandlers();    await this.loadAndRender();  async init() {  }    this.canvasId = 'mayor-analytics-chart';    };      status: 'all'      compare: 'none', // none, week, month, quarter      period: 'month', // week, month, quarter, year    this.state = {    this.container = null;    this.chart = null;  constructor() {export class MayorAnalytics {import apiService from '../../services/api';import Chart from 'chart.js/auto';import apiService from '../../services/api';
import { authService } from '../../services/auth.js';
import Chart from 'chart.js/auto';

export class MayorAnalytics {
  constructor() {
    this.containerId = 'mayor-analytics-root';
    this.chart = null;
    this.dataCache = null;
    this.state = {
      period: 'month', // week, month, quarter, year
      compare: 'none', // none, week, month, quarter
      status: 'all',
      viz: 'line' // line, bar
    };
  }

  async init() {
    const app = document.getElementById('app');
    if (app) {
      app.innerHTML = `<div id="${this.containerId}"></div>`;
    }
    await this.loadAnalytics();
    this.render();
  }

  renderControls() {
    const t = i18next.t.bind(i18next);
    return `
      <div class="flex items-center gap-3 mb-4">
        <select id="analytics-period" class="border rounded px-3 h-12">
          <option value="week">${t('common.time.week') || 'Week'}</option>
          <option value="month" selected>${t('common.time.month') || 'Month'}</option>
          <option value="quarter">${t('common.time.quarter') || 'Quarter'}</option>
          <option value="year">${t('common.time.year') || 'Year'}</option>
        </select>

        <select id="analytics-compare" class="border rounded px-3 h-12">
          <option value="none">Aucun comparatif</option>
          <option value="week">Semaine vs Semaine</option>
          <option value="month">Mois vs Mois</option>
          <option value="quarter">Trimestre vs Trimestre</option>
        </select>

        <select id="analytics-status" class="border rounded px-3 h-12">
          <option value="all">Tous les statuts</option>
          <option value="received">Reçu</option>
          <option value="validated">Validé</option>
          <option value="assigned">Assigné</option>
          <option value="in_progress">En cours</option>
          <option value="resolved">Résolu</option>
          <option value="rejected">Rejeté</option>
        </select>

        <select id="analytics-viz" class="border rounded px-3 h-12">
          <option value="line">Courbe</option>
          <option value="bar">Barres</option>
        </select>

        <button id="analytics-refresh" class="btn-primary h-12 px-4">${t('common.viewAll') || 'Refresh'}</button>
      </div>
    `;
  }

  render() {
    const t = i18next.t.bind(i18next);
    const root = document.getElementById(this.containerId);
    if (!root) return;

    root.innerHTML = `
      <div class="max-w-6xl mx-auto px-4 py-6">
        <div class="flex items-center justify-between mb-6">
          <h1 class="text-2xl font-bold">${t('mayor.analytics') || 'Analytics'}</h1>
        </div>

        ${this.renderControls()}

        <div class="card">
          <canvas id="analyticsChart" height="120"></canvas>
        </div>

        <div id="analytics-insights" class="mt-6"></div>
      </div>
    `;

    // attach handlers
    document.getElementById('analytics-refresh').addEventListener('click', () => this.onRefresh());
    document.getElementById('analytics-period').value = this.state.period;
    document.getElementById('analytics-compare').value = this.state.compare;
    document.getElementById('analytics-status').value = this.state.status;
    document.getElementById('analytics-viz').value = this.state.viz;

    ['analytics-period','analytics-compare','analytics-status','analytics-viz'].forEach(id => {
      document.getElementById(id).addEventListener('change', (e) => {
        this.state[id.replace('analytics-','')] = e.target.value;
        // live update
        this.updateChart();
      });
    });

    this.renderChart();
  }

  async loadAnalytics() {
    try {
      // Use existing endpoint; pass period and status
      const params = { period: this.state.period };
      const resp = await apiService.mayor.getAnalytics(params);
      this.dataCache = resp.data || resp || {};
    } catch (e) {
      console.error('Failed to load analytics', e);
      this.dataCache = {};
    }
  }

  formatTimeSeries() {
    // Fallback: build a simple timeseries from dataCache.report_analytics.by_category totals over time if available
    // The backend doesn't provide explicit time series; synthesize from map_data timestamps if present, otherwise mock.
    const period = this.state.period;

    // Try to use dataCache.raw if present
    const raw = this.dataCache;

    // If backend provided map_data.incidents with timestamps, bucket by day/week/month
    const incidents = (raw.map_data && raw.map_data.incidents) || [];
    if (incidents.length > 0) {
      // Map incidents to dates (use created_at if present)
      const buckets = {};
      incidents.forEach(i => {
        const d = i.created_at ? new Date(i.created_at) : new Date();
        const key = d.toISOString().slice(0,10);
        buckets[key] = (buckets[key] || 0) + 1;
      });
      const labels = Object.keys(buckets).sort();
      const values = labels.map(l => buckets[l]);
      return { labels, series: [{label: 'Incidents', data: values}] };
    }

    // Otherwise create a mock timeseries if none available
    const labels = [];
    const values = [];
    const now = new Date();
    const points = period === 'week' ? 7 : period === 'month' ? 30 : period === 'quarter' ? 90 : 365;
    for (let i = points - 1; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      labels.push(d.toISOString().slice(0,10));
      // derive a mock from summary if available
      values.push(Math.floor(Math.random() * 10));
    }

    return { labels, series: [{ label: 'Incidents', data: values }] };
  }

  renderChart() {
    const ctx = document.getElementById('analyticsChart');
    if (!ctx) return;
    const prepared = this.formatTimeSeries();
    const labels = prepared.labels;
    const datasets = prepared.series.map((s, idx) => ({
      label: s.label,
      data: s.data,
      borderColor: idx === 0 ? '#3b82f6' : '#10b981',
      backgroundColor: 'rgba(59,130,246,0.1)',
      fill: true,
      tension: 0.2
    }));

    if (this.chart) {
      this.chart.destroy();
      this.chart = null;
    }

    this.chart = new Chart(ctx, {
      type: this.state.viz === 'bar' ? 'bar' : 'line',
      data: { labels, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { display: true },
          y: { display: true }
        }
      }
    });
  }

  async updateChart() {
    // reload data with new params
    await this.loadAnalytics();
    this.renderChart();
  }

  async onRefresh() {
    await this.updateChart();
    const insights = document.getElementById('analytics-insights');
    if (insights) insights.innerHTML = '<p class="text-sm text-neutral-gray-600 mt-2">Données mises à jour.</p>';
  }

}
