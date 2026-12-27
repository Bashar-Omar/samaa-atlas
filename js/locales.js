'use strict';
const byId = id => document.getElementById(id);
const query = new URLSearchParams(location.search);
const prefs = {
  read(key, fallback=null) {
    try { return localStorage.getItem('samaa-atlas:'+key) ?? fallback; } catch { return fallback; }
  },
  write(key,value) { try { localStorage.setItem('samaa-atlas:'+key,value); return true; } catch { return false; } }
};
const arabic = (query.get('lang') || prefs.read('lang', navigator.language)).startsWith('ar');
const tr = (en,ar) => arabic ? ar : en;
const cityNames = {Cairo:'القاهرة',Aleppo:'حلب',Damascus:'دمشق',Baghdad:'بغداد',Riyadh:'الرياض',Beirut:'بيروت',Jerusalem:'القدس',Alexandria:'الإسكندرية',Mostar:'موستار',London:'لندن',Reykjavík:'ريكيافيك','New York':'نيويورك',Tokyo:'طوكيو',Dubai:'دبي',Singapore:'سنغافورة',Sydney:'سيدني'};
const countries = {Egypt:'مصر',Syria:'سوريا',Iraq:'العراق','Saudi Arabia':'السعودية',Lebanon:'لبنان',Palestine:'فلسطين','Bosnia and Herzegovina':'البوسنة والهرسك','United Kingdom':'المملكة المتحدة',Iceland:'آيسلندا','United States':'الولايات المتحدة',Japan:'اليابان','United Arab Emirates':'الإمارات',Singapore:'سنغافورة',Australia:'أستراليا'};
const cityName = name => arabic ? cityNames[name] || name : name;
const weatherAr = {0:'صافٍ',1:'صافٍ غالبًا',2:'غائم جزئيًا',3:'ملبّد بالغيوم',45:'ضباب',48:'ضباب متجمّد',51:'رذاذ خفيف',53:'رذاذ',55:'رذاذ كثيف',56:'رذاذ متجمّد',57:'رذاذ متجمّد كثيف',61:'مطر خفيف',63:'مطر',65:'مطر غزير',66:'مطر متجمّد',67:'مطر متجمّد غزير',71:'ثلج خفيف',73:'ثلج',75:'ثلج كثيف',77:'حبيبات ثلج',80:'زخات خفيفة',81:'زخات مطر',82:'زخات غزيرة',85:'زخات ثلج',86:'زخات ثلج كثيفة',95:'عاصفة رعدية',96:'عواصف وبَرَد',99:'عواصف وبَرَد كثيف'};
const conditions = code => tr(CODES[code]?.[0] || '—',weatherAr[code] || '—');
const dateLabel = (ymd,short=false) => new Date(ymd+'T12:00:00Z').toLocaleDateString(tr('en-GB','ar-EG-u-nu-latn'),{timeZone:'UTC',weekday:'short',...short?{}:{day:'numeric',month:'short'}});
document.documentElement.lang=tr('en','ar');
document.documentElement.dir=tr('ltr','rtl');
for(const el of document.querySelectorAll('[data-ar]')) if(arabic) el.textContent=el.dataset.ar;
for(const el of document.querySelectorAll('[data-label]')){
  const label=el.dataset.label.split('|')[+arabic];
  el.setAttribute('aria-label',label);
  if(el.tagName==='BUTTON')el.title=label;
  if(el.tagName==='INPUT')el.placeholder=label;
}
document.title=tr('Samaa Atlas · City weather','أطلس سماء · طقس المدن');
