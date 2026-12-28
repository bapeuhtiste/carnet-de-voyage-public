/* Écrans : Aujourd'hui, Carte (voir carte.js), Voyage + journée, Mes voyages, fiche d'une étape.
   « Voyage » et « Journée » partagent le même contenu : le téléphone en montre une partie, le grand écran montre tout. */
const ICONS={paste:'<path d="M9 5H5.500v15.500h13V5H15"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 11.500h6M9 15.500h4"/>',share:'<path d="M12 15V3.500M8 7l4-4 4 4M8 10.500H5.500V20.500h13V10.500H16"/>',phone:'<rect x="6.500" y="3" width="11" height="18" rx="2.500"/><path d="M10.500 18h3"/>',photo:'<path d="M4 8h4l1.500-2.500h5L16 8h4v11H4z"/><circle cx="12" cy="13" r="3.500"/>',bag:'<path d="M5 8h14l1 12H4zM8.500 11V7a3.500 3.500 0 0 1 7 0v4"/>',plane:'<path d="M21 15.500v-2l-7.500-4.500V4.500a1.500 1.500 0 0 0-3 0V9L3 13.500v2l7.500-2.300V18L8.500 19.500V21l3.500-1 3.500 1v-1.500L13.500 18v-4.800z"/>',bus:'<rect x="4" y="5" width="16" height="12" rx="2"/><path d="M4 11h16M12 5v6M7.500 14h.1M16.500 14h.1M7 17v2M17 17v2"/>',boat:'<path d="M3 14h18l-2.500 5h-13zM7 14V9h8l3 5M11 9V5"/>',cable:'<path d="M3 6l18-3M12 4.500V9"/><rect x="6" y="9" width="12" height="10" rx="2"/><path d="M6 14h12M12 9v5"/>',bike:'<circle cx="6" cy="16" r="3.500"/><circle cx="18" cy="16" r="3.500"/><path d="M6 16l3.500-7h6L18 16M9.500 9l3.500 7H6M13 16l2.500-7V6H18M8 7h3"/>',car:'<path d="M4 16v-4l2-5h12l2 5v4zM4 12h16M7.500 14h.1M16.500 14h.1M6 16v2.500M18 16v2.500"/>',go:'<path d="M3 11 21 3l-8 18-2-8z"/>',day:'<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>',map:'<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>',trip:'<path d="M4 7h16M4 12h16M4 17h10"/>',walk:'<circle cx="13" cy="4.500" r="1.800"/><path d="M9 21l2.500-6.500L9.500 12 11 7.500l3 2.500 3 1M11 8l-3.500 2.500M12 14.500l3 2.500.5 4"/>',tube:'<rect x="5" y="4" width="14" height="13" rx="3"/><path d="M5 11h14M8 20l1.500-3M16 20l-1.500-3M9 14h.1M15 14h.1"/>',back:'<path d="M15 5l-7 7 7 7"/>',next:'<path d="M9 5l7 7-7 7"/>',near:'<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500 21 21"/>',edit:'<path d="M4 20l1-4L16 5l3 3L8 19z"/>',sort:'<path d="M7 4v15M4 16l3 3 3-3M17 20V5M14 8l3-3 3 3"/>',more:'<path d="M12 5v14M5 12h14"/>',check:'<path d="M5 12.500 9.500 17 19 7.500"/>',bed:'<path d="M3 19v-9M3 15h18v4M21 15v-2a3 3 0 0 0-3-3h-7v5"/>',coin:'<circle cx="12" cy="12" r="8.500"/><path d="M15.500 9a4 4 0 1 0 0 6M7 11h6M7 13.500h6"/>',people:'<circle cx="9" cy="8.500" r="3.500"/><path d="M3 19c.5-4 3-5.500 6-5.500s5.500 1.500 6 5.500M16 5.500a3.500 3.500 0 0 1 0 6.500M18 14c2 .8 3 2.500 3 5"/>',past:'<path d="M4 12a8 8 0 1 1 2.500 5.800M4 18v-5h5M12 8v4.500l3 2"/>',save:'<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 20h14"/>',load:'<path d="M12 16V5M7.500 9.500 12 5l4.500 4.500M5 20h14"/>',me:'<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7.500"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',info:'<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5M12 8v.1"/>',ticket:'<path d="M3 8h18v3a2 2 0 0 0 0 4v2H3v-2a2 2 0 0 0 0-4zM14 8v9"/>',alert:'<path d="M12 4 21 19.500H3zM12 10v4.500M12 17v.1"/>',tree:'<path d="M12 21v-6M12 15a5 5 0 0 1-3-9 3.500 3.500 0 0 1 6 0 5 5 0 0 1-3 9z"/>',food:'<path d="M7 3v7M4.500 3v4.500a2.500 2.500 0 0 0 5 0V3M7 10v11M17 21v-7h-2.500V7c0-2.500 1-4 2.500-4z"/>',site:'<path d="M4 20h16M5.500 17v-7M10 17v-7M14 17v-7M18.500 17v-7M3.500 9.500 12 4l8.500 5.500z"/>',star:'<path d="M12 4l2.400 5 5.600.7-4.100 3.800 1.100 5.500-5-2.800L7 19l1.100-5.500L4 9.700 9.600 9z"/>',full:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',unlock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.500-2"/>'};
const ic=(n,s=22)=>`<svg class="ic" aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24">${ICONS[n]}</svg>`;
const CAT={Visite:'site',Musée:'site',Activité:'star',Hôtel:'bed',Logement:'bed',Transport:'tube',Restaurant:'food',Pause:'tree'};
const iconOf=s=>s?.cat==='Transport'&&/^(decollage|atterrissage)/.test(norm(s.name))?'plane':CAT[s?.cat]||'site';
const wideScreen=matchMedia('(min-width:900px)');
wideScreen.addEventListener('change',()=>{if(T&&!S.open&&!drag&&!placing)render()});
const today_=()=>iso(new Date()),nowMin=()=>{const n=new Date();return n.getHours()*60+n.getMinutes()};
/* vignette : photo du lieu, ou pictogramme de sa catégorie */
const thumb=(s,c='')=>`<span class="thumb ${c}${s?' '+typeOf(s):''}" ${s?.photo?`data-p="${esc(s.photo.u)}"`:pic(s)?`data-w="${esc(s.name)}"`:''}>${ic(s&&typeOf(s)!=='move'?TYPES[typeOf(s)][2]:iconOf(s))}</span>`;
/* une couleur et un pictogramme par type : dehors, dedans, restaurant, transport et hôtel */
const TYPES={out:['En extérieur','#a65f00','tree'],in:['En intérieur','#6b3f8f','site'],eat:['Restaurant','#1f7a4d','food'],move:['Transport, hôtel','#1b1f3b','tube']};
const OUTSIDE=/releve de la garde|big ben|\bpont\b|bridge|\bplace\b|square|circus|piazza|plaza|statue|fontaine|\bzoo\b|croisiere|cruise|balade|promenade/,INSIDE=/musee|museum|galerie|gallery|\btate\b|exposition|abbaye|abbey|cathedrale|cathedral|basilique|eglise|church|chapelle|palais|palace|chateau|castle|tour de londres|tower of london|sky garden|horizon 22|the shard|observatoire|aquarium|theatre|opera|cinema|concert|spectacle|comedie musicale|bibliotheque|library|\bspa\b|escape|harrods|centre commercial|studio/;
const typeOf=s=>s.cat==='Restaurant'||s.meal&&s.cat==='Pause'?'eat':['Transport','Hôtel','Logement'].includes(s.cat)?'move':s.lieu==='Intérieur'?'in':s.lieu==='Extérieur'?'out':s.cat==='Musée'?'in':s.cat==='Pause'?'out':!OUTSIDE.test(norm(s.name))&&INSIDE.test(norm(s.name))?'in':'out';
/* pastille du type de lieu, sur la ligne de temps */
const node=s=>`<span class="node ${typeOf(s)}">${ic(typeOf(s)!=='move'?TYPES[typeOf(s)][2]:iconOf(s),16)}</span>`;
/* un nom long prend une taille plus petite */
const sized=n=>n.length>44?'xlong':n.length>=22?'long':'';
const title=s=>{const t=typeOf(s);return t==='move'?esc(s.name):`<span class="kind ${t}">${ic(TYPES[t][2],18)} ${esc(s.name)}</span>`};
const legend=l=>`<p class="key">${Object.keys(TYPES).filter(t=>l.some(s=>typeOf(s)===t)).map(t=>`<span><i style="background:${TYPES[t][1]}"></i>${TYPES[t][0]}</span>`).join('')}</p>`;
const cover=t=>t.days.flatMap(d=>d.steps).find(pic);

