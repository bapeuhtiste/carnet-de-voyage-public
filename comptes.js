/* Comptes (Firebase Authentication), masqués tant que AUTH_KEY est vide.
   Les voyages sont chiffrés avant l'envoi. La clé du compte est dans la base, elle-même chiffrée ;
   ce qui l'ouvre est rangé à part, dans la fiche du service de connexion. La base seule ne permet donc de rien lire, et un mot de
   passe changé par e-mail permet toujours de tout retrouver. Qui gère tout le projet (base et connexion) pourrait réunir les deux. */
const ACCOUNTS=!!SYNC&&typeof AUTH_KEY==='string'&&!!AUTH_KEY;
const account=()=>ACCOUNTS?ls.get('compte',null):null,setAccount=x=>x?ls.set('compte',x):localStorage.removeItem('compte');
const PWMIN=10,enc_=s=>new TextEncoder().encode(s);
let idToken=null,vaultRun=0,vaultTimer,vaultAt=0,vaultState='';

/* ---- clés ---- */
/* les premiers comptes envoyaient une empreinte du mot de passe et avaient un code de secours : de quoi les ouvrir une dernière fois */
async function subKey(raw,info,n=32){const k=await crypto.subtle.importKey('raw',raw,'HKDF',false,['deriveBits']);return new Uint8Array(await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt:new Uint8Array(32),info:enc_('carnet '+info)},k,n*8))}
async function fromPassword(email,pw){
 const k=await crypto.subtle.importKey('raw',enc_(pw.normalize('NFKC')),'PBKDF2',false,['deriveBits']);
 const m=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:enc_('carnet-de-voyage|'+email)},k,256);
 return{auth:b64(await subKey(m,'connexion')),wrap:b64(await subKey(m,'coffre'))};
}
const cleanCode=s=>String(s).toUpperCase().replace(/O/g,'0').replace(/[IL]/g,'1').replace(/[^0-9A-Z]/g,'');
async function fromCode(code){const r=enc_(cleanCode(code));return{id:[...await subKey(r,'adresse',16)].map(x=>x.toString(16).padStart(2,'0')).join('')}}
const PLAIN='k:',SPLIT='d:',box_=c=>({id:'coffre-'+c.uid,key:c.ak});

/* ---- échanges ---- */
async function timed_(url,o){const c=new AbortController(),t=setTimeout(()=>c.abort(),15000);try{return await fetch(url,{...o,signal:c.signal,cache:'no-store'})}finally{clearTimeout(t)}}
async function authCall(what,body){
 const r=await timed_(`https://identitytoolkit.googleapis.com/v1/accounts:${what}?key=${AUTH_KEY}`,{method:'POST',headers:{'content-type':'application/json','x-firebase-locale':'fr'},body:JSON.stringify(body)}),j=await r.json().catch(()=>({}));
 if(!r.ok)throw Object.assign(Error(String(j.error?.message||r.status)),{auth:true});return j;
}
const keepToken=j=>{idToken={v:j.idToken||j.id_token,until:Date.now()+((+(j.expiresIn||j.expires_in)||3600)-120)*1e3}};
async function token(){
 if(idToken&&idToken.until>Date.now())return idToken.v;const c=account();if(!c||c.out)throw Error('déconnecté');
 const r=await timed_('https://securetoken.googleapis.com/v1/token?key='+AUTH_KEY,{method:'POST',body:new URLSearchParams({grant_type:'refresh_token',refresh_token:c.rt})}),j=await r.json().catch(()=>({}));
 if(!r.ok){if(/TOKEN_EXPIRED|USER_|INVALID_REFRESH|INVALID_GRANT/.test(j.error?.message)&&account()?.rt===c.rt){setAccount({...account(),out:true});if(!occupied())redraw()}throw Error(j.error?.message||r.status)}
 const now=account();if(now?.uid===c.uid)setAccount({...now,rt:j.refresh_token||c.rt});keepToken(j);return idToken.v;
}
async function data_(path,body,method=body?'PUT':'GET'){
 const u=new URL(SYNC);u.pathname='/'+path+'.json';u.searchParams.set('auth',await token());
 return timed_(u,{method,body:body&&JSON.stringify(body)});
}
const must=async p=>{const r=await p;if(!r.ok)throw Error('base '+r.status);return r.json()};
const WHY=[[/EMAIL_EXISTS/,'Un compte existe déjà avec cet e-mail. Connecte-toi.'],[/INVALID_LOGIN|EMAIL_NOT_FOUND|INVALID_PASSWORD/,'E-mail ou mot de passe incorrect.'],[/TOO_MANY/,'Trop d’essais. Attends quelques minutes.'],[/INVALID_EMAIL/,'Cet e-mail n’est pas valide.'],[/WEAK_PASSWORD/,'Ce mot de passe est trop simple.'],[/USER_DISABLED/,'Ce compte est bloqué.']];
const whyNot=e=>e.say||WHY.find(([r])=>r.test(e.message))?.[1]||'Impossible pour le moment. Vérifie ta connexion.';
const refuse=t=>Object.assign(Error(t),{say:t});

/* ---- clé du compte, en deux endroits ---- */
/* l'ouvreur est calculé à partir de la clé : deux appareils qui font la mise à jour en même temps écrivent la même chose */
const opener=async ak=>b64(await subKey(un64(ak),'ouvreur')),keyBox=(uid,key)=>({id:'cle-'+uid,key});
const heldOpener=async()=>(await authCall('lookup',{idToken:await token()})).users?.[0]?.displayName||'';
/* range l'ouvreur, vérifie qu'il est bien enregistré, puis seulement renvoie la clé enfermée */
async function splitKey(uid,ak){
 const o=await opener(ak);if(await heldOpener()!==o){await authCall('update',{idToken:await token(),displayName:o,returnSecureToken:false});if(await heldOpener()!==o)throw Error('ouvreur non enregistré')}
 const p=SPLIT+await seal(keyBox(uid,o),{ak});if((await openBox(keyBox(uid,o),p.slice(SPLIT.length))).ak!==ak)throw Error('clé illisible');return p;
}
/* à chaque lancement : enferme une clé encore lisible dans la base, ou répare un ouvreur perdu */
let guarded='',guarding=null;
async function guardKey(){
 const c=account();if(!c||c.out||guarded===c.uid)return;const at=`users/${c.uid}/key`,k=await must(data_(at));if(!k)return;
 if(k.p?.startsWith(PLAIN)){if(k.p.slice(PLAIN.length)!==c.ak)return}
 else if(k.p?.startsWith(SPLIT)){const o=await opener(c.ak);let same_=false;try{same_=(await openBox(keyBox(c.uid,o),k.p.slice(SPLIT.length))).ak===c.ak}catch{}if(!same_)return;if(await heldOpener()===o){guarded=c.uid;return}}
 else return;
 const p=await splitKey(c.uid,c.ak);if(account()?.uid!==c.uid)return;await must(data_(at,{p}));guarded=c.uid;
}
const guard=()=>guarding??=guardKey().catch(e=>console.warn('clé',e)).finally(()=>{guarding=null});

