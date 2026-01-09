/**
 * Status Badge Component
 * Displays status with appropriate colors and translations
 */

import i18next from 'i18next';

export const StatusBadge = (status) => {
  const statusConfig = {
    pending: {
      color: 'bg-yellow-100 text-yellow-800',
      icon: '⏳'
    },
    in_progress: {
      color: 'bg-blue-100 text-blue-800',
      icon: '🔄'
    },
    received: {
      color: 'bg-indigo-100 text-indigo-800',
      icon: '📥'
    },
    resolved: {
      color: 'bg-green-100 text-green-800',
      icon: '✅'
    },
    rejected: {
      color: 'bg-red-100 text-red-800',
      icon: '❌'
    },
    validated: {
      color: 'bg-purple-100 text-purple-800',
      icon: '✓'
    }
  };
  
  const config = statusConfig[status] || statusConfig.pending;
  // Prefer worker-specific short labels when available (e.g., 'inProgress'),
  // falling back to the shared `reports.status.<status>` key.
  const toCamel = (s) => s ? s.replace(/_([a-z])/g, (_, c) => c.toUpperCase()) : s;
  const workerKey = `worker.${toCamel(status)}`;
  const reportsKey = `reports.status.${status}`;
  const label = i18next.exists && i18next.exists(workerKey) ? i18next.t(workerKey) : i18next.t(reportsKey);
  
  return `
    <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color}">
      <span>${label}</span>
    </span>
  `;
};

export const SeverityBadge = (severity) => {
  const severityConfig = {
    1: { color: 'bg-gray-100 text-gray-800', label: 'reports.severity.low' },
    2: { color: 'bg-yellow-100 text-yellow-800', label: 'reports.severity.medium' },
    3: { color: 'bg-orange-100 text-orange-800', label: 'reports.severity.high' },
    4: { color: 'bg-red-100 text-red-800', label: 'reports.severity.critical' }
  };
  
  const config = severityConfig[severity] || severityConfig[1];
  const label = i18next.t(config.label);
  
  return `
    <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color}">
      ${label}
    </span>
  `;
};
