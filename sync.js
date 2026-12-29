/* Voyage à plusieurs. Les données sont chiffrées sur l'appareil ; la clé n'existe que dans le lien d'invitation
   et sur les appareils des membres. La base ne voit qu'un identifiant aléatoire, un numéro de version et du texte illisible. */
const SYNC=typeof SYNC_URL==='string'&&SYNC_URL;
const syncs=()=>ls.get('sync',{}),setSync=(k,v)=>{const l=syncs();if(v)l[k]=v;else delete l[k];return ls.set('sync',l)};
let busy=0,stream=null,streamKey='',pushTimer={},running={},syncState='';
const hex=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(x=>x.toString(16).padStart(2,'0')).join('');
const b64=u=>{let s='';for(const x of u)s+=String.fromCharCode(x);return btoa(s)},un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const stable=x=>x&&typeof x==='object'?Array.isArray(x)?x.map(stable):Object.fromEntries(Object.keys(x).filter(k=>x[k]!==undefined).sort().map(k=>[k,stable(x[k])])):x;
const J=x=>JSON.stringify(stable(x)),same=(a,b)=>J(a)===J(b);

/* identifiants stables, nécessaires pour fusionner les modifications */
function ensureIds(t){const seen=new Set(),give=x=>{if(!x.uid||seen.has(x.uid))x.uid=hex(6);seen.add(x.uid)};t.days.forEach(d=>{give(d);d.steps.forEach(give)});(t.wishes||[]).forEach(give);(t.info||[]).forEach(give)}

/* fusion à trois : dernière version commune, la mienne, celle des autres */
const three=(b,m,t)=>same(m,b)?t:m;
function fields(b,m,t){const o={};for(const k of new Set([...Object.keys(m),...Object.keys(t)])){const v=three(b?.[k],m[k],t[k]);if(v!==undefined)o[k]=v}return o}
function items(b,m,t){
 const o={};for(const k of new Set([...Object.keys(m),...Object.keys(t)])){
  if(m[k]&&t[k])o[k]=fields(b[k],m[k],t[k]);
  else{const x=m[k]||t[k];if(!b[k]||!same(x,b[k]))o[k]=x} /* supprimé d'un côté : gardé seulement si modifié de l'autre */
 }return o;
}
function order(b,m,t,has){
 const mine=!same(m,b),a=mine?m:t,z=mine?t:m,out=a.filter(x=>has.has(x));
 z.forEach((x,i)=>{if(!has.has(x)||out.includes(x))return;let p=i-1;while(p>=0&&!out.includes(z[p]))p--;out.splice(p<0?0:out.indexOf(z[p])+1,0,x)});
 for(const x of has)if(!out.includes(x))out.push(x);
 return out;
}
const names=(b,m,t)=>[...m.filter(x=>t.includes(x)||!b.includes(x)),...t.filter(x=>!m.includes(x)&&!b.includes(x))];
const byId=l=>Object.fromEntries(l.map(x=>[x.uid,x]));
function flat({trip,resas}){
 const{days,info=[],checklist=[],wishes,people=[],costs=[],members=[],...meta}=trip,all=[...days,...(wishes?[{uid:'envies',steps:wishes}]:[])];/* les envies : comme un jour à part, pour suivre un lieu qui passe de l'un à l'autre */
 return{meta,resas,checklist,days:byId(days.map(({steps,...d})=>d)),steps:Object.fromEntries(all.flatMap(d=>d.steps.map(s=>[s.uid,{...s,_day:d.uid}]))),
  wished:!!wishes,order:Object.fromEntries(all.map(d=>[d.uid,d.steps.map(s=>s.uid)])),info:byId(info),infoOrder:info.map(x=>x.uid),people:byId(people),peopleOrder:people.map(x=>x.uid),costs:byId(costs),members:byId(members)};
}
function merge(base,mine,theirs){
 const b=flat(base),m=flat(mine),t=flat(theirs),days=items(b.days,m.days,t.days),steps=items(b.steps,m.steps,t.steps),info=items(b.info,m.info,t.info);
 for(const s of Object.values(steps))if(s._day!=='envies'&&!days[s._day])days[s._day]=m.days[s._day]||t.days[s._day]||b.days[s._day]; /* jour supprimé mais encore utilisé */
 if(!Object.keys(days).length)Object.assign(days,m.days);
 const list=[],inDay=u=>{const has=new Set(Object.keys(steps).filter(k=>steps[k]._day===u));return order(b.order[u]||[],m.order[u]||[],t.order[u]||[],has).map(k=>{const{_day,...s}=steps[k];return s})};
 for(const d of Object.values(days).sort((x,y)=>x.date.localeCompare(y.date)||x.uid.localeCompare(y.uid))){
  const l=inDay(d.uid);
  const twin=list.at(-1);if(twin?.date===d.date){twin.steps.push(...l);twin.title||=d.title}else list.push({...d,steps:l});
 }
 /* dépenses : fusionnées une à une ; une personne retirée mais encore dans une dépense revient */
 const people=items(b.people,m.people,t.people),costs=items(b.costs,m.costs,t.costs),any=k=>mine.trip[k]||theirs.trip[k];
 for(const c of Object.values(costs))for(const u of[c.by,...Object.keys(c.split?.parts||{})])if(!people[u]){const p=m.people[u]||t.people[u]||b.people[u];if(p)people[u]=p}
 return{trip:{...fields(b.meta,m.meta,t.meta),...(any('routes')?{routes:fields(base.trip.routes,mine.trip.routes||{},theirs.trip.routes||{})}:{}),...(any('people')?{people:order(b.peopleOrder,m.peopleOrder,t.peopleOrder,new Set(Object.keys(people))).map(k=>people[k])}:{}),...(any('costs')?{costs:Object.values(costs).sort((x,y)=>(x.at||0)-(y.at||0)||(x.uid<y.uid?-1:1))}:{}),...(any('members')?{members:inOrder(Object.values(items(b.members,m.members,t.members)))}:{}),days:list,...(m.wished||t.wished?{wishes:inDay('envies')}:{}),checklist:names(b.checklist,m.checklist,t.checklist),info:order(b.infoOrder,m.infoOrder,t.infoOrder,new Set(Object.keys(info))).map(k=>info[k])},resas:names(b.resas,m.resas,t.resas)};
}