/* heure de début estimée de chaque étape, en minutes */
function schedule(d){
 let t=9*60,prev=origin(d);return d.steps.map((s,i)=>{if(prev&&placed(s))t+=leg(prev,s)?.min||0;const f=fixedTime(d,i),h=f||moment(s);if(f)t=toMin(f);else if(h)t=Math.max(t,toMin(h));const at=t;t+=stay(s);if(placed(s))prev=s;return at});
}
const timed=d=>!!d.start||d.steps.some(moment);
/* prochaine étape d'aujourd'hui, -1 s'il n'y en a pas ou si rien n'a d'heure */
function nextIndex(d){if(d.date!==today_()||!timed(d))return-1;const now=nowMin();return schedule(d).findIndex(x=>x>now)}
/* étape en cours : commencée, et pas encore finie d'après le temps prévu sur place */
function nowIndex(d){
 if(d.date!==today_()||!timed(d))return-1;const now=nowMin(),t=schedule(d);let k=-1;t.forEach((x,i)=>{if(x<=now)k=i});
 return k>=0&&now<t[k]+stay(d.steps[k])?k:-1;
}
const untilText=(d,k)=>`jusqu’à ${clock(Math.round((schedule(d)[k]+stay(d.steps[k]))/5)*5%1440)}${fixedTime(d,k)&&d.steps[k].duration?'':' environ'}`;
/* nombre d'étapes déjà passées */
function pastCount(d){const t=today_();if(d.date!==t)return d.date<t?d.steps.length:0;if(!timed(d))return 0;const c=nowIndex(d),i=nextIndex(d);return c>=0?c:i<0?d.steps.length:i}
const before_=(d,i)=>d.steps.slice(0,i).filter(placed).at(-1)||origin(d);
/* départ de l'hôtel, calculé d'après l'heure d'arrivée voulue à la première activité */
const leaving=d=>hotel(d)||(T.days.indexOf(d)>0&&d.steps[1]&&sleeps(d.steps[0])?d.steps[0]:null);
function departText(d){
 const h=leaving(d),i=firstOf(d.steps),s=d.steps[i];if(!h||!s)return'';const l=placed(h)?leg(h,s):null,f=fixedTime(d,i),t=f?toMin(f):schedule(d)[i];
 return`<b>Départ de l’hôtel${l?` ${f?'à':'vers'} ${clock((t-l.min-ahead(s)+1440)%1440)}`:''}</b><small>${!placed(h)?'Touche ici pour indiquer son adresse et calculer l’heure de départ':l?`${cap(travelText(l))} jusqu’à « ${esc(s.name)} »${ahead(s)?', pour y être 2 h avant':''}`:placed(s)?`Vers « ${esc(s.name)} », dans une autre ville`:`Trajet inconnu : place « ${esc(s.name)} » sur la carte`}</small>`;
}
/* journée dont la première étape est déjà le départ de l'hôtel */
const bedFirst=d=>!!d.steps[1]&&sleeps(d.steps[0])&&!!leaving(d);
const startRow=d=>leaving(d)?`<div class="start"><button class="dep" ${bedFirst(d)&&placed(d.steps[0])?'data-a="step" data-v="0"':'data-a="hotel"'}>${ic('bed',22)}<span id="deptxt">${departText(d)}</span></button><label class="arrive"><span>${(x=>ahead(x)?'Heure du décollage':x?.cat==='Transport'?'Heure du premier trajet':'J’arrive à la première activité à')(d.steps[firstOf(d.steps)])}</span><input type="time" id="arrive" value="${fixedTime(d,firstOf(d.steps))}"></label></div>`:'';
/* sans tout redessiner : sur iPhone, l'heure change pendant que la molette tourne */
document.addEventListener('change',e=>{if(e.target.id!=='arrive'||!T)return;const d=T.days.find(x=>x.date===sel)||T.days[0],s=d.steps[firstOf(d.steps)],v=e.target.value;if(!s)return;
 if(hour(s))s.time=v||'Matin';else if(v)d.start=v;else delete d.start;save();refreshAlerts(d)});
