/* Écran « Jour » : la carte en plein écran, une phrase qui dit quoi faire, le ruban des heures, et le programme quand on relève le panneau.
   tab vaut « jour » (panneau bas) ou « prog » (panneau relevé). Sur grand écran, tout est visible à la fois. */
const onDay=()=>tab==='jour'||tab==='prog';
const stepIcon=s=>typeOf(s)!=='move'?TYPES[typeOf(s)][2]:iconOf(s);
let peekAt=null; /* heure choisie en faisant glisser le ruban, en minutes ; null : maintenant */

/* ---- phrases ---- */
const WORDS_=['zéro','une','deux','trois','quatre','cinq','six','sept','huit','neuf','dix','onze','douze'];
const few=(n,one,many=one+'s')=>n===1?one:`${WORDS_[n]||n} ${many}`;
const steps_=n=>few(n,'une étape','étapes'),days_=n=>few(n,'un jour','jours');
const oclock=m=>{const x=Math.round(m/5)*5%1440;return`${Math.floor(x/60)} h${x%60?' '+String(x%60).padStart(2,'0'):''}`};
const key_=(t,x)=>`<em class="k ${t}">${x}</em>`;
/* « Déjeuner à Alfama » se lit dans la phrase ; un lieu devient une direction */
const MEAL=/^(petit.d[eé]j|d[eé]jeuner|d[iî]ner|brunch|go[uû]ter|ap[eé]ro|pique.nique|souper|balade|promenade|croisi[eè]re|visite)/i;
const toward=s=>MEAL.test(s.name)?` pour ${esc(s.name[0].toLowerCase()+s.name.slice(1))}`:`, direction ${esc(s.name)}`;
function nextPhrase(d,i){
 const s=d.steps[i],t=typeOf(s),x=leaveText(d,i);if(x==='Pars maintenant')return`${key_(t,x)}${toward(s)}.`;
 const m=x.match(/^(Pars (?:dans|à)|Dans|À|Vers) (.+)$/);if(!m)return`${key_(t,x)}, ${esc(s.name)}.`;
 return`${m[1]} ${key_(t,m[2])}${m[1].startsWith('Pars')?toward(s):`, ${esc(s.name)}`}.`;
}
const endOf=d=>{const t=schedule(d),i=d.steps.length-1;return t[i]+stay(d.steps[i])};
/* résumé d'une journée : ce qu'il reste aujourd'hui, ou tout le programme */
function dayPhrase(d,named=true){
 const n=d.steps.length,name=cap(fr(d.date,{weekday:'long',day:'numeric'})),done=d.date===sim?pastCount(d):0,left=n-done,t=n&&typeOf(d.steps[Math.min(done,n-1)]);
 if(!n)return named?`${name}, ${key_('out','journée libre')}.`:`${key_('out','Journée libre')}.`;
 if(d.date===sim&&timed(d))return left?`Encore ${key_(t,steps_(left))}, fini vers ${oclock(endOf(d))}.`:`${key_('eat','Journée terminée')}.`;
 const s=named?steps_(n):cap(steps_(n));return`${named?name+', ':''}${key_(t,s)}${timed(d)?`, ${named?`de ${oclock(schedule(d)[0])} à`:'fini vers'} ${oclock(endOf(d))}`:''}.`;
}
/* ce que montre le ruban à une heure donnée */
function peekState(d,m){const t=schedule(d);let k=-1;t.forEach((x,i)=>{if(x<=m)k=i});return{t,k,in:k>=0&&m<t[k]+stay(d.steps[k])}}
function peekPhrase(d,m){
 const{t,k,in:here}=peekState(d,m),hm=clock(Math.round(m/5)*5%1440),s=d.steps[k],n=d.steps[k+1];
 if(here)return`À ${hm}, ${key_(typeOf(s),esc(s.name))}, jusqu’à ${clock(Math.round((t[k]+stay(s))/5)*5%1440)}.`;
 if(!n)return`À ${hm}, ${key_('eat','journée terminée')}.`;
 const w=t[k+1]-m,l=k>=0&&leg(s,n)?.min||0;return l&&w<=l+5?`À ${hm}, ${key_(typeOf(n),'en route')}${toward(n)}.`:`À ${hm}, encore ${key_(typeOf(n),mins(Math.max(5,Math.round(w/5)*5)))} avant ${esc(n.name)}.`;
}

