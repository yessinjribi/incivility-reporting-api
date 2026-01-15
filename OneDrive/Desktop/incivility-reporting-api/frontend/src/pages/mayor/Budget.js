import Chart from 'chart.js/auto';
import apiService from '../../services/api';
import { getCurrentLanguage } from '../../i18n/index.js';
import i18next from 'i18next';
import flatpickr from 'flatpickr';
import 'flatpickr/dist/flatpickr.css';
import { showToast } from '../../utils/toast.js';

export class MayorBudget {
  constructor() {
    this.containerId = 'mayor-budget-root';
    this.budgetData = null;
    this.analytics = null;
    this.budgetHistory = [];
    this.donut = null;
    this.lineChart = null;
  }

  async init() {
    const app = document.getElementById('app');
    if (app) app.innerHTML = `<div id="${this.containerId}"></div>`;
    await this.loadData();
    this.render();
    // wireDepartmentButtons is called from render() to ensure fresh bindings
    this.initAnalyticsControls();
  }

  // removed per-department chart; departments now show percentage text only

  initAnalyticsControls() {
    // setup flatpickr inputs and select handlers
    try {
      const start = document.getElementById('analytics-start');
      const end = document.getElementById('analytics-end');
      const dept = document.getElementById('analytics-department');
      if (start) flatpickr(start, { dateFormat: 'Y-m-d', onChange: () => this.fetchTimeseries() });
      if (end) flatpickr(end, { dateFormat: 'Y-m-d', onChange: () => this.fetchTimeseries() });
      if (dept) dept.addEventListener('change', () => this.fetchTimeseries());
      // initial fetch
      this.fetchTimeseries();
    } catch (e) {
      console.warn('Analytics controls init failed', e);
    }
  }

  async fetchTimeseries() {
    const start = document.getElementById('analytics-start')?.value || null;
    const end = document.getElementById('analytics-end')?.value || null;
    const deptVal = document.getElementById('analytics-department')?.value || 'all';
    const params = {};
    if (start) params.start = start;
    if (end) params.end = end;
    if (deptVal && deptVal !== 'all') params.department = deptVal;

    try {
      const resp = await apiService.mayor.getBudgetTimeseries(params);
      const labels = resp.labels || [];
      const data = resp.data || [];
      this.analytics = { labels, datasets: [{ label: this.safeT('mayor.totalRemaining') || 'Remaining', data, color: '#2563eb' }] };
      this.initLineChart();
    } catch (e) {
      console.error('Failed to load timeseries', e);
    }
  }

  async loadData() {
    try {
      console.log('Loading budget data...');
      const budgetData = await apiService.mayor.getBudget();
      console.log('Budget data loaded:', budgetData);
      this.budgetData = budgetData || {};
      
      // Use backend-provided values; do not override from localStorage
    } catch (e) {
      console.error('Failed to load budget', e);
      if (e.response) {
        console.error('API Error details:', e.response.status, e.response.data);
        if (e.response.status === 401) {
          console.error('Authentication required - please login as a mayor');
        } else if (e.response.status === 403) {
          console.error('Access denied - mayor role required');
        }
      }
      this.budgetData = { total_allocated: 0, total_budget: 0, budgets: [] };
    }
    // set overall last-updated if present
    try {
      const overallUpdated = this.budgetData && this.budgetData.total_budget_last_updated;
      if (overallUpdated) {
        const el = document && document.getElementById && document.getElementById('overall-last-updated');
        if (el) el.textContent = `${this.safeT('mayor.lastUpdated') || 'Last updated'}: ${new Date(overallUpdated).toLocaleString()}`;
      }
    } catch (e) { /* ignore DOM timing */ }
    try {
      const a = await apiService.mayor.getBudgetAnalytics();
      this.analytics = a || {};
    } catch (e) {
      console.warn('No analytics available', e);
      this.analytics = {};
    }
    
    // Load budget history
    try {
      const history = await apiService.mayor.getBudgetHistory();
      this.budgetHistory = history || [];
    } catch (e) {
      console.warn('No budget history available', e);
      this.budgetHistory = [];
    }
  }

