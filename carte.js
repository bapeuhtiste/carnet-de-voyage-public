/* Carte de l'écran « Jour ». Utilise T, V, colors, esc, toast, save, render… définis dans app.js.
   La carte reste en place d'un affichage à l'autre : seuls les tracés et les points sont redessinés. */
const darkMap=matchMedia('(prefers-color-scheme:dark)'),wayColor=()=>darkMap.matches?'#f3f7ef':'#1b2a1c',haloColor=()=>darkMap.matches?'#14211a':'#fff',doneColor=()=>darkMap.matches?'#73897a':'#a9b8a1',homeColor=()=>darkMap.matches?'#b9c9ba':'#4c5a4d';
let map=null,drawLegs=()=>{},mapAll=false,placing=null,pins={},fit=()=>{},meLayer=null,over=null,mapKey='',ways=[],areas=null,raster=false,mapWait=0,fitZoom=0;
const placed=x=>x.lat!=null&&x.lng!=null&&Number.isFinite(+x.lat)&&Number.isFinite(+x.lng);
const at=x=>[+x.lat,+x.lng];
/* écarte les points très éloignés (aéroport de départ…) pour ne pas dézoomer sur un continent */
function nearby(l){
 if(l.length<3)return l.length<2||km(l[0],l[1])<100?l:[l[1]];
 const mid=k=>l.map(x=>+x[k]).sort((a,b)=>a-b)[l.length>>1],c={lat:mid('lat'),lng:mid('lng')};
 const r=l.filter(x=>km(c,x)<100);return r.length?r:l;
}
function closeMap(){map?.remove();map=null;pins={};meLayer=over=null;mapKey='';fit=()=>{};drawLegs=()=>{}}
const NO_TILES='La carte ne charge pas. Tes steps sont là quand même. <button data-a="mapretry">Réessayer</button>';
let noted='',noTiles=false;
function notice(html){noted=html;const n=$('#mapnote');if(n){n.innerHTML=html;n.hidden=!html}}
/* place laissée libre autour des étapes : les panneaux posés sur la carte, plus la hauteur des photos */
/* ce qui couvre le bas de la carte sur téléphone : le panneau, ou l'étape touchée */
const lowBox=()=>(!wideScreen.matches&&$('.picking .picks')||$('.panel'))?.getBoundingClientRect();
function room(){
 const p=lowBox(),t=$('.topbar')?.getBoundingClientRect(),h=innerHeight,air=mapAll?30:Math.min(84,h*.1);
 if(!p)return{padding:[40,40]};
 if(wideScreen.matches)return{paddingTopLeft:[p.right+56,air+30],paddingBottomRight:[60,air+40]};
 return{paddingTopLeft:[38,(t?.bottom||60)+air],paddingBottomRight:[38,Math.max(40,Math.min((tab==='prog'?0:h-p.top+50)+air*.6,h-(t?.bottom||60)-air-70))]};
}
function newMap(){
 if(!window.L)throw Error('Leaflet absent');
 const m=map=L.map('map',{zoomSnap:.5,fadeAnimation:false,zoomControl:false,attributionControl:false});
 if(matchMedia('(pointer:fine)').matches)L.control.zoom({position:'topright',zoomInTitle:'Zoomer',zoomOutTitle:'Dézoomer'}).addTo(m);
 /* crossOrigin : le cache hors ligne ne garde ainsi que les tuiles réellement valides */
 let ok=false,bad=0,g=null;noTiles=raster=false;
 const lay=t=>{g?.remove();bad=0;g=t({maxZoom:19})
  .on('tileload',()=>{ok=true;if(noTiles&&map===m&&!placing){noTiles=false;notice('')}})
  .on('tileerror',()=>{if(ok||noTiles||++bad<3||map!==m)return;
   /* fond habituel injoignable : l'ancien prend le relais */if(!raster){raster=true;return setTimeout(()=>{if(map===m)lay(softTiles)})}if(placing)return;noTiles=true;notice(NO_TILES)}).addTo(m)};lay(plainTiles);
 m.on('click',e=>{if(!placing)return unpick();const{s}=placing,before=structuredClone(T.days);placing=null;
  const p=e.latlng.wrap();s.lat=+p.lat.toFixed(5);s.lng=+p.lng.toFixed(5);save();render();toast(`« ${s.name} » est sur la carte.`,before)});
 m.on('locationfound',e=>{meLayer?.remove();meLayer=L.layerGroup([L.circle(e.latlng,{radius:e.accuracy,weight:0,color:'#2f7bff',fillOpacity:.2,interactive:false}),L.circleMarker(e.latlng,{radius:9,color:'#fff',weight:3,fillColor:'#2f7bff',fillOpacity:1}).bindTooltip('Tu es ici')]).addTo(m);m.fitBounds([e.latlng,e.latlng],{...room(),maxZoom:15,animate:false})});
 m.on('locationerror',()=>toast('Position indisponible. Vérifie l’autorisation de localisation.'));
 m.on('zoomend',()=>{if(map===m)drawLegs()});m.on('moveend',()=>{clearTimeout(mapWait);mapWait=setTimeout(()=>{if(map===m)placePics()},60)});
 /* rotation de l'iPad, barre de Safari : la carte suit sa taille réelle, et se recadre quand la largeur change */
 let wide=0;const ro=new ResizeObserver(()=>{if(map!==m)return;m.invalidateSize({animate:false});const w=m.getSize().x;if(wide&&w!==wide)fit();wide=w});ro.observe($('#map'));m.on('unload',()=>ro.disconnect());
 return m;
}
/* une photo par étape, posée à son endroit avec son numéro : d'abord la prochaine, puis la suite, puis ce qui est fait.
   Deux étapes presque au même endroit : la photo se décale juste assez, et un point marque l'endroit exact. Sans place, il reste le numéro seul jusqu'au zoom */
