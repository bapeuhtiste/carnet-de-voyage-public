/* Les trajets sur la carte : la marche en trait plein, les transports en tirets à leur couleur et à leur nom, avec des flèches dans le sens de la journée.
   Quand une étape est touchée, seul le trajet qui y mène reste en couleur. */
const LANE=5;let drawn=[],notes=null,tagSpots={};
const lastLeg=d=>d.date===sim?nextIndex(d)<0:lastNight()===d;
/* une couleur de ligne trop sombre pour le fond de nuit est éclaircie */
function lineShade(l){const c=lineColor(l);if(!darkMap.matches||!/^#[0-9a-f]{6}$/i.test(c))return c;const v=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),y=v[0]*.299+v[1]*.587+v[2]*.114,k=y<70?(70-y)/70*.7:0;return k?'#'+v.map(x=>Math.round(x+(255-x)*k).toString(16).padStart(2,'0')).join(''):c}
/* même couloir pris dans les deux sens : chaque trajet se met sur sa droite */
function twoWay(list){
 const flat=list.map(t=>L.LineUtil.simplify(t.way.map(p=>map.project(p,14)),1)),step=8;
 list.forEach((t,i)=>{const pts=[];let from=0;flat[i].forEach((q,k)=>{if(!k)return;const p=flat[i][k-1],n=p.distanceTo(q);if(!n)return;for(let d=from;d<n;d+=step)pts.push({p:L.point(p.x+(q.x-p.x)*d/n,p.y+(q.y-p.y)*d/n),x:(q.x-p.x)/n,y:(q.y-p.y)/n});from=(from-n)%step+step});
  t.lane=list.some((o,j)=>j!==i&&o.ride===t.ride&&pts.filter(a=>flat[j].some((q,k)=>{if(!k)return false;const p=flat[j][k-1],n=p.distanceTo(q);return n&&((q.x-p.x)*a.x+(q.y-p.y)*a.y)/n<-.7&&L.LineUtil.pointToSegmentDistance(a.p,p,q)<5})).length>1)});
}
/* tracé en points d'écran au zoom actuel, simplifié, décalé si besoin */
function onScreen(t){
 const l=L.LineUtil.simplify(t.way.map(p=>map.project(p)),t.ride?1:2.5).filter((p,i,a)=>!i||p.distanceTo(a[i-1])>.5);if(!t.lane||l.length<2)return l;
 const dir=l.slice(1).map((q,i)=>{const n=q.distanceTo(l[i]);return[(q.x-l[i].x)/n,(q.y-l[i].y)/n]});
 return l.map((p,i)=>{const a=dir[Math.max(0,i-1)],b=dir[Math.min(dir.length-1,i)];let x=-(a[1]+b[1]),y=a[0]+b[0];const n=Math.hypot(x,y);if(n<.6){x=-b[1];y=b[0]}else{x/=n;y/=n}return L.point(p.x+x*LANE,p.y+y*LANE)});
}
function drawTraits(layer,list){
 drawn=list;notes?.remove();notes=L.layerGroup().addTo(layer);twoWay(list.filter(t=>t.on&&!t.plain));const back=haloColor(),bottom=[],mid=[],top=[],dots=[];
 for(const t of list){
  t.px=onScreen(t);t.ll=t.px.map(p=>map.unproject(p));const put=(l,o)=>l.push([L.polyline(t.ll,{interactive:false,smoothFactor:0,opacity:1,...o}),t.n]),strong=t.on&&!t.plain;
  const w=t.ride?(strong?6.5:4):t.guess?(strong?5.5:4):strong?8:t.plain?5:4,dash=t.ride?(strong?'8 10':'5 8'):t.guess?'1 10':null,l=!t.on?bottom:t.ride?mid:top;
  l.push([L.polyline(t.ll,{interactive:false,smoothFactor:0,color:back,weight:w+4,opacity:t.guess?.7:.95,className:'edge'}),t.n,!t.on?0:1]);
  put(l,{color:t.color,weight:w,dashArray:dash,className:[t.ride?'transitway':'walkway',t.go&&dash?'flow':'',t.home?'homeway':''].filter(Boolean).join(' ')});
  if(t.ride&&strong)for(const p of[t.ll[0],t.ll.at(-1)])dots.push([L.circleMarker(p,{radius:5.5,color:t.color,weight:3.5,fillColor:'#fff',fillOpacity:1,interactive:false,dashArray:'none',className:'stop_'}),t.n]);
 }
 /* de bas en haut : ce qui est en retrait, les transports, la marche, les arrêts ; dans chaque groupe, les contours d'abord */
 for(const g of[bottom,mid,top])g.sort((a,b)=>(b[0].options.className==='edge')-(a[0].options.className==='edge'));
 for(const[l,n]of[...bottom,...mid,...top,...dots]){l.addTo(layer);drawIn(l,n)}
 /* toucher un trajet ouvre son détail ; la zone sensible est plus large que le trait, et les transports passent avant la marche */
 for(const t of[...list].sort((a,b)=>a.on-b.on||a.ride-b.ride))if(!t.plain)L.polyline(t.ll,{weight:26,opacity:0,smoothFactor:0,className:'touch_',bubblingMouseEvents:false}).on('click',e=>placing?map.fire('click',e):t.open(t.part)).addTo(layer);
}
/* points réguliers d'un tracé, seulement autour de l'écran */
function along(t,step){
 const o=map.getPixelBounds(),pad=L.point(80,80),box=L.bounds(o.min.subtract(pad),o.max.add(pad)),out=[];let d=0;
 for(let i=1;i<t.px.length;i++){const p=t.px[i-1],q=t.px[i],n=p.distanceTo(q),s=L.LineUtil.clipSegment(p,q,box);
  if(s){const a=p.distanceTo(s[0]),b=p.distanceTo(s[1]),x=(q.x-p.x)/n,y=(q.y-p.y)/n;for(let k=Math.ceil((d+a)/step)*step;k<=d+b;k+=step)out.push({x:p.x+x*(k-d)-o.min.x,y:p.y+y*(k-d)-o.min.y,a:Math.atan2(y,x),d:k})}
  d+=n}
 out.end=d;return out;
}
/* noms des lignes et flèches, dans la place laissée libre par les étapes */
function writeNotes(taken,x0,top,low,z){
 if(!notes||!drawn.length)return;notes.clearLayers();const hit=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1],strong=drawn.filter(t=>t.on&&!t.plain&&t.px.length>1),stops=strong.filter(t=>t.ride).flatMap(t=>[t.px[0],t.px.at(-1)]).map(p=>{const q=p.subtract(map.getPixelBounds().min);return[q.x-8,q.y-8,q.x+8,q.y+8]}),spots={},tags=[];
 const seen=r=>r[0]>x0+4&&r[2]<z.x-4&&r[1]>top+2&&r[3]<low-4;
 for(const t of strong.filter(t=>t.ride&&t.name)){
  const l=along(t,8),name=t.name,hw=Math.min(name.length,22)*3.9+14;if(l.end<30||tags.some(g=>g.name===name&&g.color===t.color&&l.some(p=>Math.hypot(p.x-g.x,p.y-g.y)<30)))continue;
  const box=(x,y)=>[x-hw,y-14,x+hw,y+14],free=b=>seen(b)&&!taken.some(o=>hit(b,o))&&!stops.some(o=>hit(b,o)),mid=l.filter(p=>p.x>x0&&p.x<z.x&&p.y>top&&p.y<low),m=mid[mid.length>>1]?.d,key=name+t.n;let best=null;
  /* la carte glisse : le nom reste où il était tant qu'il tient */
  if(tagSpots[key]?.z===map.getZoom()){const q=map.latLngToContainerPoint(tagSpots[key].ll);if(free(box(q.x,q.y)))best={x:q.x,y:q.y,c:0}}
  if(!best)for(const p of mid)for(const[dx,dy,c]of[[0,0,0],[hw+12,0,60],[-hw-12,0,60],[0,26,50],[0,-26,50]]){const x=p.x+dx,y=p.y+dy,cost=c+Math.abs(p.d-m)*.3;if((!best||cost<best.c)&&free(box(x,y)))best={x,y,c:cost}}
  if(!best)continue;const ll=map.containerPointToLatLng([best.x,best.y]);spots[key]={ll,z:map.getZoom()};tags.push({name,color:t.color,x:best.x,y:best.y});taken.push(box(best.x,best.y));
  const k=L.marker(ll,{title:`${name} : voir le trajet`,zIndexOffset:500,icon:L.divIcon({className:'linetag',html:`<b style="background:${t.color};color:${ink(t.color)}">${esc(name)}</b>`,iconSize:[0,0]})}).on('click',()=>placing||t.open(t.part)).on('keypress',e=>e.originalEvent.key==='Enter'&&t.open(t.part)).addTo(notes);popPin(k,t.n)}
 tagSpots=spots;const put=[],back=haloColor();
 for(const t of[...strong].sort((a,b)=>b.ride-a.ride)){
  const solid=!t.ride&&!t.guess,gap=solid?44:78,l=along(t,2),shape=solid?[[-2,-2.9],[1.4,0],[-2,2.9]]:[[-7,-9],[10,0],[-7,9],[-3.5,0]],end=l.end,n=Math.floor((end-24)/gap)+1,first=(end-(n-1)*gap)/2,at_=[];
  if(end<26)continue;
  for(let k=0;k<n;k++){const d=first+k*gap,p=l.find(x=>x.d>=d&&x.d<d+3);if(!p||[...taken,...stops].some(o=>p.x>o[0]-6&&p.x<o[2]+6&&p.y>o[1]-6&&p.y<o[3]+6)||put.some(o=>o.t!==t&&Math.hypot(o.x-p.x,o.y-p.y)<(solid?9:20)))continue;
   /* direction moyenne autour de la flèche ; rien dans un virage serré */
   const near=l.filter(x=>Math.abs(x.d-p.d)<(solid?7:11)),y_=near.reduce((s,x)=>s+Math.sin(x.a),0)/near.length,x_=near.reduce((s,x)=>s+Math.cos(x.a),0)/near.length,a=Math.atan2(y_,x_),c=Math.cos(a),s=Math.sin(a);if(Math.hypot(x_,y_)<.9)continue;put.push({x:p.x,y:p.y,t});at_.push(shape.map(([x,y])=>map.containerPointToLatLng([p.x+x*c-y*s,p.y+x*s+y*c])))}
  if(at_.length){const o={interactive:false,smoothFactor:0,noClip:true,dashArray:'none'},g=(solid?L.polyline(at_,{...o,color:back,weight:2,opacity:1,className:'arrow'+(t.go?' beat':'')}):L.polygon(at_,{...o,color:back,weight:2.5,opacity:1,fillColor:t.color,fillOpacity:1,className:'arrow'})).addTo(notes);drawIn(g,t.n)}}
}