const NOWS={matin:'Ce matin',midi:'À midi','apres-midi':'Cet après-midi','fin de journee':'En fin de journée',soir:'Ce soir'};
function leaveText(d,i){
 const s=d.steps[i],h=fixedTime(d,i);if(!h)return NOWS[norm(s.time)]||`Vers ${clock(Math.round(schedule(d)[i]/5)*5%1440)}`;
 const m=toMin(h)-nowMin(),t=(leg(before_(d,i),s)?.min||0)+ahead(s),r=m-t;
 return t?r<=0?'Pars maintenant':r<180?`Pars dans ${mins(r)}`:`Pars à ${clock(toMin(h)-t)}`:m<180?`Dans ${mins(m)}`:`À ${h}`;
}
const travelText=l=>l?`${l.sure?'':'environ '}${mins(l.min)} ${HOW[l.mode]}`:'';
function openText(d,s){const l=slots(hoursOf(s)?.h,d.date,s);return!l?'':!l.length?'Semble fermé ce jour-là':slotText(l).startsWith('ouvert')?'Ouvert 24 h/24':`Ouvert jusqu’à ${l.at(-1)[1]>=2880?'tard':clock(l.at(-1)[1])}`}
/* heure de début à côté de chaque étape : choisie, ou estimée d'après les trajets et le temps sur place */
const startAt=(d,i,t=schedule(d))=>{const f=fixedTime(d,i);return f?`<b>${f}</b>`:`<small>vers</small>${clock(Math.round(t[i]/5)*5%1440)}`};
const timeCol=(d,i,live=true)=>`<span class="at" ${live?`data-at="${i}"`:''}>${startAt(d,i)}</span>`;
const subText=(d,s)=>[hour(s)?'':s.time,stayText(s),openText(d,s)].filter(Boolean).map((x,i)=>i?x[0].toLowerCase()+x.slice(1):x[0].toUpperCase()+x.slice(1)).join(', ');
const goLink=(d,i,c='')=>{const s=d.steps[i],l=leg(before_(d,i),s);return`<a class="btn big ${c}" target="_blank" rel="noopener" href="${goto_(s,GMODE[l?.mode]||'transit')}">${ic('go')}<span>Y aller${l?', '+travelText(l):''}</span></a>`};
const alertLine=i=>`<p class="warn" data-al="${i}" hidden></p>`;
const bookLine=(d,s,done)=>s.booking&&(done.includes(resa(d,s))||d.date>=today_())?`<span class="todo${done.includes(resa(d,s))?' ok':''}">${ic(done.includes(resa(d,s))?'check':'ticket',16)} ${esc(s.booking)}</span>`:'';

/* ---- cadre commun ---- */
let lastView='';
function render(){
 closeMap();placing=null;sim=today_();
 /* fondu seulement quand on change d'écran ou de jour, pas à chaque mise à jour */
 const view=[tab,sel,edit].join();if(view!==lastView){lastView=view;V.classList.remove('enter');void V.offsetWidth;V.classList.add('enter')}
 if(tab==='jour'&&T.days.some(x=>x.date===sim))sel=sim;
 const d=T.days.find(x=>x.date===sel)||T.days[0];document.body.dataset.tab=tab;
 N.innerHTML=[['jour','day','Aujourd’hui'],['carte','map','Carte'],['voyage','trip','Voyage'],['outils','coin','Outils']].map(([k,i,l])=>`<button data-a="tab" data-v="${k}" class="${k===tab||k==='voyage'&&tab==='prog'?'on':''}" ${k===tab?'aria-current="page"':''}>${ic(i,24)}${l}</button>`).join('')+swapButton();
 if(tab==='jour')renderToday();else if(tab==='carte')renderMap(d,strip(d));else if(tab==='outils')return run++,renderTools();else renderTrip(d);
 const on=$('.days .on');if(on)on.parentNode.scrollLeft=on.offsetLeft-on.parentNode.clientWidth/2+on.offsetWidth/2;
 photos();refreshAlerts(d);const live=!edit&&(tab!=='jour'||d.date===sim);
 weather(d);
 if(live&&!(tab==='carte'&&mapAll))measureDay(d);else run++;if(live&&tab!=='carte')hoursDay(d);
}
const strip=d=>`<div class="days">${tab==='carte'?`<button data-a="mapall" class="${mapAll?'on':''}">Tout</button>`:''}${T.days.map(x=>`<button data-a="day" data-v="${esc(x.date)}" class="${x===d&&!(mapAll&&tab==='carte')?'on':''}">${x.date===sim?'Auj.':x.date===add(sim,1)?'Demain':fr(x.date,{weekday:'short'})} <b>${day_(x.date).getDate()}</b></button>`).join('')}</div>`;

