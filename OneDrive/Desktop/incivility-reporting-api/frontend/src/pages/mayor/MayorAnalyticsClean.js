import Chart from 'chart.js/auto';
import apiService from '../../services/api';
import { router } from '../../router/index.js';
import flatpickr from 'flatpickr';
import 'flatpickr/dist/flatpickr.css';
import 'flatpickr/dist/l10n/fr.js';
import i18next from 'i18next';

export class MayorAnalytics {
  constructor() {
    this.containerId = 'mayor-analytics-root';
    this.chart = null;
    this.pieCharts = {};
    this.dataCache = null;
    const now = new Date();
    const endIso = now.toISOString().slice(0,10);
    const startIso = new Date(now.getTime() - 29 * 24 * 60 * 60 * 1000).toISOString().slice(0,10);
    const formatFrench = (iso) => {
      const d = new Date(iso);
      const dd = String(d.getDate()).padStart(2,'0');
      const mm = String(d.getMonth()+1).padStart(2,'0');
      const yyyy = d.getFullYear();
      return `${dd}/${mm}/${yyyy}`;
    };
    this._formatFrench = formatFrench;
    this._parseFrenchToIso = (s) => {
      // accept DD/MM/YYYY -> return YYYY-MM-DD
      if (!s || typeof s !== 'string') return null;
      const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
      if (!m) return null;
      const dd = m[1], mm = m[2], yyyy = m[3];
      const iso = `${yyyy}-${mm}-${dd}`;
      // basic validity check
      const d = new Date(iso);
      if (isNaN(d.getTime())) return null;
      return iso;
    };
    this.state = { start_date: startIso, end_date: endIso, start_display: formatFrench(startIso), end_display: formatFrench(endIso), status: 'all', department: 'all', viz: 'line' };
    this.availableStatuses = null;
    this.reportsList = null;
    this.categoryToDept = {};
  }

  async init() {
    const app = document.getElementById('app');
    if (app) app.innerHTML = `<div id="${this.containerId}"></div>`;
    // Try to fetch available public statuses from backend for the status filter
    try {
      const resp = await apiService.reports.getPublicStatuses();
      // backend returns an array of { key, label_fr, label_en, ... }
      let arr = null;
      if (resp && resp.data && Array.isArray(resp.data)) arr = resp.data;
      else if (Array.isArray(resp)) arr = resp;
      if (Array.isArray(arr)) {
        this.availableStatuses = arr.map(item => (typeof item === 'string' ? item : (item.key || item.value || ''))).filter(Boolean);
      } else {
        this.availableStatuses = null;
      }
    } catch (e) {
      this.availableStatuses = null;
    }
    // fetch category -> department map for client-side department filtering if needed
    try {
      const cats = await apiService.reports.getCategories();
      const arr = (cats && cats.data) || (Array.isArray(cats) ? cats : []);
      this.categoryToDept = {};
      if (Array.isArray(arr)) {
        arr.forEach(c => { if (c && c.key) this.categoryToDept[c.key] = c.department_key || c.department || null; });
      }
    } catch (e) {
      this.categoryToDept = {};
    }

    await this.loadAnalytics();
    this.render();

    // Listen for language changes to re-render controls and charts
    i18next.on('languageChanged', () => {
      document.getElementById('analytics-controls').innerHTML = this.renderControls();
      // Update pie chart titles
      const titles = document.querySelectorAll('#mayor-analytics-root h3');
      if (titles.length >= 4) {
        titles[0].textContent = i18next.t('mayor.departments.parks_green_spaces') || 'Parks';
        titles[1].textContent = i18next.t('mayor.departments.urban_planning') || 'Urban Planning';
        titles[2].textContent = i18next.t('mayor.departments.sanitation_health') || 'Sanitation';
        titles[3].textContent = i18next.t('mayor.departments.shared_services') || 'Shared Services';
      }
      this.renderChart();
      this.renderPieCharts();
    });
  }

