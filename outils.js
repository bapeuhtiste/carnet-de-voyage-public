/* Onglet Outils : dépenses partagées, liste à préparer et convertisseur.
   T.people=[{uid,name}] ; T.costs=[{uid,at,kind?,what,date,by,sum:{n,cur,rate,eur},split:{mode,parts:{uid:poids}}}].
   Les montants sont des entiers (centimes). Les comptes se font en euros, au taux gardé avec chaque dépense.
   Un remboursement est une dépense payée par l'un pour l'autre seul : le même calcul sert pour tout. */
const folk=()=>(Array.isArray(T.people)?T.people:[]).filter(p=>p?.uid&&p.name);
const goodSum=s=>s&&Number.isSafeInteger(s.n)&&Number.isSafeInteger(s.eur)&&s.eur>=0&&/^[A-Z]{3}$/.test(s.cur);
const goodParts=p=>p&&Object.keys(p).length&&Object.values(p).every(w=>Number.isSafeInteger(w)&&w>0);
const bills=()=>(Array.isArray(T.costs)?T.costs:[]).filter(c=>c?.uid&&c.by&&goodSum(c.sum)&&goodParts(c.split?.parts)&&/^\d{4}-\d\d-\d\d$/.test(c.date)).sort((a,b)=>b.date.localeCompare(a.date)||(b.at||0)-(a.at||0)||(a.uid<b.uid?-1:1));
const whoIs=u=>folk().find(p=>p.uid===u)?.name||'Quelqu’un';
const myself=()=>{const l=folk(),u=ls.get('moi-'+id,T.sample?'p-toi':'');return l.find(p=>p.uid===u)||(myName()?l.find(p=>norm(p.name)===norm(myName())):undefined)};
const digits=cur=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:cur}).resolvedOptions().maximumFractionDigits;
const cash=(n,cur='EUR',o={})=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:cur,...o}).format(n/10**digits(cur)).replace('£GB','£');
/* « 1 234,50 », « 1234.5 » ; null si ce n'est pas un nombre */
function amount(text){let x=String(text??'').replace(/[\s\u00a0\u202f€£$]/g,'');if(/,.*\./.test(x))x=x.replace(/,/g,'');else if(/\..*,/.test(x))x=x.replace(/\./g,'');x=x.replace(',','.');return/^(\d+\.?\d*|\.\d+)$/.test(x)?+x:null}
/* partage un montant entier selon des poids : le total est toujours exact, et tous les appareils donnent les centimes restants aux mêmes personnes */
function shares(total,parts,seed=''){
 const l=Object.keys(parts).sort(),W=l.reduce((n,k)=>n+BigInt(parts[k]),0n),turn=l.length?[...seed].reduce((n,c)=>n+c.charCodeAt(0),0)%l.length:0,out={},rest=[];let left=total;
 l.forEach((k,i)=>{const x=BigInt(total)*BigInt(parts[k]);out[k]=Number(x/W);left-=out[k];rest.push([x%W,(i-turn+l.length)%l.length,k])});
 rest.sort((a,b)=>a[0]===b[0]?a[1]-b[1]:a[0]>b[0]?-1:1);for(let i=0;i<left;i++)out[rest[i][2]]++;
 return out;
}
/* ce que le groupe doit à chacun (positif) ou ce que chacun doit (négatif) ; la somme fait zéro */
function balances(){
 const b=Object.fromEntries(folk().map(p=>[p.uid,0]));
 for(const c of bills()){b[c.by]=(b[c.by]||0)+c.sum.eur;for(const[k,x]of Object.entries(shares(c.sum.eur,c.split.parts,c.uid)))b[k]=(b[k]||0)-x}
 return b;
}
/* remboursements qui remettent tout le monde à zéro, en peu de virements */
function settle(b){
 const out=[],l=Object.entries(b).filter(x=>x[1]).map(([k,n])=>({k,n}));
 for(;;){l.sort((x,y)=>x.n-y.n||(x.k<y.k?-1:1));const a=l[0],z=l.at(-1);if(!a||a.n>=0||z.n<=0)return out;const n=Math.min(-a.n,z.n);out.push({from:a.k,to:z.k,n});a.n+=n;z.n-=n}
}

