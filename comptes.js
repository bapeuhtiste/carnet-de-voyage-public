/* Comptes (Firebase Authentication), masqués tant que AUTH_KEY est vide.
   Le mot de passe ne quitte jamais l'appareil : il donne une empreinte, envoyée pour se connecter, et une clé, gardée ici.
   Le coffre du compte contient les clés des voyages ; il est chiffré, la base ne peut pas le lire. */
const ACCOUNTS=!!SYNC&&typeof AUTH_KEY==='string'&&!!AUTH_KEY;
const account=()=>ACCOUNTS?ls.get('compte',null):null,setAccount=x=>x?ls.set('compte',x):localStorage.removeItem('compte');
const PWMIN=10,enc_=s=>new TextEncoder().encode(s);
let idToken=null,vaultRun=0,vaultTimer,vaultAt=0,vaultState='';

/* ---- clés ---- */
async function subKey(raw,info,n=32){const k=await crypto.subtle.importKey('raw',raw,'HKDF',false,['deriveBits']);return new Uint8Array(await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt:new Uint8Array(32),info:enc_('carnet '+info)},k,n*8))}
async function fromPassword(email,pw){
 const k=await crypto.subtle.importKey('raw',enc_(pw.normalize('NFKC')),'PBKDF2',false,['deriveBits']);
 const m=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:enc_('carnet-de-voyage|'+email)},k,256);
 return{auth:b64(await subKey(m,'connexion')),wrap:b64(await subKey(m,'coffre'))};
}
/* code de secours : 20 caractères sans lettre ambiguë (100 bits) */
const ABC='0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const newCode=()=>[...crypto.getRandomValues(new Uint8Array(20))].map(x=>ABC[x&31]).join('').match(/.{4}/g).join('-');
const cleanCode=s=>String(s).toUpperCase().replace(/O/g,'0').replace(/[IL]/g,'1').replace(/[^0-9A-Z]/g,'');
async function fromCode(code){const r=enc_(cleanCode(code));return{id:[...await subKey(r,'adresse',16)].map(x=>x.toString(16).padStart(2,'0')).join(''),key:b64(await subKey(r,'secours'))}}
const lockKey=(wrap,ak)=>seal({id:'cle',key:wrap},{ak}),box_=c=>({id:'coffre-'+c.uid,key:c.ak});

/* ---- échanges ---- */
async function timed_(url,o){const c=new AbortController(),t=setTimeout(()=>c.abort(),15000);try{return await fetch(url,{...o,signal:c.signal,cache:'no-store'})}finally{clearTimeout(t)}}
async function authCall(what,body){
 const r=await timed_(`https://identitytoolkit.googleapis.com/v1/accounts:${what}?key=${AUTH_KEY}`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}),j=await r.json().catch(()=>({}));
 if(!r.ok)throw Object.assign(Error(String(j.error?.message||r.status)),{auth:true});return j;
}
const keepToken=j=>{idToken={v:j.idToken||j.id_token,until:Date.now()+((+(j.expiresIn||j.expires_in)||3600)-120)*1e3}};
async function token(){
 if(idToken&&idToken.until>Date.now())return idToken.v;const c=account();if(!c||c.out)throw Error('déconnecté');
 const r=await timed_('https://securetoken.googleapis.com/v1/token?key='+AUTH_KEY,{method:'POST',body:new URLSearchParams({grant_type:'refresh_token',refresh_token:c.rt})}),j=await r.json().catch(()=>({}));
 if(!r.ok){if(/TOKEN_EXPIRED|USER_|INVALID_REFRESH|INVALID_GRANT/.test(j.error?.message)&&account()?.rt===c.rt){setAccount({...account(),out:true});if(!T)home()}throw Error(j.error?.message||r.status)}
 const now=account();if(now?.uid===c.uid)setAccount({...now,rt:j.refresh_token||c.rt});keepToken(j);return idToken.v;
}
async function data_(path,body,method=body?'PUT':'GET',open){
 const u=new URL(SYNC);u.pathname='/'+path+'.json';if(!open)u.searchParams.set('auth',await token());
 return timed_(u,{method,body:body&&JSON.stringify(body)});
}
const must=async p=>{const r=await p;if(!r.ok)throw Error('base '+r.status);return r.json()};
const WHY=[[/EMAIL_EXISTS/,'Un compte existe déjà avec cet e-mail. Connecte-toi.'],[/INVALID_LOGIN|EMAIL_NOT_FOUND|INVALID_PASSWORD/,'E-mail ou mot de passe incorrect.'],[/TOO_MANY/,'Trop d’essais. Attends quelques minutes.'],[/INVALID_EMAIL/,'Cet e-mail n’est pas valide.'],[/USER_DISABLED/,'Ce compte est bloqué.']];
const whyNot=e=>e.say||WHY.find(([r])=>r.test(e.message))?.[1]||'Impossible pour le moment. Vérifie ta connexion.';
const refuse=t=>Object.assign(Error(t),{say:t});