function placePics(){
 if(!map||mapAll)return;const z=map.getSize(),x0=wideScreen.matches?$('.panel').getBoundingClientRect().right:0,top=wideScreen.matches?0:$('.topbar').getBoundingClientRect().bottom,low=wideScreen.matches||tab==='prog'?z.y:lowBox().top;
 const cross=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1],l=Object.values(pins).map(p=>({e:p.getElement(),q:map.latLngToContainerPoint(p.getLatLng())})).filter(x=>x.e?.querySelector('.bub')).map(x=>({...x,s:x.e.querySelector('.st')}));
 const rank=x=>x.s.matches('.sel')?-1:x.s.matches('.go')?0:x.s.matches('.done')?2:1,full=l.length>8,small=low-top<330||z.x-x0<360||full,taken=[...(wideScreen.matches?document.querySelectorAll('.picking .picks'):[]),...document.querySelectorAll('.mapfoot .round,.mapfoot small a,.bedbox')].map(e=>e.getBoundingClientRect()).filter(r=>r.width).map(r=>[r.left-2,r.top-2,r.right+2,r.bottom+2]);
 /* première place libre autour du point : d'abord dessus, puis de plus en plus loin */
 const spot=(x,box,rings,strict)=>{const seen=strict&&x.q.x>x0&&x.q.x<z.x&&x.q.y>top&&x.q.y<low;
  for(const r of rings)for(let k=0;k<(r?16:1);k++){const dx=Math.sin(k*Math.PI/8)*r,dy=-Math.cos(k*Math.PI/8)*r,b=box(x.q.x+dx,x.q.y+dy);if(!taken.some(o=>cross(b,o))&&!(seen&&(b[0]<x0+4||b[2]>z.x-4||b[1]<top+4||b[3]>low-4)))return{b,dx,dy}}};
 for(const x of l.sort((a,b)=>rank(a)-rank(b))){
  const big=rank(x)<1||x.s.matches('.here'),s=(rank(x)<0?80:big?68:48)*(small?.8:1),h=s/2,e=x.e.querySelector('.bub'),best=spot(x,(cx,cy)=>[cx-h-7,cy-h-7,cx+h+2,cy+h+(big?14:2)],big?[0,8,16,24,34,46,60]:[0,8,16,24,34],true);
  e.hidden=!best;x.s.classList.toggle('alone',!best);x.s.style.transform='';
  if(best){taken.push(best.b);e.style.cssText=`--s:${s.toFixed(0)}px;transform:translate(${best.dx.toFixed(1)}px,${best.dy.toFixed(1)}px)`}
  else{const n=spot(x,(cx,cy)=>[cx-14,cy-14,cx+14,cy+14],[0,8,16,24,34,46,60]);taken.push(n?n.b:[x.q.x-14,x.q.y-14,x.q.x+14,x.q.y+14]);if(n?.dx||n?.dy)x.s.style.transform=`translate(${n.dx.toFixed(1)}px,${n.dy.toFixed(1)}px)`}
 }
 writeNotes(taken,x0,top,low,z);if(raster)return;if(!areas||areas._map!==map)areas=L.layerGroup().addTo(map);areaNames(map,areas,[...taken,wideScreen.matches?[0,0,x0,z.y]:[0,0,z.x,top],[0,low-4,z.x,z.y]],small?3:5);
}
/* étape choisie : sa photo grandit, et la carte se décale si elle est cachée */
function showPin(d,i){
 if(!map)return;const n=T.days.indexOf(d),go=d.date===sim?nextIndex(d):-1;for(const[k,p]of Object.entries(pins)){const j=+k.split('-')[1],on=k===n+'-'+i;p.getElement()?.querySelector('.st')?.classList.toggle('sel',on);if(on)pokePin(p.getElement());p.setZIndexOffset(on?1200:j===go?900:0)}
 drawLegs();const p=pins[n+'-'+i];if(p){
  /* tout le trajet qui mène à l'étape tient dans la partie visible ; un trajet entre deux villes ne montre que l'arrivée */
  const z=map.getSize(),wide=wideScreen.matches,x0=wide?$('.panel').getBoundingClientRect().right:0,y0=wide?0:$('.topbar').getBoundingClientRect().bottom,x1=z.x,y1=wide?$('.picks').getBoundingClientRect().top:lowBox().top-54,here_=p.getLatLng();
  const mine=drawn.filter(t=>t.on).flatMap(t=>t.way),far=L.latLngBounds([here_,...mine]),all=mine.length&&map.distance(far.getSouthWest(),far.getNorthEast())<6e4?far:L.latLngBounds([here_]);
  /* la photo demande plus de place que le tracé */
  const need=k=>{const q=map.project(here_,k),a=map.project(all.getNorthWest(),k),b=map.project(all.getSouthEast(),k);return[Math.min(q.x-62,a.x-18),Math.min(q.y-60,a.y-18),Math.max(q.x+62,b.x+18),Math.max(q.y+50,b.y+18)]};
  let k=Math.max(map.getZoom(),fitZoom),r=need(k);while(k>3&&(r[2]-r[0]>Math.max(130,x1-x0)||r[3]-r[1]>Math.max(115,y1-y0)))r=need(k-=.5);
  const o=map.project(map.getCenter(),k).subtract(z.divideBy(2)),off=(v,w,lo,hi)=>w-v>hi-lo?(v+w-lo-hi)/2:v<lo?v-lo:w>hi?w-hi:0,dx=off(r[0]-o.x,r[2]-o.x,x0,x1),dy=off(r[1]-o.y,r[3]-o.y,y0,y1);
  if(k!==map.getZoom()||Math.abs(dx)+Math.abs(dy)>1){const c=map.unproject(map.project(map.getCenter(),k).add([dx,dy]),k),animate=!lessMotion.matches;map.once('moveend',placePics);return k===map.getZoom()?map.panBy([dx,dy],{animate,duration:.3}):map.setView(c,k,{animate})}}
 placePics();
}
const pinIcon=(d,i,c)=>{const x=d.steps[i],s=c?'':stepState(d,i),t=typeOf(x);return L.divIcon({className:'pinbox',html:c?`<span class="pin" style="--c:${c}"></span>`:`<span class="pin st ${t} ${s}${pickOf(d)===i?' sel':''}"><em>${i+1}</em></span><span class="bub"><u>${i+1}</u>${thumb(x,'rond')}<b class="${s==='done'?'':s==='go'?'go':t}">${s==='done'?'Fait':s==='here'?'Sur place':hm(fixedTime(d,i))||hm(Math.round(schedule(d)[i]/5)*5%1440)}</b></span>`,iconSize:[44,44],iconAnchor:[22,22],popupAnchor:[0,-14]})};
const pinSays=(d,i)=>{const s=mapAll?'':stepState(d,i),h=hm(fixedTime(d,i))||(mapAll?'':hm(Math.round(schedule(d)[i]/5)*5%1440));return`Step ${i+1}, ${d.steps[i].name}${mapAll?`, ${fr(d.date)}`:''}${s==='done'?', fait':s==='here'?', sur place':h?`, ${h}`:''}`};

