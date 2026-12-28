/* Carte de l'écran « Jour ». Utilise T, V, colors, esc, toast, save, render… définis dans app.js.
   La carte reste en place d'un affichage à l'autre : seuls les tracés et les points sont redessinés. */
const darkMap=matchMedia('(prefers-color-scheme:dark)'),wayColor=()=>darkMap.matches?'#f3f7ef':'#1b2a1c',haloColor=()=>darkMap.matches?'#14211a':'#fff',homeColor=()=>darkMap.matches?'#b9c9ba':'#4c5a4d';
let map=null,drawLegs=()=>{},mapAll=false,placing=null,pins={},fit=()=>{},meLayer=null,over=null,mapKey='';
const placed=x=>x.lat!=null&&x.lng!=null&&Number.isFinite(+x.lat)&&Number.isFinite(+x.lng);
const at=x=>[+x.lat,+x.lng];
/* écarte les points très éloignés (aéroport de départ…) pour ne pas dézoomer sur un continent */
function nearby(l){
 if(l.length<3)return l.length<2||km(l[0],l[1])<100?l:[l[1]];
 const mid=k=>l.map(x=>+x[k]).sort((a,b)=>a-b)[l.length>>1],c={lat:mid('lat'),lng:mid('lng')};
 const r=l.filter(x=>km(c,x)<100);return r.length?r:l;
}
function closeMap(){map?.remove();map=null;pins={};meLayer=over=null;mapKey='';fit=()=>{};drawLegs=()=>{}}
const NO_TILES='Fond de carte injoignable. Tes étapes restent affichées. <button data-a="mapretry">Réessayer</button>';
let noted='',noTiles=false;
function notice(html){noted=html;const n=$('#mapnote');if(n){n.innerHTML=html;n.hidden=!html}}
/* place laissée libre par les panneaux posés sur la carte */
function room(){
 const p=$('.panel')?.getBoundingClientRect(),t=$('.topbar')?.getBoundingClientRect(),r=$('.rail')?.getBoundingClientRect(),h=innerHeight,up=tab==='prog'&&!wideScreen.matches,top=(t?.bottom||60)+(up?18:30);
 if(!p)return{padding:[40,40]};
 if(wideScreen.matches)return{paddingTopLeft:[p.right+60,top],paddingBottomRight:[110,(r?.height?h-r.top:20)+36]};
 return{paddingTopLeft:[44,top],paddingBottomRight:[64,Math.max(40,Math.min(h-p.top+(up?26:60),h-top-70))]};
}
function newMap(){
 if(!window.L)throw Error('Leaflet absent');
 const m=map=L.map('map',{fadeAnimation:false,zoomControl:false,attributionControl:false});
 if(matchMedia('(pointer:fine)').matches)L.control.zoom({position:'topright',zoomInTitle:'Zoomer',zoomOutTitle:'Dézoomer'}).addTo(m);
 /* crossOrigin : le cache hors ligne ne garde ainsi que les tuiles réellement valides */
 let ok=false,bad=0;noTiles=false;
 softTiles({maxZoom:19})
  .on('tileload',()=>{ok=true;if(noTiles&&map===m&&!placing){noTiles=false;notice('')}})
  .on('tileerror',()=>{if(ok||noTiles||++bad<3||map!==m||placing)return;noTiles=true;notice(NO_TILES)}).addTo(m);
 m.on('click',e=>{if(!placing)return;const{s}=placing,before=structuredClone(T.days);placing=null;
  const p=e.latlng.wrap();s.lat=+p.lat.toFixed(5);s.lng=+p.lng.toFixed(5);save();render();toast(`« ${s.name} » est sur la carte.`,before)});
 m.on('locationfound',e=>{meLayer?.remove();meLayer=L.layerGroup([L.circle(e.latlng,{radius:e.accuracy,weight:0,color:'#2f7bff',fillOpacity:.2,interactive:false}),L.circleMarker(e.latlng,{radius:9,color:'#fff',weight:3,fillColor:'#2f7bff',fillOpacity:1}).bindTooltip('Tu es ici')]).addTo(m);m.fitBounds([e.latlng,e.latlng],{...room(),maxZoom:15,animate:false})});
 m.on('locationerror',()=>toast('Position indisponible. Vérifie l’autorisation de localisation.'));
 m.on('zoomend',placeNames);
 /* rotation de l'iPad, barre de Safari : la carte suit sa taille réelle, et se recadre quand la largeur change */
 let wide=0;const ro=new ResizeObserver(()=>{if(map!==m)return;m.invalidateSize({animate:false});const w=m.getSize().x;if(wide&&w!==wide)fit();wide=w});ro.observe($('#map'));m.on('unload',()=>ro.disconnect());
 return m;
}
/* nom court à côté d'un point */
const shortName=n=>{const x=String(n).split(/\s*[:(,;]\s*|\s+[-–]\s+/)[0]||String(n);if(x.length<=22)return x;const c=x.slice(0,22).replace(/\s+\S*$/,'');return c+'…'};
let pen=null;const textWidth=t=>{pen??=document.createElement('canvas').getContext('2d');pen.font="700 14px Gabarito,system-ui,sans-serif";return pen.measureText(t).width+4};
/* chaque nom prend le premier côté libre ; s'il n'y a de place nulle part, il ne s'affiche pas */
function placeNames(){
 if(!map||!$('.pinbox .lab'))return;const boxes=[],W=map.getSize().x,hit=b=>b[0]<4||b[2]>W-4||boxes.some(o=>b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]);
 const l=Object.values(pins).map(p=>({e:p.getElement(),q:map.latLngToContainerPoint(p.getLatLng())})).filter(x=>x.e).map(x=>({...x,cur:!!x.e.querySelector('.cur'),lab:x.e.querySelector('.lab')})).sort((a,b)=>b.cur-a.cur);
 for(const{q,cur}of l){const r=cur?20:10;boxes.push([q.x-r,q.y-r,q.x+r,q.y+r])}
 for(const{q,cur,lab}of l){if(!lab)continue;const r=(cur?20:10)+7,w=textWidth(lab.textContent),h=20;
  const sides={r:[q.x+r,q.y-h/2,q.x+r+w,q.y+h/2],t:[q.x-w/2,q.y-r-h,q.x+w/2,q.y-r],b:[q.x-w/2,q.y+r,q.x+w/2,q.y+r+h],l:[q.x-r-w,q.y-h/2,q.x-r,q.y+h/2]};
  const k=Object.keys(sides).find(k=>!hit(sides[k]));lab.className='lab '+(k?'at-'+k:'none');if(k)boxes.push(sides[k])}
}
const pinIcon=(x,c,cur,gone)=>L.divIcon({className:'pinbox',html:`<span class="pin ${typeOf(x)}${cur?' cur':''}${gone?' past':''}" ${c?`style="--c:${c}"`:''}>${cur?ic(stepIcon(x),20):''}</span>${mapAll?'':`<b class="lab">${esc(shortName(x.name))}</b>`}`,iconSize:[44,44],iconAnchor:[22,22],popupAnchor:[0,-14]});
/* point mis en avant : la prochaine étape, ou celle que montre le ruban */
let bright=-1;
function brighten(d,k){
 if(!map||mapAll||k===bright)return;const di=T.days.indexOf(d);for(const i of[bright,k]){const p=pins[di+'-'+i],x=d.steps[i];if(p&&x)p.setIcon(pinIcon(x,'',i===k,i<pastCount(d)&&d.date===sim)).setZIndexOffset(i===k?900:0)}bright=k;placeNames();
}