  renderControls() {
    return `
      <div class="flex flex-wrap items-center gap-3 mb-4">
        <label class="flex items-center gap-2">
          <span class="text-sm">${i18next.t('common.start') || 'Start'}</span>
          <input id="analytics-start" type="text" placeholder="${i18next.t('mayor.datePlaceholder') || 'DD/MM/YYYY'}" class="border rounded px-2 h-10" />
        </label>
        <label class="flex items-center gap-2">
          <span class="text-sm">${i18next.t('common.end') || 'End'}</span>
          <input id="analytics-end" type="text" placeholder="${i18next.t('mayor.datePlaceholder') || 'DD/MM/YYYY'}" class="border rounded px-2 h-10" />
        </label>
        <label class="flex items-center gap-2">
          <span class="text-sm">${i18next.t('reports.filters.status') || 'Status'}</span>
          <select id="analytics-status" class="border rounded px-3 h-10">
            <option value="all">${i18next.t('reports.filters.all') || 'All'}</option>
            ${(() => {
              if (this.availableStatuses && Array.isArray(this.availableStatuses)) {
                return this.availableStatuses.map(s => {
                  const key = String(s).toLowerCase();
                  return `<option value="${key}">${i18next.t(`reports.status.${key}`) || key}</option>`;
                }).join('');
              }
              return `
              <option value="received">${i18next.t('reports.status.received') || 'Received'}</option>
              <option value="validated">${i18next.t('reports.status.validated') || 'Validated'}</option>
              <option value="assigned">${i18next.t('reports.status.assigned') || 'Assigned'}</option>
              <option value="in_progress">${i18next.t('reports.status.in_progress') || 'In Progress'}</option>
              <option value="resolved">${i18next.t('reports.status.resolved') || 'Resolved'}</option>
              <option value="archived">${i18next.t('reports.status.archived') || 'Archived'}</option>
            `;
            })()}
          </select>
        </label>

        <label class="flex items-center gap-2">
          <span class="text-sm">${i18next.t('reports.filters.department') || 'Department'}</span>
          <select id="analytics-department" class="border rounded px-3 h-10">
            <option value="all">${i18next.t('reports.filters.all') || 'All'}</option>
            <option value="parks_green_spaces">${i18next.t('mayor.departments.parks_green_spaces') || 'Parks & Green Spaces'}</option>
            <option value="urban_planning">${i18next.t('mayor.departments.urban_planning') || 'Urban Planning'}</option>
            <option value="sanitation_health">${i18next.t('mayor.departments.sanitation_health') || 'Sanitation & Health'}</option>
            <option value="shared_services">${i18next.t('mayor.departments.shared_services') || 'Shared Services'}</option>
          </select>
        </label>
        <!-- refresh button removed; chart auto-updates on filter changes -->
      </div>
    `;
  }

  render() {
    const root = document.getElementById(this.containerId);
    if (!root) return;
    root.innerHTML = `
      <div class="max-w-6xl mx-auto px-4 py-6">
        <div class="mb-4">
          <button id="analytics-back" class="btn-secondary h-10 px-3 flex items-center justify-center text-center">${i18next.t('common.back') || 'Back'}</button>
        </div>
        <div class="flex items-center justify-between mb-6">
          <h1 class="text-2xl font-bold">${i18next.t('mayor.analytics') || 'Analytics'}</h1>
        </div>
        <div id="analytics-controls">${this.renderControls()}</div>
        <div class="card">
          <canvas id="analyticsChart" height="260"></canvas>
        </div>
        <div class="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3">
          <div class="card p-2 text-center">
            <h3 class="text-xs font-medium mb-1">${i18next.t('mayor.departments.parks_green_spaces') || 'Parks'}</h3>
            <canvas id="pie-parks" height="120"></canvas>
          </div>
          <div class="card p-2 text-center">
            <h3 class="text-xs font-medium mb-1">${i18next.t('mayor.departments.urban_planning') || 'Urban Planning'}</h3>
            <canvas id="pie-urban" height="120"></canvas>
          </div>
          <div class="card p-2 text-center">
            <h3 class="text-xs font-medium mb-1">${i18next.t('mayor.departments.sanitation_health') || 'Sanitation'}</h3>
            <canvas id="pie-sanitation" height="120"></canvas>
          </div>
          <div class="card p-2 text-center">
            <h3 class="text-xs font-medium mb-1">${i18next.t('mayor.departments.shared_services') || 'Shared Services'}</h3>
            <canvas id="pie-shared" height="120"></canvas>
          </div>
          
        </div>
      </div>
    `;

    // wire controls
    const startEl = document.getElementById('analytics-start');
    const endEl = document.getElementById('analytics-end');
    const statusEl = document.getElementById('analytics-status');
    const departmentEl = document.getElementById('analytics-department');

    if (startEl) startEl.value = this.state.start_display || this.state.start_date;
    if (endEl) endEl.value = this.state.end_display || this.state.end_date;
    if (statusEl) statusEl.value = this.state.status;
    if (departmentEl) departmentEl.value = this.state.department || 'all';

    if (startEl) startEl.onchange = (e) => {
      const iso = this._parseFrenchToIso(e.target.value);
      if (iso) { this.state.start_date = iso; this.state.start_display = e.target.value; this.updateChart(); }
    };
    if (endEl) endEl.onchange = (e) => {
      const iso = this._parseFrenchToIso(e.target.value);
      if (iso) { this.state.end_date = iso; this.state.end_display = e.target.value; this.updateChart(); }
    };

    // initialize flatpickr calendars for better UX
    try {
      const lang = i18next.language || 'fr';
      if (startEl) {
        const opts = {
          dateFormat: 'd/m/Y',
          defaultDate: this.state.start_display,
          onChange: (selectedDates, dateStr) => { startEl.value = dateStr; startEl.dispatchEvent(new Event('change')); }
        };
        if (lang === 'fr') opts.locale = 'fr';
        flatpickr(startEl, opts);
      }
      if (endEl) {
        const opts2 = {
          dateFormat: 'd/m/Y',
          defaultDate: this.state.end_display,
          onChange: (selectedDates, dateStr) => { endEl.value = dateStr; endEl.dispatchEvent(new Event('change')); }
        };
        if (lang === 'fr') opts2.locale = 'fr';
        flatpickr(endEl, opts2);
      }
    } catch (e) {
      // ignore if flatpickr not available
      console.warn('flatpickr init failed', e);
    }
    if (statusEl) statusEl.onchange = (e) => { this.state.status = e.target.value; this.updateChart(); };
    if (departmentEl) departmentEl.onchange = (e) => { this.state.department = e.target.value; this.updateChart(); };

    const backEl = document.getElementById('analytics-back');
    if (backEl) backEl.onclick = () => { router.navigate('/mayor/dashboard'); };

    this.renderChart();
    this.renderPieCharts();
  }

