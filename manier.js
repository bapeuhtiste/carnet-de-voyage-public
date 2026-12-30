/* Se déplacer dans l'app comme dans une app du téléphone : la croix, tirer pour fermer, balayer, l'appui long, le retour en arrière et le brouillon d'une fiche. */
const EDGE=30;/* bord de l'écran, laissé au geste « retour » du téléphone */
const snapBack=(e,from,to='0 0',ms=260)=>e.animate?.([{translate:from},{translate:to}],{duration:lessMotion.matches?0:ms,easing:'cubic-bezier(.2,.9,.3,1.15)'});

/* ---- une croix, en haut à droite de chaque fenêtre ---- */
const crossBtn=(c='')=>`<button type="button" class="round croix ${c}" data-a="close" aria-label="Fermer">${ic('close',22)}</button>`;
new MutationObserver(()=>{
 if(!S.firstChild)return;
 if(!S.querySelector('.croix'))S.insertAdjacentHTML('afterbegin',crossBtn('coin_'));
 /* la croix remplace « Fermer » et « Annuler » en bas ; les autres réponses restent */
 S.querySelectorAll('button.ghost[data-a=close]').forEach(b=>{if(/^(Fermer|Annuler)$/.test(b.textContent.trim()))b.remove()});
 recall();
}).observe(S,{childList:true,subtree:true});

/* ---- brouillon : une fiche fermée sans enregistrer se rouvre remplie, tant que l'app reste ouverte ---- */
const drafts=new Map();
const fieldsOf=f=>[...f.elements].filter(x=>(x.name||x.id)&&!/^(password|file|submit|button|hidden)$/.test(x.type));
const fresh_=x=>x.type==='radio'||x.type==='checkbox'?x.defaultChecked:x.tagName==='SELECT'?[...x.options].findIndex(o=>o.defaultSelected):x.defaultValue;
const readField=x=>x.type==='radio'||x.type==='checkbox'?x.checked:x.value;
const writeField=(x,v)=>{if(x.type==='radio'||x.type==='checkbox')x.checked=v;else x.value=v};
const keptForm=()=>S.querySelector('form[data-garde]');
function fillForm(f,vals,geo){
 const l=fieldsOf(f),put_=()=>l.forEach((x,i)=>{if(vals[i])writeField(x,vals[i][1])}),was=l.map(readField);put_();
 /* les champs qui dépendent d'un autre se remettent à jour, puis on repose les valeurs qu'ils auraient changées */
 l.forEach((x,i)=>{if(readField(x)!==was[i]&&(x.type!=='radio'||x.checked))x.dispatchEvent(new Event('change',{bubbles:true}))});put_();f.dispatchEvent(new Event('input'));
 for(const k of Object.keys(S.geo))if(typeof S.geo[k]!=='function')delete S.geo[k];Object.assign(S.geo,geo);
 if($('#pick')){if(geo.address&&S.current)pickMap(S.current.d,{name:f.elements.name?.value,...geo.address});else $('#pick').hidden=true}
}
const plainGeo=()=>Object.fromEntries(Object.entries(S.geo||{}).filter(x=>typeof x[1]!=='function'));
/* à l'ouverture d'une fiche */
function recall(){
 const f=keptForm();if(!f||f._key)return;const l=fieldsOf(f);
 f._key=[id,f.querySelector('h2').textContent,...l.map(x=>x.name+'='+fresh_(x))].join('¦');f._first={vals:l.map(x=>[x.name,readField(x)]),geo:plainGeo()};
 const old=drafts.get(f._key);if(!old||old.vals.length!==l.length||old.vals.some((v,i)=>v[0]!==l[i].name))return;
 fillForm(f,old.vals,old.geo);l.forEach((x,i)=>{if(old.vals[i][1]!==f._first.vals[i][1]){const m=x.closest('details');if(m)m.open=true}});
 f.querySelector('h2').insertAdjacentHTML('afterend','<p class="garde" role="status"><span>Tu retrouves ce que tu avais écrit.</span><button type="button" class="plain">Repartir de zéro</button></p>');
 f.querySelector('.garde button').onclick=()=>{drafts.delete(f._key);fillForm(f,f._first.vals,f._first.geo);f.querySelector('.garde').remove();f.querySelector('h2').focus({preventScroll:true})};
}
function keepDraft(){const f=keptForm();if(!f?._key||f._sent)return;if(typed())drafts.set(f._key,{vals:fieldsOf(f).map(x=>[x.name,readField(x)]),geo:plainGeo()});else drafts.delete(f._key)}
S.addEventListener('submit',e=>{if(e.target._key){e.target._sent=true;drafts.delete(e.target._key)}},true);
S.addEventListener('cancel',e=>{if(e.target===S)keepDraft()});
{const shut=S.close.bind(S),show=S.showModal.bind(S);
 S.close=()=>{if(S.open)keepDraft();shut();trapBack()};
 S.showModal=()=>{S.style.translate=S.style.transition='';S.classList.remove('sec','tire');if(!S.open)show();else S.querySelector('[autofocus]')?.focus({preventScroll:true});trapBack()};}