  render() {
    const t = (key) => i18next.t(key);
    const root = document.getElementById(this.containerId);
    if (!root) return;
    
    // Use the direct budget data structure from API
    const summary = {
      total_allocated: this.budgetData.total_allocated || 0,
      total_budget: this.budgetData.total_budget || 0,
      total_remaining: (this.budgetData.total_budget || 0) - (this.budgetData.total_allocated || 0)
    };
    
    console.log('Rendering with summary:', summary);
    
    // Get budgets array from the simplified API structure
    const budgets = this.budgetData.budgets || [];

    const displayTotals = {
      totalAllocated: summary.total_allocated,
      totalRemaining: summary.total_remaining
    };

    // Ensure 4 departments present in deterministic order
    const deptKeys = ['parks_green_spaces','urban_planning','sanitation_health','shared_services'];
    const deptItems = deptKeys.map(k => {
      const found = budgets.find(b => String(b.department) === String(k));
      if (found) return Object.assign({ key: k }, found);
      return { key: k, department: k, department_head: "Aucun chef de département", allocated: 0, spent: 0, remaining: 0, usage_percentage: 0, alert_status: 'normal' };
    });

    root.innerHTML = `
      <div class="max-w-6xl mx-auto px-4 py-6">
        <div class="mb-4">
          <button id="budget-back" class="btn-secondary h-10 px-3 flex items-center justify-center text-center">${t('common.back') || 'Back'}</button>
        </div>
        <div class="flex items-center justify-center mb-6">
          <h1 class="text-2xl font-bold text-center">${t('mayor.manageBudgetTitle') || 'Manage budget'}</h1>
        </div>

        <div class="grid grid-cols-1 gap-4 mb-6 md:grid-cols-1">
          <div class="card p-4 w-full">
            <div class="text-center mb-4">
              <h3 class="text-lg font-medium">${t('mayor.budgetSummary') || 'Aperçu du Budget'}</h3>
            </div>

            <!-- 3 Budget Fields -->
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
              <!-- Total Municipality Budget -->
              <div class="text-center p-3 bg-blue-50 rounded-lg border">
                <div class="text-lg font-bold text-blue-600">${this.formatCurrency(summary.total_budget)}</div>
                <div class="text-xs text-gray-600 mt-1">${t('mayor.overallBudget') || 'Budget Total'}</div>
              </div>
              
              <!-- Total Allocated to Departments -->
              <div class="text-center p-3 bg-green-50 rounded-lg border">
                <div class="text-lg font-bold text-green-600">${this.formatCurrency(summary.total_allocated)}</div>
                <div class="text-xs text-gray-600 mt-1">${t('mayor.totalAllocated') || 'Total Alloué'}</div>
              </div>
              
              <!-- Remaining Budget -->
              <div class="text-center p-3 bg-purple-50 rounded-lg border">
                <div class="text-lg font-bold text-purple-600">${this.formatCurrency(summary.total_remaining)}</div>
                <div class="text-xs text-gray-600 mt-1">${t('mayor.totalRemaining') || 'Budget Restant'}</div>
              </div>
            </div>

            <!-- Budget Management Controls -->
            <div class="border-t pt-4">
              <label class="block text-sm text-gray-700 mb-2 text-center">${summary.total_budget === 0 ? (t('mayor.setInitialBudget') || 'Set Initial Budget') : (t('mayor.addToBudget') || 'Add to Budget')}</label>
              <div class="flex gap-2 items-center justify-center">
                <input id="overall-available" type="text" inputmode="numeric" class="input-field h-9 w-32" value="0" />
                <button id="distribute-overall-btn" class="btn-primary h-10 px-4 inline-flex items-center justify-center text-center">${summary.total_budget === 0 ? (t('mayor.setBudget') || 'Set Budget') : (t('mayor.addBudget') || 'Add Budget')}</button>
              </div>
              <div id="overall-alert" class="mt-2 text-xs text-center"></div>
              <div id="overall-last-updated" class="mt-2 text-xs text-gray-600 text-center"></div>
            </div>
          </div>
        </div>

        <!-- Budget Operations History -->
        <div class="grid grid-cols-1 gap-4 mb-6">
          <div class="card p-4 w-full">
            <div class="text-center mb-4">
              <h3 class="text-lg font-medium">${t('mayor.budgetHistory') || 'Historique du Budget'}</h3>
            </div>
            
            <div class="max-h-96 overflow-y-auto space-y-3" id="budget-history-container">
              ${this.renderBudgetHistory()}
            </div>
          </div>
        </div>

        <div class="mb-4">
          <h2 class="text-lg font-semibold">${t('mayor.departmentsTitle') || 'Departments'}</h2>
        </div>

        <div id="departments-list" class="grid grid-cols-1 md:grid-cols-2 gap-3">
          ${deptItems.map(b => `
            <div class="dept-item">
              ${this.renderDepartmentCard({ key: b.key, name: b.department, head_name: b.department_head || b.department_head, allocated: b.allocated || b.allocated, spent: b.spent || b.spent, usage_percentage: b.usage_percentage || 0, remaining: b.remaining || 0, alert_status: b.alert_status || 'normal' })}
              ${this.renderDepartmentHistoryCard(b)}
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Edit modal -->
      <div id="budget-edit-modal" class="hidden fixed inset-0 bg-black bg-opacity-40 items-center justify-center">
        <div class="bg-white rounded p-4 w-full max-w-lg">
          <h3 class="text-lg font-semibold mb-2">${t('mayor.allocateToDepartment') || 'Allouer au Département'}</h3>
          <form id="budget-edit-form">
            <div class="mb-2">
              <label class="block text-sm">${t('mayor.amountToAllocate') || 'Montant à allouer'}</label>
              <input id="edit-allocated" type="text" inputmode="numeric" placeholder="0" class="border rounded w-full px-2 h-10" />
            </div>
            <div class="flex gap-2 justify-end">
              <button type="button" id="edit-cancel" class="btn-secondary h-10">${t('common.cancel') || 'Annuler'}</button>
              <button type="submit" id="edit-save" class="btn-primary h-10">${t('mayor.allocate') || 'Allouer'}</button>
            </div>
          </form>
        </div>
      </div>
    `;

    const back = document.getElementById('budget-back');
    if (back) back.onclick = () => window.router.navigateTo('/mayor/dashboard');

    // attach distribute handler
    const distributeBtn = document.getElementById('distribute-overall-btn');
    if (distributeBtn) {
      distributeBtn.removeEventListener('click', this.handleDistribute.bind(this));
      distributeBtn.addEventListener('click', this.handleDistribute.bind(this));
    }

    // Adjust input width to match title length and center layout
    try {
      const titleEl = document.getElementById('budget-card-title');
      const inputEl = document.getElementById('overall-available');
      const container = inputEl && inputEl.parentElement;
      if (titleEl && inputEl) {
        // measure title width and apply (with min/max clamp)
        const w = Math.min(Math.max(titleEl.offsetWidth, 80), 280);
        inputEl.style.width = `${w}px`;
      }
      if (container) container.style.justifyContent = 'center';
    } catch (e) { /* ignore visual adjustments errors */ }
    // No per-department charts to init

    // bind department buttons after rendering
    try { this.wireDepartmentButtons(); } catch (e) { console.warn('wireDepartmentButtons failed', e); }

    // update overall last-updated display
    try {
      const last = summary.raw && summary.raw.overall_budget_last_updated;
      const el = document.getElementById('overall-last-updated');
      if (el) el.textContent = last ? `${this.safeT('mayor.lastUpdated') || 'Last updated'}: ${new Date(last).toLocaleString()}` : ''; 
    } catch (e) { /* ignore */ }
  }

  renderDepartmentCard(b) {
    const usagePct = b.usage_percentage || 0;
    const alert = b.alert_level || null; // 'normal'|'warning'|'critical'
    const alertLabel = alert === 'critical' ? 'critical' : (alert === 'warning' ? 'warning' : 'ok');
    const deptLabel = i18next.t(`mayor.departments.${b.key}`) || i18next.t(`reports.department.${b.key}`) || i18next.t(`department.${b.key}`) || b.name || b.key;
    const spentLabel = this.safeT('mayor.totalSpent') || 'spent';
    const allocateLabel = this.safeT('mayor.allocate') || 'Allocate';
    const alertText = alert ? (i18next.t(`mayor.alertLevels.${alert}`) || alertLabel) : '';
    return `
      <div class="card p-3 flex items-center justify-between">
        <div>
          <div class="text-sm font-medium">${deptLabel}</div>
          <div class="text-xs text-gray-600" style="margin-bottom: 8px;">${b.department_head || b.head_name || (this.safeT('mayor.noDepartmentHead') || 'Aucun chef de département')}</div>
          <div class="text-sm mt-2">
            <strong>${this.safeT('mayor.allocated') || 'Allocated'}:</strong> ${this.formatCurrency(b.allocated || 0)} &nbsp;&nbsp; 
            <strong>${this.safeT('mayor.totalSpent') || 'Depense'}:</strong> ${this.formatCurrency(b.spent || 0)}
          </div>
          <div class="text-sm mt-1">
            <strong>${this.safeT('mayor.remaining') || 'Remaining'}:</strong> ${this.formatCurrency((b.allocated || 0) - (b.spent || 0))}
          </div>
          ${(() => {
            const txs = b.transactions || [];
            if (!txs || txs.length === 0) return '';
            return `<div class="mt-3 bg-gray-50 p-2 rounded text-xs" style="max-height:160px; overflow-y:auto;">
                <div class="font-medium mb-1">${this.safeT('mayor.transactionHistory') || 'History'}</div>
                ${txs.map(t => {
                  const when = t.created_at ? (new Date(t.created_at)).toLocaleString() : '';
                  const sign = (t.amount >= 0) ? '+' : '-';
                  return `<div class="flex justify-between py-1 border-b border-gray-100"><div>${sign}${this.formatCurrency(Math.abs(t.amount))}</div><div class="text-gray-500">${when}</div></div>`;
                }).join('')}
              </div>`;
          })()}
        </div>
          <div class="text-right flex flex-col items-end">
          <div class="mb-2 text-sm font-medium">${(() => {
            const allocated = Number(b.allocated || 0);
            const spent = Number(b.spent || 0);
            const remainingPct = allocated > 0 ? Math.max(0, Math.round(((allocated - spent) / allocated) * 100)) : 0;
            const label = (this.safeT && this.safeT('mayor.remaining')) || (this.safeT && this.safeT('mayor.totalRemaining')) || 'Remaining';
            return `${remainingPct}% ${label}`;
          })()}</div>
          <div class="mb-2"><button data-dept="${b.key}" class="btn-secondary btn-edit inline-flex items-center justify-center text-sm">${allocateLabel}</button></div>
          <div class="text-xs ${alert === 'critical' ? 'text-red-600' : alert === 'warning' ? 'text-yellow-600' : 'text-green-600'}">${alertText}</div>
        </div>
      </div>
    `;
  }

  initDonut() {
    const canvas = document.getElementById('budget-donut');
    if (!canvas) return;
    const summary = this.budgetData || { total_budget: 0, total_allocated: 0 };
    const used = summary.total_allocated || 0;
    const remaining = Math.max((summary.total_budget || 0) - used, 0);
    if (this.donut) { this.donut.destroy(); this.donut = null; }
    const ctx = canvas.getContext('2d');
    this.donut = new Chart(ctx, {
      type: 'doughnut',
      data: { labels: ['Used','Remaining'], datasets: [{ data: [used, remaining], backgroundColor: ['#ef4444','#10b981'] }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
    });
  }

  initLineChart() {
    const canvas = document.getElementById('budget-line');
    if (!canvas) return;
    const a = this.analytics || {};
    // Expecting analytics format: { labels: [...], datasets: [{ label, data }] }
    const labels = (a.labels && a.labels.map(l => l)) || [];
    const datasets = (a.datasets && a.datasets.map(ds => ({ label: ds.label, data: ds.data, borderColor: ds.color || '#2563eb', fill: false }))) || [];
    if (this.lineChart) { this.lineChart.destroy(); this.lineChart = null; }
    const ctx = canvas.getContext('2d');
    this.lineChart = new Chart(ctx, {
      type: 'line',
      data: { labels, datasets },
      options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }
    });
  }

  wireDepartmentButtons() {
    const editBtns = Array.from(document.querySelectorAll('.btn-edit'));
    const modal = document.getElementById('budget-edit-modal');
    const form = document.getElementById('budget-edit-form');
    let currentDept = null;

    editBtns.forEach(btn => btn.addEventListener('click', (e) => {
      const dk = btn.getAttribute('data-dept');
      currentDept = dk;
      const bud = (this.budgetData.budgets || []).find(x => x.key === dk) || {};
      // Clear input for new allocation amount
      document.getElementById('edit-allocated').value = '';
      document.getElementById('edit-allocated').placeholder = (this.safeT && this.safeT('mayor.amountToAllocate')) || 'Montant à allouer';
      modal.classList.remove('hidden');
      modal.style.display = 'flex';
    }));

    document.getElementById('edit-cancel').addEventListener('click', () => {
      modal.classList.add('hidden'); modal.style.display = 'none';
    });

        form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      if (!currentDept) return;
          // Follow overall budget UX: treat the input as an increment amount
          const delta = this.parseBudgetInput(document.getElementById('edit-allocated').value) || 0;
      
          const current = (this.budgetData.budgets || []).find(x => String(x.department) === String(currentDept) || String(x.key) === String(currentDept)) || {};
          const currentSpent = current ? (current.spent || 0) : 0;
          const resulting = (current.allocated || 0) + delta;
          if (resulting < currentSpent) {
            showToast(this.safeT('mayor.errorAllocationBelowSpent') || 'Cannot allocate less than already spent', 'error');
            return;
          }




          // check municipality-level remaining budget (total_budget - total_allocated)
          const totalBudget = this.budgetData.total_budget || 0;
          const totalAllocated = this.budgetData.total_allocated || 0;
          const municipalityRemaining = Math.max(0, totalBudget - totalAllocated);

          if (delta > municipalityRemaining) {
            showToast(`Budget insuffisant. Disponible: ${this.formatCurrency(municipalityRemaining)}`, 'error');
            return;
          }

          if (delta <= 0) {
            showToast('Le montant doit être positif', 'error');
            return;
          }
      
      // optimistic update - ensure department exists in budgets array
      const prevBudgets = JSON.parse(JSON.stringify(this.budgetData.budgets || []));
      let budgetItem = (this.budgetData.budgets || []).find(x => x.key === currentDept);
      if (!budgetItem) {
        // Create new department budget entry
        budgetItem = {
          key: currentDept,
          department: currentDept, 
          allocated: 0,
          spent: 0,
          remaining: 0,
          usage_percentage: 0,
          alert_status: 'normal'
        };
        this.budgetData.budgets = this.budgetData.budgets || [];
        this.budgetData.budgets.push(budgetItem);
      }
      budgetItem.allocated = (budgetItem.allocated || 0) + delta;
      budgetItem.remaining = budgetItem.allocated - (budgetItem.spent || 0);
      budgetItem.usage_percentage = budgetItem.allocated > 0 ? ((budgetItem.spent || 0) / budgetItem.allocated * 100) : 0;
      
      // Recalculate totals in the flat structure
      this.budgetData.total_allocated = (this.budgetData.budgets || []).reduce((s,i)=>s+(i.allocated||0),0);
      // Recalculate total spent for departments only
      const recalculatedTotalSpent = (this.budgetData.budgets || []).reduce((s,i)=>s+(i.spent||0),0);
      
      this.render();
      modal.classList.add('hidden'); modal.style.display = 'none';

      try {
        await apiService.mayor.incrementDepartmentBudget(currentDept, delta);
        // refresh data to get updated totals and history
        await this.loadData();
        this.render();
        if (window.showToast) window.showToast(`Allocation de ${this.formatCurrency(delta)} réussie`, 'success');
      } catch (e) {
        console.error('Failed to update department budget', e);
        // Revert optimistic update
        this.budgetData.budgets = prevBudgets;
        this.budgetData.total_allocated = (prevBudgets || []).reduce((s,i)=>s+(i.allocated||0),0);
        this.render();
        if (window.showToast) window.showToast('Erreur lors de l\'allocation', 'error');
      }
    });
  }

  async handleDistribute() {
    const input = document.getElementById('overall-available');
    if (!input) {
      console.error('Input field not found');
      return;
    }
    
    const amountToAdd = this.parseBudgetInput(input.value) || 0;
    
    if (amountToAdd <= 0) {
      showToast('Veuillez entrer un montant valide', 'error');
      return;
    }
    
    console.log('Adding amount:', amountToAdd);
    
    // Check if this is the initial budget setup
    const currentBudget = this.budgetData?.budget?.overall_budget || 0;
    const isInitialSetup = currentBudget === 0;
    
    if (isInitialSetup) {
      console.log('Setting initial budget:', amountToAdd);
    } else {
      console.log('Incrementing existing budget by:', amountToAdd);
    }
    
    try {
      // Call backend to increment overall budget
      console.log('Calling API to increment budget...');
      const response = await apiService.mayor.incrementOverallBudget(amountToAdd);
      console.log('API response:', response);
      console.log('API response status:', response.status);
      console.log('API response data:', response.data);
      
      // Check if the API call was actually successful
      if (response.status !== 200 && response.status !== 201) {
        console.error('API call may have failed. Status:', response.status);
        throw new Error(`API returned status ${response.status}`);
      }
      
      // Clear the input field after adding
      input.value = '0';
      
      // Refresh budgets and analytics from backend
      console.log('Reloading data...');
      await this.loadData();
      console.log('Budget data after reload:', this.budgetData);
      
      // Verify the budget was updated
      const newBudget = this.budgetData?.budget?.overall_budget || 0;
      console.log('New overall budget in UI:', newBudget);
      
      this.render();
      
      const successMessage = i18next.t('common.success') || `Budget increased by ${this.formatCurrency(amountToAdd)}`;
      
      showToast(successMessage, 'success');
    } catch (e) {
      console.error('Failed to increment overall budget', e);
      showToast(i18next.t('common.error') || 'Error updating overall budget', 'error');
    }
  }

  renderDepartmentHistoryCard(b) {
    // Filter budget history for transactions related to this department
    const deptHistory = (this.budgetHistory || []).filter(item => {
      const deptMatch = (item.department === b.key || item.department_name === b.key || item.department === b.department);
      const allowedTypes = ['department_allocation', 'department_spent', 'incident_spent', 'municipality_budget'];
      return deptMatch && allowedTypes.includes(item.type);
    });

    // Always render a history card (may be empty). Includes a toggle to expand/collapse the scroll area.
    return `
      <div class="card p-2 bg-blue-50 text-xs mt-2">
        <div class="mb-2">
          <div class="font-medium text-blue-700">${i18next.t('mayor.spendingHistory')}</div>
        </div>
        <div class="history-content" style="max-height:140px; overflow-y:auto; transition: max-height 0.2s ease;">
          ${(!deptHistory || deptHistory.length === 0) ? `<div class="text-center text-gray-500 py-3">${i18next.t('mayor.noOperations')}</div>` : deptHistory.slice(0,5).map(item => {
            const lang = getCurrentLanguage() || 'fr';
            const locale = (lang === 'en' ? 'en-US' : (lang === 'ar' ? 'ar-TN' : 'fr-FR'));
            const when = item.created_at ? (new Date(item.created_at)).toLocaleString(locale) : '';
            const amount = item.amount || 0;
            const sign = amount >= 0 ? '+' : '-';
            let label = '';
            if (item.type === 'department_allocation') label = i18next.t('mayor.allocationByMayor');
            else if (item.type === 'incident_spent') label = i18next.t('mayor.incidentConsumption');
            else if (item.type === 'department_spent') label = i18next.t('mayor.reportedSpend');
            else label = item.type || '';
            const by = item.created_by ? ` ${i18next.t('mayor.by')} ${item.created_by}` : ''; 
            // Map known notes to localized labels when possible
            let noteLabel = '';
            if (item.note) {
              if (item.note.includes('Increment via mayor')) noteLabel = i18next.t('mayor.incrementViaMayor');
              else if (item.note.includes('resolution - standard cost')) {
                // Extract case ID from note like "Incident TUN-2026-01110930-5FAF6D resolution - standard cost"
                const caseIdMatch = item.note.match(/Incident ([^-]+-[^-]+-[^-]+-[^-]+) resolution - standard cost/);
                const caseId = caseIdMatch ? caseIdMatch[1] : '';
                noteLabel = `${i18next.t('mayor.incidentResolution')} ${caseId} - ${i18next.t('mayor.standardCost')}`;
              }
              else noteLabel = item.note;
            }

            return `
              <div class="bg-white p-2 rounded shadow-sm mb-2 flex justify-between items-start">
                <div class="pr-2 flex-1">
                  <div class="font-medium text-sm text-blue-700">${label}${by}</div>
                  ${noteLabel ? `<div class="text-xs text-gray-600 mt-1">— ${noteLabel}</div>` : ''}
                </div>
                <div class="text-right ml-3">
                  <div class="font-semibold text-blue-800">${sign}${this.formatCurrency(Math.abs(amount))}</div>
                  <div class="text-xs text-gray-500 mt-1">${when}</div>
                </div>
              </div>`;
          }).join('')}

          ${deptHistory && deptHistory.length > 5 ? `<div class="text-center text-blue-500 text-xs mt-1">+${deptHistory.length - 5} ${i18next.t('mayor.more')}</div>` : ''}
        </div>
      </div>`;
  }

  renderBudgetHistory() {
    if (!this.budgetHistory || this.budgetHistory.length === 0) {
      return `
        <div class="text-center py-8 text-gray-500">
          <div class="text-sm">${this.safeT('mayor.noBudgetOperations') || 'Aucune opération budgétaire pour le moment'}</div>
        </div>
      `;
    }

    return this.budgetHistory.map(item => {
      // Format date based on current language
      const lang = getCurrentLanguage() || 'fr';
      const locale = (lang === 'en' ? 'en-US' : (lang === 'ar' ? 'ar-TN' : 'fr-FR'));
      const date = new Date(item.created_at).toLocaleString(locale, {
        year: 'numeric',
        month: 'numeric', 
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        second: 'numeric',
        hour12: true
      });
      const amount = this.formatCurrency(Math.abs(item.amount));
      
      let description = '';
      let iconColor = 'bg-blue-500';
      
      if (item.type === 'municipality_budget') {
        description = `${this.safeT('mayor.budgetIncrementedBy') || 'Budget incrémenté de'} ${amount}`;
        iconColor = 'bg-blue-500';
      } else if (item.type === 'department_allocation') {
        const deptName = this.getDepartmentDisplayName(item.department_name || item.department || 'Unknown Department');
        description = `${this.safeT('mayor.allocatedToDepartment') || 'Alloué'} ${amount} ${this.safeT('mayor.toDepartment') || 'au département'} ${deptName}`;
        iconColor = 'bg-green-500';
      } else if (item.type === 'incident_spent') {
        description = `${this.safeT('mayor.incidentConsumption') || 'Consommation d\'incident'}${item.created_by ? ` ${this.safeT('mayor.by') || 'par'} ${item.created_by}` : ''}`;
        iconColor = 'bg-red-500';
      }
      
      // Handle note localization
      let note = item.note;
      if (note && (note.includes('Increment via mayor') || note === 'Increment via mayor overall endpoint' || note === 'Increment via mayor endpoint')) {
        note = this.safeT('mayor.incrementViaMayor') || note;
      } else if (note && note.includes('resolution - standard cost')) {
        // Extract case ID from note like "Incident TUN-2026-01110930-5FAF6D resolution - standard cost"
        const caseIdMatch = note.match(/Incident ([^-]+-[^-]+-[^-]+-[^-]+) resolution - standard cost/);
        const caseId = caseIdMatch ? caseIdMatch[1] : '';
        note = `${this.safeT('mayor.incidentResolution')} ${caseId} - ${this.safeT('mayor.standardCost')}`;
      }
      
      return `
        <div class="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg border">
          <div class="flex-shrink-0">
            <div class="w-8 h-8 ${iconColor} rounded-full flex items-center justify-center">
              <svg class="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clip-rule="evenodd"></path>
              </svg>
            </div>
          </div>
          <div class="flex-1 min-w-0">
            <p class="text-sm font-medium text-gray-900">${description}</p>
            <p class="text-xs text-gray-500">${date}</p>
            ${note ? `<p class="text-xs text-gray-400 mt-1">${note}</p>` : ''}
          </div>
        </div>
      `;
    }).join('');
  }

  getDepartmentDisplayName(deptKey) {
    // Prefer i18n translations (departments or department namespaces), fallback to key
    try {
      const k1 = `departments.${deptKey}`;
      const k2 = `department.${deptKey}`;
      const v1 = this.safeT ? this.safeT(k1) : i18next.t(k1);
      if (v1) return v1;
      const v2 = this.safeT ? this.safeT(k2) : i18next.t(k2);
      if (v2) return v2;
    } catch (e) { /* ignore */ }
    return deptKey;
  }

  formatCurrency(v) {
    try {
      const lang = getCurrentLanguage() || 'fr';
      // format as integer with grouping and append TND
      const fmt = new Intl.NumberFormat(lang === 'en' ? 'en-US' : (lang === 'ar' ? 'ar-TN' : 'fr-FR'), { minimumFractionDigits: 0, maximumFractionDigits: 0 });
      return `${fmt.format(Math.round((v||0))) } TND`;
    } catch (e) { return `${Math.round((v||0))} TND`; }
  }

  parseBudgetInput(val) {
    if (!val && val !== 0) return 0;
    // remove non-numeric characters except dot and minus
    const cleaned = String(val).replace(/[^0-9.-]+/g, '');
    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : num;
  }

  safeT(key) {
    try {
      const v = i18next.t(key);
      return (v && v !== key) ? v : null;
    } catch (e) { return null; }
  }
}

export default MayorBudget;
