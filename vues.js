/* Écrans : Voyage, Mes voyages, fiche d'une étape. L'écran du jour, onglet « Step », est dans journee.js, la carte dans carte.js. */

const ICONS={find:'<path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16.200 16.200 21 21"/>',rows:'<path d="M4 6h16M4 12h16M4 18h16"/>',down:'<path d="m6 9 6 6 6-6"/>',pin:'<path d="M12 21.500s7-6.500 7-12a7 7 0 0 0-14 0c0 5.500 7 12 7 12zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z"/>',beer:'<path d="M6 8h10v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2zM16 10.500h2a1.500 1.500 0 0 1 1.500 1.500v3a1.500 1.500 0 0 1-1.500 1.500h-2M6 8a2.500 2.500 0 0 1 2-4 3.500 3.500 0 0 1 6 0 2.500 2.500 0 0 1 2 4"/>',cup:'<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10.500h1.500a2.500 2.500 0 0 1 0 5H16M8.500 3.500V6M12.500 3.500V6"/>',cross:'<path d="M9.500 4h5v5.500H20v5h-5.500V20h-5v-5.500H4v-5h5.500z"/>',touch:'<path d="M9 11V5a2 2 0 0 1 4 0v6l4.500 1.200a2 2 0 0 1 1.500 2.300L18 21h-7l-5-6a1.700 1.700 0 0 1 2.500-2.200L9 13"/>',sunset:'<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 4v5M9.500 7 12 9.500 14.500 7M4.500 11.500l1.400 1.400M19.500 11.500l-1.400 1.400"/>',close:'<path d="M6 6l12 12M18 6 6 18"/>',line:'<path d="M7 8.200v7.600M13 6h7M13 18h7"/><circle cx="7" cy="6" r="2.200"/><circle cx="7" cy="18" r="2.200"/>',out:'<path d="M7 17 17 7M8.500 7H17v8.500"/>',tools:'<path d="M3 7.500h18M3 16.500h18"/><circle cx="14" cy="7.500" r="2"/><circle cx="9" cy="16.500" r="2"/>',paste:'<path d="M9 5H5.500v15.500h13V5H15"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 11.500h6M9 15.500h4"/>',share:'<path d="M12 15V3.500M8 7l4-4 4 4M8 10.500H5.500V20.500h13V10.500H16"/>',phone:'<rect x="6.500" y="3" width="11" height="18" rx="2.500"/><path d="M10.500 18h3"/>',photo:'<path d="M4 8h4l1.500-2.500h5L16 8h4v11H4z"/><circle cx="12" cy="13" r="3.500"/>',bag:'<path d="M5 8h14l1 12H4zM8.500 11V7a3.500 3.500 0 0 1 7 0v4"/>',plane:'<path d="M21 15.500v-2l-7.500-4.500V4.500a1.500 1.500 0 0 0-3 0V9L3 13.500v2l7.500-2.300V18L8.500 19.500V21l3.500-1 3.500 1v-1.500L13.500 18v-4.800z"/>',bus:'<rect x="4" y="5" width="16" height="12" rx="2"/><path d="M4 11h16M12 5v6M7.500 14h.1M16.500 14h.1M7 17v2M17 17v2"/>',boat:'<path d="M3 14h18l-2.500 5h-13zM7 14V9h8l3 5M11 9V5"/>',cable:'<path d="M3 6l18-3M12 4.500V9"/><rect x="6" y="9" width="12" height="10" rx="2"/><path d="M6 14h12M12 9v5"/>',bike:'<circle cx="6" cy="16" r="3.500"/><circle cx="18" cy="16" r="3.500"/><path d="M6 16l3.500-7h6L18 16M9.500 9l3.500 7H6M13 16l2.500-7V6H18M8 7h3"/>',car:'<path d="M4 16v-4l2-5h12l2 5v4zM4 12h16M7.500 14h.1M16.500 14h.1M6 16v2.500M18 16v2.500"/>',go:'<path d="M3 11 21 3l-8 18-2-8z"/>',days:'<rect x="4" y="3.700" width="16" height="3.800" rx="1.700"/><rect x="4" y="10.100" width="16" height="3.800" rx="1.700"/><rect x="4" y="16.500" width="16" height="3.800" rx="1.700"/>',step:'<circle cx="5" cy="18" r="2.300"/><circle cx="19" cy="18" r="2.300"/><path pathLength="1" d="M5 15.700V5l7 7 7-7v10.700"/>',map:'<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>',trip:'<path d="M4 7h16M4 12h16M4 17h10"/>',walk:'<circle cx="13" cy="4.500" r="1.800"/><path d="M9 21l2.500-6.500L9.500 12 11 7.500l3 2.500 3 1M11 8l-3.500 2.500M12 14.500l3 2.500.5 4"/>',tube:'<rect x="5" y="4" width="14" height="13" rx="3"/><path d="M5 11h14M8 20l1.500-3M16 20l-1.500-3M9 14h.1M15 14h.1"/>',back:'<path d="M15 5l-7 7 7 7"/>',next:'<path d="M9 5l7 7-7 7"/>',near:'<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500 21 21"/>',edit:'<path d="M4 20l1-4L16 5l3 3L8 19z"/>',sort:'<path d="M7 4v15M4 16l3 3 3-3M17 20V5M14 8l3-3 3 3"/>',more:'<path d="M12 5v14M5 12h14"/>',check:'<path d="M5 12.500 9.500 17 19 7.500"/>',bed:'<path d="M3 19v-9M3 15h18v4M21 15v-2a3 3 0 0 0-3-3h-7v5"/>',coin:'<circle cx="12" cy="12" r="8.500"/><path d="M15.500 9a4 4 0 1 0 0 6M7 11h6M7 13.500h6"/>',people:'<circle cx="9" cy="8.500" r="3.500"/><path d="M3 19c.5-4 3-5.500 6-5.500s5.500 1.500 6 5.500M16 5.500a3.500 3.500 0 0 1 0 6.500M18 14c2 .8 3 2.500 3 5"/>',past:'<path d="M4 12a8 8 0 1 1 2.500 5.800M4 18v-5h5M12 8v4.500l3 2"/>',save:'<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 20h14"/>',load:'<path d="M12 16V5M7.500 9.500 12 5l4.500 4.500M5 20h14"/>',me:'<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7.500"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',info:'<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5M12 8v.1"/>',ticket:'<path d="M3 8h18v3a2 2 0 0 0 0 4v2H3v-2a2 2 0 0 0 0-4zM14 8v9"/>',alert:'<path d="M12 4 21 19.500H3zM12 10v4.500M12 17v.1"/>',tree:'<path d="M12 21v-5M12 16c-4 0-6.500-2-6.500-5 0-1.800 1-3 2.500-3.600.3-2.600 2-3.900 4-3.900s3.700 1.300 4 3.900c1.500.6 2.500 1.800 2.500 3.600 0 3-2.500 5-6.500 5z"/>',food:'<path d="M7 3v7M4.500 3v4.500a2.500 2.500 0 0 0 5 0V3M7 10v11M17 21v-7h-2.500V7c0-2.500 1-4 2.500-4z"/>',site:'<path d="M4 20h16M5.500 17v-7M10 17v-7M14 17v-7M18.500 17v-7M3.500 9.500 12 4l8.500 5.500z"/>',star:'<path d="M12 4l2.400 5 5.600.7-4.100 3.800 1.100 5.500-5-2.800L7 19l1.100-5.500L4 9.700 9.600 9z"/>',full:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',unlock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.500-2"/>'};
const ic=(n,s=22)=>`<svg class="ic" aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24">${ICONS[n]}</svg>`;
const CAT={Visite:'site',Musée:'site',Activité:'star',Hôtel:'bed',Logement:'bed',Transport:'tube',Restaurant:'food',Supermarché:'bag',Pause:'tree'};
const iconOf=s=>s?.cat==='Transport'&&/^(decollage|atterrissage)/.test(norm(s.name))?'plane':CAT[s?.cat]||'site';
const wideScreen=matchMedia('(min-width:900px)');
wideScreen.addEventListener('change',()=>{if(T&&!S.open&&!drag&&!placing)render()});
const today_=()=>iso(new Date()),nowMin=()=>{const n=new Date();return n.getHours()*60+n.getMinutes()};
/* vignette : photo du lieu, ou pictogramme de sa catégorie */
const thumb=(s,c='')=>`<span class="thumb ${c}${s?' '+typeOf(s):''}" ${s?.photo?`data-p="${esc(s.photo.u)}"`:pic(s)?`data-w="${esc(s.name)}"`:''}>${ic(s&&typeOf(s)!=='move'&&s.cat!=='Supermarché'?TYPES[typeOf(s)][2]:iconOf(s))}</span>`;
/* une couleur et un pictogramme par type : dehors, dedans, restaurant, transport et hôtel */
const TYPES={out:['En extérieur','#ff5a4e','tree'],in:['En intérieur','#3d6bff','site'],eat:['Restaurant','#1fa971','food'],move:['Transport, hôtel','#4c5a4d','tube']};
const OUTSIDE=/releve de la garde|big ben|\bpont\b|bridge|\bplace\b|square|circus|piazza|plaza|statue|fontaine|\bzoo\b|croisiere|cruise|balade|promenade/,INSIDE=/musee|museum|galerie|gallery|\btate\b|exposition|abbaye|abbey|cathedrale|cathedral|basilique|eglise|church|chapelle|palais|palace|chateau|castle|tour de londres|tower of london|sky garden|horizon 22|the shard|observatoire|aquarium|theatre|opera|cinema|concert|spectacle|comedie musicale|bibliotheque|library|\bspa\b|escape|harrods|centre commercial|studio/;
const typeOf=s=>s.cat==='Restaurant'||s.cat==='Supermarché'||s.meal&&s.cat==='Pause'?'eat':['Transport','Hôtel','Logement'].includes(s.cat)?'move':s.lieu==='Intérieur'?'in':s.lieu==='Extérieur'?'out':s.cat==='Musée'?'in':s.cat==='Pause'?'out':!OUTSIDE.test(norm(s.name))&&INSIDE.test(norm(s.name))?'in':'out';
/* un nom long prend une taille plus petite */
const sized=n=>n.length>44?'xlong':n.length>=22?'long':'';
const cover=t=>t.days.flatMap(d=>d.steps).find(pic);

