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

/* ---- jour touché : la pastille glisse jusqu'à lui, les autres dates s'écartent, et le jour se déplie ---- */
let slideKey='';
function daySlide(){
 const b=$('.days'),k=id+'|'+T.days.length,now=(mapAll?'tout':sel),was=slideKey;slideKey=k+'|'+now;
 if(!b||lessMotion.matches||was===slideKey||!was.startsWith(k+'|'))return()=>{};
 const o=[...b.querySelectorAll('button')],q=o.map(e=>e.getBoundingClientRect()),i=o.findIndex(e=>e.classList.contains('on')),p0=b.querySelector('.pastille')?.getBoundingClientRect()||q[i];
 return()=>{const n=$('.days'),l=n&&[...n.querySelectorAll('button')],on=n?.querySelector('.on');if(!on||l.length!==q.length||!p0?.width||!n.animate)return;
  const base=n.getBoundingClientRect().left-n.scrollLeft+n.clientLeft,z=on.getBoundingClientRect(),dot=document.createElement('i'),ease='cubic-bezier(.3,1.35,.45,1)',time=440;
  dot.className='pastille';dot.style.cssText=`left:${z.left-base}px;width:${z.width}px`;n.prepend(dot);n.classList.add('glisse');
  const a=p0.left-z.left,go=z.left>=p0.left,mid=go?{left:p0.left-base+(z.left-p0.left)*.35,right:z.right-base}:{left:z.left-base,right:p0.right-base-(p0.right-z.right)*.35};
  /* elle s'étire vers le jour choisi, puis se resserre dessus */
  const run=dot.animate([{left:p0.left-base+'px',width:p0.width+'px'},{left:mid.left+'px',width:mid.right-mid.left+'px',offset:.42,easing:'cubic-bezier(.3,1.5,.5,1)'},{left:z.left-base+'px',width:z.width+'px'}],{duration:time,easing:'cubic-bezier(.5,0,.6,1)'});
  l.forEach((e,j)=>{const dx=q[j].left+q[j].width/2-(e.getBoundingClientRect().left+e.offsetWidth/2);if(e!==on&&Math.abs(dx)>.5)e.animate([{translate:dx+'px 0'},{translate:'0 0'}],{duration:time*.8,easing:'cubic-bezier(.2,.85,.25,1)'})});
  on.animate([{color:'var(--ink)'},{color:'var(--ink)',offset:.25},{color:'var(--on)',offset:.5},{color:'var(--on)'}],{duration:time});
  on.querySelector('b')?.animate([{scale:.7},{scale:1.18,offset:.55},{scale:1}],{duration:time,easing:ease});
  if(l[i]&&l[i]!==on)l[i].animate([{color:'var(--on)'},{color:'var(--ink)'}],{duration:160});
  const end=()=>{dot.remove();n.classList.remove('glisse')};run.onfinish=end;run.oncancel=end};
}