/* ---- compte ---- */
const EMPTY=()=>({trips:{},checks:{},name:'',code:''});
async function createKeys(uid,email,d){
 const ak=b64(crypto.getRandomValues(new Uint8Array(32))),code=newCode(),r=await fromCode(code),v={...EMPTY(),code};
 await must(data_('',{[`users/${uid}`]:{key:{p:await lockKey(d.wrap,ak)},vault:{d:await seal({id:'coffre-'+uid,key:ak},v),n:1}},[`recover/${r.id}`]:{uid,d:await seal(r,{email,ak,pass:[d.auth]})}},'PATCH'));
 return{ak,code,n:1,base:v};
}
/* ouvre la session ; même compte qu'avant : on garde le dernier état commun, pour ne rien faire réapparaître */
function openAccount(j,email,k){const old=account();setAccount({uid:j.localId,email,rt:j.refreshToken,ak:k.ak,...(k.base?{n:k.n,base:k.base}:old?.uid===j.localId?{n:old.n,base:old.base,wait:old.wait}:{n:0,base:null})})}
async function readKey(uid,wrap){
 const k=await must(data_(`users/${uid}/key`));if(!k)return null;
 for(const x of[k.p,k.q])if(x)try{return(await openBox({id:'cle',key:wrap},x)).ak}catch{}
 throw refuse('Ce mot de passe n’ouvre pas tes voyages. Utilise ton code de secours.');
}
async function signUp(email,pw){const d=await fromPassword(email,pw),j=await authCall('signUp',{email,password:d.auth,returnSecureToken:true});keepToken(j);const k=await createKeys(j.localId,email,d);openAccount(j,email,k);return k.code}
async function signIn(email,pw){
 const d=await fromPassword(email,pw),j=await authCall('signInWithPassword',{email,password:d.auth,returnSecureToken:true});
 const old=account();if(old&&old.uid!==j.localId)throw refuse('Un autre compte est ouvert sur cet appareil. Déconnecte-le d’abord.');
 keepToken(j);const ak=await readKey(j.localId,d.wrap);if(ak){openAccount(j,email,{ak});return}
 const k=await createKeys(j.localId,email,d);openAccount(j,email,k);return k.code; /* inscription interrompue la première fois */
}
/* ancienne et nouvelle clé restent valables jusqu'au bout : une coupure en route ne bloque pas le compte */
async function newPassword({uid,email,ak,code,auth},pw){
 const d=await fromPassword(email,pw),r=await fromCode(code),q=await lockKey(d.wrap,ak),rec=async pass=>({uid,d:await seal(r,{email,ak,pass})});
 await must(data_('',{[`users/${uid}/key/q`]:q,[`recover/${r.id}`]:await rec([auth,d.auth])},'PATCH'));
 const j=await authCall('update',{idToken:await token(),password:d.auth,returnSecureToken:true});
 if(j.idToken)keepToken(j);else{const x=await authCall('signInWithPassword',{email,password:d.auth,returnSecureToken:true});keepToken(x);j.refreshToken=x.refreshToken}
 await must(data_('',{[`users/${uid}/key`]:{p:q},[`recover/${r.id}`]:await rec([d.auth])},'PATCH'));
 return{localId:uid,refreshToken:j.refreshToken};
}
async function recover(code,pw){
 if(cleanCode(code).length!==20)throw refuse('Le code de secours a 20 caractères.');
 const r=await fromCode(code),x=await must(data_('recover/'+r.id,null,'GET',true));if(!x)throw refuse('Ce code de secours n’est pas reconnu.');
 const s=await openBox(r,x.d);let j,auth,err;for(auth of s.pass)try{j=await authCall('signInWithPassword',{email:s.email,password:auth,returnSecureToken:true});break}catch(e){err=e}
 if(!j)throw err;const old=account();if(old&&old.uid!==j.localId)throw refuse('Un autre compte est ouvert sur cet appareil. Déconnecte-le d’abord.');
 keepToken(j);openAccount(await newPassword({uid:j.localId,email:s.email,ak:s.ak,code,auth},pw),s.email,{ak:s.ak});
}
async function changePassword(old,pw){
 const c=account(),d=await fromPassword(c.email,old),j=await authCall('signInWithPassword',{email:c.email,password:d.auth,returnSecureToken:true});keepToken(j);
 const n=await newPassword({uid:c.uid,email:c.email,ak:c.ak,code:c.base.code,auth:d.auth},pw);setAccount({...account(),rt:n.refreshToken});
}