/* heure de début estimée de chaque étape, en minutes */
function schedule(d){
 let t=9*60,prev=origin(d);return d.steps.map((s,i)=>{if(prev&&placed(s))t+=leg(prev,s)?.min||0;const f=fixedTime(d,i),h=f||(i===firstOf(d.steps)?moment(s):held(s));if(f)t=toMin(f);else if(h)t=Math.max(t,toMin(h));const at=t;t+=stay(s);if(placed(s))prev=s;return at});
}
const timed=d=>!!d.start||d.steps.some(moment);
/* prochaine étape d'aujourd'hui, -1 s'il n'y en a pas ou si rien n'a d'heure */
function nextIndex(d){if(d.date!==today_()||!timed(d))return-1;const now=nowMin();return schedule(d).findIndex(x=>x>now)}
/* étape en cours : commencée, et pas encore finie d'après le temps prévu sur place */
function nowIndex(d){
 if(d.date!==today_()||!timed(d))return-1;const now=nowMin(),t=schedule(d);let k=-1;t.forEach((x,i)=>{if(x<=now)k=i});
 return k>=0&&now<t[k]+stay(d.steps[k])?k:-1;
}
const untilText=(d,k)=>`jusqu’à ${hm(Math.round((schedule(d)[k]+stay(d.steps[k]))/5)*5%1440)}${fixedTime(d,k)&&d.steps[k].duration?'':' environ'}`;
/* nombre d'étapes déjà passées */
function pastCount(d){const t=today_();if(d.date!==t)return d.date<t?d.steps.length:0;if(!timed(d))return 0;const c=nowIndex(d),i=nextIndex(d);return c>=0?c:i<0?d.steps.length:i}
const before_=(d,i)=>d.steps.slice(0,i).filter(placed).at(-1)||origin(d);
/* départ de l'hôtel, calculé d'après l'heure d'arrivée voulue à la première activité */
const leaving=d=>hotel(d)||(T.days.indexOf(d)>0&&d.steps[1]&&sleeps(d.steps[0])?d.steps[0]:null);
/* heure de départ pour commencer la première activité à l'heure f (sinon à l'heure estimée) ; null si le trajet est inconnu */
function departAt(d,f=fixedTime(d,firstOf(d.steps))){
 const h=leaving(d),i=firstOf(d.steps),s=d.steps[i],l=h&&placed(h)&&s?leg(h,s):null;return l?((f?toMin(f):schedule(d)[i])-l.min-ahead(s)+1440)%1440:null;
}
/* ce qui manque pour calculer le départ, sinon la marge avant un avion */
function departNote(d){
 const h=leaving(d),s=d.steps[firstOf(d.steps)];if(!h||!s)return'';
 return!placed(h)?'Touche ici pour indiquer son adresse et calculer l’heure de départ':departAt(d)!=null?ahead(s)?'Pour y être 2 h avant':'':placed(s)?`Vers « ${esc(s.name)} », dans une autre ville`:`Trajet inconnu : place « ${esc(s.name)} » sur la carte`;
}
/* l'heure de départ se déduit de celle de la première activité : elle s'affiche, elle ne se règle pas */
const departChip=d=>{const t=departAt(d),i=firstOf(d.steps);return t==null||legState(d,i)==='go'&&/^Pars à/.test(leaveText(d,i))/* déjà écrit juste en dessous */?'':`${fixedTime(d,firstOf(d.steps))?'':'<span class="sr">vers </span>'}<b>${hm(fixedTime(d,firstOf(d.steps))?t:Math.round(t/5)*5%1440)}</b>`};
function paintStart(d){const e=$('#depnote'),c=$('#depat');if(e)put(e,departNote(d));if(c)put(c,departChip(d))}
/* journée dont la première étape est déjà le départ de l'hôtel */
const bedFirst=d=>!!d.steps[1]&&sleeps(d.steps[0])&&!!leaving(d);
const startRow=d=>leaving(d)?`<div class="start st ${legState(d,firstOf(d.steps))==='done'?'gone done':''} a-none b-${seg(d,bedFirst(d)?1:0)}"><i class="dot"></i><button class="dep" ${bedFirst(d)&&placed(d.steps[0])?'data-a="step" data-v="0"':bedPoint(d)?'data-a="bed"':'data-a="hotel"'}><span class="txt"><b>Départ de l’hôtel</b><span class="when"><span class="at" id="depat">${departChip(d)}</span><small id="depnote">${departNote(d)}</small></span></span><span class="thumb move rond">${ic('bed',24)}</span></button></div>`:'';
/* heure d'une étape : pour la première, le départ de l'hôtel s'en déduit ; pour les autres, l'heure où quitter l'étape d'avant */
function leaveSheet(_,v){
 const d=T.days.find(x=>x.date===sel)||T.days[0],i=+v,s=d.steps[i];if(!s)return;const first=i===firstOf(d.steps),f=fixedTime(d,i),fly=ahead(s)||s.cat==='Transport',t=schedule(d),k=d.steps.slice(0,i).findLastIndex(placed),p=d.steps[k];
 const say=v=>{const e=$('#leavesay');if(first){const t=v?departAt(d,v):null;return e.textContent=t==null?'':`Il faut partir de l’hôtel à ${hm(t)}${ahead(s)?', pour y être 2 h avant':''}.`}
  if(!v||!p||!placed(s))return e.textContent='';const go=toMin(v)-(leg(p,s)?.min||0)-ahead(s),end=t[k]+stay(p),who=sleeps(p)?'l’hôtel':`«\u00a0${p.name}\u00a0»`;
  e.textContent=go<0?'':`Il faut quitter ${who} à ${hm(go)}${ahead(s)?', pour y être 2 h avant':''}.${end-go>10?` C’est plus tôt que prévu : tu y es jusqu’à ${hm(Math.round(end/5)*5%1440)}.`:''}`};
 S.innerHTML=`<form><h2 tabindex="-1" autofocus>${ahead(s)?'Heure du décollage':fly?first?'Heure du premier trajet':'Heure du trajet':'Heure d’arrivée'}</h2><div class="field"><span>${esc(s.name)}</span><span class="nudge"><button type="button" data-a="nudge" data-v="-15" aria-label="15 minutes plus tôt">−15</button><input type="time" id="arrive" aria-label="Heure" required value="${f||clock(Math.round(t[i]/5)*5%1440)}"><button type="button" data-a="nudge" data-v="15" aria-label="15 minutes plus tard">+15</button></span></div><p id="leavesay" aria-live="polite"></p><div class="foot"><button class="big">Enregistrer</button></div>${f&&!fly?'<button type="button" class="ghost" data-a="leavefree">Laisser l’app choisir</button>':''}</form>`;
 S.setting={d,s};const e=$('#arrive');say(e.value);e.oninput=()=>say(e.value);S.querySelector('form').onsubmit=x=>{x.preventDefault();if(e.value)setLeave(e.value)};S.showModal();
}
/* sans heure précise, l'étape garde son moment de la journée */
const momentOf=t=>{const m=toMin(t);return m<720?'Matin':m<840?'Midi':m<1050?'Après-midi':m<1140?'Fin de journée':'Soir'};
function setLeave(v){
 const{d,s}=S.setting||{};if(!s||!d.steps.includes(s))return;const undo=undoAll(),l=d.steps;relabel(d);
 if(s===l[firstOf(l)]&&!hour(s)){if(v)d.start=v;else delete d.start}
 else{s.time=v||(s===l[firstOf(l)]?'Matin':momentOf(hour(s)));if(v&&misplaced(l,s)){l.splice(l.indexOf(s),1);insert(l,s)}}relabel(d);
 S.close();save();render();toast(v?'Heure enregistrée.':'L’app choisit l’heure.',undo);
}
function leaveText(d,i){
 const s=d.steps[i],h=fixedTime(d,i);if(!h)return`Vers ${hm(Math.round(schedule(d)[i]/5)*5%1440)}`;
 const m=toMin(h)-nowMin(),t=(leg(before_(d,i),s)?.min||0)+ahead(s),r=m-t;
 return t?r<=0?'Pars maintenant':r<180?`Pars dans ${mins(r)}`:`Pars à ${hm(toMin(h)-t)}`:m<180?`Dans ${mins(m)}`:`À ${hm(h)}`;
}
const travelText=l=>l?`${l.sure?'':'environ '}${mins(l.min)} ${HOW[l.mode]}`:'';
function openText(d,s){const l=slots(hoursOf(s)?.h,d.date,s);return!l?'':!l.length?'Semble fermé ce jour-là':slotText(l).startsWith('ouvert')?'Ouvert 24 h/24':`Ouvert jusqu’à ${l.at(-1)[1]>=2880?'tard':hm(l.at(-1)[1])}`}
/* heure de début à côté de chaque étape : choisie, ou estimée d'après les trajets et le temps sur place */
const startAt=(d,i,t=schedule(d))=>{const f=fixedTime(d,i);return f?`<b>${hm(f)}</b>${ic('lock',13)}<span class="sr"> heure fixée</span>`:`<span class="sr">vers </span>${hm(Math.round(t[i]/5)*5%1440)}`};
const subText=(d,s)=>[moment(s)?'':s.time,stayText(s),openText(d,s)].filter(Boolean).map((x,i)=>i?x[0].toLowerCase()+x.slice(1):x[0].toUpperCase()+x.slice(1)).join(', ');
/* « long » : dans la fiche, où la durée du trajet n'est écrite nulle part ailleurs */
const goLink=(d,i,c='',long)=>{const s=d.steps[i],l=leg(before_(d,i),s);return`<a class="btn ${c||'big'}" target="_blank" rel="noopener" href="${goto_(s,GMODE[l?.mode]||'transit')}"><span>Y aller${long&&l?', '+travelText(l):''}</span>${ic('out',20)}</a>`};
const alertLine=i=>`<p class="warn" data-al="${i}" hidden></p>`;
/* étape passée, même plus tôt dans la journée : plus rien à réserver */
const bookGone=(d,s)=>d.date<today_()||d.date===today_()&&stepState(d,d.steps.indexOf(s))==='done';
const bookLine=(d,s,done)=>s.booking&&(done.includes(resa(d,s))||!bookGone(d,s))?`<span class="todo${done.includes(resa(d,s))?' ok':''}">${ic(done.includes(resa(d,s))?'check':'ticket',16)} ${esc(s.booking)}</span>`:'';

