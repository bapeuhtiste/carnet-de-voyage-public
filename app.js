const $=s=>document.querySelector(s),V=$('#view'),N=$('#nav'),S=$('#sheet');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const ls={get:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{alert('Enregistrement impossible sur cet appareil.');return false}}};
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const day_=s=>new Date(s+'T12:00'),add=(s,n)=>{const d=day_(s);d.setDate(d.getDate()+n);return iso(d)};
const fr=(s,o={weekday:'long',day:'numeric',month:'long'})=>day_(s).toLocaleDateString('fr-FR',o).replace(/(^|\s)1(?=\s|$)/,'$11er');
const cats=['Visite','Musée','Activité','Restaurant','Supermarché','Pause','Transport','Hôtel','Logement'],colors=['#e8432f','#2f5bf0','#c77700','#0f8a5f','#b03a9b'];
let published={},T=null,id='',secret=null,tab='jour',sel='',edit=false,sim=iso(new Date());
const local=()=>ls.get('trips',{});
const save=()=>{if(guest())T.sample='essai';if(syncs()[id])ensureIds(T);keepVersion(id);const l=local();l[id]=T;ls.set('trips',l);touched()};
const WIKI={'Buckingham Palace : relève de la garde':'Palais de Buckingham','Millennium Bridge':'Millennium Bridge (Londres)','Cathédrale Saint-Paul':'Cathédrale Saint-Paul de Londres','Sky Garden ou Horizon 22':'20 Fenchurch Street','Soho':'Soho (Londres)','Sacré-Cœur de Montmartre':'Basilique du Sacré-Cœur de Montmartre','Piazza del Campidoglio':'Place du Capitole (Rome)','Piazza di Spagna':'Place d\'Espagne (Rome)','Plaza de España de Séville':'Place d\'Espagne (Séville)','Place du Dam':'Dam (Amsterdam)','Quartier de Josefov':'Josefov (Prague)','Place de la Vieille-Ville de Prague':'Place de la Vieille-Ville (Prague)'};
const seen={},wiki=n=>seen[n]??=fetch('https://fr.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(WIKI[n]||n)).then(r=>{if(r.ok)return r.json();if(r.status!==404)delete seen[n];return null}).catch(()=>{delete seen[n];return null});
const pic=s=>s&&['Visite','Musée','Activité','Pause','Restaurant'].includes(s.cat);
const loadPic=u=>new Promise(r=>{const i=new Image();i.onload=()=>r(true);i.onerror=()=>r(false);i.src=u});
/* grandes versions d'une photo Wikimedia, de la plus nette à la plus petite. Wikimedia n'accepte que ces largeurs ; « full » : l'image d'origine */
function sharper(u,box,full){
 const m=String(u).split('?')[0].match(/^https:\/\/(?:upload|thumb)\.wikimedia\.org\/(.+\/)(\d+)px-([^/]+)$/);if(!m)return[];
 if(full?.width<=960&&/\.(jpe?g|png|webp)$/i.test(full.source))return full.width>+m[2]?[full.source]:[];
 const need=Math.max(box.width||innerWidth,(box.height||0)*1.4)*Math.min(devicePixelRatio||1,3)*.9,all=[960,1280,1920],k=all.findIndex(x=>x>=need),l=navigator.connection?.saveData?[960]:all.slice(0,k<0?3:k+1);
 return l.filter(x=>x>+m[2]&&!(full?.width<=x)).reverse().map(x=>`https://upload.wikimedia.org/${m[1]}${x}px-${m[3]}`);
}
/* la petite photo d'abord, puis la version nette si la place est grande */
async function paint(el,u,full){
 if(!/^https:/.test(u||''))return;let sharp=false;const t0=performance.now(),put=x=>{if(!el.classList.contains('has')&&performance.now()-t0>120)el.classList.add('fade');el.style.backgroundImage=cssUrl(x);el.classList.add('has');el.classList.remove('nopic')},box=el.getBoundingClientRect();
 loadPic(u).then(ok=>{if(ok&&!sharp)put(u);if(!ok&&!sharp)el.classList.add('nopic')});if(!('big' in el.dataset)&&box.height<150)return;
 for(const x of sharper(u,box,full)){if(!el.isConnected)return;if(await loadPic(x)){sharp=true;return put(x)}}
}
const portray=async el=>{if(el.dataset.p)return paint(el,el.dataset.p);const w=await wiki(el.dataset.w);if(!w?.thumbnail?.source)el.classList.add('nopic');paint(el,w?.thumbnail?.source,w?.originalimage)};
function photos(){document.querySelectorAll('[data-p],[data-w]').forEach(portray)}

/* copie sur l'appareil les voyages publiés, pour qu'ils restent là s'ils sont retirés du site */
function keepCopies(){const l=local(),missing=Object.keys(published).filter(k=>!l[k]);if(!missing.length)return;for(const k of missing)l[k]=published[k];ls.set('trips',l)}
const changed=()=>JSON.stringify(local()[id])!==JSON.stringify(published[id]);

async function open_(k){
 if(locked()&&!local()[k]?.sample)return home();
 ls.set('last',k);id=k;T=structuredClone(local()[k]||published[k]);secret=null;edit=false;tab='jour';mapAll=false;part='';shown=null;
 sim=iso(new Date());sel=(T.days.find(d=>d.date===sim)||T.days[0]).date;lastDay='';
 const p=ls.get('pw-'+id);if(T.secret&&p)try{await unlock(p)}catch{}
 if(!ls.get('vu-'+k,0))upToDate(k);catching.add(k);syncState='';render();scrollTo(0,0);syncNow(id);openStream();
}
async function unlock(pw){
 const e=T.secret,b=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);
 const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:b(e.salt),iterations:600000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['decrypt']);
 secret=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b(e.iv)},key,b(e.data))));
}