/* ---- compte ---- */
const EMPTY=()=>({trips:{},checks:{},name:''});
async function createKeys(uid){
 const ak=b64(crypto.getRandomValues(new Uint8Array(32))),v=EMPTY(),p=await splitKey(uid,ak);
 await must(data_(`users/${uid}`,{key:{p},vault:{d:await seal({id:'coffre-'+uid,key:ak},v),n:1}}));
 return{ak,n:1,base:v};
}
let trialKept=0;
/* ouvre la session ; même compte qu'avant : on garde le dernier état commun, pour ne rien faire réapparaître */
function openAccount(j,email,k){const old=account();if(!old)trialKept=endTrial();setAccount({uid:j.localId,email,rt:j.refreshToken,ak:k.ak,...(k.base?{n:k.n,base:k.base}:old?.uid===j.localId?{n:old.n,base:old.base,wait:old.wait}:{n:0,base:null})})}
async function readKey(uid,wrap){
 const k=await must(data_(`users/${uid}/key`));if(!k)return null;if(k.p?.startsWith(PLAIN))return k.p.slice(PLAIN.length);
 if(k.p?.startsWith(SPLIT)){const o=await heldOpener();if(o)try{return(await openBox(keyBox(uid,o),k.p.slice(SPLIT.length))).ak}catch{}}
 if(wrap)for(const x of[k.p,k.q])if(x)try{return(await openBox({id:'cle',key:wrap},x)).ak}catch{}
 throw refuse('Ouvre d’abord l’app sur un appareil encore connecté à ce compte, puis réessaie ici.');
}
const passCall=(email,password)=>authCall('signInWithPassword',{email,password,returnSecureToken:true});
const setPass=async(email,pw)=>{const j=await authCall('update',{idToken:await token(),password:pw,returnSecureToken:true});if(j.idToken){keepToken(j);return j.refreshToken}const x=await passCall(email,pw);keepToken(x);return x.refreshToken};
async function signUp(email,pw){const j=await authCall('signUp',{email,password:pw,returnSecureToken:true});keepToken(j);openAccount(j,email,await createKeys(j.localId))}
const sameAccount=j=>{const old=account();if(old&&old.uid!==j.localId)throw refuse('Un autre compte est ouvert sur cet appareil. Déconnecte-le d’abord.')};
async function signIn(email,pw){
 let j,d;try{j=await passCall(email,pw)}catch(e){if(!/INVALID_LOGIN|INVALID_PASSWORD/.test(e.message))throw e;d=await fromPassword(email,pw);try{j=await passCall(email,d.auth)}catch{throw e}}
 sameAccount(j);keepToken(j);const ak=await readKey(j.localId,d?.wrap);
 if(d){if(ak)await must(data_(`users/${j.localId}/key`,{p:PLAIN+ak}));j.refreshToken=await setPass(email,pw)} /* ancien compte : il passe au système actuel */
 openAccount(j,email,ak?{ak}:await createKeys(j.localId)); /* sans clé : inscription interrompue la première fois */
}
async function changePassword(old,pw){const c=account();await signIn(c.email,old);const rt=await setPass(c.email,pw);setAccount({...account(),rt})}
/* ancien compte encore ouvert ici : sa clé rejoint la base et le code de secours disparaît */
async function modernise(c,code){await must(data_('',{[`users/${c.uid}/key`]:{p:PLAIN+c.ak},[`recover/${(await fromCode(code)).id}`]:null},'PATCH'))}