/* ---- cadre commun ---- */
let lastView='';
const TABS=[['jour','step','Step'],['voyage','days','Voyage'],['outils','tools','Outils']];
/* ancien nom d'un type (version 97) */
const renamed=t=>[...t.days.flatMap(d=>d.steps),...t.wishes||[]].forEach(s=>{if(s.cat==='Épicerie')s.cat='Supermarché'});
function render(){
 /* les modèles, ouverts depuis « Nouveau voyage » : pas encore de voyage */
 if(!T){if(tab!=='explorer')return home();N.innerHTML='';document.body.dataset.tab=tab;trapBack();return run++,renderExplorer()}
 renamed(T);
 if(tab==='carte')tab='jour';trapBack();if(!onDay())closeMap();if(tab!=='explorer')closeExplorer();placing=null;sim=today_();
 /* fondu seulement quand on change d'écran ou de jour, pas à chaque mise à jour */
 arriving([tab,sel,edit].join());
 const d=T.days.find(x=>x.date===sel)||T.days[0],here=onDay()||tab==='explorer'&&/jour|prog/.test(xpFrom.tab)?'jour':tab==='explorer'?xpFrom.tab:tab;document.body.dataset.tab=tab;
 N.innerHTML=TABS.map(([k,i,l])=>`<button data-a="tab" data-v="${k}" class="${k===here?'on':''}" ${k===here?'aria-current="page"':''}>${ic(i,24)}${l}</button>`).join('');
 requestAnimationFrame(placeToast);
 if(tab==='outils')return run++,renderTools();if(tab==='explorer')return run++,renderExplorer();
 if(onDay())renderDay(d);else renderTrip(d);
 photos();refreshAlerts(d);weather(d);ferieZones();
 const live=onDay()&&!edit;if(live&&!mapAll)measureDay(d);else run++;if(live)hoursDay(d);
}
const range=t=>{const a=t.days[0].date,z=t.days.at(-1).date;return a===z?fr(a,{day:'numeric',month:'long',year:'numeric'}):`Du ${fr(a,{day:'numeric',...(a.slice(0,7)===z.slice(0,7)?{}:{month:'long'})})} au ${fr(z,{day:'numeric',month:'long',year:'numeric'})}`};

