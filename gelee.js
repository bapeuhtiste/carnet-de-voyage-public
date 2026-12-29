/* La gelée : ce qu'on touche gonfle depuis son centre et pousse ses voisins. Mouvement calculé par jelly() (vie.js).
   Rien ne bouge si l'appareil demande moins d'animations. */
const jiggles=()=>!lessMotion.matches&&!!Element.prototype.animate&&(!!T||S.open)&&(S.open||!$('.homepage'));
/* le choix touché gonfle, les choix proches s'écartent de lui */
function squish(e,near=[]){
 const mid=x=>{const r=x.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]},[x,y]=mid(e);
 jelly(e,t=>{const g=1-.22*Math.exp(-7*t)*Math.cos(15*t),w=.09*Math.exp(-5*t)*Math.sin(21*t);return{translate:'0 0',scale:`${g+w} ${g-w*.6}`}});
 for(const n of near){if(n===e)continue;const[a,b]=mid(n),k=Math.hypot(a-x,b-y);if(!k||k>230)continue;const f=1-k/260,ux=(a-x)/k,uy=(b-y)/k;
  jelly(n,t=>{const u=Math.max(0,t-k/4500),p=Math.exp(-6*u)*Math.sin(17*u)*f;return{translate:`${9*ux*p}px ${6*uy*p}px`,scale:`${1-.1*Math.abs(ux)*p} ${1-.1*Math.abs(uy)*p}`}})}
}
/* attend que l'écran soit à jour ; un choix redessiné entre-temps est retrouvé */
const later_=f=>requestAnimationFrame(()=>jiggles()&&f());
document.addEventListener('change',e=>{const t=e.target;if(!jiggles())return;
 if(t.type==='radio'&&t.closest('.chips')){const{name,value}=t;return later_(()=>{const now=t.isConnected?t:[...document.querySelectorAll('.chips input:checked')].find(x=>x.name===name&&x.value===value),s=now?.nextElementSibling;if(s?.getClientRects().length)squish(s,[...now.closest('.chips').querySelectorAll('span')].filter(x=>x.getClientRects().length))})}
 /* case cochée : elle rebondit et bouscule un peu sa ligne */
 if(t.type==='checkbox'&&t.checked)later_(()=>{const k=t.dataset.k,c=t.isConnected?t:k&&[...document.querySelectorAll('input[data-k]')].find(x=>x.dataset.k===k);if(!c?.getClientRects().length)return;squish(c);const s=c.nextElementSibling;if(s)jelly(s,t=>({translate:7*Math.exp(-6*t)*Math.sin(17*t)+'px 0',scale:'1 1'}))})});
document.addEventListener('click',e=>{if(!jiggles())return;const b=e.target.closest('button.chip[data-a],[data-a=stay]');if(!b)return;
 /* durée sur place : le champ penche du côté touché */
 if(b.dataset.a==='stay'){const i=b.parentNode.querySelector('input'),v=+b.dataset.v;if(v&&i)later_(()=>{squish(b);jelly(i,t=>{const p=Math.exp(-6*t)*Math.sin(17*t);return{translate:-v*5*p+'px 0',scale:`${1-.035*p} ${1+.06*p}`}})});return}
 const{a,v}=b.dataset,box=b.parentNode.className;later_(()=>{const now=b.isConnected?b:[...document.querySelectorAll('button.chip[data-a]')].find(x=>x.dataset.a===a&&x.dataset.v===v&&x.parentNode.className===box);if(now?.getClientRects().length&&(!S.open||S.contains(now)))squish(now,[...now.parentNode.children].filter(x=>x.matches('.chip')))})});
/* onglet Voyage : le jour qui s'ouvre pousse ceux d'au-dessus et d'en dessous */
function pushDays(){
 const l=[...V.querySelectorAll('.day_')],on=l.findIndex(e=>e.classList.contains('deplie'));if(on<0||!jiggles())return;
 l.forEach((e,j)=>{const far=Math.abs(j-on),side=Math.sign(j-on);if(far>7)return;if(!far)return;jelly(e,t=>{const u=Math.max(0,t-.035*far),p=Math.exp(-5.5*u)*Math.sin(16*u)/far**.7;return{translate:`0 ${side*10*p}px`,scale:`1 ${1-.12*p}`}})});
 const b=l[on].querySelector('.bann');if(b)jelly(b,t=>{const g=1-.1*Math.exp(-6*t)*Math.cos(14*t),w=.03*Math.exp(-5*t)*Math.sin(20*t);return{translate:'0 0',scale:`${Math.min(1.02,g+w)} ${g-w}`}});
}
/* photo touchée sur la carte */
const pokePin=e=>{const t=e?.querySelector('.bub .thumb');if(t&&jiggles())squish(t)};

