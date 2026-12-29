/* « Autour » : les lieux trouvés sont posés sur une carte, et une rangée de cartes glisse de l'un à l'autre.
   La carte reste en place d'une recherche à l'autre : seuls les points changent. */
const NEAR_IC={cafe:'cup',resto:'food',rapide:'food',pub:'beer',voir:'site',parc:'tree',courses:'bag',pharma:'cross',argent:'coin'};
let nearM=null,nearPins=[],nearAt=-1,nearNames=null,nearT=0,nearGo=false,nearWait=0;
const nearTint=k=>TYPES[typeOf({cat:KINDS[k][2],name:''})][1];
function closeNear(){clearTimeout(nearT);clearTimeout(nearWait);nearM?.remove();nearM=nearNames=null;nearPins=[];nearAt=-1}
S.addEventListener('close',()=>{if(!S.open)closeNear()});
function aroundSheet(){
 const a=around,m=a.meal,fresh=!$('#nearmap')||a.drawn!==nearM||!nearM;
 if(fresh){closeNear();
  S.innerHTML=`<div id="nearmap"></div><div class="near"><div class="ntop"><div class="nhead"><button class="round" data-a="close" aria-label="Fermer">${ic('back',24)}</button><h2 tabindex="-1" autofocus>${m?`Pause déjeuner vers ${hm(m.at)}`:a.step?`Autour de «\u00a0${esc(a.step.name)}\u00a0»`:'Autour de moi'}${m?`<small>Près de «\u00a0${esc(m.s.name)}\u00a0»${m.to?`, sur le chemin de «\u00a0${esc(m.to.name)}\u00a0»`:''}</small>`:''}</h2></div>
   <div class="nkinds"><p>Que cherches-tu ?</p><div class="row">${(m?['resto','rapide','courses','cafe']:Object.keys(KINDS)).map(k=>`<button data-a="kind" data-v="${k}" class="chip">${KINDS[k][0]}</button>`).join('')}</div></div><div id="nearbar" class="nbar"></div><button class="chip nhere" data-a="nearhere" hidden>${ic('near',18)} Chercher ici</button></div><small class="ncred"><a target="_blank" rel="noopener" href="https://openfreemap.org">OpenFreeMap</a> © <a target="_blank" rel="noopener" href="https://www.openmaptiles.org">OpenMapTiles</a> © <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">OpenStreetMap</a></small><div id="found" role="status"></div></div>`;
  if(!S.open)S.showModal();S.scrollTop=0;nearMap();a.drawn=nearM}
 $('.near').classList.toggle('ask',!a.kind);
 S.querySelectorAll('.nkinds .chip').forEach(b=>{const on=b.dataset.v===a.kind;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);if(on){const r=b.parentNode;r.scrollTo({left:b.offsetLeft-(r.clientWidth-b.offsetWidth)/2,behavior:fresh||lessMotion.matches?'instant':'smooth'})}});
 setFound(a.html||'');if(fresh&&!a.kind)nearFit();
}
function nearMap(){
 const box=$('#nearmap'),a=around;if(!window.L)return;
 try{const m=nearM=L.map(box,{zoomSnap:.5,fadeAnimation:false,zoomControl:false,attributionControl:false});
  if(matchMedia('(pointer:fine)').matches)L.control.zoom({position:'bottomright',zoomInTitle:'Zoomer',zoomOutTitle:'Dézoomer'}).addTo(m);
  m.setView(at(a),15.5,{animate:false});plainTiles({maxZoom:19}).addTo(m);
  nearNames=L.layerGroup().addTo(m);
  L.marker(at(a),{icon:L.divIcon({className:'npin me',html:a.step?`<i style="--c:var(--ink)">${ic(iconOf(a.step),17)}</i><b>${esc(a.step.name)}</b>`:'<i class="dot_"></i><b>Tu es ici</b>',iconSize:[34,34]}),interactive:false,keyboard:false,zIndexOffset:500}).addTo(m);
  m.on('dragend',()=>{const c=m.getCenter(),b=$('.nhere');if(b&&around.kind)b.hidden=km(around.at||around,c)<.25});
  m.on('moveend',()=>{clearTimeout(nearT);nearT=setTimeout(()=>{if(nearM===m)nearLabels()},80)});
  let was='';const ro=new ResizeObserver(()=>{if(nearM!==m)return;m.invalidateSize({animate:false});const z=m.getSize(),k=z.x+'x'+z.y;if(was&&k!==was)nearFit();was=k});ro.observe(box);m.on('unload',()=>ro.disconnect());
 }catch(e){console.warn(e);nearM=null}
}
/* partie de la carte que rien ne couvre */
function nearRoom(){
 const q=$('#nearmap').getBoundingClientRect(),t=$('.ntop').getBoundingClientRect(),bar=$('.abar'),c=around.kind&&(bar?.offsetParent?$('.ncred'):$('#found')).getBoundingClientRect();
 let top=t.bottom-q.top,low=c&&c.height?c.top-q.top:q.height;if(around.kind==null){const k=$('.nkinds').getBoundingClientRect();top=$('.nhead').getBoundingClientRect().bottom-q.top;low=k.top-q.top}
 if(low-top<110)low=Math.min(q.height,top+110);return{top,low,w:q.width,h:q.height};
}
function nearFit(){
 if(!nearM||!$('#nearmap'))return;const a=around,r=nearRoom(),l=a.kind&&a.list||[],pts=[...(a.at?[]:[at(a)]),...l.map(at)];if(!pts.length)pts.push(at(a.at||a));
 const box=L.latLngBounds(pts),room=[r.w-68,Math.max(40,r.low-r.top-60)],size=k=>nearM.project(box.getSouthEast(),k).subtract(nearM.project(box.getNorthWest(),k)),near=box.getSouthWest().distanceTo(box.getNorthEast())<4000;
 let z=a.kind?16.5:15.5;while(z>(near?14.5:3)&&(size(z).x>room[0]||size(z).y>room[1]))z-=.5;
 /* petit écran : plutôt que des points entassés, on part du plus proche et on fait glisser la carte */
 const all=size(z).y<=room[1]&&size(z).x<=room[0],c=nearM.project(all?box.getCenter():at(l[0]||pts[0]),z);
 nearM.setView(nearM.unproject(c.add([0,r.h/2-(r.top+r.low-8)/2]),z),z,{animate:false});
}
function nearLabels(){
 const r=nearRoom(),mine=[...S.querySelectorAll('.npin')].map(e=>e.getBoundingClientRect()),q=$('#nearmap').getBoundingClientRect();
 areaNames(nearM,nearNames,[[0,0,r.w,r.top],[0,r.low,r.w,r.h],...mine.map(b=>[b.left-q.left,b.top-q.top,b.right-q.left,b.bottom-q.top])],3);
}
/* les points de la recherche en cours ; le premier résultat est choisi d'office */
function nearPaint(){
 nearPins.forEach(p=>p.remove());nearPins=[];nearAt=-1;if(!nearM)return nearPick(0,true);const a=around,k=a.kind;
 nearPins=(a.list||[]).map((x,i)=>{const p=L.marker(at(x),{icon:L.divIcon({className:'npin'+(x.shut?' shut_':''),html:`<i style="--c:${nearTint(k)}">${k==='wc'?'<em>WC</em>':ic(NEAR_IC[k],17)}</i><b>${esc(x.name)}</b>`,iconSize:[34,34]}),riseOnHover:true}).addTo(nearM).on('click',()=>nearPick(i));p.getElement().setAttribute('aria-label',x.name+(x.shut?', fermé':''));return p});
 nearFit();nearPick(0,true);
}
function nearPick(i,quiet_){
 const box=$('#found'),c=box?.querySelector('.ncards');if(!c?.children[i])return;const same=i===nearAt;nearAt=i;
 nearPins.forEach((p,j)=>{p.getElement()?.classList.toggle('sel',j===i);p.setZIndexOffset(j===i?1000:0)});
 [...c.children].forEach((e,j)=>e.classList.toggle('sel',j===i));
 if(nearGo!=='slide'&&!same||quiet_){const e=c.children[i];nearGo=true;c.scrollTo({left:e.offsetLeft-(c.clientWidth-e.offsetWidth)/2,behavior:quiet_||lessMotion.matches?'instant':'smooth'});clearTimeout(nearWait);nearWait=setTimeout(()=>{nearGo=false},quiet_?60:600)}
 if(!quiet_){around.touched=true;nearShow()}
}
/* le lieu choisi reste visible : la carte ne bouge que s'il est caché */
function nearShow(){
 const p=nearPins[nearAt];if(!p||!nearM)return;const r=nearRoom(),side=$('.ajout')?84:50,q=nearM.latLngToContainerPoint(p.getLatLng()),off=(v,lo,hi)=>v<lo?v-lo:v>hi?v-hi:0,dx=off(q.x,side,r.w-side),dy=off(q.y,r.top+30,r.low-66);
 if(dx||dy)nearM.panBy([dx,dy],{animate:!lessMotion.matches,duration:.3});
}
/* glisser les cartes choisit le lieu du milieu */
document.addEventListener('scroll',e=>{const c=e.target;if(!c.classList?.contains('ncards')||nearGo===true)return;clearTimeout(nearWait);nearWait=setTimeout(()=>{if(!c.isConnected)return;const mid=c.scrollLeft+c.clientWidth/2,l=[...c.children].map(x=>Math.abs(x.offsetLeft+x.offsetWidth/2-mid)),i=l.indexOf(Math.min(...l));if(i>=0&&i!==nearAt){nearGo='slide';nearPick(i);nearGo=false}},110)},true);
const nearActions={
 nearmore:()=>{const on=$('#found').classList.toggle('vaste');$('#found').querySelectorAll('[data-a=nearmore]').forEach(b=>{b.textContent=on?'Réduire':'Détails';b.setAttribute('aria-expanded',on)});nearShow()},
 nearhere:()=>{const c=nearM.getCenter();around.at={lat:c.lat,lng:c.lng};$('.nhere').hidden=true;look(around.kind)}
};
