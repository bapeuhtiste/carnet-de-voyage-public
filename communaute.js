/* Modèles publiés par les utilisateurs, montrés avec ceux de Mapstep.
   Ne part que ce que la personne a relu : nom, type, position, heure et durée de lieux publics, un titre, une ville et un pseudo.
   Jamais l'hôtel, les transports, les dates, les réservations, les notes, les prix, les photos ni les prénoms.
   La base range à part, hors de vue des autres, quel compte a publié quoi. */
let pubDrawn='',pubLikes=null,pubLiked=new Set;/* pubLikes : nombre de « J'aime » par modèle, null si la base ne les accepte pas encore */
let pubs=[],pubOn=false,pubAt=0,pubMine=[],pubFlags=null,pubRun=null,pubNow=null;
const PUBMAX=20,PUBCATS=['Visite','Musée','Activité','Pause','Restaurant','Supermarché'];
const pubText=(s,n)=>typeof s==='string'?s.replace(/[\p{C}]/gu,'').replace(/\s+/g,' ').trim().slice(0,n):'';
/* seuls nos modèles sont signés Mapstep */
const OURS=/m\W*a\W*p\W*s\W*t\W*e\W*p/i;
const LINKY=/https?:|www\.|@|\d(?:[ .-]?\d){7,}/i;
/* ---- lecture : tout ce qui vient de la base est vérifié avant d'être montré ---- */
function pubRead(k,o){
 try{
  const la=+o.la,lo=+o.lo,c={lat:la,lng:lo},t=pubText(o.t,60),v=pubText(o.v,60),p=pubText(o.p,24);if(!/^[a-f0-9]{32}$/.test(k)||!t||!v||!p||OURS.test(p)||!placed(c)||Math.abs(la)>85||Math.abs(lo)>180)return null;
  const near=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&km(c,{lat:a,lng:b})<150,j=JSON.parse(o.j);if(!Array.isArray(j)||!j.length||j.length>14)return null;
  const days=j.map(([steps,ways],i)=>{
   if(steps.length<2||steps.length>20||ways.length!==steps.length-1)throw 0;
   return{title:`Jour ${i+1}`,steps:steps.map(([n,cat,a,b,h,m])=>{const name=pubText(n,80);if(!name||!PUBCATS.includes(cat)||!near(a,b)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(h)||!(m>=5&&m<=720))throw 0;return[name,cat,a,b,h,mins(Math.round(m))]}),
    chemins:ways.map(([g,n])=>{if(!g)return['',0];const l=typeof g==='string'&&g.length<4000?unpack({points:g,precision:5}):[];if(l.length<2||l.some(q=>!near(...q))||!(n>=0&&n<30))throw 0;return[g,+n]})}});
  return{id:'c-'+k,key:k,title:t,city:v,cc:/^[A-Z]{2}$/.test(o.c)?o.c:'',cur:/^[A-Z]{3}$/.test(o.u)?o.u:'EUR',lat:la,lng:lo,by:p,days};
 }catch{return null}
}
const pubHidden=()=>ls.get('modeles-caches',[]);
function pubLoad(force){
 if(!SYNC||pubRun||!force&&Date.now()-pubAt<3e5)return pubRun;const u=new URL(SYNC);u.pathname='/modeles.json';u.searchParams.set('orderBy','"$key"');u.searchParams.set('limitToFirst','150');
 return pubRun=(async()=>{
  const r=await timed_(u,{});if(!r.ok){pubOn=false;return}const all=await r.json()||{};pubOn=true;pubAt=Date.now();pubFlags=null;pubMine=[];pubLikes=null;pubLiked=new Set;
  try{const w=new URL(SYNC);w.pathname='/coeurs.json';const x=await timed_(w,{});if(x.ok)pubLikes=await x.json()||{}}catch{}
  const c=account();if(c&&!c.out)try{if(pubLikes)pubLiked=new Set(Object.keys(await must(data_(`aime/${c.uid}`))||{}));pubMine=Object.values(await must(data_(`miens/${c.uid}`))||{});if(await must(data_(`gestion/${c.uid}`))===true)pubFlags=await must(data_('signalements'))||{}}catch(e){console.warn('modèles',e)}
  pubs=Object.entries(all).map(([k,o])=>pubRead(k,o)).filter(Boolean);
 })().catch(e=>console.warn('modèles',e)).finally(()=>{pubRun=null;pubShow()});
}
/* de nouveaux modèles : la carte et la bande se complètent, sauf si un modèle est ouvert */
/* ce que montre la bande : modèles, ordre et totaux */
const pubSig=()=>xpAll.map(m=>m.id+':'+pubCount(m)).join();
function pubShow(){
 xpSet();xpOffer();pubEnd();
 /* une journée vide a gagné ou perdu des propositions */
 if(T&&onDay()&&!edit&&!mapAll&&!S.open&&!curDay().steps.length&&xpPlans(curDay()).length!==+(V.querySelector('[data-a=ready]')?.dataset.n||0))return render();
 if(tab!=='explorer'||!$('.xp_'))return;if(xpOpen&&xpOf(xpOpen)){pubButton();return pubHeart()}pubButton();/* rien de nouveau : on ne touche pas à la bande */if(!$('.xp_').matches('.open')&&pubDrawn===pubSig())return;xpKey='';renderExplorer()}
