/* page d'accueil : les écrans d'exemple s'essaient vraiment. Chaque écran a son état et son dessin ; le même est montré dans la page (téléphone) et dans le grand téléphone (ordinateur) */
const essais=(()=>{
 const nb='\u00a0',tap=(k,html,on,cls='',label='')=>`<button type="button" data-e="${k}" class="${cls}" ${on===undefined?'':`aria-pressed="${on}"`} ${label?`aria-label="${label}"`:''}>${html}</button>`,near=(m,s)=>Math.ceil(m/s)*s;
 const S0={on:['castelo','luzia','alfama'],last:''},S1={t:toMin('12:05')},S2={kind:0,got:[]},S3={n:0},S4={by:0},S5={paid:[1,2,0],extra:0};
 /* 1 : les envies prennent leur place, les heures se recalculent. clé, type, nom, durée, marche pour y aller, photo, pas avant */
 const POOL=[['castelo','out','Castelo',90,0,'castelo'],['luzia','out','Santa Luzia',30,6,'luzia'],['alfama','eat','Déjeuner à Alfama',60,5,'alfama',750],['aljube','in','Museu do Aljube',45,8,''],['glace','eat','Glace au Rossio',20,9,'']];
 const place=()=>{
  let t=toMin('09:30');const l=POOL.filter(p=>S0.on.includes(p[0])),at=l.map((p,i)=>{t=Math.max(p[6]||0,i?near(t+p[4],15):t);const s=t;t+=p[3];return s}),tight=l.length>3;
  return`<b class="t">${l.length?`${cap(few(l.length,'une étape','étapes'))}, <em class="k out">fini vers ${hm(near(t,5))}</em>.`:'Une journée libre.'}</b><span class="chips_">${POOL.map(p=>tap('0:'+p[0],`${ic(S0.on.includes(p[0])?'check':'more',16)}${p[2].replace('Déjeuner à ','')}`,S0.on.includes(p[0]))).join('')}</span><div class="line${tight?' serre':''}">${l.map((p,i)=>`${i?demoHop(p[4]+nb+'min'):''}${demoStep(p[1],hm24(at[i]),p[2],mins(p[3])+' sur place',p[5],i?'rest':'none',i<l.length-1?'rest':'none').replace('class="item',`class="${S0.last===p[0]?'neuf ':''}item`)}`).join('')}</div>`;
 };
 const hm24=m=>`${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
 /* 2 : l'heure avance, on marche sur la carte. type, nom, début, durée, marche, photo */
 const DAY=[['out','Castelo','09:30',90,0,'castelo'],['out','Santa Luzia','11:15',30,6,'luzia'],['eat','Déjeuner à Alfama','12:30',60,5,'alfama'],['in','Museu do Aljube','14:15',60,8,''],['out','Praça do Comércio','16:00',45,12,'']].map(d=>[...d.slice(0,2),toMin(d[2]),...d.slice(3)]);
 const ROAD=TOUR_PATH.slice(1).split('L').map(p=>p.split(' ').map(Number)),LEN=ROAD.reduce((a,p,i)=>[...a,i?a[i-1]+Math.hypot(p[0]-ROAD[i-1][0],p[1]-ROAD[i-1][1]):0],[]);
 const PIN=TOUR_PINS.map(([x,y])=>{let b=0,m=1e9;ROAD.forEach((p,i)=>{const d=Math.hypot(p[0]-x,p[1]-y);if(d<m){m=d;b=i}});return LEN[b]/LEN.at(-1)});
 function moment_(){
  const t=S1.t,i=DAY.findLastIndex?.(d=>d[2]<=t)??0,a=DAY[i],n=DAY[i+1],end=a[2]+a[3],go=n&&n[2]-n[4];
  if(!n)return{i,go:i,f:PIN[i],big:`<em class="k ${a[0]}">Tu y es</em>`,sub:`${a[1]}, jusqu’à ${hm(end)}`};
  if(t<end)return{i,go:i,f:PIN[i],big:`<em class="k ${a[0]}">Profite</em>`,sub:`${a[1]}, jusqu’à ${hm(end)}`};
  if(t<go)return{i,go:i+1,f:PIN[i],big:`Pars dans <em class="k ${n[0]}">${mins(go-t)}</em>`,sub:`${n[1]}, ${n[4]}${nb}min à pied`};
  return{i,go:i+1,f:PIN[i]+(PIN[i+1]-PIN[i])*(t-go)/n[4],big:`<em class="k ${n[0]}">En route</em>`,sub:`${n[1]}, arrivée à ${hm(n[2])}`};
 }
 const dayLine=m=>{const o=m.go>=3?1:0;return`<span class="hline">${DAY.slice(o,o+4).map(([c,,h,,,p],k)=>{const j=k+o,s=j<m.go?'done':j===m.go?'go':'';return`<span class="hst ${s}"><i class="dot"></i><span class="bub">${shot(c+' rond',p)}<b class="${s==='go'?'go':s?'':c}">${s==='done'?'Fait':hm(h)}</b></span></span>`}).join('')}</span>`};
 const pan=m=>{const[x,y]=geste.cut(ROAD,0,Math.max(.001,m.f)).at(-1);return{x,y,css:`translate(${-geste.cl(x/7.6,27,73)}%,${-geste.cl(y/6.8,21,79)}%)`}};
 const clock=()=>{const m=moment_(),p=pan(m);return`<span class="bout pan"><span style="transform:${p.css}">${PLAN_IMG}<svg viewBox="0 0 760 680"><path class="halo" pathLength="1" d="${TOUR_PATH}"/><path class="way" pathLength="1" d="${TOUR_PATH}"/><path class="fait__" pathLength="1" d="${TOUR_PATH}" style="stroke-dasharray:${m.f} 2"/>${TOUR_PINS.map(([x,y],i)=>`<circle class="dot ${DAY[i][0]}" cx="${x}" cy="${y}" r="12"/>`).join('')}<circle class="moi" cx="0" cy="0" r="13" style="transform:translate(${p.x}px,${p.y}px)"/></svg></span></span><span class="dcard"><span><b class="t">${m.big}</b><small>${m.sub}</small></span><span class="goround">${ic('out',26)}</span></span><label class="temps"><span>Il est <b>${hm(S1.t)}</b></span><input type="range" data-e="1" min="570" max="975" step="5" value="${S1.t}" aria-label="Heure de la journée" aria-valuetext="${hm(S1.t)}"></label><div class="ligne_">${dayLine(m)}</div>`};
 /* pendant le glissé, seul ce qui change est touché */
 function tick_(box){
  const m=moment_(),p=pan(m),q=s=>box.querySelector(s);q('.bout>span').style.transform=p.css;q('.fait__').style.strokeDasharray=`${m.f} 2`;q('.moi').style.transform=`translate(${p.x}px,${p.y}px)`;
  const put=(e,h)=>{if(e.dataset.h!==h){e.dataset.h=h;e.innerHTML=h}};put(q('.dcard .t'),m.big);put(q('.dcard small'),m.sub);put(q('.temps b'),hm(S1.t));put(q('.ligne_'),dayLine(m));const r=q('input');if(+r.value!==S1.t)r.value=S1.t;r.setAttribute('aria-valuetext',hm(S1.t));
 }
 /* 3 : autour de moi */
 const KINDS_=[['Resto','food','eat',[['Cuisine portugaise','3 min, jusqu’à 15 h'],['Table végétarienne','6 min, jusqu’à 22 h'],['Poisson grillé','8 min, jusqu’à 23 h']]],['Café','cup','eat',[['Café du belvédère','2 min, jusqu’à 20 h'],['Pâtisserie du coin','4 min, jusqu’à 19 h'],['Torréfacteur','7 min, jusqu’à 18 h']]],['Parc','tree','out',[['Jardin du port','3 min, jusqu’à 21 h'],['Square ombragé','5 min, jusqu’à 20 h'],['Jardin botanique','9 min, jusqu’à 18 h']]],['Pharmacie','cross','move',[['Pharmacie du port','2 min, jusqu’à 20 h'],['Grande pharmacie','9 min, jusqu’à 19 h'],['Pharmacie de garde','9 min, jusqu’à minuit']]]];
 const around_=()=>{const[,icon,c,l]=KINDS_[S2.kind],row=([n,s],i)=>{const k=S2.kind+'-'+i,on=S2.got.includes(k);return`<li><span class="thumb ${c}">${ic(icon,22)}</span><span><b>${n}</b><small>${on?'Dans ta journée':s.replace(/(\d) /g,'$1'+nb).replace('à ','à'+nb)}</small></span>${tap('2:'+k,ic(on?'check':'more',20),on,'rond_',(on?'Enlever ':'Ajouter ')+n)}</li>`};return`<b class="t">Autour de moi, à pied</b><span class="chips_ rang_">${KINDS_.map((k,i)=>tap('2:k'+i,k[0],i===S2.kind,'choix_')).join('')}</span><ul class="found_">${l.slice(0,2).map(row).join('')}</ul>${more_(`<ul class="found_">${row(l[2],2)}</ul>`)}`};
 /* 4 : inviter */
 const FOLK=[['Léa','a ajouté «'+nb+'Museu do Aljube'+nb+'»'],['Tom','a rejoint le voyage'],['Inès','a rejoint le voyage'],['Hugo','a rejoint le voyage']];
 const invite_=()=>{const l=FOLK.slice(0,2+S3.n);return`<b class="t">${cap(few(l.length+1,'une personne','personnes'))} dans le voyage</b><ul class="found_">${l.slice().reverse().slice(0,3).map(([n,x],i)=>`<li${S3.n&&!i?' class="neuf"':''}><span class="who">${n[0]}</span><span><b>${n}</b><small>${x}</small></span></li>`).join('')}</ul>${S3.n<2?tap('3:+','Inviter un membre',undefined,'fake calm'):tap('3:0','Tout le monde est là, recommencer',undefined,'fake calm')}${more_(demoDay('Aujourd’hui',[['out','castelo'],['out','luzia'],['eat','alfama'],['in',''],['out','']])+(S3.n?'':demoDay('Demain',[['in',''],['eat',''],['out','']])))}`};
 /* 5 : changer de moyen de transport */
 const WAYS=[['Tram','tube',35,'<span class="ligne"><i>15E</i> direction Algés</span>'],['Vélo','bike',25],['À pied','walk',85]];
 const ride=()=>{const w=WAYS[S4.by],a=toMin('16:45')+w[2],b=near(a+45+12,10);return`<b class="t">Arrivée <em class="k out">à ${hm(a)}</em>.</b><span class="chips_ rang_">${WAYS.map((x,i)=>tap('4:'+i,ic(x[1],18)+x[0],i===S4.by,'choix_')).join('')}</span><div class="line">${demoStep('out','16:00','Praça do Comércio','45 min sur place','','none')}<div class="way a-rest"><div class="hop">${w[3]||`${ic(w[1],16)} ${mins(w[2])}`}</div></div>${demoStep('out',hm24(a),'Torre de Belém','45 min sur place')}${demoHop('12'+nb+'min')}${demoStep('eat',hm24(b),'Goûter à Belém','30 min sur place','','rest','none')}</div>`};
 /* 6 : qui a payé quoi, réparti en trois */
 const WHO=['Toi','Inès','Tom'],BILLS=[['Pastéis',14.3],['Dîner',61.1],['Hôtel',194.6],['Tram',18]],eur=n=>n.toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2})+nb+'€';
 function split(){
  const l=BILLS.slice(0,3+S5.extra),c=[0,0,0];l.forEach(([,n],i)=>{const v=Math.round(n*100);c[S5.paid[i]??0]+=v});const sum=c[0]+c[1]+c[2],e=Math.floor(sum/3);for(let k=0;k<3;k++)c[k]-=e+(k<sum-3*e?1:0);
  const out=[];for(;;){const a=c.indexOf(Math.max(...c)),z=c.indexOf(Math.min(...c)),v=Math.min(c[a],-c[z]);if(v<2)break;out.push([z,a,v/100]);c[a]-=v;c[z]+=v}
  const me=out.reduce((n,[z,a,v])=>n+(a===0?v:z===0?-v:0),0),say=([z,a,v])=>`${z?WHO[z]:'Tu'} ${z?'doit':'dois'}${a===0?' te rendre':` à ${WHO[a]}`}`;
  return`<b class="t">${me>.01?`On te doit <em class="k eat" ${S5.touched?'':`data-somme="${me.toFixed(2)}"`}>${eur(me)}</em>.`:me<-.01?`Tu dois <em class="k out">${eur(-me)}</em>.`:'<em class="k eat">Vous êtes quittes</em>.'}</b><ul class="bills">${l.map(([n,v],i)=>`<li><span>${n}<small>${eur(v)}</small></span>${tap('5:'+i,(S5.paid[i]??0)?'par '+WHO[S5.paid[i]]:'par toi',undefined,'payeur p'+(S5.paid[i]??0),`${n}, payé par ${WHO[S5.paid[i]??0]}. Changer`)}</li>`).join('')}</ul><ul class="bills dus">${out.map(o=>`<li><span>${say(o)}</span><b>${eur(o[2])}</b></li>`).join('')}</ul>${S5.extra?'':tap('5:+','Ajouter une dépense',undefined,'fake')}`;
 }
 /* 7 à 10 : les petits réglages du bas de page */
 const S6={ok:[0]},S7={cur:0,v:['12','1500','20']},S8={off:false},S9={lock:false};
 const PACK=['Passeport','Chargeur','Prise'],list_=()=>{const n=S6.ok.length;return`<span class="chips_ rang_">${PACK.map((x,i)=>tap('6:'+i,ic(S6.ok.includes(i)?'check':'more',16)+x,S6.ok.includes(i))).join('')}</span><b class="etat_" role="status">${n===PACK.length?'<em class="k eat">Tout est prêt.</em>':`${n} sur ${PACK.length}`}</b><span class="jauge_"><i style="scale:${n/PACK.length} 1"></i></span>`};
 /* cours fixes, annoncés comme exemple */
 const MONEY=[['£','livres',1.17],['¥','yens',.0061],['$','dollars',.92]],worth=()=>{const n=parseFloat(S7.v[S7.cur].replace(/\s/g,'').replace(',','.'));return eur((n>0&&n<1e7?n:0)*MONEY[S7.cur][2])};
 const money=()=>{const m=MONEY[S7.cur];return`<span class="change_"><label><input data-e="7" inputmode="decimal" maxlength="7" autocomplete="off" value="${esc(S7.v[S7.cur])}" aria-label="Montant en ${m[1]}"><span>${m[0]}</span></label><b role="status">${worth()}</b></span><span class="chips_ rang_">${MONEY.map((x,i)=>tap('7:'+i,cap(x[1]),i===S7.cur,'choix_')).join('')}</span><small>Cours d’exemple.</small>`};
 const net=()=>`<button type="button" class="inter_" role="switch" aria-checked="${!S8.off}" data-e="8:s"><span>Réseau</span><i></i></button><span class="ligne8_"><span class="thumb eat rond has" style="background-image:url(apercus/alfama.webp)"></span><span><b>Déjeuner à Alfama</b><small role="status">${S8.off?'Toujours là':'À jour'}</small></span><em class="k eat" ${S8.off?'':'style="visibility:hidden"'}>${ic('check',22)}</em></span>`;
 const PLAIN=['Déjeuner à Alfama','12 h 30, avec Inès'],mess=s=>{const a='abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789+/';return Array.from({length:s},()=>a[Math.random()*a.length|0]).join('')};
 const secret=()=>`<span class="coffre_${S9.lock?' ferme':''}"><b>${S9.lock?mess(17):PLAIN[0]}</b><small>${S9.lock?mess(21):PLAIN[1].replace(/(\d) h (\d)/,'$1'+nb+'h'+nb+'$2')}</small></span><span class="chips_ rang_">${tap('9:0','Sur ton écran',!S9.lock,'choix_')}${tap('9:1','Dans la base',S9.lock,'choix_')}</span>`;
 /* l'écran d'accueil : une case vide où l'icône vient se poser */
 const S10={on:false},dock=()=>`<span class="dock_"><i></i><i></i><i></i>${tap('10:+',S10.on?`<img src="icon-180.png" width="60" height="60" alt="">`:ic('more',24),S10.on,S10.on?'pose_':'vide_',S10.on?'Enlever Mapstep de l’exemple':'Poser Mapstep sur l’écran d’exemple')}<small class="nom_">${S10.on?'Mapstep':'Touche'}</small></span><button type="button" class="fake calm" data-a="install">Voir comment faire</button>`;
 /* le texte se brouille lettre par lettre, puis se fige */
 function scramble(){if(geste.calm.matches)return;const t0=performance.now(),to=PLAIN.map((s,i)=>S9.lock?mess(i?21:17):s),els=[...all(9)].map(b=>[...b.querySelectorAll('.coffre_>*')]),want=S9.lock,f=now=>{if(S9.lock!==want)return;const k=Math.min(1,(now-t0)/520);els.forEach(l=>l.forEach((e,i)=>{const s=to[i],n=Math.round(s.length*k);e.textContent=s.slice(0,n)+mess(s.length-n)}));if(k<1)requestAnimationFrame(f);else if(!want)show(9)};requestAnimationFrame(f)}
 /* la journée composée plus haut, pour le pliage final */
 const stops=()=>{const l=[...POOL.filter(p=>S0.on.includes(p[0])).map(p=>p[2]),...S2.got.map(k=>KINDS_[+k[0]][3][+k[2]][0])];return S0.touched||S2.got.length?[...l.slice(0,7),'Hôtel']:null};
 const draw=[place,clock,around_,invite_,ride,split,list_,money,net,secret,dock],HINTS=['Touche une envie pour l’ajouter ou l’enlever.','Fais glisser l’heure et suis le trajet.','Change de catégorie, puis ajoute un lieu.','Invite quelqu’un pour voir.','Compare le tram, le vélo et la marche.','Touche un nom pour changer qui a payé.'];
 const all=i=>document.querySelectorAll(`[data-demo="${i}"]`);
 /* l'écran ne rétrécit jamais sous le doigt : la page ne remonte pas */
 function show(i,from){all(i).forEach(b=>{if(b.offsetWidth&&b.matches('figure')){if(b.large!==innerWidth){b.large=innerWidth;b.style.minHeight=''}b.style.minHeight=b.offsetHeight+'px'}b.classList.add('vif');b.innerHTML=draw[i]()});if(from&&trait){trait.up=false;trait.far=scrollY;tourMove()}if(from)from.box.querySelector(`[data-e="${from.key}"]`)?.focus({preventScroll:true})}
 document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-e]');if(!b)return;const key=b.dataset.e,i=parseInt(key),v=key.slice(key.indexOf(':')+1),box=b.closest('[data-demo]');let next=key;
  if(i===0){const on=S0.on.includes(v);S0.on=on?S0.on.filter(x=>x!==v):[...S0.on,v];S0.last=on?'':v;S0.touched=true}
  if(i===2){if(v[0]==='k')S2.kind=+v[1];else S2.got=S2.got.includes(v)?S2.got.filter(x=>x!==v):[...S2.got,v]}
  if(i===3){S3.n=v==='+'?S3.n+1:0;next=S3.n<2?'3:+':'3:0'}
  if(i===4)S4.by=+v;
  if(i===5){S5.touched=true;if(v==='+'){S5.extra=1;next='5:3'}else S5.paid[v]=((S5.paid[v]??0)+1)%3}
  if(i===6)S6.ok=S6.ok.includes(+v)?S6.ok.filter(x=>x!==+v):[...S6.ok,+v];
  if(i===7)S7.cur=+v;
  if(i===8)S8.off=!S8.off;
  if(i===9){if(S9.lock===(v==='1'))return;S9.lock=v==='1'}
  if(i===10)S10.on=!S10.on;
  show(i,{box,key:next});if(i===9)scramble();if(i===0||i===2)trait?.again?.();
 });
 document.addEventListener('input',e=>{if(e.target.dataset?.e==='7'){S7.v[S7.cur]=e.target.value;e.target.closest('[data-demo]').querySelector('b').textContent=worth();return}if(e.target.dataset?.e!=='1')return;S1.t=+e.target.value;all(1).forEach(b=>{b.classList.add('vif');tick_(b)})});
 return{stops,html:i=>draw[i](),hint:i=>`<p class="aide_">${ic('touch',20)}<span>${HINTS[i]}</span></p>`};
})();
/* « Où pars-tu ? » : la ville tapée attend la fin de l'inscription, puis remplit le nouveau voyage */
document.addEventListener('input',e=>{if(e.target.id!=='ou')return;try{sessionStorage.setItem('depart',e.target.value.trim())}catch{}});
document.addEventListener('submit',e=>{if(e.target.id!=='depart')return;e.preventDefault();signUpForm()});
function firstTrip(){let c='';try{c=sessionStorage.getItem('depart')||'';sessionStorage.removeItem('depart')}catch{}if(!c||T||S.open||Object.values(local()).some(t=>!t.sample))return false;newTrip();const f=S.querySelector('[name=city]');if(f){f.value=c;f.dispatchEvent(new Event('input',{bubbles:true}))}return true}
/* le M du haut : chaque étape s'attrape et se lâche, le trait est élastique. Un simple toucher donne son nom */
function elastic(me,halts){
 const off=halts.map(()=>[0,0]),vel=halts.map(()=>[0,0]);let held=-1,run=0,from=null,moved=false,touched=false;
 const free=()=>me.a===1&&(me.a2===0||me.a2===1)&&me.glow===0;
 const draw=()=>{const m=me.m.map((p,i)=>[p[0]+off[i][0],p[1]+off[i][1]]),[fx,fy]=me.m[4],d=`M${m.map(p=>p.join(' ')).join('L')}L${fx} ${fy+56}`,[bg,ink]=me.top.els,rest=me.path.slice(me.path.indexOf('V'));
  bg.setAttribute('d',d+rest);ink.setAttribute('d',d+rest);const dM=m.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-m[i][0],p[1]-m[i][1]),0);bg.style.strokeDasharray=`0 ${dM} 9999`;ink.style.strokeDasharray=me.a2===1?'none':`${dM} 9999`;halts.forEach((e,i)=>e.style.transform=`translate(${off[i][0]}px,${off[i][1]}px)`)};
 const go=()=>{if(run)return;let last=performance.now();const f=now=>{if(!me.box.isConnected)return;const dt=Math.min(.032,(now-last)/1000);last=now;let live=held>=0;
   off.forEach((o,i)=>{if(i===held)return;for(const k of[0,1]){for(let s=0;s<2;s++){vel[i][k]+=(-260*o[k]-9*vel[i][k])*dt/2;o[k]+=vel[i][k]*dt/2}if(Math.abs(o[k])>.2||Math.abs(vel[i][k])>4)live=true}});
   if(free())draw();if(live)return run=requestAnimationFrame(f);run=0;off.forEach(o=>o.fill(0));vel.forEach(o=>o.fill(0));halts.forEach(e=>e.style.transform='');me.shape()};run=requestAnimationFrame(f)};
 halts.forEach((e,i)=>{const b=e.querySelector('b'),time=b.textContent;let back=0;
  const name=()=>{b.textContent=DAY_STOPS[i];e.classList.add('nom');clearTimeout(back);back=setTimeout(()=>{b.textContent=time;e.classList.remove('nom')},1900)};
  e.onpointerdown=v=>{if(!free()||v.button)return;touched=true;held=i;moved=false;from=[v.clientX,v.clientY];try{e.setPointerCapture(v.pointerId)}catch{}};
  e.onpointermove=v=>{if(held!==i)return;const d=[v.clientX-from[0],v.clientY-from[1]],n=Math.hypot(...d);if(n<5&&!moved)return;moved=true;e.classList.add('tenu');const k=170/(170+n);off[i]=[d[0]*k,d[1]*k];vel[i]=[0,0];go()};
  e.onpointerup=e.onpointercancel=v=>{if(held!==i)return;held=-1;e.classList.remove('tenu');if(!moved&&v.type==='pointerup'){name();if(!geste.calm.matches){vel[i]=[i%2?-260:260,-420];go()}}else if(geste.calm.matches){off[i]=[0,0];vel[i]=[0,0];go()}else go()}});
 /* une petite secousse montre que ça s'attrape */
 if(!geste.calm.matches)setTimeout(()=>{if(!touched&&me.box.isConnected&&free()&&scrollY<200){vel[2]=[0,520];go()}},3400);
}
