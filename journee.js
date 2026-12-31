/* Écran du jour (onglet « Step »), en deux vues : « Carte » (les étapes en photos sur le plan) et « Ligne » (la journée comme une ligne de métro).
   tab vaut « jour » (Carte) ou « prog » (Ligne). Sur grand écran, la ligne est à gauche et le plan à droite. */
const onDay=()=>tab==='jour'||tab==='prog';
const stepIcon=s=>typeOf(s)!=='move'&&s.cat!=='Supermarché'?TYPES[typeOf(s)][2]:iconOf(s);

/* ---- phrases ---- */
const WORDS_=['zéro','une','deux','trois','quatre','cinq','six','sept','huit','neuf','dix','onze','douze'];
const few=(n,one,many=one+'s')=>n===1?one:`${WORDS_[n]||n} ${many}`;
const steps_=n=>few(n,'un step','steps'),days_=n=>few(n,'un jour','jours');
const oclock=m=>{const x=Math.round(m/5)*5%1440;return`${Math.floor(x/60)} h${x%60?' '+String(x%60).padStart(2,'0'):''}`};
/* une expression courte ne se coupe pas en fin de ligne */
const key_=(t,x)=>`<em class="k ${t}${x.length<20?' one':''}">${x}</em>`;
/* prochaine étape : quand partir, puis où et comment */
const nextPhrase=(d,i)=>{const x=leaveText(d,i),m=x.match(/^(Pars (?:dans|à)|Dans|À|Vers) (.+)$/);return m?`${m[1]} ${key_('eat',m[2])}`:key_('eat',x)};
const nextWhere=(d,i)=>{const s=d.steps[i],l=leg(before_(d,i),s);return esc(s.name)+(l?`, ${travelText(l)}`:'')};
/* où en est la journée : « done » fait, « go » le trajet en cours, « here » sur place, vide pour la suite */
function legState(d,i){if(d.date!==today_()||!timed(d))return'';const n=nextIndex(d);return n<0||i<n?'done':i===n?'go':''}
const stepState=(d,i)=>d.date===today_()&&i===nowIndex(d)?'here':legState(d,i);
const endOf=d=>{const t=schedule(d),i=d.steps.length-1;return t[i]+stay(d.steps[i])};
/* journée finie : ce qui a été fait, sans félicitations */
const doneText=d=>{const n=d.steps.filter(s=>typeOf(s)!=='move'&&!sleeps(s)).length;return n?`${cap(steps_(n))} fait${n>1?'s':''}`:'Journée finie'};
/* résumé d'une journée : ce qu'il reste aujourd'hui, ou tout le programme */
function dayPhrase(d,named=true){
 const n=d.steps.length,name=cap(fr(d.date,{weekday:'long',day:'numeric'})),done=d.date===sim?pastCount(d):0,left=n-done,t=n&&typeOf(d.steps[Math.min(done,n-1)]);
 if(!n)return named?`${name}, ${key_('out','journée libre')}.`:`${key_('out','Journée libre')}.`;
 if(d.date===sim&&timed(d))return left?`Encore ${key_(t,steps_(left))}, fini vers ${oclock(endOf(d))}.`:`${key_('eat',doneText(d))}.`;
 const s=named?steps_(n):cap(steps_(n));return`${named?name+', ':''}${key_(t,s)}${timed(d)?`, ${named?`de ${oclock(schedule(d)[0])} à`:'fini vers'} ${oclock(endOf(d))}`:''}.`;
}
/* ---- haut du panneau ---- */
const bigBtn=(a,t,v='',c='')=>`<button class="big ${c}" data-a="${a}" data-v="${v}">${t}</button>`;
function leadOf(d){
 const a=T.days[0].date,z=T.days.at(-1).date,n=Math.round((day_(a)-day_(sim))/864e5),today=d.date===sim,i=today?nextIndex(d):-1,c=today?nowIndex(d):-1,k=T.days.indexOf(d),next=T.days[k+1];
 const when=n>0?n===1?'On part demain':`On part dans ${n} jours`:sim>z?'Voyage terminé':'';
 if(mapAll)return{top:when,h:`${esc(T.name)}, ${key_('out',days_(T.days.length))}.`,go:bigBtn('tab','Voir le voyage','voyage')};
 if(i>=0)return{top:c>=0?`<button class="plain nowline" data-a="step" data-v="${c}">En ce moment : <b>${esc(d.steps[c].name)}</b>, ${untilText(d,c)}</button>`:'',h:nextPhrase(d,i),sub:nextWhere(d,i),al:i};
 if(today&&d.steps.length&&timed(d)){const s=d.steps[c];
  return{top:'',h:s?`${key_(typeOf(s),esc(s.name))}, ${untilText(d,c)}.`:next?`${doneText(d)}. ${next.date===add(sim,1)?'Demain':cap(fr(next.date))}, ${key_('eat',esc(next.title)||'la suite')}.`:`${key_('eat','Voyage terminé')}, bon retour.`,go:next?bigBtn('openday',next.date===add(sim,1)?'Voir demain':'Voir la suite',next.date):'',home:true}}
 return{top:when,h:dayPhrase(d),go:d.steps.length||wideScreen.matches?'':bigBtn('add',d.date<sim?'Ajouter un step':'Choisir le premier step'),empty:!d.steps.length,end:sim>z};
}
const put=(e,h)=>{if(e&&e._h!==h){e._h=h;e.innerHTML=h}};
function paintLead(d){
 const l=leadOf(d),e=$('#lead');if(!e)return;
 const news_=!mapAll&&SYNC?news(id):[];
 put($('#eyebrow'),(news_.length&&!wideScreen.matches?`<button class="plain nowline newsline" data-a="newsall">${ic('people',18)} Du nouveau dans le voyage</button>`:'')+(l.top||''));
 put($('#phrase'),l.h);$('#phrase').className=l.al!=null?'':sized(($('#phrase').textContent||'').slice(18));put($('#where'),l.sub||'');put($('#goround'),l.al!=null?goLink(d,l.al,'goround'):'');put($('#go'),l.go||'');return l;
}