/* ---- Aujourd'hui ---- */
function renderToday(){
 const a=T.days[0].date,z=T.days.at(-1).date,d=T.days.find(x=>x.date===sim),n=Math.round((day_(a)-day_(sim))/864e5),done=checks();
 const i=d?nextIndex(d):-1,c=d?nowIndex(d):-1,sky='<p class="sub" id="meteo"></p>',hero=(s,html)=>`<div class="lead"><div class="cover" ${s?.photo?`data-p="${esc(s.photo.u)}"`:s?`data-w="${esc(s.name)}" data-big`:''}>${ic(iconOf(s),64)}</div><div class="leadtxt">${html}</div></div>`;
 let html;
 if(i>=0){
  const s=d.steps[i],rest=d.steps.map((x,k)=>k).slice(i+1);
  html=hero(s,`${c>=0?`<button class="plain nowline" data-a="step" data-v="${c}"><span>En ce moment : <b>${esc(d.steps[c].name)}</b>, ${untilText(d,c)}</span></button>`:''}<h1 class="${sized(s.name)}">${esc(s.name)}</h1><p class="leave" id="leave" data-i="${i}" data-c="${c}">${leaveText(d,i)}</p><p class="sub" id="leadsub">${leadSub(d,i)}</p>${sky}${alertLine(i)}${bookLine(d,s,done)}<div id="go">${goLink(d,i)}</div><button class="plain" data-a="step" data-v="${i}">Voir la fiche ${ic('next',18)}</button>`)
   +`<div class="rest"><div id="alerts"></div>${d.steps.some(placed)?`<button class="mini" data-a="tab" data-v="carte" aria-label="Ouvrir la carte"><span id="map"></span></button>`:''}${lunchBox(d)}<h2>${rest.length?'La suite de la journée':'C’est la dernière étape du jour'}</h2>${rest.slice(0,4).map(k=>row(d,k,done)).join('')}${returnRow(d)}<button class="plain" data-a="openday" data-v="${d.date}">Toute la journée ${ic('next',18)}</button></div>`;
 }else if(d&&(!d.steps.length||!timed(d)))
  html=hero(d.steps.find(pic)||cover(T),`<h1>${cap(fr(d.date))}</h1><p class="sub">${d.title?esc(d.title):d.steps.length?'':'Journée libre pour l’instant.'}</p>${sky}<button class="big" data-a="openday" data-v="${d.date}">Voir la journée</button>`)+`<div class="rest"><div id="alerts"></div>${d.steps.length?`<h2>Au programme</h2>${d.steps.map((s,k)=>row(d,k,done)).join('')}`:''}</div>`;
 else if(d){
  const t=T.days.find(x=>x.date>sim),s=d.steps[c];
  html=hero(s||d.steps.filter(pic).at(-1),`${s?`<p class="nowline">En ce moment</p><h1 class="${sized(s.name)}">${esc(s.name)}</h1><p class="leave" id="leave" data-i="-1" data-c="${c}">${cap(untilText(d,c))}</p><button class="plain" data-a="step" data-v="${c}">Voir la fiche ${ic('next',18)}</button>`:'<h1>Journée terminée</h1>'}<p class="sub">${t?`La suite : ${fr(t.date)}${t.title?`, ${esc(t.title)}`:''}.`:'C’était le dernier jour du voyage.'}</p>${t?`<button class="big" data-a="openday" data-v="${t.date}">Voir demain</button>`:''}`.replace('Voir demain',t?.date===add(sim,1)?'Voir demain':'Voir la suite'))+`<div class="rest"><div id="alerts"></div>${returnRow(d)}${t?`<h2>${fr(t.date)}</h2>${t.steps.slice(0,5).map((s,k)=>`<button class="stop" data-a="openday" data-v="${t.date}">${timeCol(t,k,false)}${thumb(s)}<span class="txt"><b>${title(s)}</b><small>${esc(subText(t,s))}</small></span></button>`).join('')}`:''}</div>`;
 }else if(n>0){
  const todo=todos().filter(x=>!done.includes(x.k));
  html=hero(cover(T)||{name:T.city||T.country||T.name,cat:'Visite'},`<h1>${esc(T.name)}</h1><p class="leave">${n===1?'Départ demain':`Départ dans ${n} jours`}</p><p class="sub">${range(T)}</p><button class="big" data-a="tab" data-v="voyage">Voir le programme</button>${T.days.some(x=>x.steps.length)?'':ideaBox()+`<button class="wide" data-a="pastelist">${ic('paste',20)} Coller une liste de lieux</button>`}`)
   +`<div class="rest"><h2>${todo.length?'Il reste à préparer':'Tout est prêt'}</h2>${todo.length?todo.slice(0,6).map(x=>checkBox(x,done)).join(''):'<p class="sub">Rien à préparer pour l’instant.</p>'}${todo.length>6?`<button class="plain" data-a="toprep">Voir les ${todo.length} ${ic('next',18)}</button>`:''}</div>`;
 }else html=hero(cover(T),`<h1>${sim>z?'Voyage terminé':esc(T.name)}</h1><p class="sub">${sim>z?esc(T.name)+'. ':''}${range(T)}</p><button class="big" data-a="tab" data-v="voyage">Revoir le programme</button>`)+`<div class="rest">${sim>z?lastBills()+albumEnd():''}</div>`;
 const y=lastNight();if(y)html=html.replace('<div class="rest">',()=>'<div class="rest">'+returnRow(y));
 {const n=newsBox();if(n)html=html.replace('<div class="rest">',()=>'<div class="rest">'+n)}
 V.innerHTML=`${sampleBar()}<div class="today">${html}</div>`;
 if(i>=0&&wideScreen.matches&&$('.mini'))try{const k=T.days.indexOf(d);drawMap([{day:d,c:wayColor(),di:k}],pinOf(d),true)}catch(e){console.warn(e);closeMap()}
}
const leadSub=(d,i)=>{const s=d.steps[i],p=before_(d,i);return[fixedTime(d,i)?`Prévu à ${fixedTime(d,i)}`:'',stayText(s).replace(/^e/,'E'),openText(d,s),p&&leg(p,s)?`Depuis « ${esc(p.name)} »`:''].filter(Boolean).join('. ')};
/* l'heure avance : met à jour « Pars dans… », ou tout l'écran si l'étape a changé */
function tick(){
 const now=$('.nowmark');if(now&&T&&!document.hidden){const d=T.days.find(x=>x.date===now.dataset.d),i=d?nextIndex(d):-1;if(i!==+now.dataset.i){if(!S.open&&!busy&&!edit)return render()}else now.firstChild.textContent=clock(nowMin())}
 const el=$('#leave');if(!T||tab!=='jour'||document.hidden)return;if(sim!==today_()&&!S.open)return render();if(!el)return;
 const d=T.days.find(x=>x.date===sim),i=nextIndex(d);if(i!==+el.dataset.i||nowIndex(d)!==+el.dataset.c){if(!S.open&&!busy)render();return}
 if(i<0)return;el.textContent=leaveText(d,i);$('#leadsub').innerHTML=leadSub(d,i);$('#go').innerHTML=goLink(d,i);
}
setInterval(tick,20000);
const row=(d,i,done)=>{const s=d.steps[i];return`<div class="item"><button class="stop" data-a="step" data-v="${i}">${timeCol(d,i)}${node(s)}<span class="txt"><b>${esc(s.name)}</b><small data-sub="${i}">${esc(subText(d,s))}</small>${bookLine(d,s,done)}</span>${thumb(s)}</button>${alertLine(i)}</div>`};
const range=t=>{const a=t.days[0].date,z=t.days.at(-1).date;return a===z?fr(a,{day:'numeric',month:'long',year:'numeric'}):`Du ${fr(a,{day:'numeric',...(a.slice(0,7)===z.slice(0,7)?{}:{month:'long'})})} au ${fr(z,{day:'numeric',month:'long',year:'numeric'})}`};

