/* Voyage dans une ville (T.city) ou un pays (T.country, chaque jour ayant alors sa ville : d.city, d.lat, d.lng). */
const curDay=()=>T.days.find(x=>x.date===sel)||T.days[0];
/* ville d'un jour, null si elle reste à choisir */
const baseOf=d=>d?.city?{name:d.city,lat:d.lat,lng:d.lng}:T.city?{name:T.city,lat:T.lat,lng:T.lng}:null;
/* de quoi préciser une recherche : « Dôme, Florence » */
const whereOf=d=>baseOf(d)?.name||T.country||'';
const dayOf=s=>T.days.find(d=>d.steps.includes(s))||curDay();
/* position de la ville d'un jour, cherchée une seule fois ; à défaut de ville, celle du pays */
async function pointOf(d){
 const trip=T,b=baseOf(d);if(b&&placed(b))return b;if(!b&&placed(trip))return{name:trip.country||trip.name,lat:trip.lat,lng:trip.lng};
 const c=await cityPoint(b?b.name+(trip.country?', '+trip.country:''):trip.country||trip.name,b||!trip.country?'city':'country');if(!c)return null;
 if(d.city)trip.days.filter(x=>x.city===d.city&&!placed(x)).forEach(x=>{x.lat=c.lat;x.lng=c.lng});else{trip.lat=c.lat;trip.lng=c.lng}
 return{name:b?.name||trip.country||trip.name,lat:c.lat,lng:c.lng};
}
/* hôtel de la nuit du jour n : la dernière étape hôtel, celui enregistré pour la ville, sinon celui du voyage ; jamais celui d'une autre ville */
function nightOf(n){
 const d=T.days[n],c=d?.city&&placed(d)?d:null,ok=x=>placed(x)&&(!c||km(x,c)<60),l=T.days.slice(0,n+1).flatMap(x=>x.steps).filter(sleeps),s=l.filter(ok).at(-1);
 if(s)return{step:s,cat:'Hôtel',name:s.name,lat:s.lat,lng:s.lng};
 const h=d?.city&&T.hotels?.[norm(d.city)];if(h&&placed(h))return{cat:'Hôtel',name:h.name,lat:h.lat,lng:h.lng,address:h.address};
 const g=T.travel?.geo?.hotelAddr;if(g&&ok(g))return{cat:'Hôtel',name:T.travel.hotel||'Hôtel',lat:g.lat,lng:g.lng};
 return{cat:'Hôtel',name:!d?.city&&l.at(-1)?.name||'Hôtel'};
}
const cityLine=d=>T.country||d.city?`<button class="plain cityline" data-a="daycity">${ic('map',18)} ${d.city?esc(d.city):'Choisir la ville de ce jour'}</button>`:'';
/* changement de ville par rapport à la veille */
function moveRow(d){
 const n=T.days.indexOf(d),a=n>0&&baseOf(T.days[n-1]),b=baseOf(d);if(!a||!b||norm(a.name)===norm(b.name))return'';
 const far=placed(a)&&placed(b)?km(a,b)*1.25:0,q=x=>encodeURIComponent(x.name+(T.country?', '+T.country:''));if(far&&far<5)return'';
 return`<div class="hint citymove"><span><b>${esc(a.name)} → ${esc(b.name)}</b>${far?`<small>Environ ${far<100?Math.round(far/5)*5:Math.round(far/10)*10} km</small>`:''}<span id="townmove" data-k="${esc(townMove(d)?.k||'')}">${townText(d)}</span></span><a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&origin=${q(a)}&destination=${q(b)}&travelmode=${moves().some(k=>MOVES0.includes(k))?'transit':'driving'}">Trajets</a></div>`;
}
/* choix de la ville, pour un ou plusieurs jours ; dans un pays, continue avec le premier jour sans ville */
function cityForm(d,chain=false){
 const n=T.days.indexOf(d),left=T.days.length-n,days=k=>`${k} jour${k>1?'s':''}`,l=[1,2,3,4,5].filter(k=>k<left).map(k=>[String(k),days(k)]);l.push(['fin',left>1?'Jusqu’à la fin':'Ce jour']);
 form(chain&&n?'Et ensuite ?':chain?'Où commences-tu ?':'Ville de la journée',[{html:`<p>À partir du ${fr(d.date)}${T.country?`, ${esc(T.country)}`:''}.</p>`},['city','Quelle ville ?',chain?'':d.city||'','city'],{html:`<div class="field"><span>Pendant combien de temps ?</span>${chips('span',l,chain||l.length<2?'fin':'1')}</div>`}],async(v,geo)=>{
  const trip=T,name=v.city.split(',')[0].trim();let c=geo.city||trip.days.find(x=>x.city===name&&placed(x));
  if(!c)try{c=await cityPoint(name+(trip.country?', '+trip.country:''))}catch{}if(T!==trip)return;
  T.days.slice(n,v.span==='fin'?undefined:n+ +v.span).forEach(x=>{x.city=name;if(c){x.lat=c.lat;x.lng=c.lng}else{delete x.lat;delete x.lng}});
  save();render();const next=T.country&&chain&&T.days.find(x=>!x.city);
  if(next)cityForm(next,true);else if(!c)toast(`« ${name} » n’est pas encore située sur la carte : l’app réessaiera.`);
 },!chain&&T.city&&d.city?`<button type="button" class="ghost" data-a="nocity">Revenir à ${esc(T.city)}</button>`:'',chain?'Continuer':'Enregistrer');
 if(chain)[...S.querySelectorAll('button')].find(b=>b.textContent.trim()==='Annuler')?.replaceChildren('Plus tard');
}
/* « Une ville » ou « Un pays » */
const whereFields=(t={})=>[{html:chips('mode',[['ville','Une ville'],['pays','Un pays']],t.country?'pays':'ville')},['city','Où vas-tu ?',t.city||t.country||'','city']];
function whereMode(){
 const i=S.querySelector('[name=city]'),span=i.closest('.field').querySelector('span'),set=()=>{const p=S.querySelector('[name=mode]:checked').value==='pays';span.textContent=p?'Quel pays ?':'Quelle ville ?';i.placeholder=p?'Tape le nom du pays':'Tape le nom de la ville';if(i.value)i.dispatchEvent(new Event('input'))};
 S.querySelectorAll('[name=mode]').forEach(x=>x.onchange=set);span.textContent=t_();function t_(){return S.querySelector('[name=mode]:checked').value==='pays'?'Quel pays ?':'Quelle ville ?'}
}
const inCountry=()=>S.querySelector('[name=mode]:checked')?.value==='pays';
const cityActions={
 daycity:()=>{if(S.open)S.close();cityForm(curDay())},
 nocity:()=>{const d=curDay();S.close();delete d.city;delete d.lat;delete d.lng;save();render()},
 where:()=>{form('Destination et monnaie',[...whereFields(T),['cur','Monnaie (EUR, GBP, USD…)',curOf()]],async(v,geo)=>{
   const trip=T,name=v.city.split(',')[0].trim(),land=v.mode==='pays',cur=v.cur.toUpperCase().trim(),old=curOf();if(/^[A-Z]{3}$/.test(cur))T.currency=cur;if(name===(land?T.country:T.city)){save();return render()}
   let c=geo.city;if(!c)try{c=await cityPoint(name,land?'country':'city')}catch{}if(T!==trip)return;
   if(land){if(T.city)for(const d of T.days)if(!d.city)Object.assign(d,{city:T.city,...(placed(T)?{lat:T.lat,lng:T.lng}:{})});delete T.city;T.country=name}
   else{for(const d of T.days){delete d.city;delete d.lat;delete d.lng}delete T.country;T.city=name}
   if(c){T.lat=c.lat;T.lng=c.lng;if(c.cc){T.cc=c.cc;if(MONEY[c.cc]&&T.currency===old)T.currency=MONEY[c.cc]}}else{delete T.lat;delete T.lng;delete T.cc}
   save();render()});whereMode()}
};