/* ---- haut du panneau ---- */
const bigBtn=(a,t,v='',c='')=>`<button class="big ${c}" data-a="${a}" data-v="${v}">${t}</button>`;
/* étape mise en avant sur la carte */
const brightStep=d=>{if(peekAt!=null){const p=peekState(d,peekAt);return p.in?p.k:Math.min(p.k+1,d.steps.length-1)}return d.date===sim?nextIndex(d):-1};
function leadOf(d){
 const a=T.days[0].date,z=T.days.at(-1).date,n=Math.round((day_(a)-day_(sim))/864e5),today=d.date===sim,i=today?nextIndex(d):-1,c=today?nowIndex(d):-1,k=T.days.indexOf(d),next=T.days[k+1];
 const when=n>0?n===1?'Départ demain':`Départ dans ${n} jours`:sim>z?'Voyage terminé':'';
 if(mapAll)return{top:when,h:`${esc(T.name)}, ${key_('out',days_(T.days.length))}.`,go:bigBtn('tab','Voir le programme','voyage')};
 if(peekAt!=null&&d.steps.length)return{top:'',h:peekPhrase(d,peekAt),go:bigBtn('now',today?'Revenir à maintenant':'Revenir au début','','calm')};
 const cur=c>=0?`<button class="plain nowline" data-a="step" data-v="${c}">En ce moment : <b>${esc(d.steps[c].name)}</b>, ${untilText(d,c)}</button>`:'';
 if(i>=0)return{top:cur,h:nextPhrase(d,i),long:d.steps[i].name,go:goLink(d,i),al:i};
 if(today&&d.steps.length&&timed(d)){const s=d.steps[c];
  return{top:'',h:s?`${key_(typeOf(s),esc(s.name))}, ${untilText(d,c)}.`:next?`Journée terminée, la suite ${key_('eat',next.date===add(sim,1)?'demain':fr(next.date))}.`:`${key_('eat','Voyage terminé')}, bon retour.`,go:next?bigBtn('openday',next.date===add(sim,1)?'Voir demain':'Voir la suite',next.date):'',home:true}}
 if(!d.steps.length)return{top:when,h:dayPhrase(d),go:bigBtn('add','Ajouter une étape'),empty:true};
 return{top:when,h:dayPhrase(d),go:wideScreen.matches?'':bigBtn('raise','Voir la journée'),end:sim>z};
}
const put=(e,h)=>{if(e&&e._h!==h){e._h=h;e.innerHTML=h}};
function paintLead(d){
 const l=leadOf(d),e=$('#lead');if(!e)return;
 const news_=!mapAll&&SYNC?news(id):[];
 put($('#eyebrow'),(news_.length&&!wideScreen.matches?`<button class="plain nowline newsline" data-a="newsall">${ic('people',18)} Du nouveau dans le voyage</button>`:'')+(l.top||(wideScreen.matches&&!mapAll?cap(fr(d.date)):'')));
 put($('#phrase'),l.h);$('#phrase').className=sized(($('#phrase').textContent||'').slice(24));put($('#go'),l.go);return l;
}

/* ---- ruban ---- */
const HOUR=104;let ribbonFrom=0,ribbonSet=-1;
function ribbon(d){
 if(!d.steps.length||mapAll)return'';const t=schedule(d),now=d.date===sim?nowMin():null,end=Math.max(...t.map((x,i)=>x+stay(d.steps[i])));
 ribbonFrom=Math.max(0,Math.floor((Math.min(t[0],now??t[0])-30)/60)*60);const to=Math.ceil((Math.max(end,Math.min(now??0,1439))+30)/60)*60,past=d.date===sim?pastCount(d):0;let x=-99;
 const tiles=d.steps.map((s,i)=>{const left=Math.max((t[i]-ribbonFrom)*HOUR/60,x+4),room=i<t.length-1?(t[i+1]-t[i])*HOUR/60-4:999,w=Math.max(40,Math.min(Math.max(stay(s),25)*HOUR/60,room));x=left+w;
  return`<button class="tile${i<past?' past':''}" data-a="step" data-v="${i}" style="left:${left.toFixed(1)}px;width:${w.toFixed(1)}px" aria-label="${esc(s.name)}, ${clock(Math.round(t[i]/5)*5%1440)}">${thumb(s)}</button>`}).join('');
 const hours=Array.from({length:(to-ribbonFrom)/60+1},(_,k)=>`<i style="left:${k*HOUR}px">${(ribbonFrom/60+k)%24} h</i>`).join('');
 return`<div class="ribbon" tabindex="0" role="group" aria-label="Déroulé de la journée, à faire glisser"><div class="track" style="width:${Math.max((to-ribbonFrom)*HOUR/60,x+8).toFixed(0)}px">${tiles}${hours}</div></div><b class="needle" aria-hidden="true"></b>`;
}
const ribbonHour=d=>peekAt??(d.date===sim?Math.min(1439,nowMin()):schedule(d)[0]);
function ribbonNow(d){const r=$('.ribbon');if(!r||!d.steps.length)return;r.scrollLeft=(ribbonHour(d)-ribbonFrom)*HOUR/60;ribbonSet=r.scrollLeft}
let sliding=0;
document.addEventListener('scroll',e=>{const r=e.target;if(!r.classList?.contains('ribbon')||sliding)return;sliding=requestAnimationFrame(()=>{sliding=0;
 if(!T||!r.isConnected||Math.abs(r.scrollLeft-ribbonSet)<3)return;ribbonSet=-9;const d=curDay();peekAt=ribbonFrom+r.scrollLeft*60/HOUR;paintLead(d);brighten(d,brightStep(d))})},true);