/* ---- programme ---- */
/* sous le nom : le temps sur place, ou ce qui se passe maintenant */
const rowText=(d,s)=>{const i=d.steps.indexOf(s),x=edit||i<0?'':stepState(d,i);return x==='done'?'Fait':x==='here'?`En ce moment, ${untilText(d,i)}`:subText(d,s)};
const timeChip=(d,i,live=true)=>`<span class="at ${typeOf(d.steps[i])}" ${live?`data-at="${i}"`:''}>${startAt(d,i)}</span>`;
const unplaced=(d,s,i)=>placed(s)?'':`<button class="plain toplace" data-a="place" data-v="${T.days.indexOf(d)}-${i}">${ic('map',18)} Placer sur la carte</button>`;
/* une station : le trait d'avant et celui d'après prennent la couleur de leur trajet */
const seg=(d,i,far=d.steps.length)=>i>=far?'none':legState(d,i)||'rest';
const hasHome=d=>{const w=homeOf(d);return!!w&&!w.listed};
function row(d,i,done){
 const s=d.steps[i],x=stepState(d,i),go=x==='go',top=!i&&!leaving(d)&&!go;
 return`<div class="item st ${x==='done'?'gone ':''}${x} a-${top?'none':seg(d,i)} b-${i===d.steps.length-1&&hasHome(d)?homeSeg(d):seg(d,i+1)}"><i class="dot"></i><button class="stop" data-a="step" data-v="${i}"><span class="txt"><b>${esc(s.name)}</b><span class="when">${x==='done'||x==='here'||d.date<today_()?timeChip(d,i):i===firstOf(d.steps)?`<span class="sethour ${typeOf(s)}" data-a="leaveat" data-v="${i}">${timeChip(d,i)}${ic('edit',15)}</span>`:`<span class="tapt" data-a="leaveat" data-v="${i}">${timeChip(d,i)}</span>`}<small data-sub="${i}">${esc(rowText(d,s))}</small></span>${s.tip?`<small class="tip">${esc(s.tip)}</small>`:''}${bookLine(d,s,done)}</span>${thumb(s,'rond')}</button>${go?goLink(d,i):''}${unplaced(d,s,i)}${alertLine(i)}</div>`;
}
/* entre deux stations : le trajet, et le marcheur sur celui qui vient */
const way=(d,i)=>{const h=hop(prior(d,i),d.steps[i]),go=legState(d,i)==='go',top=!i&&!leaving(d);return h||go||!top?`<div class="way a-${seg(d,i)}${top?' top':''}${go?' now':''}">${go?`<i class="walker">${ic(HOWIC[leg(before_(d,i),d.steps[i])?.mode]||'walk',20)}</i><b class="leave" data-go="${i}">${leaveText(d,i)}</b><p class="livebox" data-i="${i}" hidden></p>`:''}${h}</div>`:''};
const sortRow=(d,i)=>{const s=d.steps[i];return`<div class="item"><button class="stop" data-a="step" data-v="${i}"><span class="txt"><b>${esc(s.name)}</b><small data-sub="${i}">${esc(subText(d,s))}</small></span>${timeChip(d,i)}</button><div class="tools"><button data-a="up" data-v="${i}" aria-label="Monter" ${i?'':'disabled'}>↑</button><button data-a="down" data-v="${i}" aria-label="Descendre" ${i<d.steps.length-1?'':'disabled'}>↓</button><button class="grip" data-h="${i}" aria-label="Glisser pour déplacer ${esc(s.name)}">⠿</button></div></div>`};
/* aujourd'hui, les étapes déjà faites se replient en une ligne ; la toucher les remontre */
let pastOpen='';
const pastKey=d=>id+d.date;
function pastRun(d){
 if(d.date!==today_())return 0;let n=0;while(n<d.steps.length&&stepState(d,n)==='done')n++;
 return n===d.steps.length&&!hasHome(d)||n-(bedFirst(d)?1:0)<1?0:n;
}
function pastRow(d,n){
 const c=n-(bedFirst(d)?1:0),open=pastOpen===pastKey(d);
 return`<div class="${open?'way':'item st gone done'} pastrow a-none b-${n<d.steps.length?seg(d,n):homeSeg(d)}">${open?'':'<i class="dot"></i>'}<button class="plain" data-a="showpast" aria-expanded="${open}">${cap(few(c,'un step fait','steps faits'))} ${ic('next',18)}</button></div>`;
}
function dayLine(d,done,first){
 const n=pastRun(d),here=n<d.steps.length&&stepState(d,n)==='here',hide=n&&pastOpen!==pastKey(d),past=(h,on)=>hide&&on?h.replace('<div class="','<div class="past '):h;
 return`<div class="line">${n?pastRow(d,n):''}${d.steps.length?past(startRow(d),true):''}${d.steps.map((s,i)=>!i&&bedFirst(d)?past(first(),true):past(way(d,i),i<n||here&&i===n)+past(row(d,i,done),i<n)).join('')}${homeStop(d)}</div>`;
}
/* journée finie, ou voyage terminé : une carte avec le tracé en miniature propose de le partager */
const doneToday=d=>d.date===sim&&d.steps.length>0&&!!timed(d)&&nextIndex(d)<0&&nowIndex(d)<0;
const sharing=d=>!mapAll&&!edit&&(T.days.at(-1).date<sim?poster.any()&&'tout':doneToday(d)&&poster.good(d)&&d.date);
const shareBtn=(v,t,sub,end='')=>`<button class="partage_" data-a="poster" data-v="${v}"><canvas width="168" height="168" data-mini="${v}" aria-hidden="true"></canvas><span><b>${t}</b><small>${sub}</small></span>${end}</button>`;
/* le lendemain, jusqu'au premier step : la journée d'hier, si elle n'a été ni partagée ni écartée */
const hier=d=>{if(mapAll||edit||d.date!==sim||lastNight()||d.steps.some((s,i)=>!sleeps(s)&&/done|here/.test(stepState(d,i))))return null;const y=T.days.find(x=>x.date===add(sim,-1));return y&&poster.good(y)&&!poster.seen(y.date)?y:null};
const shareCard=d=>{
 const v=sharing(d),y=v?null:hier(d);
 if(y)return`<div class="hier_">${shareBtn(y.date,'Ta journée d’hier','Partager '+esc(y.title||placeName(y)||fr(y.date,{weekday:'long',day:'numeric'})))}<button class="x_" data-a="hierno" data-v="${y.date}" aria-label="Ne pas partager hier">${ic('close',18)}</button></div>`;
 return v?shareBtn(v,v==='tout'?'Partager mon voyage':'Partager ma journée',v==='tout'?'En une seule affiche':'Prête pour ta story',ic('next',18)):'';
};
function program(d){
 const done=checks(),first=(s=d.steps[0])=>s.tip||s.booking?`<div class="way startnote a-${seg(d,1)}">${s.tip?`<small class="tip">${esc(s.tip)}</small>`:''}${bookLine(d,s,done)}</div>`:'';
 /* « Organiser » en tête de journée ; « Terminé » prend sa place, et reste aussi en bas de la liste */
 const top=edit?'<button class="done" data-a="mode">Terminé</button>':d.steps.length>1?`<button data-a="mode">${ic('sort',20)} Organiser</button>`:'';
 const facts=`${d.title?`<p class="daytitle">${esc(d.title)}</p>`:''}${cityLine(d)}<div class="facthead"><div class="facts"><p id="total"></p><p id="meteo"></p><p id="sunline"></p></div>${top}</div><div id="tips"></div>`;
 if(edit)return`${facts}<div class="organize">${movable(d).length>1?`<button class="wide" data-a="opt">${ic('sort',20)} Me proposer d’autres ordres</button>`:''}${d.steps.length?'<p><small>Fais glisser ⠿ pour déplacer un step, même vers un autre jour. Touche-le pour le modifier.</small></p>':''}</div>
  <div class="line compact">${d.steps.map((s,i)=>sortRow(d,i)).join('')||'<p>Journée libre pour l’instant.</p>'}</div>
  <button class="big" data-a="mode">Terminé</button><div class="actions_"><button class="ghost" data-a="quick">Coller une liste de lieux</button><button class="ghost" data-a="title">Titre de la journée</button><button class="ghost" data-a="daycity">Ville de la journée</button></div>${dayButton(d)}`;
 return`${facts}${moveRow(d)}${dayLine(d,done,first)}
  ${d.steps.length?`<button class="plain addstep" data-a="add">${ic('more',20)} Ajouter un step</button>`:`${wideScreen.matches?bigBtn('add',d.date<sim?'Ajouter un step':'Choisir le premier step'):''}${readyBox(d)}${ideaBox()}<button class="wide" data-a="quick">${ic('paste',20)} Coller une liste de lieux</button>`}
  <div class="two"><button data-a="aroundme">${ic('near',20)} Autour de moi</button>${poster.good(d)&&!sharing(d)?`<button data-a="poster" data-v="${d.date}">${ic('share',20)} Partager</button>`:''}</div>${dayWishes(d)}${d.steps.some((x,i)=>linked(prior(d,i),x))||townMove(d)?credits():''}`;
}
/* « Tout » : les jours et leur couleur sur la carte */
const dayKeys=()=>`<div class="daykeys">${T.days.map((x,i)=>`<button data-a="day" data-v="${x.date}"><i style="background:${colors[i%5]}"></i>${cap(fr(x.date,{weekday:'short',day:'numeric'}))}</button>`).join('')}</div>`;