/* chiffrement et échanges */
const aes=key=>crypto.subtle.importKey('raw',un64(key),'AES-GCM',false,['encrypt','decrypt']);
async function seal(s,data){const iv=crypto.getRandomValues(new Uint8Array(12)),raw=new Uint8Array(await pipe(JSON.stringify(data),CompressionStream).arrayBuffer());
 const c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(s.id)},await aes(s.key),raw));const o=new Uint8Array(12+c.length);o.set(iv);o.set(c,12);return b64(o)}
async function openBox(s,text){const u=un64(text),raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(0,12),additionalData:new TextEncoder().encode(s.id)},await aes(s.key),u.slice(12));
 return JSON.parse(await pipe(new Uint8Array(raw),DecompressionStream).text())}
async function unseal(s,text){const d=await openBox(s,text);if(!d.trip?.days?.[0]?.steps)throw Error('format');d.resas??=[];d.trip.info??=[];d.trip.checklist??=[];return d}
const place_=i=>{const u=new URL(SYNC);u.pathname='/trips/'+i+'.json';return u};
async function call(i,body,method=body?'PUT':'GET'){
 const c=new AbortController(),t=setTimeout(()=>c.abort(),15000);
 try{return await fetch(place_(i),{method,body:body&&JSON.stringify(body),signal:c.signal,cache:'no-store'})}finally{clearTimeout(t)}
}
/* cochées : les réservations sont communes, les affaires de chacun restent personnelles */
/* voyage personnel protégé : toutes les cases vont avec le voyage, car le compte ne doit rien savoir de son contenu */
/* prénom affiché aux autres membres */
const myName=()=>ls.get('prenom',''),setName=v=>ls.set('prenom',String(v||'').trim().slice(0,30));
const isResa=x=>x.startsWith('resa|');
const snap=k=>JSON.parse(JSON.stringify({trip:local()[k],resas:ls.get('check-'+k,[]).filter(syncs()[k]?.solo&&syncs()[k].pk?()=>true:isResa).sort()}));
const occupied=()=>busy||S.open||!!drag||!!placing;
function apply(k,data){
 const l=local();l[k]=data.trip;if(!ls.set('trips',l))return false;
 putChecks(k,syncs()[k]||{},data.resas);
 if(k===id&&T){document.querySelector('#toast')?.remove();T=structuredClone(data.trip);if(!T.days.some(d=>d.date===sel))sel=T.days[0].date;const y=rollTop();render();rollTo_(y)}else if(!T)home();
 return true;
}
/* à appeler après toute modification locale */
/* partagé avec d'autres ; un voyage du compte resté personnel est synchronisé sans être partagé */
const shared=k=>!!syncs()[k]&&!syncs()[k].solo;
function touched(k=id){vaultSoon();if(!SYNC||!syncs()[k])return;const s=syncs()[k];if(!s.dirty)setSync(k,{...s,dirty:true});clearTimeout(pushTimer[k]);pushTimer[k]=setTimeout(()=>syncNow(k),800)}
function show(state){syncState=state;const b=$('#syncstate');if(b)b.textContent=state}
async function syncNow(k){
 if(!SYNC||!syncs()[k])return;
 if(running[k]){running[k]=2;return}
 running[k]=1;let wait=false;
 try{for(let n=0;n<8;n++){
  let s=syncs()[k];if(!s||!local()[k])break;
  if(k===id&&occupied()){wait=true;break}
  if(k===id)show('Synchronisation…');
  const r=await call(s.id);if(!r.ok)throw Error(r.status);const remote=await r.json();
  if(!remote){if(s.n>0||s.moved){if(s.solo&&account()){setSync(k,{...s,gone:true});vaultSync(true)}else ended(k);break}}
  else if(movedText(remote.d)){const to=await follow(s,remote.d);if(!syncs()[k])break;if(!to){if(k===id&&occupied()){wait=true;break}cut(k);break}setSync(k,{...syncs()[k],...to,n:0,moved:true});if(k===id)closeStream();vaultSoon();continue}
  else if(remote.n!==s.n){
   const got=await readTrip(s,remote),{by,...theirs}=got.data;if(k===id&&occupied()){wait=true;break}
   s=syncs()[k];if(!s)break;{const{ask,salt,pk,next,moved,...rest}=s;if(got.lock.pk)delete rest.was;s={...rest,...got.lock,...(next&&!got.done?{next}:{})};if(sealedTrip(syncs()[k])!==sealedTrip(s))vaultSoon();setSync(k,s)}const mine=snap(k),next=s.base&&!same(mine,s.base)?merge(s.base,mine,theirs):theirs;
   setSync(k,{...s,n:remote.n,base:theirs,dirty:!same(next,theirs)});
   if(!same(next,mine)){
    const soft=same(bare(next),bare(mine)),who=typeof by==='string'?by.slice(0,30):'',text=s.solo||who&&who===myName()?soft?'':'Voyage mis à jour depuis un autre appareil.':record(k,mine,next,who),late=k===id&&catching.has(k)&&!!news(k).length;
    if(k===id&&T&&!document.hidden&&!catching.has(k))upToDate(k);
    if(!soft)keepVersion(k,true);if(soft&&!text)setMembers(k,next.trip.members);else if(!apply(k,next))break;
    if(k===id&&(text||!soft)&&!late)toast(text||'Voyage mis à jour.')}
  }
  await markMe(k);s=syncs()[k];if(!s)break;const mine=snap(k);
  if(!s.next&&(!s.dirty||same(mine,s.base))){if(s.dirty)setSync(k,{...s,dirty:false});break}
  const w=await call(s.id,{d:await writeTrip(s,{...mine,by:myName()}),n:s.n+1});
  if(w.ok){const now=syncs()[k];if(!now)break;const{next,...rest}=now,done=s.next&&same(next,s.next);if(done){if(rest.pk)rest.was=rest.pk;delete rest.salt;delete rest.pk;if(next.pk){delete rest.was;Object.assign(rest,next)}}else if(next)rest.next=next;setSync(k,{...rest,n:s.n+1,base:mine,dirty:true});const more=!same(snap(k),mine);if(!more)setSync(k,{...syncs()[k],dirty:false});if(!more&&!rest.next)break}
  else if(w.status===401||w.status===412)await new Promise(r=>setTimeout(r,200+Math.random()*600)); /* quelqu'un a écrit entre-temps : on relit */
  else throw Error(w.status);
 }
 if(!wait)catching.delete(k);if(k===id&&syncs()[k])show(wait||syncs()[k].dirty?'Envoi en attente':'À jour')}
 catch(e){if(e.ask&&syncs()[k]){const{next,...rest}=syncs()[k],first=rest.ask!==e.ask;if(first||next){setSync(k,{...rest,ask:e.ask});vaultSoon()}if(k===id){show('Mot de passe demandé');if(T&&!occupied()&&!asked.has(k)){asked.add(k);render();askLock(k)}}}
 else{console.warn('synchronisation',e);if(k===id)show(navigator.onLine?'Synchronisation impossible pour le moment':'Hors ligne : envoi au retour du réseau')}}
 const again=running[k]===2;running[k]=0;if(again&&!wait)syncNow(k);
}
function ended(k){release(k);vaultSoon();closeStream();if(k===id&&T)render();toast('Le partage de ce voyage a été arrêté. Ta copie reste sur cet appareil.')}
/* mises à jour en direct pour le voyage ouvert */
function closeStream(){stream?.close();stream=null;streamKey=''}
function openStream(){
 const s=T&&syncs()[id];if(!SYNC||!s||document.hidden)return closeStream();if(streamKey===id&&stream?.readyState!==2)return;
 closeStream();streamKey=id;const k=id;stream=new EventSource(place_(s.id));
 const on=e=>{try{const x=JSON.parse(e.data),n=x?.path==='/'?x.data?.n??null:-1;if(n!==syncs()[k]?.n)syncNow(k)}catch{}};stream.addEventListener('put',on);stream.addEventListener('patch',on);
}
function syncAll(){if(!SYNC)return;if(account()&&!account().out)vaultSync();else for(const k in syncs())syncNow(k);openStream()}
addEventListener('online',syncAll);document.addEventListener('visibilitychange',()=>{if(document.hidden)return closeStream();if(T)catching.add(id);syncAll()});
S.addEventListener('close',()=>setTimeout(syncAll,50));

