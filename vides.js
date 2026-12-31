/* Écrans sans contenu : premier voyage, journée libre, dépenses, envies, tout est prêt. Le tracé du M s'y dessine une fois. */
const drawnAt={};
/* un écran redessiné en cours de route reprend l'animation là où elle en était */
const drawAge=k=>`--age:${Math.round(performance.now()-(drawnAt[k]??=performance.now()))}ms`;
const drawAgain=k=>{delete drawnAt[k]};
const osmBy='<small>© <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">OpenStreetMap</a></small>';
const dot_=(x,y,r=9)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="var(--ink)" stroke-width="${r-1}"/><circle cx="${x}" cy="${y}" r="${r/2}" fill="var(--panel)"/>`;
const from_=(x,y)=>`<circle cx="${x}" cy="${y}" r="11" fill="var(--panel)" stroke="var(--out)" stroke-width="7"/>`;
const streets=(k,h,html)=>`<div class="rues_" style="${drawAge(k)}"><svg viewBox="0 0 350 ${h}" aria-hidden="true">${html}</svg>${osmBy}</div>`;
/* premier voyage : le M s'arrête en route */
const firstArt=()=>streets('home',240,`<path d="M212 104 262 52V166" stroke="var(--ink)" stroke-width="5" stroke-dasharray="1 12"/><path class="trait_" pathLength="1" d="M92 172V52L177 142 212 104" stroke="var(--out)" stroke-width="9"/>${from_(92,172)}<g class="bout_"><circle cx="212" cy="104" r="21" fill="var(--out)" stroke="var(--panel)" stroke-width="4"/><path d="M212 95.500v17M203.500 104h17" stroke="#1b2a1c" stroke-width="3.500"/></g>${dot_(262,176)}`)+'<p>Choisis une ville et des dates. Le tracé se dessine à mesure que tu ajoutes des lieux.</p>';
/* tout est prêt : le M va au bout, et se coche. Seulement avant le départ */
const allReady=()=>sim<T.days[0].date&&todos().length>0&&todos().every(x=>x.past||checks().includes(x.k));
const readyArt=()=>streets('pret',200,`<path class="trait_" pathLength="1" d="M96 150V50L175 118 254 50V134" stroke="var(--out)" stroke-width="9"/>${from_(96,156)}<g class="bout_"><circle cx="254" cy="152" r="25" fill="var(--ink)" stroke="var(--panel)" stroke-width="4"/><path d="m243 153 7.500 7.500L266 145" stroke="var(--on)" stroke-width="5"/></g>`);
const leaveIn=()=>{const n=Math.round((day_(T.days[0].date)-day_(sim))/864e5);return`Plus qu’à partir, ${n===1?'demain':`dans ${n} jours`}`};
/* la page « À préparer » seule à l'écran : le dessin arrive ou repart sans tout redessiner */
function paintReady(fresh){const e=$('#pret');if(!e)return;const on=allReady();if(on&&!e.firstChild||!on)e.innerHTML=on?readyArt():'';if(on&&fresh)scrollTo({top:0,behavior:lessMotion.matches?'instant':'smooth'})}
/* aucune dépense : un exemple */
const billsArt=()=>`<h2>Personne ne ${key_('eat','doit rien')}.</h2><p>Note qui a payé quoi. Mapstep calcule qui doit combien à qui.</p>
 <div class="exemple_" style="${drawAge('depenses')}"><small>Un exemple</small><div class="achat_"><span><b>Déjeuner</b><small>Léa a payé, pour vous deux</small></span><b>24 €</b></div>
 <div class="doit_"><span><i>T</i>Toi</span><svg viewBox="0 0 142 64" aria-hidden="true"><path class="trait_" pathLength="1" d="M8 32H128" stroke="var(--out)" stroke-width="8"/><path class="bout_" d="m114 18 14 14-14 14" stroke="var(--out)" stroke-width="8"/></svg><span><i>L</i>Léa</span></div><p>Tu dois ${key_('out','12 €')} à Léa</p></div>
 <button class="big" data-a="firstcost">Noter une dépense</button>`;
/* aucune envie : trois places à remplir, chacune ouvre la recherche sur son filtre */
const wishArt=()=>`<p>Les lieux qui te tentent, sans choisir de jour.</p><div class="places_" style="${drawAge('envies')}">${[['resto','Un restaurant','Celui qu’on t’a conseillé'],['musees','Un musée','S’il reste du temps'],['vues','Un point de vue','Pour finir la journée']].map(([k,t,s])=>`<button data-a="newwish" data-v="${k}"><svg class="bout_" viewBox="0 0 24 24" width="32" height="32" aria-hidden="true"><path d="M12 21s7-6.500 7-11.500a7 7 0 0 0-14 0C5 14.500 12 21 12 21z" stroke="var(--out-k)" stroke-width="1.700" stroke-dasharray="2.500 3.200"/></svg><span class="txt"><b>${t}</b><small>${s}</small></span>${ic('more',20)}</button>`).join('')}</div>`;
/* journée libre : là où elle commence, à l'hôtel s'il est connu, sinon au centre de la ville */
function startPoint(d){
 if(mapAll||d.steps.length||d.date<sim)return null;const n=T.days.indexOf(d),h=n>0?nightOf(n-1):null;if(h&&placed(h))return{lat:h.lat,lng:h.lng,bed:true};
 const b=baseOf(d);return b&&placed(b)?{lat:b.lat,lng:b.lng}:null;
}
/* un peu plus haut que les autres points : au-dessus des sources de la carte, avec la place du mot */
const startRoom=()=>{const r=room(),[x,y]=r.paddingBottomRight;return wideScreen.matches?r:{...r,paddingBottomRight:[x,y+44]}};
function startPin(d,to){
 const p=startPoint(d);if(!p)return;
 L.marker(at(p),{title:'Ajouter le premier step',zIndexOffset:500,icon:L.divIcon({className:'pinbox debut_',html:`<i></i><b${p.bed?` class="lit_">${ic('bed',17)}`:'>1'}</b><em>Ta journée commence ici</em>`,iconSize:[44,44],iconAnchor:[22,22]})}).on('click',()=>{if(!placing)addSheet(d)}).on('keypress',e=>{if(e.originalEvent.key==='Enter'&&!placing)addSheet(d)}).addTo(to);
}