S.addEventListener('close',()=>trapBack());
/* la fenêtre s'annonce par son titre (lecteurs d'écran), même quand son contenu change */
new MutationObserver(()=>{const t=S.querySelector('h1,h2')?.textContent.trim();if(t){if(S.getAttribute('aria-label')!==t)S.setAttribute('aria-label',t)}else S.removeAttribute('aria-label')}).observe(S,{childList:true,subtree:true});

/* ---- retour en arrière du téléphone : la fenêtre, puis l'écran d'avant, puis « Mes voyages » ---- */
let trapHeld=!!history.state?.mapstep,trapHush=0,trapT=0,dayTab='jour';
const inside_=()=>S.open||!!T||tab==='explorer';
function trapBack(){
 if(onDay())dayTab=tab;clearTimeout(trapT);trapT=setTimeout(()=>{if(trapHush)return;
  if(inside_()&&!trapHeld){history.pushState({mapstep:1},'');trapHeld=true}
  /* de retour sur la liste des voyages : le geste suivant quitte vraiment l'app */
  else if(!inside_()&&trapHeld){trapHush=setTimeout(()=>{trapHush=0;trapHeld=false;trapBack()},700);history.back()}},50);
}
function stepBack(){
 if(S.open)return $('.ajout')&&adding?.pin?addActions.addback():S.close();
 if(placing)return mapActions.placeoff();
 if(edit){edit=false;return render()}
 if(mapAll){mapAll=false;return render()}
 if(onDay()&&pickOf(curDay())>=0)return unpick();
 if(tab==='outils'&&tool&&!wideScreen.matches){if(toolFrom)return outToTrip();tool='';render();return scrollTo(0,0)}
 if(tab==='explorer')return xpOpen?xpActions.xpback():xpLeave();
 if(tab==='voyage'&&part)return viewActions.part(null,'');
 if(!onDay()){part='';tab=dayTab;render();return scrollTo(0,0)}
 home();scrollTo(0,0);
}
addEventListener('popstate',e=>{
 if(trapHush){clearTimeout(trapHush);trapHush=0;trapHeld=false;return trapBack()}
 if(e.state?.mapstep){trapHeld=true;return trapBack()}
 if(!trapHeld||location.hash)return;trapHeld=false;
 /* le téléphone a déjà joué son animation : la fenêtre part sans rejouer la sienne */
 if(inside_()){if(e.hasUAVisualTransition)S.classList.add('sec');stepBack()}trapBack();
});

/* ---- doigts ---- */
/* ce qui défile sous le doigt : en hauteur (déjà descendu ?) et en largeur */
function underFinger(e,top){
 const o={down:false,side:false};
 for(let x=e;x&&x!==document.body;x=x.parentElement){if(x.scrollTop>1&&/auto|scroll/.test(getComputedStyle(x).overflowY))o.down=true;if(x!==top&&x.scrollWidth>x.clientWidth+2&&/auto|scroll/.test(getComputedStyle(x).overflowX))o.side=true;if(x===top)break}
 return o;
}
const speed=(g,v)=>{const a=g.log.find(p=>g.at-p[0]<90)||g.log[0];return(v-a[1])/Math.max(16,g.at-a[0])};
const log_=(g,e,v)=>{g.at=e.timeStamp;g.log.push([g.at,v]);if(g.log.length>12)g.log.shift()};