function drawMap(d,cur=-1){
 const groups=(mapAll?T.days:[d]).map(day=>({day,c:mapAll?colors[T.days.indexOf(day)%5]:wayColor(),di:T.days.indexOf(day)}));
 if(map&&!map.getContainer().isConnected)closeMap();
 const m=map||newMap();over?.remove();over=L.layerGroup();pins={};bright=cur;
 const everywhere=T.days.flatMap(x=>x.steps).filter(placed),back=!mapAll?homeOf(d):null,beds=[...groups.map(g=>origin(g.day)),back&&!back.listed&&!d.steps.some(x=>placed(x)&&near5(x)===near5(back.to))?back.to:null].filter(Boolean),shown=[...beds,...groups.flatMap(g=>g.day.steps).filter(placed)];
 /* voyage de ville en ville : « Tout » montre toutes les villes, sans les gares et aéroports de départ */
 const towns=mapAll?T.days.filter(x=>x.city&&placed(x)):[],target=towns.length?[...towns,...shown.filter(x=>x.cat!=='Transport')]:nearby(shown.length?shown:placed(baseOf(d)||{})&&d.city?[]:everywhere);
 /* l'hôtel n'est dans le premier cadrage que s'il ne tasse pas les étapes ; « Tout voir » le montre toujours */
 const wide=l=>l.length>1?Math.max(...l.map(a=>km(a,l[0]))):0,main=nearby(groups.flatMap(g=>g.day.steps).filter(placed)),first=main.length>2&&wide(target)>wide(main)*1.5?main:target;
 fit=(l=target)=>{if(l.length)m.fitBounds(l.map(at),{...room(),maxZoom:16,animate:false});else m.setView(...(()=>{const b=!mapAll&&baseOf(d);return b&&placed(b)?[at(b),12]:placed(T)?[at(T),T.country?5:12]:[[48.85,2.35],4]})(),{animate:false})};
 /* même jour, mêmes lieux : la carte garde la vue choisie par la personne */
 const key=[id,mapAll||d.date,tab==='prog'&&!wideScreen.matches,...target.map(near5),T.lat,d.city].join();if(key!==mapKey){mapKey=key;fit(first)}
 if(!target.length&&!placed(baseOf(d)||T))pointOf(d).then(c=>{if(c&&map===m)fit()}).catch(()=>{});
 over.addTo(m);

 if(!shown.length&&everywhere.length&&target.length&&!towns.length){
  everywhere.forEach(x=>L.circleMarker(at(x),{radius:6,color:'#fff',weight:2,fillColor:'#7f8f80',fillOpacity:1}).bindTooltip(esc(x.name)).addTo(over));
  if(!noTiles&&!placing)notice('Aucune étape de ce jour n’est placée. Les points gris sont les autres jours.');
 }
 /* rues réelles à pied quand elles sont connues, lignes de transport à leur couleur, sinon pointillés */
 const legs=L.layerGroup().addTo(over);
 drawLegs=()=>{if(map!==m)return;legs.clearLayers();for(const{day,c}of groups){const l=nearby([origin(day),...day.steps].filter(x=>x&&placed(x)));l.slice(1).forEach((b,i)=>{const a=l[i],x=leg(a,b),g=x?.geo;
  if(x?.legs?.every(y=>y.way?.length>1)){for(const y of x.legs){const foot=y.mode==='walking';if(!foot)L.polyline(y.way,{color:haloColor(),weight:11,opacity:.95,interactive:false}).addTo(legs);L.polyline(y.way,foot?{color:c,weight:5,dashArray:'1 9',interactive:false}:{color:lineColor(y),weight:6}).addTo(legs)}return}
  const way=g?[at(a),...g,at(b)]:[at(a),at(b)];
  L.polyline(way,{color:haloColor(),weight:10,opacity:g?.95:.7,interactive:false}).addTo(legs);L.polyline(way,{color:c,weight:5,dashArray:g?null:'2 10',interactive:false}).addTo(legs)});
  /* retour à l'hôtel : même tracé, en tirets et plus léger */
  const w=!mapAll&&homeOf(day);if(!w||w.listed)continue;const x=w.leg,line=(p,color)=>L.polyline(p,{color,weight:4,opacity:.8,dashArray:'9 9',interactive:false,className:'homeway'}).addTo(legs);
  if(x.legs?.every(y=>y.way?.length>1))for(const y of x.legs)line(y.way,y.mode==='walking'?homeColor():lineColor(y));else line([at(w.from),...(x.geo||[]),at(w.to)],homeColor())}};
 drawLegs();
 if(towns.length){const l=towns.filter((x,i)=>!i||x.city!==towns[i-1].city);if(l.length>1)L.polyline(l.map(at),{color:homeColor(),weight:3,opacity:.55,dashArray:'2 8',interactive:false}).addTo(over);l.forEach(x=>L.marker(at(x),{interactive:false,icon:L.divIcon({className:'town',html:`<b>${esc(x.city)}</b>`,iconSize:[0,0]})}).addTo(over))}
 const pop={minWidth:230,maxWidth:280,autoPanPaddingTopLeft:room().paddingTopLeft,autoPanPaddingBottomRight:room().paddingBottomRight};
 for(const h of new Map(beds.map(x=>[near5(x),x])).values())L.marker(at(h),{title:h.name,icon:L.divIcon({className:'bedbox',html:`<span class="pin bed">${ic('bed',18)}</span>`,iconSize:[36,36],iconAnchor:[18,18]})}).bindPopup(()=>{const w=!mapAll&&homeOf(d);return`<b>${esc(h.name)}</b>${w&&near5(w.to)===near5(h)?returnRow(d):'<small>Départ de la journée</small>'}`},pop).addTo(over);
 for(const{day,c,di}of groups)day.steps.forEach((x,i)=>{if(!placed(x))return;const k=di+'-'+i;
  pins[k]=L.marker(at(x),{title:x.name,zIndexOffset:!mapAll&&i===cur?900:0,icon:pinIcon(x,mapAll?c:'',!mapAll&&i===cur,!mapAll&&day.date===sim&&i<pastCount(day))})
   .bindPopup(`<b>${esc(x.name)}</b>${x.time?`<small>${esc(x.time)}</small>`:''}<div class="row"><a class="btn" target="_blank" rel="noopener" href="${goto_(x,GMODE[leg(before_(day,i),x)?.mode]||'transit')}">Y aller</a><button data-a="mapstep" data-v="${k}">Fiche</button><button data-a="place" data-v="${k}">Replacer</button></div>`,pop).addTo(over)});
 placeNames();
}

