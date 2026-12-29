/* Ce qui bouge : l'arrivée des écrans, le trajet qui se dessine, la petite fête. Les animations sont décrites à la fin de style.css.
   Rien ne bouge si l'appareil demande moins d'animations. */
const ENTRY=1500;let bornAt=-1e4,bornT=0;
const ageOf=t=>Math.round(performance.now()-t);
/* un écran change : ses éléments arrivent l'un après l'autre. S'il est redessiné pendant ce temps, l'arrivée reprend où elle en était */
function arriving(key){
 if(key!==lastView){const first=key.split(',')[0]!==lastView.split(',')[0];lastView=key;bornAt=performance.now();V.classList.remove('enter');void V.offsetWidth;V.classList.add('enter');clearTimeout(bornT);bornT=setTimeout(()=>{V.classList.remove('enter');N.classList.remove('tabhop')},ENTRY);if(first)N.classList.add('tabhop')}
 V.style.setProperty('--age',Math.min(9999,ageOf(bornAt))+'ms');
}
/* la ligne de la journée se dessine à partir du premier arrêt visible */
function traceLine(){
 if(!V.classList.contains('enter'))return;const p=$('.pane'),top=p.getBoundingClientRect().top;let n=0;
 for(const e of document.querySelectorAll('.line:not(.compact)>*')){e.style.setProperty('--i',n);if(e.getBoundingClientRect().bottom>top+60&&n<14)n++}
}
/* sur la carte : les photos apparaissent dans l'ordre de la journée, et chaque trajet se trace avant l'étape suivante */
let mapBorn=-1e4;const LEG=130,legDelay=i=>i*LEG+120-ageOf(mapBorn),mapFresh=()=>!lessMotion.matches&&ageOf(mapBorn)<ENTRY+600;
function popPin(m,i){const e=m.getElement();if(!e||!mapFresh())return;e.style.setProperty('--d',i*LEG-ageOf(mapBorn)+'ms');e.classList.add('popin');setTimeout(()=>e.classList.remove('popin'),Math.max(0,i*LEG+700-ageOf(mapBorn)))}
function drawIn(l,i){const e=l.getElement?.();if(!e||!mapFresh())return;e.style.setProperty('--d',legDelay(i)+'ms');if(!l.options.dashArray)e.setAttribute('pathLength',1);e.classList.add(l.options.dashArray?'fadein':'tracein');setTimeout(()=>{e.classList.remove('fadein','tracein');e.removeAttribute('pathLength')},Math.max(0,legDelay(i)+600))}
/* tout est prêt, ou tout est remboursé : quelques confettis aux couleurs de l'app */
function party(){
 if(lessMotion.matches||!Element.prototype.animate)return;const b=document.createElement('div');b.className='party';b.setAttribute('aria-hidden','true');
 for(let k=0;k<36;k++){const p=document.createElement('i'),a=-Math.PI/2+(Math.random()-.5)*2.1,v=170+Math.random()*250,x=Math.cos(a)*v,y=Math.sin(a)*v,r=(Math.random()-.5)*900;p.style.background=['#ff5a4d','#3d63ff','#21a871','#ffc84d'][k%4];if(k%3===0)p.style.borderRadius='50%';b.append(p);
  p.animate([{transform:'none',opacity:1},{transform:`translate(${x}px,${y}px) rotate(${r/2}deg)`,opacity:1,offset:.42,easing:'cubic-bezier(.4,0,.9,.6)'},{transform:`translate(${x*1.25}px,${y+innerHeight*.6}px) rotate(${r}deg)`,opacity:0}],{duration:1500+Math.random()*600,easing:'cubic-bezier(.1,.7,.3,1)',fill:'forwards'})}
 (S.open?S:document.body).append(b);setTimeout(()=>b.remove(),2300);
}
/* Safari n'applique l'état « appuyé » que si la page écoute le toucher */
document.addEventListener('touchstart',()=>{},{passive:true});

/* ---- jour touché : il gonfle depuis son centre et pousse les autres dates, comme de la gelée ---- */
let slideKey='';const JELLY=950;
/* n images d'un mouvement calculé ; t en secondes */
const jelly=(e,f,n=38)=>e.animate(Array.from({length:n+1},(_,k)=>k===n?{translate:'0 0',scale:'1 1'}:f(k/n*JELLY/1000)),{duration:JELLY});
function daySlide(){
 const b=$('.days'),k=id+'|'+T.days.length,now=(mapAll?'tout':sel),was=slideKey;slideKey=k+'|'+now;
 if(!b||lessMotion.matches||was===slideKey||!was.startsWith(k+'|'))return()=>{};
 const o=[...b.querySelectorAll('button')],q=o.map(e=>{const r=e.getBoundingClientRect();return r.left+r.width/2}),i=o.findIndex(e=>e.classList.contains('on'));
 return()=>{const n=$('.days'),l=n?[...n.querySelectorAll('button')]:[],on=l.findIndex(e=>e.classList.contains('on'));if(on<0||l.length!==q.length||!n.animate)return;
  l.forEach((e,j)=>{const r=e.getBoundingClientRect(),dx=q[j]-r.left-r.width/2,far=Math.abs(j-on),side=Math.sign(j-on);
   if(!far)return jelly(e,t=>{const g=1-.55*Math.exp(-7*t)*Math.cos(14*t),w=.13*Math.exp(-4.5*t)*Math.sin(21*t);return{translate:dx*Math.exp(-9*t)*Math.cos(9*t)+'px 0',scale:`${g+w} ${g-w*.7}`}});
   /* les voisines partent un peu plus tard et s'écrasent d'autant moins qu'elles sont loin */
   jelly(e,t=>{const u=Math.max(0,t-.028*far),p=Math.exp(-5.5*u)*Math.sin(17*u)/far**.7;return{translate:dx*Math.exp(-9*u)*Math.cos(12*u)+side*11*p+'px 0',scale:`${1-.24*p} ${1+.16*p}`}})});
  if(l[i]&&i!==on)l[i].animate([{background:'var(--ink)',color:'var(--on)'},{background:'transparent',color:'var(--ink)'}],{duration:200,easing:'ease-out'})};
}