/* ---- à préparer ---- */
const todos=()=>[...T.days.flatMap(d=>d.steps.filter(s=>s.booking).map(s=>({past:bookGone(d,s),k:resa(d,s),t:esc(s.name),s:`${esc(s.booking)}, ${fr(d.date,{weekday:'short',day:'numeric',month:'short'})}`}))),...T.checklist.map((c,i)=>({k:c,t:esc(c),i}))];
const checkBox=(x,done,del)=>`<div class="check"><label><input type="checkbox" data-k="${esc(x.k)}" ${done.includes(x.k)?'checked':''}><span>${x.t}${x.s?`<small>${x.s}</small>`:''}</span></label>${del&&x.i!=null?`<button class="x" data-a="delitem" data-v="${x.i}" aria-label="Retirer ${x.t}">✕</button>`:''}</div>`;

/* ---- Voyage ---- */
/* tout le voyage en lignes ; le jour touché se dévoile avec une photo et ses étapes */
let part='',shown=null;/* shown : jour ouvert, '' si tout est refermé, null au premier affichage */
const dayStops=d=>{const all=d.steps.filter(s=>typeOf(s)!=='move');return all.length?all:d.steps};
const openDay=()=>shown??(T.days.at(-1).date<today_()?'':(T.days.find(d=>d.date>=today_()&&d.steps.length)||{date:''}).date);
const placeName=d=>d.title||d.city||'';
/* la photo du jour : un lieu en extérieur si possible, celui où l'on reste le plus */
const dayFace=d=>dayStops(d).filter(pic).sort((a,b)=>(typeOf(b)==='out')-(typeOf(a)==='out')||stay(b)-stay(a))[0];
/* premier et dernier jour sans photo : un dessin du trajet plutôt qu'une couleur unie */
const PLANE='<path d="M21 16v-2l-8-5V3.500a1.500 1.500 0 0 0-3 0V9l-8 5v2l8-2.500V19l-2 1.500V22l3.500-1 3.500 1v-1.500L13 19v-5.500z" transform="translate(-11.500 -12)" fill="#fff"/>',CASE='<path d="M5 9h14v11H5zM9 9V5h6v4M9 9v11M15 9v11"/>';
function tripScene(d,later){
 const n=T.days.indexOf(d),end=n===T.days.length-1&&n>0;if(n&&!end)return'';
 const l=norm(d.steps.filter(s=>s.cat==='Transport').map(s=>s.name).join(' ')),v=/\b(train|gare|tgv|eurostar|ouigo|intercites)\b/.test(l)?'tube':/\b(voiture|route|peage|location)\b/.test(l)?'car':/\b(ferry|bateau|port)\b/.test(l)?'boat':/\b(bus|car|flixbus)\b/.test(l)?'bus':l||T.travel?.from||T.travel?.to?'plane':'';
 const arc=end?'M196 66Q292 62 358 112':'M288 150Q330 146 356 106',[x,y]=end?[358,112]:[356,106],face=v==='plane'?`<g transform="translate(${x} ${y}) rotate(${end?132:50}) scale(2.300)">${PLANE}</g>`:`<g transform="translate(${x} ${y})"><circle r="25" fill="#fff"/><g transform="scale(1.350) translate(-12 -12)" fill="none" stroke="${end?'#2448c8':'#c23422'}" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round">${v?ICONS[v]:CASE}</g></g>`;
 return`<svg class="scene_${later?' later':''}${end?' end':''}" viewBox="0 0 400 160" preserveAspectRatio="xMaxYMid meet" aria-hidden="true"><rect x="-1200" y="-300" width="1700" height="800" fill="${end?'#2448c8':'#c23422'}"/><circle cx="${end?250:236}" cy="${end?150:158}" r="92" fill="${end?'#3d6bff':'#ff5a4e'}" opacity=".55"/><g fill="#fff" opacity=".22"><path d="M36 48a13 13 0 0 1 13-13 18 18 0 0 1 34-3 14 14 0 0 1 3 27H47A12 12 0 0 1 36 48z"/><path d="M150 30a8 8 0 0 1 8-8 12 12 0 0 1 22-2 9 9 0 0 1 2 18h-24a8 8 0 0 1-8-8z" transform="translate(-30 40)"/></g><path class="arc_" d="${arc}" fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round" stroke-dasharray=".1 9"/><g class="mob_">${face}</g></svg>`;
}
function dayInside(d){
 const f=dayFace(d),l=dayStops(d),t=schedule(d),k=T.days.indexOf(d),n=placeName(d),big=esc(n||cap(fr(d.date,{weekday:'long',day:'numeric'}))),place=n&&d.title&&d.city?esc(d.city)+', ':'';
 return`<div class="open_"><div class="bann ${typeOf(f||l[0])}" ${f?.photo?`data-p="${esc(f.photo.u)}"`:f?`data-w="${esc(f.name)}"`:''} data-big>${tripScene(d,!!f)}<button class="fold_" data-a="unfold" data-v="${esc(d.date)}" aria-expanded="true"><b>${big}</b><small>${n?place+cap(fr(d.date,{weekday:'long',day:'numeric',month:'long'})):`${l.length} step${l.length>1?'s':''}`}${toBook(d)?`, ${toBook(d)} à réserver`:''}${ferieChip(d)}</small></button><button class="see_" data-a="openday" data-v="${esc(d.date)}">${l.length?'Voir les steps':'Voir la journée'}</button></div>
 <div class="stops_${l.length>4?' many':''}">${l.map(s=>{const i=d.steps.indexOf(s);return`<button data-a="mapstep" data-v="${k}-${i}">${thumb(s,'rond')}<span class="k ${typeOf(s)}">${startAt(d,i,t)}</span><span class="nm_">${esc(s.name)}</span></button>`}).join('')}</div></div>`;
}
const toBook=x=>{const done=checks();return x.date<today_()?0:x.steps.filter(y=>y.booking&&!done.includes(resa(x,y))&&!bookGone(x,y)).length};
function dayRow(x){
 const on=x.date===openDay()&&x.steps.length>0,n=placeName(x),w=fr(x.date,{weekday:'long'}),left=toBook(x),c=x.steps.length?`${x.steps.length} step${x.steps.length>1?'s':''}`:'libre';
 return`<div class="day_${on?' deplie':''}${x.date===sim?' today':''}${x.date<sim?' past':''}" data-day="${esc(x.date)}"><div class="fold head_"><div><button class="dayhead" data-a="${x.steps.length?'unfold':'openday'}" data-v="${esc(x.date)}" ${x.steps.length?'aria-expanded="false"':''}><span class="num_">${+x.date.slice(8)}</span><span class="txt"><b>${n?esc(n):cap(w)}${ferieChip(x)}</b>${left?`<small class="red">${left} à réserver</small>`:''}</span><small>${n?cap(w)+(x.steps.length?'':', libre'):cap(c)}</small></button></div></div><div class="fold in_"><div>${on?dayInside(x):''}</div></div></div>`;
}
/* ouvre ou referme un jour sans refaire l'écran : la page garde sa place */
function unfold(date){
 const was=openDay();shown=was===date?'':date;
 for(const e of V.querySelectorAll('.day_')){const on=e.dataset.day===shown,box=e.querySelector('.in_>div');if(on&&!box.firstChild){box.innerHTML=dayInside(T.days.find(d=>d.date===shown));box.querySelectorAll('[data-p],[data-w]').forEach(portray);box.offsetHeight}
  e.classList.toggle('deplie',on);if(on||e.dataset.day===was&&!on&&!shown)e.querySelector(on?'.fold_':'.dayhead')?.focus({preventScroll:true})}
 if(shown)pushDays();
 /* le jour ouvert reste entier à l'écran */
 if(shown)setTimeout(()=>{const e=V.querySelector('.day_.deplie'),q=e?.getBoundingClientRect();if(!q)return;const top=$('.topbar')?.getBoundingClientRect().bottom||0,low=innerHeight-150,d=q.top<top+10?q.top-top-10:q.bottom>low?Math.min(q.bottom-low,q.top-top-10):0;if(Math.abs(d)>4)scrollBy({top:d,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})},380);
}
const backPart=()=>`<button class="plain backto" data-a="part" data-v="">${ic('back',20)} Voyage</button>`;
function renderTrip(d){
 const kept=$('.c-days')&&rollTop(),open=['.manage'].filter(q=>$(q)?.open),n=Math.round((day_(T.days[0].date)-day_(sim))/864e5),past=T.days.at(-1).date<sim;
 V.innerHTML=`${sampleBar()}<div class="voyage" data-part="${part}">
 <section class="c-days"><div class="head"><small>${past?'Voyage terminé':n>0?n===1?'On part demain':`On part dans ${n} jours`:'En ce moment'}</small><span><button class="plain" data-a="${guest()?'tryleave':'home'}">${guest()?'Quitter l’essai':'Mes voyages'}</button>${T.days.some(x=>x.steps.length)||wishes().length?`<button class="round seekbtn" data-a="seek" aria-label="Chercher dans le voyage">${ic('find',21)}</button>`:''}</span></div>
  <h1 class="${sized(T.name)}">${esc(T.name)}, ${key_('out',days_(T.days.length))}.</h1>${newsBox()}<div id="movebox"></div><div class="dlist">${T.days.map(dayRow).join('')}</div>
  <div class="parts"><button class="go_" data-a="part" data-v="envies">Envies</button><button class="go_" data-a="part" data-v="infos">Infos</button><button class="more_" data-a="addday" aria-label="Ajouter un jour">${ic('more')}</button></div></section>
 <section class="c-prep"><div class="p-envies">${backPart()}${wishBox()}${ideaBox()}</div><div class="p-infos">${backPart()}${infosBox()}</div></section></div>`;
 for(const q of open){const e=$(q);if(e)e.open=true}if(kept)scrollTo(0,kept);paintMoving();
}
const lineBtn=(a,i,t,s='',v='')=>`<button class="info" data-a="${a}" data-v="${v}">${ic(i)}<span><b>${t}</b>${s?`<small>${s}</small>`:''}</span>${ic('next',18)}</button>`;
const movesText=()=>{const l=MOVES.filter(m=>moves().includes(m[0])).map(m=>m[1].toLowerCase());return`${l.length?l.join(', '):'marche seulement'}${l.length?`. À pied jusqu’à ${walkMax()} min`:''}${prefer()?'. '+PREFS.find(x=>x[0]===prefer())[1]:''}`.replace(/^./,x=>x.toUpperCase())};
/* choix des transports utilisés pour les temps de trajet et les propositions d'ordre */
function movesForm(){
 const london=norm(T.city)==='londres'||T.days.some(d=>norm(d.city)==='londres'||d.steps.some(x=>placed(x)&&inLondon(x)));
 form('Moyens de transport',[{html:`<p>Coche ce que tu veux utiliser. Le reste est exclu des trajets proposés.</p><div class="moves">${MOVES.map(([k,l,t,i])=>`<label>${ic(i)}<span><b>${l}</b>${t&&(london||!/Londres/.test(t))?`<small>${t}</small>`:''}</span><input type="checkbox" name="m_${k}" ${moves().includes(k)?'checked':''}></label>`).join('')}</div>`},['walk','Marcher jusqu’à','','walk'],{html:`<div class="field"><span>Je préfère</span>${chips('prefer',PREFS.map(([k,t])=>[k||'vite',t]),prefer()||'vite')}</div>`},{html:'<p><small>En dessous de cette durée, le trajet est proposé à pied. Au-dessus, l’app choisit parmi les moyens cochés selon ta préférence. Les trajets que tu as choisis toi-même ne changent pas. Les lignes et horaires sont connus dans beaucoup de villes ; ailleurs, la durée est estimée et marquée « environ ».</small></p>'}],v=>{
  const l=MOVES.map(m=>m[0]).filter(k=>v['m_'+k]),w=+v.walk;
  if(l.join()===MOVES0.join())delete T.moves;else T.moves=l;if(w===25)delete T.walk;else T.walk=w;if(v.prefer==='vite'||!v.prefer)delete T.prefer;else T.prefer=v.prefer;
  save();render();toast('Les trajets vont être recalculés.');
 });
}
function infosBox(){
 const t=T.travel||{},on=SYNC&&shared(id);
 const trajet=[t.from||t.to?[t.from,t.to].filter(Boolean).join(' → ')+(t.dep?`, ${t.dep}`:''):'',t.rdep?`Retour à ${t.rdep}`:'',[t.hotel,t.hotelAddr].filter(Boolean).join(', ')].filter(Boolean).map(esc);
 const todo=todos().filter(x=>!x.past),ok=todo.filter(x=>checks().includes(x.k)).length;
 const grp=(t,...l)=>{l=l.filter(Boolean);return l.length?`<section class="grp_"><h3>${t}</h3>${l.join('')}</section>`:''},line=(ok,...a)=>ok?lineBtn(...a):'',mine=local()[id]&&(!published[id]||changed());
 return`<div><h2>Infos pratiques</h2>
 ${grp('Avant de partir',lineBtn('toprep','check','À préparer',todo.length?`${ok} sur ${todo.length}`:'Rien pour l’instant'),lineBtn('travel','bed','Vol et hôtel',trajet.join('<br>')||'À compléter'),...T.info.map((x,n)=>lineBtn('info','info',esc(x.title),esc(x.text)+(secret?.[x.ref]?`<br><b>${esc(secret[x.ref])}</b>`:''),n)),`<div class="row"><button class="plain" data-a="info" data-v="-1">${ic('more',18)} Ajouter une info</button>${T.secret&&!secret?`<button class="plain" data-a="unlock">${ic('unlock',18)} Afficher les codes</button>`:''}</div>`)}
 ${grp('Se déplacer',lineBtn('moves','tube','Moyens de transport',esc(movesText())),line(T.days.some(x=>x.steps.some(placed)),'mapall','map','Tout sur la carte',range(T)))}
 ${grp('Partager',SYNC?`<button class="info" data-a="group">${ic('people')}<span><b>${on?'Voyage à plusieurs':'Inviter quelqu’un'}</b>${on?`<small id="syncstate">${esc(syncState||'Partagé')}</small>`:''}</span>${ic('next',18)}</button>`:'',albumLine(),line(poster.any(),'poster','share','Partager le tracé','L’affiche du voyage ou une journée','tout'),lineBtn('share','paste','Envoyer une copie'))}
 ${grp('Compte et protection',SYNC&&ACCOUNTS?lockLine()||lineBtn('locktrip','lock','Protéger par un mot de passe'):'',accountLine())}
 <details class="manage more"><summary>Gérer ce voyage</summary>${lineBtn('rename','edit','Nom et dates')}${lineBtn('where','site','Destination et monnaie')}${line(T.days.some(canTrade),'trade','sort','Échanger deux jours')}${lineBtn('versions','past','Revenir en arrière')}${lineBtn('offline','photo','Garder les photos hors ligne')}${lineBtn('dup','days','Dupliquer')}${lineBtn('export','save','Sauvegarder ce voyage')}${mine?`<button class="ghost danger" data-a="remove">${published[id]?'Annuler mes modifications':'Supprimer ce voyage'}</button>`:''}</details></div>`;
}
function count(){const all=[...V.querySelectorAll('[data-k]')].filter(x=>!x.closest('.gonelist,.hub')),n=all.filter(x=>x.checked).length,b=$('#done');if(b)b.textContent=all.length?`${n} sur ${all.length}`:''}