  renderPieCharts() {
    // Determine statuses list
    const statuses = (this.availableStatuses && Array.isArray(this.availableStatuses) && this.availableStatuses.length > 0)
      ? this.availableStatuses.map(s => String(s).toLowerCase())
      : ['received','validated','assigned','in_progress','resolved','archived'];

    // Initialize counts
    const deptKeys = ['parks_green_spaces','urban_planning','sanitation_health','shared_services'];
    const deptCounts = {};
    deptKeys.forEach(k => { deptCounts[k] = {}; statuses.forEach(s => deptCounts[k][s] = 0); });
    const overallDeptTotals = {}; deptKeys.forEach(k => overallDeptTotals[k] = 0);

    // build incidents list same as formatTimeSeries
    const incidents = [];
    if (this.reportsList && Array.isArray(this.reportsList)) {
      this.reportsList.forEach(r => incidents.push({ created_at: r.created_at, category: r.category_key || r.category, status: r.status }));
    } else {
      const raw = this.dataCache || {};
      const mapInc = (raw.map_data && raw.map_data.incidents) || [];
      mapInc.forEach(i => incidents.push(i));
    }

    incidents.forEach(i => {
      // apply global filters: date range
      if (this.state.start_date || this.state.end_date) {
        const dt = i.created_at ? new Date(i.created_at).toISOString().slice(0,10) : null;
        if (this.state.start_date && dt && dt < this.state.start_date) return;
        if (this.state.end_date && dt && dt > this.state.end_date) return;
      }
      // apply status filter if set (this filters which incidents are considered)
      if (this.state.status && this.state.status !== 'all') {
        if ((i.status || '').toLowerCase() !== String(this.state.status).toLowerCase()) return;
      }

      const catKey = i.category || i.category_key || i.categoryKey;
      const dept = (this.categoryToDept && catKey) ? (this.categoryToDept[catKey] || null) : null;
      const statusKey = (i.status || 'received').toLowerCase();
      if (dept && deptCounts[dept] && typeof deptCounts[dept][statusKey] !== 'undefined') {
        deptCounts[dept][statusKey] += 1;
        overallDeptTotals[dept] += 1;
      }
    });

    // Prepare colors and labels
    const statusLabels = statuses.map(s => i18next.t(`reports.status.${s}`) || s);
    const statusColors = ['#6B7280','#3B82F6','#F97316','#F59E0B','#10B981','#374151'];

    // Render per-department pies
    const makePie = (canvasId, labels, data, colors) => {
      const el = document.getElementById(canvasId);
      if (!el) return;
      if (this.pieCharts[canvasId]) { this.pieCharts[canvasId].destroy(); this.pieCharts[canvasId] = null; }
      const ctx = el.getContext('2d');
      this.pieCharts[canvasId] = new Chart(ctx, {
        type: 'pie',
        data: { labels, datasets: [{ data, backgroundColor: colors }] },
        options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
      });
    };

    // Per-department
    makePie('pie-parks', statusLabels, statuses.map(s => deptCounts['parks_green_spaces'][s] || 0), statusColors);
    makePie('pie-urban', statusLabels, statuses.map(s => deptCounts['urban_planning'][s] || 0), statusColors);
    makePie('pie-sanitation', statusLabels, statuses.map(s => deptCounts['sanitation_health'][s] || 0), statusColors);
    makePie('pie-shared', statusLabels, statuses.map(s => deptCounts['shared_services'][s] || 0), statusColors);

    // overall pie removed — only per-department pies are shown
  }