/* ---- coffre : quels voyages, avec quelle clé ---- */
const solo=()=>({id:hex(16),key:b64(crypto.getRandomValues(new Uint8Array(32))),n:0,solo:true,dirty:true});
const ownChecks=k=>ls.get('check-'+k,[]).filter(x=>!isResa(x)).sort();
/* un voyage de l'appareil sans clé en reçoit une : il rejoint le compte */
function enrol(){const l=local();let on=false;for(const k in l)if(!syncs()[k]){ensureIds(l[k]);if(k===id&&T)ensureIds(T);on=setSync(k,solo())}if(on){if(l[id]&&T)l[id]=T;ls.set('trips',l)}}
function myVault(c){
 const l=local(),s=syncs(),b=c.base||EMPTY(),v={...EMPTY(),code:b.code,name:myName()};
 for(const k in s)if(l[k]){v.trips[k]={id:s[k].id,key:s[k].key,solo:!!s[k].solo};v.checks[k]=ownChecks(k)}
 for(const k in c.wait||{})if(!l[k]&&b.trips[k]){v.trips[k]=b.trips[k];v.checks[k]=b.checks[k]||[]} /* pas encore téléchargé : à ne pas prendre pour une suppression */
 return v;
}
function mergeVault(b,m,t){
 const o={...EMPTY(),code:t.code||m.code,name:three(b.name,m.name,t.name)||''};
 for(const k of new Set([...Object.keys(m.trips),...Object.keys(t.trips)])){
  const x=b.trips[k],mine=m.trips[k],his=t.trips[k];let v=same(his,x)?mine:his;
  if(!his&&x&&mine&&syncs()[k]?.dirty)v=mine.solo?(s=>{setSync(k,s);return{id:s.id,key:s.key,solo:true}})(solo()):mine; /* supprimé ailleurs, mais modifié ici : gardé */
  if(v){o.trips[k]=v;o.checks[k]=names(b.checks[k]||[],m.checks[k]||t.checks[k]||[],t.checks[k]||m.checks[k]||[]).sort()}
 }
 return o;
}
async function fetchTrip(k,x){
 const r=await call(x.id);if(!r.ok)throw Error(r.status);const y=await r.json();if(!y)return false;
 const{by,...d}=await unseal(x,y.d),l=local();l[k]=d.trip;if(!ls.set('trips',l))throw Error('place');
 ls.set('check-'+k,d.resas);setSync(k,{...x,n:y.n,base:d,dirty:false});return true;
}
async function applyVault(v){
 let changed=false;const wait={};
 for(const k in syncs())if(!v.trips[k]&&local()[k]){const l=local();delete l[k];ls.set('trips',l);setSync(k);forget(k);changed=true;if(k===id&&T){home();toast('Ce voyage a été supprimé depuis un autre appareil.')}}
 for(const k in v.trips){const x=v.trips[k],s=syncs()[k];
  if(!local()[k]){let ok=false;try{ok=await fetchTrip(k,x)}catch(e){console.warn('voyage',e)}if(!ok){wait[k]=1;continue}changed=true}
  else if(!s||s.id!==x.id){keepVersion(k,true);setSync(k,{...x,n:0,dirty:true})}
  else if(s.solo!==x.solo||s.gone){const{gone,...rest}=s;setSync(k,{...rest,solo:x.solo,...(gone?{n:0,base:undefined,dirty:true}:{})})}
  if(!same(ownChecks(k),v.checks[k]||[]))ls.set('check-'+k,[...(v.checks[k]||[]),...ls.get('check-'+k,[]).filter(isResa)]);
 }
 if(v.name)setName(v.name);return{changed,wait};
}
function showVault(t){vaultState=t;const e=$('#comptestate');if(e)e.textContent=t}
async function vaultSync(force){
 let c=account();if(!c||c.out)return false;if(vaultRun){vaultRun=2;return false}
 enrol();if(!force&&Date.now()-vaultAt<30000&&c.base&&same(myVault(c),c.base)&&!Object.keys(c.wait||{}).length)return true;
 vaultRun=1;let ok=false,changed=false;showVault('Synchronisation…');
 try{for(let i=0;i<6&&!ok;i++){
  const uid=c.uid,r=await must(data_(`users/${uid}/vault`));
  if(occupied()){showVault('En attente');break} /* une fenêtre est ouverte : on reprend à sa fermeture */
  c=account();if(c?.uid!==uid)break;enrol();
  const theirs=r?r.n===c.n&&c.base?c.base:await openBox(box_(c),r.d):EMPTY(),base=c.base||EMPTY();
  if(occupied()||account()?.uid!==uid)break;
  const mine=myVault(c),next=mergeVault(base,mine,theirs),a=await applyVault(next);changed||=a.changed;
  if(account()?.uid!==uid)break;setAccount({...account(),n:r?.n||0,base:theirs,wait:a.wait});
  if(!same(next,theirs)){
   const w=await data_(`users/${uid}/vault`,{d:await seal(box_(c),next),n:(r?.n||0)+1});
   if(w.status===401||w.status===412){c=account();await new Promise(z=>setTimeout(z,200+Math.random()*500));continue}if(!w.ok)throw Error(w.status);
   if(account()?.uid!==uid)break;setAccount({...account(),n:(r?.n||0)+1,base:next});
   for(const k in theirs.trips)if(theirs.trips[k].solo&&!Object.values(next.trips).some(x=>x.id===theirs.trips[k].id))call(theirs.trips[k].id,null,'DELETE').catch(()=>{});
  }
  ok=true;
 }
 if(ok){vaultAt=Date.now();showVault('À jour')}}
 catch(e){console.warn('compte',e);showVault(account()?.out?'Reconnecte-toi':navigator.onLine?'Synchronisation impossible pour le moment':'Hors ligne : envoi au retour du réseau')}
 const again=vaultRun===2;vaultRun=0;if(changed&&!T)home();if(ok)for(const k in syncs())syncNow(k);openStream();if(again)vaultSoon();else if(ok&&Object.keys(account()?.wait||{}).length){clearTimeout(vaultTimer);vaultTimer=setTimeout(()=>vaultSync(true),15000)} /* voyage pas encore envoyé par l'autre appareil */
 return ok;
}
function vaultSoon(){if(!account())return;clearTimeout(vaultTimer);vaultTimer=setTimeout(()=>vaultSync(),1200)}
function clearDevice(){clearTimeout(vaultTimer);closeStream();for(const k of Object.keys(localStorage))if(/^(check|versions|journal|pw)-/.test(k)||['trips','sync','compte','last','prenom','backup'].includes(k))localStorage.removeItem(k);idToken=null;vaultState='';keepCopies()}

