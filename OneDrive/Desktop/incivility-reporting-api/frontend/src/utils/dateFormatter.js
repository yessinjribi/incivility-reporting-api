/**
 * Date Formatting Utilities
 * Localized date/time formatting for FR/EN/AR
 */

import i18next from 'i18next';

/**
 * Format date based on current language
 */
export const formatDate = (dateString, format = 'short') => {
  if (!dateString) return '';
  
  const date = new Date(dateString);
  const locale = i18next.language || 'fr';
  
  const localeMap = {
    fr: 'fr-FR',
    en: 'en-US',
    ar: 'ar-SA'
  };
  
  const options = {
    short: { year: 'numeric', month: 'short', day: 'numeric' },
    long: { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' },
    time: { hour: '2-digit', minute: '2-digit' }
  };
  
  // Use toLocaleString so long format can include time components across locales
  return date.toLocaleString(localeMap[locale], options[format]);
};

/**
 * Get relative time (e.g., "2 hours ago")
 */
export const getRelativeTime = (dateString) => {
  if (!dateString) return '';
  
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  
  const t = i18next.t.bind(i18next);
  
  if (diffMins < 1) return t('common.time.justNow');
  if (diffMins < 60) return t('common.time.minutesAgo', { count: diffMins });
  if (diffHours < 24) return t('common.time.hoursAgo', { count: diffHours });
  if (diffDays < 7) return t('common.time.daysAgo', { count: diffDays });
  
  return formatDate(dateString, 'short');
};

/**
 * Format date range
 */
export const formatDateRange = (startDate, endDate) => {
  if (!startDate || !endDate) return '';
  
  return `${formatDate(startDate)} - ${formatDate(endDate)}`;
};
