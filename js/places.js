'use strict';
// Country suggestions follow the visitor, independently of the postcard they are browsing.
const places=(()=>{
  const countriesByCode={
    EG:'Egypt',SA:'Saudi Arabia',PS:'Palestine',SY:'Syria',FR:'France',AE:'United Arab Emirates',LB:'Lebanon',
    IQ:'Iraq',JO:'Jordan',MA:'Morocco',TN:'Tunisia',DZ:'Algeria',KW:'Kuwait',QA:'Qatar',OM:'Oman',US:'United States',
    GB:'United Kingdom',DE:'Germany',TR:'Turkey',JP:'Japan',AU:'Australia',IT:'Italy',CA:'Canada',ES:'Spain',
    BA:'Bosnia and Herzegovina',IS:'Iceland',SG:'Singapore',IN:'India'
  };
  const extras={
    EG:[['Mansoura','المنصورة',31.04,31.38],['Suez','السويس',29.97,32.55],['Hurghada','الغردقة',27.26,33.81]],
    SA:[['Jeddah','جدة',21.54,39.17],['Medina','المدينة المنورة',24.47,39.61],['Dammam','الدمام',26.42,50.09]],
    PS:[['Gaza','غزة',31.5,34.47],['Nablus','نابلس',32.22,35.26],['Ramallah','رام الله',31.9,35.2]],
    SY:[['Homs','حمص',34.73,36.72],['Latakia','اللاذقية',35.52,35.78],['Hama','حماة',35.13,36.75]],
    FR:[['Lyon','ليون',45.76,4.84],['Marseille','مارسيليا',43.3,5.37],['Nice','نيس',43.71,7.26]],
    AE:[['Abu Dhabi','أبوظبي',24.45,54.38],['Sharjah','الشارقة',25.35,55.42]],
    LB:[['Tripoli','طرابلس',34.44,35.85],['Sidon','صيدا',33.56,35.37]],
    IQ:[['Basra','البصرة',30.51,47.81],['Mosul','الموصل',36.34,43.13],['Erbil','أربيل',36.19,44.01]],
    JO:[['Amman','عمّان',31.95,35.93],['Aqaba','العقبة',29.53,35.01],['Irbid','إربد',32.55,35.85]],
    MA:[['Rabat','الرباط',34.02,-6.84],['Casablanca','الدار البيضاء',33.57,-7.59],['Marrakesh','مراكش',31.63,-8]],
    DZ:[['Algiers','الجزائر',36.75,3.06],['Oran','وهران',35.7,-.64]],
    TN:[['Tunis','تونس',36.81,10.18],['Sousse','سوسة',35.83,10.64]],
    KW:[['Kuwait City','الكويت',29.38,47.98],['Hawalli','حولي',29.33,48.03]],
    QA:[['Doha','الدوحة',25.29,51.53],['Lusail','لوسيل',25.42,51.5]],
    OM:[['Muscat','مسقط',23.59,58.4],['Salalah','صلالة',17.02,54.09]],
    US:[['Chicago','شيكاغو',41.88,-87.63],['Los Angeles','لوس أنجلوس',34.05,-118.24],['Miami','ميامي',25.76,-80.19]],
    GB:[['Manchester','مانشستر',53.48,-2.24],['Edinburgh','إدنبرة',55.95,-3.19]],
    DE:[['Berlin','برلين',52.52,13.4],['Munich','ميونخ',48.14,11.58],['Hamburg','هامبورغ',53.55,10]],
    TR:[['Istanbul','إسطنبول',41.01,28.98],['Ankara','أنقرة',39.93,32.86]],
    IT:[['Rome','روما',41.9,12.5],['Milan','ميلانو',45.46,9.19]],
    CA:[['Toronto','تورونتو',43.65,-79.38],['Vancouver','فانكوفر',49.28,-123.12]],
    ES:[['Madrid','مدريد',40.42,-3.7],['Barcelona','برشلونة',41.39,2.17]],
    JP:[['Osaka','أوساكا',34.69,135.5],['Kyoto','كيوتو',35.01,135.77]],
    AU:[['Melbourne','ملبورن',-37.81,144.96],['Perth','بيرث',-31.95,115.86]],
    IN:[['Delhi','دلهي',28.61,77.21],['Mumbai','مومباي',19.08,72.88]]
  };
  const regions=new Intl.DisplayNames([tr('en','ar')],{type:'region'});
  const all=QUICK.slice();
  for(const [code,name] of Object.entries(countriesByCode)){
    if(arabic) countries[name]??=regions.of(code);
    for(const p of QUICK)if(p.country===name)p.countryCode=code;
    for(const [en,ar,latitude,longitude] of extras[code]||[]){
      cityNames[en]=ar;
      all.push({name:en,country:name,countryCode:code,latitude,longitude});
    }
  }
  const featured=['Paris','Jerusalem','Makkah','Tokyo','London','New York'];
  const find=name=>all.find(p=>p.name.toLowerCase()===String(name).toLowerCase()||cityNames[p.name]===name);
  let home;
  function identify(geo,network=false){
    const label=geo.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    const nearby=all.filter(p=>(!geo.countryCode||geo.countryCode===p.countryCode)&&km(geo,[p.latitude,p.longitude])<35);
    const exact=nearby.find(p=>[p.name.toLowerCase(),cityNames[p.name]].includes(label) || p.name==='Makkah'&&label==='mecca');
    if(exact)return exact;
    // An ISP can locate Cairo traffic at a suburb. Keep explicit Giza and search choices intact.
    if(network&&geo.countryCode==='EG'&&km(geo,[30.0444,31.2357])<=18)return find('Cairo');
    const closest=nearby.sort((a,b)=>km(geo,[a.latitude,a.longitude])-km(geo,[b.latitude,b.longitude]))[0];
    const country=countriesByCode[geo.countryCode] || geo.country || (/^[A-Z]{2}$/.test(geo.countryCode)?regions.of(geo.countryCode):'');
    return closest&&km(geo,[closest.latitude,closest.longitude])<4 ? closest : {...geo,country};
  }
  function button(p,feature=false){
    const b=document.createElement('button'),title=document.createElement('span');
    b.type='button';b.className=feature?'destination':'chip';title.textContent=cityName(p.name);
    b.setAttribute('aria-pressed',String(p.name===WX.place?.name));b.append(title);
    if(feature){
      const caption=document.createElement('small');
      caption.textContent=tr(p.country,countries[p.country]||p.country);
      if(p.name==='Makkah')caption.textContent=tr('Kaaba · Saudi Arabia','الكعبة · السعودية');
      b.append(caption);
    }
    b.onclick=()=>{showResults([]);nodes.q.value='';builder.exit();timeline.select(null);closeSheets();loadPlace(p);};
    return b;
  }
  function render(){
    const fallback=WX.place?.countryCode||find(WX.place?.name)?.countryCode;
    const code=home?.countryCode||fallback;
    const list=all.filter(p=>p.countryCode===code);
    if(home){
      const current=list.findIndex(p=>p.name===home.name);
      if(current!==-1)list.splice(current,1);
      list.unshift(home);
    }
    byId('local-group').hidden=!list.length;
    const country=code==='PS'?tr('Palestine','فلسطين'):code&&/^[A-Z]{2}$/.test(code)?regions.of(code):'';
    byId('local-title').textContent=tr('In ','مدن في ')+(country||tr('your country','بلدك'));
    byId('local-cities').replaceChildren(...list.map(p=>button(p)));
    byId('global-cities').replaceChildren(...featured.map(name=>button(find(name),true)));
    nodes.quick.replaceChildren(...QUICK.map(p=>button(p)));
    if(arabic)lettering.refresh();
  }
  function setHome(value){home=value;render();}
  return {find,identify,setHome,render};
})();