/* à la souris aussi, le ruban se tire */
let pull=null,pulled=false;
document.addEventListener('mousedown',e=>{const r=e.target.closest?.('.ribbon');if(r&&!e.button)pull={r,x:e.clientX,s:r.scrollLeft,far:false}});
document.addEventListener('mousemove',e=>{if(!pull)return;const x=e.clientX-pull.x;if(Math.abs(x)>4)pull.far=true;if(pull.far){pull.r.scrollLeft=pull.s-x;e.preventDefault()}});
document.addEventListener('mouseup',()=>{if(pull?.far){pulled=true;setTimeout(()=>pulled=false,60)}pull=null});
addEventListener('click',e=>{if(pulled){e.stopPropagation();e.preventDefault()}},true);

/* ---- programme ---- */
/* sous le nom : l'heure du départ pour la prochaine étape, puis le temps sur place */
const rowText=(d,s)=>{const i=d.steps.indexOf(s),x=subText(d,s);return i>=0&&d.date===sim&&!edit&&i===nextIndex(d)?leaveText(d,i):x};
const timeChip=(d,i,live=true)=>`<span class="at ${typeOf(d.steps[i])}" ${live?`data-at="${i}"`:''}>${startAt(d,i)}</span>`;
const unplaced=(d,s,i)=>placed(s)?'':`<button class="plain toplace" data-a="place" data-v="${T.days.indexOf(d)}-${i}">${ic('map',18)} Placer sur la carte</button>`;
const row=(d,i,done)=>{const s=d.steps[i];return`<div class="item${i<pastCount(d)?' gone':''}"><button class="stop" data-a="step" data-v="${i}">${thumb(s)}<span class="txt"><b>${esc(s.name)}</b><small data-sub="${i}">${esc(rowText(d,s))}</small>${s.tip?`<small class="tip">${esc(s.tip)}</small>`:''}${bookLine(d,s,done)}</span>${timeChip(d,i)}</button>${unplaced(d,s,i)}${alertLine(i)}</div>`};
const sortRow=(d,i)=>{const s=d.steps[i];return`<div class="item"><button class="stop" data-a="step" data-v="${i}"><span class="txt"><b>${esc(s.name)}</b><small data-sub="${i}">${esc(subText(d,s))}</small></span>${timeChip(d,i)}</button><div class="tools"><button data-a="up" data-v="${i}" aria-label="Monter" ${i?'':'disabled'}>↑</button><button data-a="down" data-v="${i}" aria-label="Descendre" ${i<d.steps.length-1?'':'disabled'}>↓</button><button class="grip" data-h="${i}" aria-label="Glisser pour déplacer ${esc(s.name)}">⠿</button></div></div>`};
function program(d){
 const done=checks(),gap=lunchGap(d),first=(s=d.steps[0])=>s.tip||s.booking?`<div class="startnote">${s.tip?`<small class="tip">${esc(s.tip)}</small>`:''}${bookLine(d,s,done)}</div>`:'';
 const facts=`<div class="facts">${d.title?`<p>${esc(d.title)}</p>`:''}${cityLine(d)}<p id="total"></p><p id="meteo"></p></div><div id="alerts"></div>`;
 if(edit)return`${facts}<div class="organize">${movable(d).length>1?`<button class="wide" data-a="opt">${ic('sort',20)} Me proposer d’autres ordres</button>`:''}${d.steps.length?'<p><small>Fais glisser ⠿ pour déplacer une étape, même vers un autre jour. Touche-la pour la modifier.</small></p>':''}</div>
  <div class="line compact">${d.steps.map((s,i)=>sortRow(d,i)).join('')||'<p>Journée libre pour l’instant.</p>'}</div>
  <button class="big" data-a="mode">Terminé</button><div class="actions_"><button class="ghost" data-a="quick">Coller une liste de lieux</button><button class="ghost" data-a="title">Titre de la journée</button><button class="ghost" data-a="daycity">Ville de la journée</button></div>${dayButton(d)}`;
 return`${facts}<div class="line">${moveRow(d)}${startRow(d)}${d.steps.map((s,i)=>(!i&&bedFirst(d)?first():hop(prior(d,i),s)+row(d,i,done))+(gap?.i===i?lunchBox(d):'')).join('')}</div>${returnRow(d)}
  ${d.steps.length?`<button class="big" data-a="add">Ajouter une étape</button>`:`${ideaBox()}<button class="wide" data-a="quick">${ic('paste',20)} Coller une liste de lieux</button>${wideScreen.matches?'':`<button class="big" data-a="add">Ajouter une étape</button>`}`}
  <div class="two"><button data-a="aroundme">${ic('near',20)} Autour de moi</button>${d.steps.length>1?`<button data-a="mode">${ic('sort',20)} Organiser</button>`:''}</div>${dayWishes(d)}${d.steps.some((x,i)=>linked(prior(d,i),x))||townMove(d)?credits():''}`;
}
/* « Tout » : les jours et leur couleur sur la carte */
const dayKeys=()=>`<div class="daykeys">${T.days.map((x,i)=>`<button data-a="day" data-v="${x.date}"><i style="background:${colors[i%5]}"></i>${cap(fr(x.date,{weekday:'short',day:'numeric'}))}</button>`).join('')}</div>`;