/* fenêtre : vers le bas pour la fermer ; fiche d'une étape : à gauche ou à droite pour la suivante ou la précédente */
let pull=null;
S.addEventListener('touchstart',e=>{
 pull=null;const t=e.touches[0],q=e.target;if(e.touches.length>1||q.closest('.leaflet-container,input[type=range],textarea:focus,select')||q.matches('input:focus'))return;
 /* sur une carte plein écran, on tire par le haut ; la liste d'ajout se tire pour revenir à la carte */
 const near=$('#sheet>.near'),list=near?.matches('.liste')&&q.closest('#found');if(near&&!list&&!q.closest('.ntop,.nkinds'))return;
 const u=underFinger(q,S),r=S.getBoundingClientRect();if(!near&&S.querySelector('.leaflet-container')&&t.clientY<r.top)return;
 if(t.clientX<r.left||t.clientX>r.right||t.clientY<r.top)return;
 pull={x:t.clientX,y:t.clientY,u,list,step:!!S.querySelector('.inner')&&S.staying,mode:'',log:[]};
},{passive:true});
S.addEventListener('touchmove',e=>{
 const g=pull;if(!g)return;if(e.touches.length>1)return endPull(true);const t=e.touches[0],dx=t.clientX-g.x,dy=t.clientY-g.y;
 if(!g.mode){if(Math.hypot(dx,dy)<4)return;
  if(!e.cancelable)return pull=null;
  if(dy>0&&dy>Math.abs(dx)*1.1&&!g.u.down)g.mode='down';
  else if(g.step&&Math.abs(dx)>Math.abs(dy)*1.3&&!g.u.side&&g.x>EDGE&&g.x<innerWidth-EDGE)g.mode='side';
  else return pull=null;
  g.y0=g.mode==='down'?t.clientY:0;S.classList.add('tire')}
 e.preventDefault();
 if(g.mode==='down'){g.d=Math.max(0,t.clientY-g.y0);log_(g,e,g.d);(g.list||S).style.translate=`0 ${g.d}px`}
 else{const l=g.step.d.steps,i=l.indexOf(g.step.s),to=l[i+(dx<0?1:-1)];g.d=dx;log_(g,e,dx);S.querySelector('.inner').style.translate=(to?dx:dx*.22)+'px 0'}
},{passive:false});
function endPull(cancel){
 const g=pull;pull=null;if(!g?.mode)return;const v=speed(g,g.d||0),box=g.list||S,now=box.style.translate;S.classList.remove('tire');
 if(g.mode==='down'){
  const go=!cancel&&g.d>24&&(g.d>Math.min(150,box.clientHeight*.3)||v>.55);
  if(!go){box.style.translate='';return void snapBack(box,now)}
  if(g.list){box.style.translate='';return addActions.addlist()}
  /* la fenêtre finit sa course depuis là où le doigt l'a laissée */
  S.getBoundingClientRect();S.style.translate=`0 ${innerHeight}px`;S.close();setTimeout(()=>{if(!S.open)S.style.translate=''},300);return;
 }
 const box_=S.querySelector('.inner'),l=g.step.d.steps,i=l.indexOf(g.step.s),k=i+(g.d<0?1:-1);
 if(cancel||!l[k]||!(Math.abs(g.d)>Math.min(110,innerWidth*.22)||Math.abs(v)>.45&&Math.sign(v)===Math.sign(g.d))){const was=box_.style.translate;box_.style.translate='';return void snapBack(box_,was)}
 turnStep(k-i);
}
S.addEventListener('touchend',()=>endPull());S.addEventListener('touchcancel',()=>endPull(true));
/* fiche de l'étape voisine, qui arrive du bon côté */
function turnStep(n){
 const c=S.staying;if(!S.open||!c||!S.querySelector('.inner'))return;const i=c.d.steps.indexOf(c.s)+n;if(i<0||!c.d.steps[i])return;
 sheet(c.d,i);if(!lessMotion.matches)S.querySelector('.inner').animate?.([{translate:n*70+'px 0',opacity:0},{translate:'0 0',opacity:1}],{duration:300,easing:'cubic-bezier(.2,.85,.25,1)'});
}
S.addEventListener('keydown',e=>{if(/^Arrow(Left|Right)$/.test(e.key)&&S.querySelector('.inner')&&!e.target.closest('input,textarea,select')){e.preventDefault();turnStep(e.key==='ArrowRight'?1:-1)}});
/* grand écran : la photo autour de la fiche ferme aussi, comme le bord des autres fenêtres */
S.addEventListener('click',e=>{if(innerWidth>=700&&e.target.closest('#sheet>.cover:not(.wishpic)')&&S.querySelector('.inner'))S.close()});

