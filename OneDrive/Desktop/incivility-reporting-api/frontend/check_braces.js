const fs = require('fs');
const s = fs.readFileSync('src/i18n/translations.js','utf8');
let bal = 0;
let line = 1;
for (let i = 0; i < s.length; i++) {
  if (s[i] === '\n') line++;
  if (s[i] === '{') bal++;
  if (s[i] === '}') bal--;
  if (bal < 0) { console.log('NEGATIVE', i, 'LINE', line); process.exit(0); }
}
console.log('BALANCE', bal, 'LAST_LINE', line);
