/* Onglet Carte. Utilise T, V, colors, esc, toast, save, render… définis dans app.js. */
const darkMap=matchMedia('(prefers-color-scheme:dark)'),wayColor=()=>darkMap.matches?'#b9c3ff':'#2b3a8c',haloColor=()=>darkMap.matches?'#14162b':'#fff',homeColor=()=>darkMap.matches?'#a9adc9':'#1b1f3b';
let map=null,drawLegs=()=>{},mapAll=false,placing=null,pins={},fit=()=>{},meLayer=null;
const placed=x=>x.lat!=null&&x.lng!=null&&Number.isFinite(+x.lat)&&Number.isFinite(+x.lng);
const at=x=>[+x.lat,+x.lng];
/* écarte les points très éloignés (aéroport de départ…) pour ne pas dézoomer sur un continent */
function nearby(l){
 if(l.length<3)return l.length<2||km(l[0],l[1])<100?l:[l[1]];
 const mid=k=>l.map(x=>+x[k]).sort((a,b)=>a-b)[l.length>>1],c={lat:mid('lat'),lng:mid('lng')};
 const r=l.filter(x=>km(c,x)<100);return r.length?r:l;
}
function closeMap(){map?.remove();map=null;pins={};meLayer=null;fit=()=>{};drawLegs=()=>{}}
const pinOf=d=>(n,c,s)=>`<span class="pin" style="--c:${!mapAll&&n<=pastCount(d)&&d.date===sim?'#6d7290':TYPES[typeOf(s)][1]}">${n}</span>`;
function notice(html){const n=$('#mapnote');if(n){n.innerHTML=html;n.hidden=!html}}

const nextOnMap=d=>{const i=mapAll?-1:nextIndex(d);return i<0?'':`<h1 class="${sized(d.steps[i].name)}">${esc(d.steps[i].name)}</h1><p class="leave">${leaveText(d,i)}</p>${goLink(d,i)}`};
function renderMap(d,chips){
 const groups=(mapAll?T.days:[d]).map(day=>({day,c:mapAll?colors[T.days.indexOf(day)%5]:wayColor(),di:T.days.indexOf(day)})),pin=pinOf(d);
 const lost=groups.flatMap(g=>g.day.steps).filter(x=>!placed(x)).length;
 V.innerHTML=`<div class="mapview"><div class="mapbox">${chips}<div id="map"></div><div id="mapnote" role="status" hidden></div><div class="mapbtns"><button class="round" data-a="me" aria-label="Ma position">${ic('me')}</button><button class="round" data-a="fit" aria-label="Tout voir">${ic('map')}</button><button class="round" data-a="mapfull" aria-label="Agrandir la carte">${ic('full')}</button></div></div>
 <div class="mappanel">${nextOnMap(d)}<h2 class="title">${mapAll?'Tout le voyage':fr(d.date)}</h2>${!mapAll&&d.title?`<p class="sub">${esc(d.title)}</p>`:''}${mapAll?'':cityLine(d)}<div class="two"><button data-a="aroundme">${ic('near',20)} Autour de moi</button>${mapAll||d.steps.length<2?'':`<button data-a="organize">${ic('sort',20)} Organiser</button>`}</div>
 ${mapAll?'':`<p class="sub" id="total"></p>`}${legend(groups.flatMap(g=>g.day.steps))}
 ${lost?`<p><small>${lost} étape${lost>1?'s':''} sans position. Touche « Placer », puis l’endroit voulu sur la carte.</small></p>`:''}
 ${groups.map(({day,c,di})=>(mapAll?`<h2><i class="dayline" style="background:${c}"></i>${fr(day.date).replace(/^./,c=>c.toUpperCase())}</h2>`:'')+(mapAll?'':(bedFirst(day)?'':startRow(day))+(day.steps[0]?hop(prior(day,0),day.steps[0]):''))+(day.steps.map((x,i)=>`<div class="item"><button class="place${placed(x)?'':' lost'}" data-a="focus" data-v="${di}-${i}">${timeCol(day,i,!mapAll)}${pin(i+1,c,x)}<span><b>${esc(x.name)}</b><small ${mapAll?'':`data-sub="${i}"`}>${esc(subText(day,x))}</small></span>${placed(x)?'':'<em>Placer</em>'}</button>${mapAll||day.steps.length<2?'':`<button class="grip" data-h="${i}" aria-label="Glisser pour déplacer ${esc(x.name)}">⠿</button>`}</div>${mapAll?'':hop(x,day.steps[i+1]||{})}`).join('')||`<p>Journée libre pour l’instant.</p>${mapAll?'':ideaBox()}`)+(mapAll?'':returnRow(day))).join('')}${credits()}</div></div>`;
 try{drawMap(groups,pin)}
 catch(e){console.error(e);closeMap();notice('La carte n’a pas pu s’afficher. <button data-a="mapretry">Réessayer</button>')}
}