/* ---- à préparer ---- */
const todos=()=>[...T.days.flatMap(d=>d.steps.filter(s=>s.booking).map(s=>({past:d.date<today_(),k:resa(d,s),t:esc(s.name),s:`${esc(s.booking)}, ${fr(d.date,{weekday:'short',day:'numeric',month:'short'})}`}))),...T.checklist.map((c,i)=>({k:c,t:esc(c),i}))];
const checkBox=(x,done,del)=>`<div class="check"><label><input type="checkbox" data-k="${esc(x.k)}" ${done.includes(x.k)?'checked':''}><span>${x.t}${x.s?`<small>${x.s}</small>`:''}</span></label>${del&&x.i!=null?`<button class="x" data-a="delitem" data-v="${x.i}" aria-label="Retirer ${x.t}">✕</button>`:''}</div>`;

/* ---- Voyage et journée ---- */
function renderTrip(d){
 const gap=lunchGap(d),done=checks(),n=pastCount(d);
 /* un nouveau dessin garde les colonnes où elles sont et les volets ouverts */
 const kept=['.c-days','.c-prep'].map(q=>[q,$(q)?.scrollTop]),open=['.manage'].filter(q=>$(q)?.open);
 const dayRow=x=>{const town=baseOf(x)?.name,s=x.steps.find(pic)||x.steps[0]||(town?{name:town,cat:'Visite'}:undefined),left=x.date<today_()?0:x.steps.filter(y=>y.booking&&!done.includes(resa(x,y))).length;
  return`<button class="dayrow${x===d?' on':''}" data-a="openday" data-v="${esc(x.date)}">${thumb(s,'wide')}<span class="txt"><b>${fr(x.date,{weekday:'long',day:'numeric'})}</b><small>${x.title?esc(x.title)+', ':''}${x.city?esc(x.city)+', ':''}${x.steps.length?`${x.steps.length} étape${x.steps.length>1?'s':''}`:x.title||x.city?'journée libre':'Journée libre'}</small>${left?`<small class="red">${left} à réserver</small>`:''}</span></button>`};
 const step=(s,i)=>`${!edit&&d.date===today_()&&timed(d)&&i===nextIndex(d)?`<div class="nowmark" data-i="${i}" data-d="${d.date}"><b>${clock(nowMin())}</b><i></i><span>Maintenant</span></div>`:''}${edit?'':hop(prior(d,i),s)}<div class="item${i<n&&!edit?' gone':''}"><button class="stop" data-a="step" data-v="${i}">${timeCol(d,i)}${edit?'':node(s)}<span class="txt"><b>${edit?title(s):esc(s.name)}</b><small data-sub="${i}">${esc(subText(d,s))}</small>${edit?'':`${s.tip?`<small class="tip">${esc(s.tip)}</small>`:''}${bookLine(d,s,done)}`}</span>${thumb(s)}</button>${edit?`<div class="tools"><button data-a="up" data-v="${i}" aria-label="Monter" ${i?'':'disabled'}>↑</button><button data-a="down" data-v="${i}" aria-label="Descendre" ${i<d.steps.length-1?'':'disabled'}>↓</button><button class="grip" data-h="${i}" aria-label="Glisser pour déplacer">⠿</button></div>`:alertLine(i)}</div>`;
 V.innerHTML=`${sampleBar()}<div class="voyage">
 <section class="c-days"><div class="head"><h1>${esc(T.name)}</h1><button class="plain" data-a="${guest()?'tryleave':'home'}">${guest()?'Quitter l’essai':'Mes voyages'}</button></div><p class="sub">${range(T)}</p><div class="dlist">${T.days.map(dayRow).join('')}</div><button class="plain" data-a="addday">${ic('more',18)} Ajouter un jour</button>${wishBox()}${ideaBox().replace('wide ideas','plain')}</section>
 <section class="c-day"><button class="plain backto" data-a="tab" data-v="voyage">${ic('back',20)} Voyage</button>${strip(d)}
  <div class="head"><h2 class="title">${fr(d.date)}</h2>${edit?'<button class="plain" data-a="mode">Terminé</button>':''}</div>${d.title?`<p class="sub">${esc(d.title)}</p>`:''}${cityLine(d)}<p class="sub" id="total"></p><p class="sub" id="meteo"></p><div id="alerts"></div>
  ${edit?`<div class="organize">${movable(d).length>1?`<button class="wide" data-a="opt">${ic('sort',20)} Me proposer d’autres ordres</button>`:''}${d.steps.length?'<p><small>Fais glisser ⠿ pour déplacer une étape, même vers un autre jour. Touche-la pour la modifier.</small></p>':''}</div>`:`<div class="two"><button data-a="add">${ic('more',20)} Ajouter</button><button data-a="mode">${ic('sort',20)} Organiser</button></div>`}
  <div class="line${edit?' compact':''}">${edit?'':moveRow(d)+startRow(d)}${d.steps.map((s,i)=>(!edit&&!i&&bedFirst(d)?(s.tip||s.booking?`<div class="startnote">${s.tip?`<small class="tip">${esc(s.tip)}</small>`:''}${bookLine(d,s,done)}</div>`:''):step(s,i))+(!edit&&gap?.i===i?lunchBox(d):'')).join('')||`<p>Journée libre pour l’instant.</p>${ideaBox()}<button class="wide" data-a="quick">${ic('paste',20)} Coller une liste de lieux</button>`}</div>${edit?'':returnRow(d)+dayWishes(d)}
  ${(townMove(d)||d.steps.some((x,i)=>linked(prior(d,i),x)))&&!edit?credits():''}${edit?'<div class="actions_"><button class="ghost" data-a="quick">Coller une liste de lieux</button><button class="ghost" data-a="title">Titre de la journée</button><button class="ghost" data-a="daycity">Ville de la journée</button></div>':''}${edit?dayButton(d):''}</section>
 <section class="c-prep">${infosBox()}</section></div>`;
 for(const q of open){const e=$(q);if(e)e.open=true}for(const[q,y]of kept)if(y)$(q).scrollTop=y;
}
const lineBtn=(a,i,t,s='',v='')=>`<button class="info" data-a="${a}" data-v="${v}">${ic(i)}<span><b>${t}</b>${s?`<small>${s}</small>`:''}</span>${ic('next',18)}</button>`;
const movesText=()=>{const l=MOVES.filter(m=>moves().includes(m[0])).map(m=>m[1].toLowerCase());return`${l.length?l.join(', '):'marche seulement'}${l.length?`. À pied jusqu’à ${walkMax()} min`:''}`.replace(/^./,x=>x.toUpperCase())};
/* choix des transports utilisés pour les temps de trajet et les propositions d'ordre */
function movesForm(){
 const london=norm(T.city)==='londres'||T.days.some(d=>norm(d.city)==='londres'||d.steps.some(x=>placed(x)&&inLondon(x)));
 form('Moyens de transport',[{html:`<p>Coche ce que tu veux utiliser. Le reste est exclu des trajets proposés.</p><div class="moves">${MOVES.map(([k,l,t,i])=>`<label>${ic(i)}<span><b>${l}</b>${t&&(london||!/Londres/.test(t))?`<small>${t}</small>`:''}</span><input type="checkbox" name="m_${k}" ${moves().includes(k)?'checked':''}></label>`).join('')}</div>`},['walk','Marcher jusqu’à','','walk'],{html:'<p><small>En dessous de cette durée, le trajet est proposé à pied. Au-dessus, c’est le plus rapide des moyens cochés. Les lignes et horaires sont connus dans beaucoup de villes ; ailleurs, la durée est estimée et marquée « environ ».</small></p>'}],v=>{
  const l=MOVES.map(m=>m[0]).filter(k=>v['m_'+k]),w=+v.walk;
  if(l.join()===MOVES0.join())delete T.moves;else T.moves=l;if(w===25)delete T.walk;else T.walk=w;
  save();render();toast('Les trajets vont être recalculés.');
 });
}
function infosBox(){
 const t=T.travel||{},on=SYNC&&shared(id);
 const trajet=[t.from||t.to?[t.from,t.to].filter(Boolean).join(' → ')+(t.dep?`, ${t.dep}`:''):'',t.rdep?`Retour à ${t.rdep}`:'',[t.hotel,t.hotelAddr].filter(Boolean).join(', ')].filter(Boolean).map(esc);
 const todo=todos().filter(x=>!x.past),ok=todo.filter(x=>checks().includes(x.k)).length;
 return`<div><h2>Infos pratiques</h2>${lineBtn('toprep','check','Liste à préparer',todo.length?`${ok} sur ${todo.length}`:'Rien pour l’instant')}${lineBtn('travel','bed','Vol et hôtel',trajet.join('<br>')||'À compléter')}${albumLine()}${lineBtn('moves','tube','Moyens de transport',esc(movesText()))}${T.info.map((x,n)=>lineBtn('info','info',esc(x.title),esc(x.text)+(secret?.[x.ref]?`<br><b>${esc(secret[x.ref])}</b>`:''),n)).join('')}
 ${accountLine()}${SYNC?`<button class="info" data-a="group">${ic('people')}<span><b>${on?'Voyage à plusieurs':'Inviter un membre'}</b>${on?`<small id="syncstate">${esc(syncState||'Partagé')}</small>`:''}</span>${ic('next',18)}</button>`:''}${SYNC&&ACCOUNTS?lockLine():''}${lineBtn('versions','past','Revenir en arrière')}
 <div class="row"><button class="plain" data-a="info" data-v="-1">${ic('more',18)} Ajouter une info</button>${T.secret&&!secret?`<button class="plain" data-a="unlock">${ic('unlock',18)} Afficher les codes</button>`:''}</div>
 <details class="manage more"><summary>Gérer ce voyage</summary>${[['rename','Nom et dates'],['where','Destination et monnaie'],['offline','Garder les photos hors ligne'],['share','Envoyer une copie'],['dup','Dupliquer'],['export','Sauvegarder ce voyage'],...(SYNC&&ACCOUNTS&&!lockLine()?[['locktrip','Protéger par un mot de passe']]:[])].map(([a,x])=>`<button class="ghost" data-a="${a}">${x}</button>`).join('')}${local()[id]&&(!published[id]||changed())?`<button class="ghost danger" data-a="remove">${published[id]?'Annuler mes modifications':'Supprimer ce voyage'}</button>`:''}</details></div>`;
}
function count(){const all=[...V.querySelectorAll('[data-k]')].filter(x=>!x.closest('.gonelist')),n=all.filter(x=>x.checked).length,b=$('#done');if(b)b.textContent=all.length?`${n} sur ${all.length}`:''}