/* type de dépense : choisi, sinon deviné d'après le texte */
const SPEND={repas:['Repas','food'],logement:['Logement','bed'],transport:['Transports','tube'],visite:['Visites','ticket'],achat:['Courses et achats','bag'],autre:['Autres','coin']};
const KIND_WORDS=[
 ['transport',/\b(metro|bus|trains?|tram(way)?|taxis?|uber|bolt|vtc|avions?|vols?|billets? d.avion|navettes?|ferry|bateau bus|essence|carburant|parking|peages?|velos?|trottinettes?|location de voiture|voiture|oyster|tube|rer|tgv|eurostar|ouigo|flixbus|blablacar|aeroport|gare|transports?)\b/],
 ['achat',/\b(courses|supermarche|epicerie|tesco|sainsbury.?s|coop|lidl|aldi|carrefour|monoprix|souvenirs?|cadeaux?|shopping|pharmacie|vetements?|boutique|magasin|achats?|cartes? postales?|sim)\b/],
 ['repas',/\b(restaurants?|restos?|dejeuner|diner|petit.?dej(euner)?|brunch|repas|cafes?|the|bars?|pubs?|bieres?|vins?|verres?|aperos?|cocktails?|pizzas?|pizzeria|burgers?|sushis?|kebab|tacos|sandwich(es)?|glaces?|boulangerie|patisserie|gouter|snack|brasserie|bistrot?|mcdo|fish and chips|tapas|crepes?|pourboire)\b/],
 ['logement',/\b(hotels?|airbnb|booking|appart(ement)?|logement|auberge|hostel|gite|camping|chambres?|nuits?|nuitees?|location|taxe de sejour)\b/],
 ['visite',/\b(visites?|musees?|museum|entrees?|expo(sition)?s?|excursions?|croisiere|activites?|parcs?|zoo|aquarium|theatre|concerts?|cinema|spectacles?|match|guide|billets?|tickets?|tour|spa|plongee|ski|forfaits?)\b/]];
const guessKind=t=>{const x=norm(t).replace(/’/g,"'");return KIND_WORDS.find(k=>k[1].test(x))?.[0]||(INSIDE.test(x)||OUTSIDE.test(x)?'visite':'autre')};
const kindOf=c=>Object.hasOwn(SPEND,c.type)?c.type:guessKind(c.what);
const stepKind=s=>({Restaurant:'repas',Hôtel:'logement',Logement:'logement',Transport:'transport',Visite:'visite',Musée:'visite',Activité:'visite'})[s.cat];
function byKind(){
 const o={};for(const c of bills())if(c.kind!=='remb'){const k=kindOf(c);(o[k]??={k,n:0,l:[]}).n+=c.sum.eur;o[k].l.push(c)}
 return Object.values(o).sort((a,b)=>b.n-a.n||(a.k<b.k?-1:1));
}
const pct=(n,t)=>{const x=n/t*100;return x<1?'&lt; 1 %':`${Math.round(x)} %`};
function kindBox(){
 const l=byKind(),t=l.reduce((n,x)=>n+x.n,0);if(!l.length||!t)return'';
 return`<h2>Où part l’argent</h2><div class="kinds">${l.map(x=>`<button data-a="spendkind" data-v="${x.k}">${ic(SPEND[x.k][1],22)}<span><b>${SPEND[x.k][0]}</b><em>${cash(x.n)}</em><i><i style="width:${(x.n/l[0].n*100).toFixed(1)}%"></i></i><small>${pct(x.n,t)}</small></span></button>`).join('')}</div>`;
}
/* détail d'un type : ses dépenses, chacune modifiable */
function kindSheet(k){
 const x=byKind().find(y=>y.k===k);if(!x)return;const me=myself(),part=me?x.l.reduce((n,c)=>n+(shares(c.sum.eur,c.split.parts,c.uid)[me.uid]||0),0):0;
 S.innerHTML=`<h2 tabindex="-1" autofocus>${SPEND[k][0]}</h2><p>${cash(x.n)} au total${me&&folk().length>1?`, dont ${cash(part)} pour toi`:''}.</p>${x.l.map(c=>`<button class="info cost" data-a="cost" data-v="${esc(c.uid)}">${ic(SPEND[k][1])}<span><b>${esc(c.what||'Dépense')}</b><small>${fr(c.date,{weekday:'short',day:'numeric',month:'short'})}</small></span><em>${cash(c.sum.eur)}</em></button>`).join('')}<button class="ghost" data-a="close">Fermer</button>`;
 S.showModal();S.scrollTop=0;
}