/* ---- écrans ---- */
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
const LEGAL='<a href="confidentialite.html" target="_blank" rel="noopener">Confidentialité</a>';
const joinNote=()=>Object.keys(local()).length?'<p><small>Les voyages de cet appareil rejoindront ton compte.</small></p>':'';
function signInForm(){secureForm('Se connecter',mailField()+pwField('pw','Mot de passe','current-password')+(account()?'':joinNote()),'Se connecter',async v=>{const code=await signIn(v.email,v.pw);if(!T)home();return code&&(()=>codeSheet(true))},'<button type="button" class="ghost" data-a="signup">Créer un compte</button><button type="button" class="ghost" data-a="forgot">Mot de passe oublié</button>')}
function signUpForm(){secureForm('Créer un compte',mailField()+twoPw+joinNote()+`<p><small>Tes voyages sont chiffrés avec ton mot de passe : personne d’autre ne peut les lire. ${LEGAL}</small></p>`,'Créer mon compte',async v=>{twice(v);await signUp(v.email,v.pw);if(!T)home();return()=>codeSheet(true)},'<button type="button" class="ghost" data-a="signin">J’ai déjà un compte</button>')}
function forgotForm(){secureForm('Mot de passe oublié','<p>Entre le code de secours reçu à l’inscription, puis choisis un nouveau mot de passe.</p><p><small>Tu ne l’as plus ? Sur un appareil encore connecté, ouvre « Mon compte », puis « Voir mon code de secours ».</small></p><label class="field"><span>Code de secours</span><input name="code" autocomplete="off" autocapitalize="characters" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX" required></label>'+twoPw,'Changer le mot de passe',async v=>{twice(v);await recover(v.code,v.pw);if(!T)home();return()=>toast('Mot de passe changé. Te revoilà connecté.')},'<button type="button" class="ghost" data-a="signin">Retour à la connexion</button>')}
function codeSheet(first){
 const code=account()?.base?.code||'';
 S.innerHTML=`<h2 tabindex="-1" autofocus>${first?'Note ton code de secours':'Ton code de secours'}</h2><p>C’est le seul moyen de retrouver tes voyages si tu oublies ton mot de passe. Garde-le hors de cet appareil, et ne le donne à personne.</p><p class="code_">${esc(code)}</p><button class="wide" data-a="copycode">Copier le code</button><button class="big" data-a="close">${first?'Je l’ai noté':'Fermer'}</button>`;
 if(!S.open)S.showModal();S.scrollTop=0;
}
function accountSheet(){
 const c=account();if(!c||c.out)return signInForm();
 S.innerHTML=`<h2 tabindex="-1" autofocus>Mon compte</h2><p>${esc(c.email)}<br><small>${esc(vaultState||'Tes voyages se synchronisent entre tes appareils.')}</small></p>${nameField()}<button class="ghost" data-a="seecode">Voir mon code de secours</button><button class="ghost" data-a="changepw">Changer le mot de passe</button><button class="ghost" data-a="signout">Se déconnecter</button><button class="ghost danger" data-a="delaccount">Supprimer mon compte</button><p><small>${LEGAL}</small></p><button class="ghost" data-a="close">Fermer</button>`;
 if(!S.open)S.showModal();S.scrollTop=0;
}
async function signOut(b){
 if(!confirm('Se déconnecter ? Tes voyages restent dans ton compte et sont retirés de cet appareil.'))return;
 b.disabled=true;b.textContent='Un instant…';S.close();await new Promise(r=>setTimeout(r,80));
 for(let i=0;i<20&&(vaultRun||Object.values(running).some(Boolean));i++)await new Promise(r=>setTimeout(r,250));
 let ok=await vaultSync(true);for(let i=0;ok&&i<40&&Object.values(syncs()).some(s=>s.dirty);i++)await new Promise(r=>setTimeout(r,250));
 ok&&=!Object.values(syncs()).some(s=>s.dirty);
 if(!ok&&!confirm('Certaines modifications n’ont pas pu être envoyées. Si tu continues, elles seront perdues.'))return;
 clearDevice();home();toast('Tu es déconnecté.');
}
function deleteAccountForm(){secureForm('Supprimer mon compte','<p>Ton compte et ses voyages seront effacés de nos serveurs. Les voyages partagés restent chez les autres membres, et cet appareil garde ses copies.</p>'+pwField('pw','Mot de passe','current-password'),'Supprimer définitivement',async v=>{
 const c=account();await signIn(c.email,v.pw);const r=await must(data_(`users/${c.uid}/vault`)),all=r?await openBox(box_(c),r.d):c.base,rec=await fromCode(all.code);
 for(const x of Object.values(all.trips))if(x.solo)await call(x.id,null,'DELETE');
 await must(data_('',{[`users/${c.uid}`]:null,[`recover/${rec.id}`]:null},'PATCH'));await authCall('delete',{idToken:await token()});
 clearTimeout(vaultTimer);for(const[k,s]of Object.entries(syncs()))if(s.solo)setSync(k);setAccount(null);idToken=null;vaultState='';if(!T)home();return()=>toast('Compte supprimé.')})}
const accountActions={
 account:accountSheet,signin:signInForm,signup:signUpForm,forgot:forgotForm,seecode:()=>codeSheet(false),signout:signOut,delaccount:deleteAccountForm,
 changepw:()=>secureForm('Changer le mot de passe',pwField('old','Mot de passe actuel','current-password')+twoPw,'Changer le mot de passe',async v=>{twice(v);await changePassword(v.old,v.pw);return()=>toast('Mot de passe changé. Tes autres appareils devront se reconnecter.')}),
 copycode:b=>navigator.clipboard.writeText(account().base.code).then(()=>{b.textContent='Copié ✓'}).catch(()=>toast('Copie impossible. Note-le à la main.'))
};
