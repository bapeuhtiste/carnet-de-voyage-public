/* Mieux répartir le voyage : repère les étapes plus proches d'une autre journée que de la leur.
   Un gain n'est annoncé qu'une fois les vrais trajets connus, et rien ne bouge sans accord.
   Une étape laissée à sa place (s.keep = sa date) n'est plus proposée. */
const GAIN=15,FULL=600;
/* le parcours d'une journée : hôtel, étapes placées, hôtel */
function pathOf(d,steps){
 const l=steps.map((s,i)=>({s,i})).filter(x=>placed(x.s)),n=T.days.indexOf(d),z=l.at(-1)?.s,h=n<T.days.length-1&&z&&!sleeps(z)&&z.cat!=='Transport'?nightOf(n):null,o=origin({...d,_of:d,steps});
 return[...(o?[{s:o,i:-1}]:[]),...l,...(h&&placed(h)?[{s:h,i:steps.length}]:[])];
}
/* les meilleurs déplacements, l'un après l'autre ; days : [{d,steps}] */
function betterDays(max=4){
 const memo=new Map(),go=(a,b)=>{if(!a||!b||km(a,b)<.03)return{min:0,sure:true,none:true};const k=near5(a)+near5(b);if(!memo.has(k))memo.set(k,leg(a,b));return memo.get(k)};
 const min=(a,b)=>a&&b?go(a,b)?.min??999:0,sum=(a,b,c)=>min(a,b)+min(b,c)-min(a,c),days=T.days.map(d=>({d,steps:d.steps})),out=[],town=d=>norm(baseOf(d)?.name||''),open=new Set(T.days.filter(tradable)),visits=x=>x.steps.filter(s=>typeOf(s)!=='move').length;
 while(out.length<max){
  const paths=days.map(x=>pathOf(x.d,x.steps)),found_=[];
  days.forEach((x,m)=>{if(!open.has(x.d)||visits(x)<2)return;
   for(const i of movable({...x.d,steps:x.steps})){
    const s=x.steps[i];if(s.booking||s.keep===x.d.date||out.some(o=>o.s===s))continue;
    const p=paths[m],k=p.findIndex(y=>y.i===i),less=sum(p[k-1]?.s,s,p[k+1]?.s);if(less<GAIN)continue;
    days.forEach((y,n)=>{if(n===m||!open.has(y.d)||town(y.d)!==town(x.d)||!visits(y))return;const q=paths[n],lo=y.steps.findIndex(z=>typeOf(z)!=='move'),hi=y.steps.findLastIndex(z=>typeOf(z)!=='move');
     for(let j=0;j<=q.length;j++){const a=q[j-1],b=q[j],to=b?Math.min(b.i,y.steps.length):a?a.i+1:0;if(to<lo||to>hi+1)continue;const gain=less-sum(a?.s,s,b?.s);if(gain>=GAIN)found_.push({s,from:m,to:n,at:to,gain,i,near:[a,b],ends:[p[k-1],p[k+1]]})}})}});
  const best=found_.sort((a,b)=>Math.round(b.gain/3)-Math.round(a.gain/3)||b.at-a.at).slice(0,60).find(c=>fits(days[c.to],c));if(!best)break;
  const x=days[best.from],y=days[best.to],{near:[a,b],ends:[e,f]}=best;
  out.push({s:best.s,gain:Math.round(best.gain),a:x.d,b:y.d,was:[x.steps,y.steps],steps:[x.steps.filter(s=>s!==best.s),put_in(y.steps,best)],
   by:[a,b].filter(Boolean).sort((u,v)=>min(u.s,best.s)-min(v.s,best.s))[0]?.s,legs:[[e,best],[best,f],[e,f],[a,best],[best,b],[a,b]].filter(([u,v])=>u&&v).map(([u,v])=>[u.s,v.s]).filter(([u,v])=>!go(u,v)?.sure)});
  days[best.from]={d:x.d,steps:out.at(-1).steps[0]};days[best.to]={d:y.d,steps:out.at(-1).steps[1]};
 }
 return out;
}
/* l'étape déplacée n'a plus de moment : elle suit celle d'avant */
const loose=new WeakMap(),free_=s=>{if(!loose.has(s)){const{keep,...x}=s;loose.set(s,{...x,time:''})}return loose.get(s)};
const put_in=(l,c)=>[...l.slice(0,c.at),free_(c.s),...l.slice(c.at)];
/* la journée d'arrivée tient : pas trop pleine, rien de fermé ou d'en retard en plus, repas à la même heure */
function fits(y,c){
 const steps=put_in(y.steps,c),day=l=>({...y.d,_of:y.d,steps:l}),a=trial(y.d,y.steps),b=trial(y.d,steps),t=schedule(day(steps)),u=schedule(day(y.steps)),end=t[c.at]+stay(c.s);
 if(b.shut.length>a.shut.length||b.late>a.late||end>19.5*60||b.end>Math.max(a.end,20*60)||steps.reduce((n,s)=>n+stay(s),0)+b.travel>FULL)return false;
 return y.steps.every((s,k)=>s.cat!=='Restaurant'||Math.abs(t[k<c.at?k:k+1]-u[k])<=45);
}
/* ---- recherche, en arrière-plan sur l'onglet Voyage ---- */
let moving=null;
const movingKey=()=>id+today_()+moveKey()+JSON.stringify([T.days,T.routes]);
/* me.list grandit au fil des vérifications ; me.ready se termine avec la recherche */
function seekDays(){
 const key=movingKey();if(moving?.key===key&&moving.trip===T)return moving;const me=moving={key,trip:T,list:[]};me.ready=searchDays(me).catch(e=>console.warn(e)).then(()=>{me.done=true});return me;
}
async function searchDays(me){
 const on=()=>moving===me&&T===me.trip&&(tab==='voyage'||$('#moving'));await new Promise(r=>setTimeout(r));
 if(T.days.some(d=>d.steps.some(s=>hoursOf(s)?.h)))await loadHours().catch(()=>{});
 const tried=new Set();
 for(let n=0;n<40;n++){
  if(!on()){if(moving===me)moving=null;return}
  const l=betterDays(),u=l.findIndex(x=>x.legs.length);me.list=u<0?l:l.slice(0,u);paintBox();if(u<0)return;
  const[a,b]=l[u].legs[0],k=legKey(a,b);if(!navigator.onLine||tried.has(k))return;tried.add(k);
  try{keepLeg(k,await measure(a,b,l[u].b.date))}catch{}await new Promise(r=>setTimeout(r,600));
 }
}
const total=l=>mins(Math.round(l.reduce((n,x)=>n+x.gain,0)/5)*5);
function paintBox(){
 const e=$('#movebox'),l=moving?.trip===T&&moving.list||[];if(e)e.innerHTML=l.length?`<button class="info movebox" data-a="moving">${ic('sort')}<span><b>${l.length>1?`${l.length} étapes seraient mieux un autre jour`:`« ${esc(l[0].s.name)} » serait mieux un autre jour`}</b><small>Environ ${total(l)} de trajets en moins</small></span>${ic('next',18)}</button>`:'';
}
function paintMoving(){if($('#movebox')&&T.days.length>1){seekDays();paintBox()}}
/* ---- fenêtre ---- */
let mover=null;
const onDate=d=>fr(d.date,{weekday:'long',day:'numeric'}).replace(' ','\u00a0'),dayTint=k=>k?darkMap.matches?'#7f9dff':'#2f5fe0':darkMap.matches?'#e8efe6':'#1b2a1c';
const dayCard=(d,k,steps,was)=>{const day={...d,_of:d,steps},n=l=>l.filter(s=>typeOf(s)!=='move').length,t=schedule(day),i=steps.length-1;
 return`<div><b><i style="background:${dayTint(k)}"></i>${cap(onDate(d))}</b><small>${was?`${n(was)} étape${n(was)>1?'s':''}, puis ${n(steps)}`:`${n(steps)} étape${n(steps)>1?'s':''}`}</small>${timed(day)&&i>=0?`<small>fini vers ${about5(t[i]+stay(steps[i]))}</small>`:''}</div>`};