const stepAt=v=>{const[a,b]=v.split('-').map(Number);return{d:T.days[a],i:b,s:T.days[a]?.steps[b]}};
const mapActions={
 fit:()=>fit(),
 me:()=>map?.locate({enableHighAccuracy:true,timeout:15000}),
 mapall:()=>{mapAll=true;edit=false;tab='jour';render()},
 mapretry:()=>{if(!window.L)return location.reload();closeMap();render()},
 mapstep:(b,v)=>{const{d,i}=stepAt(v);sel=d.date;sheet(d,i)},
 /* le panneau s'abaisse pour laisser voir la carte ; toucher un endroit y pose l'étape */
 place:(b,v)=>{const p=stepAt(v);if(!p.s)return;if(S.open)S.close();if(tab!=='jour'){tab='jour';edit=false;render()}if(!map)return;placing=p;map.closePopup();notice(`Touche la carte à l’endroit de « ${esc(p.s.name)} ». <button data-a="placeoff">Annuler</button>`)},
 placeoff:()=>{placing=null;notice('');syncAll()}
};

/* fond de carte aux couleurs de Mapstep : chaque tuile OpenStreetMap est recolorée dans l'app, sans filtre CSS (Safari iPad peut alors ne plus rien dessiner).
   Couleurs d'OpenStreetMap, puis la nôtre en clair et en sombre ; les teintes intermédiaires sont mélangées. */
