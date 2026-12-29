/* Un trajet en détail : où marcher, où monter, dans quelle direction, combien d'arrêts, où descendre.
   S'ouvre en touchant une ligne ou son nom sur la carte, le trajet dans la vue Ligne, ou celui de l'étape choisie. */
const about5=t=>hm(((Math.round(t/5)*5)%1440+1440)%1440),arrets=n=>n?`${n} arrêt${n>1?'s':''}`:'';
/* fin de visite, donc départ possible, puis arrivée */
function routeTimes(d,i,l){
 const s=d.steps[i];if(!timed(d)||!s)return'';const a=before_(d,i);let at;try{trying=a&&{k:routeKey(a,s),l};at=schedule(d)[i]-ahead(s)}finally{trying=null}return`Pars vers ${about5(at-l.min)} pour y être vers ${about5(at)}.`;
}
function routeRow(l,k,all,end,on){
 if(l.mode==='walking'){const next=all[k+1];return`<li class="rfoot${k===on?' here':''}"><i>${ic('walk',18)}</i><div><b>${mins(Math.max(1,l.min))} à pied</b><small>jusqu’à ${next?`${next.mode==='bus'?'l’arrêt':'la station'} ${esc(next.from)}`.replace(/(l’arrêt|la station) $/,'l’arrêt suivant'):`« ${esc(end)} »`}</small></div></li>`}
 const c=lineShade(l);
 return`<li class="rline${k===on?' here':''}" style="--l:${c}"><div><b class="rstop">${esc(l.from)||'Départ'}</b><span class="rtag"><span class="ln" style="background:${c};color:${ink(c)}">${esc(lineName(l))}</span>${l.dir?`<span>direction <b>${esc(l.dir)}</b></span>`:''}</span><small>${[arrets(l.stops),mins(Math.max(1,l.min))].filter(Boolean).join(', ')}</small><p class="livebox" data-ride="${all.slice(0,k).filter(x=>x.mode!=='walking').length}" hidden></p><b class="rstop">${esc(l.to)||'Arrivée'}</b></div></li>`;
}
/* « Midi » placé après une étape de l'après-midi : le moment noté ne suit plus l'ordre de la journée */
function oddWhens(d){
 if(d.date<today_())return[];const t=schedule(d);let top=0;
 return d.steps.flatMap((s,i)=>{const m=moment(s);if(!m)return[];const x=toMin(m);if(hour(s)||x>=top){top=Math.max(top,x);return[]}return[{i,s,to:WHENS.filter(w=>toMin(MOMENTS[norm(w)])<=t[i]).at(-1)||WHENS[0],at:t[i]}]}).filter(x=>norm(x.to)!==norm(x.s.time));
}
function whenBox(d){
 const l=oddWhens(d);if(!l.length)return'';const x=l[0];
 return`<div class="whenfix">${ic('sort',22)}<div><b>${l.length>1?`${l.length} moments ne suivent plus l’ordre`:`« ${esc(x.s.name)} » est noté ${esc(hm(x.s.time))}`}</b><small>${l.length>1?l.map(x=>`« ${esc(x.s.name)} » : ${esc(x.s.time)}, mais vers ${about5(x.at)}`).join('<br>'):`Dans ta journée, tu y arrives vers ${about5(x.at)}.`}</small><button data-a="fixwhen">${l.length>1?'Corriger les moments':`Passer à « ${esc(x.to)} »`}</button></div></div>`;
}
const routeActions={
 route:(b,v)=>{const d=curDay(),i=+v,s=d.steps[i],a=s&&before_(d,i);if(a)routeSheet(d,a,s,i)},
 fixwhen:()=>{const d=T.days.find(x=>x.date===sel)||T.days[0],l=oddWhens(d);if(!l.length)return;const before=structuredClone(T.days);for(const x of l)x.s.time=x.to;save();render();toast(l.length>1?'Moments corrigés.':`« ${l[0].s.name} » est noté ${l[0].to}.`,before)},
};