/* ---- Mes voyages ---- */
function homePhrase(l){
 const t=l[0]?.[1];if(!t)return`Où ${key_('eat','pars-tu')} ?`;const n=Math.round((day_(t.days[0].date)-day_(today_()))/864e5),name=esc(t.name);
 return n>0?`${name}, ${key_('eat',n===1?'demain':`dans ${n} jours`)}.`:`${name}, ${key_('eat','en ce moment')}.`;
}
function home(){
 /* une mise à jour du compte ne ferme pas les modèles */
 if(!T&&tab==='explorer'&&!locked())return;if(tab==='explorer')tab='jour';
 run++;ls.set('last','');T=null;id='';trapBack();closeStream();closeMap();closeExplorer();N.innerHTML='';document.body.dataset.tab='home';if(locked())return loginPage();arriving('home');
 const now=today_(),all={...published,...local()},mine=Object.keys(local()).length,last=ls.get('backup',''),late=mine&&(!last||last<add(now,-30));
 const list=Object.entries(all).sort(([,a],[,b])=>{const x=a.days.at(-1).date<now,y=b.days.at(-1).date<now;return x-y||(x?-1:1)*a.days[0].date.localeCompare(b.days[0].date)});
 /* le prochain voyage en grand, les suivants en lignes, les anciens à part */
 const card=([k,t],i)=>{const n=Math.round((day_(t.days[0].date)-day_(now))/864e5),s=cover(t),over=t.days.at(-1).date<now,big=!i&&!over;
  return`<button class="trip${big?'':' row'}" data-a="open" data-v="${esc(k)}"><span class="cover" ${s?.photo?`data-p="${esc(s.photo.u)}"`:`data-w="${esc(s?.name||t.city||t.country||t.name)}" ${big?'data-big':''}`}>${ic('site',big?56:26)}</span><span class="txt"><b>${esc(t.name)}</b><small>${range(t)}</small>${(over||big)&&!(SYNC&&shared(k))?'':`<small class="${over?'':n>0?'':'live'}">${[over||big?'':n>0?`On part dans ${n} jour${n>1?'s':''}`:'En cours',SYNC&&shared(k)?over||big?'Voyage à plusieurs':'voyage à plusieurs':''].filter(Boolean).join(', ')}</small>`}</span></button>`};
 const old=list.filter(([,t])=>t.days.at(-1).date<now),next=list.slice(0,list.length-old.length),cards=next.map(card).join('')+(ACCOUNTS?waitingCards():'');
 const keep=`<div class="two"><button data-a="backup">${ic('save',20)} Sauvegarder</button><button data-a="restore">${ic('load',20)} Importer</button></div>`;
 V.innerHTML=`<div class="homepage home"><header><small>Mes voyages</small><h1>${!cards&&!old.length&&!(account()&&!account().base)?`Ton ${key_('out','premier step')} t’attend.`:homePhrase(next)}</h1></header><div class="trips">${welcomeCard()}${cards||(old.length?'<p class="sub">Aucun voyage à venir.</p>':account()&&!account().base?waitM('Récupération de tes voyages…'):firstArt())}${old.length?`<h2>Voyages passés</h2>${old.map(x=>card(x,1)).join('')}`:''}</div><div class="actions"><button class="big" data-a="new">${ic('more')} Créer un voyage</button>${list.length?'':sampleButton()}${SYNC?`<button class="wide" data-a="join">${ic('people',20)} Rejoindre un voyage</button>`:''}${askAccount()?'':accountLine()}${installRow()}${account()?`<details class="more"><summary>Sauvegarde sur cet appareil</summary><p><small>Tes voyages sont déjà dans ton compte. Un fichier te donne une copie de plus.</small></p>${keep}</details>`:`${keep}<p id="saved"><small>${!mine?'Tes voyages sont enregistrés sur cet appareil.':late?'Tes voyages ne sont que sur cet appareil. Garde une copie : Safari peut les effacer si tu n’ouvres pas le site pendant longtemps.':`Dernière sauvegarde : ${fr(last)}.`}</small></p>`}</div></div>`;
 photos();
}

