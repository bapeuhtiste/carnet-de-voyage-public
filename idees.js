/* Idées de visite pour une ville : lieux connus autour du centre, d'après Wikipédia en français (les plus cités d'abord). */
const SIGHT=/\b(musees?|museum|galerie|gallery|pinacotheque|basilique|eglise|cathedrale|chapelle|abbaye|temple|mosquee|synagogue|pantheon|palais|chateau|villa|tour|pont|place|forum|fontaine|jardins?|parc|monument|memorial|colonne|collines?|quartier|marche|theatre|opera|amphitheatre|arenes?|hippodrome|site archeologique|zoo|aquarium|belvedere|phare|citadelle|forteresse|catacombes|thermes|mausolee|obelisque|statue|lac|plage|grande roue|square|arc|porte|muraille|bibliotheque|edifice religieux|gratte-ciel|avenue|canal)\b/;
const NOT_SIGHT=/\b(ambassade|ministere|diocese|archidiocese|ordre|congregation|dicastere|institut|institution|ecole|universite|college|academie|gare|station|aeroport|hotel|attentats?|bataille|tournoi|competition|championnat|edition|election|traite|festival|organisme|organisation|association|entreprise|societe|compagnie|groupe|banque|club|equipe|journal|revue|chaine|radio|parti|syndicat|musicien|groupe de|troupe|orchestre|arrondissement|commune|district|borough|borgo municipal|capitale|ville|etat|civilisation|juridiction|region|province|ligne|incendie|exposition|conference|prison|hopital|tribunal|bourse|peuple|dynastie|gouvernement|police|residence officielle|siege)\b/;
/* le titre décide d'abord (« Palais de… »), puis le premier mot parlant de la description */
function isSight(title,desc){
 const t=norm(title),s=norm(desc).slice(0,45),where=(r,x)=>{const i=x.search(r);return i<0?99:i},yes=where(SIGHT,s),no=where(NOT_SIGHT,s);
 if(NOT_SIGHT.test(t.split(' ').slice(0,2).join(' ')))return false;
 return where(SIGHT,t)===0||SIGHT.test(t)&&no>=yes||yes<no;
}
async function sights(p){
 const k=(+p.lat).toFixed(2)+','+(+p.lng).toFixed(2),kept=ls.get('idees',{}),old=kept[k];if(old?.at>Date.now()-30*864e5)return old.l;
 const ask=(r,o)=>calm(`https://fr.wikipedia.org/w/api.php?origin=*&format=json&action=query&generator=search&gsrnamespace=0&gsrsort=incoming_links_desc&gsrlimit=50&gsroffset=${o}&gsrsearch=${encodeURIComponent(`nearcoord:${r}km,${(+p.lat).toFixed(4)},${(+p.lng).toFixed(4)}`)}&prop=description%7Cpageimages%7Ccoordinates&piprop=thumbnail&pithumbsize=640&pilimit=50&colimit=50`)
  .then(j=>Object.values(j.query?.pages||{}).sort((a,b)=>a.index-b.index).filter(x=>x.coordinates?.[0]&&isSight(x.title,x.description)).map(x=>({n:x.title.replace(/ \([^)]*\)$/,''),t:x.title,d:x.description?cap(x.description.slice(0,160)):'',lat:+x.coordinates[0].lat.toFixed(5),lng:+x.coordinates[0].lon.toFixed(5),u:x.thumbnail?.source})));
 let l;try{l=await ask(5,0);l=l.concat(await ask(5,50).catch(()=>[]));if(l.length<6)l=l.concat(await ask(20,0).catch(()=>[]))}catch(e){if(old)return old.l;throw e}
 l=l.filter((x,i)=>l.findIndex(y=>y.t===x.t)===i).slice(0,40);
 if(l.length)quiet('idees',Object.fromEntries([[k,{at:Date.now(),l}],...Object.entries(kept).filter(x=>x[0]!==k)].slice(0,8)));return l;
}
let ideas=null;
const ideaStep=x=>({cat:/\b(musees?|museum|galerie|gallery|pinacotheque)\b/.test(norm(x.n+' '+x.d.slice(0,45)))?'Musée':'Visite',time:'',name:x.n,lat:x.lat,lng:x.lng,...(x.d?{desc:x.d}:{}),...(x.u?{photo:{u:x.u,by:'Wikipédia',l:wikiPage(x)}}:{})});
const wikiPage=x=>'https://fr.wikipedia.org/wiki/'+encodeURIComponent(x.t.replace(/ /g,'_'));
/* même lieu : même nom, ou même endroit */
const sameSpot=(x,s)=>norm(s.name)===norm(x.n)||placed(s)&&km(s,x)<.04;
function ideaTools(x,i){
 const day=T.days.find(d=>d.steps.some(s=>sameSpot(x,s))),wish=wishes().some(w=>sameSpot(x,w));
 return day?`<p class="planned">${ic('check',18)} Prévu ${fr(day.date)}</p>`:`<button class="add" data-a="ideaadd" data-v="${i}">${ic('more',18)} Ajouter</button><button data-a="ideakeep" data-v="${i}">${wish?'Gardé':'Garder'}</button>`;
}
const ideaBox=(d=curDay())=>{const b=baseOf(d);return b||T.country||placed(T)?`<button class="wide ideas" data-a="${b||!T.country?'ideas':'daycity'}">${ic('site',20)} ${b||!T.country?`Idées de visite${b?` : ${esc(b.name)}`:''}`:'Choisir une ville'}</button>`:''};
const ideaActions={
 ideas:async()=>{
  const d=curDay(),town=baseOf(d)?.name,me=ideas={d,trip:T,l:[]},alive=()=>ideas===me&&S.open&&T===me.trip,put=h=>{const b=$('#ideas');if(b)b.innerHTML=h};
  S.innerHTML=`<h2 tabindex="-1" autofocus>Idées de visite${town?` : ${esc(town)}`:''}</h2><p>«\u00a0Ajouter\u00a0» met le lieu au ${fr(d.date)}. «\u00a0Garder\u00a0» le met dans tes envies.</p><div id="ideas" role="status">${waitM('Recherche…')}</div><button class="ghost" data-a="close">Fermer</button>`;if(!S.open)S.showModal();S.scrollTop=0;
  try{
   const known=placed(baseOf(d)||T),p=await pointOf(d);if(!alive())return;if(!p)return put('<p>Ville introuvable. Vérifie son nom dans « Gérer ce voyage ».</p>');if(!known)save();
   const l=await sights(p);if(!alive())return;me.l=l;
   put(l.length?l.map((x,i)=>`<div class="found">${x.u?`<div class="shots"><figure><img alt="Photo de ${esc(x.n)}" loading="lazy" src="${esc(x.u)}"></figure></div>`:''}<div><b>${esc(x.n)}</b>${x.d?`<p class="about">${esc(x.d)}</p>`:''}</div><div class="row"><span class="row" data-idea="${i}">${ideaTools(x,i)}</span><a class="btn" target="_blank" rel="noopener" href="${esc(wikiPage(x))}">En savoir plus</a></div></div>`).join('')+'<p><small>Textes et photos : Wikipédia (CC BY-SA). Les lieux les plus cités viennent en premier.</small></p>':'<p>Aucune idée trouvée ici. « Ajouter » permet de chercher un lieu par son nom.</p>');
   document.querySelectorAll('#ideas img').forEach(i=>i.onerror=()=>i.closest('.shots').remove());
  }catch(e){console.warn('idées',e);if(alive())put('<p>Les idées sont indisponibles pour le moment. Réessaie dans une minute.</p><button data-a="ideas">Réessayer</button>')}
 },
 ideaadd:(b,v)=>{const x=ideas.l[+v];insert(ideas.d.steps,ideaStep(x));T.wishes=wishes().filter(w=>!sameSpot(x,w));ideaDone(v)},
 ideakeep:(b,v)=>{const x=ideas.l[+v],l=wishes();T.wishes=l.some(w=>sameSpot(x,w))?l.filter(w=>!sameSpot(x,w)):[...l,wishFields(ideaStep(x))];ideaDone(v)}
};
function ideaDone(v){ideas.changed=true;save();const e=S.querySelector(`[data-idea="${v}"]`);e.innerHTML=ideaTools(ideas.l[+v],+v);e.querySelector('button,p')?.focus?.()}
S.addEventListener('close',()=>{if(ideas?.changed&&T){ideas.changed=false;render()}});