/* ---- écran ---- */
const strip=d=>`<div class="days glass">${T.days.map(x=>{const on=x===d&&!mapAll;return`<button data-a="day" data-v="${esc(x.date)}" class="${on?'on':''}" aria-label="${fr(x.date)}" ${on?'aria-current="true"':''}>${on?`${x.date===sim?'Auj.':cap(fr(x.date,{weekday:'short'}))} `:''}<b>${day_(x.date).getDate()}</b></button>`}).join('')}${T.days.length>1?`<button data-a="mapall" class="${mapAll?'on':''}">Tout</button>`:''}</div>`;
let lastDay='';
function renderDay(d){
 const wide=wideScreen.matches,up=tab==='prog'&&!mapAll;if(!wide&&mapAll)tab='jour';
 const view=[id,sel,mapAll].join(),fresh=view!==lastDay||!$('.dayview'),kept=$('.pane')?.dataset.v===[view,up,edit].join()?$('.pane').scrollTop:0;if(fresh){peekAt=null;lastDay=view}
 if(!$('.dayview'))V.innerHTML=`<div class="dayview"><div class="mapbox"><div id="map"></div></div><div class="topbar"></div><div class="dock"><div class="mapfoot"><small>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a></small><button class="round" data-a="fit" aria-label="Tout voir">${ic('full')}</button><button class="round" data-a="me" aria-label="Ma position">${ic('me')}</button></div><section class="panel glass"></section></div><section class="rail glass" aria-label="Déroulé de la journée"></section></div>`;
 const D=$('.dayview');D.classList.toggle('up',up);D.classList.toggle('sorting',edit);
 $('.topbar').innerHTML=`${sampleBar()}${strip(d)}<div id="mapnote" role="status" hidden></div>`;notice(placing?noted:noTiles?NO_TILES:'');
 const l=leadOf(d),lead=up&&!wide?`<div class="lead"><h1 id="title">${edit?'Organiser la journée':dayPhrase(d,d.date!==sim)}</h1></div>`:`<div class="lead" id="lead" data-i="${d.date===sim?nextIndex(d):-1}" data-c="${d.date===sim?nowIndex(d):-1}"><div id="eyebrow"></div><h1 id="phrase"></h1></div>`;
 /* en bas du panneau, seulement ce qui sert à ce moment-là : retour à l'hôtel, comptes, album, idées */
 const y=lastNight(),extra=mapAll?dayKeys():(y&&d.date===sim?returnRow(y):'')+(l.home&&!wide?returnRow(d):'')+(l.end?lastBills()+albumEnd():'')+(l.empty&&!wide&&!up?`${ideaBox()}${T.days.some(x=>x.steps.length)?'':`<button class="wide" data-a="pastelist">${ic('paste',20)} Coller une liste de lieux</button>`}`:'');
 const low=`${l.al!=null?alertLine(l.al):''}${wide?'':`<div class="ribbonbox">${ribbon(d)}</div>`}<div id="go"></div>${extra}`;
 $('.panel').innerHTML=`${wide?'':`<button class="grab" data-a="raise" aria-expanded="${up}" aria-label="${up?'Réduire le programme':'Voir toute la journée'}"><i></i></button>`}<div class="pane" data-v="${esc([view,up,edit].join())}">${wide?lead+low+(mapAll?'':newsBox()+`<div class="sheet_">${edit?'<h2>Organiser la journée</h2>':''}${program(d)}</div>`):up?lead+newsBox()+program(d):lead+low}</div>`;
 $('.rail').innerHTML=wide?ribbon(d):'';$('.rail').hidden=!wide||!$('.rail').innerHTML;
 paintLead(d);$('.pane').scrollTop=kept;
 const on=$('.days .on');if(on)on.parentNode.scrollLeft=on.offsetLeft-on.parentNode.clientWidth/2+on.offsetWidth/2;
 try{drawMap(d,brightStep(d))}catch(e){console.error(e);closeMap();notice('La carte n’a pas pu s’afficher. <button data-a="mapretry">Réessayer</button>')}
 ribbonNow(d);
}
/* l'heure avance : met à jour la phrase et le ruban, ou tout l'écran si l'étape a changé */
function tick(){
 if(!T||document.hidden||!onDay()||edit||S.open||busy)return;
 if(sim!==today_()){if(sel===sim&&T.days.some(x=>x.date===today_()))sel=today_();return render()}
 const d=curDay();if(d.date!==sim||mapAll)return;const e=$('#lead');
 if(e){if(+e.dataset.i!==nextIndex(d)||+e.dataset.c!==nowIndex(d))return render();if(peekAt==null){paintLead(d);ribbonNow(d)}}
 V.querySelectorAll('[data-sub]').forEach(x=>{const s=d.steps[+x.dataset.sub];if(s)x.textContent=rowText(d,s)});const h=$('#title');if(h&&!e)put(h,dayPhrase(d,false));
}
setInterval(tick,20000);

