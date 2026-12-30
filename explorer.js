/* Les modèles : une page avec une carte et une petite affiche par ville, et des propositions là où elles servent :
   nouveau voyage, journée vide, ajout d'un step. La page n'a pas d'onglet ; xpFrom retient d'où l'on vient.
   Les modèles viennent de modeles.js : seulement des lieux publics, rien d'un voyage réel. */
ICONS.explore='<path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.700 8.300l-2 5.400-5.400 2 2-5.400z"/>';
let xpMap=null,xpOpen='',xpDay=0,xpSel=0,xpKey='',xpLines=[],xpPins=[],xpStops=[],xpMoved=null,xpHush=0,xpFrom={tab:'jour'};/* xpFrom : écran d'avant, et si besoin le modèle ouvert directement (id), la journée à remplir (date), le formulaire à rouvrir (form) */
const XPINK='#ff5a4e';
/* tous les modèles, ceux de Mapstep puis ceux des utilisateurs, rangés par ville */
MODELES.forEach(m=>m.by='Mapstep');
let xpAll=[...MODELES];
const xpGroups=l=>{const g=[];for(const m of l){const c=g.find(x=>norm(x[0].city)===norm(m.city)&&km(x[0],m)<60||km(x[0],m)<8);c?c.push(m):g.push([m])}return g};
function xpSet(){const now=xpAll[xpSel]?.id,no=pubHidden();/* les plus aimés d'abord ; à égalité, l'ordre de départ */xpAll=xpGroups([...MODELES,...pubs.filter(m=>!no.includes(m.key))].sort((a,b)=>pubCount(b)-pubCount(a))).flat();xpSel=Math.max(0,xpAll.findIndex(m=>m.id===now))}
const xpOf=k=>xpAll.find(m=>m.id===k);
const xpSteps=d=>d.steps.map(([name,cat,lat,lng,time,duration,tip,booking])=>({cat,name,time,lat,lng,duration,...(tip?{tip}:{}),...(booking?{booking}:{})}));
/* la rue suivie entre deux steps ; tout droit quand on prend un transport */
const xpWays=d=>d.chemins.map(([p],i)=>({foot:!!p,pts:p?[d.steps[i].slice(2,4),...unpack({points:p,precision:5}),d.steps[i+1].slice(2,4)]:[d.steps[i].slice(2,4),d.steps[i+1].slice(2,4)]}));
const xpKm=l=>l.reduce((n,d)=>n+d.chemins.reduce((a,c)=>a+c[1],0),0),xpCount=l=>l.reduce((n,d)=>n+d.steps.length,0);
const xpWalk=l=>{const n=xpKm(l);return`${n<10?n.toFixed(1).replace('.',',').replace(',0',''):Math.round(n)} km à pied`};
const xpFacts=m=>`${m.days.length>1?m.days.length+' jours, ':''}${xpCount(m.days)} steps, ${xpWalk(m.days)}`;
/* petit morceau de la vraie carte, cadré sur le tracé : les rues, l'eau et les parcs, puis le chemin par-dessus */
const xpPic=(m,size,day='')=>`<canvas class="xp_mini" data-m="${m.id}" data-d="${day}" data-s="${size}" aria-hidden="true"></canvas>`;
const xpWorld=([lat,lng])=>{const s=Math.sin(lat*Math.PI/180);return[(lng+180)/360,.5-Math.log((1+s)/(1-s))/(4*Math.PI)]};
async function xpMini(e){
 const m=xpOf(e.dataset.m),size=+e.dataset.s,dpr=Math.min(devicePixelRatio||1,3),g=e.getContext('2d'),c=FOND[darkMap.matches?'sombre':'clair'];
 const d=m.days[e.dataset.d||-1]||m.days.reduce((a,b)=>b.steps.length>a.steps.length?b:a),l=xpWays(d).flatMap(w=>w.pts).map(xpWorld),X=l.map(p=>p[0]),Y=l.map(p=>p[1]),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);
 /* k : largeur du monde en points d'écran */
 const small=size<60,k=(size-(small?20:30))/Math.max(x1-x0,y1-y0),ox=(x0+x1)/2*k-size/2,oy=(y0+y1)/2*k-size/2,z=Math.log2(k/256),dz=Math.max(0,Math.min(13,Math.floor(z)-1)),n=2**dz,t=k/n;
 e.width=e.height=size*dpr;const way=()=>{g.setTransform(dpr,0,0,dpr,-ox*dpr,-oy*dpr);g.lineCap=g.lineJoin='round';for(const[w,col]of[[small?6:7,haloColor()],[small?3:4,XPINK]]){g.beginPath();l.forEach(([x,y])=>g.lineTo(x*k,y*k));g.lineWidth=w;g.strokeStyle=col;g.stroke()}
  if(!small)for(const[x,y]of[l[0],l.at(-1)]){g.beginPath();g.arc(x*k,y*k,4,0,7);g.fillStyle='#fff';g.fill();g.lineWidth=2.5;g.stroke()}};
 g.fillStyle=c.land;g.fillRect(0,0,e.width,e.height);way();
 const jobs=[];for(let x=Math.floor(ox/t);x<=(ox+size)/t;x++)for(let y=Math.floor(oy/t);y<=(oy+size)/t;y++)jobs.push(vectorTile(dz,x,y).then(v=>[x,y,v]));
 const tiles=await Promise.all(jobs).catch(()=>null);if(!tiles||!e.isConnected)return;
 for(const[x,y,v]of tiles){g.setTransform(dpr,0,0,dpr,(x*t-ox)*dpr,(y*t-oy)*dpr);drawTile(g,v,small?z:z+.6,t,0,0,1,c)}way();
}
/* les vignettes se dessinent quand elles arrivent à l'écran */
let xpEyes=null;
function xpMinis(){xpEyes??=new IntersectionObserver(l=>l.forEach(o=>{if(!o.isIntersecting)return;xpEyes.unobserve(o.target);xpMini(o.target).catch(()=>{})}),{rootMargin:'120px'});document.querySelectorAll('.xp_mini:not([width])').forEach(e=>xpEyes.observe(e))}
/* nos modèles portent le signe de Mapstep, qu'aucun pseudo ne peut avoir */
const xpBy=m=>m.key?esc(m.by):`<span class="nous_">${ic('step',14)} Mapstep</span>`;
const xpCard=(m,i)=>`<button class="xp_card" data-a="xpopen" data-v="${m.id}" data-i="${i}">${xpPic(m,92)}<span class="xp_txt"><small>${esc(m.city)}, par ${xpBy(m)}</small><b>${esc(m.title)}</b><span>${xpFacts(m)}${pubCount(m)?` <span class="coeurs_">${heart(true,14)}${pubCount(m).toLocaleString('fr-FR')}<span class="sr"> j’aime</span></span>`:''}</span></span></button>`;
function xpRow(s,i){
 const h=hm(s.time);return`<li><button class="xp_step" data-a="xpstep" data-v="${i}"><i>${i+1}</i>${thumb(s)}<span><b>${esc(s.name)}</b><small>Vers ${h}, environ ${esc(s.duration).replace(/ /g,'\u00a0')}</small>${s.tip?`<em>${esc(s.tip)}</em>`:''}${s.booking?`<span class="todo">${ic('ticket',16)} ${esc(s.booking)}</span>`:''}</span></button></li>`;
}
function xpModel(m){
 const d=m.days[xpDay],s=xpSteps(d);
 return`<div class="xp_model"><h1 tabindex="-1">${esc(m.title)}</h1><p class="xp_facts">${esc(m.city)}. ${cap(xpFacts(m))}.</p><div class="xp_sign"><span>Par ${xpBy(m)}</span><span class="xp_aime">${pubHeartBox(m)}</span></div>${m.days.length>1?`<div class="xp_days" role="group" aria-label="Jours du modèle">${m.days.map((x,i)=>`<button data-a="xpday" data-v="${i}" aria-pressed="${i===xpDay}">Jour ${i+1}</button>`).join('')}</div>${m.key?'':`<h2>${esc(d.title)}</h2>`}`:''}<ol class="xp_list">${s.map((x,i)=>xpRow(x,i)).join('')}</ol>${pubTools(m)}</div><div class="xp_use">${xpDate(m)?`<button class="big" data-a="xpadd" data-v="${xpFrom.date}">Ajouter au ${shortDay(xpFrom.date)}</button><button class="plain" data-a="xpuse">Autre jour</button>`:'<button class="big" data-a="xpuse">Utiliser ce modèle</button>'}</div>`;
}
function renderExplorer(){
 const m=xpOf(xpOpen),wide=wideScreen.matches,key=[xpOpen,xpDay,wide].join();if(!m)xpOpen='';
 /* rien n'a changé : la carte et la bande restent où elles sont */
 if(key===xpKey&&$('.xp_'))return;
 if(!$('.xp_')){closeExplorer();V.innerHTML=`<div class="xp_"><div class="xp_map"><div id="xpmap"></div><div class="xp_foot"><small><a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">©&nbsp;OpenMapTiles</a> <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">©&nbsp;OpenStreetMap</a></small><button class="round" data-a="xpfit" aria-label="Tout voir">${ic('full')}</button></div></div><div class="xp_head"></div><div class="xp_pub" hidden></div><div class="xp_side"></div></div>`}
 const fresh=key!==xpKey,was=xpKey.split(',')[0];xpKey=key;
 $('.xp_').classList.toggle('open',!!m);$('.xp_').classList.toggle('seul_',!T);
 $('.xp_head').innerHTML=m?`<button class="xp_back" data-a="xpback">${ic('back',20)} ${xpFrom.id===m.id?'Retour':'Tous les modèles'}</button>`:`<button class="xp_quit" data-a="xpleave" aria-label="Retour">${ic('back',24)}</button><div><h1 tabindex="-1">Modèles</h1><p id="xpwhere" role="status"></p></div>`;
 pubButton();pubLoad();
 const side=$('.xp_side');side.innerHTML=m?xpModel(m):`<div class="xp_strip" role="region" aria-label="Modèles de journées">${xpAll.map(xpCard).join('')}</div>`;side.scrollTop=0;
 photos();if(!m){pubDrawn=pubSig();const s=$('.xp_strip');s.onscroll=xpSlid;s.onpointerdown=()=>xpHush=0;xpMinis()}
 try{xpDraw(m)}catch(e){console.error(e);closeExplorer();xpKey=key;$('#xpmap').innerHTML='<p class="xp_none">La carte n’a pas pu s’afficher. Les modèles sont là quand même.</p>'}
 if(!m){xpMark();/* la souris déjà posée là ne change pas l'affiche choisie */clearTimeout(xpHush);xpHush=setTimeout(()=>xpHush=0,400);requestAnimationFrame(()=>xpShow(false))}
 if(fresh&&(m||was))side.closest('.xp_').querySelector('h1')?.focus({preventScroll:true});
}
function closeExplorer(){xpMap?.remove();xpMap=null;xpLines=[];xpPins=[];xpStops=[];xpKey=''}
/* ---- carte ---- */
function xpNew(){
 if(!window.L)throw Error('Leaflet absent');
 const m=xpMap=L.map('xpmap',{zoomSnap:.25,zoomDelta:1,minZoom:2,maxZoom:18,fadeAnimation:false,zoomControl:false,attributionControl:false});
 if(matchMedia('(pointer:fine)').matches)L.control.zoom({position:'topright',zoomInTitle:'Zoomer',zoomOutTitle:'Dézoomer'}).addTo(m);
 let bad=0,ok=false,g=plainTiles({maxZoom:19}).on('tileload',()=>ok=true).on('tileerror',()=>{if(ok||++bad<3||xpMap!==m)return;bad=-99;setTimeout(()=>{if(xpMap===m){g.remove();g=softTiles({maxZoom:19}).addTo(m)}})}).addTo(m);
 const names=L.layerGroup().addTo(m);let wait=0;
 m.on('zoomend',()=>{if(xpMap===m)xpPlace()});
 m.on('moveend',()=>{clearTimeout(wait);wait=setTimeout(()=>{if(xpMap!==m)return;xpWhere();if(m.getZoom()>=9)areaNames(m,names,[...document.querySelectorAll('.xp_num,.xp_pin,.xp_foot,.xp_head')].map(e=>{const r=e.getBoundingClientRect(),o=m.getContainer().getBoundingClientRect();return[r.left-o.left,r.top-o.top,r.right-o.left,r.bottom-o.top]}),5);else names.clearLayers()},80)});
 let size='';const ro=new ResizeObserver(()=>{if(xpMap!==m)return;m.invalidateSize({animate:false});const z=m.getSize(),n=z.x+'x'+z.y;if(size&&size!==n)xpFit(false);size=n});ro.observe($('#xpmap'));m.on('unload',()=>ro.disconnect());
}
const xpCities=()=>xpGroups(xpAll);
/* place libre autour du tracé : le titre posé en haut, les crédits en bas */
const xpRoom=(m=xpOf(xpOpen))=>{const h=!wideScreen.matches&&getComputedStyle($('.xp_head')).gridRowStart==='1'?$('.xp_head').getBoundingClientRect().bottom:20,z=xpMap.getSize();return m?{paddingTopLeft:[34,Math.min(h+18,z.y*.4)],paddingBottomRight:[wideScreen.matches?50:78,Math.min(60,z.y*.24)]}:{paddingTopLeft:[34,Math.min(h+50,z.y*.45)],paddingBottomRight:[34,20]}};
/* à l'ouverture, la région du voyage ; « Tout voir » montre tous les modèles */
function xpAim(all){if(all)return xpAll;const c=T&&baseOf(curDay()),near=c&&placed(c)?xpAll.filter(m=>km(c,m)<2600):[];return near.length>1?near:MODELES}
function xpFit(move=true,all=false){
 if(!xpMap)return;const m=xpOf(xpOpen),pts=m?m.days[xpDay].steps.map(s=>s.slice(2,4)).concat(xpWays(m.days[xpDay]).flatMap(w=>w.pts)):xpAim(all).map(at),o={...xpRoom(m),maxZoom:m?16.5:10,animate:false};
 if(move&&!lessMotion.matches&&xpMap._loaded)xpMap.flyToBounds(pts,{...o,animate:true,duration:.9});else xpMap.fitBounds(pts,o);
}
function xpDraw(m){
 const first=!xpMap;if(first){xpNew();xpFit(false)}
 [...xpLines,...xpPins.map(p=>p.mark),...xpStops].forEach(l=>l.remove());xpLines=[];xpPins=[];xpStops=[];
 if(!m){
  xpPins=xpCities().map(l=>{const icon=L.divIcon({className:'xp_at',iconSize:[0,0],html:`<u></u><i class="xp_dot"></i><span class="xp_pin">${xpPic(l[0],50)}${l.length>1?`<em>${l.length}</em>`:''}<b>${esc(l[0].city)}</b></span>`}),mark=L.marker(at(l[0]),{icon,title:'',alt:`${l[0].city}, ${l.length>1?l.length+' modèles':'un modèle'}`}).addTo(xpMap);
   mark.on('click',()=>xpCity(l));const e=mark.getElement();e.setAttribute('aria-label',`${l[0].city}, ${l.length>1?l.length+' modèles':'un modèle'}`);return{l,mark}});
  xpMinis();if(!first)xpFit(!!xpMoved);xpMoved=null;xpPlace();return xpWhere();
 }
 const d=m.days[xpDay],tint=XPINK,put=(p,o)=>{const l=L.polyline(p,{interactive:false,lineCap:'round',lineJoin:'round',...o}).addTo(xpMap);xpLines.push(l);return l},ways=xpWays(d);
 ways.forEach(w=>put(w.pts,w.foot?{color:haloColor(),weight:11}:{color:haloColor(),weight:8}));const tops=ways.map(w=>put(w.pts,w.foot?{color:tint,weight:6}:{color:tint,weight:4,dashArray:'1 9'}));
 xpStops=d.steps.map((s,i)=>L.marker(s.slice(2,4),{keyboard:false,icon:L.divIcon({className:'xp_at',iconSize:[0,0],html:`<span class="xp_num">${i+1}</span>`})}).on('click',()=>xpFocus(i,true)).addTo(xpMap));
 const go=()=>{if(xpMap&&xpOpen===m.id)xpRun(tops,ways)};if(first||lessMotion.matches)xpFit(false);else{xpFit();xpMap.once('moveend',go)}
}
/* le tracé se dessine une fois, dans l'ordre de la journée */
function xpRun(tops,ways){
 if(lessMotion.matches)return;let t=0;tops.forEach((l,i)=>{const e=l.getElement();if(!e||!ways[i].foot)return;const n=e.getTotalLength(),ms=Math.max(140,Math.min(420,n*2.2));e.animate?.([{strokeDasharray:n+' '+n,strokeDashoffset:n},{strokeDasharray:n+' '+n,strokeDashoffset:0}],{duration:ms,delay:t,easing:'ease-out',fill:'backwards'});t+=ms*.85});
}
/* deux villes voisines : leurs affiches s'écartent, un trait les relie à leur vraie place */
function xpPlace(){
 if(!xpPins.length)return;const z=xpMap.getSize(),small=z.y<400&&z.x<700,l=xpPins.map(p=>{const q=xpMap.latLngToContainerPoint(p.mark.getLatLng());return{p,q,x:q.x,y:q.y-(small?32:40)}}),W=small?52:64,H=small?56:76,r0=$('#xpmap').getBoundingClientRect(),hd=$('.xp_head').getBoundingClientRect(),hx=wideScreen.matches?0:hd.right-r0.left+W/2+2,hy=hd.bottom-r0.top+(small?22:30),pb=$('.xp_pub'),pr=pb&&!pb.hidden&&!wideScreen.matches?pb.getBoundingClientRect():null;
 for(let n=0;n<120;n++){let moved=false;
  for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){const a=l[i],b=l[j],dx=b.x-a.x,dy=b.y-a.y,ox=W-Math.abs(dx),oy=H-Math.abs(dy);if(ox<=0||oy<=0)continue;moved=true;if(ox<oy){const s=(dx<0?-1:1)*(ox/2+.5);a.x-=s;b.x+=s}else{const s=(dy<0?-1:1)*(oy/2+.5);a.y-=s;b.y+=s}}
  for(const a of l)if(a.q.x>0&&a.q.x<z.x&&a.q.y>0&&a.q.y<z.y){a.x=Math.max(W/2+2,Math.min(z.x-W/2-2,a.x));a.y=Math.max(small?26:34,Math.min(z.y-(small?74:66),a.y));/* jamais sous le titre */if(a.x<hx&&a.y<hy){if(hx-a.x<hy-a.y&&hx<z.x-W/2)a.x=hx;else a.y=hy}if(pr&&a.x>pr.left-r0.left-W/2-2&&a.y<pr.bottom-r0.top+(small?22:30))a.y=pr.bottom-r0.top+(small?22:30)}
  if(!moved)break}
 $('#xpmap').classList.toggle('serre_',small);
 for(const a of l){const e=a.p.mark.getElement(),dx=a.x-a.q.x,dy=a.y-a.q.y,r=Math.hypot(dx,dy);e.querySelector('.xp_pin').style.transform=`translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px)`;const u=e.querySelector('u');u.style.width=r.toFixed(1)+'px';u.style.transform=`rotate(${Math.atan2(dy,dx).toFixed(3)}rad)`}
}
/* « En Europe », ou la ville regardée */
function xpWhere(){
 const e=$('#xpwhere');if(!e||!xpMap)return;const b=xpMap.getBounds(),l=xpCities().filter(c=>b.contains(at(c[0]))),n=l.flat().length,t=n?`${l.length===1?l[0][0].city:l.every(([m])=>m.lat>34&&m.lat<72&&m.lng>-25&&m.lng<45)?'En Europe':'Dans le monde'}, ${n>1?n+' modèles':'un modèle'}`:'Pas encore de modèle ici';if(e.textContent!==t)e.textContent=t;
}
function xpMark(){
 const m=xpAll[xpSel];xpPins.forEach(p=>{const on=p.l.includes(m),e=p.mark.getElement();e?.classList.toggle('sel',on);p.mark.setZIndexOffset(on?1000:0)});
 document.querySelectorAll('.xp_card').forEach((c,i)=>c.classList.toggle('sel',i===xpSel));
}
function xpShow(smooth=true){
 const s=$('.xp_strip'),c=s?.children[xpSel];if(!c)return;smooth=smooth&&!lessMotion.matches;clearTimeout(xpHush);xpHush=setTimeout(()=>xpHush=0,smooth?700:120);const o={behavior:smooth?'smooth':'auto'};
 if(s.scrollWidth>s.clientWidth+2)s.scrollTo({...o,left:c.offsetLeft-(s.clientWidth-c.offsetWidth)/2});else{const p=$('.xp_side'),r=c.getBoundingClientRect(),b=p.getBoundingClientRect(),h=wideScreen.matches?90:0;if(r.top<b.top||r.bottom>b.bottom-h)p.scrollTo({...o,top:p.scrollTop+r.top-b.top-60})}
}
/* la bande glisse sous le doigt : la ville de l'affiche du milieu ressort sur la carte */
function xpSlid(){
 const s=$('.xp_strip');if(!s||xpHush||s.scrollWidth<=s.clientWidth+2)return;const end=s.scrollLeft+s.clientWidth>=s.scrollWidth-3,mid=s.scrollLeft+s.clientWidth/2,l=[...s.children].map(c=>Math.abs(c.offsetLeft+c.offsetWidth/2-mid)),i=s.scrollLeft<3?0:end?l.length-1:l.indexOf(Math.min(...l));
 if(i===xpSel)return;xpSel=i;xpMark();xpSee();
}
const xpSee=()=>{const p=at(xpAll[xpSel]);if(xpMap&&!xpMap.getBounds().pad(-.08).contains(p))xpMap.panTo(p,{animate:!lessMotion.matches})};
/* ville touchée : son affiche se place au milieu de la bande ; touchée encore, on passe à la suivante ou on ouvre */
function xpCity(l){
 const now=xpAll[xpSel],k=l.indexOf(now);if(k>=0&&l.length===1&&xpTapped===l[0].id)return xpActions.xpopen(null,l[0].id);
 const m=k>=0&&xpTapped===now.id?l[(k+1)%l.length]:k>=0?now:l[0];xpTapped=m.id;xpSel=xpAll.indexOf(m);xpMark();xpShow();
}
let xpTapped='';
function xpFocus(i,list){
 const m=xpOf(xpOpen),s=m?.days[xpDay].steps[i];if(!s)return;
 xpStops.forEach((x,k)=>{x.getElement()?.classList.toggle('sel',k===i);x.setZIndexOffset(k===i?1000:0)});
 document.querySelectorAll('.xp_list li').forEach((e,k)=>{e.classList.toggle('sel',k===i);if(list&&k===i)e.scrollIntoView({block:'nearest',behavior:lessMotion.matches?'auto':'smooth'})});
 if(!list)xpMap?.panTo(s.slice(2,4),{animate:!lessMotion.matches});
}
/* ---- mettre un modèle dans un voyage ---- */
/* les heures du modèle servent de repère : on garde celles du départ, des repas et des vraies pauses, le reste se suit avec les trajets du voyage */
function xpForTrip(d){
 let end=0;return xpSteps(d).map((s,i)=>{const t=toMin(s.time),keep=!i||s.cat==='Restaurant'||t-end>60;end=t+(duration(s.duration)||60);return{...s,time:keep?s.time:momentOf(s.time)}});
}
const xpNear=(b,m)=>placed(b)?km(b,m)<40:norm(b.name)===norm(m.city);
/* jours du voyage ouvert où ce modèle a sa place : même ville, ou ville pas encore choisie dans le même pays */
const xpFits=m=>T.days.filter(d=>{const b=baseOf(d);return b?xpNear(b,m):!!m.cc&&T.cc===m.cc});
function xpUse(){
 const m=xpOf(xpOpen);if(!m)return;const l=T?xpFits(m):[],d=m.days[xpDay],many=m.days.length>1;
 const fresh=`<button class="info" data-a="xpnew">${ic('more')}<span><b>Créer un voyage</b><small>${many?`Les ${m.days.length} jours`:'Une journée'} à ${esc(m.city)}, à la date que tu choisis</small></span></button>`;
 if(!l.length)return xpNewTrip();
 sheetWith('Utiliser ce modèle',`<p>${esc(many?`Jour ${xpDay+1} : ${d.title}`:m.title)}</p><h3>Ajouter à « ${esc(T.name)} »</h3><div class="menu_">${l.map(x=>`<button class="info" data-a="xpadd" data-v="${x.date}">${ic('days')}<span><b>${cap(fr(x.date))}</b><small>${x.steps.length?`${cap(few(x.steps.length,'un step déjà prévu','steps déjà prévus'))}`:'Journée libre'}</small></span></button>`).join('')}</div><h3>Ou à part</h3><div class="menu_">${fresh}</div>`);
}
/* place d'un step dans une journée remplie : la première, à partir de son moment, qui ne fait manquer aucune heure fixée */
function xpSlip(d,s){
 const fits_=()=>schedule(d).every((t,i,l)=>!i||t>=l[i-1]);if(!fits_())return insert(d.steps,s);
 insert(d.steps,s);const first=d.steps.indexOf(s);for(let i=first;i<d.steps.length;i++){d.steps.splice(d.steps.indexOf(s),1);d.steps.splice(i,0,s);if(fits_())return}
 d.steps.splice(d.steps.indexOf(s),1);d.steps.splice(first,0,s);
}
function xpAdd(date){
 const m=xpOf(xpOpen),d=T.days.find(x=>x.date===date);if(!m||!d)return;const back=undoAll(),free=!d.steps.length,had=[...d.steps];
 if(!d.city&&!T.city)Object.assign(d,{city:m.city,lat:m.lat,lng:m.lng});
 /* journée déjà remplie : les steps se glissent entre les siens, et un repas déjà prévu à cette heure-là reste seul */
 const eats=had.filter(isMeal).map(h=>norm(momentOf(moment(h)||'12:00'))),all=free?xpForTrip(m.days[xpDay]):xpSteps(m.days[xpDay]).map(s=>({...s,time:momentOf(s.time)})),l=all.filter(s=>!(isMeal(s)&&eats.includes(norm(s.time)))),add_=l.filter(s=>!had.some(h=>norm(h.name)===norm(s.name)||placed(h)&&typeOf(h)===typeOf(s)&&km(h,s)<.04));
 for(const s of add_)free?d.steps.push(s):xpSlip(d,s);
 if(free&&!d.title)d.title=m.key?m.title:m.days[xpDay].title;if(syncs()[id])ensureIds(T);
 S.close();if(!add_.length)return toast('Ces steps sont déjà dans cette journée.');
 save();xpOpen='';sel=date;mapAll=false;edit=false;tab='jour';render();scrollTo(0,0);
 const same=l.length-add_.length;toast(`${cap(few(add_.length,'un step ajouté','steps ajoutés'))}${same?`, ${few(same,'un y était déjà','y étaient déjà')}`:''}${l.length<all.length?'. Ton déjeuner ne change pas':''}.`,back);
}
function xpNewTrip(){
 const m=xpOf(xpOpen);if(!m)return;
 /* dans l'exemple, un voyage à soi demande un compte, comme pour une copie */
 if(accountFirst('dup'))return;
 form('Créer un voyage',[['tname','Nom du voyage',`${m.city} ${add(sim,30).slice(0,4)}`],['start',m.days.length>1?`Premier des ${m.days.length} jours`:'Jour de ce modèle',add(sim,30),'date']],async v=>{
  const start=v.start||add(sim,30),k='v'+Date.now(),l=local();
  l[k]={name:v.tname.trim()||m.city,city:m.city,lat:m.lat,lng:m.lng,currency:m.cur,days:m.days.map((d,i)=>({date:add(start,i),title:m.key?'':d.title,steps:xpForTrip(d)})),checklist:['Papiers d’identité','Billets','Chargeur'],info:[]};
  if(!ls.set('trips',l))return;xpOpen='';tab='jour';await open_(k);if(id===k)toast('Voyage créé. Change ce que tu veux.')},'','Créer le voyage');
}
/* ---- ouvrir la page, et revenir d'où l'on vient ---- */
function xpGo(o={}){
 if(S.open)S.close();{const e=$('#toast');/* un simple avis couvrirait le bouton du bas */if(e?.lastChild.textContent==='OK')e.remove()}xpFrom={tab:tab==='explorer'?xpFrom.tab:tab,...o};xpOpen=o.id||'';xpDay=o.day||0;xpTapped='';xpKey='';
 const b=T&&baseOf(curDay()),i=xpAll.findIndex(m=>o.id?m.id===o.id:b&&xpNear(b,m));xpSel=Math.max(0,i);tab='explorer';edit=false;mapAll=false;render();scrollTo(0,0);
}
function xpLeave(){
 const f=xpFrom;xpOpen='';if(!T){tab='jour';home();return f.form&&newTrip()}
 tab=f.tab||'jour';lastDay='';render();scrollTo(0,0);
}
/* la journée d'où l'on vient, si ce modèle peut y aller */
const xpDate=m=>T&&xpFrom.date&&xpFits(m).some(d=>d.date===xpFrom.date)?xpFrom.date:'';
/* ---- propositions là où elles servent ---- */
/* journées toutes faites pour ce jour : même ville, et pas déjà dans le voyage */
function xpPlans(d){
 const c=baseOf(d);if(!c)return[];const had=T.days.flatMap(x=>x.steps).map(s=>norm(s.name));
 return xpAll.filter(m=>xpNear(c,m)).flatMap(m=>m.days.map((x,i)=>({m,i,x}))).filter(p=>p.x.steps.filter(s=>had.includes(norm(s[0]))).length*2<p.x.steps.length);
}
const readyBox=d=>{pubLoad();const n=xpPlans(d).length;return n?`<button class="wide ideas" data-a="ready" data-n="${n}">${ic('explore',20)} ${n>1?'Des journées toutes faites':'Une journée toute faite'}</button>`:''};
const xpTitle=p=>p.m.days.length<2?p.m.title:p.m.key?`${p.m.title}, jour ${p.i+1}`:p.x.title;
function readySheet(l){
 sheetWith('Journées toutes faites',`<p>À ${esc(baseOf(curDay()).name)}, pour le ${shortDay(sel)}.</p><div class="prets_">${l.slice(0,12).map(p=>`<button class="xp_card" data-a="xpready" data-v="${p.m.id}" data-i="${p.i}">${xpPic(p.m,64,p.i)}<span class="xp_txt"><small>Par ${xpBy(p.m)}</small><b>${esc(xpTitle(p))}</b><span>${xpCount([p.x])} steps, ${xpWalk([p.x])}</span></span></button>`).join('')}</div><button class="plain" data-a="xpall">Voir tous les modèles ${ic('next',18)}</button>`);xpMinis();
}
/* nouveau voyage : la ville choisie, ses modèles viennent sous elle */
const xpOffers=()=>{const i=S.querySelector('[name=city]'),c=S.geo?.city,n=norm((i?.value||'').split(',')[0]);return!i||inCountry()||n.length<3?[]:xpAll.filter(m=>c&&placed(c)?km(c,m)<40:norm(m.city)===n).slice(0,5)};
function xpOffer(){
 const box=S.querySelector('#toutfait');if(!box)return;const l=xpOffers(),k=l.map(m=>m.id).join();if(box.dataset.k===k)return;box.dataset.k=k;const was=S.querySelector('[name=modele]:checked')?.value||'';
 const row=(v,pic,t,s)=>`<label class="pret1_">${pic}<span class="xp_txt"><b>${t}</b><span>${s}</span></span><input type="radio" name="modele" value="${v}" ${v===was?'checked':''}></label>`;
 box.innerHTML=l.length?`<div class="field"><span>Comment commencer ?</span><div class="prets_" role="radiogroup" aria-label="Comment commencer ?">${row('',`<i class="vierge_">${ic('more',24)}</i>`,'Partir de zéro','Je choisis mes steps')}${l.map(m=>row(m.id,xpPic(m,64),esc(m.title),`${xpFacts(m)}, par ${xpBy(m)}`)).join('')}</div></div>`:`<button type="button" class="plain" data-a="xpall">Voir tous les modèles ${ic('next',18)}</button>`;
 if(l.length&&!box.querySelector(':checked'))box.querySelector('[name=modele]').checked=true;xpMinis();
}
function xpOffering(){
 const f=S.querySelector('form'),later=()=>setTimeout(xpOffer);f.addEventListener('input',later);f.addEventListener('click',later);
 /* un modèle plus long que le voyage : la date de retour suit */
 f.addEventListener('change',e=>{const a=f.elements.start,z=f.elements.end,m=xpOf(f.elements.modele?.value);if(m&&a.value&&/modele|start|end/.test(e.target.name)){const n=add(a.value,m.days.length-1);if(z.value<n)z.value=n}});
 xpOffer();pubLoad();
}
/* met le modèle dans les jours tout neufs ; avec un vol le premier jour, il commence le lendemain s'il y a la place */
function xpFill(days,m,fly){
 const k=fly&&days.length>m.days.length?1:0;m.days.forEach((x,i)=>{const d=days[i+k];if(d)Object.assign(d,{title:m.key?'':x.title,steps:xpForTrip(x)})});
}
/* ajouter un step : les lieux des modèles de la ville, les plus repris d'abord ; « Déjeuner à… » n'est pas un lieu */
function xpPlaces(d){
 const c=baseOf(d),l=[];if(c)for(const m of xpAll.filter(m=>xpNear(c,m)))for(const s of m.days.flatMap(xpSteps)){if(isMeal(s)&&/^(dejeuner|diner|brunch|petit dejeuner|repas)\b/.test(norm(s.name)))continue;const old=l.find(x=>sameSpot(x,s));if(old){old.times++;continue}
  l.push({name:s.name,n:s.name,lat:s.lat,lng:s.lng,sort:s.cat,about:s.tip||'',photo:null,times:1,g:{name:s.name},step(){const{time,...o}=s;return{...o,time:'',...(this.photo?.by?{photo:this.photo}:{})}}})}
 return l.sort((a,b)=>b.times-a.times);
}
const xpActions={xpopen:(b,v)=>{xpOpen=v;xpDay=0;xpSel=Math.max(0,xpAll.findIndex(m=>m.id===v));xpTapped='';render()},
 xpback:()=>{if(xpFrom.id===xpOpen)return xpLeave();xpOpen='';xpDay=0;xpMoved=true;xpTapped='';render()},
 xpleave:xpLeave,xpall:()=>xpGo({form:!T}),xpready:(b,v)=>xpGo({id:v,day:+b.dataset.i,date:sel}),ready:()=>{const l=xpPlans(curDay());l.length===1?xpGo({id:l[0].m.id,day:l[0].i,date:sel}):readySheet(l)},
 xpday:(b,v)=>{xpDay=+v;render();$('.xp_days [aria-pressed=true]')?.focus({preventScroll:true})},
 xpstep:(b,v)=>xpFocus(+v),xpfit:()=>xpFit(true,true),xpuse:xpUse,xpadd:(b,v)=>xpAdd(v),xpnew:xpNewTrip};
/* souris : l'affiche survolée dans la liste ressort sur la carte */
V.addEventListener('mouseover',e=>{const c=e.target.closest?.('.xp_card');if(!c||xpHush||!wideScreen.matches||+c.dataset.i===xpSel)return;xpSel=+c.dataset.i;xpMark()});
