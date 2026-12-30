/* Versions précédentes d'un voyage (sur cet appareil) et journal des changements faits par les autres membres. */
const quiet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
const versions=k=>ls.get('versions-'+k,[]),journal=k=>ls.get('journal-'+k,[]);
const GAP=10*60e3,MAXV=12;
/* garde l'état actuel avant qu'il soit remplacé ; une version toutes les 10 min au plus pour mes propres modifications */
function keepVersion(k,force){
 const t=local()[k];if(!t)return;const l=versions(k);if(!force&&l[0]&&Date.now()-l[0].at<GAP)return;
 const text=JSON.stringify(t);if(l[0]&&JSON.stringify(l[0].trip)===text)return;
 l.unshift({at:Date.now(),trip:JSON.parse(text)});l.length=Math.min(l.length,MAXV);while(l.length&&!quiet('versions-'+k,l))l.pop();
}
function forget(k){for(const x of['versions-','journal-','moi-','vu-','modele-'])localStorage.removeItem(x+k)}
/* résume en français ce qui change entre deux états {trip,resas} */
function describe(a,b,by=''){
 const out=[],short=d=>d?fr(d,{weekday:'short',day:'numeric'}):'envies',all=t=>Object.fromEntries([...t.days,{uid:'envies',steps:t.wishes||[]}].flatMap(d=>d.steps.map(s=>[s.uid,{s,d}]))),x=all(a.trip),y=all(b.trip);
 if(a.trip.name!==b.trip.name)out.push(`voyage renommé « ${b.trip.name} »`);
 if(a.trip.days[0].date!==b.trip.days[0].date||a.trip.days.length!==b.trip.days.length)out.push(`dates : du ${short(a.trip.days[0].date)} au ${short(a.trip.days.at(-1).date)} → du ${short(b.trip.days[0].date)} au ${short(b.trip.days.at(-1).date)}`);
 for(const k in y)if(!x[k])out.push(`« ${y[k].s.name} » ajouté (${short(y[k].d.date)})`);
 for(const k in x)if(!y[k])out.push(`« ${x[k].s.name} » supprimé (${short(x[k].d.date)})`);
 for(const k in y)if(x[k]){if(x[k].d.uid!==y[k].d.uid)out.push(`« ${y[k].s.name} » déplacé ${y[k].d.date?'au '+short(y[k].d.date):'dans les envies'}`);if(!same({...x[k].s,keep:0},{...y[k].s,keep:0}))out.push(`« ${y[k].s.name} » modifié`)}
 if(!out.length&&a.trip.days.some((d,i)=>b.trip.days[i]&&!same(d.steps.map(s=>s.uid),b.trip.days[i].steps.map(s=>s.uid))))out.push('ordre des steps changé');
 const nom=r=>r.split('|')[2],moved=new Set(out.length?a.resas.map(nom):[]);
 for(const r of b.resas)if(!a.resas.includes(r)&&!moved.has(nom(r)))out.push(`réservation « ${nom(r)} » cochée`);
 for(const r of a.resas)if(!b.resas.includes(r)&&!b.resas.some(z=>nom(z)===nom(r)))out.push(`réservation « ${nom(r)} » décochée`);
 if(a.trip.city!==b.trip.city||a.trip.country!==b.trip.country)out.push(`destination : ${b.trip.city||b.trip.country||'à choisir'}`);
 else{const town=t=>Object.fromEntries(t.days.map(d=>[d.uid,d.city])),p=town(a.trip),l=b.trip.days.filter(d=>d.city&&d.uid in p&&p[d.uid]!==d.city);if(l.length)out.push(`ville : ${[...new Set(l.map(d=>d.city))].join(', ')} (${l.length>1?`${l.length} jours`:short(l[0].date)})`)}
 if(!same(a.trip.hotels,b.trip.hotels))out.push('hôtels modifiés');
 if(!same(a.trip.travel,b.trip.travel))out.push('vol et hôtel modifiés');
 if(!same(a.trip.moves,b.trip.moves)||a.trip.walk!==b.trip.walk||a.trip.prefer!==b.trip.prefer)out.push('moyens de transport modifiés');
 if(!same(a.trip.routes||{},b.trip.routes||{}))out.push('trajet choisi modifié');
 if(!same(a.trip.info,b.trip.info))out.push('infos pratiques modifiées');
 if(!same(a.trip.checklist,b.trip.checklist))out.push('liste à préparer modifiée');
 const cost=t=>Object.fromEntries((t.costs||[]).map(c=>[c.uid,c])),p=cost(a.trip),q=cost(b.trip),call_=c=>`${c.kind==='remb'?'remboursement':`dépense « ${c.what||'sans nom'} »`}${goodSum(c.sum)?` (${cash(c.sum.eur)})`:''}`;
 for(const k in q)if(!p[k])out.push(`${call_(q[k])} : ajout`);else if(!same(p[k],q[k]))out.push(`${call_(q[k])} : modification`);
 for(const k in p)if(!q[k])out.push(`${call_(p[k])} : suppression`);
 if(a.trip.album!==b.trip.album)out.push(`album photo ${!b.trip.album?'retiré':a.trip.album?'changé':'ajouté'}`);
 {const p=crewOf(a.trip),q=crewOf(b.trip),gone=p.filter(m=>!q.some(x=>x.uid===m.uid)),come=q.filter(m=>!p.some(x=>x.uid===m.uid)),tell=(m,x,y)=>out.unshift(memberName(m)===by?x:`${memberName(m)} ${y||x}`);for(const m of gone)tell(m,'a quitté le voyage','ne fait plus partie du voyage');for(const m of come)tell(m,'a rejoint le voyage');if(come.length)return out}
 if(!same(a.trip.people||[],b.trip.people||[]))out.push('participants aux dépenses modifiés');
 return out;
}
/* note les changements reçus et renvoie la phrase à afficher */
function record(k,before,after,by){
 const list=describe(before,after,by);if(!list.length)return'';
 quiet('journal-'+k,[{at:Date.now(),by,list:list.slice(0,12)},...journal(k)].slice(0,20));
 return`${by||'Un membre'}${/^a (rejoint|quitté)/.test(list[0])?'':' :'} ${list[0]}${list.length>1?` et ${list.length-1} autre${list.length>2?'s':''} changement${list.length>2?'s':''}`:''}.`;
}
const moment_=t=>new Date(t).toLocaleString('fr-FR',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const journalBox=k=>{const l=journal(k);return l.length?`<details class="more"><summary>Derniers changements reçus</summary>${l.map(x=>`<p><small>${moment_(x.at)}</small>${said(x.by,x.list.join(', '))}</p>`).join('')}</details>`:''};
function versionsSheet(){
 const l=versions(id);
 S.innerHTML=`<h2 tabindex="-1" autofocus>Revenir en arrière</h2>${l.length?`<p>Choisis un état du voyage à remettre.${shared(id)?' Tous les membres le recevront.':''} Tu pourras annuler. Les dépenses et l’album photo ne changent pas.</p>${l.map((v,i)=>`<button class="place" data-a="restorev" data-v="${i}"><span></span><span><b>Avant ${esc(moment_(v.at))}</b><small>${v.trip.days.length} jour${v.trip.days.length>1?'s':''}, ${v.trip.days.reduce((n,d)=>n+d.steps.length,0)} steps</small></span></button>`).join('')}`:'<p>Rien à remettre pour l’instant. Les versions précédentes apparaîtront ici après tes prochaines modifications.</p>'}<button class="ghost" data-a="close">Fermer</button>`;
 S.showModal();S.scrollTop=0;
}
function swapTrip(t){T=structuredClone(t);if(!T.days.some(d=>d.date===sel))sel=T.days[0].date;save();render()}
const historyActions={
 versions:versionsSheet,
 restorev:(b,v)=>{const x=versions(id)[+v];if(!x)return;const now=structuredClone(T);keepVersion(id,true);S.close();const{people,costs,album,members,owner,...rest}=x.trip;swapTrip({...rest,...(now.members&&{members:now.members}),...(now.owner&&{owner:now.owner}),...(now.album&&{album:now.album}),...(now.people&&{people:now.people}),...(now.costs&&{costs:now.costs})});toast('Version précédente remise.',()=>swapTrip(now))}
};