function smallMap(lines,s){
 const box=$('#movemap');if(!box||!window.L)return;pickM?.remove();
 try{const m=pickM=L.map(box,{fadeAnimation:false,zoomControl:false,scrollWheelZoom:false,dragging:false,doubleClickZoom:false,touchZoom:false,keyboard:false});m.attributionControl.setPrefix(false);const all=[...lines.flatMap(l=>l.pts),...(s?[s]:[])].filter(placed);
  m.fitBounds(all.map(at),{padding:[30,30],maxZoom:15,animate:false});plainTiles({attribution:'OpenFreeMap © OpenMapTiles © OpenStreetMap',maxZoom:19}).addTo(m);
  lines.forEach(({pts,k,dash})=>L.polyline(pts.filter(placed).map(at),{color:dayTint(k),weight:5,dashArray:dash?'2 10':null,interactive:false}).addTo(m));
  lines.filter(l=>!l.dash).forEach(({pts,k})=>pts.filter(placed).forEach(x=>L.circleMarker(at(x),{radius:7,color:'#fff',weight:3,fillColor:dayTint(k),fillOpacity:1,interactive:false}).addTo(m)));
  if(s)L.circleMarker(at(s),{radius:13,color:'#fff',weight:4,fillColor:TYPES[typeOf(s)][1],fillOpacity:1,interactive:false}).addTo(m)}catch(e){console.warn(e);box.hidden=true}
}
const visitsOf=l=>l.filter(s=>typeOf(s)!=='move');
async function nextMove(){
 const me=mover;S.innerHTML=`<div id="moving"><h2 tabindex="-1" autofocus>Mieux répartir</h2><div role="status">${waitM('Je vérifie les trajets…')}</div></div>`;if(!S.open)S.showModal();S.scrollTop=0;
 const m=seekDays();if(!m.list.length)await m.ready;if(mover!==me||!S.open||!$('#moving'))return;const c=me.now=m.list[0];
 if(!c)return endMoves();
 const l=c.by&&leg(c.by,c.s),near=c.by?km(c.by,c.s)<.03?`Ce jour-là, « ${esc(c.by.name)} » est juste à côté.`:l?`Ce jour-là, « ${esc(c.by.name)} » est à ${mins(l.min)} ${HOW[l.mode]}.`:'':'',n=me.done.length+me.no+1;
 S.innerHTML=`<div id="moving"><h2 tabindex="-1" autofocus>${esc(c.s.name)} serait mieux ${onDate(c.b)}</h2><p>${near}</p><div id="movemap" aria-hidden="true"></div><div class="dayduo">${dayCard(c.a,0,c.steps[0],c.was[0])}${dayCard(c.b,1,c.steps[1],c.was[1])}</div><p><b class="less">${mins(Math.round(c.gain/5)*5)} de trajets en moins</b></p>
 <button class="big" data-a="moveyes">Déplacer au ${onDate(c.b)}</button><button class="ghost" data-a="moveno">Laisser au ${onDate(c.a)}</button>${n+m.list.length>2?`<p class="count_"><small>${n} sur ${n-1+m.list.length}</small></p>`:''}</div>`;
 S.scrollTop=0;S.querySelector('h2').focus({preventScroll:true});smallMap([{pts:visitsOf(c.steps[0]),k:0},{pts:visitsOf(c.was[1]),k:1},...(c.by?[{pts:[c.by,c.s],k:1,dash:true}]:[])],c.s);
}
/* fin : le bilan, ou rien si aucune étape n'a bougé */
function endMoves(){
 const me=mover,l=me.done;if(!l.length){S.close();mover=null;return toast(me.no?'Compris, rien ne bouge.':'Tes journées sont déjà bien réparties.')}
 const days=[...new Set(l.flatMap(x=>x.dates))].sort().map(x=>T.days.find(d=>d.date===x)).filter(Boolean);
 S.innerHTML=`<div id="moving"><h2 tabindex="-1" autofocus>C’est réparti</h2><p>${l.length>1?`${l.length} étapes déplacées`:`« ${esc(l[0].name)} » déplacé`}, environ ${total(l)} de trajets en moins sur le voyage.</p>${days.length===2?'<div id="movemap" aria-hidden="true"></div>':''}<div class="dayduo">${days.map((d,k)=>dayCard(d,days.length===2?k:0,d.steps)).join('')}</div>
 <button class="big" data-a="close">Terminé</button><button class="ghost" data-a="moveundo">Tout annuler</button></div>`;S.scrollTop=0;S.querySelector('h2').focus({preventScroll:true});
 if(days.length===2)smallMap(days.map((d,k)=>({pts:visitsOf(d.steps),k})));
}
const movingActions={
 moving:()=>{mover={trip:T,done:[],no:0,undo:undoTrip()};nextMove()},
 moveyes:()=>{const me=mover,c=me?.now;if(!c||T!==me.trip||moving?.key!==movingKey()){S.close();return toast('Le programme a changé entre-temps. Recommence.')}
  c.a.steps=c.steps[0];c.b.steps=c.steps[1];me.done.push({name:c.s.name,gain:c.gain,dates:[c.a.date,c.b.date]});save();render();nextMove()},
 moveno:()=>{const me=mover,c=me?.now;if(!c||T!==me.trip||!c.a.steps.includes(c.s))return S.close();c.s.keep=c.a.date;me.no++;save();render();nextMove()},
 moveundo:()=>{const u=mover?.undo;S.close();mover=null;u?.();toast('Tout est revenu comme avant.')},
};