function pubButton(){
 const e=$('.xp_pub');if(!e)return;const n=pubFlags?Object.keys(pubFlags).filter(k=>pubs.some(m=>m.key===k)).length:0;
 e.hidden=!pubOn||!T||!!xpOf(xpOpen);e.innerHTML=`${n?`<button data-a="pubflags" aria-label="${n>1?n+' modèles signalés':'Un modèle signalé'}">${n}</button>`:''}<button data-a="pubstart">${ic('more',20)} Publier</button>`;
}
/* voyage terminé : proposer de le publier, sauf l'exemple ou s'il l'est déjà */
function pubEnd(){
 const e=$('#pubend');if(!e)return;const on=pubOn&&!T.sample&&!pubMine.includes(ls.get('modele-'+id,''))&&pubDays().length>0;
 if(on!==!!e.firstChild)e.innerHTML=on?`<button class="info" data-a="pubtrip">${ic('trip')}<span><b>Publier ce voyage</b><small>Sans hôtel, dates ni notes</small></span>${ic('next',18)}</button>`:'';
}
/* ---- choisir quoi publier ---- */
const pubPlace=s=>placed(s)&&!sleeps(s)&&typeOf(s)!=='move'&&PUBCATS.includes(s.cat);
/* un nom qui ressemble à une adresse privée ou à une personne : décoché, à la personne de voir */
const PRIVATE=/\b(chez|a la maison|appart\w*|airbnb|bnb|logement|domicile|anniversaire|mariage|rdv|rendez[- ]vous|medecin|docteur|hopital|clinique|parents|famille|papi|mamie|mamy|tante|tonton|cousins?|cousines?|copains?|copines?|collegues?|bureau|code)\b|\bhotel\b(?! de ville| des invalides| de sens| de sully)|^\d+ ?(bis|ter)?,? (rue|avenue|av|bd|boulevard|allee|impasse|place|quai|chemin)\b/;
function pubDoubt(s){
 const n=norm(s.name).replace(/’/g,"'"),who=[...(T.people||[]),...(T.members||[])].map(p=>norm(p.name)).concat(norm(myName())).filter(x=>x&&x.length>2&&x!=='toi');
 return PRIVATE.test(n)||LINKY.test(s.name)||who.some(w=>new RegExp(`(^|[^a-z])${w.replace(/[^a-z0-9]/g,'.')}([^a-z]|$)`).test(n));
}
const pubDays=()=>T.days.filter(d=>baseOf(d)&&d.steps.filter(pubPlace).length>1);
const pubWhole=l=>l.length>1&&l.length<15&&l.every(d=>{const a=baseOf(l[0]),b=baseOf(d);return placed(a)&&placed(b)?km(a,b)<40:norm(a.name)===norm(b.name)});
/* k : modèle déjà publié dont on remplace le contenu */
function pubStart(k=''){
 if(!account())return sheetWith('Il te faut un compte','<p>Crée un compte gratuit pour publier un modèle. Tu pourras le retirer quand tu veux.</p><button class="big" data-a="signup">Créer un compte</button>');
 const m=k&&xpOf('c-'+k),l=(T?pubDays():[]).filter(d=>!m||placed(baseOf(d))&&km(baseOf(d),m)<40);if(m&&!l.length)return sheetWith('Rien à reprendre ici',`<p>Ouvre un voyage à ${esc(m.city)} avec au moins deux lieux publics dans une journée, puis reviens sur ton modèle.</p>`);if(!l.length)return sheetWith('Rien à publier pour l’instant',`<p>Il faut une journée avec au moins deux lieux publics placés sur la carte. L’hôtel et les transports ne comptent pas.</p>`);
 if(l.length===1)return pubReview([l[0]],k);
 sheetWith(m?'Que veux-tu reprendre ?':'Que veux-tu publier ?',`<div class="menu_">${pubWhole(l)?`<button class="info" data-a="pubpick" data-k="${k}" data-v="">${ic('trip')}<span><b>Tout le voyage</b><small>${cap(few(l.length,'un jour','jours'))}</small></span></button>`:''}${l.map(d=>`<button class="info" data-a="pubpick" data-k="${k}" data-v="${d.date}">${ic('days')}<span><b>${cap(fr(d.date))}</b><small>${esc(d.steps.filter(pubPlace).slice(0,3).map(s=>s.name).join(', '))}</small></span></button>`).join('')}</div>`);
}
/* ---- relecture ---- */
function pubReview(l,k=''){
 const m=k&&xpOf('c-'+k),b=baseOf(l[0]),city=m?m.city:b.name;pubNow={key:k,trip:id,whole:l.length===pubDays().length,city,base:b,cc:T.cc,cur:T.currency,days:l.map(d=>{const at=schedule(d);return d.steps.map((s,i)=>({s,h:at[i],no:pubDoubt(s)})).filter(x=>pubPlace(x.s)).slice(0,20)})};
 const kept=l.flatMap(d=>d.steps).filter(s=>!pubPlace(s)).length;
 pubForm(m?m.title:l.length>1?`${cap(few(l.length,'un jour','jours'))} à ${city}`:`Une journée à ${city}`,m?m.by:ls.get('pseudo',''),kept);
}
/* mon modèle, tel qu'il est publié */
function pubEdit(k){
 const m=xpOf('c-'+k);if(!m)return;pubNow={key:k,city:m.city,edit:true,days:m.days.map(d=>xpSteps(d).map((s,i)=>({s,h:toMin(s.time),n:i,way:d.chemins[i]})))};pubForm(m.title,m.by,0);
}
function pubForm(title,by,kept){
 const w=pubNow,l=w.days;
 S.innerHTML=`<form class="pubform"><h2 tabindex="-1" autofocus>${w.edit?'Modifier mon modèle':'Vérifie avant de publier'}</h2><p>${w.edit?'Décoche les lieux à enlever. Tes « J’aime » restent.':'Tout le monde verra ces lieux, avec l’heure et la durée. Décoche ce qui est privé.'}</p>${l.map((rows,k)=>`<fieldset>${l.length>1?`<legend>Jour ${k+1}</legend>`:'<legend class="sr">Lieux publiés</legend>'}${rows.map(({s,no},i)=>`<label class="pub_row"><input type="checkbox" name="s${k}-${i}" ${no?'':'checked'}><span><b>${esc(s.name)}</b>${no?'<small>Semble privé, donc décoché</small>':''}</span></label>`).join('')}</fieldset>`).join('')}
 ${w.edit?`<button type="button" class="wide" data-a="pubswap" data-v="${w.key}">${ic('days',20)} Reprendre une journée de mon voyage</button>`:`<div class="pubkeep">${ic('lock',20)}<p><b>Ces infos restent chez toi :</b> hôtel, transports, dates, réservations, notes, dépenses, photos et prénoms.${kept?` ${cap(few(kept,'un step est déjà mis','steps sont déjà mis'))} de côté.`:''}</p></div>`}
 <label class="field"><span>Titre du modèle</span><input name="t" maxlength="60" value="${esc(title.slice(0,60))}" required></label><label class="field"><span>Ton pseudo, visible par tous</span><input name="p" maxlength="24" value="${esc(by)}" autocomplete="off" required placeholder="Évite ton nom complet"></label>
 <p class="warn" role="alert" hidden></p><div class="foot"><button class="big">${w.key?'Enregistrer':'Publier'}</button></div><button type="button" class="ghost" data-a="close">Annuler</button></form>`;
 S.staying=null;S.querySelector('form').onsubmit=pubSend;if(!S.open)S.showModal();S.scrollTop=0;
}
/* tracé compressé, l'inverse de unpack ; environ 5 m près */
function pubPack(l){
 let o='',a=0,b=0;const put=v=>{v=v<0?~(v<<1):v<<1;while(v>=32){o+=String.fromCharCode((32|v&31)+63);v>>=5}o+=String.fromCharCode(v+63)};
 for(const[x,y]of l){const p=Math.round(x*1e5),q=Math.round(y*1e5);put(p-a);put(q-b);a=p;b=q}return o;
}
async function pubWay(a,b){
 const d=km(a,b);if(d>1.8)return['',0];let g=null;const r=trips_[legKey(a,b)];if(r?.walk!=null&&r.geo?.length>1)g=r.geo;else try{g=(await road('foot',a,b))?.geo}catch{}
 if(!(g?.length>1))g=[[+a.lat,+a.lng],[+b.lat,+b.lng]];
 const n=g.slice(1).reduce((t,p,i)=>t+km({lat:g[i][0],lng:g[i][1]},{lat:p[0],lng:p[1]}),0);return n>4?['',0]:[pubPack(g),+n.toFixed(1)];
}
async function pubSend(e){
 e.preventDefault();const f=e.target,go=f.querySelector('.big'),bad=f.querySelector('.warn'),w=pubNow,say=t=>{bad.textContent=t;bad.hidden=false;bad.scrollIntoView({block:'nearest'})};bad.hidden=true;if(go.disabled)return;
 const t=pubText(f.t.value,60),p=pubText(f.p.value,24);if(t.length<3)return say('Donne un titre à ton modèle.');if(p.length<2)return say('Choisis un pseudo d’au moins deux lettres.');if(OURS.test(p))return say('Ce pseudo est réservé à Mapstep.');if(LINKY.test(t)||LINKY.test(p))return say('Pas de lien, d’e-mail ni de numéro de téléphone dans le titre ou le pseudo.');
 const days=w.days.map((rows,k)=>rows.filter((x,i)=>f[`s${k}-${i}`].checked)).filter(l=>l.length);
 if(!days.length||days.some(l=>l.length<2))return say(w.days.length>1?'Garde au moins deux lieux par jour, ou décoche tout le jour.':'Garde au moins deux lieux.');
 go.disabled=true;go.textContent='Un instant…';ls.set('pseudo',p);
 try{
  const out=[];for(const l of days){const ways=[];for(let i=1;i<l.length;i++){const a=l[i-1],z=l[i];/* deux lieux toujours voisins : le chemin publié est gardé */ways.push(a.way&&z.n===a.n+1?a.way:await pubWay(a.s,z.s))}
   out.push([l.map(({s,h})=>[pubText(s.name,80),s.cat,+(+s.lat).toFixed(5),+(+s.lng).toFixed(5),clock(Math.round(h/5)*5%1440),Math.max(5,Math.min(720,stay(s)||45))]),ways])}
  const old=w.key&&xpOf('c-'+w.key);if(w.key&&!old)throw refuse('Ce modèle n’est plus publié.');const base=old||w.base,mid=k=>out.flatMap(d=>d[0]).reduce((n,s)=>n+s[k],0)/out.flatMap(d=>d[0]).length,c=placed(base)?base:{lat:mid(2),lng:mid(3)},cc=String((old?old.cc:w.cc)||'').toUpperCase(),cur=old?old.cur:w.cur;
  const o={t,v:pubText(w.city,60),p,la:old?old.lat:+(+c.lat).toFixed(4),lo:old?old.lng:+(+c.lng).toFixed(4),j:JSON.stringify(out),...(/^[A-Z]{2}$/.test(cc)?{c:cc}:{}),...(/^[A-Z]{3}$/.test(cur)?{u:cur}:{})},k=w.key||hex(16),m=pubRead(k,o);
  if(!m||o.j.length>2e4)throw refuse('Ce modèle est trop grand ou ses lieux sont trop éloignés. Publie plutôt une seule journée.');
  if(old){const r=await data_(`modeles/${k}`,o);if(r.status===401)throw refuse('La modification a été refusée pour ce compte.');if(!r.ok)throw Error('base '+r.status);
   pubs=pubs.map(x=>x.key===k?m:x);xpSet();if(f.isConnected&&S.open)S.close();xpKey='';if(tab==='explorer'){if(xpOpen===m.id)xpDay=0;render()}return toast('Ton modèle est modifié.')}
  const me=account().uid,mine=await must(data_(`miens/${me}`))||{};/* modèle supprimé par la gestion : sa case redevient libre */
  await Promise.all(Object.keys(mine).map(async i=>{if((await data_(`proprio/${mine[i]}`)).status===401)delete mine[i]}));const free=Array.from({length:PUBMAX},(_,i)=>String(i)).find(i=>!mine[i]);if(free==null)throw refuse(`Tu as déjà ${PUBMAX} modèles. Retires-en un pour publier celui-ci.`);
  const r=await data_('',{[`modeles/${k}`]:o,[`proprio/${k}`]:{u:me,n:free},[`miens/${me}/${free}`]:k},'PATCH');if(r.status===401)throw refuse('La publication a été refusée pour ce compte.');if(!r.ok)throw Error('base '+r.status);
  pubs.push(m);pubMine.push(k);xpSet();if(w.trip&&w.whole)ls.set('modele-'+w.trip,k);if(!f.isConnected||!S.open)return pubShow();S.close();if(tab==='explorer')xpActions.xpopen(null,m.id);else xpGo({id:m.id});toast('Ton modèle est publié.',()=>pubDrop(k));
 }catch(x){go.disabled=false;go.textContent=w.key?'Enregistrer':'Publier';say(whyNot(x))}
}
/* ---- retirer, signaler ---- */
async function pubDrop(k){
 const me=account()?.uid;try{const mine=await must(data_(`miens/${me}`))||{},n=Object.keys(mine).find(i=>mine[i]===k);
  await must(data_('',{[`modeles/${k}`]:null,[`proprio/${k}`]:null,...(n!=null?{[`miens/${me}/${n}`]:null}:{}),...(pubLikes?{[`coeurs/${k}`]:null}:{})},'PATCH'));pubGone(k);toast('Ton modèle est retiré.')}catch(e){toast(whyNot(e))}
}
function pubGone(k){pubs=pubs.filter(m=>m.key!==k);pubMine=pubMine.filter(x=>x!==k);if(pubFlags)delete pubFlags[k];if(xpOpen==='c-'+k)xpOpen='';pubShow()}
/* ---- « J'aime » ---- */
const pubKey=m=>m.key||'m-'+m.id,pubCount=m=>Math.max(0,Math.floor(+pubLikes?.[pubKey(m)]||0)),heart=(on,s)=>`<svg class="ic coeur_${on?' plein':''}" aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24"><path d="M12 20.500S3.500 15.500 3.500 9.300A4.700 4.700 0 0 1 12 6.600a4.700 4.700 0 0 1 8.500 2.700c0 6.200-8.500 11.200-8.500 11.200z"/></svg>`;
const pubHeartBox=m=>{if(!pubLikes)return'';const on=pubLiked.has(pubKey(m)),n=pubCount(m);if(m.key&&pubMine.includes(m.key))return n?`<span class="aime_ fixe">${heart(true,20)} ${n.toLocaleString('fr-FR')}</span>`:'';return`<button class="aime_" data-a="publike" aria-pressed="${on}" aria-label="J’aime${n?`, ${n.toLocaleString('fr-FR')} au total`:''}">${heart(on,20)} ${n?n.toLocaleString('fr-FR'):'J’aime'}</button>`};
function pubHeart(){const m=xpOf(xpOpen),e=$('.xp_aime');if(m&&e)e.innerHTML=pubHeartBox(m)}
const liking=new Set;
/* un seul « J'aime » par compte et par modèle : le total et le choix changent ensemble, la base refuse le reste */
async function pubLike(){
 const m=xpOf(xpOpen);if(!m||!pubLikes)return;if(!account())return sheetWith('Il te faut un compte','<p>Crée un compte gratuit pour aimer un modèle et aider les autres à le trouver.</p><button class="big" data-a="signup">Créer un compte</button>');
 const k=pubKey(m);if(liking.has(k))return;liking.add(k);const on=!pubLiked.has(k),set=v=>{v?pubLiked.add(k):pubLiked.delete(k);pubLikes[k]=pubCount(m)+(v?1:-1);pubHeart()};set(on);
 const b=$('.xp_aime button');b?.focus({preventScroll:true});if(on&&!lessMotion.matches)b?.querySelector('svg').animate?.([{scale:1},{scale:1.45},{scale:1}],{duration:320,easing:'cubic-bezier(.2,.9,.3,1.3)'});
 try{await must(data_('',{[`coeurs/${k}`]:{'.sv':{increment:on?1:-1}},[`aime/${account().uid}/${k}`]:on||null},'PATCH'))}catch(e){set(!on);toast(whyNot(e))}finally{liking.delete(k)}
}
/* avant la suppression du compte : ses « J'aime » et ses modèles partent aussi. Base pas encore prête : rien à retirer */
async function pubForget(uid){
 const a=await data_(`aime/${uid}`);if(!a.ok&&a.status!==401)throw Error('base '+a.status);
 const liked=a.ok&&await a.json()||{};await Promise.all(Object.keys(liked).map(async k=>{const c=await must(data_(`coeurs/${k}`));await must(data_('',{[`aime/${uid}/${k}`]:null,...(c!=null?{[`coeurs/${k}`]:{'.sv':{increment:-1}}}:{})},'PATCH'))}));
 const r=await data_(`miens/${uid}`);if(r.status===401)return;if(!r.ok)throw Error('base '+r.status);const mine=await r.json();if(!mine)return;
 const o={};for(const[n,k]of Object.entries(mine)){const p=await data_(`proprio/${k}`),x=p.ok&&await p.json();if(x?.u===uid){o[`modeles/${k}`]=null;if(a.ok)o[`coeurs/${k}`]=null;o[`proprio/${k}`]=null}o[`miens/${uid}/${n}`]=null}
 await must(data_('',o,'PATCH'));
}
const PUBWHY=['','Contenu choquant ou insultant','Infos privées de quelqu’un','Publicité ou arnaque','Lieux faux ou dangereux'];
function pubReport(){
 const m=xpOf(xpOpen);if(!m?.key)return;if(!account())return sheetWith('Il te faut un compte',`<p>Connecte-toi pour signaler ce modèle${typeof CONTACT==='string'&&CONTACT?`, ou écris à <a href="mailto:${esc(CONTACT)}?subject=${encodeURIComponent('Mapstep : modèle '+m.key)}">${esc(CONTACT)}</a>`:''}.</p><button class="big" data-a="signin">Se connecter</button>`);
 sheetWith('Signaler ce modèle',`<p>Il disparaîtra de ton écran, et nous irons le vérifier.</p><div class="menu_">${PUBWHY.slice(1).map((t,i)=>`<button class="info" data-a="pubwhy" data-v="${i+1}"><span><b>${t}</b></span></button>`).join('')}</div>`);
}
async function pubTell(b,v){
 const m=xpOf(xpOpen);if(!m?.key||b.disabled)return;b.disabled=true;
 try{await must(data_(`signalements/${m.key}/${account().uid}`,String(v)));ls.set('modeles-caches',[...pubHidden(),m.key].slice(-200));S.close();if(xpOpen===m.id)xpOpen='';pubShow();toast('Merci, c’est signalé.')}catch(e){b.disabled=false;toast(whyNot(e))}
}
/* ---- la personne qui gère Mapstep ---- */
function pubFlagsSheet(){
 const l=pubs.filter(m=>pubFlags?.[m.key]);sheetWith('Modèles signalés',l.length?`<div class="menu_">${l.map(m=>`<button class="info" data-a="pubsee" data-v="${m.id}"><span><b>${esc(m.title)}</b><small>${esc(m.city)}, par ${esc(m.by)}. ${esc([...new Set(Object.values(pubFlags[m.key]).map(x=>PUBWHY[+x]))].filter(Boolean).join(', '))}</small></span></button>`).join('')}</div>`:'<p>Rien à vérifier.</p>');
}
async function pubJudge(b,v){
 const m=xpOf(xpOpen),k=m?.key;if(!k||!pubFlags||b.disabled)return;if(v!=='ok'&&!confirm(v==='bloquer'?'Supprimer ce modèle et empêcher ce compte de publier ?':'Supprimer ce modèle pour tout le monde ?'))return;b.disabled=true;
 try{if(v==='ok'){await must(data_(`signalements/${k}`,null,'DELETE'));delete pubFlags[k];xpKey='';render();return toast('Modèle gardé.')}
  const u=v==='bloquer'&&(await must(data_(`proprio/${k}`)))?.u;await must(data_('',{[`modeles/${k}`]:null,[`proprio/${k}`]:null,[`signalements/${k}`]:null,...(pubLikes?{[`coeurs/${k}`]:null}:{}),...(u?{[`bloques/${u}`]:true}:{})},'PATCH'));pubGone(k);toast('Modèle supprimé.')}catch(e){b.disabled=false;toast(whyNot(e))}
}
const pubTools=m=>!m.key?'':`<div class="xp_more">${pubMine.includes(m.key)?`<button class="plain" data-a="pubedit" data-v="${m.key}">Modifier mon modèle</button><button class="plain" data-a="pubdrop" data-v="${m.key}">Retirer mon modèle</button>`:`<button class="plain" data-a="pubreport">Signaler ce modèle</button>`}${pubFlags?`${pubFlags[m.key]?'<button class="plain" data-a="pubjudge" data-v="ok">Garder ce modèle</button>':''}<button class="plain" data-a="pubjudge" data-v="non">Supprimer pour tous</button><button class="plain" data-a="pubjudge" data-v="bloquer">Supprimer et bloquer l’auteur</button>`:''}</div>`;
const pubActions={pubtrip:()=>{const l=pubDays();account()&&pubWhole(l)?pubReview(l):pubStart()},publike:pubLike,pubstart:()=>pubStart(),pubedit:(b,v)=>pubEdit(v),pubswap:(b,v)=>pubStart(v),pubpick:(b,v)=>{const m=b.dataset.k&&xpOf('c-'+b.dataset.k);pubReview(pubDays().filter(d=>v?d.date===v:!m||placed(baseOf(d))&&km(baseOf(d),m)<40),b.dataset.k)},pubdrop:(b,v)=>{if(confirm('Retirer ce modèle ? Plus personne ne le verra dans Explorer.'))pubDrop(v)},pubreport:pubReport,pubwhy:pubTell,pubflags:pubFlagsSheet,pubsee:(b,v)=>{S.close();xpActions.xpopen(b,v)},pubjudge:pubJudge};