S.addEventListener('input',e=>{const f=e.target;if(f.name!=='duration'||!S.staying)return;const{d,s}=S.staying;s.duration=f.value.trim();save();refreshAlerts(d)});
S.addEventListener('close',()=>{if(!S.open)S.staying=null});

/* ---- fiche d'une étape ---- */
function sheet(d,i){
 const s=d.steps[i],p=before_(d,i),q=d.steps.slice(i+1).find(placed),a=leg(p,s),b=q&&leg(s,q);
 const hop_=(x,l)=>{const k=d.steps.indexOf(x),t=`${esc(x.name)}, ${travelText(l)}`;return k<0?t:`<button class="plain" data-a="step" data-v="${k}"><span>${t}</span>${ic('next',16)}</button>`},rows=[['Avant',a&&hop_(p,a)],['Après',b&&hop_(q,b)],['Réserver',esc(s.booking)],['Notes',esc(s.tip)],['Horaires notés',esc(s.hours)],['Prix',esc(s.price)],['Prix et options',esc(s.eat)],['Adresse',esc(s.address)],['Code',esc(secret?.[s.ref])],['Description',esc(s.desc)],['Histoire',esc(s.story)]].filter(x=>x[1]);
 const t=typeOf(s),from=schedule(d)[i],f=fixedTime(d,i),m=stay(s),h=hm(f||Math.round(from/5)*5%1440);
 S.innerHTML=`<div class="cover ${t}${s.photo||pic(s)?'':' nopic'}" ${s.photo?`data-p="${esc(s.photo.u)}"`:pic(s)?`data-w="${esc(s.name)}" data-big`:''}>${ic(stepIcon(s),64)}</div>${crossBtn()}<div class="inner"><section class="card glass"><small>${cap(fr(d.date))}${m?`, de ${h} à ${hm(Math.round((from+m)/5)*5%1440)}`:''}</small><h1 tabindex="-1" class="${sized(s.name)}">${esc(s.name)}, ${bookGone(d,s)?key_(t,`${f?'à':'vers'} ${h}`):key_(t,`${f?'à':'vers'} ${h}`).replace('<em ',`<em data-a="leaveat" data-v="${i}" role="button" tabindex="0" aria-label="Changer l’heure, ${h}" `)}.</h1><p class="warn" hidden id="ficheal"></p><div id="wk">${s.about?`<p>${esc(s.about)}</p>`:''}${s.photo?`<span class="by">Photo : ${credit(s.photo)}</span>`:''}</div>${goLink(d,i,'big',true)}
  ${placed(s)?'':`<button class="wide" data-a="place" data-v="${T.days.indexOf(d)}-${i}">Placer sur la carte</button>`}${guessStay(s)||s.duration?`<div class="field"><span>Temps sur place</span>${stepper(s)}</div>`:''}${hoursLine(d,s)}<dl>${rows.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${placed(s)?`<button class="plain" data-a="place" data-v="${T.days.indexOf(d)}-${i}">${ic('map',20)} Corriger l’endroit sur la carte</button>`:''}<details class="more"><summary>Autres itinéraires</summary><b>Depuis ma position</b>${routes(s)}${p?`<b>Depuis « ${esc(p.name)} »</b>${routes(s,p)}`:''}</details></section></div>
  <div class="tiles glass"><button data-a="around" data-v="${i}">Autour</button><button data-a="edit" data-v="${i}">Modifier</button>${folk().length?`<button data-a="stepcost">Dépense</button>`:''}</div>`;
 const w=alertsOf(d).filter(x=>x.i===i).map(x=>x.t);if(w.length){const e=$('#ficheal');e.hidden=false;e.innerHTML=ic('alert',16)+' '+w.map(esc).join('<br>')}
 S.staying={d,s};S.showModal();S.querySelector('.card h1').focus({preventScroll:true});S.scrollTop=0;photos();
 const box=$('#wk'),fold=()=>{const p=box.querySelector('p');if(!p)return;p.classList.add('court');if(p.scrollHeight<p.clientHeight+4)return p.classList.remove('court');const b=document.createElement('button');b.type='button';b.className='plain suite_';b.textContent='Lire la suite';b.onclick=()=>{p.classList.remove('court');b.remove();p.tabIndex=-1;p.focus({preventScroll:true})};p.after(b)};if(pic(s)&&!s.about)wiki(s.name).then(w=>{if(w?.extract)box.innerHTML=`<p>${esc(w.extract)}</p><small>Texte et photo : Wikipédia</small>`;if(w?.extract&&S.staying?.s===s)fold()});
}
/* adresse de l'hôtel, demandée au moment où elle sert */
function hotelForm(day){
 const d=day?.steps?day:curDay(),n=T.days.indexOf(d),l=T.days.slice(0,n).flatMap(x=>x.steps).filter(sleeps),eve=T.days[n-1],town=eve?.city,now=n?nightOf(n-1):{},s=now.step||(town?null:l.at(-1)),h=town&&T.hotels?.[norm(town)];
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
 unfold:(b,v)=>unfold(v),part:(b,v)=>{part=v;$('.voyage').dataset.part=v;scrollTo(0,0);(v?V.querySelector(`.p-${v} .backto`):$('.go_'))?.focus({preventScroll:true})},
 showpast:()=>{const d=curDay(),k=pastKey(d);pastOpen=pastOpen===k?'':k;render();V.querySelector('.pastrow button')?.focus({preventScroll:true})},
 leaveat:leaveSheet,leavefree:()=>setLeave(''),
 openday:(b,v)=>{sel=v;edit=false;tab='prog';mapAll=false;lastDay='';render();scrollTo(0,0)},
 hotel:()=>hotelForm(),moves:()=>{if(S.open)S.close();movesForm()},stay:changeStay,organize:()=>{tab='prog';edit=true;mapAll=false;render();scrollTo(0,0)},
 toprep:()=>{toolFrom=tab==='voyage';tab='outils';tool='liste';render();scrollTo(0,0)},...dayScreen
};
