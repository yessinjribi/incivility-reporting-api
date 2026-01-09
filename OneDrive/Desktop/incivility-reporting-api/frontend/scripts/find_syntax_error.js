const fs=require('fs');
const path=require('path');
const fullPath=path.resolve(__dirname, '../src/i18n/translations.js');
const tmpPath=path.resolve(__dirname, '../src/i18n/_partial_test.js');
const content=fs.readFileSync(fullPath,'utf8');
const lines=content.split(/\r?\n/);
let lo=1, hi=lines.length, bad=hi+1;
(async ()=>{
  while(lo<=hi){
    const mid=Math.floor((lo+hi)/2);
    fs.writeFileSync(tmpPath, lines.slice(0,mid).join('\n'));
    try{
      await import('file://'+tmpPath.replace(/\\/g,'/'));
      lo=mid+1;
    }catch(e){
      bad=mid; hi=mid-1;
    }
  }
  console.log('First failing line:', bad);
  if(fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
})();