function drawMap(d,cur=-1){
 const groups=(mapAll?T.days:[d]).map(day=>({day,c:mapAll?colors[T.days.indexOf(day)%5]:wayColor(),di:T.days.indexOf(day)}));
 if(map&&!map.getContainer().isConnected)closeMap();
 const m=map||newMap();over?.remove();over=L.layerGroup();pins={};ways=[];
 const everywhere=T.days.flatMap(x=>x.steps).filter(placed),back=!mapAll?homeOf(d):null,beds=[...groups.map(g=>origin(g.day)),back&&!back.listed&&!d.steps.some(x=>placed(x)&&near5(x)===near5(back.to))?back.to:null].filter(Boolean),shown=[...beds,...groups.flatMap(g=>g.day.steps).filter(placed)];
 /* voyage de ville en ville : « Tout » montre toutes les villes, sans les gares et aéroports de départ */
 const towns=mapAll?T.days.filter(x=>x.city&&placed(x)):[],start=startPoint(d),target=towns.length?[...towns,...shown.filter(x=>x.cat!=='Transport')]:nearby(shown.length?shown:placed(baseOf(d)||{})&&d.city?[]:start?[start,...everywhere.filter(x=>km(x,start)<15)]:everywhere);
 /* l'hôtel n'est dans le premier cadrage que s'il ne tasse pas les étapes ; « Tout voir » le montre toujours */
 const wide=l=>l.length>1?Math.max(...l.map(a=>km(a,l[0]))):0,main=nearby(groups.flatMap(g=>g.day.steps).filter(placed)),first=main.length>2&&wide(target)>wide(main)*1.5?main:target;
 fit=(l=target)=>{if(l.length)m.fitBounds(l.map(at),{...(start?startRoom():room()),maxZoom:start?14:16,animate:false}),fitZoom=m.getZoom();else if(start)m.fitBounds([at(start)],{...startRoom(),maxZoom:14,animate:false});else m.setView(...(()=>{const b=!mapAll&&baseOf(d);return b&&placed(b)?[at(b),12]:placed(T)?[at(T),T.country?5:12]:[[48.85,2.35],4]})(),{animate:false})};
 /* même jour, mêmes lieux : la carte garde la vue choisie par la personne */
 const key=[id,mapAll||d.date,tab==='prog'&&!wideScreen.matches,...target.map(near5),T.lat,d.city].join();if(key!==mapKey){mapKey=key;mapBorn=performance.now();fit(first)}
 if(!target.length&&!placed(baseOf(d)||T))pointOf(d).then(c=>{if(c&&map===m){save();fit();startPin(d,over);document.querySelector('.lost:is([data-a=where],[data-a=daycity])')?.remove()}}).catch(()=>{});
 over.addTo(m);startPin(d,over);

 if(!shown.length&&everywhere.length&&target.length&&!towns.length){
  everywhere.forEach(x=>L.circleMarker(at(x),{radius:6,color:'#fff',weight:2,fillColor:'#7f8f80',fillOpacity:1}).bindTooltip(esc(x.name)).addTo(over));
  if(!noTiles&&!placing&&(mapAll||d.steps.length))notice('Aucun step de ce jour n’est placé. Les points gris sont les autres jours.');
 }
 /* rues réelles à pied quand elles sont connues, lignes de transport à leur couleur, sinon pointillés (voir traits.js) */
 const legs=L.layerGroup().addTo(over);
 drawLegs=()=>{if(map!==m)return;legs.clearLayers();ways=[];const list=[],quiet_=darkMap.matches?'#5b6d61':'#b3bfaf',plain=mapAll;
  for(const{day,c:c0}of groups){const l=nearby([origin(day),...day.steps].filter(x=>x&&placed(x))),pk=mapAll?-1:pickOf(day);
   const add_=(x,a,b,n,o)=>{if(x?.legs?.every(y=>y.way?.length>1))x.legs.forEach((y,part)=>{const ride=y.mode!=='walking';list.push({part,way:y.way,ride,name:ride?lineName(y):'',n,plain,...o,color:o.color||(ride?lineShade(y):o.base)})});
    else list.push({part:-1,way:[at(a),...(x?.geo||[]),at(b)],guess:!x?.geo,ride:false,n,plain,...o,color:o.color||o.base})};
   l.slice(1).forEach((b,i)=>{const a=l[i],j=day.steps.indexOf(b),k=mapAll?'':legState(day,j),on=pk>=0?j===pk:k!=='done';add_(leg(a,b),a,b,i,{on,open:k=>routeSheet(day,a,b,j,k),go:k==='go'&&on,base:k==='go'?'#1fa971':c0,color:on?'':pk>=0?quiet_:doneColor()})});
   /* retour à l'hôtel, tracé dès le départ : la journée se voit en entier */
   const w=!mapAll&&pk<0&&homeOf(day);if(w&&!w.listed)add_(w.leg,w.from,w.to,l.length-1,{on:true,open:k=>routeSheet(day,w.from,w.to,-1,k),home:true,base:c0})}
  ways.push(...list.map(t=>t.way));drawTraits(legs,list);placePics()};

 if(towns.length){const l=towns.filter((x,i)=>!i||x.city!==towns[i-1].city);if(l.length>1)L.polyline(l.map(at),{color:homeColor(),weight:3,opacity:.55,dashArray:'2 8',interactive:false}).addTo(over);l.forEach(x=>L.marker(at(x),{interactive:false,icon:L.divIcon({className:'town',html:`<b>${esc(x.city)}</b>`,iconSize:[0,0]})}).addTo(over))}
 const pop={minWidth:230,maxWidth:280,autoPanPaddingTopLeft:room().paddingTopLeft,autoPanPaddingBottomRight:room().paddingBottomRight};
 for(const h of new Map(beds.map(x=>[near5(x),x])).values())L.marker(at(h),{title:h.name,icon:L.divIcon({className:'bedbox',html:`<span class="pin bed">${ic('bed',18)}</span>`,iconSize:[36,36],iconAnchor:[18,18]})}).bindPopup(()=>{const w=!mapAll&&homeOf(d);return`<b>${esc(h.name)}</b>${w&&near5(w.to)===near5(h)?returnRow(d):`<small>Départ de la journée</small>${mapAll?'':'<button class="wide" data-a="aroundbed">Autour de l’hôtel</button>'}`}`},pop).addTo(over);
 for(const{day,c,di}of groups)day.steps.forEach((x,i)=>{if(!placed(x))return;const k=di+'-'+i;
  pins[k]=L.marker(at(x),{title:x.name,zIndexOffset:mapAll?0:i===pickOf(day)?1200:i===cur?900:0,icon:pinIcon(day,i,mapAll?c:'')})
   .addTo(over);popPin(pins[k],i);
  /* lu par VoiceOver : le numéro seul ne dit pas de quel step il s'agit */
  pins[k].getElement()?.setAttribute('aria-label',pinSays(day,i));
  /* « Tout » : une bulle ; sur une journée, la carte de l'étape */
  if(!mapAll){const go=e=>{if(!placing)pick(i,{focus:e.type==='keypress'})};pins[k].on('click',go).on('keypress',e=>e.originalEvent.key==='Enter'&&go(e));return}
  pins[k].bindPopup(`<b>${esc(x.name)}</b>${x.time?`<small>${esc(hm(x.time))}</small>`:''}<div class="row"><a class="btn" target="_blank" rel="noopener" href="${goto_(x,GMODE[leg(before_(day,i),x)?.mode]||'transit')}">Y aller</a><button data-a="mapstep" data-v="${k}">La fiche</button></div>`,pop)});
 drawLegs();
}

