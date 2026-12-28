/* Dates du voyage : ajouter, enlever ou vider des jours sans perdre de lieux ni laisser de trou. */
const newDay=y=>({date:add(y.date,1),title:'',steps:[],...(y.city?{city:y.city,lat:y.lat,lng:y.lng}:{})});
const isBack=x=>x.auto&&/ retour : /.test(x.name);
/* lieux d'un jour enlevé : gardés dans les envies ; trajets et hôtel n'y ont pas de sens */
const toWishes=l=>{const k=l.filter(x=>typeOf(x)!=='move');if(k.length)T.wishes=[...wishes(),...k.map(wishFields)];return k.length};
/* le vol aller suit le premier jour, le vol retour le dernier */
function tieFlights(){
 const all=T.days.flatMap(d=>d.steps),z=T.days.at(-1),back=all.filter(isBack);if(!back.length||back.every(x=>z.steps.includes(x)))return;
 for(const d of T.days)d.steps=d.steps.filter(x=>!back.includes(x));z.steps.push(...back);
}
function setDays(n){
 let kept=0;while(T.days.length<n)T.days.push(newDay(T.days.at(-1)));
 if(T.days.length>n){const gone=T.days.splice(n).flatMap(d=>d.steps);kept=toWishes(gone);T.days.at(-1).steps.push(...gone.filter(isBack))}
 tieFlights();if(!T.days.some(d=>d.date===sel))sel=T.days.at(-1).date;return kept;
}
/* annulation : tout le voyage et ses cases cochées */
const undoTrip=()=>{const t=structuredClone(T),c=checks(),k=id;return()=>{if(id!==k)return;ls.set('check-'+id,c);swapTrip(t)}};
const keptText=n=>n?` ${n>1?`${n} lieux sont gardés`:'1 lieu est gardé'} dans tes envies.`:'';
function datesForm(){
 const a0=T.days[0].date,z0=T.days.at(-1).date;
 form('Nom et dates',[['name','Nom',T.name],['start','Date de départ',a0,'date'],['end','Date de retour',z0,'date'],{html:'<p><small>Changer le départ décale tout le programme. Changer le retour ajoute ou enlève des jours à la fin ; les lieux des jours enlevés vont dans tes envies.</small></p>'}],v=>{
  const undo=undoTrip(),a=v.start||a0,n=Math.round((day_(a)-day_(a0))/864e5),z=v.end>=a?v.end:add(z0,n),old=Math.round((day_(z0)-day_(a0))/864e5)+1,len=Math.min(60,Math.round((day_(z)-day_(a))/864e5)+1);T.name=v.name;
  if(n){T.days.forEach(y=>y.date=add(y.date,n));recheck(k=>k.startsWith('resa|')?k.replace(/^resa\|([\d-]{10})/,(_,y)=>'resa|'+add(y,n)):k);sel=T.days[0].date}
  /* sans changement de durée, un ancien voyage avec un jour manquant reste tel quel */
  const more=len-old,kept=more?setDays(Math.max(1,T.days.length+more)):0;save();render();
  if(n||more)toast([n?'Dates décalées. Pense à vérifier tes réservations.':'',more>0?`${more} jour${more>1?'s ajoutés':' ajouté'}.`:more<0?`${-more} jour${more<-1?'s enlevés':' enlevé'}.`:''].filter(Boolean).join(' ')+keptText(kept),undo);
 });
 const s=S.querySelector('[name=start]'),e=S.querySelector('[name=end]');let was=a0;
 s.onchange=()=>{if(!s.value)return;if(e.value)e.value=add(e.value,Math.round((day_(s.value)-day_(was))/864e5));was=s.value};
}
/* premier ou dernier jour : enlevé ; au milieu : vidé, pour ne pas laisser de trou dans les dates */
const dayEnd=d=>d===T.days[0]||d===T.days.at(-1);
const dayButton=d=>T.days.length<2?'':dayEnd(d)?'<button class="ghost danger" data-a="delday">Supprimer cette journée</button>':d.steps.some(x=>typeOf(x)!=='move')?'<button class="ghost danger" data-a="emptyday">Vider cette journée</button>':'';
const dayActions={
 delday:()=>{const d=curDay(),undo=undoTrip(),first=d===T.days[0];if(!dayEnd(d)||T.days.length<2)return;let kept;
  if(first){T.days.shift();kept=toWishes(d.steps);T.days[0].steps.unshift(...d.steps.filter(x=>x.auto&&!isBack(x)));sel=T.days[0].date}else kept=setDays(T.days.length-1);
  save();render();toast('Journée supprimée.'+keptText(kept),undo)},
 emptyday:()=>{const d=curDay(),undo=undoTrip(),kept=toWishes(d.steps);d.steps=d.steps.filter(x=>typeOf(x)==='move');save();render();toast('Journée vidée.'+keptText(kept),undo)},
 addday:()=>{setDays(T.days.length+1);sel=T.days.at(-1).date;save();render()},
 rename:datesForm
};