/* ---- Mes voyages ---- */
function home(){
 run++;ls.set('last','');T=null;id='';closeStream();closeMap();N.innerHTML='';document.body.dataset.tab='home';if(locked())return loginPage();
 const now=today_(),all={...published,...local()},mine=Object.keys(local()).length,last=ls.get('backup',''),late=mine&&(!last||last<add(now,-30));
 const list=Object.entries(all).sort(([,a],[,b])=>{const x=a.days.at(-1).date<now,y=b.days.at(-1).date<now;return x-y||(x?-1:1)*a.days[0].date.localeCompare(b.days[0].date)});
 /* le prochain voyage en grand, les suivants en lignes, les anciens à part */
 const card=([k,t],i)=>{const n=Math.round((day_(t.days[0].date)-day_(now))/864e5),s=cover(t),over=t.days.at(-1).date<now,big=!i&&!over;
  return`<button class="trip${big?'':' row'}" data-a="open" data-v="${esc(k)}"><span class="cover" ${s?.photo?`data-p="${esc(s.photo.u)}"`:`data-w="${esc(s?.name||t.city||t.country||t.name)}" ${big?'data-big':''}`}>${ic('site',big?56:26)}</span><span class="txt"><b>${esc(t.name)}</b><small>${range(t)}</small>${over&&!(SYNC&&shared(k))?'':`<small class="${over?'':n>0?'':'live'}">${[over?'':n>0?`Départ dans ${n} jour${n>1?'s':''}`:'En cours',SYNC&&shared(k)?over?'Voyage à plusieurs':'voyage à plusieurs':''].filter(Boolean).join(', ')}</small>`}</span></button>`};
 const old=list.filter(([,t])=>t.days.at(-1).date<now),next=list.slice(0,list.length-old.length),cards=next.map(card).join('')+(ACCOUNTS?waitingCards():'');
 const keep=`<div class="two"><button data-a="backup">${ic('save',20)} Sauvegarder</button><button data-a="restore">${ic('load',20)} Importer</button></div>`;
 V.innerHTML=`<div class="homepage home"><h1>Mes voyages</h1><div class="trips">${welcomeCard()}${cards||(old.length?'<p class="sub">Aucun voyage à venir.</p>':`<p class="sub">${account()&&!account().base?'Récupération de tes voyages…':'Aucun voyage pour l’instant. Crée le premier.'}</p>`)}${old.length?`<h2>Voyages passés</h2>${old.map(x=>card(x,1)).join('')}`:''}</div><div class="actions"><button class="big" data-a="new">${ic('more')} Créer un voyage</button>${list.length?'':sampleButton()}${SYNC?`<button class="wide" data-a="join">${ic('people',20)} Rejoindre un voyage</button>`:''}${askAccount()?'':accountLine()}${installRow()}${swapLine()}${account()?`<details class="more"><summary>Sauvegarde sur cet appareil</summary><p><small>Tes voyages sont déjà dans ton compte. Un fichier te donne une copie de plus.</small></p>${keep}</details>`:`${keep}<p id="saved"><small>${!mine?'Tes voyages sont enregistrés sur cet appareil.':late?'Tes voyages ne sont que sur cet appareil. Garde une copie : Safari peut les effacer si tu n’ouvres pas le site pendant longtemps.':`Dernière sauvegarde : ${fr(last)}.`}</small></p>`}</div></div>`;
 photos();
}