const stepAt=v=>{const[a,b]=v.split('-').map(Number);return{d:T.days[a],i:b,s:T.days[a]?.steps[b]}};
const mapActions={
 fit:()=>fit(),
 me:()=>map?.locate({enableHighAccuracy:true,timeout:15000}),
 mapall:()=>{mapAll=true;edit=false;tab='jour';render()},
 mapretry:()=>{if(!window.L)return location.reload();closeMap();render()},
 mapstep:(b,v)=>{const{d,i}=stepAt(v);sel=d.date;sheet(d,i)},
 /* le panneau s'abaisse pour laisser voir la carte ; toucher un endroit y pose l'étape */
 place:(b,v)=>{const p=stepAt(v);if(!p.s)return;if(S.open)S.close();if(tab!=='jour'){tab='jour';edit=false;render()}if(!map)return;placing=p;map.closePopup();unpick();notice(`Touche la carte à l’endroit de « ${esc(p.s.name)} ». <button data-a="placeoff">Annuler</button>`)},
 placeoff:()=>{placing=null;notice('');syncAll()}
};

/* fond de secours, si celui de fond.js ne répond pas : chaque tuile OpenStreetMap est recolorée dans l'app, sans filtre CSS (Safari iPad peut alors ne plus rien dessiner).
   Couleurs d'OpenStreetMap, puis la nôtre en clair et en sombre ; les teintes intermédiaires sont mélangées. */