/* ---- écran ---- */
/* tool vide : l'accueil des outils, avec un aperçu de chacun. Sur grand écran, l'aperçu reste à gauche. */
/* toolFrom : l'outil a été ouvert depuis l'onglet Voyage, le retour y ramène */
let tool='',toolFrom=false,convPick={};
/* la phrase du haut : ce que l'on doit, sinon ce qu'il reste à préparer */
function toolPhrase(){
 const me=myself(),left=todos().filter(x=>!x.past&&!checks().includes(x.k)).length;
 if(me&&folk().length>1&&bills().length){const pay=settle(balances()).filter(x=>x.from===me.uid||x.to===me.uid),n=balances()[me.uid],one=pay.length===1;
  if(n<0)return`Tu dois ${key_('out',cash(-n))}${one?` à ${esc(whoIs(pay[0].to))}`:''}.`;if(n>0)return`${one?`${esc(whoIs(pay[0].from))} te doit`:'On te doit'} ${key_('eat',cash(n))}.`;return`Les comptes ${key_('eat','sont bons')}.`}
 return left?`Encore ${key_('out',few(left,'une chose','choses'))} ${sim<T.days[0].date?'avant de partir':'à préparer'}.`:`${key_('eat','Tout est prêt')}.`;
}
function toolCards(){
 const l=folk(),total=bills().filter(c=>c.kind!=='remb').reduce((n,c)=>n+c.sum.eur,0),cur=convCur(),r=knownRate(cur),todo=todos().filter(x=>!x.past),done=checks(),left=todo.filter(x=>!done.includes(x.k)),on=wideScreen.matches?tool||'depenses':'';
 const card=(k,c,t,html)=>`<section class="card_ ${c}${k===on?' on':''}"><button data-a="tool" data-v="${k}" ${k===on?'aria-current="true"':''}><span class="txt"><b>${t}</b>${html}</span></button>`;
 return`${card('depenses','eat','Dépenses',l.length?`<strong>${cash(total)}</strong><small>${l.length>1?`à ${WORDS_[l.length]||l.length}`:'pour toi seul'}</small>`:'<small>Qui a payé quoi, et qui doit combien à qui</small>')}</section>
 ${card('convert','in','Convertisseur',r?`<strong>${cash(20*10**digits(cur),cur,{maximumFractionDigits:0})} <i>=</i> ${cash(Math.round(20*r*100),'EUR',20*r>=10?{maximumFractionDigits:0}:{})}</strong>`:`<small>${esc(cap(curName(cur)))} en euros</small>`)}</section>
 ${card('liste','sun','À préparer',`<small>${left.length?`Il reste ${few(left.length,'une chose','choses')} à faire`:allReady()?leaveIn():'Tout est prêt'}</small>`)}${left.slice(0,4).map(x=>checkBox(x,done)).join('')}</section>
 <section class="card_"><button data-a="xpall"><span class="txt"><b>Modèles</b><small>Des journées toutes faites, à voir sur la carte</small></span></button></section>`;
}
function renderTools(){
 const wide=wideScreen.matches,k=tool||(wide?'depenses':''),[html,side='']=k?({liste:listTool,convert:convTool}[k]||billTool)():[];
 V.innerHTML=`${sampleBar()}<div class="toolbox${k?' open':''}">${!k||wide?`<section class="hub"><small>Outils</small><h1>${toolPhrase()}</h1>${/prêt/.test(toolPhrase())&&allReady()?readyArt():''}${toolCards()}</section>`:''}${k?`<div class="tool"><section>${wide?'':`<button class="plain backto" data-a="${toolFrom?'tooltrip':'tool'}" data-v="">${ic('back',20)} ${toolFrom?'Voyage':'Outils'}</button>`}${html}</section>${side}</div>`:''}</div>`;
 if(k==='liste')count();if(k==='convert')converter(convCur());
}
const outToTrip=()=>{toolFrom=false;tool='';tab='voyage';render();scrollTo(0,0)};
function listTool(){
 const l=todos(),done=checks(),open=$('.gonelist')?.open,show_=l=>l.map(x=>checkBox(x,done,true)).join(''),book=l.filter(x=>x.i==null),next_=book.filter(x=>!x.past),past=book.filter(x=>x.past);
 return[`${wideScreen.matches?'':`<div id="pret">${allReady()?readyArt():''}</div>`}<div id="prep"><h2>À préparer <small id="done"></small></h2>${show_(l.filter(x=>x.i!=null))}<button class="wide" data-a="item">${ic('more',20)} Ajouter à la liste</button><button class="wide" data-a="packs">${ic('check',20)} Listes toutes prêtes</button></div>`,
 book.length?`<section class="ledger"><h2>Réservations</h2>${show_(next_)||'<p class="sub">Plus rien à réserver.</p>'}${past.length?`<details class="more gonelist" ${open?'open':''}><summary>Jours passés</summary>${show_(past)}</details>`:''}</section>`:''];
}
/* monnaie du convertisseur : celle choisie, sinon celle du voyage ou de la dernière dépense */
const convCur=()=>convPick[id]||(curOf()!=='EUR'?curOf():bills().find(c=>c.sum.cur!=='EUR')?.sum.cur||'USD');
const curOptions=(on,all)=>[...new Set(all)].filter(x=>/^[A-Z]{3}$/.test(x)).map(x=>`<option value="${x}" ${x===on?'selected':''}>${x}, ${esc(curName(x))}</option>`).join('');
function convTool(){
 const cur=convCur();
 return[`<div class="conv"><h2>Convertisseur</h2><label class="field"><span>Monnaie</span><select id="convcur">${curOptions(cur,[cur,curOf(),...CURS].filter(x=>x!=='EUR'))}</select></label><div class="two"><label class="field"><span>${esc(cur)}</span><input id="g" inputmode="decimal" value="10"></label><label class="field"><span>EUR</span><input id="e" inputmode="decimal"></label></div><div class="row">${[5,10,20,50].map(x=>`<button data-a="amt" data-v="${x}">${x}</button>`).join('')}<button data-a="rate">Changer le taux</button></div><small id="info"></small></div>`];
}
document.addEventListener('change',e=>{if(e.target.id==='convcur'&&T){convPick[id]=e.target.value;render()}});
/* taux du jour en euros {rate,date}, gardé une heure ; deux adresses du même service, la seconde en secours */
const dayRates={};
function dayRate(cur){
 const old=dayRates[cur];if(old&&Date.now()-old.at<36e5)return old.p;
 const c=encodeURIComponent(cur),get=u=>{const a=new AbortController(),t=setTimeout(()=>a.abort(),6000);return fetch(u,{signal:a.signal}).then(x=>{if(!x.ok)throw Error(x.status);return x.json()}).finally(()=>clearTimeout(t))},ok=(rate,date)=>{if(!(rate>0)||!Number.isFinite(rate)||!/^\d{4}-\d\d-\d\d$/.test(date))throw Error('taux');ls.set('rate-'+cur,rate);return{rate,date}};
 const p=get(`https://api.frankfurter.dev/v2/rate/${c}/EUR`).then(j=>ok(j.rate,j.date)).catch(()=>get(`https://api.frankfurter.app/latest?from=${c}&to=EUR`).then(j=>ok(j.rates?.EUR,j.date)));
 dayRates[cur]={at:Date.now(),p};p.catch(()=>{delete dayRates[cur]});return p;
}
function converter(cur){
 const G=$('#g'),E=$('#e'),num=x=>amount(x.value)||0;let r=knownRate(cur);
 const ge=()=>E.value=r?(num(G)*r).toFixed(2).replace('.',','):'',info=t=>$('#info')&&($('#info').textContent=r?`1 ${cur} = ${String(+(+r).toPrecision(4)).replace('.',',')} € (${t})`:'Taux inconnu, à saisir.');
 G.oninput=V.ge=ge;E.oninput=()=>G.value=r?(num(E)/r).toFixed(2).replace('.',','):'';ge();info('taux enregistré, à vérifier');
 dayRate(cur).then(x=>{if($('#g')!==G)return;r=x.rate;if(document.activeElement===E)E.oninput();else ge();info('mis à jour le '+fr(x.date,{day:'numeric',month:'long'}))}).catch(()=>{});
}
const payLines=(pay,me)=>pay.map(x=>`<div class="hint"><span><b>${x.from===me?.uid?'Tu dois':esc(whoIs(x.from))+(x.to===me?.uid?' te doit':' doit')} ${cash(x.n)}${x.to===me?.uid?'':` à ${esc(whoIs(x.to))}`}</b></span><button data-a="paid" data-v="${esc([x.from,x.to,x.n].join('|'))}">C’est remboursé</button></div>`).join('');
/* rappel des comptes une fois le voyage terminé */
function lastBills(){
 const me=myself();if(folk().length<2||!bills().length)return'';const pay=settle(balances()),mine=me?pay.filter(x=>x.from===me.uid||x.to===me.uid):pay;
 return`<h2>Les comptes</h2>${mine.length?payLines(mine,me):`<p>${me&&pay.length?'Tu es à l’équilibre.':'Tout le monde est à l’équilibre.'}</p>`}<button class="plain" data-a="tobills">Voir les dépenses ${ic('next',18)}</button>`;
}
/* récapitulatif en texte, pour un message */
function recapText(){
 const all=bills().filter(c=>c.kind!=='remb'),pay=settle(balances());
 return[`${T.name} : ${cash(all.reduce((n,c)=>n+c.sum.eur,0))} dépensés`,...(pay.length?pay.map(x=>`${whoIs(x.from)} doit ${cash(x.n)} à ${whoIs(x.to)}`):['Tout le monde est à l’équilibre.'])].join('\n');
}
function billTool(){
 const l=folk(),all=bills(),me=myself(),b=balances(),pay=settle(b),spent=all.filter(c=>c.kind!=='remb'),total=spent.reduce((n,c)=>n+c.sum.eur,0);
 const mine=me?b[me.uid]:0,part=me?spent.reduce((n,c)=>n+(shares(c.sum.eur,c.split.parts,c.uid)[me.uid]||0),0):0;
 const you=p=>esc(p.name)+(p===me?' (toi)':''),named=u=>u===me?.uid?'toi':esc(whoIs(u));
 const forWho=c=>{const k=Object.keys(c.split.parts);return k.length===l.length&&l.length>1?'pour tous':'pour '+k.map(named).join(', ')};
 const line=c=>`<button class="info cost" data-a="cost" data-v="${esc(c.uid)}">${ic(c.kind==='remb'?'check':SPEND[kindOf(c)][1])}<span><b>${c.kind==='remb'?`${esc(whoIs(c.by))} a remboursé ${esc(whoIs(Object.keys(c.split.parts)[0]))}`:esc(c.what||'Dépense')}</b>${c.kind==='remb'?'':`<small>Payé par ${named(c.by)}, ${forWho(c)}</small>`}</span><em>${cash(c.sum.eur)}${c.sum.cur==='EUR'?'':`<small>${cash(c.sum.n,c.sum.cur)}</small>`}</em></button>`;
 const dates=[...new Set(all.map(c=>c.date))];
 const status=l.length<2?'':!me?`<p>Qui es-tu ?</p><div class="row">${l.map(p=>`<button class="chip" data-a="whoami" data-v="${esc(p.uid)}">${esc(p.name)}</button>`).join('')}<button class="chip" data-a="newme">Quelqu’un d’autre</button></div>`:!all.length?'':`<p class="owed ${mine>0?'plus':mine<0?'minus':''}">${mine>0?`On te doit <b>${cash(mine)}</b>`:mine<0?`Tu dois <b>${cash(-mine)}</b>`:'<b>Tu es à l’équilibre</b>'}</p>`;
 return[`${l.length?`<h2>Dépenses</h2>${status}
  ${total?`<p class="sub">${cash(total)} dépensés au total${me&&l.length>1?`, dont ${cash(part)} pour toi`:''}</p>`:''}
  <button class="big" data-a="costnew">${ic('more',20)} Ajouter une dépense</button>
  ${l.length>1&&all.length?`<h3>Qui doit combien à qui</h3>${pay.length?payLines(pay,me):'<p>Tout le monde est à l’équilibre.</p>'}
  <h3>Équilibre de chacun</h3><dl class="balance">${l.map(p=>`<div><dt>${you(p)}</dt><dd class="${b[p.uid]>0?'plus':b[p.uid]<0?'minus':''}">${cash(b[p.uid],'EUR',{signDisplay:'exceptZero'})}</dd></div>`).join('')}</dl><button class="plain" data-a="repay">${ic('more',18)} Noter un autre remboursement</button><button class="wide" data-a="recap">${ic('people',20)} Envoyer le récapitulatif</button>`:''}
  ${lineBtn('folk','people','Participants',l.map(you).join(', '))}
  ${SYNC&&!shared(id)&&l.length>1?lineBtn('group','people','Noter à plusieurs','Invite les membres : chacun ajoute ses dépenses depuis son téléphone.'):''}`
  :billsArt()}`,
 l.length?`<section class="ledger">${kindBox()}<h2>Toutes les dépenses</h2>${dates.map(d=>`<h3>${cap(fr(d))}</h3>${all.filter(c=>c.date===d).map(line).join('')}`).join('')||'<p class="sub">Rien pour l’instant.</p>'}</section>`:''];
}