function drawMap(groups,pin,mini=false){
 if(!window.L)throw Error('Leaflet absent');
 const everywhere=T.days.flatMap(x=>x.steps).filter(placed),back=!mapAll&&groups.length===1?homeOf(groups[0].day):null,beds=[...groups.map(g=>origin(g.day)),back&&!back.listed&&!groups[0].day.steps.some(x=>placed(x)&&near5(x)===near5(back.to))?back.to:null].filter(Boolean),shown=[...beds,...groups.flatMap(g=>g.day.steps).filter(placed)];
 /* voyage de ville en ville : « Tout » montre toutes les villes, sans les gares et aéroports de départ */
 const towns=mapAll?T.days.filter(x=>x.city&&placed(x)):[],target=towns.length?[...towns,...shown.filter(x=>x.cat!=='Transport')]:nearby(shown.length?shown:placed(baseOf(groups[0].day)||{})&&groups[0].day.city?[]:everywhere);
 const m=map=L.map('map',{fadeAnimation:false,zoomControl:false,...(mini?{dragging:false,touchZoom:false,doubleClickZoom:false,scrollWheelZoom:false,boxZoom:false,keyboard:false}:{})});
 m.attributionControl.setPrefix(false);
 if(!mini)L.control.zoom({position:'topleft',zoomInTitle:'Zoomer',zoomOutTitle:'Dézoomer'}).addTo(m);
 /* l'hôtel n'est dans le premier cadrage que s'il ne tasse pas les étapes ; « Tout voir » le montre toujours */
 const wide=l=>l.length>1?Math.max(...l.map(a=>km(a,l[0]))):0,main=nearby(groups.flatMap(g=>g.day.steps).filter(placed)),first=main.length>2&&wide(target)>wide(main)*1.5?main:target;
 fit=(l=target)=>{if(l.length)m.fitBounds(l.map(at),{...(mini?{padding:[32,32]}:{paddingTopLeft:[28,72],paddingBottomRight:[76,40]}),maxZoom:15,animate:false});else m.setView(...(()=>{const b=!mapAll&&baseOf(groups[0].day);return b&&placed(b)?[at(b),12]:placed(T)?[at(T),T.country?5:12]:[[48.85,2.35],4]})())};
 fit(first);
 if(!target.length&&!placed(baseOf(groups[0].day)||T))pointOf(groups[0].day).then(c=>{if(c&&map===m)fit()}).catch(()=>{});

 /* crossOrigin : le cache hors ligne ne garde ainsi que les tuiles réellement valides */
 let ok=false,bad=0,failed=false;
 softTiles({attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',maxZoom:19})
  .on('tileload',()=>{ok=true;if(failed&&map===m&&!placing){failed=false;notice('')}})
  .on('tileerror',()=>{if(ok||failed||++bad<3||map!==m||placing)return;failed=true;notice('Fond de carte injoignable. Tes étapes restent affichées. <button data-a="mapretry">Réessayer</button>')}).addTo(m);

 if(!shown.length&&everywhere.length&&target.length&&!towns.length){
  everywhere.forEach(x=>L.circleMarker(at(x),{radius:6,color:'#fff',weight:2,fillColor:'#7d849c',fillOpacity:1}).bindTooltip(esc(x.name)).addTo(m));
  notice('Aucune étape de ce jour n’est placée. Les points gris sont les autres jours.');
 }
 /* rues réelles à pied quand elles sont connues, lignes de transport à leur couleur, sinon pointillés */
 const legs=L.layerGroup().addTo(m);
 drawLegs=()=>{if(map!==m)return;legs.clearLayers();for(const{day,c}of groups){const l=nearby([origin(day),...day.steps].filter(x=>x&&placed(x)));l.slice(1).forEach((b,i)=>{const a=l[i],x=leg(a,b),g=x?.geo;
  if(x?.legs?.every(y=>y.way?.length>1)){for(const y of x.legs){const foot=y.mode==='walking';if(!foot)L.polyline(y.way,{color:haloColor(),weight:9,opacity:.85,interactive:false}).addTo(legs);L.polyline(y.way,foot?{color:c,weight:4,dashArray:'1 8',interactive:false}:{color:lineColor(y),weight:5}).addTo(legs)}return}
  const way=g?[at(a),...g,at(b)]:[at(a),at(b)];
  L.polyline(way,{color:haloColor(),weight:8,opacity:.75,interactive:false}).addTo(legs);L.polyline(way,{color:c,weight:4,dashArray:g?null:'2 9',interactive:false}).addTo(legs)});
  /* retour à l'hôtel : même tracé, en tirets et plus léger */
  const w=!mapAll&&homeOf(day);if(!w||w.listed)continue;const x=w.leg,line=(p,color)=>L.polyline(p,{color,weight:4,opacity:.8,dashArray:'9 8',interactive:false,className:'homeway'}).addTo(legs);
  if(x.legs?.every(y=>y.way?.length>1))for(const y of x.legs)line(y.way,y.mode==='walking'?homeColor():lineColor(y));else line([at(w.from),...(x.geo||[]),at(w.to)],homeColor())}};
 drawLegs();
 if(towns.length){const l=towns.filter((x,i)=>!i||x.city!==towns[i-1].city);if(l.length>1)L.polyline(l.map(at),{color:homeColor(),weight:3,opacity:.55,dashArray:'2 8',interactive:false}).addTo(m);l.forEach(x=>L.marker(at(x),{interactive:false,icon:L.divIcon({className:'town',html:`<b>${esc(x.city)}</b>`,iconSize:[0,0]})}).addTo(m))}
 for(const h of new Map(beds.map(x=>[near5(x),x])).values())L.marker(at(h),{title:h.name,icon:L.divIcon({className:'bedbox',html:`<span class="pin bed">${ic('bed',20)}</span>`,iconSize:[36,36],iconAnchor:[18,18]})}).bindPopup(()=>{const w=!mapAll&&homeOf(groups[0].day);return`<b>${esc(h.name)}</b>${w&&near5(w.to)===near5(h)?returnRow(groups[0].day):'<small>Départ de la journée</small>'}`},{minWidth:230,maxWidth:280}).addTo(m);
 for(const{day,c,di}of groups){
  day.steps.forEach((x,i)=>{if(!placed(x))return;const k=di+'-'+i;
   pins[k]=L.marker(at(x),{title:x.name,icon:L.divIcon({className:'pinbox',html:pin(i+1,c,x),iconSize:[36,36],iconAnchor:[18,18],popupAnchor:[0,-16]})})
    .bindPopup(`<b>${esc(x.name)}</b>${x.time?`<small>${esc(x.time)}</small>`:''}<div class="row"><a class="btn" target="_blank" rel="noopener" href="${goto_(x,GMODE[leg(before_(day,i),x)?.mode]||'transit')}">Y aller</a><button data-a="mapstep" data-v="${k}">Fiche</button><button data-a="place" data-v="${k}">Replacer</button></div>`,{minWidth:230,maxWidth:280}).addTo(m)});
 }
 m.on('click',e=>{if(!placing)return;const{s}=placing,before=structuredClone(T.days);placing=null;
  const p=e.latlng.wrap();s.lat=+p.lat.toFixed(5);s.lng=+p.lng.toFixed(5);save();render();toast(`« ${s.name} » est sur la carte.`,before)});
 m.on('locationfound',e=>{meLayer?.remove();meLayer=L.layerGroup([L.circle(e.latlng,{radius:e.accuracy,weight:1,color:'#1a73e8',fillOpacity:.12,interactive:false}),L.circleMarker(e.latlng,{radius:9,color:'#fff',weight:3,fillColor:'#1a73e8',fillOpacity:1}).bindTooltip('Tu es ici')]).addTo(m);m.setView(e.latlng,15)});
 m.on('locationerror',()=>toast('Position indisponible. Vérifie l’autorisation de localisation.'));
 /* rotation de l'iPad, plein écran, barre de Safari : la carte suit sa taille réelle */
 const ro=new ResizeObserver(()=>{if(map===m)m.invalidateSize({animate:false})});ro.observe($('#map'));m.on('unload',()=>ro.disconnect());
}

const stepAt=v=>{const[a,b]=v.split('-').map(Number);return{d:T.days[a],i:b,s:T.days[a]?.steps[b]}};
const showMap=()=>{if(!$('.mapbox').classList.contains('full'))scrollTo({top:0,behavior:'smooth'})};
const mapActions={
 fit:()=>fit(),
 me:()=>map?.locate({enableHighAccuracy:true,timeout:15000}),
 mapall:()=>{mapAll=true;placing=null;render()},
 mapretry:()=>window.L?render():location.reload(),
 mapfull:b=>{const on=$('.mapbox').classList.toggle('full');b.setAttribute('aria-label',on?'Réduire la carte':'Agrandir la carte');b.innerHTML=on?'✕':ic('full')},
 mapstep:(b,v)=>{const{d,i}=stepAt(v);sel=d.date;sheet(d,i)},
 focus:(b,v)=>{const p=pins[v];if(!p)return mapActions.place(b,v);showMap();map.setView(p.getLatLng(),16,{animate:false});p.openPopup()},
 place:(b,v)=>{if(!map)return;placing=stepAt(v);map.closePopup();showMap();notice(`Touche la carte à l’endroit de « ${esc(placing.s.name)} ». <button data-a="placeoff">Annuler</button>`)},
 placeoff:()=>{placing=null;notice('');syncAll()}
};

/* fond de carte adouci : chaque tuile OpenStreetMap est recolorée dans l'app, sans filtre CSS (Safari iPad peut alors ne plus rien dessiner) */
const SOFT={};
function toneOf(dark){
 if(SOFT[dark])return SOFT[dark];const l=new Uint8ClampedArray(256*3);
 for(let v=0;v<256;v++){const k=dark?(255-v)/255:0;l[v*3]=dark?27+k*185:255-(255-v)*.72;l[v*3+1]=dark?30+k*186:255-(255-v)*.72;l[v*3+2]=dark?54+k*176:255-(255-v)*.66}
 return SOFT[dark]=l;
}
function soften(d,dark){
 const tone=toneOf(dark),W=dark?[20,42,68]:[205,222,236];
 for(let k=0;k<d.length;k+=4){const r=d[k],g=d[k+1],b=d[k+2];
  /* l'eau d'OpenStreetMap (170,211,223) garde une teinte bleue ; le reste devient presque gris */
  if(Math.abs(r-170)<14&&Math.abs(g-211)<12&&Math.abs(b-223)<12){d[k]=W[0];d[k+1]=W[1];d[k+2]=W[2];continue}
  const y=(r*77+g*150+b*29)>>8;for(let j=0;j<3;j++){const q=dark?0:(d[k+j]-y)*.22;d[k+j]=tone[y*3+j]+q}}
}
function softTiles(o){
 const dark=darkMap.matches,G=L.GridLayer.extend({createTile(c,done){const e=document.createElement('canvas'),i=new Image();e.width=e.height=256;i.crossOrigin='anonymous';
  i.onload=()=>{const x=e.getContext('2d');x.drawImage(i,0,0,256,256);try{const p=x.getImageData(0,0,256,256);soften(p.data,dark);x.putImageData(p,0,0)}catch{}done(null,e)};
  i.onerror=()=>done(Error('tuile'),e);i.src=`https://tile.openstreetmap.org/${c.z}/${c.x}/${c.y}.png`;return e}});
 /* Safari garde longtemps la mémoire des dessins retirés : on la rend tout de suite */
 return new G(o).on('tileunload',e=>{e.tile.width=e.tile.height=0});
}
darkMap.addEventListener?.('change',()=>{if(map&&T&&!S.open&&(tab==='carte'||tab==='jour'))render()});
