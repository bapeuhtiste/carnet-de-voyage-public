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
/* thèmes choisis pour le voyage : chacun a sa recherche, et son propre tri des réponses */
const LIKES={
 musees:['Musées','musée OR galerie OR pinacothèque',/\b(musees?|museum|museu|museo|galerie d.art|gallery|pinacotheque|centre d.art)\b/],
 monuments:['Monuments','cathédrale OR basilique OR palais OR château OR monument OR tour OR abbaye',/\b(monument|cathedrale|basilique|palais|palace|chateau|tour|abbaye|eglise|temple|mosquee|arc|colonne|forteresse|pont|statue|memorial|pantheon|chapelle|batiment historique|edifice religieux|site archeologique)\b/],
 activites:['Activités','zoo OR aquarium OR océanarium OR "parc d’attractions" OR "parc à thème" OR téléphérique OR funiculaire OR "grande roue" OR planétarium OR thermes OR "parc aquatique" OR patinoire',/\b(zoo|parc zoologique|jardin zoologique|aquarium|oceanarium|parc d.attractions?|parc a themes?|parc aquatique|telepherique|telecabine|funiculaire|ascenseur|grande roue|planetarium|bains|thermes|patinoire|attraction|piscine|plage)\b/],
 insolite:['Insolite','insolite OR catacombes OR souterrain OR crypte OR "street art" OR "art urbain" OR "passage couvert" OR ossuaire OR cimetière OR bunker OR labyrinthe OR curiosité',/\b(insolite|catacombes?|souterraine?s?|crypte|street art|art urbain|passage|ossuaire|cimetiere|bunker|abri|labyrinthe|curiosite|carrieres?|cabinet|fresque|graffiti|tunnel|horloge|phare)\b/],
 nature:['Nature et parcs','parc OR jardin OR "jardin botanique" OR lac OR forêt OR colline OR plage',/\b(parc|jardins?|square|lac|foret|bois|collines?|plage|ile|reserve|espace vert|park|gardens?)\b/],
 vues:['Belles vues','belvédère OR miradouro OR "point de vue" OR panorama OR panoramique OR observatoire OR gratte-ciel',/\b(belvedere|miradouro|point de vue|panorama|panoramique|observatoire|gratte-ciel|tour|collines?|toit|terrasse|mirador|butte|mont)\b/],
 marches:['Marchés et boutiques','marché OR halles OR "grand magasin" OR "centre commercial" OR "rue commerçante"',/\b(marche|marches|halles?|grands? magasins?|centre commercial|galerie marchande|rue commercante|market|mercado|mercato|librairie|passage couvert)\b/],
 spectacles:['Spectacles','théâtre OR opéra OR cabaret OR "salle de concert" OR "salle de spectacle"',/\b(theatre|teatro|opera|cabaret|salle de (concert|spectacle)s?|music-hall|cirque|philharmonie|auditorium)\b/],
 quartiers:['Quartiers et places','quartier OR place OR esplanade OR promenade OR "vieille ville"',/\b(quartiers?|places?|esplanade|promenade|vieille ville|centre historique|quais?)\b/]};