const TINTS=[
 ['f2efe9','d3ecc0','22382b'],['e0dfdf','cfe9bb','24392d'],['d9d0c9','c3e0ae','2b4435'],['c4b6ab','b3d39c','34503f'],['eeeeee','dcefcd','263d30'],['f2dad9','dcefcd','263d30'],['ffd6d1','dcefcd','263d30'],['ebdbe8','d8ebca','263d30'],['dddde8','f3faec','2a4333'],['fafafa','fbfdf8','36503f'],
 ['ffffff','ffffff','3a5344'],['bbbbbb','c4dcb3','2f4638'],['8f8f8f','a9c497','2f4638'],['f7fabf','ffe08a','6b6038'],['b4b678','e5c56e','4d482f'],['fcd6a4','ffd04d','8f7434'],['cda668','e9b83c','6d5a2d'],['f9b29c','ffc53a','987a35'],['c84e2f','e0a42c','6d5a2d'],['e892a2','ffb92e','a5823a'],['dc2a67','de9c22','6d5a2d'],
 ['c8facc','9fd68a','2f5239'],['cdebb0','b4df9c','2b4b35'],['add19e','94cd7f','2c4e37'],['aedfa3','9fd68a','2f5239'],['c8d7ab','b9dc9f','2b4b35'],['eef0d5','dcefc4','263d2e'],['f5e9c6','f1ecc0','3f4732'],['aac8a0','8ec67b','2c4e37'],['dffce2','b4df9c','2b4b35'],
 ['aad3df','5fc0f2','12486b'],['8fb8d0','4fb0e4','1a5a82'],['4d80b3','2f7fae','7fb9dc'],['6b9bc0','3f8fc0','6aa6cc'],
 ['000000','62785f','b9cab6'],['333333','6c8268','a9bca7'],['666666','8fa788','7d937e'],['999999','aac49e','587060'],['734a08','abc79c','4d6855'],['ac39ac','b7d2a8','456050'],['0092da','a4c4b4','4c7072'],['c77400','b9cf9f','4a6451'],['da0092','b7d2a8','456050'],['0c7a0c','7fb56f','5b8a5f'],['bf0000','b9cf9f','4a6451']];
