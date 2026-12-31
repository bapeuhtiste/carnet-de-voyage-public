/* « Ajouter une étape » : une carte avec les étapes du jour et des idées en photo, à filtrer.
   Les idées glissent en bas de la carte, ou se lisent en liste. Un lieu à soi s'écrit dans la recherche ou se place sur la carte. */
let adding=null,addPins=null,addRun=0;
const addDay=()=>T.days.find(x=>x.date===adding.date)||T.days[0];
const addTo=(short)=>adding.wish?'Garder dans mes envies':`Ajouter au ${short?fr(adding.date,{weekday:'short',day:'numeric'}):shortDay(adding.date)}`;
const addFood=k=>FOOD.includes(k);
function addSheet(d,wish=false,kind='tout'){
 closeNear();const a=adding=around={kind:'tout',list:[],date:d.date,wish,trip:id,lat:0,lng:0},on=likesOf(),all=Object.keys(LIKES);
 pubLoad();const kinds=[['tout','Tout'],...on.map(k=>[k,LIKES[k][0]]),...(xpPlaces(d).length?[['modele','Dans les modèles']]:[]),['resto','Restaurants'],['cafe','Cafés'],...all.filter(k=>!on.includes(k)).map(k=>[k,LIKES[k][0]])];
 S.innerHTML=`<div id="nearmap"></div><div class="near ajout"><h2 class="sr" tabindex="-1" autofocus>Ajouter un step</h2><div class="ntop"><div class="nhead"><div class="asearch"><label>${ic('find',21)}<input name="name" data-addr="place" value="" autocomplete="off" enterkeyhint="search" aria-label="Chercher ou écrire un lieu" placeholder="Chercher ou écrire un lieu"></label><div class="adrop" hidden><button type="button" class="aown" data-a="addown">${ic('edit',19)}<span></span></button><div class="sugg"></div></div></div><input type="hidden" name="address">${crossBtn()}</div>
  <div class="nkinds"><div class="row"><label class="chip aday"><span class="sr">Quel jour ?</span><select>${T.days.map(x=>`<option value="${x.date}">${esc(fr(x.date,{weekday:'short',day:'numeric'}))}</option>`).join('')}<option value="envie">Mes envies</option></select>${ic('down',16)}</label>${kinds.map(([k,t])=>`<button data-a="addkind" data-v="${k}" class="chip">${t}</button>`).join('')}</div></div><button class="chip nhere" data-a="addhere" hidden>${ic('near',18)} Chercher ici</button></div>
  <i class="aim" aria-hidden="true">${ic('pin',30)}</i>
  <small class="ncred"><a target="_blank" rel="noopener" href="https://openfreemap.org">OpenFreeMap</a> © <a target="_blank" rel="noopener" href="https://www.openmaptiles.org">OpenMapTiles</a> © <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">OpenStreetMap</a></small>
  <div class="abar"><button class="chip" data-a="addpin">${ic('pin',20)} Placer mon lieu</button><button class="chip" data-a="addlist" aria-pressed="false">${ic('rows',20)} <span>Liste</span></button></div><div id="found" role="status"></div></div>`;
 if(!S.open)S.showModal();S.scrollTop=0;
 const i=S.querySelector('.asearch input'),pick=S.querySelector('.aday select'),drop=S.querySelector('.adrop');
 suggest(i,S.geo={day:addDay,pick:addFound});pick.value=wish?'envie':d.date;
 const typed_=()=>{const v=i.value.trim();drop.hidden=!v;drop.querySelector('.aown span').textContent=`Ajouter « ${v} » moi-même`};
 i.addEventListener('input',typed_);i.addEventListener('focus',typed_);
 i.addEventListener('keydown',e=>{if(e.key!=='Enter')return;e.preventDefault();if(i.value.trim())(drop.querySelector('.sugg button')||drop.querySelector('.aown')).click()});
 pick.onchange=()=>{a.wish=pick.value==='envie';if(!a.wish)a.date=pick.value;sel=a.date;addMarks();if(a.pin)addPinCard();else if(a.found)addCards();else addLoad(a.kind)};
 addMap();addLoad(kind);
}
/* la recherche se replie quand on touche ailleurs */
S.addEventListener('pointerdown',e=>{const x=S.querySelector('.adrop');if(x&&!x.hidden&&!e.target.closest('.asearch')){x.hidden=true;S.querySelector('.asearch input').blur()}});
const addMapStart=()=>{const d=addDay(),s=d.steps.filter(s=>placed(s)&&typeOf(s)!=='move').at(-1);return s||baseOf(d)&&placed(baseOf(d))&&baseOf(d)||placed(T)&&T||T.days.flatMap(x=>x.steps).find(placed)||null};
function addMap(){
 const box=$('#nearmap'),c=addMapStart()||{lat:46,lng:4};if(!window.L)return;
 try{const m=nearM=L.map(box,{zoomSnap:.5,fadeAnimation:false,zoomControl:false,attributionControl:false});
  if(matchMedia('(pointer:fine)').matches)L.control.zoom({position:'bottomright',zoomInTitle:'Zoomer',zoomOutTitle:'Dézoomer'}).addTo(m);
  m.setView(at(c),addMapStart()?14:5,{animate:false});plainTiles({maxZoom:19}).addTo(m);nearNames=L.layerGroup().addTo(m);addPins=L.layerGroup().addTo(m);
  m.on('dragend',()=>{const b=$('.nhere');if(b&&addFood(adding.kind)&&!adding.found&&!adding.pin)b.hidden=km(adding.from||m.getCenter(),m.getCenter())<.25});
  /* appui long : placer son lieu juste là */
  m.on('contextmenu',e=>{if(!adding.pin)addPinStart(e.latlng)});
  m.on('moveend',()=>{clearTimeout(nearT);nearT=setTimeout(()=>{if(nearM===m)nearLabels()},80)});
  let was='';const ro=new ResizeObserver(()=>{if(nearM!==m)return;m.invalidateSize({animate:false});const z=m.getSize(),k=z.x+'x'+z.y;if(was&&k!==was&&!adding.pin)addFit();was=k;addAim()});ro.observe(box);m.on('unload',()=>ro.disconnect());
 }catch(e){console.warn(e);nearM=null}
 addMarks();
}
/* les étapes du jour, numérotées, et l'hôtel */
function addMarks(){
 if(!nearM||!addPins)return;addPins.clearLayers();const d=addDay(),bed=bedPoint(d);let n=0;
 const pin=(p,html,name)=>L.marker(at(p),{icon:L.divIcon({className:'npin mine_',html:`<i>${html}</i><b>${esc(name)}</b>`,iconSize:[30,30]}),interactive:false,keyboard:false}).addTo(addPins);
 {const way_=d.steps.filter(s=>placed(s)&&typeOf(s)!=='move'&&!sleeps(s));if(way_.length>1)L.polyline(way_.map(at),{color:darkMap.matches?'#dfe9da':'#1b2a1c',weight:4,opacity:.4,dashArray:'1 9',lineCap:'round',interactive:false}).addTo(addPins)}
 if(bed)pin(bed,ic('bed',16),bed.name);
 for(const s of d.steps)if(typeOf(s)!=='move'&&!sleeps(s)){n++;if(placed(s))pin(s,n,s.name)}
}
/* les étapes du jour et les premières idées tiennent dans la partie visible */
function addFit(){
 if(!nearM||!$('#nearmap'))return;const r=nearRoom(),d=addDay(),l=adding.list,near=adding.found?l:[...d.steps.filter(s=>placed(s)&&typeOf(s)!=='move'),...l.slice(0,3)],pts=near.length?near:[addMapStart()].filter(Boolean);if(!pts.length)return;
 const o={paddingTopLeft:[66,r.top+26],paddingBottomRight:[66,Math.max(20,r.h-r.low+46)],maxZoom:15.5,animate:false},box=q=>L.latLngBounds(q.map(at));
 nearM.fitBounds(box(pts),o);if(nearM.getZoom()<12.5&&pts.length>1)nearM.fitBounds(box([l[0]||pts[0]]),{...o,maxZoom:14});
}
/* une idée posée sur le trajet à pied entre deux étapes qui se suivent : le détour, en minutes de marche */
const WAY_MAX=10;
/* trajet pas encore calculé : la distance décide, pour que l'ordre des idées ne change pas d'une fois à l'autre */
const onFoot=(a,b)=>{const l=leg(a,b);return l?l.mode==='walk':km(a,b)*1.3*13<=walkMax()};
function onWay(d,x){
 if(adding?.wish||!placed(x))return null;const l=d.steps,from=d.date===today_()?pastCount(d):0;let best=null;
 for(let i=Math.max(1,from);i<l.length;i++){const a=l[i-1],b=l[i];if(!placed(a)||!placed(b)||[a,b].some(s=>typeOf(s)==='move'||sleeps(s))||!onFoot(a,b))continue;
  const more=(km(a,x)+km(x,b)-km(a,b))*1.3*13;if(more<=WAY_MAX&&(!best||more<best.more))best={a,b,more}}
 return best;
}
/* les numéros sont ceux des étapes dessinées sur la carte */
const wayText=w=>{const l=addDay().steps.filter(s=>typeOf(s)!=='move'&&!sleeps(s)),n=l.indexOf(w.a)+1;return`${w.more<1.5?'Sur ton chemin':`${mins(Math.round(w.more))} de détour`}, entre les steps ${n} et ${n+1}`};
/* idées d'un filtre : Wikipédia pour les visites, OpenStreetMap pour manger ; d'abord ce qui est sur le chemin, puis le plus proche de la journée */
async function addLoad(k,from){
 const a=adding,me=++addRun,alive=()=>me===addRun&&adding===a&&a.trip===id&&!!T&&S.open&&!!$('.ajout'),d=addDay();
 a.kind=k;a.list=[];a.found=false;a.pin=false;a.at=null;$('.ajout').classList.remove('aiming');$('.nhere').hidden=true;
 S.querySelectorAll('.ajout .nkinds .chip[data-v]').forEach(b=>{const on=b.dataset.v===k;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);if(on){const r=b.parentNode;if(k!=='tout')r.scrollTo({left:b.offsetLeft-(r.clientWidth-b.offsetWidth)/2,behavior:lessMotion.matches?'instant':'smooth'})}});
 addSay(waitM('Recherche…',1));
 const base=baseOf(d);if(!from&&!base&&(T.country||!placed(T))&&!(addFood(k)&&addMapStart()))return addSay(`<p>Choisis la ville de ce jour pour voir des idées.</p><button data-a="daycity">Choisir la ville</button>`);
 try{
  let l;
  if(k==='modele')l=xpPlaces(d);else if(addFood(k)){
   const c=a.from=from||addMapStart()||await pointOf(d);if(!alive())return;if(!c)throw Error('ville');
   const r=await nearbyPlaces(k,(+c.lat).toFixed(3),(+c.lng).toFixed(3));if(!alive())return;
   l=r.l.filter(x=>x.g.name).map(x=>({...x,n:x.g.name,name:x.g.name,sort:KINDS[k][0],about:aboutOf(x,k)}));l.forEach(x=>x.step=()=>foundStep(x,k));
  }else{
   const known=placed(base||T),p=await pointOf(d);if(!alive())return;if(!p)throw Error('ville');if(!known)save();
   const ks=k==='tout'?likesOf():[k];l=(ks.length?await themed(p,ks,alive):await sights(p)).map(x=>({...x,name:x.n,sort:x.k?LIKES[x.k][0]:'',about:x.d,photo:x.u?{u:x.u}:null,g:{name:x.n,wp:'fr:'+x.t},wiki:wikiPage(x)}));if(!alive())return;l.forEach(x=>x.step=()=>({...ideaStep(x),...(x.photo?.by?{photo:x.photo}:{})}));
  }
  l=l.filter(x=>!T.days.some(y=>y.steps.some(s=>sameSpot(x,s)))&&!(a.wish&&wishes().some(w=>sameSpot(x,w))));
  if(!from)l=l.map((x,i)=>({x,i,w:onWay(d,x),n:nearStep(d,x)})).sort((p,q)=>!p.w-!q.w||(p.w&&q.w?p.w.more-q.w.more:0)||!p.n-!q.n||(p.n&&q.n?p.n.km-q.n.km:0)||p.i-q.i).map(x=>x.x);
  a.list=l.slice(0,24);if(!a.list.length){addPaint();return addSay('<p>Rien à cet endroit. Change de filtre, ou écris ton lieu en haut.</p>')}
  addCards();addFit();
 }catch(e){console.warn('ajout',e);if(alive()){addPaint();addSay(`<p>Les idées ne chargent pas. Tu peux quand même écrire ton lieu en haut.</p><button data-a="addkind" data-v="${k}">Réessayer</button>`)}}
}
const addSay=h=>{const b=$('#found');b.innerHTML=`<div class="nsay">${h}</div>${addMine()}`;b.classList.remove('vaste');addFit()};
const addMine=()=>`<button class="wide amine" data-a="addown">${ic('edit',20)} Écrire mon step moi-même</button>`;
function addCard(x,i){
 const d=addDay(),w=onWay(d,x),n=adding.wish?null:nearStep(d,x),t=typeOf(x.step()),where=w?wayText(w):n?nearText(n):'',more=!!$('#found').classList.contains('vaste');
 return`<div class="found" data-i="${i}"><span class="thumb ${t}" ${x.photo?.u?`data-p="${esc(x.photo.u)}"`:''}>${ic(TYPES[t][2])}</span><div class="atxt"><b>${esc(x.name)}</b><small>${x.sort?`<i class="k ${t}">${esc(x.sort)}</i>${where?w?'. ':', ':''}`:''}${esc(where||(x.sort?'':x.label||''))}</small>${x.about?`<p class="about">${esc(x.about)}</p>`:''}</div><div class="row">${addButton(x,i)}<button data-a="nearmore" aria-expanded="${more}">${more?'Réduire':'Détails'}</button><button class="aplus" data-a="addmore" data-v="${i}">Choisir l’heure, ajouter une note</button>${x.wiki?`<a class="btn aplus" target="_blank" rel="noopener" href="${esc(x.wiki)}">En savoir plus</a>`:''}<a class="btn aplus" target="_blank" rel="noopener" href="${esc(plansPage(x))}">Plans</a></div></div>`;
}
const addButton=(x,i)=>x.done?`<p class="planned">${ic('check',20)} <span>${esc(x.done)}</span></p>`:`<button class="add big" data-a="addit" data-v="${i}" aria-label="${esc(addTo()+' : '+x.name)}">${ic('more',20)}<span>${addTo(innerWidth<700)}</span></button>`;
function addCards(keep){
 const b=$('#found'),a=adding,was=keep?nearAt:0;b.innerHTML=`<div class="ncards">${a.list.map(addCard).join('')}</div>${addMine()}<p class="fine"><small>${addFood(a.kind)||a.kind==='modele'?'Lieux : © OpenStreetMap, à vérifier sur place.':a.found?'':'Textes : Wikipédia (CC BY-SA). Photos : Wikipédia et Wikimedia Commons.'}</small></p>`;
 photos();addPaint(Math.max(0,was));if(!a.found)addPhotos();
}
function addPaint(i=0){
 nearPins.forEach(p=>p.remove());nearPins=[];nearAt=-1;if(nearM)nearPins=adding.list.map((x,j)=>{const t=typeOf(x.step()),u=x.photo?.u;
  const p=L.marker(at(x),{icon:L.divIcon({className:'npin rpin'+(x.done?' done_':''),html:`<i style="--c:${TYPES[t][1]}">${x.done?ic('check',18):u&&/^https:/.test(u)?`<img alt="" src="${esc(u)}">`:ic(TYPES[t][2],18)}</i><b>${esc(x.name)}</b>`,iconSize:[40,40]}),riseOnHover:true}).addTo(nearM).on('click',()=>nearPick(j));const e=p.getElement();e.setAttribute('aria-label',x.name);e.querySelector('img')?.addEventListener('error',y=>{y.target.outerHTML=ic(TYPES[t][2],18)});return p});
 nearPick(i,true);
}
/* photos des restaurants, des cafés et des lieux sans image sur Wikipédia : une à une, seulement pour les cartes regardées */
function addPhotos(){
 const a=adding,k=a.kind,l=a.list,o=new IntersectionObserver(es=>es.forEach(async e=>{if(!e.isIntersecting)return;o.unobserve(e.target);const i=+e.target.dataset.i,x=l[i],p=(await photoOf(x,()=>S.open&&adding===a&&a.list===l).catch(()=>[])).find(p=>/^https:/.test(p.u));if(!p||adding!==a||a.list!==l)return;x.photo=p;
  const t=S.querySelector(`.found[data-i="${i}"] .thumb`);if(t){t.dataset.p=p.u;portray(t)}const q=nearPins[i]?.getElement()?.querySelector('i');if(q&&!x.done)q.innerHTML=`<img alt="" src="${esc(p.u)}">`}),{root:S,rootMargin:'100px'});
 S.querySelectorAll('#found .found').forEach(e=>l[+e.dataset.i].photo||o.observe(e));
}
/* lieu trouvé par la recherche : seul sur la carte, prêt à être ajouté */
function addFound(r){
 const i=S.querySelector('.asearch input'),name=r.name||r.label,a=adding;i.value=name;i.blur();S.querySelector('.adrop').hidden=true;addRun++;a.pin=false;a.found=true;$('.ajout').classList.remove('aiming','liste');addListBtn();$('.nhere').hidden=true;
 S.querySelectorAll('.ajout .nkinds .chip.on').forEach(b=>{b.classList.remove('on');b.setAttribute('aria-pressed',false)});
 const o={cat:r.cat||guessCat(name),time:'',name,address:r.label,lat:r.lat,lng:r.lng};a.list=[{name,n:name,label:r.label,sort:'',lat:r.lat,lng:r.lng,g:{},step:()=>({...o})}];addCards();addFit();
}
/* placer son lieu : la carte bouge sous le repère */
function addAim(){const e=$('.aim');if(!e||!adding?.pin||!nearM)return;const r=nearRoom();e.style.top=(r.top+r.low)/2+'px'}
function addPinStart(p){$('#toast')?.remove();/* il couvrirait le nom à écrire */
 if(!nearM)return addMore();addRun++;const a=adding;a.pin=true;a.list=[];$('.ajout').classList.remove('liste');$('.ajout').classList.add('aiming');addListBtn();$('.nhere').hidden=true;addPaint();addPinCard(true);
 if(p){const r=nearRoom(),q=nearM.latLngToContainerPoint(p);nearM.panBy([q.x-r.w/2,q.y-(r.top+r.low)/2],{animate:!lessMotion.matches})}
}
function addPinCard(fresh){
 const old=S.querySelector('[name=pinname]')?.value||(fresh?S.querySelector('.asearch input').value.trim():'');
 $('#found').innerHTML=`<form class="apin"><label class="field"><span>Déplace la carte, puis donne un nom à ton lieu</span><input name="pinname" autocomplete="off" required value="${esc(old)}" placeholder="Nom du lieu"></label><div class="row"><button class="big">${ic('more',20)}<span>${addTo()}</span></button><button type="button" data-a="addback">Annuler</button></div><button type="button" class="plain" data-a="addmore">Choisir l’heure, ajouter une note</button></form>`;
 $('#found form').onsubmit=e=>{e.preventDefault();const n=e.target.elements.pinname.value.trim();if(!n)return;const o={cat:guessCat(n),time:'',name:n,...addSpot()};addPut(o);S.querySelector('.asearch input').value='';addLoad(adding.kind)};addAim();
}
const addSpot=()=>{const r=nearRoom(),c=nearM.containerPointToLatLng([r.w/2,(r.top+r.low)/2]);return{lat:+c.lat.toFixed(5),lng:+c.lng.toFixed(5)}};
/* ajoute vraiment ; la fenêtre reste ouverte pour en ajouter d'autres */
function addPut(o){
 const a=adding,undo=undoAll(),d=addDay();if(a.wish)(T.wishes??=[]).push(wishFields(o));else{/* « entre A et B » : il va bien entre les deux */const w=!held(o)&&onWay(d,o);relabel(d);if(w){d.steps.splice(d.steps.indexOf(w.b),0,o)}else insert(d.steps,o);relabel(d);sel=d.date}
 a.changed=true;save();addMarks();toast(a.wish?`« ${o.name} » est dans tes envies.`:`« ${o.name} » ajouté au ${shortDay(d.date)}.`,()=>{undo();if(adding===a&&S.open&&$('.ajout')){a.list.forEach(x=>{if(x.name===o.name)delete x.done});addMarks();if(!a.pin&&a.list.length)addCards(true)}});
}
/* la fiche complète : nom, type, heure, note, réservation */
function addMore(pre={}){const d=addDay(),wish=adding.wish;if(adding.changed){adding.changed=false;render()}S.close();closeNear();stepForm(d,null,wish,pre)}
function addListBtn(){const on=$('.ajout').classList.contains('liste'),b=S.querySelector('[data-a=addlist]');b.setAttribute('aria-pressed',on);b.innerHTML=`${ic(on?'map':'rows',20)} <span>${on?'Carte':'Liste'}</span>`}
const addActions={
 add:()=>addSheet(curDay()),newwish:(b,v)=>addSheet(curDay(),true,v||'tout'),
 addkind:(b,v)=>{S.querySelector('.asearch input').value='';addLoad(v)},
 addhere:()=>{const c=nearM.getCenter();addLoad(adding.kind,{lat:c.lat,lng:c.lng})},
 addlist:(b,v)=>{const on=$('.ajout').classList.toggle('liste');$('#found').classList.remove('vaste');addListBtn();S.querySelectorAll('[data-a=nearmore]').forEach(x=>{x.textContent='Détails';x.setAttribute('aria-expanded',false)});$('#found').scrollTop=0;if(!on&&nearAt>=0)nearPick(nearAt,true);if(on&&!lessMotion.matches)$('#found').animate?.([{translate:'0 40%'},{translate:'0 -8px',offset:.6},{translate:'0'}],{duration:420,easing:'ease-out'});if(adding.found||adding.list.length)addFit()},
 addit:(b,v)=>{const x=adding.list[+v];if(x.done)return;const o=x.step();addPut(o);x.done=adding.wish?'Dans tes envies':`Prévu ${shortDay(adding.date)}`;const p=nearAt;b.outerHTML=addButton(x,+v);addPaint(p<0?+v:p)},
 addmore:(b,v)=>{if(adding.pin)return addMore({name:S.querySelector('[name=pinname]').value.trim(),...addSpot()});addMore(adding.list[+v].step())},
 addown:()=>{const n=S.querySelector('.asearch input').value.trim();addMore(n&&!adding.found?{name:n}:{})},
 addpin:()=>addPinStart(),addback:()=>addLoad(adding.kind)
};
/* en liste, toucher un lieu le montre sur la carte */
S.addEventListener('click',e=>{const c=e.target.closest('.ajout.liste .found');if(!c||e.target.closest('button,a'))return;nearAt=+c.dataset.i;addActions.addlist()});