  async loadAnalytics() {
    try {
      const params = {};
      if (this.state.start_date) params.start_date = this.state.start_date;
      if (this.state.end_date) params.end_date = this.state.end_date;
      if (this.state.status && this.state.status !== 'all') params.status = this.state.status;
      if (this.state.department && this.state.department !== 'all') params.department = this.state.department;
      const resp = await apiService.mayor.getAnalytics(params);
      this.dataCache = (resp && resp.data) ? resp.data : (resp || {});

      // Also fetch detailed reports for accurate time-series aggregation and filtering
      try {
        const rpParams = { per_page: 1000 };
        if (this.state.start_date) rpParams.start_date = this.state.start_date;
        if (this.state.end_date) rpParams.end_date = this.state.end_date;
        if (this.state.status && this.state.status !== 'all') rpParams.status = this.state.status;
        if (this.state.department && this.state.department !== 'all') rpParams.department_key = this.state.department;
        const reportsResp = await apiService.mayor.getReports(rpParams);
        const reportsData = (reportsResp && reportsResp.data && reportsResp.data.reports) ? reportsResp.data.reports : (reportsResp && reportsResp.reports) ? reportsResp.reports : [];
        this.reportsList = Array.isArray(reportsData) ? reportsData : [];
      } catch (e) {
        this.reportsList = null;
      }
    } catch (e) {
      console.error('Failed to load analytics', e);
      this.dataCache = {};
    }
  }

  formatTimeSeries() {
    // Prefer detailed reports (with created_at) for accurate time series aggregation
    const incidents = [];
    if (this.reportsList && Array.isArray(this.reportsList)) {
      this.reportsList.forEach(r => {
        incidents.push({ created_at: r.created_at, category: r.category_key || r.category, status: r.status, case_id: r.case_id });
      });
    } else {
      const raw = this.dataCache || {};
      const mapInc = (raw.map_data && raw.map_data.incidents) || [];
      mapInc.forEach(i => incidents.push(i));
    }
    // Always build labels from selected start -> end so x-axis matches selection
    const labels = [];
    const values = [];
    const start = this.state.start_date ? new Date(this.state.start_date) : (() => { const d = new Date(); d.setDate(d.getDate()-29); return d; })();
    const end = this.state.end_date ? new Date(this.state.end_date) : new Date();
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      labels.push(new Date(d).toISOString().slice(0,10));
      values.push(0);
    }

    if (incidents.length > 0) {
      const counts = {};
      incidents.forEach(i => {
        // Apply client-side filtering for department and status if necessary
        if (this.state.department && this.state.department !== 'all') {
          const catKey = i.category || i.category_key || i.categoryKey;
          const dept = (this.categoryToDept && catKey) ? (this.categoryToDept[catKey] || null) : null;
          if (dept !== this.state.department) return; // skip
        }
        if (this.state.status && this.state.status !== 'all') {
          if ((i.status || '').toLowerCase() !== String(this.state.status).toLowerCase()) return;
        }
        const dt = i.created_at ? new Date(i.created_at).toISOString().slice(0,10) : new Date().toISOString().slice(0,10);
        counts[dt] = (counts[dt] || 0) + 1;
      });
      for (let i = 0; i < labels.length; i++) values[i] = counts[labels[i]] || 0;
    }

    return { labels, series: [{ label: 'Incidents', data: values }] };
  }

  renderChart() {
    const canvas = document.getElementById('analyticsChart');
    if (!canvas) return;
    const prepared = this.formatTimeSeries();
    const labels = prepared.labels || [];
    const datasets = (prepared.series || []).map((s, idx) => ({ label: s.label, data: s.data, borderColor: '#2563eb', backgroundColor: 'rgba(37,99,235,0.08)', fill: true }));
    if (this.chart) { this.chart.destroy(); this.chart = null; }
    const ctx = canvas.getContext('2d');
    // display x-axis labels in localized date format
    const lang = i18next.language || 'fr';
    const formatLocalized = (iso) => {
      if (!iso) return '';
      const date = new Date(iso);
      const locale = (lang === 'en' ? 'en-US' : (lang === 'ar' ? 'ar-TN' : 'fr-FR'));
      return date.toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' });
    };
    const labelsFormatted = labels.map(l => formatLocalized(l));
    this.chart = new Chart(ctx, {
      type: this.state.viz === 'bar' ? 'bar' : 'line',
      data: { labels: labelsFormatted, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { display: true },
          y: {
            beginAtZero: true,
            ticks: {
              stepSize: 1,
              callback: (v) => Number(v).toFixed(0)
            }
          }
        }
      }
    });
  }

  async updateChart() {
    await this.loadAnalytics();
    this.renderChart();
  }

}
