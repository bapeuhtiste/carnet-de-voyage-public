/* Membres d'un voyage à plusieurs. T.members=[{uid,name,at,pub,who?}] : at = jour de la dernière visite, pub = clé publique, who = participant aux dépenses.
   T.owner = qui a créé le partage. Le tout est chiffré avec le voyage.
   Changer le lien : le voyage part sous un nouvel identifiant et une nouvelle clé. À l'ancienne place reste « m: » + une enveloppe par membre gardé,
   que lui seul peut ouvrir avec la clé privée de son compte. Qui n'a pas d'enveloppe garde sa copie et ne reçoit plus rien. */
const MOVED='m:',movedText=d=>typeof d==='string'&&d.startsWith(MOVED);
const DEAD_LINK='Cette invitation n’est plus valable. Demande un nouveau lien.';
const ecdh={name:'ECDH',namedCurve:'P-256'},bytes=x=>new Uint8Array(x);
async function newPair(){const k=await crypto.subtle.generateKey(ecdh,true,['deriveBits']);return{pub:b64(bytes(await crypto.subtle.exportKey('raw',k.publicKey))),prv:b64(bytes(await crypto.subtle.exportKey('pkcs8',k.privateKey)))}}
const memberId=async uid=>'m'+[...await subKey(enc_(uid),'membre',6)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function sharedKey(prv,pub,from){const k=await crypto.subtle.deriveBits({name:'ECDH',public:await crypto.subtle.importKey('raw',un64(pub),ecdh,false,[])},prv,256);return{id:'enveloppe-'+from,key:b64(await subKey(bytes(k),'enveloppe '+from))}}
async function wrapFor(pub,from,to){const e=await crypto.subtle.generateKey(ecdh,true,['deriveBits']);return b64(bytes(await crypto.subtle.exportKey('raw',e.publicKey)))+':'+await seal(await sharedKey(e.privateKey,pub,from),to)}
async function openWrap(prv,from,box){const[pub,text]=box.split(':');return openBox(await sharedKey(await crypto.subtle.importKey('pkcs8',un64(prv),ecdh,false,['deriveBits']),pub,from),text)}
/* nouvelle adresse du voyage, ou false si ce compte n'en fait plus partie */
async function follow(s,d){
 const c=account(),x=await openBox({id:s.id,key:s.key},d.slice(MOVED.length));if(!c?.pair||!c.mid)throw Error('compte pas encore prêt');
 const box=x.to?.[c.mid];if(!box)return false;const to=await openWrap(c.pair.prv,s.id,box);
 if(!/^[a-f0-9]{32}$/.test(to.id)||!/^[\w+/]{43}=$/.test(to.key))throw Error('adresse');return{id:to.id,key:to.key};
}

/* ---- liste ---- */
const crewOf=t=>(Array.isArray(t?.members)?t.members:[]).filter(m=>m&&typeof m.uid==='string'&&/^m[a-f0-9]{12}$/.test(m.uid)),crew=()=>crewOf(T);
const memberName=m=>String(m.name||'').slice(0,30)||'Sans prénom';
/* deux membres du même prénom : le nom du participant aux dépenses les distingue */
const labelOf=m=>crew().filter(x=>norm(memberName(x))===norm(memberName(m))).length>1&&folk().find(p=>p.uid===m.who)?.name||memberName(m);
const inOrder=l=>l.sort((a,b)=>a.uid<b.uid?-1:1);
const bare=x=>{const{members,...trip}=x.trip;return{...x,trip}};
function setMembers(k,l){const all=local();if(!all[k])return;all[k].members=l;ls.set('trips',all);if(k===id&&T)T.members=structuredClone(l)}
const goingAway=new Set();
const pairReady=()=>{const c=account();return!!c?.mid&&!!c.pair&&same(c.pair,c.base?.pair)};
/* ma ligne : créée à l'arrivée, puis tenue à jour (prénom, jour de visite) */
async function markMe(k){
 const c=account();if(!pairReady()||!shared(k)||syncs()[k].ask||goingAway.has(k))return;const t=local()[k];if(!t)return;
 const l=crewOf(t),old=l.find(m=>m.uid===c.mid),open=k===id&&!!T&&!document.hidden,name=myName(),m={...old,uid:c.mid,name,pub:c.pair.pub,at:open||!old?today_():old.at};
 /* le nouveau venu rejoint aussi les participants aux dépenses, une seule fois */
 let people=false;if(open&&name&&!m.who){m.who=joinBills(k,name,l.filter(x=>x!==old));people=true}
 if(same(m,old))return;if(people)save();setMembers(k,inOrder([...l.filter(x=>x!==old),m]));const s=syncs()[k];setSync(k,{...s,dirty:true});
}
function joinBills(k,name,others){
 const mine=ls.get('moi-'+k,'');if(folk().some(p=>p.uid===mine))return mine;
 const taken=u=>others.some(m=>m.who===u);let p=folk().find(p=>norm(p.name)===norm(name)&&!taken(p.uid));
 if(!p){let n=name;for(let i=2;folk().some(x=>norm(x.name)===norm(n));i++)n=`${name} ${i}`;p=addPerson(n)}
 ls.set('moi-'+k,p.uid);return p.uid;
}
const canManage=()=>!T.owner||T.owner===account()?.mid;
const visit=at=>at===today_()?'Vu aujourd’hui':at===add(today_(),-1)?'Vu hier':/^\d{4}-\d\d-\d\d$/.test(at)?`Vu le ${fr(at,{day:'numeric',month:'short'})}`:'';
function crewBox(){
 const l=crew(),me=account()?.mid;if(!l.length)return'';l.sort((a,b)=>(b.uid===T.owner)-(a.uid===T.owner)||(b.uid===me)-(a.uid===me)||memberName(a).localeCompare(memberName(b)));
 return`<h3>Membres</h3><div class="crew">${l.map(m=>`<div><span><b>${esc(labelOf(m))}${m.uid===me?' (toi)':''}</b><small>${[m.uid===T.owner?'A créé le partage':'',visit(m.at)].filter(Boolean).join(', ').replace(', V',', v')}</small></span>${m.uid!==me&&canManage()?`<button class="plain" data-a="kick" data-v="${m.uid}" aria-label="Retirer ${esc(labelOf(m))}">Retirer</button>`:''}</div>`).join('')}</div>`;
}

/* ---- changer le lien, avec ou sans retrait ---- */
const pause=n=>new Promise(r=>setTimeout(r,n));
async function calmDown(k,ms=6000){for(const end=Date.now()+ms;Date.now()<end;){const s=syncs()[k];if(!s)return false;if(!running[k]&&!s.dirty&&!s.next&&s.n>0)return!s.ask;if(!running[k])syncNow(k);await pause(150)}return false}
async function moveTrip(k,out){
 for(let i=0;i<4;i++){
  if(!await calmDown(k)||running[k])throw Error('pas à jour');running[k]=1;let to=null;
  try{
   const s=syncs()[k],c=account(),r=await call(s.id);if(!r.ok)throw Error(r.status);const x=await r.json();
   if(!x||x.n!==s.n)continue; /* du nouveau est arrivé : on le prend d'abord */
   const data=snap(k),stay=crewOf(data.trip).filter(m=>m.uid!==out);if(!stay.some(m=>m.uid===c.mid))throw Error('liste');
   data.trip.members=stay;data.trip.owner=c.mid;to={id:hex(16),key:b64(crypto.getRandomValues(new Uint8Array(32)))};
   const w=await call(to.id,{d:await writeTrip({...s,...to,n:0},{...data,by:myName()}),n:1});if(!w.ok)throw Error(w.status);
   const box={};for(const m of stay)try{box[m.uid]=await wrapFor(m.pub,s.id,to)}catch(e){console.warn('membre',e)}if(!box[c.mid])throw Error('enveloppe');
   const z=await call(s.id,{d:MOVED+await seal({id:s.id,key:s.key},{to:box}),n:s.n+1});
   if(!z.ok){call(to.id,null,'DELETE').catch(()=>{});if(z.status===401||z.status===412)continue;throw Error(z.status)}
   const l=local();l[k].members=stay;l[k].owner=c.mid;ls.set('trips',l);if(k===id&&T){T.members=structuredClone(stay);T.owner=c.mid;closeStream()}
   setSync(k,{...syncs()[k],...to,n:1,base:data,dirty:true});return true;
  }finally{running[k]=0;setTimeout(()=>{vaultSoon();syncNow(k);openStream()},0)}
 }
 throw Error('trop de changements');
}
async function renew(k,out,done){
 S.close();toast('Changement du lien…');await pause(80);
 try{await moveTrip(k,out);if(k===id&&T){render();groupSheet()}toast(done)}
 catch(e){console.warn('lien',e);toast('Impossible pour le moment. Vérifie ta connexion, puis réessaie.')}
}
/* ce voyage continue sans moi : ma copie devient un voyage personnel */
function cut(k){
 const name=local()[k]?.name||'';release(k);vaultSoon();
 if(k===id&&T){closeStream();render();if(!S.open){S.innerHTML=`<h2 tabindex="-1" autofocus>Ce voyage n’est plus partagé avec toi</h2><p>Le lien d’invitation a changé. Ta copie reste dans tes voyages, mais tu ne reçois plus les modifications.</p><p>Si c’est une erreur, demande un nouveau lien à un membre.</p><button class="big" data-a="close">D’accord</button>`;S.staying=null;S.showModal();return}}
 toast(`« ${name} » n’est plus partagé avec toi. Ta copie reste dans tes voyages.`);
}
async function leaveGroup(){
 if(!confirm('Quitter le groupe ? Tu gardes ta copie, et tes prochaines modifications ne seront plus partagées.'))return;
 const k=id,me=account()?.mid;S.close();
 if(me&&crew().length){goingAway.add(k);T.members=crew().filter(m=>m.uid!==me);if(T.owner===me)delete T.owner;save();await pause(80);await calmDown(k,5000)}
 release(k);goingAway.delete(k);if(k===id&&T){closeStream();render()}vaultSoon();toast('Tu as quitté le groupe.');
}

/* ---- inviter ---- */
let qrReady;
const loadQr=()=>qrReady??=new Promise((ok,ko)=>{const s=document.createElement('script');s.src='vendor/qrcode/qrcode.js';s.onload=ok;s.onerror=()=>{qrReady=null;s.remove();ko(Error('qr'))};document.head.append(s)});
async function qrSheet(){
 const link=invite(syncs()[id]);try{await loadQr()}catch{return toast('Le QR code n’a pas pu s’afficher. Vérifie ta connexion.')}
 const q=qrcode(0,'M');q.addData(link);q.make();
 S.innerHTML=`<h2 tabindex="-1" autofocus>Scanner pour rejoindre</h2><div class="qr" role="img" aria-label="QR code de l’invitation">${q.createSvgTag({cellSize:4,margin:16,scalable:true})}</div><p>Ouvre l’appareil photo sur l’autre téléphone et vise ce code.${sealedTrip(syncs()[id])?' Donne aussi le mot de passe du voyage.':''}</p><button class="ghost" data-a="group">Retour</button>`;S.staying=null;if(!S.open)S.showModal();S.scrollTop=0;
}
function linkOf(text){const m=String(text).match(/#g=([a-f0-9]{32})\.([\w-]{43})/);return m&&{id:m[1],key:m[2].replace(/-/g,'+').replace(/_/g,'/')+'='}}
const host=d=>{const m=crewOf(d.trip).find(m=>m.uid===d.trip.owner);return m?.name?memberName(m):typeof d.by==='string'?d.by.slice(0,30):''};
/* avant la connexion : de quel voyage s'agit-il ? */
async function peek(){
 const h=ls.get('invitation'),s=h&&linkOf(h),put=html=>{const e=$('#invited');if(e&&ls.get('invitation')===h)e.innerHTML=html};if(!s)return;
 try{const r=await call(s.id);if(!r.ok)return;const x=await r.json();
  if(!x||movedText(x.d)){localStorage.removeItem('invitation');const e=$('#invited');if(e)e.innerHTML=`<p>${DEAD_LINK}</p>`;return}
  if(lockedText(x.d))return put('<p><b>Un voyage protégé t’attend.</b> Connecte-toi ou crée un compte. Il te faudra aussi le mot de passe du voyage.</p>');
  const d=await unseal(s,x.d),by=host(d);put(`<p>${by?`${esc(by)} t’invite à rejoindre`:'Tu es invité à rejoindre'}</p><h2>${esc(d.trip.name)}</h2><p>${range(d.trip)}<br>${tripSize(d.trip)}</p><p>Connecte-toi ou crée un compte pour le rejoindre.</p>`);
 }catch(e){console.warn('invitation',e)}
}
const firstName=()=>`<label class="field"><span>Ton prénom, visible par les membres</span><input name="me" value="${esc(myName())}" maxlength="30" autocomplete="given-name"></label>`;
const giveName=v=>{if(v.me?.trim())setName(v.me)};
function joinSheet(k,s,d,n){
 const by=host(d);secureForm(`Rejoindre « ${esc(d.trip.name)} »`,`<p>${range(d.trip)}. ${tripSize(d.trip)}.${by?` Invitation de ${esc(by)}.`:''}</p>${firstName()}`,'Rejoindre le voyage',async v=>{
  giveName(v);const{by:_,...rest}=d;if(!storeTrip(k,s,rest,n))throw refuse('Plus de place sur cet appareil.');vaultSoon();return()=>open_(k)});
}

/* ---- depuis la dernière visite ---- */
const catching=new Set(),upToDate=k=>ls.set('vu-'+k,Date.now());
const news=k=>{const at=ls.get('vu-'+k,0);return at&&shared(k)?journal(k).filter(x=>x.at>at):[]};
const said=(by,x)=>`<b>${esc(by||'Un membre')}</b>${/^a (rejoint|quitté)/.test(x)?'':' :'} ${esc(x)}`;
function newsLines(l,max){const who=new Map();for(const x of[...l].reverse()){const a=who.get(x.by)||[];for(const y of x.list)if(!a.includes(y))a.push(y);who.set(x.by,a)}
 return[...who].map(([by,a])=>`<p>${said(by,a.slice(0,max).join(', '))}${a.length>max?` et ${a.length-max} autre${a.length-max>1?'s':''}`:''}</p>`).join('')}
function newsBox(){const l=news(id);if(!l.length)return'';const n=new Set(l.flatMap(x=>x.list.map(y=>x.by+y))).size;
 return`<section class="news"><h2>Depuis ta dernière visite</h2>${newsLines(l,3)}<div class="row"><button data-a="newsok">C’est vu</button>${n>3?'<button class="plain" data-a="newsall">Tout voir</button>':''}</div></section>`}
Object.assign(groupActions,{
 leavegroup:leaveGroup,qr:qrSheet,
 kick:(b,v)=>{const m=crew().find(x=>x.uid===v);if(!m)return;const name=labelOf(m);if(confirm(`Retirer ${name} du voyage ? L’ancien lien ne marchera plus. Les autres membres de la liste passent au nouveau tout seuls. ${name} garde sa copie actuelle.`))renew(id,v,`${name} ne reçoit plus le voyage. Le lien a changé.`)},
 newlink:()=>{if(confirm('Changer le lien ? L’ancien ne marchera plus. Les membres de la liste passent au nouveau tout seuls ; quelqu’un qui n’y est pas devra recevoir le nouveau lien.'))renew(id,null,'Le lien a changé.')},
 newsok:()=>{upToDate(id);const y=rollTop();render();rollTo_(y)},
 newsall:()=>{S.innerHTML=`<h2 tabindex="-1" autofocus>Depuis ta dernière visite</h2>${newsLines(news(id),99)}<button class="big" data-a="newsclose">C’est vu</button>`;S.staying=null;S.showModal();S.scrollTop=0},
 newsclose:()=>{S.close();upToDate(id);render()}
});
