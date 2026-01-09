import fs from 'fs';
const content = `export const translations = {
  fr: { translation: { common: { all: 'Tous' }, worker: { totalResolved: 'Résolus (total)' } } },
  en: { translation: { common: { all: 'All' }, worker: { totalResolved: 'Resolved (total)' } } },
  ar: { translation: { common: { all: 'الكل' }, worker: { totalResolved: 'المحُلّات (الإجمالي)' } } }
};
`;
fs.writeFileSync('frontend/src/i18n/translations.js', content, 'utf8');
console.log('OK');