/* ---- écran ---- */
const strip=d=>`<div class="days">${T.days.map(x=>{const on=x===d&&!mapAll;return`<button data-a="day" data-v="${esc(x.date)}" class="${on?'on':''}" aria-label="${on&&x.date===sim?`Auj. ${day_(x.date).getDate()}, `:''}${fr(x.date)}" ${on?'aria-current="true"':''}>${on?`${x.date===sim?'Auj.':cap(fr(x.date,{weekday:'short'}))} `:''}<b>${day_(x.date).getDate()}</b></button>`}).join('')}${T.days.length>1?`<button data-a="mapall" class="${mapAll?'on':''}">Tout</button>`:''}</div>`;
/* un seul bouton : il mène à l'autre vue */
const switcher=()=>{const up=tab==='prog';return`<button class="flip" data-a="view" data-v="${up?'jour':'prog'}" aria-label="${up?'Carte':'Ligne'} : changer de vue">${ic(up?'map':'line',21)}${up?'Carte':'Ligne'}</button>`};

/* ---- étape touchée sur la carte : sa carte en bas, et celles des autres étapes en glissant ---- */
let picked=null;
const pickOf=d=>!mapAll&&!edit&&(tab==='jour'||wideScreen.matches)&&picked?.k===id+d.date&&picked.i<d.steps.length?picked.i:-1;
function pickCard(d,i){
 const s=d.steps[i],l=leg(before_(d,i),s),go=stepState(d,i)==='go',way_=l?travelText(l):'';
 return`<article class="pick"><div class="phead">${thumb(s)}<div class="txt"><h2 tabindex="-1">${esc(s.name)}</h2><span class="when">${/done|here/.test(stepState(d,i))||d.date<today_()?timeChip(d,i):`<span class="tapt" data-a="leaveat" data-v="${i}" role="button" tabindex="0">${timeChip(d,i)}</span>`}<small data-sub="${i}">${esc(rowText(d,s))}</small></span>${go?`<small><b class="k eat" data-go="${i}">${leaveText(d,i)}</b>${way_?', '+way_:''}</small>`:way_&&!l.legs?`<small>${cap(way_)}</small>`:''}${l?.legs?`<button class="plain topath" data-a="route" data-v="${i}">${go?'Voir le trajet':cap(way_)}${ic('next',16)}</button>`:''}</div><button class="x_" data-a="unpick" aria-label="Fermer">${ic('close',20)}</button></div>${alertLine(i)}<div class="row">${placed(s)?goLink(d,i,'big'):`<button class="big" data-a="place" data-v="${T.days.indexOf(d)}-${i}">Placer sur la carte</button>`}<button data-a="step" data-v="${i}">La fiche</button></div></article>`;
}
/* centre la carte de l'étape i dans la rangée */
function aimPick(i,smooth){const b=$('.picks'),e=b?.children[i];if(e)b.scrollTo({left:e.offsetLeft-(b.clientWidth-e.offsetWidth)/2,behavior:smooth&&!lessMotion.matches?'smooth':'instant'})}
const lessMotion=matchMedia('(prefers-reduced-motion:reduce)');
function paintPicks(d){const i=pickOf(d),b=$('.picks');$('.dayview').classList.toggle('picking',i>=0);b.innerHTML=i<0?'':d.steps.map((s,k)=>pickCard(d,k)).join('');if(i>=0)aimPick(i)}
function pick(i,{focus,slide}={}){
 const d=curDay(),open=pickOf(d)>=0;picked={k:id+d.date,i};
 if(!open){paintPicks(d);photos();refreshAlerts(d);/* des étapes sont passées sous la carte : on remonte le plan sans changer le zoom */if(!wideScreen.matches&&map&&!mapAll&&Object.keys(pins).length){const l=Object.values(pins).map(p=>map.latLngToContainerPoint(p.getLatLng()).y),low=lowBox().top-($('.mapfoot')?88:20),over=Math.max(...l)-low,room=Math.min(...l)-90;if(over>0&&room>0)map.panBy([0,Math.min(over,room)],{animate:!lessMotion.matches})}}else if(!slide)aimPick(i,true);
 if(focus)$('.picks').children[i]?.querySelector('h2').focus({preventScroll:true});
 showPin(d,i);
}
function unpick(){if(!picked)return;picked=null;if(!$('.dayview')||!T)return;paintPicks(curDay());showPin(curDay(),-1)}
/* la carte au milieu de la rangée devient l'étape choisie, une fois le glissement fini */
let slideT=0;
document.addEventListener('scroll',e=>{const b=e.target;if(!b.classList?.contains('picks'))return;clearTimeout(slideT);slideT=setTimeout(()=>{if(!b.isConnected||!T)return;const d=curDay(),now=pickOf(d);if(now<0)return;const mid=b.scrollLeft+b.clientWidth/2,l=[...b.children].map(x=>Math.abs(x.offsetLeft+x.offsetWidth/2-mid)),i=l.indexOf(Math.min(...l));if(i>=0&&i!==now)pick(i,{slide:true})},110)},true);