/* ---- coffre : quels voyages, avec quelle clé ---- */
const solo=()=>({id:hex(16),key:b64(crypto.getRandomValues(new Uint8Array(32))),n:0,solo:true,dirty:true});
const ownChecks=k=>ls.get('check-'+k,[]).filter(x=>!isResa(x)).sort();
/* un voyage de l'appareil sans clé en reçoit une : il rejoint le compte */
function enrol(){const l=local();let on=false;for(const k in l)if(!syncs()[k]){ensureIds(l[k]);if(k===id&&T)ensureIds(T);on=setSync(k,solo())}if(on){if(l[id]&&T)l[id]=T;ls.set('trips',l)}}
function myVault(c){
 const l=local(),s=syncs(),b=c.base||EMPTY(),v={...EMPTY(),name:myName(),...(c.pair&&{pair:c.pair})};
 for(const k in s)if(l[k]){v.trips[k]={id:s[k].id,key:s[k].key,solo:!!s[k].solo};if(!sealedTrip(s[k]))v.checks[k]=ownChecks(k)}
 for(const k in c.wait||{})if(!l[k]&&b.trips[k]){v.trips[k]=b.trips[k];if(b.checks[k])v.checks[k]=b.checks[k]} /* pas encore téléchargé : à ne pas prendre pour une suppression */
 return v;
}
function mergeVault(b,m,t){
 const pair=t.pair||m.pair,o={...EMPTY(),name:three(b.name,m.name,t.name)||'',...(pair&&{pair})}; /* pair : de quoi suivre un voyage dont le lien change */
 for(const k of new Set([...Object.keys(m.trips),...Object.keys(t.trips)])){
  const x=b.trips[k],mine=m.trips[k],his=t.trips[k];let v=same(his,x)?mine:his;
  if(!his&&x&&mine&&syncs()[k]?.dirty)v=mine.solo?(s=>{setSync(k,s);return{id:s.id,key:s.key,solo:true}})({...solo(),...lockOf(syncs()[k])}):mine; /* supprimé ailleurs, mais modifié ici : gardé */
  if(v){o.trips[k]=v;if(!sealedTrip(syncs()[k])&&(m.checks[k]||t.checks[k]))o.checks[k]=names(b.checks[k]||[],m.checks[k]||t.checks[k]||[],t.checks[k]||m.checks[k]||[]).sort()}
 }
 return o;
}
async function fetchTrip(k,x){
 const r=await call(x.id);if(!r.ok)throw Error(r.status);const y=await r.json();if(!y)return false;
 if(movedText(y.d)){const to=await follow(x,y.d);if(!to)return'off';vaultSoon();return fetchTrip(k,{...x,...to})}
 if(lockedText(y.d))return'pw';
 const{free,...d}=await unseal(x,y.d);if(!storeTrip(k,x,d,y.n))throw Error('place');return true;
}
async function applyVault(v){
 let changed=false;const wait={};
 for(const k in syncs())if(!v.trips[k]&&local()[k]){const l=local();delete l[k];ls.set('trips',l);setSync(k);forget(k);changed=true;if(k===id&&T){home();toast('Ce voyage a été supprimé depuis un autre appareil.')}}
 for(const k in v.trips){const x=v.trips[k],s=syncs()[k];
  if(!local()[k]){const old=account()?.wait?.[k];let ok=old;try{ok=await fetchTrip(k,x)}catch(e){console.warn('voyage',e)}if(ok!==true){wait[k]=ok==='pw'||ok==='off'?ok:1;if(wait[k]!==old)changed=true;continue}changed=true}
  else if(s&&s.id!==x.id&&!s.solo&&!x.solo){keepVersion(k,true);setSync(k,{...s,...x,n:0,moved:true})} /* lien changé depuis un autre appareil du compte */
  else if(!s||s.id!==x.id){keepVersion(k,true);setSync(k,{...x,...lockOf(s),n:0,dirty:true})}
  else if(s.solo!==x.solo||s.gone){const{gone,...rest}=s;setSync(k,{...rest,solo:x.solo,...(gone?{n:0,base:undefined,dirty:true}:{})})}
  if(!sealedTrip(syncs()[k])&&!same(ownChecks(k),v.checks[k]||[]))ls.set('check-'+k,[...(v.checks[k]||[]),...ls.get('check-'+k,[]).filter(isResa)]);
 }
 if(v.name)setName(v.name);return{changed,wait};
}
function showVault(t){vaultState=t;const e=$('#comptestate');if(e)e.textContent=t}
async function vaultSync(force){
 let c=account();if(!c||c.out)return false;if(vaultRun){vaultRun=2;return false}
 enrol();if(!force&&Date.now()-vaultAt<30000&&c.base&&same(myVault(c),c.base)&&!Object.values(c.wait||{}).includes(1))return true;
 vaultRun=1;let ok=false,changed=false;const first=!c.base;showVault('Synchronisation…');
 try{for(let i=0;i<6&&!ok;i++){
  const uid=c.uid,r=await must(data_(`users/${uid}/vault`));
  if(occupied()){showVault('En attente');break} /* une fenêtre est ouverte : on reprend à sa fermeture */
  c=account();if(c?.uid!==uid)break;enrol();
  const theirs=r?r.n===c.n&&c.base?c.base:await openBox(box_(c),r.d):EMPTY(),base=c.base||EMPTY();
  if(theirs.code)await modernise(c,theirs.code);
  if(occupied()||account()?.uid!==uid)break;
  if(!c.mid||!theirs.pair&&!c.pair){const more={mid:await memberId(uid),pair:theirs.pair||c.pair||await newPair()};if(occupied()||account()?.uid!==uid)break;setAccount({...account(),...more});c=account()}
  const mine=myVault(c),next=mergeVault(base,mine,theirs),a=await applyVault(next);changed||=a.changed;
  if(account()?.uid!==uid)break;setAccount({...account(),n:r?.n||0,base:theirs,wait:a.wait,pair:next.pair});
  if(!same(next,theirs)){
   const w=await data_(`users/${uid}/vault`,{d:await seal(box_(c),next),n:(r?.n||0)+1});
   if(w.status===401||w.status===412){c=account();await new Promise(z=>setTimeout(z,200+Math.random()*500));continue}if(!w.ok)throw Error(w.status);
   if(account()?.uid!==uid)break;setAccount({...account(),n:(r?.n||0)+1,base:next});
   for(const k in theirs.trips)if(theirs.trips[k].solo&&!Object.values(next.trips).some(x=>x.id===theirs.trips[k].id))call(theirs.trips[k].id,null,'DELETE').catch(()=>{});
  }
  ok=true;
 }
 if(ok){vaultAt=Date.now();showVault('À jour');guard()}}
 catch(e){console.warn('compte',e);showVault(account()?.out?'Reconnecte-toi':navigator.onLine?'Synchronisation impossible pour le moment':'Hors ligne : envoi au retour du réseau')}
 const again=vaultRun===2;vaultRun=0;if((changed||first)&&!T)home();if(ok)for(const k in syncs())syncNow(k);openStream();if(again)vaultSoon();else if(ok&&Object.values(account()?.wait||{}).includes(1)){clearTimeout(vaultTimer);vaultTimer=setTimeout(()=>vaultSync(true),15000)} /* voyage pas encore envoyé par l'autre appareil */
 return ok;
}
function vaultSoon(){if(!account())return;clearTimeout(vaultTimer);vaultTimer=setTimeout(()=>vaultSync(),1200)}
function clearDevice(){clearTimeout(vaultTimer);closeStream();for(const k of Object.keys(localStorage))if(/^(check|versions|journal|pw|moi|vu)-/.test(k)||['trips','sync','compte','last','prenom','backup'].includes(k))localStorage.removeItem(k);idToken=null;vaultState='';keepCopies()}