S.addEventListener('input',e=>{const f=e.target;if(f.name!=='duration'||!S.staying)return;const{d,s}=S.staying;s.duration=f.value.trim();save();refreshAlerts(d)});
S.addEventListener('close',()=>{if(!S.open)S.staying=null});

/* ---- fiche d'une étape ---- */
function sheet(d,i){
 const s=d.steps[i],p=before_(d,i),q=d.steps.slice(i+1).find(placed),a=leg(p,s),b=q&&leg(s,q);
 const rows=[['Avant',a&&`${esc(p.name)}, ${travelText(a)}`],['Après',b&&`${esc(q.name)}, ${travelText(b)}`],['Réserver',esc(s.booking)],['Notes',esc(s.tip)],['Horaires notés',esc(s.hours)],['Prix',esc(s.price)],['Prix et options',esc(s.eat)],['Adresse',esc(s.address)],['Code',esc(secret?.[s.ref])],['Description',esc(s.desc)],['Histoire',esc(s.story)]].filter(x=>x[1]);
 S.innerHTML=`<div class="cover" ${s.photo?`data-p="${esc(s.photo.u)}"`:pic(s)?`data-w="${esc(s.name)}" data-big`:''}>${ic(iconOf(s),64)}</div><button class="round" data-a="close" aria-label="Fermer">${ic('back')}</button><div class="inner"><h1 tabindex="-1" autofocus class="${sized(s.name)}">${title(s)}</h1><p class="sub">${fr(d.date)}, ${fixedTime(d,i)||`vers ${clock(Math.round(schedule(d)[i]/5)*5%1440)}`}</p><div id="wk">${s.about?`<p>${esc(s.about)}</p>`:''}${s.photo?`<span class="by">Photo : ${credit(s.photo)}</span>`:''}</div><p class="warn" hidden id="ficheal"></p>${goLink(d,i)}<div class="tiles">${placed(s)?`<button data-a="around" data-v="${i}">${ic('near',22)} Autour</button>`:''}<button data-a="edit" data-v="${i}">${ic('edit',22)} Modifier</button>${folk().length?`<button data-a="stepcost">${ic('coin',22)} Dépense</button>`:''}</div>${guessStay(s)||s.duration?`<div class="field"><span>Temps sur place</span>${stepper(s)}</div>`:''}${hoursLine(d,s)}<dl>${rows.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><details class="more"><summary>Autres itinéraires</summary><b>Depuis ma position</b>${routes(s)}${p?`<b>Depuis « ${esc(p.name)} »</b>${routes(s,p)}`:''}</details></div>`;
 const w=alertsOf(d).filter(x=>x.i===i).map(x=>x.t);if(w.length){const e=$('#ficheal');e.hidden=false;e.innerHTML=ic('alert',16)+' '+w.map(esc).join('<br>')}
 S.staying={d,s};S.showModal();S.scrollTop=0;photos();
 const box=$('#wk');if(pic(s)&&!s.about)wiki(s.name).then(w=>{if(w?.extract)box.innerHTML=`<p>${esc(w.extract)}</p><small>Texte et photo : Wikipédia</small>`});
}
/* adresse de l'hôtel, demandée au moment où elle sert */
function hotelForm(){
 const d=T.days.find(x=>x.date===sel)||T.days[0],n=T.days.indexOf(d),l=T.days.slice(0,n).flatMap(x=>x.steps).filter(sleeps),eve=T.days[n-1],town=eve?.city,now=n?nightOf(n-1):{},s=now.step||(town?null:l.at(-1)),h=town&&T.hotels?.[norm(town)];
 form(town?`Ton hôtel à ${esc(town)}`:'Ton hôtel',[['name','Nom de l’hôtel',s?.name||h?.name||!town&&T.travel?.hotel||'Hôtel'],['address','Adresse',s?.address||h?.address||(town?'':T.travel?.hotelAddr),'addr']],async(v,geo)=>{
  const trip=T,k=id,o={name:v.name,address:v.address,...geo.address};if(!geo.address){busy++;try{await locate(o,eve||d)}finally{busy--}if(T!==trip||id!==k)return}
  if(!placed(o))return toast('Adresse introuvable. Choisis une proposition de la liste.');
  const p={lat:o.lat,lng:o.lng};
  if(s){const old=norm(s.name),plain=/^((depart|retour|arrivee|nuit) (de |a )?)?(l['’])?hotel$/;/* même hôtel noté sur d'autres jours : même adresse */
   for(const y of T.days.flatMap(x=>x.steps))if(y!==s&&sleeps(y)&&!placed(y)&&!y.address&&(norm(y.name)===old||plain.test(norm(y.name))))Object.assign(y,{address:v.address,...p});
   const x=T.days.find(x=>x.steps.includes(s)),k=resa(x,s);Object.assign(s,{name:v.name,address:v.address,...p});if(checks().includes(k))recheck(z=>z===k?resa(x,s):z)}
  if(!s&&town)T.hotels={...T.hotels,[norm(town)]:{name:v.name,address:v.address,...p}};
  else if(!s||s.auto)T.travel={...T.travel,hotel:v.name,hotelAddr:v.address,geo:{...T.travel?.geo,hotelAddr:p}};
  save();render();toast('Tes journées partent maintenant de l’hôtel.')});
}
const viewActions={
 openday:(b,v)=>{sel=v;edit=false;tab='prog';mapAll=false;render();if(!wideScreen.matches)scrollTo(0,0)},
 hotel:hotelForm,moves:movesForm,stay:changeStay,organize:()=>{tab='prog';edit=true;mapAll=false;render();scrollTo(0,0)},
 toprep:()=>{tab='outils';tool='liste';render();scrollTo(0,0)}
};
