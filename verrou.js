/* Mot de passe facultatif d'un voyage. Le contenu est alors chiffré avec une clé tirée de ce mot de passe ET de la clé du voyage.
   Ni le mot de passe ni ce qui en découle ne quittent l'appareil : avec la base et le service de connexion réunis, il manque encore quelque chose.
   Dans syncs()[k] : salt et pk (protection en cours), next (nouvelle protection, ou {off:true}, à appliquer au prochain envoi),
   was (clé d'avant le retrait, pour le prouver aux autres),
   ask ('pw' : mot de passe à saisir, 'free' : protection retirée sans preuve). Texte envoyé : « p:sel:contenu chiffré ». */
const LOCKED='p:',LOCKMIN=12;
const sealedTrip=s=>!!(s?.pk||s?.ask||s?.next?.pk);
const lockOf=s=>{const l=s?.next?.pk?s.next:s;return l?.pk?{salt:l.salt,pk:l.pk}:{}};
const askFor=x=>Object.assign(Error('mot de passe du voyage'),{ask:x});
async function stretch(pw,salt){const k=await crypto.subtle.importKey('raw',enc_(pw.normalize('NFKC').trim()),'PBKDF2',false,['deriveBits']);return b64(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:un64(salt)},k,256)))}
async function tripBox(s,pk){const a=un64(pk),b=un64(s.key),r=new Uint8Array(a.length+b.length);r.set(a);r.set(b,a.length);return{id:s.id,key:b64(await subKey(r,'voyage '+s.id))}}
const lockedText=d=>typeof d==='string'&&d.startsWith(LOCKED),saltOf=d=>d.split(':')[1],inner=d=>d.slice(LOCKED.length+saltOf(d).length+1);

/* lit un envoi ; dit aussi quelle protection le couvre */
async function readTrip(s,x){
 if(lockedText(x.d)){
  const l=[s,s.next].find(y=>y?.pk&&y.salt===saltOf(x.d));if(!l)throw askFor('pw');
  return{data:await unseal(await tripBox(s,l.pk),inner(x.d)),lock:{salt:l.salt,pk:l.pk},done:l===s.next};
 }
 const{free,...data}=await unseal(s,x.d);
 /* la protection a disparu : accepté seulement si l'auteur connaissait le mot de passe, sinon nos prochains envois seraient lisibles */
 if(s.pk){let ok=false;try{ok=(await openBox(await tripBox(s,s.pk),free)).free===x.n}catch{}if(!ok)throw askFor('free')}
 return{data,lock:s.pk?{was:s.pk}:{},done:!!s.next?.off};
}
async function writeTrip(s,data){
 const l=s.next||s;if(l.pk)return LOCKED+l.salt+':'+await seal(await tripBox(s,l.pk),data);
 const was=s.pk||s.was;return seal(s,was?{...data,free:await seal(await tripBox(s,was),{free:s.n+1})}:data); /* preuve répétée : un membre absent peut avoir manqué l'envoi du retrait */
}
/* quitter ou arrêter un partage : la copie gardée reste protégée dans le compte */
function release(k){const l=lockOf(syncs()[k]),all=local();if(all[k]){delete all[k].members;delete all[k].owner;ls.set('trips',all)}if(k===id&&T){delete T.members;delete T.owner}setSync(k,l.pk&&account()?{...solo(),...l}:undefined)}
const putChecks=(k,s,resas)=>ls.set('check-'+k,s.solo&&s.pk?resas:[...ls.get('check-'+k,[]).filter(x=>!isResa(x)),...resas.filter(isResa)]);
function storeTrip(k,s,{by,...d},n,lock){const l=local(),v={...s,...lock};l[k]=d.trip;if(!ls.set('trips',l))return false;putChecks(k,v,d.resas);return setSync(k,{...v,n,base:d,dirty:false})}