/* zone qui défile : le programme sur l'écran « Jour », la page ailleurs */
const roller=()=>{const p=$('.pane');return p&&p.scrollHeight>p.clientHeight+1?p:null};
const rollTop=()=>roller()?.scrollTop??scrollY,rollTo_=y=>{const p=roller();if(p)p.scrollTop=y;else scrollTo(0,y)},rollBy=y=>rollTo_(rollTop()+y);

/* le panneau se relève et s'abaisse au doigt */
let swipe=null;
V.addEventListener('touchstart',e=>{swipe=null;if(!onDay()||wideScreen.matches||e.touches.length>1||edit)return;const p=e.target.closest('.panel');if(!p||e.target.closest('input,.grip,.days'))return;swipe={x:e.touches[0].clientX,y:e.touches[0].clientY,top:$('.pane').scrollTop<=0,grab:!!e.target.closest('.grab')}},{passive:true});
V.addEventListener('touchend',e=>{if(!swipe||drag)return;const t=e.changedTouches[0],x=t.clientX-swipe.x,y=t.clientY-swipe.y,s=swipe;swipe=null;if(Math.abs(y)<46||Math.abs(y)<Math.abs(x)*1.4)return;
 if(y<0&&tab==='jour'&&!mapAll&&curDay().steps.length)raise();else if(y>0&&tab==='prog'&&(s.top||s.grab))raise()},{passive:true});
function raise(){tab=tab==='jour'?'prog':'jour';edit=false;render()}
const dayScreen={raise,now:()=>{peekAt=null;const d=curDay();paintLead(d);ribbonNow(d);brighten(d,brightStep(d))}};