const SOFT={},rgb=h=>[0,2,4].map(k=>parseInt(h.slice(k,k+2),16));
function tintTable(dark){
 if(SOFT[dark])return SOFT[dark];/* en clair, les teintes sont adoucies : les étapes ressortent */const pale=[236,243,228],l=TINTS.map(t=>[rgb(t[0]),dark?rgb(t[2]):rgb(t[1]).map((v,k)=>v*.62+pale[k]*.38)]),o=new Uint8Array(32768*3);
 for(let i=0;i<32768;i++){const r=(i>>10)*255/31,g=(i>>5&31)*255/31,b=(i&31)*255/31;let w=0,R=0,G=0,B=0;
  for(const[a,c]of l){const q=(r-a[0])**2+(g-a[1])**2+(b-a[2])**2+4,k=1/(q*q*q);w+=k;R+=c[0]*k;G+=c[1]*k;B+=c[2]*k}
  o[i*3]=R/w;o[i*3+1]=G/w;o[i*3+2]=B/w}
 return SOFT[dark]=o;
}
function soften(d,dark){const o=tintTable(dark);for(let k=0;k<d.length;k+=4){const i=((d[k]*31/255+.5|0)<<10|(d[k+1]*31/255+.5|0)<<5|(d[k+2]*31/255+.5|0))*3;d[k]=o[i];d[k+1]=o[i+1];d[k+2]=o[i+2]}}
function softTiles(o){
 const dark=darkMap.matches,G=L.GridLayer.extend({createTile(c,done){const e=document.createElement('canvas'),i=new Image();e.width=e.height=256;i.crossOrigin='anonymous';
  i.onload=()=>{const x=e.getContext('2d');x.drawImage(i,0,0,256,256);try{const p=x.getImageData(0,0,256,256);soften(p.data,dark);x.putImageData(p,0,0)}catch{}done(null,e)};
  i.onerror=()=>done(Error('tuile'),e);i.src=`https://tile.openstreetmap.org/${c.z}/${c.x}/${c.y}.png`;return e}});
 /* Safari garde longtemps la mémoire des dessins retirés : on la rend tout de suite */
 return new G(o).on('tileunload',e=>{e.tile.width=e.tile.height=0});
}
darkMap.addEventListener?.('change',()=>{if(map&&T&&!S.open&&onDay()){closeMap();render()}});