/* ---- écrans ---- */
const LEGAL='<a href="confidentialite.html" target="_blank" rel="noopener">Confidentialité</a> · <a href="mentions-legales.html" target="_blank" rel="noopener">Mentions légales</a>';
/* le compte est l'entrée de l'app : sans lui, seul l'écran de connexion s'affiche. Session finie : les voyages restent visibles */
const locked=()=>ACCOUNTS&&!account(),askAccount=()=>!!account()?.out;
const joinNote=()=>{const n=Object.values(local()).filter(t=>!t.sample||t.sample==='essai').length;return locked()&&n?`<p><small>${n>1?`Les ${n} voyages de cet appareil rejoindront`:'Le voyage de cet appareil rejoindra'} ton compte.</small></p>`:''};
/* premier passage dans un navigateur : l'app se présente. Ailleurs (icône installée, invitation, voyage déjà là) : la connexion, tout de suite */
const newcomer=()=>!ls.get('invitation')&&Object.values(local()).every(t=>t.sample)&&!installed();
const phone=(n,alt,lazy=true)=>`<img class="phone" src="apercus/${n}.webp" width="620" height="1342" alt="${alt}" ${lazy?'loading="lazy"':''}>`;
const LOGO='<img class="logo" src="icon-512.png?4" width="512" height="512" alt="">',MAP_ALT='La carte d’une journée à Lisbonne : cinq étapes numérotées, reliées par le trajet à pied.';
/* page de présentation : la phrase, la ligne, puis une journée d'exemple à Lisbonne */
const TOUR_PATH='M303 125L312 160L327 185L333 197L326 211L326 216L327 231L329 236L346 233L348 234L383 223L404 246L430 254L455 256L453 261L457 263L456 270L462 273L462 272L462 273L456 270L452 270L451 281L458 281L463 276L474 279L482 272L498 278L499 272L502 267L516 252L522 257L543 251L546 247L561 260L588 266L600 271L605 261L593 285L593 289L583 298L570 298L556 295L553 297L545 306L515 328L502 344L498 344L482 375L474 382L457 386L455 377L453 376L428 376L386 373L362 366L352 368L352 363L352 368L324 372L324 374L317 375L312 379L309 387L312 395L314 397L313 402L323 404L325 412L320 436L294 431L241 427L248 451L245 452L247 457L214 458L190 466L179 471L183 484L173 487L161 540L158 538L159 537',TOUR_PINS=[[303,125],[462,272],[602,260],[350,363],[158,535]];
/* écrans d'exemple : mêmes classes que l'app, pour rester à son image */
const shot=(c,p)=>`<span class="thumb ${c}${p?' has':''}" ${p?`style="background-image:url(apercus/${p}.webp)"`:''}>${ic(TYPES[c.split(' ')[0]][2],22)}</span>`;
const bill=(who,n)=>`<li>${who}<b>${n}</b></li>`,demoStep=(c,time,name,sub,p,a='rest',b='rest')=>`<div class="item st ${a==='done'?'gone done':a==='go'?'go':''} a-${a} b-${b}"><i class="dot"></i><div class="stop"><span class="txt"><b>${name}</b><span class="when"><span class="at ${c}"><b>${hm(time)}</b></span><small>${sub}</small></span></span>${shot(c+' rond',p)}</div></div>`,demoHop=(t,i='walk',a='rest')=>`<div class="way a-${a}"><div class="hop">${ic(i,16)} ${t}</div></div>`;
const demoFound=(i,c,name,sub)=>`<li>${shot(c)}<span><b>${name}</b><small>${sub}</small></span></li>`;
/* la même journée en ligne, à 12:05 : ce qui est fait, le trajet en cours, la suite */
const demoLine=`<span class="hline">${[['done','out','castelo','Fait'],['done','out','luzia','Fait'],['go','eat','alfama','12:30'],['','in','','14:15']].map(([s,c,p,h])=>`<span class="hst ${s}"><i class="dot"></i><span class="bub">${shot(c+' rond',p)}<b class="${s==='go'?'go':s?'':c}">${hm(h)}</b></span></span>`).join('')}</span>`;
const demoCard=`<span class="dcard"><span><b class="t">Pars dans <em class="k eat">20 min</em></b><small>Déjeuner à Alfama, 5 min à pied</small></span><span class="goround">${ic('out',26)}</span></span>`;
const PLAN_IMG='<picture><source srcset="apercus/plan-nuit.svg" media="(prefers-color-scheme:dark)"><img src="apercus/plan.svg" width="760" height="680" alt=""></picture>';
const demoMap=`<span class="bout"><span>${PLAN_IMG}<svg viewBox="0 0 760 680"><path class="halo" pathLength="1" d="${TOUR_PATH}"/><path class="way" pathLength="1" d="${TOUR_PATH}"/>${TOUR_PINS.map(([x,y],i)=>`<circle class="dot ${['out','out','eat','in','out'][i]}" cx="${x}" cy="${y}" r="${i===2?18:12}"/>`).join('')}</svg></span></span>`;
/* visible seulement dans le grand téléphone, qui a plus de place */
const more_=h=>`<div class="plus_">${h}</div>`,demoDay=(t,l)=>`<span class="djour"><b>${t}</b><span>${l.map(([c,p])=>shot(c+' rond',p)).join('')}</span></span>`;
const demoAdd=`<span class="fake">Ajouter une dépense</span>`;
/* type, heure, lieu, titre, texte, onglet de l'app, écran */
const TOUR=[
 ['out','09:30','Castelo de São Jorge','Place tes envies','Ajoute un lieu : il prend sa place dans la journée et sur la carte. Mapstep calcule le trajet entre chaque étape.','jour',`<b class="t">Encore <em class="k out">trois étapes</em>, fini vers 14 h.</b><div class="line">${demoStep('out','09:30','Castelo','1 h 30 sur place','castelo','none')}${demoHop('6 min')}${demoStep('out','11:15','Santa Luzia','30 min sur place','luzia')}${demoHop('5 min')}${demoStep('eat','12:30','Déjeuner à Alfama','1 h sur place','alfama','rest','none')}</div>`],
 ['out','11:15','Miradouro de Santa Luzia','Pars à la bonne heure','Profite de la vue. Mapstep te dit quand partir et où aller. Tes étapes sont en photo sur la carte, et ta journée se lit comme une ligne de métro.','jour',`${demoMap}${demoCard}${demoLine}`],
 ['eat','12:30','Déjeuner à Alfama','Trouve autour de toi','Un resto, un café, une pharmacie : cherche à deux pas, regarde les horaires, puis ajoute le lieu à ta journée.','jour',`<b class="t">Autour de moi</b><span class="chips_"><i class="sel">Restaurant</i><i>Café</i><i>Parc</i><i>Pharmacie</i></span><ul class="found_">${demoFound('food','eat','Cuisine portugaise','3 min à pied, ouvert jusqu’à 15 h')}${demoFound('food','eat','Table végétarienne','6 min à pied, options végétariennes')}</ul>${more_(`<ul class="found_">${demoFound('food','eat','Poisson grillé','8 min à pied, réservation conseillée')}</ul>`)}`],
 ['in','14:15','Museu do Aljube','Décidez ensemble','Invite tes proches avec un lien ou un QR code. Chacun voit et modifie le même programme.','voyage',`<b class="t">Depuis ta dernière visite</b><ul class="found_"><li><span class="who">L</span><span><b>Léa</b><small>a ajouté « Museu do Aljube »</small></span></li><li><span class="who">T</span><span><b>Tom</b><small>a rejoint le voyage</small></span></li></ul><span class="fake calm">Inviter un membre</span>${more_(demoDay('Aujourd’hui',[['out','castelo'],['out','luzia'],['eat','alfama'],['in',''],['out','']])+demoDay('Demain',[['in',''],['eat',''],['out','']]))}`],
 ['out','16:00','Praça do Comércio','Monte dans le bon tram','Le nom de la ligne, sa couleur et sa direction, dans beaucoup de villes.','jour',`<b class="t">Pars dans <em class="k out">5 min</em>, direction Torre de Belém.</b><div class="line">${demoStep('out','16:00','Praça do Comércio','45 min sur place','','none')}<div class="way a-rest"><div class="hop"><span class="ligne"><i>15E</i> direction Algés</span></div></div>${demoStep('out','17:20','Torre de Belém','45 min sur place')}${demoHop('12 min')}${demoStep('eat','18:20','Goûter à Belém','30 min sur place','','rest','none')}</div>`],
 ['soir','20:00','Le soir, à l’hôtel','Fais les comptes en un regard','Chacun note ce qu’il a payé, dans la monnaie du pays. Mapstep dit qui doit combien à qui.','outils',`<b class="t">On te doit <em class="k eat" data-somme="104.6">104,60 €</em>.</b><ul class="bills">${bill('Inès te doit','75,70 €')}${bill('Tom te doit','28,90 €')}</ul>${demoAdd}${more_(`<b class="st_">Dernières dépenses</b><ul class="bills">${bill('Dîner, payé par Tom','61,10 €')}${bill('Pastéis, payés par Inès','14,30 €')}${bill('Hôtel, payé par toi','194,60 €')}</ul>`)}`]];