/* ouvre avec un mot de passe : voyage déjà ici, voyage du compte, ou invitation */
async function openLock(k,s,pw){
 const r=await call(s.id);if(!r.ok)throw Error(r.status);const x=await r.json();if(!x)throw refuse('Ce voyage n’existe plus.');if(movedText(x.d))throw refuse(DEAD_LINK);
 let lock={},data;
 if(lockedText(x.d)){const salt=saltOf(x.d),pk=await stretch(pw,salt);lock={salt,pk};try{data=await unseal(await tripBox(s,pk),inner(x.d))}catch{throw refuse('Mot de passe incorrect.')}}
 else data=(({free,...d})=>d)(await unseal(s,x.d));
 const mine=syncs()[k];
 if(local()[k]&&mine){const{ask,next,salt,pk,was,...rest}=mine;setSync(k,{...rest,...lock})}
 else{if(!storeTrip(k,s,data,x.n,lock))throw refuse('Plus de place sur cet appareil.');const c=account();if(c?.wait?.[k]){const{[k]:_,...wait}=c.wait;setAccount({...c,wait})}}
}
const lockField=(n,l)=>`<label class="field"><span>${l}</span><input name="${n}" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" required></label>`;
const asked=new Set();
function askLock(k,s=syncs()[k]||account()?.base?.trips[k],after){
 if(!s)return;const here=local()[k];
 if(s.ask==='free'){S.innerHTML=`<h2 tabindex="-1" autofocus>Ce voyage n’est plus protégé</h2><p>Le mot de passe a été retiré depuis un autre appareil, sans que l’app puisse vérifier par qui. Demande aux membres avant de continuer.</p><p>Tes modifications restent sur cet appareil en attendant.</p><button class="big" data-a="close">Plus tard</button><button class="ghost danger" data-a="lockfree" data-v="${esc(k)}">Continuer sans mot de passe</button>`;S.staying=null;if(!S.open)S.showModal();return}
 secureForm('Voyage protégé',`<p>${here?`« ${esc(here.name)} » a maintenant un nouveau mot de passe. Saisis-le pour recevoir la suite et envoyer tes modifications.`:'Saisis le mot de passe de ce voyage.'} ${s.solo?'C’est celui que tu as choisi pour ce voyage, pas celui de ton compte.':'Demande-le à un membre du voyage.'}</p>`+lockField('pw','Mot de passe du voyage')+(after?firstName():''),'Ouvrir le voyage',async v=>{giveName(v);
  await openLock(k,s,v.pw);asked.delete(k);return()=>{after?.();if(T)syncNow(k);else open_(k)}},here||after?'':`<button type="button" class="ghost" data-a="lockforgot" data-v="${esc(k)}">Je ne l’ai plus</button>`);
}
/* le contenu ne se récupère pas : autant dire comment s'en sortir */
function lostLock(k){
 S.innerHTML=`<h2 tabindex="-1" autofocus>Mot de passe perdu</h2><p>Il ne peut pas être renvoyé par e-mail : personne ne le connaît à part les membres.</p><p>Si le voyage s’ouvre encore sur un autre appareil, choisis-y un nouveau mot de passe : « Voyage », puis « Voyage protégé ».</p><p>Sinon, il n’est plus lisible et tu peux le retirer de ton compte.</p><button class="big" data-a="opentrip" data-v="${esc(k)}">Réessayer</button><button class="ghost danger" data-a="lockdrop" data-v="${esc(k)}">Retirer ce voyage de mon compte</button><button class="ghost" data-a="close">Fermer</button>`;
}
const waiting=()=>Object.entries(account()?.wait||{}).filter(([k,x])=>x==='pw'&&!local()[k]).map(([k])=>k);
const waitingCards=()=>waiting().map(k=>`<button class="trip row" data-a="opentrip" data-v="${esc(k)}"><span class="cover">${ic('lock',26)}</span><span class="txt"><b>Voyage protégé</b><small>Touche pour saisir son mot de passe</small></span></button>`).join('');

