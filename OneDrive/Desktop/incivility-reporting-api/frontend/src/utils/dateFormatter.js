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
    ar: 'ar-TN-u-nu-latn'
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
 * Return a localized string of days and remaining hours since date (e.g., "3 jours 5 heures").
 * For durations under one hour, show minutes (1-59 mins).
 */
export const getDaysHours = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = Math.max(0, now - date);
  const diffMinsTotal = Math.floor(diffMs / (1000 * 60));
  const diffHoursTotal = Math.floor(diffMinsTotal / 60);
  const days = Math.floor(diffHoursTotal / 24);
  const hours = diffHoursTotal % 24;
  const minutes = diffMinsTotal % 60;
  const t = i18next.t.bind(i18next);

  if (diffMinsTotal < 1) return t('common.time.justNow');
  if (diffMinsTotal < 60) {
    const minUnit = diffMinsTotal > 1 ? t('common.time.unit_minute_plural') : t('common.time.unit_minute');
    return `${diffMinsTotal} ${minUnit}`;
  }

  if (days <= 0) {
    if (diffHoursTotal === 0) return t('common.time.justNow');
    const hourUnit = diffHoursTotal > 1 ? t('common.time.unit_hour_plural') : t('common.time.unit_hour');
    return `${diffHoursTotal} ${hourUnit}`;
  }

  // Build composite like "3 jours 5 heures" but omit hours when zero
  if (hours > 0) {
    const dayUnit = days > 1 ? t('common.time.unit_day_plural') : t('common.time.unit_day');
    const hourUnit = hours > 1 ? t('common.time.unit_hour_plural') : t('common.time.unit_hour');
    return `${days} ${dayUnit} ${hours} ${hourUnit}`;
  }
  const dayUnit = days > 1 ? t('common.time.unit_day_plural') : t('common.time.unit_day');
  return `${days} ${dayUnit}`;
};

/**
 * Format date range
 */
export const formatDateRange = (startDate, endDate) => {
  if (!startDate || !endDate) return '';
  
  return `${formatDate(startDate)} - ${formatDate(endDate)}`;
};