const demoNav=on=>`<span class="nav_">${TABS.map(([k,i,l])=>`<i class="${k===on?'sel':''}">${ic(i,20)}${l}</i>`).join('')}</span>`;
const EXTRAS=[['check','Une liste à préparer','Passeport, chargeur, réservations : coche au fur et à mesure.','out'],['sort','Un convertisseur','Le prix dans ta monnaie, avant de sortir ta carte.','in'],['save','Utile sans réseau','Ton programme et tes comptes restent sur ton téléphone.','eat'],['lock','Des voyages chiffrés','Le contenu est chiffré avant l’envoi. Ajoute un mot de passe à un voyage si tu veux.','out']];
/* les cinq points du M sont les cinq étapes de la journée : abscisse et ordonnée sur la grille du logo, type, heure, photo */
const HALTES=[[5,18,'out','09:30','castelo'],[5,5,'out','11:15','luzia'],[12,12,'eat','12:30','alfama'],[19,5,'in','14:15',''],[19,18,'out','16:00','']],DAY_STOPS=['Castelo','Santa Luzia','Déjeuner à Alfama','Museu do Aljube','Praça do Comércio','Hôtel'];
function landing(){
 V.innerHTML=`<div class="homepage landing"><svg class="trait" aria-hidden="true"></svg><svg class="trait" aria-hidden="true"></svg><div class="montant" aria-hidden="true"><s></s><i></i></div><section class="hero"><header><b>${LOGO}Mapstep</b><button class="plain" data-a="signin">Se connecter</button></header>
<div class="welcome"><h1>Ton voyage, <span>étape par étape.</span></h1><p>Mapstep range ta journée sur une carte et te dit quand partir.</p><div class="cta"><button class="big" data-a="signup">Créer mon voyage</button>${tryButton()}</div><small>Gratuit et sans publicité. L’essai ouvre un voyage d’exemple à Lisbonne.</small></div>
<div class="signe" role="img" aria-label="Une journée de cinq étapes, reliées par un trait qui dessine le M de Mapstep.">${HALTES.map(([x,y,c,h,p])=>`<span class="halte bub" style="left:${(x-2.5)/19*100}%;top:${(y-2.5)/18*100}%">${shot(c+' rond',p)}<b class="${c}">${hm(h)}</b></span>`).join('')}</div></section>
<section class="tour"><div class="vue"><h2 class="intro">Une journée à Lisbonne, avec Mapstep</h2></div><div class="journee"><ol>${TOUR.map(([c,h,where,t,p,,demo],i)=>`<li class="${c}" id="tour-${i}"><i class="num" aria-hidden="true">${c==='soir'?ic('bed',22):i+1}</i><div><small>${hm(h)}, ${where.replace(/^Le/,'le')}</small><h3 tabindex="-1">${t}</h3><p>${p}</p></div><figure aria-hidden="true">${demo}</figure></li>`).join('')}</ol>
<div class="fil" aria-hidden="true"><i><b>9 h 30</b></i></div><div class="tel" aria-hidden="true"><div>${TOUR.map(([,h,,,,on,demo],i)=>`<div class="ecran_${i?'':' vu'}"><small class="heure">${hm(h)}</small><div>${demo}</div>${demoNav(on)}</div>`).join('')}</div></div></div></section>
<section class="extras suite"><h2>Et dans ta poche</h2><ul>${EXTRAS.map(([i,t,p,c])=>`<li class="${c}"><i class="num" aria-hidden="true">${ic(i,22)}</i><h3>${t}</h3><p>${p}</p></li>`).join('')}</ul></section>
${installSection()}
<section class="last"><svg class="pli" viewBox="0 0 360 350" aria-hidden="true"></svg><h2>Où pars-tu ?</h2><p>Crée ton premier voyage. Tu le retrouveras sur ton téléphone, ta tablette et ton ordinateur.</p><button class="big" data-a="signup">Créer mon voyage</button>${tryButton()}<small>Photos de Lisbonne : <a href="https://commons.wikimedia.org/wiki/File:Alfama-CCBY.jpg" target="_blank" rel="noopener">Alfama</a> par Miguel Vieira (<a href="https://creativecommons.org/licenses/by/2.0/deed.fr" target="_blank" rel="noopener">CC BY 2.0</a>), <a href="https://commons.wikimedia.org/wiki/File:CastleSaintGeorge.jpg" target="_blank" rel="noopener">le château</a> par Massimo Catarinella (<a href="https://creativecommons.org/licenses/by/3.0/deed.fr" target="_blank" rel="noopener">CC BY 3.0</a>), <a href="https://commons.wikimedia.org/wiki/File:Lisbao-Miradouro_Santa_Luzia.jpg" target="_blank" rel="noopener">Santa Luzia</a> par Hansfotos (<a href="https://creativecommons.org/licenses/by-sa/4.0/deed.fr" target="_blank" rel="noopener">CC BY-SA 4.0</a>), recadrées.</small><small>${LEGAL}</small></section><button class="flotte" data-a="signup" tabindex="-1" aria-hidden="true">Créer mon voyage</button></div>`;
 drawTrait();
}
/* un seul trait pour toute la page : il dessine le M en haut, passe derrière la photo, relie les étapes puis les réglages, et rejoint en bas la journée qui se plie en M.
   La longue partie droite n'est pas dessinée par le script : son encre est « collante », tenue par le navigateur comme la pastille de l'heure, donc jamais en retard sur le doigt. Les deux virages se dessinent d'eux-mêmes, une fois */