/* rangée des jours trop longue : le bord s'estompe du côté où il en reste */
function edgeDays(){const b=$('.days');if(b){b.classList.toggle('before',b.scrollLeft>4);b.classList.toggle('after',b.scrollLeft<b.scrollWidth-b.clientWidth-4)}}
document.addEventListener('scroll',e=>{if(e.target.classList?.contains('days'))edgeDays()},true);

let lastDay='';
/* vue Carte : prévient quand une étape n'y apparaît pas, faute d'endroit connu */
const lostSteps=d=>d.steps.map((s,i)=>!placed(s)&&typeOf(s)!=='move'?i:-1).filter(i=>i>=0);
const lostHint=d=>{const l=lostSteps(d),b=baseOf(d),far=!placed(b||T)&&!d.steps.some(placed);if(far)return`<button class="plain nowline lost" data-a="${T.country?'daycity':'where'}">${ic('map',18)} <span>${b||T.country?`« ${esc(b?.name||T.country)} » n’est pas encore située sur la carte.`:'La ville n’est pas encore choisie.'} <b>Choisir la ville</b></span></button>`;return l.length?`<button class="plain nowline lost" data-a="lost" data-v="${l[0]}">${ic('map',18)} <span>${l.length>1?`${cap(few(l.length,'un step','steps'))} ne sont pas encore sur la carte`:`« ${esc(d.steps[l[0]].name)} » n’est pas encore sur la carte`}</span></button>`:''};
function renderDay(d){
 const wide=wideScreen.matches;if(mapAll&&!wide)tab='jour';const up=tab==='prog',line=(wide||up)&&!mapAll;
 const view=[id,sel,mapAll,line,edit].join(),fresh=view!==lastDay||!$('.dayview'),kept=fresh?0:$('.pane').scrollTop;lastDay=view;
 if(!$('.dayview'))V.innerHTML=`<div class="dayview"><div class="mapbox"><div id="map"></div></div><div class="dock"><div class="mapfoot"><small><a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">©&nbsp;OpenMapTiles</a> <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">©&nbsp;OpenStreetMap</a></small><button class="round" data-a="fit" aria-label="Tout voir">${ic('full')}</button><button class="round" data-a="me" aria-label="Ma position">${ic('me')}</button></div><section class="panel"></section><div class="picks" role="region" aria-label="Steps de la journée"></div></div><div class="topbar"></div><div id="mapnote" role="status" hidden></div></div>`;
 const D=$('.dayview');D.classList.toggle('up',up&&!wide);D.classList.toggle('sorting',edit);
 /* rangée inchangée : on la laisse, son animation continue */
 const slid=daySlide(),bar=$('.topbar'),tops=`${sampleBar()}<div class="tops">${strip(d)}${wide?'':switcher()}</div>`;if(bar.was!==tops){bar.innerHTML=tops;bar.was=tops}notice(placing?noted:noTiles?NO_TILES:'');
 D.style.setProperty('--tops',$('.topbar').offsetHeight+'px');
 const l=leadOf(d),next=l.al!=null,y=lastNight();
 /* sous la phrase, seulement ce qui sert à ce moment-là : retour à l'hôtel, comptes, album, idées */
 const extra=mapAll?dayKeys():(line?'':lostHint(d))+(y&&d.date===sim?returnRow(y,true):'')+(l.home&&!line?returnRow(d):'')+shareCard(d)+(l.end?'<div id="pubend"></div>'+lastBills()+albumEnd():'')+(l.empty&&!line?`${readyBox(d)}${ideaBox()}${T.days.some(x=>x.steps.length)?'':`<button class="wide" data-a="pastelist">${ic('paste',20)} Coller une liste de lieux</button>`}`:'');
 /* la ligne dit déjà quand partir : la phrase n'y est lue que par les lecteurs d'écran */
 const lead=`<div class="lead${line&&(next||edit)?' sr':''}" id="lead" data-i="${d.date===sim?nextIndex(d):-1}" data-c="${d.date===sim?nowIndex(d):-1}"><div><div id="eyebrow"></div><h1 id="phrase"></h1><p id="where"></p><p class="livebox" data-i="${d.date===sim&&nextIndex(d)>=0?nextIndex(d):-9}" hidden></p></div><div id="goround"></div></div>`;
 const elastic=!edit&&!fresh?lineBefore(d):null;$('.panel').innerHTML=`<div class="pane">${lead}${edit?'<h1 id="title">Organiser la journée</h1>':`${!line&&next?alertLine(l.al):''}<div id="go"></div>${extra}`}${line?`${edit?'':newsBox()}${program(d)}`:''}</div>`;
 if(l.end){pubLoad();pubEnd()}paintLead(d);paintPicks(d);V.querySelectorAll('[data-mini]').forEach(poster.mini);
 const on=$('.days .on');if(on)on.parentNode.scrollLeft=on.offsetLeft-on.parentNode.clientWidth/2+on.offsetWidth/2;edgeDays();slid();
 try{drawMap(d,nextIndex(d))}catch(e){console.error(e);closeMap();notice('La carte n’a pas pu s’afficher. <button data-a="mapretry">Réessayer</button>')}
 const p=$('.pane');p.scrollTop=kept;
 /* le matin rien n'est encore fait : elle reste en haut si la carte d'hier y est ; sinon la ligne s'ouvre là où en est la journée, avec l'étape d'avant pour repère */
 if(fresh&&line&&!edit&&!$('.hier_')){const w=$('.walker,.here .dot,.homestop.go'),b=p.getBoundingClientRect();if(w){const r=w.getBoundingClientRect().top-b.top,top=parseFloat(getComputedStyle(p).paddingTop);if(r>p.clientHeight*.45)p.scrollTop=r-top-90}}
 if(line&&!edit)traceLine();if(line&&!edit)lineAfter(d,elastic);else wasLine=null;livePass();if(!mapAll&&!edit)stepOn(d);
}
/* l'heure avance : met à jour la phrase, ou tout l'écran si l'étape a changé */
function tick(){
 if(!T||document.hidden||!onDay()||edit||S.open||busy)return;
 if(sim!==today_()){if(sel===sim&&T.days.some(x=>x.date===today_()))sel=today_();return render()}
 const d=curDay();if(d.date!==sim||mapAll)return;const e=$('#lead');
 if(e){if(+e.dataset.i!==nextIndex(d)||+e.dataset.c!==nowIndex(d))return render();paintLead(d)}
 V.querySelectorAll('[data-sub]').forEach(x=>{const s=d.steps[+x.dataset.sub];if(s)x.textContent=rowText(d,s)});V.querySelectorAll('[data-go]').forEach(x=>x.textContent=leaveText(d,+x.dataset.go));paintHome();
}
setInterval(tick,20000);

/* zone qui défile : la ligne sur l'écran « Jour », la page ailleurs */
const roller=()=>{const p=$('.pane');return p&&p.scrollHeight>p.clientHeight+1?p:null};
const rollTop=()=>roller()?.scrollTop??scrollY,rollTo_=y=>{const p=roller();if(p)p.scrollTop=y;else scrollTo(0,y)},rollBy=y=>rollTo_(rollTop()+y);
const dayScreen={unpick,lost:(b,v)=>pick(+v,{focus:true}),view:(b,v)=>{tab=v;picked=null;edit=false;if(v==='prog')mapAll=false;render()}};