/* formulaires */
const AIR=`Paris:CDG Charles-de-Gaulle 49.0097 2.5479,ORY Orly 48.7262 2.3652,BVA Beauvais 49.4544 2.1128
Lyon:LYS Saint-Exupéry 45.7256 5.0811
Marseille:MRS Provence 43.4393 5.2214
Nice:NCE Côte d’Azur 43.6584 7.2159
Toulouse:TLS Blagnac 43.6291 1.3638
Bordeaux:BOD Mérignac 44.8283 -0.7156
Nantes:NTE Atlantique 47.1532 -1.6107
Lille:LIL Lesquin 50.5617 3.0894
Montpellier:MPL Méditerranée 43.5762 3.963
Strasbourg:SXB Entzheim 48.5383 7.6282
Bâle Mulhouse:BSL EuroAirport 47.59 7.5291
Genève:GVA Cointrin 46.2381 6.109
Londres:LHR Heathrow 51.47 -0.4543,LGW Gatwick 51.1537 -0.1821,STN Stansted 51.886 0.2389,LTN Luton 51.8747 -0.3683
Édimbourg:EDI Edinburgh 55.95 -3.3725
Dublin:DUB Dublin 53.4264 -6.2499
Rome:FCO Fiumicino 41.8003 12.2389,CIA Ciampino 41.7994 12.5949
Milan:MXP Malpensa 45.63 8.7231,BGY Bergame 45.6739 9.7042,LIN Linate 45.4451 9.2767
Venise:VCE Marco-Polo 45.5053 12.3519
Florence:FLR Peretola 43.81 11.2051
Naples:NAP Capodichino 40.886 14.2908
Barcelone:BCN El Prat 41.2974 2.0833
Madrid:MAD Barajas 40.4983 -3.5676
Séville:SVQ San Pablo 37.418 -5.8931
Lisbonne:LIS Humberto-Delgado 38.7742 -9.1342
Porto:OPO Sá-Carneiro 41.2421 -8.6786
Amsterdam:AMS Schiphol 52.3105 4.7683
Berlin:BER Brandebourg 52.3667 13.5033
Prague:PRG Václav-Havel 50.1008 14.26
Vienne:VIE Schwechat 48.1103 16.5697
Budapest:BUD Ferenc-Liszt 47.4369 19.2556
Cracovie:KRK Jean-Paul-II 50.0777 19.7848
Athènes:ATH Elefthérios-Venizélos 37.9364 23.9445
Copenhague:CPH Kastrup 55.618 12.656
Reykjavik:KEF Keflavík 63.985 -22.6056
Istanbul:IST Istanbul 41.2753 28.7519,SAW Sabiha-Gökçen 40.8986 29.3092
Marrakech:RAK Ménara 31.6069 -8.0363
New York:JFK John-F.-Kennedy 40.6413 -73.7781,EWR Newark 40.6895 -74.1745
Montréal:YUL Trudeau 45.4706 -73.7408
Tokyo:HND Haneda 35.5494 139.7798,NRT Narita 35.772 140.3929
Dubaï:DXB Dubaï 25.2532 55.3657`.split('\n').flatMap(l=>{const[city,list]=l.split(':');return list.split(',').map(a=>{const p=a.split(' '),code=p.shift(),lng=+p.pop(),lat=+p.pop();return{city,code,label:`${city} ${p.join(' ')} (${code})`,lat,lng}})});
const norm=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const airports=q=>{q=norm(q).split(',')[0];return q.length<2?[]:AIR.filter(a=>norm(a.city).startsWith(q)||norm(a.label).includes(q)||norm(a.code)===q)};
const MONEY={GB:'GBP',US:'USD',CH:'CHF',JP:'JPY',CA:'CAD',DK:'DKK',SE:'SEK',NO:'NOK',IS:'ISK',CZ:'CZK',PL:'PLN',HU:'HUF',RO:'RON',MA:'MAD',TN:'TND',TR:'TRY',AE:'AED',AU:'AUD',NZ:'NZD',CN:'CNY',HK:'HKD',TH:'THB',SG:'SGD',IN:'INR',BR:'BRL',MX:'MXN',ZA:'ZAR',EG:'EGP',ID:'IDR',KR:'KRW',IL:'ILS',VN:'VND',AL:'ALL',BA:'BAM',MK:'MKD',RS:'RSD',MD:'MDL',UA:'UAH',GE:'GEL',AM:'AMD',AZ:'AZN',RU:'RUB',LI:'CHF',GI:'GIP',AR:'ARS',CL:'CLP',CO:'COP',PE:'PEN',BO:'BOB',UY:'UYU',PY:'PYG',EC:'USD',SV:'USD',PA:'USD',PR:'USD',CR:'CRC',GT:'GTQ',HN:'HNL',NI:'NIO',CU:'CUP',DO:'DOP',JM:'JMD',BS:'BSD',BB:'BBD',TT:'TTD',BZ:'BZD',DZ:'DZD',LY:'LYD',SN:'XOF',CI:'XOF',BJ:'XOF',TG:'XOF',ML:'XOF',BF:'XOF',NE:'XOF',CM:'XAF',GA:'XAF',CG:'XAF',TD:'XAF',KE:'KES',TZ:'TZS',UG:'UGX',RW:'RWF',ET:'ETB',GH:'GHS',NG:'NGN',MG:'MGA',MU:'MUR',SC:'SCR',NA:'NAD',BW:'BWP',ZM:'ZMW',MZ:'MZN',CV:'CVE',JO:'JOD',LB:'LBP',SA:'SAR',QA:'QAR',KW:'KWD',BH:'BHD',OM:'OMR',IR:'IRR',IQ:'IQD',PK:'PKR',LK:'LKR',NP:'NPR',BD:'BDT',MV:'MVR',BT:'BTN',MM:'MMK',KH:'KHR',LA:'LAK',MY:'MYR',PH:'PHP',TW:'TWD',MO:'MOP',MN:'MNT',KZ:'KZT',UZ:'UZS',KG:'KGS',BN:'BND',FJ:'FJD',PF:'XPF',NC:'XPF',WS:'WST',VU:'VUV'};
'FR BE DE ES IT PT NL IE AT GR FI LU CY MT SK SI EE LV LT HR BG ME XK GP MQ RE GF YT AD MC SM VA'.split(' ').forEach(c=>MONEY[c]='EUR');
/* monnaie du voyage ; les anciens voyages à Londres n'en ont pas */
const curOf=()=>T.currency||(norm(T.city)==='londres'||T.days.some(d=>d.steps.some(s=>placed(s)&&inLondon(s)))?'GBP':'EUR');
const KIND_OF={};for(const[c,l]of Object.entries({Restaurant:'restaurant cafe pub bar fast_food food_court ice_cream bakery biergarten',Musée:'museum gallery',Hôtel:'hotel hostel guest_house',Supermarché:'supermarket convenience greengrocer deli grocery',Pause:'park garden',Transport:'station aerodrome'}))l.split(' ').forEach(x=>KIND_OF[x]=c);
const photonOnly=async(q,more='')=>(await json(`https://photon.komoot.io/api/?limit=5&lang=fr${more}&q=${encodeURIComponent(q)}`,8000)).features.map(f=>{const p=f.properties;return{name:p.name,cat:KIND_OF[p.osm_value],key:p.osm_key,type:p.type,cc:p.countrycode,lat:f.geometry.coordinates[1],lng:f.geometry.coordinates[0],label:[...new Set([p.name,[p.housenumber,p.street].filter(Boolean).join(' '),[p.postcode,p.city].filter(Boolean).join(' '),p.country].filter(Boolean))].join(', ')}});
/* relais automatique quand Photon est en panne ou trop lent : Transitous accepte aussi la recherche à chaque lettre */
const MINOR=/^(office|shop|laundry|medical|books|variety|butcher|parking|bicycle|post_office|pharmacy|atm|bank|hairdresser)/,RELAY_SIGHT=/^(monument|museum|castle|viewpoint|attraction|artwork|peak|park|marketplace|theatre|memorial|ruins|zoo)/,latin=t=>/^[\u0000-\u024f\u1e00-\u1eff\u2000-\u206f]+$/.test(t);
const landName=cc=>{try{return new Intl.DisplayNames(['fr'],{type:'region'}).of(cc)}catch{return''}};
/* des lieux du même nom : le plus proche de la ville d'abord, sans bousculer les autres */
function nearFirst(l,c){
 if(!c)return l;const out=[...l],by={};l.forEach((x,i)=>(by[norm(x.name)]??=[]).push(i));
 for(const g of Object.values(by))[...g].sort((a,b)=>km(c,l[a])-km(c,l[b])).forEach((k,j)=>out[g[j]]=l[k]);return out;
}
async function relay(q,more='',near=null){
 const at_=k=>more.match(new RegExp(`&${k}=([^&]+)`))?.[1],kind=/layer=country/.test(more)?'country':/layer=city/.test(more)?'city':/aerodrome/.test(more)?'air':'place',c=near&&placed(near)?near:at_('lat')?{lat:+at_('lat'),lng:+at_('lon')}:null,box=at_('bbox')?.split(',').map(Number);
 const l=await json(`https://api.transitous.org/api/v1/geocode?language=fr&type=${kind==='place'?'PLACE,ADDRESS':'PLACE'}${c?`&place=${(+c.lat).toFixed(2)},${(+c.lng).toFixed(2)}&placeBias=5`:''}&text=${encodeURIComponent(q)}`,8000),seen=[],out=[];
 for(const e of l){
  const g=(e.category||'').replace(/_\d+$/,''),town=/^(place|city|town|village|municipality)$/.test(g),p={lat:e.lat,lng:e.lon};
  if(kind==='country'?g!=='country':kind==='city'?!town:kind==='air'?!/aerodrome|airport/.test(g):g==='country')continue;
  if(box&&(p.lng<box[0]||p.lat<box[1]||p.lng>box[2]||p.lat>box[3])||seen.some(x=>x.name===e.name&&km(x,p)<.3))continue;seen.push({name:e.name,...p});
  const areas=e.areas||[],land=landName(e.country),area=kind==='country'?'':(kind==='city'?areas.find(a=>a.adminLevel===4):areas.find(a=>a.default))?.name.split(' / ').at(-1)||'',street=e.type==='ADDRESS'?'':[e.houseNumber,e.street].filter(Boolean).join(' ');
  out.push({name:e.name,cat:KIND_OF[g],key:RELAY_SIGHT.test(g)?'tourism':'',type:town?'city':g,cc:e.country,...p,minor:MINOR.test(g),far:kind==='place'&&!!c&&km(c,p)>60,label:[...new Set([kind==='country'?land||e.name:e.name,street,latin(area)?area:'',land].filter(Boolean))].join(', ')});
 }
 /* près de la ville d'abord, puis les lieux avant les commerces */
 const rank=x=>(x.far?2:0)+(x.minor?1:0);return nearFirst(out.sort((a,b)=>rank(a)-rank(b)),kind==='place'?c:null).slice(0,5);
}
/* « Marché de Camden » : le nom français, dans la langue du pays */
const LOCAL_FR={en:'market museum tower bridge palace cathedral abbey park gardens square station castle gallery theatre church cemetery library fountain',es:'mercado museo torre puente palacio catedral abadía parque jardines plaza estación castillo galería teatro iglesia cementerio biblioteca fuente',it:'mercato museo torre ponte palazzo cattedrale abbazia parco giardini piazza stazione castello galleria teatro chiesa cimitero biblioteca fontana',de:'markt museum turm brücke palast dom abtei park garten platz bahnhof schloss galerie theater kirche friedhof bibliothek brunnen',pt:'mercado museu torre ponte palácio sé abadia parque jardim praça estação castelo galeria teatro igreja cemitério biblioteca fonte',nl:'markt museum toren brug paleis kathedraal abdij park tuin plein station kasteel galerie theater kerk begraafplaats bibliotheek fontein'},TONGUE={gb:'en',ie:'en',us:'en',ca:'en',au:'en',nz:'en',za:'en',sg:'en',mt:'en',es:'es',mx:'es',ar:'es',cl:'es',co:'es',pe:'es',uy:'es',cu:'es',it:'it',de:'de',at:'de',pt:'pt',br:'pt',nl:'nl'};
const FR_WORDS='marche musee tour pont palais cathedrale abbaye parc jardins? place gare chateau galerie theatre eglise cimetiere bibliotheque fontaine'.split(' ');
function localName(q,cc){
 const l=LOCAL_FR[TONGUE[(cc||'').toLowerCase()]],n=norm(q).replace(/’/g,"'").replace(/\s+/g,' ').trim();if(!l)return'';
 const i=FR_WORDS.findIndex(w=>new RegExp(`^${w}\\s`).test(n));if(i<0)return'';const rest=n.replace(/^\S+\s+/,'').replace(/^(?:de la |de l'|du |des |de |d'|la |le |les |l')/,''),w=l.split(' ')[i];if(!rest)return'';
 return TONGUE[cc.toLowerCase()]==='en'?`${rest} ${w}`:`${w} ${rest}`;
}
/* adresse courte dans la liste, quand le lieu est dans la ville du voyage : ni pays, ni formule administrative */
const shortLabel=r=>{const l=r.label.split(', ').map(x=>x.replace(/^(?:London Borough of |Royal Borough of |Borough londonien de |Borough royal de |Cité de |Arrondissement de )/,''));return[...new Set(l.length>2?l.slice(0,-1):l)].join(', ')};
/* Photon d'abord ; après un échec, le relais répond seul pendant 5 min. alt : {q,near} pour le relais, qui préfère une position au nom de la ville */
let photonOff=0;
function photon(q,more='',alt={}){
 const back=()=>relay(alt.q||q,more,alt.near),main=()=>photonOnly(q,more);if(photonOff>Date.now())return back().catch(main);
 return new Promise((ok,ko)=>{let job=null,mainDown=false,backDown=false,none=null;
  const go=()=>job??=back().then(r=>r.length||mainDown?ok(r):none=r,e=>{backDown=true;if(mainDown)ko(e)}),late=setTimeout(go,2500);
  main().then(r=>{clearTimeout(late);photonOff=0;ok(r)},e=>{clearTimeout(late);mainDown=true;if(navigator.onLine)photonOff=Date.now()+3e5;if(none)ok(none);else if(backDown)ko(e);else go()})});
}
/* secours, seulement à la demande : ce service n'accepte pas la recherche à chaque lettre */
const nominatim=async(q,n=5)=>(await json(`https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&accept-language=fr&limit=${n}&q=${encodeURIComponent(q)}`,10000)).map(r=>({name:r.name||r.display_name.split(',')[0],cat:KIND_OF[r.type],cc:(r.address?.country_code||'').toUpperCase(),lat:+r.lat,lng:+r.lon,label:r.display_name.split(', ').slice(0,4).join(', ')}));
/* position d'une ville : service habituel, puis secours */
const cityPoint=async(q,layer='city')=>(await photon(q,'&layer='+layer).catch(()=>[]))[0]||(await nominatim(q,1))[0];
function suggest(input,geo){
 const nx=input.nextElementSibling||input.parentNode.nextElementSibling,box=nx.querySelector('.sugg')||nx,kind=input.dataset.addr;let timer,n=0;
 const field=k=>S.querySelector(`[name=${k}]`);
 /* ville du jour choisi dans le formulaire */
 const near_=()=>T?whereOf(geo.day?.()||T.days.find(x=>fr(x.date)===S.querySelector('[name=day]:checked')?.value)||curDay()):'';
 const nearAt=()=>{if(!T)return null;const d=geo.day?.()||T.days.find(x=>fr(x.date)===S.querySelector('[name=day]:checked')?.value)||curDay(),b=baseOf(d)||T;return placed(b)?b:null};
 const pick=r=>{n++;box.innerHTML='';if(geo.pick)return geo.pick(r);
  if(kind==='place'){input.value=r.name||r.label;const a=field('address');a.value=r.label;const c=field('cat')?.closest('.field'),k=r.cat||guessCat(input.value);if(c&&!c.dataset.mine&&(S.querySelector('[name=cat]:checked')?.value==='Visite'||c.classList.contains('guess')&&r.cat)){const x=S.querySelector(`[name=cat][value="${k}"]`);if(x)x.checked=true;S.querySelector('form').dispatchEvent(new Event('input'))}geo.address={lat:r.lat,lng:r.lng};if($('#pick'))pickMap(S.current.d,{name:input.value,...geo.address});return}
  input.value=r.label;geo[input.name]={lat:r.lat,lng:r.lng,cc:r.cc};
  const cur=field('cur');if(kind==='city'&&cur&&MONEY[r.cc])cur.value=MONEY[r.cc]};
 const show=list=>{box.innerHTML='';const c=kind==='place'||kind==='addr'?nearAt():null,near=r=>c&&placed(r)&&km(c,r)<=60,txt=list.map(r=>near(r)?shortLabel(r):r.label);list.forEach((r,i)=>{const b=document.createElement('button');b.type='button';
  /* deux adresses écrites pareil : la distance les départage */
  const m=near(r)&&txt.filter(x=>x===txt[i]).length>1?km(c,r):0;b.textContent=txt[i]+(m?`, à ${m<1?Math.round(m*10)*100+' m':m.toFixed(1).replace('.0','').replace('.',',')+' km'} du centre`:'');b.onclick=()=>pick(r);box.append(b)})};
 /* jamais de silence : attente, rien trouvé ou service en panne sont dits */
 const say=(t,q)=>{box.innerHTML=t[0]==='<'?t:`<p>${t}</p>`;if(q)other(q)};
 const other=q=>{const b=document.createElement('button'),me=n;b.type='button';b.textContent="Chercher avec un autre service";b.onclick=async()=>{say(waitM('Recherche…',1));try{const l=await nominatim(kind==='place'&&near_()?q+', '+near_():kind==='city'&&T?.country&&!field('mode')?q+', '+T.country:q);if(me!==n)return;l.length?show(l):say(NONE)}catch{if(me===n)say('Recherche impossible pour le moment. Tu peux enregistrer quand même et placer le lieu plus tard sur la carte.')}};box.append(b)};
 const NONE=kind==='city'?'Aucun résultat. Vérifie l’orthographe.':'Rien trouvé. Vérifie l’orthographe, ou enregistre ce nom tel quel.';
 input.onfocus=()=>{if(kind==='air'&&input.name==='to'&&!input.value)show(airports(field('city')?.value||near_()))};
 input.oninput=()=>{delete geo[input.name];clearTimeout(timer);box.innerHTML='';const q=input.value.trim(),me=++n;
  if(kind==='air'){const found=airports(q);if(found.length)return show(found)}
  if(q.length<3)return;
  timer=setTimeout(async()=>{const wait=setTimeout(()=>{if(me===n)say(waitM('Recherche…',1))},900);
   try{const w=kind==='place'?near_():'',more=kind==='city'?'&layer='+(inCountry()?'country':'city'):kind==='air'?'&osm_tag=aeroway:aerodrome':'';const alt=kind==='place'||kind==='addr'?{q,near:nearAt()}:{};let r=await photon(w?q+' '+w:q,more,alt);if(kind==='city'&&T?.cc&&T.country&&!field('mode')&&r.some(x=>x.cc===T.cc))r=r.filter(x=>x.cc===T.cc);
    /* excursion hors de la ville : même nom, sans la ville */
    if(!r.length&&me===n&&w)r=await photon(q,'',alt);
    /* inconnu de l'un, peut-être connu de l'autre */
    if(!r.length&&me===n)r=await relay(q,more,alt.near).catch(()=>[]);
    /* rien dans la ville : le même lieu sous son nom local */
    if(me===n&&kind==='place'&&alt.near&&r.every(x=>km(alt.near,x)>60)){r.forEach(x=>x.far=true);const l=localName(q,inLondon(alt.near)?'gb':address(alt.near).country_code||T.cc);if(l)r=[...(await relay(l,'',alt.near).catch(()=>[])).filter(x=>!x.far),...r].slice(0,5)}
    if(me===n){if(!r.length)say(NONE,q);else{show(nearFirst(r,alt.near));/* rien près de la ville */if(r.every(x=>x.far))other(q)}}}
   catch{if(me===n)say(navigator.onLine?'La recherche ne répond pas.':'Pas de réseau : la recherche reprendra plus tard.',navigator.onLine?q:'')}finally{clearTimeout(wait)}},350)};
}
const travelFields=(t={})=>[['from','Aéroport de départ',t.from??ls.get('airport',''),'air'],['to','Aéroport d’arrivée',t.to,'air'],['dep','Aller : heure de départ',t.dep,'time'],['arr','Aller : heure d’arrivée',t.arr,'time'],['rdep','Retour : heure de départ',t.rdep,'time'],['rarr','Retour : heure d’arrivée',t.rarr,'time'],['hotel','Nom de l’hôtel',t.hotel],['hotelAddr','Adresse de l’hôtel',t.hotelAddr,'addr']];
function applyTravel(t,v,geo){
 const old=t.travel||{},g={...old.geo,...geo};for(const k of['from','to']){const a=AIR.find(a=>a.label===v[k]);if(a)g[k]={lat:a.lat,lng:a.lng}}if(v.from)ls.set('airport',v.from);
 for(const k of['hotelAddr','from','to'])if(v[k]!==old[k]&&!geo[k]&&!AIR.some(a=>a.label===v[k]))delete g[k];
 t.travel={...Object.fromEntries(travelFields().map(f=>[f[0],v[f[0]]||''])),geo:g};
 t.days.forEach(d=>d.steps=d.steps.filter(x=>!x.auto));
 const step=(cat,name,time,key,address)=>({auto:true,cat,name,time,address,...g[key]});
 const a=t.days[0],z=t.days.at(-1),out=[],back=[];
 if(v.from)out.push(step('Transport','Décollage : '+v.from.split(',')[0],v.dep,'from',v.from));
 if(v.to)out.push(step('Transport','Atterrissage : '+v.to.split(',')[0],v.arr,'to',v.to));
 if(v.hotel||v.hotelAddr)out.push(step('Hôtel',v.hotel||'Hôtel','','hotelAddr',v.hotelAddr));
 if(v.to)back.push(step('Transport','Décollage retour : '+v.to.split(',')[0],v.rdep,'to',v.to));
 if(v.from)back.push(step('Transport','Atterrissage retour : '+v.from.split(',')[0],v.rarr,'from',v.from));
 a.steps.unshift(...out);z.steps.push(...back);
}
const chips=(k,l,v)=>`<div class="chips">${l.map(([x,t])=>`<label><input type="radio" name="${k}" value="${esc(x)}" ${x===v?'checked':''}><span>${esc(t)}</span></label>`).join('')}</div>`;
const WHENS=['Matin','Midi','Après-midi','Fin de journée','Soir'];
function whenField(v){const h=/^\d\d:\d\d$/.test(v),l=[...WHENS];if(v&&!h&&!l.includes(v))l.unshift(v);
 return chips('when',[...l.map(x=>[x,x]),['heure','Heure précise'],['','Peu importe']],h?'heure':v)+`<input class="hourbox" name="time" type="time" value="${h?v:''}" aria-label="Heure précise">`}
function form(title,fields,done,extra='',ok='Enregistrer'){
 const more=fields.some(f=>f.more);
 S.innerHTML=`<form data-garde><h2 tabindex="-1" autofocus>${title}</h2>${fields.map(f=>{if(f.more)return`<details class="more" ${f.open?'open':''}><summary>${f.more}</summary>`;if(f.html)return f.html;const[k,l,v='',type='text',hint='']=f;return`<div class="field"><span>${l}</span>${type==='stay'?stepper(v):type==='walk'?chips(k,WALKS.map(x=>[String(x),mins(x)]),String(walkMax())):type==='cats'?chips(k,cats.filter(x=>x!=='Logement'||x===v).map(x=>[x,x]),v):type==='when'?whenField(v):type==='days'?chips(k,[...T.days.map(x=>[fr(x.date),fr(x.date,{weekday:'short',day:'numeric'})]),['envie','Mes envies']],v):Array.isArray(type)?chips(k,type.map(x=>[x,x]),v):type==='area'?`<textarea name="${k}" rows="3">${esc(v)}</textarea>`:type==='city'||type==='air'?`<input name="${k}" data-addr="${type}" value="${esc(v)}" autocomplete="off" ${type==='city'?'required':''} placeholder="Tape le nom de la ville"><div class="sugg"></div>`:type==='place'?`<input name="${k}" data-addr="place" data-place value="${esc(v)}" autocomplete="off" required placeholder="Nom du lieu"><div class="sugg"></div>`:type==='addr'?`<input name="${k}" data-addr value="${esc(v)}" autocomplete="off" placeholder="Commence à écrire…"><div class="sugg"></div>`:`<input name="${k}" type="${type}" value="${esc(v)}" ${k==='name'?'required':''} placeholder="${esc(hint)}">`}</div>`}).join('')}${more?'</details>':''}<div class="foot"><button class="big">${ok}</button></div>${extra}<button type="button" class="ghost" data-a="close">Annuler</button></form>`;
 S.querySelector('form').onsubmit=e=>{e.preventDefault();S.close();done(Object.fromEntries(new FormData(e.target)),geo)};
 /* chaque champ porte son nom pour les lecteurs d'écran */
 S.querySelectorAll('.field').forEach(f=>{const n=f.querySelector('span')?.textContent,c=f.querySelector('input:not([type=radio]):not([type=checkbox]),textarea');if(c&&!c.getAttribute('aria-label')&&!c.labels?.length)c.setAttribute('aria-label',n);const g=f.querySelector('.chips');if(g){g.setAttribute('role','group');g.setAttribute('aria-label',n)}});
 S.staying=null;const geo=S.geo={};S.querySelectorAll('[data-addr]').forEach(i=>suggest(i,geo));
 S.showModal();
}
function newTrip(){form('Nouveau voyage',[...whereFields(),{html:'<div id="toutfait"></div>'},['start','Date de départ',add(sim,30),'date'],['end','Date de retour',add(sim,33),'date'],likeField(),{more:'Vol, hôtel et autres options'},['tname','Nom du voyage (facultatif)'],['cur','Monnaie (remplie automatiquement)'],...travelFields()],async(v,geo)=>{
 const likes=[...S.querySelectorAll('[name=likes]:checked')].map(x=>x.value);const m=v.mode!=='pays'&&v.modele?xpOf(v.modele):null;let c=geo.city||m&&{lat:m.lat,lng:m.lng,cc:m.cc};const city=v.city.split(',')[0].trim(),land=v.mode==='pays';if(!c)try{c=await cityPoint(v.city,land?'country':'city')}catch{}
 const start=v.start||sim,n=Math.min(60,Math.max(1,Math.round((day_(v.end||start)-day_(start))/864e5)+1)),k='v'+Date.now();
 const l=local();l[k]={name:v.tname||`${city} ${start.slice(0,4)}`,...(land?{country:city,cc:c?.cc}:{city}),lat:c?.lat,lng:c?.lng,currency:v.cur.toUpperCase().trim()||MONEY[c?.cc]||m?.cur||'EUR',...(likes.length?{likes}:{}),days:Array.from({length:n},(_,i)=>({date:add(start,i),title:'',steps:[]})),checklist:['Papiers d’identité','Billets','Chargeur'],info:[]};
 if(m)xpFill(l[k].days,m,v.from||v.to);delete geo.city;applyTravel(l[k],v,geo);
 if(ls.set('trips',l)){await open_(k);if(id===k){if(land)cityForm(T.days[0],true);else if(m)toast('Voyage créé. Change ce que tu veux.');else if(likes.length)ideaActions.ideas()}}
},'','Créer le voyage');
 whereMode();xpOffering();const a=S.querySelector('[name=start]'),z=S.querySelector('[name=end]');a.onchange=()=>{if(a.value&&z.value<a.value)z.value=add(a.value,3)};
}
async function weather(d){
 const box=$('#meteo'),trip=T,n=Math.round((day_(d.date)-day_(iso(new Date())))/864e5);if(!box||n<0)return;
 if(n>15)return;
 try{const p=await pointOf(d);if(trip!==T||!p||T.country&&!baseOf(d))return;
  const w=(await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${+p.lat}&longitude=${+p.lng}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&start_date=${d.date}&end_date=${d.date}`)).json()).daily;
  const low=Math.round(w.temperature_2m_min[0]),top=Math.round(w.temperature_2m_max[0]),wet=w.precipitation_probability_max[0];
  /* la pluie n'est dite que si elle est probable */
  box.innerHTML=`<span aria-hidden="true">${top}°${wet>=40?`, pluie ${wet} %`:''}</span><span class="sr">${low}° à ${top}°, risque de pluie ${wet} %</span>`}catch{box.textContent=''}
}
async function locate(s,d=curDay()){
 try{const r=await (await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q='+encodeURIComponent(s.address||`${s.name}, ${whereOf(d)}`))).json();
  if(r[0]){s.lat=+r[0].lat;s.lng=+r[0].lon}}catch{}
}
/* heure précise d'une étape ; « 9:30 » ou « 9h30 », venus d'une copie ou d'un ancien voyage, sont compris aussi */
const hour=x=>{const m=/^([01]?\d|2[0-3])\s?[:hH]\s?([0-5]\d)?$/.exec(x.time||'');return m&&(m[2]||/h$/i.test(x.time))?m[1].padStart(2,'0')+':'+(m[2]||'00'):''};
const cleanTime=t=>{const m=(t||'').trim().match(/^(\d{1,2})\s*[:hH]\s*(\d{2})?$/);return m&&+m[1]<24&&+(m[2]||0)<60?m[1].padStart(2,'0')+':'+(m[2]||'00'):(t||'').trim()};
/* heure exacte, ou approximative pour « Matin », « Soir »… */
const MOMENTS={matin:'09:00',midi:'12:00','apres-midi':'14:00','fin de journee':'17:30',soir:'19:00'},moment=x=>hour(x)||MOMENTS[norm(x.time)]||'';
/* ce qui fait vraiment attendre : une heure choisie, un repas, un trajet, un spectacle du soir. Les autres étapes se suivent */
const SHOW=/concert|spectacle|comedie musicale|theatre|opera\b|\bmatch\b/,held=x=>hour(x)||(isMeal(x)||typeOf(x)==='move'||norm(x.time)==='soir'&&SHOW.test(norm(x.name))?MOMENTS[norm(x.time)]:'')||'';
/* le moment noté suit l'heure estimée ; il sert à ranger les ajouts, plus à décaler la journée */
function relabel(d,moved){
 const f=firstOf(d.steps),at=(i,s)=>{const was=s.time;s.time='';const t=schedule(d)[i];s.time=was;return t};
 d.steps.forEach((s,i)=>{const k=norm(s.time);if(i===f||!MOMENTS[k]||typeOf(s)==='move')return;
  if(!isMeal(s)){if(!held(s))s.time=momentOf(clock(Math.min(1439,schedule(d)[i])));return}
  const t=at(i,s),after=d.steps.slice(i+1).some(x=>typeOf(x)!=='move');
  if(s===moved&&k==='soir'&&t<=14.5*60&&after)s.time='Midi';else if(k==='midi'&&t>15*60)s.time=t>=17*60?'Soir':'Après-midi'});
}
/* change l'ordre d'une journée : elle commence toujours à la même heure, et les étapes se suivent */
function reorder(d,change,moved){
 const seq=/^(puis|ensuite|etape \d+)$/,words=d.steps.map(x=>x.time).filter(t=>seq.test(norm(t))),a=d.steps[firstOf(d.steps)];change();{const l=d.steps.filter(x=>seq.test(norm(x.time)));if(l.length===words.length)l.forEach((x,i)=>{x.time=words[i]})}const b=d.steps[firstOf(d.steps)],solid=x=>!!x.booking||typeOf(x)==='move';
 if(a&&b&&a!==b){
  const h=hour(a),lab=h||isMeal(a)||typeOf(a)==='move'?'Matin':a.time;
  if(h&&!solid(a)){if(!d.start)d.start=h;if(d.steps.includes(a))a.time=isMeal(a)?momentOf(h):''}
  if(!solid(b)&&(!hour(b)||b===moved))b.time=lab;
 }
 if(moved&&moved!==b&&hour(moved)&&!solid(moved)){const i=d.steps.indexOf(moved),h=hour(moved);if(d.steps.some((x,k)=>hour(x)&&(k<i?hour(x)>=h:k>i&&hour(x)<=h)))moved.time=isMeal(moved)?momentOf(h):''}
 relabel(d,moved);
}
/* « Soir » choisi à la main alors que la journée y arrive plus tôt : on y va à cette heure-là */
function askWhen(d,s){const i=d.steps.indexOf(s),h=moment(s);if(i>firstOf(d.steps)&&h&&!held(s)&&schedule(d)[i]<toMin(h)-30)s.time=h}
/* un moment couvre une plage : 10:00 fait partie de « Matin » et ne doit pas changer de place */
const SPAN={matin:['06:00','12:00'],midi:['11:30','14:00'],'apres-midi':['12:00','18:00'],'fin de journee':['16:00','20:00'],soir:['18:00','23:59']};
const span=x=>hour(x)?[hour(x),hour(x)]:SPAN[norm(x.time)];
const later=(x,o)=>{const p=span(x),q=span(o);return!!p&&!!q&&p[0]>q[1]};
const misplaced=(l,o)=>{const i=l.indexOf(o);return l.some((x,k)=>k<i?later(x,o):k>i&&later(o,x))};
/* place une étape avant la première dont l'heure est plus tardive, sinon à la fin */
/* sans heure : après la dernière visite, donc avant le retour à l'hôtel ou l'avion ; jour sans visite : au début le dernier jour (on repart), sinon à la fin */
function slotFor(steps,o){
 const isMove=x=>typeOf(x)==='move',last=steps.map(isMove).lastIndexOf(false),n=T.days.findIndex(d=>d.steps===steps);
 return isMove(o)?steps.length:last>=0?last+1:n>0&&n===T.days.length-1?firstOf(steps):steps.length;
}
function insert(steps,o){const i=steps.findIndex(x=>later(x,o));steps.splice(i<0?slotFor(steps,o):i,0,o)}
/* garde les réservations cochées quand une étape change de nom ou de date */
const recheck=f=>{ls.set('check-'+id,checks().map(f));touched()};
/* type deviné d'après le nom, tant qu'il n'a pas été choisi à la main */
const CAT_WORDS=[['Musée',/\b(musees?|museums?|museo|galerie|gallery)\b/],['Hôtel',/^(l['’ ])?(hotel(?! de ville)|hostel|auberge de jeunesse|airbnb)\b/],['Transport',/^(train|vol|avion|bus|eurostar|navette|metro|taxi|ferry|gare|aeroport|decollage|atterrissage)\b/],['Supermarché',/\b(epicerie|superette|supermarche|supermarket|hypermarche|grocery|tesco|sainsbury|waitrose|morrisons|lidl|aldi|carrefour (city|express|market)|monoprix|franprix|co-op|mercadona|pingo doce)\b/],['Restaurant',/\b(restaurant|ristorante|trattoria|brasserie|bistrot?|pizzeria|cafe|pub|dejeuner|diner|brunch)\b/],['Activité',/\b(concert|spectacle|comedie musicale|match|croisiere|karaoke|escape game|bowling)\b/]];
const guessCat=n=>CAT_WORDS.find(([,r])=>r.test(norm(n)))?.[0]||'Visite';
/* pour ajouter, le lieu et le jour suffisent : le type se devine et le reste est replié */
function stepForm(d,s,wish=false,pre=null){
 const when_=['time','À quel moment ?',s?.time||'','when'],stay_=['duration','Combien de temps sur place ?',s||{name:'',cat:'Visite'},'stay'];
 form(s?wish?'Modifier l’envie':'Modifier le step':wish?'Ajouter une envie':'Ajouter un step',[['name','Quel lieu ?',s?.name||pre?.name,'place'],{html:'<div id="pick" hidden></div>'},['cat',s?'Quel type ?':'Type',s?.cat||pre?.cat||(pre?.name?guessCat(pre.name):'Visite'),'cats'],['day','Quel jour ?',wish?'envie':fr(d.date),'days'],...(s?[when_,stay_,{more:'Ajouter une note, une réservation…',open:!!(s.tip||s.booking)}]:[{more:'Plus d’options'},when_,stay_]),['tip','Note',s?.tip,'area'],['booking','Billet ou réservation à préparer',s?.booking],['address','Adresse',s?.address||pre?.address,'addr'],['lieu','Intérieur ou extérieur',s?.lieu||'Automatique',['Automatique','Intérieur','Extérieur']]],async(v,geo)=>{
  const back=undoAll(),marks=checks(),day0=sel,trip0=id,state0=JSON.stringify([T.days,T.wishes||[]]),was=s?.time||'';if(s&&!wish)relabel(d);const later_=v.day==='envie',to=T.days.find(x=>fr(x.date)===v.day)||d,from=wish?T.wishes??=[]:d.steps,into=later_?T.wishes??=[]:to.steps;delete v.day;
  v.time=v.when==='heure'?cleanTime(v.time):v.when||'';delete v.when;if(s&&v.time===was)v.time=s.time||'';const old=s&&!wish&&resa(d,s),retime=s&&s.time!==v.time&&!!moment(v);
  const moved=!s||s.name!==v.name||(s.address||'')!==v.address,renamed=s&&s.name!==v.name,o=s||{};Object.assign(o,v);if(o.lieu==='Automatique')delete o.lieu;
  delete o.auto;if(renamed){delete o.eat;delete o.about;delete o.photo}if(moved||geo.address){delete o.lat;delete o.lng;Object.assign(o,geo.address)}
  if(geo.extra&&geo.address)Object.assign(o,geo.extra);
  if(s&&(from!==into||!later_&&retime&&misplaced(from,o)))from.splice(from.indexOf(s),1);
  if(!into.includes(o)){if(later_)into.push(o);else{relabel(to);insert(into,o)}}if(later_)wishFields(o);else{if(!s||retime)askWhen(to,o);relabel(to)}
  if(old&&!later_&&checks().includes(old))recheck(k=>k===old?resa(to,o):k);
  if(!later_)sel=to.date;save();render();
  /* toute modification s'annule, comme un ajout ou une suppression */
  if(!s||JSON.stringify([T.days,T.wishes||[]])!==state0){toast(later_&&(!wish||!s)?`« ${o.name} » est dans tes envies.`:!s?`« ${o.name} » ajouté au ${shortDay(to.date)}.`:to!==d&&!wish&&!later_?`« ${o.name} » est passé au ${shortDay(to.date)}.`:wish&&!later_?`« ${o.name} » est maintenant au ${shortDay(to.date)}.`:`« ${o.name} » est modifié.`,()=>{if(id!==trip0)return;ls.set('check-'+id,marks);if(T.days.some(x=>x.date===day0))sel=day0;back()});
   /* on est passé à autre chose : le message ne reste pas devant */
   const said=$('#toast');N.addEventListener('click',()=>said?.remove(),{once:true})}
  if(moved&&!geo.address){const k=id;busy++;try{await locate(o,to)}finally{busy--}if(k!==id)return;save();render()}
 },s&&!wish?'<button type="button" class="ghost danger" data-a="del">Supprimer le step</button>':'');
 S.current={d,s};if(s&&placed(s))pickMap(d,s);if(pre&&placed(pre))fromIdea(d,pre);
 if(!s){const f=S.querySelector('[name=cat]').closest('.field'),nm=S.querySelector('[name=name]'),set=c=>{const x=f.querySelector(`[value="${c}"]`);if(x)x.checked=true};f.classList.add('guess');
  f.insertAdjacentHTML('beforeend','<button type="button" class="plain" data-more-types>Changer</button>');f.querySelector('[data-more-types]').onclick=()=>{f.classList.remove('guess');f.dataset.mine=1;f.querySelector(':checked').focus()};
  nm.addEventListener('input',()=>{if(!f.dataset.mine)set(guessCat(nm.value))})}
 const F=S.querySelector('form'),dur=F.elements.duration,est=()=>{const m=guessStay({name:F.elements.name.value,cat:F.elements.cat.value});dur.dataset.est=m;dur.placeholder='environ '+mins(m);dur.closest('.field').hidden=!m&&!dur.value};F.addEventListener('input',est);F.addEventListener('click',est);est();
 if(!s){const b=S.querySelector('.foot .big'),name=()=>{const v=S.querySelector('[name=day]:checked')?.value||'';b.textContent=v==='envie'?'Garder dans mes envies':'Ajouter au '+v.replace(/ [^ ]+$/,'')};S.querySelectorAll('[name=day]').forEach(x=>x.onchange=name);name()}
}
/* lieu venu de la carte : son endroit, sa photo et sa description suivent, sauf si un autre nom est écrit */
function fromIdea(d,o){
 const nm=S.querySelector('[name=name]'),geo=S.geo,{name,cat,lat,lng,time,address,duration,booking,...extra}=o,F=S.querySelector('form').elements;geo.address={lat,lng};geo.extra=extra;if(booking)F.booking.value=booking;
 if(duration){const i=F.duration;if(i)i.value=duration}pickMap(d,o);
 nm.addEventListener('input',()=>{if(geo.extra&&!norm(nm.value).includes(norm(name))){delete geo.extra;delete geo.address;$('#pick').hidden=true}});
}
/* petite carte du formulaire, pour vérifier le lieu choisi */
let pickM=null;
function pickMap(d,s){
 const box=$('#pick');if(!box||!window.L)return;pickM?.remove();box.hidden=false;
 try{const m=pickM=L.map(box,{fadeAnimation:false,zoomControl:false,scrollWheelZoom:false});m.attributionControl.setPrefix(false);const near=d.steps.filter(x=>placed(x)&&km(x,s)<15&&x.name!==s.name);
  m.fitBounds([at(s),...near.map(at)],{padding:[34,34],maxZoom:15,animate:false});
  plainTiles({attribution:'OpenFreeMap © OpenMapTiles © OpenStreetMap',maxZoom:19}).addTo(m);
  near.forEach(x=>L.circleMarker(at(x),{radius:7,color:'#fff',weight:2,fillColor:'#7f8f80',fillOpacity:1,interactive:false}).addTo(m));
  L.circleMarker(at(s),{radius:12,color:'#fff',weight:4,fillColor:TYPES[typeOf(s)][1],fillOpacity:1,interactive:false}).addTo(m)}catch(e){console.warn(e);box.hidden=true}
}
S.addEventListener('close',()=>{if(!S.open){pickM?.remove();pickM=null}});
function duplicate(v){
 const t=structuredClone(T),shift=Math.round((day_(v.start||T.days[0].date)-day_(T.days[0].date))/864e5),k='v'+Date.now();
 delete t.costs;delete t.album;delete t.members;delete t.owner;delete t.sample;t.name=v.name;t.days.forEach(d=>d.date=add(d.date,shift));
 const l=local();l[k]=t;ensureIds(t);if(!ls.set('trips',l))return;const lock=ACCOUNTS?lockOf(syncs()[id]):{};if(lock.pk&&account())setSync(k,{...solo(),...lock});open_(k);
}
function download(data,name){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,1)],{type:'application/json'}));a.download=name;a.click()}
function restore(){
 const f=document.createElement('input');f.type='file';f.accept='.json,application/json';
 f.onchange=async()=>{try{const data=JSON.parse(await f.files[0].text()),list=data.days?{['v'+Date.now()]:{name:'Voyage importé',...data}}:data,l=local();
  let n=0;for(const[k,t]of Object.entries(list)){if(!t.days?.[0]?.steps)continue;t.checklist??=[];t.info??=[];l[l[k]?k+'-'+Date.now():k]=t;n++}
  if(!n)throw 0;if(ls.set('trips',l)){home();toast(n>1?n+' voyages importés.':'Voyage importé.')}}catch{toast('Ce fichier ne contient pas de voyage lisible.')}};
 f.click();
}
let drag=null;
const km=(a,b)=>111*Math.hypot(a.lat-b.lat,(a.lng-b.lng)*Math.cos(a.lat*Math.PI/180));
async function offline(){
 const l=T.days.flatMap(d=>d.steps).filter(pic),box={width:innerWidth,height:innerHeight*.4};toast('Préparation en cours…');
 let missed=0;for(const s of l){const w=s.photo?null:await wiki(s.name),u=s.photo?.u||w?.thumbnail?.source;if(!u){missed++;continue}await loadPic(u);for(const x of sharper(u,box,w?.originalimage))if(await loadPic(x))break}
 toast(missed?`Prêt, sauf ${missed} lieu${missed>1?'x':''} sans photo trouvée.`:'Photos gardées sur cet appareil.');
}
/* glisser une étape : elle suit le doigt, et la place visée est celle de la ligne la plus proche en hauteur */
document.addEventListener('pointerdown',e=>{const h=e.target.closest('[data-h]');if(!h||drag)return;e.preventDefault();
 const cards=[...V.querySelectorAll('.stop,.place')].map(x=>x.closest('.item')),card=cards[+h.dataset.h];card.classList.add('dragging');h.setPointerCapture(e.pointerId);
 drag={from:+h.dataset.h,to:+h.dataset.h,card,x:e.clientX,y:e.clientY+rollTop(),mids:cards.map(x=>{const q=x.getBoundingClientRect();return q.top+rollTop()+q.height/2}),cards}});
document.addEventListener('pointermove',e=>{if(!drag)return;
 const chip=document.elementsFromPoint(e.clientX,e.clientY).map(x=>x.closest('.days [data-a=day]')).find(Boolean);V.querySelectorAll('.target,.over').forEach(x=>x.classList.remove('target','over'));
 drag.day=chip&&chip.dataset.v!==(T.days.find(x=>x.date===sel)||T.days[0]).date?chip.dataset.v:'';if(drag.day)chip.classList.add('target');
 if(chip)drag.to=drag.from;
 else{const q=roller()?.getBoundingClientRect(),hi=q?q.top+60:110,lo=q?q.bottom-70:innerHeight-110;if(e.clientY<hi)rollBy(-14);else if(e.clientY>lo)rollBy(14);
  const y=e.clientY+rollTop(),m=drag.mids;drag.to=m.reduce((b,v,k)=>Math.abs(v-y)<Math.abs(m[b]-y)?k:b,drag.from);if(drag.to!==drag.from)drag.cards[drag.to].classList.add('over')}
 drag.card.style.transform=`translate(${e.clientX-drag.x}px,${e.clientY+rollTop()-drag.y}px)`});
/* déplace une étape vers un autre jour, avec annulation */
function moveDay(d,i,date){
 const to=T.days.find(x=>x.date===date),before=structuredClone(T.days),marks=checks(),s=d.steps[i],old=resa(d,s);
 reorder(d,()=>d.steps.splice(i,1));relabel(to);insert(to.steps,s);relabel(to);recheck(k=>k===old?resa(to,s):k);save();render();
 toast(`« ${s.name} » est passé au ${fr(date)}.`,()=>{T.days=before;ls.set('check-'+id,marks);save();render()});
}
const drop=cancel=>{if(!drag)return;const{from,to,card,day}=drag;drag=null;card.classList.remove('dragging');card.style.transform='';
 const d=T.days.find(x=>x.date===sel)||T.days[0];
 if(!cancel&&day)return moveDay(d,from,day);
 const y=rollTop();if(cancel||from===to){render();return rollTo_(y)}
 const before=structuredClone(T.days),s=d.steps[from];reorder(d,()=>d.steps.splice(to,0,...d.steps.splice(from,1)),s);
 save();render();scrollTo(0,y);toast(`« ${s.name} » est maintenant en position ${to+1}.`,before)};
document.addEventListener('pointerup',()=>drop(false));document.addEventListener('pointercancel',()=>drop(true));
/* toucher à côté d'une fenêtre la ferme ; une saisie en cours est gardée (manier.js) */
const outside=e=>{const q=S.getBoundingClientRect();return e.target===S&&(e.clientX<q.left||e.clientX>q.right||e.clientY<q.top||e.clientY>q.bottom)};
const typed=()=>[...S.querySelector('form')?.elements||[]].some(x=>x.tagName==='SELECT'?[...x.options].some((o,i)=>o.defaultSelected!==o.selected&&(o.defaultSelected||i>0)):x.type==='radio'||x.type==='checkbox'?x.checked!==x.defaultChecked:'defaultValue' in x&&x.value!==x.defaultValue);
let downOut=false;S.addEventListener('pointerdown',e=>{downOut=outside(e)});
S.addEventListener('click',e=>{if(downOut&&outside(e))S.close()});
/* fiche plein écran : un doigt posé sur la croix la ferme toujours, même si l'iPad vise ce qui défile dessous */
let onBack=null;const backHit=t=>{const q=S.firstElementChild?.matches('.cover,#nearmap')&&S.querySelector(':scope>.round,.nhead>.round')?.getBoundingClientRect();return!!q&&t.clientX>q.left-10&&t.clientX<q.right+10&&t.clientY>q.top-10&&t.clientY<q.bottom+10};
S.addEventListener('touchstart',e=>{const t=e.touches[0];onBack=e.touches.length===1&&backHit(t)?[t.clientX,t.clientY]:null},{capture:true,passive:true});
S.addEventListener('touchend',e=>{const t=e.changedTouches[0],a=onBack;onBack=null;if(!a||!backHit(t)||Math.hypot(t.clientX-a[0],t.clientY-a[1])>14)return;e.preventDefault();e.stopPropagation();S.close()},{capture:true,passive:false});
let timerToast;
/* « partout » : l'annulation vaut même si un autre voyage est ouvert entre-temps */
function toast(msg,before,partout){
 document.querySelector('#toast')?.remove();clearTimeout(timerToast);
 const el=document.createElement('div'),b=document.createElement('button'),trip=T,m=document.createElement('span');el.id='toast';m.textContent=msg;el.append(m);b.textContent=before?'Annuler':'OK';
 b.onclick=()=>{el.remove();if(!before||T!==trip&&!partout)return;if(typeof before==='function')return before();T.days=before;save();render()};el.append(b);(S.open?S:document.body).append(el);placeToast();timerToast=setTimeout(()=>el.remove(),partout?10000:7000);
}
/* sur la carte, le message se pose au-dessus de « Pars dans… » au lieu de le cacher */
function placeToast(){const e=$('#toast');if(!e)return;const r=!S.contains(e)&&tab==='jour'&&T&&!wideScreen.matches?$('.dock')?.getBoundingClientRect():null;e.style.bottom=r?.height&&r.top>innerHeight*.25?innerHeight-r.top+8+'px':''}
S.addEventListener('close',()=>{const e=$('#toast');if(e&&S.contains(e)){document.body.append(e);placeToast()}});
const pt=s=>s.lat!=null?`${s.lat},${s.lng}`:s.address||`${s.name}, ${whereOf(dayOf(s))}`;
function routes(to,from){
 const q=encodeURIComponent,d=q(pt(to)),o=from?q(pt(from)):'';
 const g=m=>`https://www.google.com/maps/dir/?api=1&destination=${d}${o?'&origin='+o:''}&travelmode=${m}`;
 const links=[['Google Maps, transports',g('transit')],['Google Maps, à pied',g('walking')],['Plans',`https://maps.apple.com/?daddr=${d}${o?'&saddr='+o:''}`]];
 if(to.lat!=null)links.push(['Citymapper',`https://citymapper.com/directions?endcoord=${d}&endname=${q(to.name)}${from?.lat!=null?'&startcoord='+o:''}`]);
 return `<div class="row">${links.map(([n,u])=>`<a class="btn" target="_blank" rel="noopener" href="${u}">${n}</a>`).join('')}</div>`;
}
const goto_=(s,mode='transit')=>`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(pt(s))}&travelmode=${mode}`;

const checks=()=>ls.get('check-'+id,[]);
const resa=(d,s)=>`resa|${d.date}|${s.name}|${s.booking}`;

/* partage */
const pipe=(data,Stream)=>new Response(new Blob([data]).stream().pipeThrough(new Stream('deflate-raw')));
/* version sans hôtel, vols ni infos pratiques */
const lodging=x=>x.auto||['Hôtel','Logement'].includes(x.cat);
const noMoney=t=>{delete t.people;delete t.costs;delete t.album;delete t.members;delete t.owner;delete t.sample;return t};/* ni les comptes ni l'album ne partent dans une copie */
function publicCopy(){const t=noMoney(structuredClone(T));delete t.travel;delete t.hotels;delete t.secret;t.info=[];t.days.forEach(d=>d.steps=d.steps.filter(x=>!lodging(x)));return t}
const link=async t=>{const u8=new Uint8Array(await pipe(JSON.stringify(t),CompressionStream).arrayBuffer());let b='';for(const x of u8)b+=String.fromCharCode(x);
 return location.origin+location.pathname+'#v='+btoa(b).replace(/\+/g,'-').replace(/\//g,'_')};
async function share(){
 S.innerHTML=`<h2 tabindex="-1" autofocus>Envoyer une copie</h2><p>Le lien contient une copie du voyage tel qu’il est maintenant. Toute personne qui l’a peut la lire.</p><label><input type="checkbox" id="all"><span>Inclure l’hôtel, les vols et les infos pratiques</span></label><small>Les dépenses et l’album photo ne sont pas envoyés. Tes notes restent dans la copie : relis-les avant d’envoyer.</small><label class="field"><span>Lien</span><textarea rows="4" readonly></textarea></label><button class="big" id="cp">Copier le lien</button><button class="ghost" data-a="close">Fermer</button>`;
 const area=S.querySelector('textarea'),all=$('#all'),make=async()=>{area.value=await link(all.checked?noMoney(structuredClone(T)):publicCopy());$('#cp').textContent='Copier le lien'};
 all.onchange=make;await make();S.showModal();$('#cp').onclick=()=>navigator.clipboard.writeText(area.value).then(()=>$('#cp').textContent='Copié ✓').catch(()=>area.select());
}
async function receive(){
 if(!location.hash.startsWith('#v='))return;
 try{const b=Uint8Array.from(atob(location.hash.slice(3).replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
  const t=JSON.parse(await pipe(b,DecompressionStream).text());if(!t.days?.[0]?.steps)throw 0;
  t.checklist??=[];t.info??=[];const l=local();l['recu-'+t.name+'-'+t.days[0].date]=t;ls.set('trips',l);history.replaceState(null,'',location.pathname)}
 catch{toast('Ce lien de partage est incomplet ou illisible.')}
}

const swap_=(d,i,j)=>{const a=d.steps;if(j>=0&&j<a.length){reorder(d,()=>{[a[i],a[j]]=[a[j],a[i]]},a[i]);save();render()}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,v=b.dataset.v,d=T&&(T.days.find(x=>x.date===sel)||T.days[0]);if(accountFirst(a))return;
 ({home,new:newTrip,open:()=>open_(v),close:()=>S.close(),tab:()=>{const again=onDay(),e=$('#toast');/* un simple avis ne suit pas d'un écran à l'autre ; « Annuler » reste */if(e?.lastChild.textContent==='OK')e.remove();tab=v;edit=false;part='';if(v==='jour'){mapAll=false;picked=null;lastDay='';/* un second appui ramène à aujourd'hui */if(again&&T.days.some(x=>x.date===today_()))sel=today_()}toolFrom=false;if(v==='outils')tool='';render();scrollTo(0,0)},day:()=>{sel=v;mapAll=false;render()},mode:()=>{edit=!edit;tab='prog';render()},
 step:()=>edit?stepForm(d,d.steps[+v]):sheet(d,+v),edit:()=>{S.close();stepForm(d,d.steps[+v])},
 del:()=>{{const before=structuredClone(T.days);reorder(d,()=>d.steps.splice(d.steps.indexOf(S.current.s),1));S.close();save();render();toast('Step supprimé.',before)}},
 up:()=>swap_(d,+v,+v-1),down:()=>swap_(d,+v,+v+1),
 title:()=>form('Titre de la journée',[['title','Titre',d.title]],x=>{d.title=x.title;save();render()}),
 item:()=>form('À préparer',[['list','Quoi ? Un élément par ligne','','area']],x=>{const l=[...new Set(x.list.split('\n').map(y=>y.trim()).filter(Boolean))].filter(y=>!T.checklist.includes(y));if(!l.length)return;T.checklist.push(...l);save();render()},'','Ajouter'),
 delitem:()=>{const[x]=T.checklist.splice(+v,1);save();render();toast(`« ${x} » retiré.`,()=>{T.checklist.splice(+v,0,x);save();render()})},
 info:()=>{const o=T.info[+v];form('Info pratique',[['name','Titre',o?.title],['text','Détails (pas de code secret ici)',o?.text,'area']],x=>{const n={...o,title:x.name,text:x.text};o?T.info[+v]=n:T.info.push(n);save();render()},'',o?'Enregistrer':'Ajouter')},
 unlock:()=>form('Mot de passe',[['pw','Mot de passe','','password']],async x=>{try{await unlock(x.pw);ls.set('pw-'+id,x.pw);render()}catch{toast('Mot de passe incorrect.')}}),
 travel:()=>form('Vol et hôtel',travelFields(T.travel),(x,geo)=>{applyTravel(T,x,geo);save();render()}),
 dup:()=>form('Dupliquer',[['name','Nom de la copie',T.name+' (copie)'],['start','Nouvelle date de départ',T.days[0].date,'date']],duplicate,'','Créer la copie'),
 backup:()=>{download(local(),'mes-voyages-'+iso(new Date())+'.json');ls.set('backup',iso(new Date()));home()},restore,
 rate:()=>form('Taux de change',[['r','Combien d’euros pour 1 '+esc(convCur())+' ?']],x=>{const r=parseFloat(x.r.replace(',','.'));if(r>0){ls.set('rate-'+convCur(),r);render()}}),
 offline,
 share,amt:()=>{$('#g').value=v;V.ge()},
 export:()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(T,null,1)],{type:'application/json'}));a.download=(published[id]?id:'voyage-'+T.days[0].date)+'.json';a.click()},
 remove:()=>{const l=local(),k=id,t=l[k],y=syncs()[k],had=['check-','versions-','journal-','moi-','vu-'].map(x=>[x+k,localStorage.getItem(x+k)]),mine=shared(k);delete l[k];ls.set('trips',l);setSync(k);forget(k);keepCopies();home();vaultSoon();toast(published[k]?'Tes modifications sont annulées.':`« ${t.name} » est supprimé${account()?' de tous tes appareils':''}.${mine?' Les autres membres le gardent.':''}`,()=>{const m=local();m[k]=t;ls.set('trips',m);for(const[x,v]of had)if(v!=null)try{localStorage.setItem(x,v)}catch{}if(y)setSync(k,y);if(!T)home();vaultSoon();if(T)toast(`« ${t.name} » est de retour dans tes voyages.`)},true)}})[a]?.();
 mapActions[a]?.(b,v);routeActions[a]?.(b,v);wayActions[a]?.(b,v);tradeActions[a]?.(b,v);movingActions[a]?.(b,v);dayBoxActions[a]?.(b,v);groupActions[a]?.(b,v);accountActions[a]?.(b,v);historyActions[a]?.(b,v);placeActions[a]?.(b,v);bedActions[a]?.(b,v);nearActions[a]?.(b,v);wishActions[a]?.(b,v);addActions[a]?.(b,v);handActions[a]?.(b,v);ideaActions[a]?.(b,v);cityActions[a]?.(b,v);dayActions[a]?.(b,v);orderActions[a]?.(b,v);viewActions[a]?.(b,v);toolActions[a]?.(b,v);xpActions[a]?.(b,v);pubActions[a]?.(b,v);
});
document.addEventListener('change',e=>{const t=e.target;
 if(t.dataset.k&&T){const k=t.dataset.k,l=checks().filter(x=>x!==k);if(t.checked)l.push(k);ls.set('check-'+id,l);count();touched();if(t.checked&&todos().filter(x=>!x.past).length>1&&todos().every(x=>x.past||l.includes(x.k)))party();const fresh=t.checked&&allReady();if(fresh)drawAgain('pret');if(k.startsWith('resa|')||tab==='outils'&&(!tool||wideScreen.matches)){const y=scrollY;render();scrollTo(0,y);if(fresh&&tab==='outils')scrollTo({top:0,behavior:lessMotion.matches?'instant':'smooth'})}else paintReady(fresh)}});
(async()=>{
 if(document.readyState==='loading')await new Promise(r=>document.addEventListener('DOMContentLoaded',r,{once:true}));
 try{const list=await (await fetch('voyages.json',{cache:'no-cache'})).json();
  for(const x of list)try{published[x.id]={city:x.id.startsWith('londres')?'Londres':'',...await (await fetch(x.id+'.json',{cache:'no-cache'})).json(),name:x.name}}catch{}}catch{}
 keepCopies();
 const shared=location.hash.startsWith('#v='),last=ls.get('last','');await receive();
 let joined;if(SYNC&&location.hash.startsWith('#g=')){const h=location.hash;history.replaceState(null,'',location.pathname);if(locked())ls.set('invitation',h);else joined=await join(h)}
 joined?open_(joined):!shared&&!locked()&&!askAccount()&&(local()[last]||published[last])?open_(last):home();syncAll();if(ACCOUNTS)followReset();
})();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
navigator.storage?.persist?.().catch(()=>{});
/* retour dans l'outil : heure, « à suivre » et jour courant à jour */
document.addEventListener('visibilitychange',()=>{if(document.hidden||!T||S.open||edit||drag||placing)return;
 const now=iso(new Date());if(now!==sim){if(sel===sim&&T.days.some(d=>d.date===now))sel=now}const y=rollTop();render();rollTo_(y)});
