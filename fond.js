/* Fond de carte minimaliste, dessiné ici à partir des tracés libres d'OpenFreeMap (données OpenStreetMap, découpage OpenMapTiles) :
   la terre, l'eau, les parcs et les rues, sans nom ni icône. Net sur tous les écrans, puisqu'il n'y a pas d'image agrandie. */
const FOND={
 clair:{land:'#f1f4ec',park:'#dcebd3',water:'#c5dfea',street:'#fbfcf9',road:'#ffffff',rail:'#e2e7db'},
 sombre:{land:'#1f2c24',park:'#273d2f',water:'#1b3e4e',street:'#2a392f',road:'#384b3f',rail:'#2a392f'}};
const ROADS={motorway:0,trunk:0,primary:0,secondary:1,tertiary:1,minor:2,service:3};
/* lecture d'une tuile vectorielle : seulement les couches utiles, transformées en tracés prêts à dessiner */
function readTile(buf){
 const b=new Uint8Array(buf),dec=new TextDecoder(),out={park:new Path2D,water:new Path2D,rail:new Path2D,air:new Path2D,roads:[new Path2D,new Path2D,new Path2D,new Path2D],names:[]};
 let p=0;const int=()=>{let r=0,s=1,c;do{c=b[p++];r+=(c&127)*s;s*=128}while(c&128);return r};
 const each=(end,f)=>{while(p<end){const t=int(),n=t>>3,w=t&7;if(w===2){const l=int(),e=p+l;f(n,e);p=e}else if(w===0)f(n,null,int());else p+=w===1?8:4}};
 const want={park:1,landcover:1,landuse:1,water:1,transportation:1,aeroway:1,place:1};
 each(b.length,(n,end)=>{if(n!==3)return;const start=p;let name='';each(end,(n,e)=>{if(n===1)name=dec.decode(b.subarray(p,e))});if(!want[name])return;
  p=start;const keys=[],vals=[],feats=[];let extent=4096;
  each(end,(n,e,v)=>{if(n===2)feats.push([p,e]);else if(n===3)keys.push(dec.decode(b.subarray(p,e)));else if(n===4){let x;each(e,(k,f,i)=>{x=k===1?dec.decode(b.subarray(p,f)):i});vals.push(x)}else if(n===5)extent=v});
  const kc=keys.indexOf('class'),ks=keys.indexOf('subclass'),kn=keys.indexOf('name:fr'),k0=keys.indexOf('name'),kr=keys.indexOf('rank'),kb=keys.indexOf('brunnel'),q=1/extent;
  for(const[s,e]of feats){p=s;let type=0,geo=null,cls,sub,fr,nm,rank=99,tun=false;
   each(e,(n,f,v)=>{if(n===3)type=v;else if(n===4)geo=[p,f];else if(n===2)while(p<f){const k=int(),i=int();if(k===kc)cls=vals[i];else if(k===ks)sub=vals[i];else if(k===kn)fr=vals[i];else if(k===k0)nm=vals[i];else if(k===kr)rank=vals[i];else if(k===kb)tun=vals[i]==='tunnel'}});
   if(cls==='path'&&sub==='pedestrian')cls='minor';/* rues piétonnes */
   let to=null;if(name==='water')to=out.water;else if(name==='park')to=null;else if(name==='landcover')to=cls==='grass'||cls==='wood'?out.park:null;else if(name==='landuse')to=cls==='cemetery'?out.park:null;
   else if(name==='aeroway')to=type===2?out.air:null;else if(name==='transportation')to=cls==='rail'?tun?null:out.rail:type===2&&!tun&&cls in ROADS?out.roads[ROADS[cls]]:null;
   if(!geo||!to&&name!=='place')continue;
   p=geo[0];let x=0,y=0,first=true;while(p<geo[1]){const c=int(),op=c&7;let k=c>>3;if(op===7){to?.closePath();continue}
    while(k--){const a=int(),d=int();x+=a%2?-(a+1)/2:a/2;y+=d%2?-(d+1)/2:d/2;if(!to){if(first)out.names.push({n:String(fr||nm||'').replace(/ \(.*\)$/,''),c:cls,rank,x:x*q,y:y*q});first=false}else if(op===1)to.moveTo(x*q,y*q);else to.lineTo(x*q,y*q)}}
  }});
 return out;
}
const read_=new Map();
function vectorTile(z,x,y){
 const k=z+'/'+x+'/'+y;let t=read_.get(k);if(t){read_.delete(k);read_.set(k,t);return t}
 t=fetch(`https://tiles.openfreemap.org/planet/latest/${k}.pbf`).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).then(readTile);t.catch(()=>read_.delete(k));
 read_.set(k,t);if(read_.size>40)read_.delete(read_.keys().next().value);return t;
}
/* épaisseur d'une rue selon le zoom */
const grow=(z,l)=>{for(let i=1;i<l.length;i++)if(z<=l[i][0]){const[a,b]=l[i-1],[c,d]=l[i];return b+(d-b)*Math.max(0,(z-a)/(c-a))}return l.at(-1)[1]};
const WIDE=[[[9,.8],[12,2],[14,4.500],[16,9],[19,30]],[[10.500,0],[12,1.200],[14,3],[16,7],[19,26]],[[13,0],[14,1.200],[16,4.500],[19,18]],[[15,0],[16,2],[19,9]]];
/* remplissage habituel (sens des contours) : deux zones qui se chevauchent s'ajoutent, les îles restent des trous */
function drawTile(g,t,z,size,ox,oy,scale,c){
 /* repère du tracé : 0 à 1 sur toute la tuile de données */
 g.fillStyle=c.land;g.fillRect(0,0,size,size);g.save();g.translate(-ox*size,-oy*size);const s=size*scale;g.scale(s,s);
 g.lineCap=g.lineJoin='round';g.fillStyle=c.park;g.fill(t.park);g.fillStyle=c.water;g.fill(t.water);
 const px=1/(256*2*scale);g.strokeStyle=c.rail;g.lineWidth=(z>12?1.500:1)*px;g.stroke(t.rail);g.strokeStyle=c.road;g.lineWidth=grow(z,[[10,1],[13,6],[16,30]])*px;g.stroke(t.air);
 for(let i=3;i>=0;i--){const w=grow(z,WIDE[i]);if(w<.2)continue;g.strokeStyle=i>1?c.street:c.road;g.lineWidth=w*px;g.stroke(t.roads[i])}
 g.restore();
}
function plainTiles(o){
 const c=FOND[darkMap.matches?'sombre':'clair'],dpr=Math.min(devicePixelRatio||1,2),G=L.GridLayer.extend({createTile(k,done){
  const e=document.createElement('canvas'),z=k.z,/* tuile de 512 px : une tuile de données en couvre quatre */dz=Math.max(0,Math.min(14,z-2)),f=2**(z-1-dz),n=2**dz,x=Math.floor(k.x/f),y=Math.floor(k.y/f);e.width=e.height=512*dpr;
  if(y<0||y>=n){setTimeout(done,0,null,e);return e}
  vectorTile(dz,(x%n+n)%n,y).then(t=>{drawTile(e.getContext('2d'),t,z,512*dpr,k.x-x*f,k.y-y*f,f,c);done(null,e)},()=>done(Error('tuile'),e));return e}});
 return new G({tileSize:512,keepBuffer:1,...o}).on('tileunload',e=>{e.tile.width=e.tile.height=0});
}
/* quelques noms de villes et de quartiers, écrits par-dessus la carte là où il n'y a ni étape, ni photo, ni panneau */
const NAMED={city:[4,11],town:[8,13],village:[11,16.5],suburb:[11.500,17],quarter:[13.500,17],neighbourhood:[14.500,19]};
function areaNames(m,layer,busy,max=6){
 const z=m.getZoom(),dz=Math.max(0,Math.min(14,Math.floor(z)-2)),n=2**dz,b=m.getBounds(),tl=m.project(b.getNorthWest(),dz).divideBy(256).floor(),br=m.project(b.getSouthEast(),dz).divideBy(256).floor(),jobs=[];
 for(let x=tl.x;x<=br.x;x++)for(let y=Math.max(0,tl.y);y<=Math.min(n-1,br.y);y++)jobs.push(vectorTile(dz,(x%n+n)%n,y).then(t=>t.names.map(a=>({...a,at:m.unproject([(x+a.x)*256,(y+a.y)*256],dz)})),()=>[]));
 const mine=m._names=(m._names||0)+1;return Promise.all(jobs).then(l=>{if(!m._mapPane||m._names!==mine)return;/* carte fermée entre-temps */layer.clearLayers();const order=Object.keys(NAMED),taken=[...busy],seen=new Set;const size=m.getSize();let left=max;
  for(const a of l.flat().filter(a=>a.n&&NAMED[a.c]&&z>=NAMED[a.c][0]&&z<=NAMED[a.c][1]).sort((a,b)=>order.indexOf(a.c)-order.indexOf(b.c)||a.rank-b.rank)){
   const name=a.n.replace(/^Freguesia d[aeo]s? /,'');if(!left||seen.has(name))continue;const q=m.latLngToContainerPoint(a.at),w=name.length*4+8,x0=q.x;/* un nom trop près du bord rentre un peu dans l'écran */if(x0>0&&x0<size.x)q.x=Math.max(w+6,Math.min(size.x-w-6,x0));if(Math.abs(q.x-x0)>40)continue;const r=[q.x-w,q.y-12,q.x+w,q.y+12];if(r[0]<4||r[1]<4||r[2]>size.x-4||r[3]>size.y-4||taken.some(o=>r[0]<o[2]&&r[2]>o[0]&&r[1]<o[3]&&r[3]>o[1]))continue;
   seen.add(name);taken.push([r[0]-24,r[1]-24,r[2]+24,r[3]+24]);left--;L.marker(m.containerPointToLatLng(q),{interactive:false,keyboard:false,zIndexOffset:-2000,icon:L.divIcon({className:'area',html:`<b>${esc(name)}</b>`,iconSize:[0,0]})}).addTo(layer)}});
}
