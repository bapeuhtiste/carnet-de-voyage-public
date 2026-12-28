/* Listes toutes prêtes pour « À préparer » : par type de voyage, ou reprises d'un autre voyage. Rien n'est ajouté sans être coché. */
const PACKS={
 'L’essentiel':['Papiers d’identité','Carte bancaire','Téléphone et chargeur','Batterie externe','Trousse de toilette','Médicaments personnels','Sous-vêtements et chaussettes','Pyjama','Gourde'],
 Ville:['Chaussures confortables','Petit sac à dos','Parapluie pliant','Veste légère','Écouteurs','Tenue pour une soirée'],
 Plage:['Maillot de bain','Serviette de plage','Crème solaire','Lunettes de soleil','Chapeau ou casquette','Sandales','Crème après-soleil','Sac étanche'],
 Randonnée:['Chaussures de marche','Veste imperméable','Polaire','Pansements pour ampoules','Lampe frontale','En-cas','Couteau de poche','Crème solaire'],
 Neige:['Veste et pantalon de ski','Gants','Bonnet','Masque de ski','Sous-vêtements chauds','Chaussettes de ski','Crème solaire','Baume à lèvres','Forfait de ski'],
 Enfants:['Doudou','Vêtements de rechange','Lingettes','Goûters','Jeux pour le trajet','Carnet de santé','Médicaments pour enfant','Poussette ou porte-bébé'],
 Avion:['Carte d’embarquement','Passeport ou carte d’identité','Liquides de 100 ml au plus, en cabine','Coussin de voyage','Bouchons d’oreilles','Étiquette de bagage'],
 Voiture:['Permis de conduire','Carte grise et assurance','Support de téléphone','Chargeur de voiture','Monnaie ou carte pour les péages','Gilet et triangle'],
 'Avant de partir':['Prévenir la banque','Vérifier l’assurance voyage','Télécharger les billets','Vider le réfrigérateur','Arroser les plantes','Couper l’eau et le chauffage','Confier un double des clés']
};
/* prises différentes des prises françaises */
const PLUGS={G:'GB IE MT CY HK SG MY AE',A:'US CA MX JP',J:'CH LI',I:'AU NZ CN AR'};
const plugType=()=>{const c=(T.cc||(curOf()==='GBP'?'GB':'')).toUpperCase();return c&&Object.keys(PLUGS).find(k=>PLUGS[k].split(' ').includes(c))};
let pack='';
function packs(){
 const p=plugType(),l=Object.entries(PACKS).map(([k,v])=>[k,k,k==='L’essentiel'&&p?[...v,`Adaptateur de prise (type ${p})`]:v]);
 const others=Object.entries(local()).filter(([k,t])=>k!==id&&Array.isArray(t.checklist)&&t.checklist.length).sort(([,a],[,b])=>b.days[0].date.localeCompare(a.days[0].date)).slice(0,5);
 return[...l,...others.map(([k,t])=>['voyage-'+k,t.name,t.checklist.filter(x=>typeof x==='string')])];
}
function packSheet(){
 const all=packs(),[key,,items]=all.find(x=>x[0]===pack)||all[0],have=T.checklist.map(norm),plug=/^adaptateur/,isIn=x=>have.includes(norm(x))||plug.test(norm(x))&&have.some(y=>plug.test(y)),todo=items.filter(x=>!isIn(x)),there=items.length-todo.length;
 S.innerHTML=`<form><h2 tabindex="-1" autofocus>Listes toutes prêtes</h2>${chips('pack',all.map(x=>[x[0],x[1]]),key)}<div class="packed">${todo.map((x,i)=>`<div class="check"><label><input type="checkbox" name="p${i}" checked><span>${esc(x)}</span></label></div>`).join('')||'<p>Tout est déjà dans ta liste.</p>'}</div>${there&&todo.length?`<small>${there>1?`${there} autres éléments sont`:'Un autre élément est'} déjà dans ta liste.</small>`:''}<div class="foot"><button class="big"></button></div><button type="button" class="ghost" data-a="close">Fermer</button></form>`;
 const f=S.querySelector('form'),b=f.querySelector('.big'),on=()=>todo.filter((x,i)=>f.elements['p'+i].checked),label=()=>{const n=on().length;b.disabled=!n;b.textContent=n?`Ajouter ${n} élément${n>1?'s':''}`:'Ajouter'};label();
 f.addEventListener('change',e=>{if(e.target.name!=='pack')return label();pack=e.target.value;packSheet();S.querySelector('[name=pack]:checked')?.focus({preventScroll:true})});
 f.onsubmit=e=>{e.preventDefault();const l=on(),before=[...T.checklist];if(!l.length)return;T.checklist.push(...l);S.close();save();render();toast(l.length>1?`${l.length} éléments ajoutés.`:`« ${l[0]} » ajouté.`,()=>{T.checklist=T.checklist.filter(x=>before.includes(x)||!l.includes(x));save();render()})};
 if(!S.open){S.showModal();S.scrollTop=0}
}
toolActions.packs=()=>{pack='';packSheet()};
