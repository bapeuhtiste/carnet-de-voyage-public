/* Propose plusieurs ordres pour une journée, selon les trajets, les horaires d'ouverture et le type de lieu.
   Chaque étape déplacée prend le moment (« Matin »…) de sa nouvelle place. Rien ne change sans accord. */
const LOOSE=/^(|puis|ensuite|matin|midi|apres-midi|fin de journee|soir|etape \d+)$/;
/* positions des étapes que l'on peut déplacer */
function movable(d){
 const today=iso(new Date());if(d.date<today)return[];
 let from=0;if(d.date===today){from=timed(d)?nextIndex(d):0;if(from<0)return[]}
 const done=checks();
 return d.steps.flatMap((s,i)=>i>=from&&placed(s)&&!s.meal&&['Visite','Musée','Activité','Pause','Supermarché'].includes(s.cat)&&LOOSE.test(norm(s.time))&&!held(s)&&!(s.booking&&done.includes(resa(d,s)))?[i]:[]);
}
/* déroulé estimé d'une journée : minutes de trajet, attente et problèmes */
function trial(d,steps,go=leg){
 const f=firstOf(steps);
 let t=9*60,prev=origin(d),travel=0,wait=0,late=0;const shut=[];
 steps.forEach((s,i)=>{
  const w=prev&&placed(s)?go(prev,s)?.min||0:0,own=hour(s),h=own||(i===f?d.start||moment(s):held(s));travel+=w;t+=w;
  if(!own&&d.start&&i===f)t=toMin(d.start);
  if(hour(s))late+=Math.max(0,t-toMin(hour(s)));
  if(h)t=Math.max(t,toMin(h));
  const here=stay(s),need=Math.min(here,30),l=wanted(s)&&slots(hoursOf(s)?.h,d.date,s);
  if(l){const o=l.find(([a,b])=>b>=Math.max(a,t)+need&&a-t<=60);if(!o)shut.push(s.name);else if(o[0]>t){if(i)wait+=o[0]-t;t=o[0]}}
  t+=here;if(placed(s))prev=s;
 });
 return{travel,wait,late,shut,end:t,cost:travel+wait+late*5+shut.length*1000};
}
/* chaque proposition ajoute son objectif au coût commun (trajets, attente, horaires) */
const mixed=(first,l,idx)=>{let n=0;for(let a=0;a<idx.length;a++)for(let b=a+1;b<idx.length;b++)if(l[idx[a]].kind!==first&&l[idx[b]].kind===first)n++;return n*60};
const GOALS=[['Le moins de trajets',()=>0],['Dehors d’abord, dedans ensuite',(l,idx)=>mixed('out',l,idx)],['Dedans d’abord, dehors ensuite',(l,idx)=>mixed('in',l,idx)],['Finir près de l’hôtel',(l,idx,go,home)=>{const z=l.filter(placed).at(-1);return home&&z?(go(z,home)?.min||0)*4:0}]];
function bestOrder(d,goal=GOALS[0][1]){
 const idx=movable(d),n=idx.length,memo=new Map(),go=(a,b)=>{let m=memo.get(a.i);if(!m)memo.set(a.i,m=new Map());if(!m.has(b.i))m.set(b.i,leg(a,b));return m.get(b.i)};
 const src=d.steps.map((s,i)=>({...s,i,kind:typeOf(s)})),home=origin(d)||(d.steps[0]&&sleeps(d.steps[0])&&placed(d.steps[0])?d.steps[0]:null),end=home&&{...home,i:'hôtel'};
 const build=p=>{const out=[...src];p.forEach((x,k)=>out[idx[k]]={...src[idx[x]],time:src[idx[k]].time});return out};
 const cost=p=>{const l=build(p);return trial(d,l,go).cost+goal(l,idx,go,end)};
 let best=[...Array(n).keys()],low=cost(best);const keep=p=>{const c=cost(p);if(c<low-.01){low=c;best=[...p];return true}};
 if(n<=7){const p=[...best],walk=k=>{if(k===n)return keep(p);for(let j=k;j<n;j++){[p[k],p[j]]=[p[j],p[k]];walk(k+1);[p[k],p[j]]=[p[j],p[k]]}};walk(0)}
 else for(let again=true,r=0;again&&r<30;r++){again=false;
  for(let a=0;a<n;a++)for(let b=0;b<n;b++){if(a===b)continue;
   const m=[...best];m.splice(b,0,...m.splice(a,1));if(keep(m))again=true;
   if(a<b){const v=[...best.slice(0,a),...best.slice(a,b+1).reverse(),...best.slice(b+1)];if(keep(v))again=true}}}
 return best.map((x,k)=>[idx[k],idx[x]]);
}
const arrange=(d,order)=>{const out=[...d.steps];for(const[to,from]of order)out[to]=to===from?d.steps[to]:{...d.steps[from],time:d.steps[to].time};return out};
/* propositions différentes entre elles et de l'ordre actuel, sans fermeture de plus que la meilleure */
function proposals(d){
 const key=l=>l.map(s=>s.name+near(s)).join('|'),near=s=>placed(s)?near5(s):'',seen=new Set([key(d.steps)]),kinds=movable(d).map(i=>typeOf(d.steps[i])),out=[];
 const push=(name,order)=>{const steps=arrange(d,order),k=key(steps);if(seen.has(k))return;seen.add(k);out.push({name,steps,...trial(d,steps)})};
 const best=bestOrder(d);push(GOALS[0][0],best);
 GOALS.slice(1).forEach(([name,goal],k)=>{if(k<2&&!(kinds.includes('in')&&kinds.includes('out')))return;push(name,bestOrder(d,goal))});
 push('Le tour dans l’autre sens',best.map(([to],k)=>[to,best[best.length-1-k][1]]));
 const now=trial(d,d.steps),low=Math.min(now.shut.length,...out.map(x=>x.shut.length));
 return{now,list:out.filter(x=>x.shut.length<=low&&x.late<=Math.max(now.late,10)).slice(0,4)};
}
let plan=null;
async function orderDay(d){
 const me=plan={d,trip:T,was:JSON.stringify(d.steps)},alive=()=>plan===me&&S.open&&T===me.trip;run++;
 S.innerHTML=`<h2 tabindex="-1" autofocus>Quel ordre préfères-tu ?</h2><div role="status">${waitM('Calcul…')}</div>`;S.showModal();
 if(d.steps.some(s=>hoursOf(s)?.h))await loadHours().catch(()=>{});
 const names=l=>l.map(x=>`« ${esc(x)} »`).join(', '),line=l=>[origin(d),...l].filter(x=>x&&placed(x));
 const guess=l=>line(l).some((x,i,a)=>i&&linked(a[i-1],x)&&km(a[i-1],x)>.03&&!leg(a[i-1],x).sure);
 const facts=(x,l)=>`${guess(l)?'Environ ':''}${mins(x.travel)} de trajets, fin vers ${hm(Math.round(x.end/15)*15)}`;
 const show=busy=>{
  const{now,list}=me.found=proposals(d),y=S.scrollTop,unknown=d.steps.filter(s=>wanted(s)&&!hoursOf(s)?.h).length;
  S.innerHTML=`<h2 tabindex="-1" autofocus>${list.length?'Quel ordre préfères-tu ?':'Ton ordre est déjà le bon'}</h2><p id="calc" role="status"><small>${busy?'Je précise les temps de trajet…':'Étapes à heure fixe, repas et réservations cochées ne bougent pas.'}</small></p>
  <div class="choice now"><h3>Ton ordre actuel</h3><p>${facts(now,d.steps)}</p>${now.shut.length?`<p class="warn">Peut-être fermé à l’heure prévue : ${names(now.shut)}.</p>`:''}</div>
  ${list.map((x,k)=>{const g=now.travel-x.travel,day={...d,steps:x.steps},at_=schedule(day);return`<div class="choice"><h3>${x.name}</h3><p>${facts(x,x.steps)}${Math.abs(g)>=5?`, <b class="${g>0?'less':''}">${mins(Math.abs(g))} de ${g>0?'moins':'plus'}</b>`:''}</p><ol class="order">${x.steps.map((s,i)=>`<li><small>${hm(fixedTime(day,i))||hm(Math.round(at_[i]/5)*5%1440)}</small><b>${esc(s.name)}</b>${s.name!==d.steps[i].name?'<em>déplacé</em>':''}</li>`).join('')}</ol>${x.shut.length?`<p class="warn">Peut-être fermé à l’heure prévue : ${names(x.shut)}.</p>`:''}<button class="big" data-a="orderok" data-v="${k}">Choisir cet ordre</button></div>`}).join('')}
  ${unknown?`<p><small>Horaires d’ouverture inconnus pour ${unknown} lieu${unknown>1?'x':''}, à vérifier.</small></p>`:''}<button class="ghost" data-a="close">Garder mon ordre</button>`;S.scrollTop=y;
 };
 await new Promise(r=>setTimeout(r));if(!alive())return;show(navigator.onLine);
 /* mesure les vrais trajets des ordres affichés, puis recommence avec ces durées */
 const tried=new Set(),until=Date.now()+35000,missing=()=>[d.steps,...me.found.list.map(x=>x.steps)].flatMap(l=>line(l).flatMap((b,i,a)=>i&&linked(a[i-1],b)&&km(a[i-1],b)>.03&&!trips_[legKey(a[i-1],b)]&&!tried.has(legKey(a[i-1],b))?[[a[i-1],b]]:[]));
 for(let r=0;r<4&&navigator.onLine&&Date.now()<until;r++){
  const todo=missing();if(!todo.length)break;
  for(const[a,b]of todo){if(!alive())return;if(Date.now()>until)break;const k=legKey(a,b);if(tried.has(k))continue;tried.add(k);
   try{keepLeg(k,await measure(a,b,d.date))}catch{}await new Promise(r=>setTimeout(r,700))}
  if(!alive())return;show(true);
 }
 if(alive())show(false);
}
const orderActions={
 opt:()=>{const d=T.days.find(x=>x.date===sel)||T.days[0];if(movable(d).length<2)return toast('Pas assez d’étapes à déplacer ce jour-là.');orderDay(d)},
 orderok:(b,v)=>{const p=plan,x=p?.found?.list[+v];plan=null;S.close();if(!x)return;const d=T.days.find(y=>y.date===p.d.date);
  if(T!==p.trip||!d||JSON.stringify(d.steps)!==p.was)return toast('Le programme a changé entre-temps. Relance le calcul.');
  const before=structuredClone(T.days);d.steps=x.steps;relabel(d);edit=false;save();render();toast('Nouvel ordre appliqué.',before)}
};