/* écrans */
const invite=s=>location.origin+location.pathname+'#g='+s.id+'.'+s.key.replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
/* le message envoyé avec le lien, comme un petit mot. Un voyage protégé n'en dit pas plus que son nom */
const tripSize=t=>{const n=t.days.reduce((a,d)=>a+d.steps.filter(s=>typeOf(s)!=='move').length,0);return cap(days_(t.days.length))+(n?', '+steps_(n):'')};
const inviteText=()=>sealedTrip(syncs()[id])?`Rejoins le voyage « ${T.name} »`:`${myName()?myName()+' t’invite dans':'Rejoins'} le voyage « ${T.name} ». ${range(T)}. ${tripSize(T)}. Ouvre-le pour voir le programme et ajouter tes idées.`;
const nameField=()=>`<label class="field"><span>Ton prénom, visible par les membres</span><input id="prenom" value="${esc(myName())}" maxlength="30" autocomplete="given-name"></label>`;
document.addEventListener('change',e=>{if(e.target.id==='prenom')setName(e.target.value)});
function groupSheet(){
 const s=syncs()[id];
 S.innerHTML=shared(id)?`<h2 tabindex="-1" autofocus>Voyage à plusieurs</h2>${crewBox()}<h3>Inviter</h3><p>${sealedTrip(s)?'Envoie ce lien, puis le mot de passe du voyage dans un autre message.':'Toute personne qui a ce lien peut lire et modifier le voyage.'}</p><textarea rows="2" readonly aria-label="Lien d’invitation">${esc(inviteLink(s))}</textarea>${pictureOf(s).startsWith('voyage-')?'':'<p><small>L’adresse du lien montre le nom de la ville ou du pays, pour l’image de l’aperçu.</small></p>'}${navigator.share?'<button class="big" data-a="sendinvite">Envoyer l’invitation</button><button class="ghost" data-a="copyinvite">Copier le lien</button>':'<button class="big" data-a="copyinvite">Copier le lien</button>'}<button class="ghost" data-a="qr">Afficher un QR code</button>${nameField()}${journalBox(id)}<details class="more"><summary>Gérer le partage</summary>${account()?.mid&&canManage()?'<button class="ghost" data-a="newlink">Changer le lien</button>':''}<button class="ghost" data-a="leavegroup">Quitter le groupe</button>${canManage()?'<button class="ghost danger" data-a="endgroup">Arrêter le partage pour tous</button>':''}</details><button class="ghost" data-a="close">Fermer</button>`
 :`<h2 tabindex="-1" autofocus>Voyage à plusieurs</h2><p>Chaque membre voit et modifie le même voyage. Les changements arrivent en direct, ou au retour du réseau.</p><p>Le voyage est chiffré avant l’envoi. ${sealedTrip(s)?'Les membres auront besoin du lien et du mot de passe du voyage.':'<b>Toute personne qui a le lien peut le lire et le modifier</b>. Envoie-le seulement aux membres.'}</p>${nameField()}<button class="big" data-a="startgroup">Créer le lien d’invitation</button><button class="ghost" data-a="close">Annuler</button>`;
 S.staying=null;if(!S.open)S.showModal();S.scrollTop=0;
}
async function startGroup(b){
 b.disabled=true;b.textContent='Création…';
 if(account()){enrol();const k=id,ready=()=>syncs()[k]?.n&&pairReady();if(!ready()){S.close();for(let i=0;i<40&&!ready();i++){if(!vaultRun)await vaultSync(true);if(!running[k])await syncNow(k);if(!ready())await pause(200);if(!navigator.onLine)break}}if(id!==k||!T)return;if(!ready()){return toast('Impossible de créer le partage. Vérifie ta connexion.')}T.members=[];T.owner=account()?.mid;setSync(k,{...syncs()[k],solo:false,dirty:true});save();vaultSoon();await markMe(k);if(id!==k||!T)return;syncState='À jour';render();return groupSheet()}
 try{ensureIds(T);const l=local();l[id]=T;ls.set('trips',l);const s={id:hex(16),key:b64(crypto.getRandomValues(new Uint8Array(32))),n:1},base=snap(id);
  const r=await call(s.id,{d:await seal(s,base),n:1});if(!r.ok)throw Error(r.status);
  setSync(id,{...s,base,dirty:false});syncState='À jour';render();groupSheet()}
 catch(e){console.warn(e);b.disabled=false;b.textContent='Réessayer';toast('Impossible de créer le partage. Vérifie ta connexion.')}
}
async function join(text){
 const s=linkOf(text);if(!s)return toast('Ce lien d’invitation est incomplet.');
 const had=Object.entries(syncs()).find(([k,x])=>x.id===s.id&&local()[k]);if(had)return had[0];
 try{const r=await call(s.id);if(!r.ok)throw Error(r.status);const x=await r.json();if(!x)return toast('Ce partage n’existe plus.');
  const k='g'+s.id.slice(0,12);
  if(movedText(x.d)){const to=await follow(s,x.d).catch(()=>null),mine=to&&Object.entries(syncs()).find(([k,y])=>y.id===to.id&&local()[k]);if(mine)return mine[0];return toast(DEAD_LINK)}
  if(lockedText(x.d))return askLock(k,s,()=>open_(k));
  const{free,...d}=await unseal(s,x.d);joinSheet(k,s,d,x.n)}
 catch(e){console.warn(e);toast('Impossible de rejoindre ce voyage. Vérifie ta connexion et le lien.')}
}
const groupActions={
 group:groupSheet,startgroup:startGroup,
 copyinvite:b=>navigator.clipboard.writeText(S.querySelector('textarea').value).then(()=>b.textContent='Copié ✓').catch(()=>S.querySelector('textarea').select()),
 sendinvite:()=>navigator.share({title:T.name,text:inviteText(),url:S.querySelector('textarea').value}).catch(()=>{}),
 endgroup:async()=>{if(!confirm('Arrêter le partage pour tous les membres ? Chacun gardera sa copie.'))return;
  try{const r=await call(syncs()[id].id,null,'DELETE');if(!r.ok)throw Error(r.status);release(id);closeStream();S.close();render();toast('Partage arrêté pour tous.')}catch{toast('Impossible pour le moment. Vérifie ta connexion.')}},
 join:()=>form('Rejoindre un voyage',[['link','Colle ici le lien d’invitation']],async x=>{const k=await join(x.link);if(k)open_(k)},'','Rejoindre')
};