/* ---- la ligne est élastique : une étape ajoutée l'étire, une étape retirée la resserre, un nouvel ordre fait glisser chacune à sa place ---- */
let lastTouch=0;for(const k of['pointerdown','keydown'])document.addEventListener(k,()=>lastTouch=performance.now(),true);
/* chaque morceau de la ligne et sa hauteur à l'écran ; un trajet porte le nom de l'étape où il mène */
function lineRows(d){
 const l=$('.line:not(.compact)');if(!l)return null;let n=0;const rows=new Map();
 for(const e of l.children){const i=e.matches('.st')?+e.querySelector('.stop')?.dataset.v:NaN,s=d.steps[i]||d.steps[n],k=e.matches('.st')&&!isNaN(i)?(n=i+1,'e'+(s?.uid||s?.name)):e.matches('.way')&&s?'w'+(s.uid||s.name):e.classList[1]||'x';rows.set(rows.has(k)?k+rows.size:k,e)}
 return{l,rows};
}
let wasLine=null;
const measureLine=l=>new Map([...l.rows].map(([k,e])=>[k,e.getClientRects().length?e.getBoundingClientRect().top:null]));
function lineBefore(d){const x=wasLine;wasLine=null;if(!x||!x.l.isConnected||x.key!==id+d.date||!jiggles())return null;return{tops:measureLine(x),after:x.l.nextElementSibling?.getBoundingClientRect().top}}
function lineAfter(d,old){
 const x=lineRows(d);if(!x)return;wasLine={...x,key:id+d.date};if(!old||V.classList.contains('enter'))return;
 const steps=m=>[...m.keys()].filter(k=>k[0]==='e').join('|'),now=measureLine(x);if(steps(old.tops)===steps(now))return;
 const back=t=>Math.exp(-8.5*t)*Math.cos(9*t),cap_=v=>Math.max(-420,Math.min(420,v)),opt={duration:JELLY,delay:140,fill:'backwards'};
 const run=(e,f)=>e.animate(Array.from({length:39},(_,k)=>f(k===38?1:1-back(k/38*JELLY/1000))),opt);
 /* décalage de la ligne entière, quand le titre au-dessus change de nombre de lignes : les morceaux nouveaux le suivent aussi */
 const kept=[...x.rows.keys()].find(k=>now.get(k)!=null&&old.tops.get(k)!=null),top_=[...now.values()].find(y=>y!=null);
 let from=null,first=null,shift=kept?cap_(old.tops.get(kept)-top_):0;
 for(const[k,e]of x.rows){const y=now.get(k);if(y==null)continue;const was=old.tops.get(k);
  if(was!=null){from=null;const dy=shift=cap_(was-y);if(Math.abs(dy)>1)run(e,g=>({translate:`0 ${dy*(1-g)}px`}));continue}
  /* morceau nouveau : il s'étire en même temps que la ligne, sans la couper */
  from??=y;const o=y-from;run(e,g=>({transformOrigin:'0 0',transform:`translateY(${(o-shift)*(g-1)}px) scaleY(${Math.max(.01,g)})`}));
  if(k[0]==='e'){first??=k;const t=e.querySelector('.thumb');t?.animate([{scale:0},{scale:0,offset:.12},{scale:1.22,offset:.4},{scale:.92,offset:.58},{scale:1.05,offset:.76},{scale:1}],{duration:1100,delay:140,fill:'backwards',easing:'ease-in-out'})}}
 let e=x.l.nextElementSibling;if(e&&old.after!=null){const dy=cap_(old.after-e.getBoundingClientRect().top);if(Math.abs(dy)>1)for(;e;e=e.nextElementSibling)run(e,g=>({translate:`0 ${dy*(1-g)}px`}))}
 /* l'étape qu'on vient d'ajouter se montre si elle est hors de l'écran */
 if(!first||performance.now()-lastTouch>2500)return;
 /* les conseils du jour arrivent un peu après et décalent la ligne : on mesure ensuite */
 setTimeout(()=>{const p=$('.pane'),r=wasLine?.key===id+d.date&&wasLine.rows.get(first)?.getBoundingClientRect();if(!p||!r?.height||S.open)return;const b=p.getBoundingClientRect(),low=Math.min(b.bottom,innerHeight)-90,top=b.top+(parseFloat(getComputedStyle(p).paddingTop)||0);if(r.bottom>low||r.top<top)p.scrollBy({top:(r.top+r.bottom)/2-(top+low)/2,behavior:'smooth'})},750);
}