/* ---- réglage ---- */
const lockLine=()=>{const s=syncs()[id];return!s||!sealedTrip(s)&&!s.next?'':s.ask?lineBtn('locktrip','lock',s.ask==='free'?'Protection retirée':'Mot de passe demandé','Synchronisation arrêtée en attendant'):lineBtn('locktrip','lock',s.next?'Protection en attente':'Voyage protégé',s.next?'Elle change au retour d’Internet':'Par un mot de passe')};
function lockSheet(){
 enrol();const s=syncs()[id];if(!s)return toast('Connecte-toi à ton compte pour protéger ce voyage.');if(s.ask)return askLock(id);if(!s.pk||s.next)return lockForm(!!s.pk);
 S.innerHTML=`<h2 tabindex="-1" autofocus>Voyage protégé</h2><p>Le mot de passe est demandé sur chaque nouvel appareil${shared(id)?' et à chaque nouveau membre':''}. Ici, le voyage reste ouvert.</p><button class="big" data-a="lockchange">Changer le mot de passe</button><button class="ghost danger" data-a="lockoff">Retirer le mot de passe</button><button class="ghost" data-a="close">Fermer</button>`;S.staying=null;if(!S.open)S.showModal();
}
function lockForm(change){
 const k=id;secureForm(change?'Changer le mot de passe':'Protéger ce voyage',`<p>${change?'Il sera demandé de nouveau sur les autres appareils.':'Il faudra ce mot de passe pour ouvrir le voyage sur un autre appareil. Sans lui, personne ne peut le lire dans la base, pas même la personne qui gère Mapstep.'}${shared(k)?' Donne-le toi-même aux membres, pas dans le même message que le lien.':''}</p>`+lockField('pw',`Mot de passe du voyage (${LOCKMIN} caractères au moins)`)+lockField('pw2','Le même, une deuxième fois')+'<p><b>Note-le bien : oublié, il ne peut pas être renvoyé par e-mail.</b> Prends plusieurs mots sans lien entre eux, et pas le mot de passe de ton compte.</p>',change?'Changer':'Protéger',async v=>{
  const pw=v.pw.normalize('NFKC').trim();if(pw!==v.pw2.normalize('NFKC').trim())throw refuse('Les deux mots de passe sont différents.');if(pw.length<LOCKMIN)throw refuse(`Le mot de passe doit faire au moins ${LOCKMIN} caractères.`);
  const salt=b64(crypto.getRandomValues(new Uint8Array(16))),pk=await stretch(pw,salt);if(!syncs()[k])throw refuse('Ce voyage n’est plus dans ton compte.');
  setSync(k,{...syncs()[k],next:{salt,pk}});return()=>lockDone(k,change?'Mot de passe changé.':'Voyage protégé.')});
}
async function lockDone(k,text){
 for(let i=0;i<40&&syncs()[k]?.next;i++){if(!running[k])syncNow(k);await new Promise(r=>setTimeout(r,300));if(!navigator.onLine)break}
 const s=syncs()[k];if(!s||s.ask)return;vaultSoon();if(k===id&&T&&!occupied())render();toast(s.next?'Pas encore appliqué : ce sera fait au retour d’Internet.':text);
}
Object.assign(groupActions,{
 locktrip:lockSheet,lockchange:()=>lockForm(true),opentrip:(b,v)=>askLock(v),lockforgot:(b,v)=>lostLock(v),
 lockoff:()=>{if(!confirm('Retirer le mot de passe ? Le voyage s’ouvrira avec le compte ou le lien d’invitation seulement.'))return;const k=id;setSync(k,{...syncs()[k],next:{off:true}});S.close();lockDone(k,'Mot de passe retiré.')},
 lockfree:(b,v)=>{const s=syncs()[v];if(s){const{ask,next,salt,pk,was,...rest}=s;setSync(v,rest)}S.close();syncNow(v)},
 lockdrop:(b,v)=>{if(!confirm('Retirer ce voyage de ton compte ? C’est définitif.'))return;const c=account(),{[v]:_,...wait}=c.wait||{};setAccount({...c,wait});S.close();home();setTimeout(()=>vaultSync(true),60)}
});