/* ---- participants ---- */
const lines=x=>String(x||'').split(/[\n,;]+/).map(s=>s.trim().slice(0,30)).filter(Boolean);
/* le même prénom ajouté sur deux appareils donne la même personne */
function addPerson(name){const same_=folk().find(p=>norm(p.name)===norm(name));if(same_)return same_;let u='p-'+norm(name).replace(/[^\p{L}\p{N}]+/gu,'-');if((T.people||[]).some(p=>p.uid===u))u+='-'+hex(3);const p={uid:u,name};(T.people??=[]).push(p);return p}
function folkForm(then){
 const first=!folk().length;
 form(first?'Qui participe ?':'Ajouter des participants',[...(first?[['name','Ton prénom',myName()]]:[]),['others',first?'Les autres, un prénom par ligne':'Un prénom par ligne','','area'],...(first?[]:[{html:'<p><small>Les dépenses déjà notées ne changent pas.</small></p>'}])],v=>{
  if(first&&!v.name.trim())return;
  if(first){const p=addPerson(v.name.trim().slice(0,30));ls.set('moi-'+id,p.uid);if(!myName())setName(p.name)}
  lines(v.others).forEach(addPerson);save();render();then&&setTimeout(then)},'',first?'Continuer':'Ajouter');
}
function folkSheet(){
 const me=myself();
 S.innerHTML=`<h2 tabindex="-1" autofocus>Participants</h2>${folk().map(p=>lineBtn('person','people',esc(p.name),p===me?'C’est toi':'',esc(p.uid))).join('')}<button class="wide" data-a="addfolk">${ic('more',20)} Ajouter</button><button class="ghost" data-a="close">Fermer</button>`;
 if(!S.open)S.showModal();
}
const usedIn=u=>(T.costs||[]).some(c=>c.by===u||c.split?.parts&&u in c.split.parts);
function personForm(u){
 const p=folk().find(x=>x.uid===u);if(!p)return;S.close();
 form('Participant',[['name','Prénom',p.name],{html:`<label class="check"><input type="checkbox" name="me" ${p===myself()?'checked':''}><span>C’est moi</span></label>`}],v=>{
  const n=v.name.trim().slice(0,30);if(folk().some(x=>x!==p&&norm(x.name)===norm(n)))return toast(`« ${n} » participe déjà.`);
  if(v.me)ls.set('moi-'+id,u);else if(ls.get('moi-'+id,'')===u)ls.set('moi-'+id,'');
  if(n&&n!==p.name){p.name=n;save()}render()},usedIn(u)?'<p><small>Présent dans des dépenses : retrait impossible.</small></p>':`<button type="button" class="ghost danger" data-a="delperson" data-v="${esc(u)}">Retirer</button>`);
}