/* journée : balayer à gauche ou à droite passe au jour voisin */
let swipe=null,hold=null;
const dropHold=()=>{if(hold){clearTimeout(hold.t);hold.e.classList.remove('appui')}hold=null};
V.addEventListener('touchstart',e=>{
 swipe=null;dropHold();const t=e.touches[0],q=e.target;if(e.touches.length>1||!T||!onDay()||edit||mapAll||drag)return;
 const row_=q.closest('.line .item .stop[data-a=step]');if(row_)startHold(row_,t);
 const p=q.closest('.pane');if(!p||t.clientX<EDGE||t.clientX>innerWidth-EDGE||q.closest('input')||underFinger(q,p).side)return;
 swipe={x:t.clientX,y:t.clientY,p,mode:0,log:[]};
},{passive:true});
V.addEventListener('touchmove',e=>{
 const t=e.touches[0];if(hold&&Math.hypot(t.clientX-hold.x,t.clientY-hold.y)>8)dropHold();
 const g=swipe;if(!g)return;const dx=t.clientX-g.x,dy=t.clientY-g.y;if(e.touches.length>1)return endSwipe(true);
 if(!g.mode){if(Math.hypot(dx,dy)<5)return;if(!e.cancelable||Math.abs(dx)<Math.abs(dy)*1.4)return swipe=null;g.mode=1;dropHold()}
 e.preventDefault();const k=T.days.indexOf(curDay())+(dx<0?1:-1);g.to=T.days[k];g.d=dx;log_(g,e,dx);g.p.style.translate=(g.to?dx*.75:dx*.2)+'px 0';g.p.style.opacity=g.to?1-Math.min(.5,Math.abs(dx)/innerWidth*.7):1;
},{passive:false});
function endSwipe(cancel){
 const g=swipe;swipe=null;if(!g?.mode)return;const v=speed(g,g.d||0),was=g.p.style.translate;g.p.style.translate=g.p.style.opacity='';
 if(cancel||!g.to||!(Math.abs(g.d)>70||Math.abs(v)>.4&&Math.abs(g.d)>24&&Math.sign(v)===Math.sign(g.d)))return void snapBack(g.p,was);
 const side=Math.sign(-g.d);sel=g.to.date;render();
 if(!lessMotion.matches)$('.pane')?.animate?.([{translate:side*90+'px 0',opacity:0},{translate:'0 0',opacity:1}],{duration:320,easing:'cubic-bezier(.2,.85,.25,1)'});
}
V.addEventListener('touchend',e=>{if(hold?.done)e.preventDefault();dropHold();endSwipe()},{passive:false});V.addEventListener('touchcancel',()=>{dropHold();endSwipe(true)});

/* ---- appui long sur une étape : ce qu'on peut en faire ---- */
function startHold(e,t){
 const h=hold={e,x:t.clientX,y:t.clientY};h.t=setTimeout(()=>{e.classList.add('appui');h.t=setTimeout(()=>{h.done=true;swipe=null;e.classList.remove('appui');navigator.vibrate?.(12);stepMenu(+e.dataset.v)},330)},130);
}
V.addEventListener('contextmenu',e=>{const r=e.target.closest('.line .item .stop[data-a=step]');if(!r||edit)return;e.preventDefault();if(!S.open&&!hold)stepMenu(+r.dataset.v)});
const menuRow=(a,i,t,v,s='',c='')=>`<button class="info ${c}" data-a="${a}" data-v="${v}">${ic(i)}<span><b>${t}</b>${s?`<small>${s}</small>`:''}</span></button>`;
function stepMenu(i){
 const d=curDay(),s=d.steps[i];if(!s)return;
 S.innerHTML=`<h2 tabindex="-1" autofocus>${esc(s.name)}</h2><div class="menu_">${bookGone(d,s)?'':menuRow('leaveat','past','Changer l’heure',i,`${fixedTime(d,i)?'À':'Vers'} ${hm(fixedTime(d,i)||Math.round(schedule(d)[i]/5)*5%1440)}`)}${menuRow('edit','edit','Modifier',i)}${T.days.length>1?menuRow('steptoday','days','Changer de jour',i,cap(fr(d.date))):''}${placed(s)?menuRow('around','near','Autour',i,'Restaurants, cafés, supermarchés…'):''}${menuRow('del','close','Supprimer',i,'','danger')}</div>`;
 S.staying=null;S.current={d,s};S.showModal();S.scrollTop=0;
}
function dayMenu(i){
 const d=curDay(),s=d.steps[i];if(!s)return;
 S.innerHTML=`<h2 tabindex="-1" autofocus>Quel jour ?</h2><p>${esc(s.name)}</p><div class="menu_">${T.days.map(x=>`<button class="info" ${x===d?'disabled':`data-a="movestep" data-v="${i}" data-day="${x.date}"`}><span><b>${cap(fr(x.date))}</b><small>${x===d?'Jour actuel':x.steps.length?cap(steps_(x.steps.length)):'Journée libre'}</small></span></button>`).join('')}</div>`;
 S.current={d,s};S.showModal();S.scrollTop=0;
}
const handActions={steptoday:(b,v)=>dayMenu(+v),movestep:(b,v)=>{const d=curDay();S.close();moveDay(d,+v,b.dataset.day)},
 nudge:(b,v)=>{const e=$('#arrive');if(!e)return;e.value=clock((toMin(e.value||'12:00')+ +v+1440)%1440);e.oninput()}};
/* une heure se change aussi au clavier */
document.addEventListener('keydown',e=>{const b=e.target;if((e.key==='Enter'||e.key===' ')&&b.matches?.('[role=button][data-a]')){e.preventDefault();b.click()}});