const NOT_LIKE=/\b(station|gare|metro|aeroport|accident|attentats?|bataille|capitale|pays|communes?|municipalite|ville|district|freguesia|borough|ecole|universite|entreprise|societe|association|ministere|ambassade|club|equipe|film|roman|serie|evenement|festival|exposition|ligne|prison|hopital|journal|personnalite|architecte|peintre|voie|incendie|etablissement|archidiocese|diocese|paroisse|voirie|projet|stade|traite)\b/,GONE=/\b(detruite?s?|disparue?s?|demolie?s?|ferme[es]? en|jusqu'en)\b/;
const likesOf=()=>(T.likes||[]).filter(k=>LIKES[k]);
/* le nom compte d'abord, puis le début de la description */
const fitsLike=(k,title,desc)=>{const t=norm(title),d=norm(desc),s=d.slice(0,60);return!NOT_LIKE.test(d.slice(0,24))&&!GONE.test(d)&&!/\((metro|gare|film|station)|^(accident|gare|station|metro|liste|incendie|attentat)|exposition universelle/.test(t)&&(LIKES[k][2].test(t)||LIKES[k][2].test(s))};
async function sightsFor(p,k){
 const key=(+p.lat).toFixed(2)+','+(+p.lng).toFixed(2)+','+k,kept=ls.get('idees',{}),old=kept[key];if(old?.at>Date.now()-30*864e5)return old.l;
 const ask=r=>calm(`https://fr.wikipedia.org/w/api.php?origin=*&format=json&action=query&generator=search&gsrnamespace=0&gsrlimit=50&gsrsearch=${encodeURIComponent(`nearcoord:${r}km,${(+p.lat).toFixed(4)},${(+p.lng).toFixed(4)} (${LIKES[k][1]})`)}&prop=description%7Cpageimages%7Ccoordinates&piprop=thumbnail&pithumbsize=640&pilimit=50&colimit=50`)
  .then(j=>{if(j.error)throw Error(j.error.code);return j}).then(j=>Object.values(j.query?.pages||{}).sort((a,b)=>a.index-b.index).filter(x=>x.coordinates?.[0]&&fitsLike(k,x.title,x.description)).map(x=>({n:x.title.replace(/ \([^)]*\)$/,''),t:x.title,d:x.description?cap(x.description.slice(0,160)):'',lat:+x.coordinates[0].lat.toFixed(5),lng:+x.coordinates[0].lon.toFixed(5),u:x.thumbnail?.source,k})));
 let l;try{l=await ask(6);if(l.length<5)l=l.concat(await ask(20).catch(()=>[]))}catch(e){if(old)return old.l;throw e}
 /* à pertinence proche, un lieu avec photo passe devant */
 l=l.filter((x,i)=>l.findIndex(y=>y.t===x.t)===i).map((x,i)=>[i+(x.u?0:8),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]).slice(0,20);
 const now_=ls.get('idees',{});if(l.length)quiet('idees',Object.fromEntries([[key,{at:Date.now(),l}],...Object.entries(now_).filter(x=>x[0]!==key)].slice(0,24)));return l;
}
/* un lieu de chaque thème à tour de rôle, sans doublon ; un thème en panne n'arrête pas les autres */
async function themed(p,ks,alive){
 const l=[];let err=null;for(const k of ks){if(!alive())return[];try{l.push(await sightsFor(p,k))}catch(e){err=e}}
 if(err&&!l.length)throw err;const out=[];for(let i=0;l.some(x=>x[i]);i++)for(const x of l)if(x[i]&&!out.some(y=>y.t===x[i].t))out.push(x[i]);return out.slice(0,60);
}
const likeChips=()=>{const on=likesOf(),all=Object.keys(LIKES);return`<div class="likes" role="group" aria-label="Thèmes">${[...all.filter(k=>on.includes(k)),...all.filter(k=>!on.includes(k))].map(k=>`<button class="chip small ${on.includes(k)?'on':''}" data-a="like" data-v="${k}" aria-pressed="${on.includes(k)}">${LIKES[k][0]}</button>`).join('')}</div>`};
const likeField=()=>({html:`<div class="field"><span>Qu’est-ce qui te plaît ? (facultatif)</span><div class="chips" role="group" aria-label="Qu’est-ce qui te plaît ?">${Object.entries(LIKES).map(([k,x])=>`<label><input type="checkbox" name="likes" value="${k}"><span>${x[0]}</span></label>`).join('')}</div></div>`});
let ideas=null;
const ideaStep=x=>({cat:/\b(musees?|museum|galerie|gallery|pinacotheque)\b/.test(norm(x.n+' '+x.d.slice(0,45)))?'Musée':x.k==='activites'?'Activité':'Visite',time:'',name:x.n,lat:x.lat,lng:x.lng,...(x.d?{desc:x.d}:{}),...(x.u?{photo:{u:x.u,by:'Wikipédia',l:wikiPage(x)}}:{})});
const wikiPage=x=>'https://fr.wikipedia.org/wiki/'+encodeURIComponent(x.t.replace(/ /g,'_'));
/* même lieu : même nom, ou même endroit */
const sameSpot=(x,s)=>norm(s.name)===norm(x.n)||placed(s)&&km(s,x)<.04;
function ideaTools(x,i){
 const day=T.days.find(d=>d.steps.some(s=>sameSpot(x,s))),wish=wishes().some(w=>sameSpot(x,w));
 return day?`<p class="planned">${ic('check',18)} Prévu ${fr(day.date)}</p>`:`<button class="add" data-a="ideaadd" data-v="${i}">${ic('more',18)} Ajouter</button><button data-a="ideakeep" data-v="${i}">${wish?'Gardé':'Garder'}</button>`;
}
const ideaBox=(d=curDay())=>{const b=baseOf(d);return b||T.country||placed(T)?`<button class="wide ideas" data-a="${b||!T.country?'ideas':'daycity'}">${ic('site',20)} ${b||!T.country?`Idées de visite${b?` : ${esc(b.name)}`:''}`:'Choisir une ville'}</button>`:''};
const ideaActions={
 like:(b,v)=>{const l=likesOf(),on=!l.includes(v),x=S.querySelector('.likes').scrollLeft;T.likes=on?[...l,v]:l.filter(k=>k!==v);save();ideaActions.ideas('like');const e=S.querySelector('.likes');if(!on)e.scrollLeft=x;S.querySelector(`[data-v="${v}"]`)?.focus({preventScroll:true})},
 ideas:async b=>{
  const d=curDay(),town=baseOf(d)?.name,me=ideas={d,trip:T,l:[]},alive=()=>ideas===me&&S.open&&T===me.trip,put=h=>{const b=$('#ideas');if(b)b.innerHTML=h};
  S.innerHTML=`<h2 tabindex="-1" autofocus>Idées de visite${town?` : ${esc(town)}`:''}</h2><p>«\u00a0Ajouter\u00a0» met le lieu au ${fr(d.date)}. «\u00a0Garder\u00a0» le met dans tes envies.</p>${likeChips()}<div id="ideas" role="status">${waitM('Recherche…')}</div><button class="ghost" data-a="close">Fermer</button>`;if(!S.open)S.showModal();if(b!=='like')S.scrollTop=0;
  try{
   const known=placed(baseOf(d)||T),p=await pointOf(d);if(!alive())return;if(!p)return put('<p>Ville introuvable. Vérifie son nom dans « Gérer ce voyage ».</p>');if(!known)save();
   const ks=likesOf(),l=ks.length?await themed(p,ks,alive):await sights(p);if(!alive())return;me.l=l;
   put(l.length?l.map((x,i)=>`<div class="found">${x.u?`<div class="shots"><figure><img alt="Photo de ${esc(x.n)}" loading="lazy" src="${esc(x.u)}"></figure></div>`:''}<div><b>${esc(x.n)}</b>${x.k&&ks.length>1?`<small>${LIKES[x.k][0]}</small>`:''}${x.d?`<p class="about">${esc(x.d)}</p>`:''}</div><div class="row"><span class="row" data-idea="${i}">${ideaTools(x,i)}</span><a class="btn" target="_blank" rel="noopener" href="${esc(wikiPage(x))}">En savoir plus</a></div></div>`).join('')+`<p><small>Textes et photos : Wikipédia (CC BY-SA). ${ks.length?'Touche un thème pour l’ajouter ou l’enlever.':'Les lieux les plus cités viennent en premier. Choisis un thème pour affiner.'}</small></p>`:ks.length?'<p>Rien trouvé ici pour ces thèmes. Essaie un autre thème.</p>':'<p>Aucune idée trouvée ici. « Ajouter » permet de chercher un lieu par son nom.</p>');
   document.querySelectorAll('#ideas img').forEach(i=>i.onerror=()=>i.closest('.shots').remove());
  }catch(e){console.warn('idées',e);if(alive())put('<p>Les idées sont indisponibles pour le moment. Réessaie dans une minute.</p><button data-a="ideas">Réessayer</button>')}
 },
 ideaadd:(b,v)=>{const x=ideas.l[+v];insert(ideas.d.steps,ideaStep(x));T.wishes=wishes().filter(w=>!sameSpot(x,w));ideaDone(v)},
 ideakeep:(b,v)=>{const x=ideas.l[+v],l=wishes();T.wishes=l.some(w=>sameSpot(x,w))?l.filter(w=>!sameSpot(x,w)):[...l,wishFields(ideaStep(x))];ideaDone(v)}
};
function ideaDone(v){ideas.changed=true;save();const e=S.querySelector(`[data-idea="${v}"]`);e.innerHTML=ideaTools(ideas.l[+v],+v);e.querySelector('button,p')?.focus?.()}
S.addEventListener('close',()=>{if(ideas?.changed&&T){ideas.changed=false;render()}});

/* ---- recommandations dans « Ajouter une étape » : selon les thèmes du voyage, celles proches de la journée choisie d'abord ---- */
let recoRun=0;
async function recos(){
 const box=$('#recos'),F=S.querySelector('form'),nm=F?.elements.name,geo=S.geo,me=++recoRun,trip=T;if(!box||!nm)return;
 const day=()=>T.days.find(x=>fr(x.date)===S.querySelector('[name=day]:checked')?.value),alive=()=>me===recoRun&&box.isConnected&&S.open&&T===trip;
 if(!box.dataset.on){box.dataset.on=1;F.addEventListener('change',e=>{if(e.target.name==='day')recos()});nm.addEventListener('input',()=>{/* un autre lieu est écrit : l'endroit de la recommandation ne vaut plus */const old=geo.idea;if(old&&norm(nm.value).includes(norm(old.n)))return;if(old){delete geo.idea;delete geo.address;$('#pick').hidden=true}box.hidden=nm.value.trim()!=='';box.querySelectorAll('[aria-pressed=true]').forEach(b=>b.setAttribute('aria-pressed',false))})}
 const d=day()||S.current.d,base=baseOf(d);if(!base&&(T.country||!placed(T))){box.innerHTML='';return}
 let l;try{const known=placed(base||T),p=await pointOf(d);if(!p||!alive())return;if(!known)save();const ks=likesOf();l=ks.length?await themed(p,ks,alive):await sights(p)}catch{if(alive())box.innerHTML='';return}
 if(!alive())return;
 const near=x=>{const s=d.steps.filter(s=>placed(s)&&typeOf(s)!=='move').map(s=>({s,k:km(s,x)})).sort((a,b)=>a.k-b.k)[0];return s&&s.k<1.2?s:null};
 l=l.filter(x=>!T.days.some(y=>y.steps.some(s=>sameSpot(x,s)))).map((x,i)=>({x,i,n:near(x)})).sort((a,b)=>!a.n-!b.n||(a.n&&b.n?a.n.k-b.n.k:0)||a.i-b.i).slice(0,12);
 const town=base?.name||T.city||'';if(!l.length){box.innerHTML='';return}
 box.innerHTML=`<div class="field"><span>Recommandations${town?` : ${esc(town)}`:''}</span><div class="recos">${l.map(({x,n},i)=>`<button type="button" data-reco="${i}" aria-pressed="false"><span class="thumb ${typeOf(ideaStep(x))}" ${x.u?`data-p="${esc(x.u)}"`:''}>${ic(TYPES[typeOf(ideaStep(x))][2])}</span><b>${esc(x.n)}</b><small>${n?`Près de «\u00a0${esc(n.s.name)}\u00a0»`:x.k?LIKES[x.k][0]:esc(x.d||'')}</small></button>`).join('')}<button type="button" class="allreco" data-a="ideas"><span class="thumb">${ic('next',24)}</span><b>Tout voir</b><small>Et choisir des thèmes</small></button></div></div>`;
 box.hidden=nm.value.trim()!=='';photos();
 box.querySelectorAll('[data-reco]').forEach(b=>b.onclick=()=>{const x=l[+b.dataset.reco].x;delete geo.idea;const c=F.querySelector('[name=cat]').closest('.field');nm.value=x.n;
  box.hidden=false;geo.address={lat:x.lat,lng:x.lng};geo.idea=x;F.elements.address.value='';box.querySelectorAll('[data-reco]').forEach(y=>y.setAttribute('aria-pressed',y===b));
  if(!c.dataset.mine){const r=c.querySelector(`[value="${ideaStep(x).cat}"]`);if(r)r.checked=true}F.dispatchEvent(new Event('input'));pickMap(S.current.d,{name:x.n,...geo.address})});
}