/* ---- saisie ---- */
const CURS=[...new Set(['EUR',...Object.values(MONEY)])];
const curName=c=>{try{return new Intl.DisplayNames('fr',{type:'currency'}).of(c)}catch{return c}};
const knownRate=c=>c==='EUR'?1:ls.get('rate-'+c,0)||(c===curOf()&&T.rate)||0;
const putBill=c=>{const l=T.costs??=[],i=l.findIndex(x=>x.uid===c.uid);if(i<0)l.push(c);else l[i]=c;save();render()};
const wrong=t=>{const e=$('#costerr');e.textContent=t;e.hidden=false;e.scrollIntoView({block:'center'})};
const errorLine={html:'<p class="warn" id="costerr" role="alert" hidden></p>'},dropBtn=c=>c?`<button type="button" class="ghost danger" data-a="delcost" data-v="${esc(c.uid)}">Supprimer</button>`:'';
const plainNumber=(n,cur)=>(n/10**digits(cur)).toFixed(digits(cur)).replace('.',',').replace(/,0+$/,'');
/* « near » : étape du programme d'où vient la dépense */
function costForm(c,near){
 const l=folk(),last=bills().find(x=>x.kind!=='remb'),cur0=c?.sum.cur||last?.sum.cur||(CURS.includes(curOf())?curOf():'EUR'),mode0=c?.split.mode||'egal',old=c?.split.parts,opts=curOptions(cur0,['EUR',curOf(),cur0,...CURS]);
 const val=p=>!old?mode0==='parts'?'1':'':!old[p.uid]?'':mode0==='parts'?String(old[p.uid]/100).replace('.',','):mode0==='montants'?plainNumber(old[p.uid],cur0):'';
 form(c?'Modifier la dépense':'Nouvelle dépense',[['name','Quoi ?',c?.what||near?.what,'text','Restaurant, taxi, courses…'],
  {html:`<div class="field"><span>Combien ?</span><div class="money"><input name="n" inputmode="decimal" autocomplete="off" required aria-label="Montant" placeholder="0" value="${c?plainNumber(c.sum.n,c.sum.cur):''}"><select name="cur" aria-label="Monnaie">${opts}</select></div><label class="rate" hidden><span></span><input name="rate" inputmode="decimal" autocomplete="off"><span>€</span></label><small id="ineur"></small></div>`},
  {html:`<div class="field"><span>Payé par</span>${chips('by',l.map(p=>[p.uid,p.name]),c?.by||myself()?.uid||l[0].uid)}</div>`},
  {html:`<div class="field"><span>Pour qui ?</span>${chips('mode',[['egal','À égalité'],['parts','En parts'],['montants','Montants']],mode0)}<div class="whos">${l.map((p,i)=>`<div><label><input type="checkbox" name="w${i}" ${!old||old[p.uid]?'checked':''}><span>${esc(p.name)}</span></label><input name="x${i}" inputmode="decimal" autocomplete="off" aria-label="${esc(p.name)}" placeholder="0" value="${val(p)}"><output></output></div>`).join('')}</div><small id="left"></small></div>`},
  {html:`<div class="field"><span>Type</span>${chips('type',Object.entries(SPEND).map(([k,x])=>[k,x[0]]),c?kindOf(c):near?.type||guessKind(near?.what))}</div>`},
  ['date','Date',c?.date||near?.date||today_(),'date'],errorLine],()=>{},dropBtn(c));
 let type=c?c.type:near?.type; /* absent : deviné à chaque affichage */
 const f=S.querySelector('form'),E=f.elements,rateBox=f.querySelector('.rate');let touched_=false,seen_=cur0;
 const mode=()=>f.querySelector('[name=mode]:checked').value,unit=x=>10**digits(x);
 function read(){
  const cur=E.cur.value,x=amount(E.n.value),n=x===null?0:Math.round(x*unit(cur)),rate=cur==='EUR'?1:amount(E.rate.value)||0,m=mode(),parts={};let bad=false;
  l.forEach((p,i)=>{if(m==='egal'){if(E['w'+i].checked)parts[p.uid]=1;return}const t=E['x'+i].value.trim(),y=t?amount(t):0;if(y===null)return bad=true;const w=Math.round(y*(m==='parts'?100:unit(cur)));if(w>0)parts[p.uid]=w});
  return{cur,n,rate,m,parts,bad,eur:cur==='EUR'?n:Math.round(n/unit(cur)*rate*100),given:Object.values(parts).reduce((a,b)=>a+b,0)};
 }
 function draw(){
  const r=read(),any=Object.keys(r.parts).length,s=any&&r.n?shares(r.n,r.parts,c?.uid):{};f.querySelector('.whos').dataset.mode=r.m;rateBox.hidden=r.cur==='EUR';rateBox.firstElementChild.textContent=`1 ${r.cur} =`;
  $('#ineur').textContent=r.cur==='EUR'||!r.n?'':r.rate?`Soit ${cash(r.eur)}`:'Indique le taux de change.';
  f.querySelectorAll('.whos>div').forEach((e,i)=>e.querySelector('output').textContent=r.m==='montants'?'':s[l[i].uid]?cash(s[l[i].uid],r.cur):'');
  const d=r.n-r.given;$('#left').textContent=r.m!=='montants'||!r.n?'':d>0?`Il reste ${cash(d,r.cur)} à répartir.`:d<0?`${cash(-d,r.cur)} de trop.`:'Le compte est bon.';
 }
 /* taux : celui de la dépense, sinon le dernier connu, puis celui du jour si le réseau répond */
 function rateFor(cur){
  const kept=c?.sum.cur===cur&&c.sum.rate,known=kept||knownRate(cur);touched_=false;E.rate.value=known?String(+(+known).toPrecision(6)).replace('.',','):'';if(kept||cur==='EUR')return;
  dayRate(cur).then(x=>{if(touched_||!f.isConnected||E.cur.value!==cur)return;E.rate.value=String(+x.rate.toPrecision(6)).replace('.',',');draw()}).catch(()=>{});
 }
 let was=mode0;
 f.addEventListener('input',e=>{
  if(e.target.name==='rate')touched_=true;
  if(e.target.name==='type')type=e.target.value;else if(e.target.name==='name'&&!type)f.querySelector(`[name=type][value=${guessKind(E.name.value)}]`).checked=true;
  if(E.cur.value!==seen_)rateFor(seen_=E.cur.value);
  if(mode()!==was){const on=l.map((p,i)=>was==='egal'?E['w'+i].checked:(amount(E['x'+i].value)||0)>0);was=mode();l.forEach((p,i)=>{E['w'+i].checked=on[i];E['x'+i].value=was==='parts'&&on[i]?'1':''})}
  $('#costerr').hidden=true;draw()});
 f.onsubmit=e=>{e.preventDefault();const r=read();
  if(!(r.n>0)||r.n>1e13)return wrong('Indique un montant, par exemple 12,50.');
  if(!r.rate)return wrong('Indique le taux de change.');
  if(!(r.eur>0)||r.eur>1e11)return wrong('Vérifie le montant et le taux de change.');
  if(r.bad)return wrong('Une des parts n’est pas un nombre.');
  if(!Object.keys(r.parts).length)return wrong('Choisis au moins une personne.');
  if(r.m==='montants'&&r.given!==r.n)return wrong($('#left').textContent);
  if(r.cur!=='EUR'&&touched_&&!knownRate(r.cur))ls.set('rate-'+r.cur,r.rate);
  S.close();putBill({...c,...(type?{type}:{}),uid:c?.uid||hex(6),at:c?.at||Date.now(),what:E.name.value.trim(),date:E.date.value||today_(),by:f.querySelector('[name=by]:checked').value,sum:{n:r.n,cur:r.cur,rate:r.rate,eur:r.eur},split:{mode:r.m,parts:r.parts}});toast(c?'Dépense modifiée.':'Dépense ajoutée.')};
 rateFor(cur0);draw();
}
const refund=(from,to,n,c)=>({...c,uid:c?.uid||hex(6),at:c?.at||Date.now(),kind:'remb',what:'',date:c?.date||today_(),by:from,sum:{n,cur:'EUR',rate:1,eur:n},split:{mode:'egal',parts:{[to]:1}}});
function repayForm(c){
 const l=folk().map(p=>[p.uid,p.name]),me=c?.by||myself()?.uid||l[0][0],to=c?Object.keys(c.split.parts)[0]:l.find(x=>x[0]!==me)?.[0];
 form(c?'Modifier le remboursement':'Nouveau remboursement',[{html:`<div class="field"><span>Qui rembourse ?</span>${chips('by',l,me)}</div><div class="field"><span>À qui ?</span>${chips('to',l,to)}</div>`},{html:`<div class="field"><span>Combien, en euros ?</span><input name="n" inputmode="decimal" autocomplete="off" required aria-label="Montant en euros" placeholder="0" value="${c?plainNumber(c.sum.eur,'EUR'):''}"></div>`},['date','Date',c?.date||today_(),'date'],errorLine],()=>{},dropBtn(c));
 const f=S.querySelector('form');f.onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(f)),n=Math.round((amount(v.n)||0)*100);
  if(!(n>0)||n>1e11)return wrong('Indique un montant, par exemple 12,50.');if(v.by===v.to)return wrong('Choisis deux personnes différentes.');
  S.close();putBill({...refund(v.by,v.to,n,c),date:v.date||today_()})};
}
/* retire une dépense, avec annulation */
function dropBill(u){const c=(T.costs||[]).find(x=>x.uid===u);if(!c)return;T.costs=T.costs.filter(x=>x!==c);save();render();toast(c.kind==='remb'?'Remboursement supprimé.':'Dépense supprimée.',()=>putBill(c))}
const toolActions={
 newme:()=>form('Ton prénom',[['name','Prénom',myself()?'':myName()]],v=>{const n=v.name.trim().slice(0,30);if(!n)return;const p=addPerson(n);ls.set('moi-'+id,p.uid);if(!myName())setName(n);save();render()},'','Rejoindre les comptes'),
 tooltrip:outToTrip,
 tobills:()=>{toolFrom=false;tab='outils';tool='depenses';render();scrollTo(0,0)},
 stepcost:()=>{const{s,d}=S.staying||{};if(!s)return;S.close();costForm(null,{what:s.name,type:stepKind(s),date:d.date<today_()?d.date:today_()})},
 recap:()=>{const text=recapText();if(navigator.share)navigator.share({text}).catch(()=>{});else navigator.clipboard.writeText(text).then(()=>toast('Récapitulatif copié.')).catch(()=>toast('Copie impossible sur cet appareil.'))},
 tool:(b,v)=>{toolFrom=false;tool=v;render();scrollTo(0,0)},
 costnew:()=>costForm(),spendkind:(b,v)=>kindSheet(v),cost:(b,v)=>{const c=bills().find(x=>x.uid===v);if(S.open)S.close();if(c)(c.kind==='remb'?repayForm:costForm)(c)},
 delcost:(b,v)=>{S.close();dropBill(v)},
 paid:(b,v)=>{const[from,to,n]=v.split('|'),c=refund(from,to,+n);putBill(c);if(!settle(balances()).length)party();toast(`Remboursement de ${cash(+n)} noté.`,()=>{T.costs=T.costs.filter(x=>x.uid!==c.uid);save();render()})},
 repay:()=>repayForm(),folk:folkSheet,addfolk:()=>{S.close();folkForm()},firstcost:()=>folkForm(()=>costForm()),person:(b,v)=>personForm(v),whoami:(b,v)=>{ls.set('moi-'+id,v);render()},
 delperson:(b,v)=>{S.close();if(usedIn(v))return;const p=T.people.find(x=>x.uid===v);T.people=T.people.filter(x=>x!==p);save();render();toast(`${p.name} ne participe plus.`,()=>{T.people.push(p);save();render()})}
};