const TINTS=[
 ['f2efe9','d3ecc0','22382b'],['e0dfdf','cfe9bb','24392d'],['d9d0c9','c3e0ae','2b4435'],['c4b6ab','b3d39c','34503f'],['eeeeee','dcefcd','263d30'],['f2dad9','dcefcd','263d30'],['ffd6d1','dcefcd','263d30'],['ebdbe8','d8ebca','263d30'],['dddde8','f3faec','2a4333'],['fafafa','fbfdf8','36503f'],
 ['ffffff','ffffff','3a5344'],['bbbbbb','c4dcb3','2f4638'],['8f8f8f','a9c497','2f4638'],['f7fabf','ffe08a','6b6038'],['b4b678','e5c56e','4d482f'],['fcd6a4','ffd04d','8f7434'],['cda668','e9b83c','6d5a2d'],['f9b29c','ffc53a','987a35'],['c84e2f','e0a42c','6d5a2d'],['e892a2','ffb92e','a5823a'],['dc2a67','de9c22','6d5a2d'],
 ['c8facc','9fd68a','2f5239'],['cdebb0','b4df9c','2b4b35'],['add19e','94cd7f','2c4e37'],['aedfa3','9fd68a','2f5239'],['c8d7ab','b9dc9f','2b4b35'],['eef0d5','dcefc4','263d2e'],['f5e9c6','f1ecc0','3f4732'],['aac8a0','8ec67b','2c4e37'],['dffce2','b4df9c','2b4b35'],
 ['aad3df','5fc0f2','12486b'],['8fb8d0','4fb0e4','1a5a82'],['4d80b3','2f7fae','7fb9dc'],['6b9bc0','3f8fc0','6aa6cc'],
 ['000000','62785f','b9cab6'],['333333','6c8268','a9bca7'],['666666','8fa788','7d937e'],['999999','aac49e','587060'],['734a08','abc79c','4d6855'],['ac39ac','b7d2a8','456050'],['0092da','a4c4b4','4c7072'],['c77400','b9cf9f','4a6451'],['da0092','b7d2a8','456050'],['0c7a0c','7fb56f','5b8a5f'],['bf0000','b9cf9f','4a6451']];
const SOFT={},rgb=h=>[0,2,4].map(k=>parseInt(h.slice(k,k+2),16));
function tintTable(dark){
 if(SOFT[dark])return SOFT[dark];const l=TINTS.map(t=>[rgb(t[0]),rgb(t[dark?2:1])]),o=new Uint8Array(32768*3);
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