let trait=null;
/* un bout de trait courbe : son tracé, son fond, sa traîne de couleur */
function strand(svg,d,track){
 const PARTS=30;svg.innerHTML=`<path class="fond_" d="${d}"/><path class="fait_" d="${d}"/>${`<path d="${d}"/>`.repeat(PARTS)}`;const[bg,ink,...tail]=svg.children,L=bg.getTotalLength(),dash=(e,a,b)=>e.style.strokeDasharray=`0 ${a} ${Math.max(0,b-a)} ${L+50}`;
 /* encre de a à b ; k : force de la couleur en tête */
 return{L,draw(a,b,hue,k,from=track){dash(bg,Math.max(from,a),L);dash(ink,a,b);const w=Math.min(260,b-a);tail.forEach((e,i)=>{e.style.display=k>.01?'':'none';if(k<=.01)return;dash(e,b-w*(1-i/PARTS),b-w*(1-(i+1)/PARTS)+(i<PARTS-1?1:0));e.style.stroke=`color-mix(in oklab,var(--${hue}) ${(k*100*((i+1)/PARTS)**1.4).toFixed(0)}%,var(--ink))`})}};
}
function drawTrait(){
 const box=$('.landing'),[up,down]=box.querySelectorAll('.trait'),col=$('.montant'),calm=geste.calm.matches,last=$('.pli'),fold=folding(last,DAY_STOPS),END=2900,halts=[...box.querySelectorAll('.halte')],posts=[...box.querySelectorAll('.num')],tours=posts.filter(e=>e.closest('.tour'));
 /* a : le M puis le premier virage (0 à 1 chacun) ; b : le virage du bas ; gone : la fin du trait filée dans la dernière journée */
 const me=trait={box,posts,tours,a:calm?1:0,a2:calm?1:0,b:calm?1:0,gone:calm?1:0,glow:0};
 const play=(ms,f,end)=>{let t0=0;const g=now=>{if(!box.isConnected)return;t0||=now;const t=Math.min(ms,now-t0);f(t);t<ms?requestAnimationFrame(g):end?.()};requestAnimationFrame(g)};
 const paint=()=>{
  const{top,bot,dM,m}=me;let hue='out',h=me.a*dM;if(me.a<1){let s=0;const w=m.slice(1).findIndex((p,i)=>(s+=Math.hypot(p[0]-m[i][0],p[1]-m[i][1]))>=h);hue=HALTES[w<0?4:w+1][2]}else h+=me.a2*(top.L-dM);
  up.firstChild.style.opacity=geste.lin(me.a,.94,1);top.draw(0,h,hue,me.a<1?1:me.glow,dM);
  if(me.b>0)bot.draw(me.gone*bot.L,me.foot+(bot.L-me.foot)*me.b,'eat',me.gone<1?1:0,me.foot);else bot.draw(0,0,'eat',0,me.foot);
 };
 me.shape=()=>{
  const o=box.getBoundingClientRect(),mid=e=>{const r=e.getBoundingClientRect();return[r.left-o.left+r.width/2,r.top-o.top+r.height/2]},sig=$('.signe').getBoundingClientRect(),end_=$('.last').getBoundingClientRect(),pw=last.clientWidth||last.getBoundingClientRect().width;
  const m=HALTES.map(([x,y])=>[sig.left-o.left+(x-2.5)/19*sig.width,sig.top-o.top+(y-2.5)/18*sig.height]),at=posts.map(mid),[fx,fy]=m[4],[nx]=at[0],ly=at.at(-1)[1],r=30;
  /* px, py : première station de la journée dessinée tout en bas */
  const px=end_.left-o.left+(end_.width-pw)/2+pw/6,py=end_.top-o.top+parseFloat(getComputedStyle($('.last')).paddingTop)+pw/9,yb=(sig.bottom+$('.tour').getBoundingClientRect().top)/2-o.top,yc=($('.onhome').getBoundingClientRect().bottom+end_.top)/2-o.top,q=Math.min(r,Math.abs(px-nx)/2),w=Math.sign(px-nx)||1;
  const top=strand(up,`M${m.map(p=>p.join(' ')).join('L')}V${yb-r}Q${fx} ${yb} ${fx-r} ${yb}H${nx+r}Q${nx} ${yb} ${nx} ${yb+r}`,0),bot=strand(down,`M${nx} ${ly}V${yc-q}Q${nx} ${yc} ${nx+q*w} ${yc}H${px-q*w}Q${px} ${yc} ${px} ${yc+q}V${py}`,0);
  Object.assign(me,{m,at:at.map(p=>p[1]),nx,ly,py,yb,top,bot,y0:yb+r,y1:yc-q,foot:yc-q-ly,dM:m.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-m[i][0],p[1]-m[i][1]),0),page:o.top+scrollY,mid:$('.montant>s').offsetHeight});
  col.style.left=nx+'px';col.style.top=me.y0+'px';col.style.height=(me.gone||me.sucking?ly:me.y1)-me.y0+'px';
  /* la pastille de l'heure s'arrête sur la dernière étape */
  const j=$('.journee').getBoundingClientRect();$('.fil').style.bottom=j.bottom-o.top-me.at[tours.length-1]-11+'px';paint();tourMove();
 };
 new ResizeObserver(()=>{if(box.isConnected)me.shape()}).observe(box);
 /* premier virage : dès qu'il est à l'écran, le M fini */
 me.leave=()=>{if(me.left||me.a<1)return;me.left=true;play(1000,t=>{me.a2=geste.ease(t/800);me.glow=1-geste.lin(t,750,1000);paint()})};
 /* arrivé en bas : le trait prend le virage, file dans la première station, puis la journée se plie en M, une fois */
 me.arrive=()=>{if(me.off)return;me.off=true;play(450,t=>{me.b=geste.ease(t/450);paint()},()=>{me.sucking=true;col.style.height=me.ly-me.y0+'px';play(END,t=>{if(me.gone<1){me.gone=geste.ease(geste.lin(t,60,760));paint()}fold(t);last.style.translate=`0 ${geste.ease(geste.lin(t,1500,2300))*13}%`})})};
 const scenes=new IntersectionObserver(l=>l.forEach(e=>{if(e.isIntersecting){scenes.unobserve(e.target);plays(e.target,true)}}),{rootMargin:'0px 0px -28%'});box.querySelectorAll('.tour li figure').forEach(e=>scenes.observe(e));
 if(calm){me.off=me.left=true;halts.forEach(e=>e.classList.add('vu'));fold(END);last.style.translate='0 13%';return me.shape()}
 fold(0);me.shape();
 play(1800,t=>{me.a=geste.ease(geste.lin(t,250,1750));const h=me.a*me.dM;let n=0;halts.forEach((e,i)=>{if(i)n+=Math.hypot(me.m[i][0]-me.m[i-1][0],me.m[i][1]-me.m[i-1][1]);if(h>=n-30&&t>120)e.classList.add('vu')});paint()},()=>{me.a=1;let n=0;play(500,t=>{if(me.left)return;me.glow=1-t/500;paint()},tourMove);tourMove()});
}
/* une somme qui se compte */
function countUp(e){const n=+e.dataset.somme,t0=performance.now(),f=()=>{if(!e.isConnected)return;const k=geste.out((performance.now()-t0)/900);e.textContent=(n*k).toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2})+'\u00a0€';if(k<1)requestAnimationFrame(f)};f()}
/* un écran d'exemple qu'on atteint joue sa petite scène */
function plays(e,on){if(e.classList.contains('joue')===on)return;e.classList.toggle('joue',on);if(on&&!geste.calm.matches)e.querySelectorAll('[data-somme]').forEach(countUp)}
/* en faisant défiler : l'heure avance, les numéros s'allument, le téléphone change d'écran. Rien n'est mesuré ici (les places sont gardées par shape) et la page n'est touchée que si quelque chose change */
function tourMove(){
 const me=trait;if(!me?.at||!me.box.isConnected)return;const H=innerHeight,y=scrollY,all=document.documentElement.scrollHeight,foot=y>50&&y+H>=all-6,here=y-me.page+me.mid+11,at=me.at,N_=me.tours.length;
 const k=Math.max(0,at.slice(0,N_).findLastIndex?.(v=>v<=here+3)??0),n=Math.min(k+1,N_-1),q=n>k?Math.min(1,Math.max(0,(here-at[k])/(at[n]-at[k]))):0,m=toMin(TOUR[k][1])+q*(toMin(TOUR[n][1])-toMin(TOUR[k][1])),set=(key,v,f)=>{if(me[key]!==v){me[key]=v;f(v)}};
 set('clock',hm(q<.03?toMin(TOUR[k][1]):Math.round(m/5)*5),v=>$('.fil b').textContent=v);
 set('screen',q>.55?n:k,v=>document.querySelectorAll('.ecran_').forEach((e,i)=>{e.classList.toggle('vu',i===v);plays(e,i===v)}));
 set('reach',foot?at.length:at.filter(v=>v<=here+16).length,v=>{me.posts.forEach((e,i)=>e.classList.toggle('vu',i<v));const c=v>=at.length?'eat':['in','out','eat'].find(x=>me.posts[v].closest('.'+x))||'eat';me.box.style.setProperty('--feu',`var(--${c})`)});
 set('onway',me.reach>0&&here<at[N_-1]+60,v=>$('.fil').classList.toggle('vu',v));
 set('full',foot,v=>$('.montant').classList.toggle('plein',v));
 /* le bouton revient quand on remonte franchement, jamais par-dessus la lecture */
 if(me.far===undefined||(me.up?y<me.far:y>me.far))me.far=y;if(Math.abs(y-me.far)>70){me.up=!me.up;me.far=y}
 set('pill',!!me.up&&y>me.page+me.yb&&y+H*.8<me.page+me.py-60,v=>$('.flotte').classList.toggle('vu',v));
 if(me.a===1&&me.page+me.yb<y+H*.92)me.leave();
 if(foot||here>=me.y1)me.arrive();
}
let tourWait=0;for(const e of['scroll','resize'])addEventListener(e,()=>{if(!tourWait&&$('.tour'))tourWait=requestAnimationFrame(()=>{tourWait=0;tourMove()})},{passive:true});
function loginPage(){
 if(newcomer())return landing();
 V.innerHTML=`<div class="homepage login"><section class="welcome">${LOGO}<h1>Mapstep</h1><div id="invited"><p>${ls.get('invitation')?'Un voyage t’attend. Connecte-toi ou crée un compte pour le rejoindre.':'Connecte-toi pour retrouver tes voyages, sur tous tes appareils.'}</p></div><button class="big" data-a="signin">Se connecter</button><button class="wide" data-a="signup">Créer un compte</button>${ls.get('invitation')||Object.values(local()).some(x=>!x.sample)?'':tryButton().replace('wide','plain')}${joinNote()}${CONTACT?'<button class="plain" data-a="report">Un problème pour te connecter ?</button>':''}<small>${LEGAL}</small></section>${phone('carte',MAP_ALT)}</div>`;
 peek();
}
/* une fois connecté : l'invitation reçue avant la connexion est suivie */
const entered=text=>()=>{const h=ls.get('invitation');localStorage.removeItem('invitation');if(h)join(h).then(k=>k&&open_(k));else if(text||trialKept)toast([text,trialKept?'Ton essai est dans tes voyages.':''].filter(Boolean).join(' '));trialKept=0};
const welcomeCard=()=>!askAccount()?'':`<section class="welcome"><h2>Reconnecte-toi</h2><p>Ta session a pris fin, par exemple après un changement de mot de passe.</p><button class="big" data-a="signin">Se connecter</button></section>`;
const accountLine=()=>{if(!ACCOUNTS)return'';const c=account();return`<button class="info" data-a="account">${ic('people')}<span><b>${c?'Mon compte':'Se connecter ou créer un compte'}</b><small ${c?'id="comptestate"':''}>${c?c.out?'Reconnecte-toi':esc(vaultState||c.email):'Pour retrouver tes voyages sur tous tes appareils.'}</small></span>${ic('next',18)}</button>`};
const pwField=(n,l,auto)=>`<label class="field"><span>${l}</span><input name="${n}" type="password" autocomplete="${auto}" required ${auto==='new-password'?`minlength="${PWMIN}"`:''}></label>`;
const mailField=()=>`<label class="field"><span>E-mail</span><input name="email" type="email" autocomplete="username" inputmode="email" autocapitalize="off" value="${esc(account()?.email||'')}" required></label>`;
/* fenêtre qui reste ouverte en cas d'erreur, pour ne rien retaper */
function secureForm(title,html,ok,run,extra=''){
 S.innerHTML=`<form><h2 tabindex="-1" autofocus>${title}</h2>${html}<p class="warn" role="alert" hidden></p><div class="foot"><button class="big">${ok}</button></div>${extra}<button type="button" class="ghost" data-a="close">Annuler</button></form>`;S.staying=null;
 const f=S.querySelector('form'),b=f.querySelector('.big'),w=f.querySelector('.warn');
 f.onsubmit=async e=>{e.preventDefault();if(b.disabled)return;const v=Object.fromEntries(new FormData(f));b.disabled=true;b.textContent='Un instant…';w.hidden=true;
  try{const next=await run({...v,email:v.email?.trim().toLowerCase()});if(f.isConnected){S.close();setTimeout(()=>{next?.();vaultSync(true)},60)}else vaultSync(true)}
  catch(x){console.warn(x);w.textContent=whyNot(x);w.hidden=false;b.disabled=false;b.textContent=ok}};
 if(!S.open)S.showModal();S.scrollTop=0;
}
const twice=v=>{if(v.pw!==v.pw2)throw refuse('Les deux mots de passe sont différents.');if(v.pw.length<PWMIN)throw refuse(`Le mot de passe doit faire au moins ${PWMIN} caractères.`)};
const twoPw=pwField('pw',`Nouveau mot de passe (${PWMIN} caractères au moins)`,'new-password')+pwField('pw2','Le même, une deuxième fois','new-password');
const redraw=()=>T?render():home();
function signInForm(){secureForm('Se connecter',mailField()+pwField('pw','Mot de passe','current-password')+joinNote(),'Se connecter',async v=>{await signIn(v.email,v.pw);redraw();return entered()},'<button type="button" class="ghost" data-a="signup">Créer un compte</button><button type="button" class="ghost" data-a="forgot">Mot de passe oublié</button>')}
function signUpForm(){secureForm('Créer un compte',mailField()+twoPw+joinNote()+`<p><small>Vérifie bien ton e-mail : c’est lui qui servira si tu oublies ton mot de passe. ${LEGAL}</small></p>`,'Créer mon compte',async v=>{twice(v);await signUp(v.email,v.pw);redraw();return entered(`Compte créé avec ${v.email}.`)},'<button type="button" class="ghost" data-a="signin">J’ai déjà un compte</button>')}
function forgotForm(){secureForm('Mot de passe oublié','<p>Tu vas recevoir un e-mail avec un lien pour choisir un nouveau mot de passe. Tes voyages sont conservés.</p>'+mailField(),'Recevoir l’e-mail',async v=>{
 try{await authCall('sendOobCode',{requestType:'PASSWORD_RESET',email:v.email})}catch(e){if(!/EMAIL_NOT_FOUND/.test(e.message))throw e}
 return()=>sentSheet(v.email)},'<button type="button" class="ghost" data-a="signin">Retour à la connexion</button>')}
