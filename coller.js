/* Coller une liste de lieux : le texte est découpé, chaque lieu est retrouvé, puis tout est montré avant d'être ajouté.
   Comprend puces, numéros, heures, jours (« Jour 2 », « samedi 15 »), rubriques (« Restos : »), notes, liens Google Maps et Plans, et les phrases d'un article. */
const LISTMAX=40,MEALS=/\b(restaurant|brasserie|bistrot?|petit[ .-]?dejeuner|dejeuner|diner|brunch|cafe|pub|trattoria|pizzeria|tapas)\b/,VERBS=/^(?:(?:petit[ -]d[ée]j(?:euner)?|d[ée]jeuner|d[îi]ner|brunch|go[ûu]ter|visite(?:r)?|voir|balade|promenade|shopping|passer|aller)(?=\s)(?:\s+(?:chez|à|au|aux|dans|sur|de|du|des|en|le|la|les)(?=\s)|\s+(?:à l|de l|d|l)['’])*\s*)(?=.)/i;
const HEADS=[['Restaurant',/^(restos?|restaurants?|(ou )?manger|a manger|food|eat|where to eat|bars?|cafes?|pubs?|brunchs?|petits? dej\w*|dejeuners?|diners?|bonnes adresses)$/],['Musée',/^(musees?|museums?|expos?|expositions?|galeries?)$/],['Supermarché',/^(epiceries?|supermarches?|superettes?|(les )?courses|supermarkets?|groceries)$/],['Pause',/^(parcs?|jardins?|parcs? et jardins?|nature|parks?|gardens?)$/],['',/^(a voir|a faire|visites?|a visiter|lieux|incontournables?|must see|to do|to see|things to do|places|envies?|ma liste|liste|monuments?|shopping|quartiers?|activites?|programme|itineraire)$/]];
const PARTS=[['Matin',/^(le )?(matin|matinee|morning)$/],['Midi',/^(a |le )?(midi|noon|lunch)$/],['Après-midi',/^(l['’ ]?)?(apres[- ]midi|aprem|afternoon)$/],['Soir',/^(le )?(soir|soiree|evening|tonight)$/]],partOf=t=>PARTS.find(x=>x[1].test(t))?.[0];
const MONTHS=['janvier','fevrier','mars','avril','mai','juin','juillet','aout','septembre','octobre','novembre','decembre'],WEEK=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
const NUMS=['','premier','deuxieme','troisieme','quatrieme','cinquieme','sixieme','septieme'];
/* « Jour 2 : Alfama » → {date, rest} ; null si la ligne n'annonce pas un jour du voyage */
function dayHead(text,days){
 const t=norm(text);let m,date=null;
 if(m=t.match(/^(?:jour|day|j|d)\s*\.?\s*(\d{1,2})(?!\d)/))date=days[m[1]-1]?.date;
 else if(m=t.match(/^(premier|deuxieme|troisieme|quatrieme|cinquieme|sixieme|septieme) jour/))date=days[NUMS.indexOf(m[1])-1]?.date;
 else if(m=t.match(/^(?:le )?(?:(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|lun|mar|mer|jeu|ven|sam|dim)\.? )?(\d{1,2})(?:er)? (janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre)\b/))date=days.find(d=>+d.date.slice(8)===+m[1]&&+d.date.slice(5,7)===MONTHS.indexOf(m[2])+1)?.date;
 else if(m=t.match(/^(\d{1,2})\/(\d{1,2})(?:\/\d{2,4})?(?!\d)/))date=days.find(d=>+d.date.slice(8)===+m[1]&&+d.date.slice(5,7)===+m[2])?.date;
 else if(m=t.match(/^(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)(?: (\d{1,2}))?(?=$|\s*[:,\-–(])/))date=days.find(d=>day_(d.date).getDay()===WEEK.indexOf(m[1])&&(!m[2]||+d.date.slice(8)===+m[2]))?.date;
 if(!m)return null;
 return{date:date||'',rest:text.slice(m[0].length).replace(/^\s*[:\-–—,.)]+\s*/,'').trim()};
}
/* nom et position écrits dans un lien long de Google Maps ou de Plans */
function fromLink(u){
 try{const x=new URL(u),q=x.searchParams,host=x.hostname;if(!/(^|\.)(google\.[a-z.]+|goo\.gl|apple\.com)$/.test(host))return{};
  if(host==='maps.app.goo.gl'||host==='goo.gl'||host==='maps.apple')return{short:true};
  const say=s=>s?.replace(/\+/g,' ').trim()||'',path=x.pathname.match(/\/maps\/(?:place|search)\/([^/@]+)/),pos=u.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/)||(q.get('ll')||q.get('coordinate')||'').match(/^(-?\d+\.?\d*),(-?\d+\.?\d*)$/);
  let name=path?say(decodeURIComponent(path[1])):say(q.get('name')||q.get('q')||q.get('query'));if(/^-?\d+\.\d+, ?-?\d+\.\d+$/.test(name))name='';name=name.split(',')[0].trim();
  return{name,...(pos&&Math.abs(+pos[1])<=90&&Math.abs(+pos[2])<=180?{lat:+pos[1],lng:+pos[2]}:{})}}catch{return{}}
}
/* noms propres d'une phrase : « On a adoré le Borough Market et la Tate Modern » */
const LINK_WORD="(?:de|du|des|d|la|le|les|l|of|the|and(?!\\s+the)|da|do|das|dos|di|del|della|al|y|von|der|den|am|&|sur|en|aux?)",WORD="(?:Sta?\\.|[A-ZÀ-ÖØ-Þ][\\p{L}\\d'’&-]*)";
const COMMON=new Set('je tu il elle on nous vous ils elles le la les l un une des du de ce cette ces cet mon ma mes ton ta tes son sa ses notre nos votre vos leur leurs et ou mais donc or ni car si quand puis ensuite enfin apres avant pendant pour par avec sans sous sur dans chez vers en au aux a y que qui quoi dont ou comme plus moins tres trop bien bon bonne super alors ici la-bas aussi meme tout toute tous toutes matin midi soir demain hier aujourd c d j n s t m qu lundi mardi mercredi jeudi vendredi samedi dimanche janvier fevrier mars avril mai juin juillet aout septembre octobre novembre decembre the we i you it this that then after before in at to for from with our my and or but there here day jour merci bonjour salut coucou attention conseil note prevoir compter reserver allez aller voir visiter faire manger petit-dejeuner dejeuner diner commencez commencer terminez finir continuez profitez direction depart retour arrivee metro bus tram train hotel unesco'.split(' '));
function properNames(text,skip=[]){
 const out=[],re=new RegExp(`${WORD}(?:\\s+(?:${LINK_WORD}['’]?\\s*){0,3}${WORD})*`,'gu');
 for(const m of text.matchAll(re)){
  let n=m[0].replace(/[.'’&-]+$/,'');const first=m.index===0||/[.!?…:]\s*$/.test(text.slice(0,m.index));
  const words=n.split(/\s+/);while(words.length&&COMMON.has(norm(words[0]).replace(/['’].*$/,''))&&(words.length===1||first||/^(le|la|les|l|je|on|nous|un|une|du|de|the)$/.test(norm(words[0]))))words.shift();
  while(words.length&&/^[a-zà-ÿ&]/.test(words[0]))words.shift();n=words.join(' ').replace(/^[LDld]['’](?=\p{Lu})/u,'');
  const two=n.split(' and ');if(two.length===2&&two.every(x=>/ /.test(x))){out.push(...two);continue}
  if(n.length<3||COMMON.has(norm(n))||skip.includes(norm(n))||first&&words.length===1)continue;out.push(n);
 }
 return out;
}
function readList(text,t=T){
 const out=[],skip=[t.city,t.country,t.name,...t.days.map(d=>d.city)].filter(Boolean).map(norm);let date='',cat='',when='',fresh=true,days=false,short=0,extra=0,last=null;
 const put=(name,o={})=>{
  name=name.replace(/^[\s"“”«»'‘*_~]+|[\s"“”«»'*_~,;.]+$/g,'').replace(/\s+/g,' ').trim();if(name.length<2||!/\p{L}/u.test(name))return null;name=name.slice(0,90);
  const old=out.find(x=>norm(x.name)===norm(name));if(old){if(o.lat!=null&&old.lat==null)Object.assign(old,{lat:o.lat,lng:o.lng});return old}
  if(out.length>=LISTMAX){extra++;return null}const x={name,date,cat:o.cat||cat,tip:'',...o,time:o.time||when},own=x.tip&&dayHead(x.tip,t.days);fresh=false;
  /* « Borough Market (samedi) », « Sky Garden (soir) » */
  if(own&&own.date&&!own.rest){x.date=own.date;x.tip='';days=true}else if(partOf(norm(x.tip))){x.time=o.time||partOf(norm(x.tip));x.tip=''}
  out.push(x);return x};
 const lines=String(text||'').slice(0,20000).replace(/\r/g,'').split('\n');
 for(let raw of lines){
  let s=raw.replace(/[\u200b-\u200f\ufeff]/g,'').trim();if(!s){last=null;if(!fresh)cat='';continue}
  const links=s.match(/https?:\/\/\S+/g)||[];s=s.replace(/https?:\/\/\S+/g,' ').replace(/\[([^\]]+)\]\(\s*\)/g,'$1').replace(/\*\*|__/g,'').trim();
  /* puces, cases, numéros, dièses et émojis en tête de ligne */
  s=s.replace(/^(?:[\s>#*•·●◦▪‣○✓✔☐☑□■→➜–—-]|\[[ xX]?\]|\p{Extended_Pictographic}|[\u{1F3FB}-\u{1F3FF}\u{1F1E6}-\u{1F1FF}\ufe0f\u200d\u20e3])+/u,'').trim();
  const head=dayHead(s.replace(/^\d{1,2}[.)]\s+/,''),t.days);
  if(head){days=true;date=head.date;cat=when='';last=null;s=head.rest;if(!s&&!links.length)continue}
  s=s.replace(/^\d{1,2}(?:[.)]|\s*[-–])\s+(?!\d)/,'');
  for(const u of links){const p=fromLink(u);if(p.name)s='',last=put(p.name,p);else if(p.short&&!s&&!last)short++}
  if(!s)continue;
  const bare_=norm(s.replace(/[\s:.\-–—!]+$/,'').replace(/\p{Extended_Pictographic}|\ufe0f/gu,'')),h=HEADS.find(x=>x[1].test(bare_));if(h||partOf(bare_)){if(h)cat=h[0];else when=partOf(bare_);fresh=true;last=null;continue}
  const sect=s.match(/^([^:]{3,40})\s*:\s*(.*)$/),k=sect&&HEADS.find(x=>x[1].test(norm(sect[1])));let mine=cat;const part=sect&&partOf(norm(sect[1]));if(part){when=part;s=sect[2];if(!s)continue}
  if(k){mine=k[0];s=sect[2];if(!s){cat=mine;fresh=true;continue}}
  else if(sect&&!sect[2]&&!part){last=null;continue}
  let time='';const m=s.match(/^(?:à\s*)?(\d{1,2})\s*(?:[:hH]\s*(\d{2})?)(?:\s*(?:-|–|à)\s*\d{1,2}\s*[:hH]\s*(?:\d{2})?)?\s*[:,\-–]?\s+(.+)$/);if(m&&+m[1]<24&&+(m[2]||0)<60){time=m[1].padStart(2,'0')+':'+(m[2]||'00');s=m[3]}
  /* une phrase : on y cherche les noms propres */
  if(s.length>70&&/[.!?]|\b(on|nous|vous|je|puis|ensuite|avec|pour|dans|est|sont|then|we|you)\b/i.test(s)&&!/[(]|\s[-–—:]\s/.test(s.slice(0,45))||s.split(/\s+/).length>14){const l=properNames(s,skip);for(const n of l)put(n,{guess:true,cat:mine});continue}
  /* plusieurs lieux sur une ligne */
  const paren=/\([^)]*[,;][^)]*\)/.test(s),bits=paren?[s]:s.split(/\s*[;•|→➜]\s*|\s+\/\s+|\s*,\s+/).filter(Boolean);
  if(bits.length>2||bits.length===2&&/[;•|→➜]|\s\/\s/.test(s)||bits.length===2&&(k||part)||bits.length===2&&lines.filter(x=>x.trim()).length===1){for(const b of bits){const one=note(b.replace(/^(?:et|puis|and)\s+/i,''));put(one.name,{tip:one.tip,time:b===bits[0]?time:'',cat:mine})}continue}
  const one=note(s);last=put(one.name,{tip:one.tip,time,cat:mine});
 }
 for(const x of out){if(!x.cat&&MEALS.test(norm(x.name)))x.cat='Restaurant';if(!x.cat)delete x.cat;
  /* « Déjeuner chez Paul » se cherche « Paul » */
  const q=x.name.replace(VERBS,'');if(q!==x.name&&q.length>2)x.q=q}
 return{list:out,days,short,extra};
}
/* « Sky Garden (gratuit, à réserver) » ou « Padella - pâtes » : ce qui suit devient une note */
function note(s){
 const p=s.match(/^(.{2,}?)\s*\(([^)]{2,160})\)\s*(.*)$/);if(p)return{name:p[1],tip:[p[2],p[3].replace(/^[\s:,\-–—]+/,'')].filter(Boolean).join('. ')};
 const d=s.match(/^(.{2,60}?)(?:\s+[-–—]\s+|\s*:\s+)(.{2,})$/);if(d)return{name:d[1],tip:d[2]};
 const c=s.match(/^([^,]{2,60}),\s+(.{3,})$/);return c?{name:c[1],tip:c[2]}:{name:s,tip:''};
}

/* ---- retrouver chaque lieu ---- */
const FILLER=new Set('de du des d la le les l of the and et da do das dos di del a au aux en sur'.split(' '));
const wordsOf=n=>norm(n).replace(/[’']/g,' ').split(/[^a-z0-9\u0080-\uffff]+/).filter(x=>x&&!FILLER.has(x));
function near1(a,b){if(a===b)return true;if(Math.abs(a.length-b.length)>1||a.length<4)return false;let i=0,j=0,bad=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue}if(++bad>1)return false;if(a[i+1]===b[j]&&a[i]===b[j+1]){i+=2;j+=2;continue}if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++}}return bad+(a.length-i)+(b.length-j)<=1}
/* ressemblance de deux noms, de 0 à 1 ; les mots en trop du côté trouvé comptent peu */
function alike(a,b){const x=wordsOf(a),y=wordsOf(b);if(!x.length||!y.length)return 0;const ok=x.reduce((n,w)=>n+(y.includes(w)?1:y.some(v=>near1(w,v))?.85:0),0);return ok/x.length*.65+Math.min(1,ok/y.length)*.35}
const boxOf=(p,km_)=>{const a=km_/111,o=a/Math.max(.2,Math.cos(p.lat*Math.PI/180));return[p.lng-o,p.lat-a,p.lng+o,p.lat+a].map(n=>n.toFixed(3)).join(',')};
async function findPlace(x,p,known,cc){
 const nm=x.q||x.name,c=[],add_=(r,base=0)=>{if(!r.name||!placed(r))return;const s0=alike(nm,r.name),s=s0+base+(/^(district|locality|city|county|state)$/.test(r.type)?.08:/^(tourism|historic|natural)$/.test(r.key)?.05:0)-Math.min(.25,p?km(p,r)/300:0,s0>.9?.08:1);c.push({...r,score:s})};
 for(const k of known){const s=alike(nm,k.n);if(s>=.8)c.push({name:k.n,lat:k.lat,lng:k.lng,label:k.d||k.n,idea:k,score:s+.12})}
 if(!c.some(r=>r.score>1)){
  const ask=(q,more)=>photon(q,more).catch(async()=>{await pause(700);return photon(q,more)}).catch(e=>{throw Object.assign(Error('réseau'),{net:true,cause:e})});
  let l=p?await ask(nm,`&lat=${(+p.lat).toFixed(3)}&lon=${(+p.lng).toFixed(3)}&bbox=${boxOf(p,cc?400:35)}`):await ask(nm,'');
  if(cc&&l.some(r=>r.cc===cc))l=l.filter(r=>r.cc===cc);
  /* rien d'assez proche dans la ville : une excursion, plus loin */
  if(p&&!cc&&!l.some(r=>alike(nm,r.name||'')>=.9))l=l.concat(await ask(nm,`&lat=${(+p.lat).toFixed(3)}&lon=${(+p.lng).toFixed(3)}&bbox=${boxOf(p,160)}`));
  l.forEach(r=>add_(r,r.cat&&r.cat===x.cat?.08:0));
 }
 return c.sort((a,b)=>b.score-a.score).filter((r,i,l)=>l.findIndex(o=>km(o,r)<(alike(o.name,r.name)>.95?.25:.08)&&alike(o.name,r.name)>.6)===i).filter(r=>r.score>.25).slice(0,4);
}

/* ---- fenêtre ---- */
let batch=null,listDraft='';
const batchDays=()=>T.days.filter(d=>d.date>=sim||T.days.at(-1).date<sim);
const placeIn=t=>x=>t.days.find(d=>d.steps.some(s=>norm(s.name)===norm(x.name)||placed(x)&&placed(s)&&km(s,x)<.03&&alike(x.name,s.name)>.5))||null;
function pasteSheet(date=''){
 batch=null;S.innerHTML=`<form><h2 tabindex="-1" autofocus>Coller une liste</h2><p>Une note, un message, un article ou des liens : Mapstep repère les lieux et te les montre avant de les ajouter.</p><label class="field"><span>Ta liste</span><textarea name="list" rows="8" placeholder="${esc('Tower Bridge\nBorough Market (samedi)\nRestos : Dishoom, Padella')}">${esc(listDraft)}</textarea></label>${navigator.clipboard?.readText?`<button type="button" class="wide" data-a="pasteclip">Coller ce que j’ai copié</button>`:''}<p class="warn" role="alert" hidden></p><div class="foot"><button class="big">Retrouver les lieux</button></div><button type="button" class="ghost" data-a="close">Annuler</button></form>`;
 S.staying=null;const f=S.querySelector('form'),a=f.elements.list;a.oninput=()=>listDraft=a.value;
 f.onsubmit=e=>{e.preventDefault();const r=readList(a.value),w=f.querySelector('.warn');if(!r.list.length){w.textContent=r.short?'Les liens courts de Google Maps ne contiennent pas le nom du lieu. Ajoute son nom à côté du lien.':'Je n’ai trouvé aucun nom de lieu. Écris un lieu par ligne.';w.hidden=false;return}startBatch(r,date)};
 if(!S.open)S.showModal();S.scrollTop=0;
}
async function startBatch(r,date){
 const days=batchDays(),me=batch={trip:T,l:r.list.map(x=>({...x,opts:[],i:0,on:true,state:'wait',to:x.date&&days.some(d=>d.date===x.date)?x.date:''})),r,mode:r.days&&r.list.some(x=>days.some(d=>d.date===x.date))?'liste':date?date:'',fail:0};
 if(me.mode&&me.mode!=='liste')me.l.forEach(x=>x.to=date);
 drawBatch();await searchBatch(me);
}
const aliveBatch=me=>batch===me&&S.open&&T===me.trip&&!!$('#batch');
async function searchBatch(me){
 me.busy=true;me.fail=0;const todo=me.l.filter(x=>x.state==='wait'||x.state==='net');todo.forEach(x=>x.state='wait');progress(me);
 const points=new Map(),knowns=new Map(),pointFor=async x=>{const d=T.days.find(y=>y.date===x.date)||(T.country?null:T.days[0]),key=d?.city||(T.city||T.country||'');if(!points.has(key))points.set(key,(d?pointOf(d):Promise.resolve(placed(T)?{lat:T.lat,lng:T.lng}:null)).catch(()=>null));return[key,await points.get(key),!!d&&!!baseOf(d)]};
 const work=async()=>{for(let x;x=todo.shift();){
  if(!aliveBatch(me))return;
  try{
   if(x.lat!=null){x.opts=[{name:x.name,lat:x.lat,lng:x.lng,label:'Position du lien'}];x.state='ok'}
   else{const[key,p,town]=await pointFor(x);if(p&&town&&!knowns.has(key))knowns.set(key,sights(p).catch(()=>[]));
    x.opts=await findPlace(x,p,await(knowns.get(key)||[]),town?'':T.cc||'');const b=x.opts[0];x.i=0;x.state=!b?'none':b.score>=.72?'ok':'doubt';x.many=x.opts.length>1&&x.opts[1].score>b.score-.08&&km(b,x.opts[1])>.15;
    if(x.guess&&x.state!=='ok'){x.on=false;if(x.state==='none')x.drop=true}}
  }catch(e){console.warn('liste',e);x.state=e.net||!navigator.onLine?'net':'none'}
  if(!aliveBatch(me))return;const s=chosen(x);if(s&&placeIn(T)(s)){x.dup=fr(placeIn(T)(s).date);x.on=false}else if(s&&wishes().some(w=>norm(w.name)===norm(s.name)||placed(w)&&km(w,s)<.03)){x.dup='tes envies';x.on=false}
  progress(me);await pause(120)}};
 await Promise.all([work(),work(),work()]);if(!aliveBatch(me))return;
 me.busy=false;me.l=me.l.filter(x=>!x.drop);
 /* deux noms pour le même endroit : un seul reste */
 me.l.forEach((x,i)=>{const s=chosen(x),o=s&&me.l.slice(0,i).find(y=>y.on&&chosen(y)&&km(chosen(y),s)<.02&&alike(chosen(y).name,s.name)>.7);if(o)x.twin=true});me.l=me.l.filter(x=>!x.twin);
 drawBatch();
}
const chosen=x=>x.i>=0?x.opts[x.i]||null:null;
function progress(me){if(!aliveBatch(me))return;const n=me.l.filter(x=>x.state!=='wait').length,b=$('#batch progress');if(b){b.value=n;$('#batch .count').textContent=`${n} sur ${me.l.length}`}}
const tail=o=>{const l=o.label||'';return l.startsWith(o.name+', ')?l.slice(o.name.length+2):l};
/* l'étape prête à ranger */
function stepOf(x){
 const o=chosen(x),k=o?.idea,base=k?ideaStep(k):{cat:x.cat||o?.cat||'Visite',name:o&&x.state==='ok'&&alike(x.name,o.name)>.95?o.name:x.name,...(o?{lat:o.lat,lng:o.lng,...(o.label&&x.lat==null?{address:o.label}:{})}:{})};
 if(x.cat&&!k)base.cat=x.cat;return{...base,time:x.time||'',...(x.tip?{tip:cap(x.tip)}:{})};
}
const dests=(x,i)=>`<select data-to="${i}" aria-label="Où mettre ${esc(x.name)}"><option value="">Mes envies</option>${batchDays().map(d=>`<option value="${d.date}" ${x.to===d.date?'selected':''}>${cap(fr(d.date,{weekday:'short',day:'numeric',month:'short'}))}</option>`).join('')}</select>`;
function drawBatch(){
 const me=batch,l=me.l;
 if(me.busy!==false){S.innerHTML=`<div id="batch"><h2 tabindex="-1" autofocus>${l.length} lieu${l.length>1?'x repérés':' repéré'}</h2><p role="status">Recherche des adresses, <span class="count">0 sur ${l.length}</span></p><progress max="${l.length}" value="0"></progress></div><button class="ghost" data-a="listback">Modifier ma liste</button>`;S.scrollTop=0;return}
 const net=l.filter(x=>x.state==='net').length,modes=[...(me.r.days&&l.some(x=>batchDays().some(d=>d.date===x.date))?[['liste','Les jours de ma liste']]:[]),['','Mes envies'],['auto','Répartir pour moi']];
 S.innerHTML=`<div id="batch"><h2 tabindex="-1" autofocus>${l.length?'Vérifie les lieux':'Aucun lieu retrouvé'}</h2>${net?`<p class="warn">La recherche n’a pas répondu pour ${net} lieu${net>1?'x':''}. <button class="plain" data-a="listretry">Réessayer</button></p>`:''}${me.r.extra?`<p class="warn">Seuls les ${LISTMAX} premiers lieux sont pris. Colle le reste ensuite.</p>`:''}${me.r.short?'<p><small>Un lien court de Google Maps a été laissé de côté : il ne contient pas le nom du lieu.</small></p>':''}
 ${l.length?`<h3>Où les mettre ?</h3><div class="chips" id="listmode">${modes.map(([v,t])=>`<button type="button" class="chip${me.mode===v?' on':''}" data-a="listmode" data-v="${v}" aria-pressed="${me.mode===v}">${t}</button>`).join('')}</div>${me.mode==='auto'?'<p><small>Les lieux proches vont ensemble, sans trop remplir tes journées. Le reste va dans tes envies.</small></p>':''}
 <div class="batch">${l.map((x,i)=>{const o=chosen(x),s=stepOf(x),t=typeOf(s);return`<div class="${x.on?'':'off'}"><label><input type="checkbox" data-pick="${i}" ${x.on?'checked':''}><span><b>${esc(s.name)}</b><small class="${t}">${[x.time?esc(hm(x.time)):'',esc(o?(o.idea?.d||tail(o)):'')].filter(Boolean).join(', ')||''}</small>${x.dup?`<small class="red">Déjà dans ${x.dup==='tes envies'?x.dup:`ton voyage, ${x.dup}`}</small>`:x.state==='none'?'<small class="red">Adresse introuvable. Il sera gardé sans repère sur la carte.</small>':x.state==='net'?'<small class="red">Pas encore cherché</small>':x.state==='doubt'||x.many?`<small class="red">${x.many?'Plusieurs adresses possibles':'À vérifier'}</small>`:''}</span></label><div class="row">${x.on?dests(x,i):''}${x.opts.length>1||x.state!=='ok'?`<button class="plain" data-a="listfix" data-v="${i}">${x.state==='none'?'Corriger':'Ce n’est pas ça ?'}</button>`:''}</div></div>`}).join('')}</div>`:'<p>Vérifie l’orthographe, ou écris un lieu par ligne.</p>'}</div>
 ${l.length?`<div class="foot"><button class="big" data-a="listadd"></button></div>`:''}<button class="ghost" data-a="listback">Modifier ma liste</button><button class="ghost" data-a="close">Annuler</button>`;countBatch();
}
function countBatch(){const b=S.querySelector('[data-a=listadd]');if(!b)return;const n=batch.l.filter(x=>x.on).length;b.disabled=!n;b.textContent=n?`Ajouter ${n} lieu${n>1?'x':''}`:'Choisis au moins un lieu'}
function redrawBatch(){const y=S.scrollTop;drawBatch();S.scrollTop=y}
S.addEventListener('change',e=>{if(!batch||!$('#batch'))return;const p=e.target.dataset.pick,t=e.target.dataset.to;if(p!=null){batch.l[p].on=e.target.checked;if(batch.mode==='auto')spread(batch);redrawBatch();S.querySelector(`[data-pick="${p}"]`)?.focus()}else if(t!=null){batch.l[t].to=e.target.value;if(batch.mode!==null){batch.mode=null;S.querySelectorAll('#listmode button').forEach(b=>{b.classList.remove('on');b.setAttribute('aria-pressed',false)})}}});

/* ---- répartir : les lieux proches le même jour, sans dépasser une journée raisonnable ---- */
function spread(me){
 const days=batchDays().map(d=>{const own=d.steps.filter(s=>placed(s)&&typeOf(s)!=='move'),b=baseOf(d),fly=d.steps.some(s=>iconOf(s)==='plane'),c=own.length?{lat:own.reduce((n,s)=>n+ +s.lat,0)/own.length,lng:own.reduce((n,s)=>n+ +s.lng,0)/own.length}:null;
  return{d,own,base:b&&placed(b)?b:null,fixed:c,c,max:fly?240:480,load0:d.steps.filter(s=>typeOf(s)!=='move').reduce((n,s)=>n+stay(s)+20,0),eat0:d.steps.filter(isMeal).length}});
 const items=me.l.filter(x=>x.on).map(x=>({x,s:stepOf(x)}));me.l.forEach(x=>x.to='');
 const todo=items.filter(i=>placed(i.s)),fits=(y,i)=>!T.country||!y.base||km(y.base,i.s)<60;
 /* un point de départ par journée vide : à chaque fois, le lieu le plus loin de ceux déjà pris */
 const seeds=days.filter(y=>y.c).map(y=>y.c);for(const y of days.filter(y=>!y.c)){const l=todo.filter(i=>fits(y,i));if(!l.length)continue;const far=i=>seeds.length?Math.min(...seeds.map(c=>km(c,i.s))):-km(y.base||i.s,i.s),b=l.reduce((a,i)=>far(i)>far(a)?i:a);y.c={lat:+b.s.lat,lng:+b.s.lng};seeds.push(y.c)}
 for(let turn=0;turn<8;turn++){
  for(const y of days){y.l=[];y.load=y.load0;y.eat=y.eat0}
  const dist=(y,i)=>y.c&&fits(y,i)?km(y.c,i.s):Infinity,rank=i=>days.map(y=>dist(y,i)).sort((a,b)=>a-b),order=todo.map(i=>{const r=rank(i);return{i,gap:(r[1]??r[0])-r[0]}}).sort((a,b)=>b.gap-a.gap||0);
  for(const{i}of order){const eat=isMeal(i.s),t=stay(i.s)+20,near_=rank(i)[0],y=days.filter(y=>dist(y,i)<Infinity&&(dist(y,i)<=3||dist(y,i)<=near_*2.5)&&(!y.load||y.load+t<=y.max)&&(!eat||y.eat<2)).sort((a,b)=>dist(a,i)+a.load/600-dist(b,i)-b.load/600)[0];i.y=y||null;if(y){y.l.push(i);y.load+=t;if(eat)y.eat++}}
  for(const y of days){const l=[...y.own,...y.l.map(i=>i.s)];if(l.length)y.c={lat:l.reduce((n,s)=>n+ +s.lat,0)/l.length,lng:l.reduce((n,s)=>n+ +s.lng,0)/l.length}}
 }
 for(const i of todo)i.x.to=i.y?i.y.d.date:'';
}
/* nouvelle étape : à son heure, sinon là où elle rallonge le moins le chemin ; un restaurant vise midi puis le soir */
function slip(d,s){
 if(moment(s))return insert(d.steps,s);
 /* rien ne passe avant un premier rendez-vous du matin */
 let a=firstOf(d.steps);const f=d.steps.findIndex(x=>moment(x)&&typeOf(x)!=='move');if(f>=0&&moment(d.steps[f])<='11:00')a=Math.max(a,f+1);const end=slotFor(d.steps,s);if(!placed(s)||end<=a)return d.steps.splice(end,0,s);
 if(isMeal(s)){const t=schedule(d),lunch=!d.steps.some((x,k)=>isMeal(x)&&t[k]<15*60);let k=lunch?d.steps.findIndex((x,k)=>k>=a&&k<end&&t[k]+stay(x)>=11.75*60):-1;if(k>=0)return d.steps.splice(k+1,0,s);return d.steps.splice(end,0,s)}
 let best=end,cost=Infinity;for(let k=a;k<=end;k++){const p=d.steps[k-1],n=d.steps[k],pp=p&&placed(p),nn=n&&placed(n)&&k<end;if(p&&n&&moment(p)&&moment(n)&&moment(p)===moment(n))continue;const c=(pp?km(p,s):0)+(nn?km(s,n):0)-(pp&&nn?km(p,n):0);if(c<cost-1e-9||c<=cost&&k===end){cost=c;best=k}}
 d.steps.splice(best,0,s);
}
function addBatch(){
 const me=batch,l=me.l.filter(x=>x.on);if(!l.length)return;const undo=undoAll(),n={},lone=[];
 const byDay=new Map();for(const x of l){const s=stepOf(x);if(x.to&&T.days.some(d=>d.date===x.to)){(byDay.get(x.to)||byDay.set(x.to,[]).get(x.to)).push(s);n[x.to]=1}else lone.push(s)}
 for(const[date,list]of byDay){const d=T.days.find(x=>x.date===date);list.filter(s=>moment(s)).forEach(s=>slip(d,s));const rest=list.filter(s=>!moment(s));
  /* les jours écrits dans la liste gardent leur ordre */
  if(me.mode==='liste')rest.forEach(s=>d.steps.splice(slotFor(d.steps,s),0,s));else{rest.filter(s=>!isMeal(s)).forEach(s=>slip(d,s));rest.filter(isMeal).forEach(s=>slip(d,s))}}
 if(lone.length)T.wishes=[...wishes(),...lone.map(s=>{const w=wishFields(s);return w})];
 listDraft='';batch=null;S.close();const k=Object.keys(n).sort()[0];if(k)sel=k;save();render();
 const jours=Object.keys(n).length,in_=l.length-lone.length;toast(`${l.length} lieu${l.length>1?'x':''} ajouté${l.length>1?'s':''}${in_?lone.length?` : ${in_} dans ton programme, ${lone.length} dans tes envies`:jours>1?` sur ${jours} jours`:` au ${fr(k)}`:' à tes envies'}.`,undo);
}
function fixSheet(i){
 const x=batch.l[i];S.innerHTML=`<div id="batch"><h2 tabindex="-1" autofocus>${esc(x.name)}</h2>${x.opts.length?`<p>Lequel est le bon ?</p>${x.opts.map((o,k)=>`<button class="ghost choice" data-a="listpick" data-v="${i}" data-k="${k}"><b>${esc(o.name)}</b><small>${esc(o.idea?.d||tail(o))}</small></button>`).join('')}<button class="ghost" data-a="listpick" data-v="${i}" data-k="-1">Aucun : garder le nom sans adresse</button>`:''}<form><label class="field"><span>Chercher un autre nom</span><input name="q" value="${esc(x.name)}" maxlength="90" required></label><p class="warn" role="alert" hidden></p><button class="wide">Chercher</button></form></div><button class="ghost" data-a="listsee">Retour</button>`;S.scrollTop=0;
 const me=batch,f=S.querySelector('form');f.onsubmit=async e=>{e.preventDefault();const q=f.elements.q.value.trim(),b=f.querySelector('button'),w=f.querySelector('.warn');if(!q||b.disabled)return;b.disabled=true;b.textContent='Recherche…';w.hidden=true;
  try{const d=T.days.find(y=>y.date===x.date)||(T.country?null:T.days[0]),p=d?await pointOf(d):placed(T)?T:null,known=p&&d&&baseOf(d)?await sights(p).catch(()=>[]):[],l=await findPlace({...x,name:q,q:''},p,known,d&&baseOf(d)?'':T.cc||'');if(!aliveBatch(me)||!f.isConnected)return;
   if(l.length){x.name=q;delete x.q;x.opts=l;x.i=0;x.on=true;x.dup='';x.state=l[0].score>=.72?'ok':'doubt';return l.length>1&&x.state!=='ok'?fixSheet(i):drawBatch()}w.textContent='Rien trouvé sous ce nom.'}catch{w.textContent='La recherche ne répond pas. Réessaie dans un instant.'}
  if(f.isConnected){w.hidden=false;b.disabled=false;b.textContent='Chercher'}};
}
Object.assign(wishActions,{
 quick:()=>pasteSheet(curDay().date),pastelist:()=>pasteSheet(),
 pasteclip:async()=>{const a=S.querySelector('[name=list]');try{const t=await navigator.clipboard.readText();if(t.trim()){a.value=listDraft=[a.value.trim(),t.trim()].filter(Boolean).join('\n')}else toast('Rien n’est copié pour l’instant.')}catch{a.focus();toast('Touche la zone de texte, puis « Coller ».')}},
 listback:()=>pasteSheet(),listsee:drawBatch,listretry:()=>{const me=batch;me.busy=true;drawBatch();searchBatch(me)},
 listmode:(b,v)=>{const me=batch;me.mode=v;if(v==='auto')spread(me);else me.l.forEach(x=>x.to=v==='liste'&&batchDays().some(d=>d.date===x.date)?x.date:'');redrawBatch()},
 listfix:(b,v)=>fixSheet(+v),listpick:(b,v)=>{const x=batch.l[+v];x.many=false;x.i=+b.dataset.k;x.state=x.i<0?'none':'ok';x.dup='';x.on=true;drawBatch()},listadd:addBatch
});