/* même réponse que le compte existe ou non */
function sentSheet(email){S.innerHTML=`<h2 tabindex="-1" autofocus>Regarde tes e-mails</h2><p>Si un compte existe avec ${esc(email)}, un e-mail vient de partir. Pense aux indésirables.</p><p>Choisis ton nouveau mot de passe avec le lien reçu, puis reviens te connecter ici.</p><button class="big" data-a="signin">Me connecter</button><button class="ghost" data-a="close">Fermer</button>`;if(!S.open)S.showModal();S.scrollTop=0}
/* lien reçu par e-mail : l'adresse porte un code à usage unique, retiré dès qu'il a servi */
const resetCode=()=>{const q=new URLSearchParams(location.search);return ACCOUNTS&&q.get('mode')==='resetPassword'&&q.get('oobCode')||''};
const dropCode=()=>history.replaceState(null,'',location.pathname);
function sheetWith(title,html){S.innerHTML=`<h2 tabindex="-1" autofocus>${title}</h2>${html}<button class="ghost" data-a="close">Fermer</button>`;S.staying=null;if(!S.open)S.showModal();S.scrollTop=0}
async function followReset(){
 const code=resetCode();if(!code)return;
 const over=()=>{dropCode();sheetWith('Ce lien ne marche plus','<p>Il a expiré ou il a déjà servi. Demande un nouvel e-mail pour choisir ton mot de passe.</p><button class="big" data-a="forgot">Recevoir un nouvel e-mail</button>')};
 const spent=e=>/OOB_CODE/.test(e.message);let email;
 try{email=(await authCall('resetPassword',{oobCode:code})).email}catch(e){return spent(e)?over():sheetWith('Pas de réponse',`<p>${esc(whyNot(e))}</p><button class="big" data-a="retryreset">Réessayer</button>`)}
 secureForm('Nouveau mot de passe',`<label class="field"><span>E-mail</span><input name="email" type="email" autocomplete="username" value="${esc(email)}" readonly></label>`+twoPw,'Enregistrer',async v=>{
  twice(v);try{await authCall('resetPassword',{oobCode:code,newPassword:v.pw})}catch(e){if(!spent(e))throw e;return over}
  dropCode();return()=>sheetWith('Mot de passe changé','<p>Reviens dans l’app et connecte-toi avec ton nouveau mot de passe. Tes voyages t’attendent.</p><button class="big" data-a="signin">Me connecter ici</button>')});
}
function accountSheet(){
 const c=account();if(!c||c.out)return signInForm();
 S.innerHTML=`<h2 tabindex="-1" autofocus>Mon compte</h2><p>${esc(c.email)}<br><small>${esc(vaultState||'Tes voyages se synchronisent entre tes appareils.')}</small></p>${nameField()}${CONTACT?'<button class="ghost" data-a="report">Signaler un problème</button>':''}<button class="ghost" data-a="changepw">Changer le mot de passe</button><button class="ghost" data-a="signout">Se déconnecter</button><button class="ghost danger" data-a="delaccount">Supprimer mon compte</button><p><small>${LEGAL}</small></p><button class="ghost" data-a="close">Fermer</button>`;
 if(!S.open)S.showModal();S.scrollTop=0;
}
async function signOut(b){
 if(!confirm('Se déconnecter ? Tes voyages restent dans ton compte et sont retirés de cet appareil.'))return;
 b.disabled=true;b.textContent='Un instant…';S.close();await new Promise(r=>setTimeout(r,80));
 for(let i=0;i<20&&(vaultRun||Object.values(running).some(Boolean));i++)await new Promise(r=>setTimeout(r,250));
 let ok=await vaultSync(true);for(let i=0;ok&&i<40&&Object.values(syncs()).some(s=>s.dirty);i++)await new Promise(r=>setTimeout(r,250));
 ok&&=!Object.values(syncs()).some(s=>s.dirty);
 if(!ok&&!confirm('Certaines modifications n’ont pas pu être envoyées. Si tu continues, elles seront perdues.'))return;
 await guarding;clearDevice();home();toast('Tu es déconnecté.');
}
function deleteAccountForm(){secureForm('Supprimer mon compte','<p>Ton compte et ses voyages seront effacés de nos serveurs. Ils seront aussi retirés de cet appareil. Les voyages partagés restent chez les autres membres.</p><p>Pour en garder une copie, touche d’abord « Sauvegarder » sur « Mes voyages ».</p>'+pwField('pw','Mot de passe','current-password'),'Supprimer définitivement',async v=>{
 await guarding;const c=account();await signIn(c.email,v.pw);const r=await must(data_(`users/${c.uid}/vault`)),all=r?await openBox(box_(c),r.d):c.base;
 for(const x of Object.values(all.trips))if(x.solo)await call(x.id,null,'DELETE');
 if(all.code)await modernise(c,all.code);await must(data_(`users/${c.uid}`,null,'DELETE'));await authCall('delete',{idToken:await token()});
 clearDevice();home();return()=>toast('Compte supprimé.')})}
const accountActions={
 account:accountSheet,signin:signInForm,signup:signUpForm,forgot:forgotForm,retryreset:followReset,signout:signOut,delaccount:deleteAccountForm,
 changepw:()=>secureForm('Changer le mot de passe',pwField('old','Mot de passe actuel','current-password')+twoPw,'Changer le mot de passe',async v=>{twice(v);await changePassword(v.old,v.pw);return()=>toast('Mot de passe changé. Tes autres appareils devront se reconnecter.')})
};
