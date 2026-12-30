/* Partager une journée ou le voyage en image ou en vidéo : le tracé, dessiné sur l'appareil. Rien n'est envoyé ni gardé.
   L'hôtel n'apparaît jamais : le trait commence au premier step et finit au dernier.
   Plein écran : la création au centre, les réglages posés dessus ; la vidéo se prépare seule pendant qu'on regarde. */
const poster=(()=>{
 const W=720,ZOOM=1.5,DAYS=['#ff5a4e','#7d9bff','#35c98b','#ffc84d','#ff9d5c'];
 /* fond, encre, trait, creux du départ, arrivée, cœur de l'arrivée, étiquette, son encre */
 const LOOK={corail:['Corail','#ff5a4e','#1b2a1c','#fff','#ff5a4e','#1b2a1c','#fff','#1b2a1c','#fff'],soleil:['Soleil','#ffc84d','#1b2a1c','#1b2a1c','#ffc84d','#ff5a4e','#fff','#1b2a1c','#fff'],vert:['Vert','#1fa971','#06291a','#fff','#1fa971','#1b2a1c','#fff','#1b2a1c','#fff'],bleu:['Bleu','#3d6bff','#fff','#fff','#3d6bff','#1b2a1c','#fff','#1b2a1c','#fff'],nuit:['Nuit','#1b2a1c','#fff','#ff5a4e','#1b2a1c','#fff','#1b2a1c','#2d4034','#fff']};
 const st={sortie:'image',what:'',style:'couleur',fond:'corail',format:'story',noms:true,chiffres:true};
 let cv=null,x=null,photo=null,px=.5,py=.5,prog=1,raf=0,turn=0,cut_=false;
 /* film : null pour l'image ; en vidéo, l'instant dessiné. codec : null si l'appareil ne sait pas créer de vidéo */
 const FPS=30,DRAWN=.7,HOLD=2.1;let film=null,codec=null,reel=null,job=0,live=0,filling=null,want=false,far=0,soon=0;
 /* ---- ce que l'on montre ---- */
 const stops=d=>nearby(d.steps.filter(s=>placed(s)&&!sleeps(s)&&typeOf(s)!=='move'));
 const good=d=>!!d&&new Set(stops(d).map(near5)).size>1,days=()=>T.days.filter(good);
 const pairs=d=>stops(d).slice(1).map((b,i,l)=>[i?l[i-1]:stops(d)[0],b]);
 const way=(a,b)=>{const l=leg(a,b);return l?.legs?.length&&l.legs.every(y=>y.way?.length>1)?[at(a),...l.legs.flatMap(y=>y.way),at(b)]:[at(a),...(l?.geo||[]),at(b)]};
 const label=d=>d.title||cap(fr(d.date,{weekday:'long',day:'numeric'})),short=(t,n=28)=>t.length>n?t.slice(0,n-1).trim()+'…':t;
 const round_=n=>n<10?String(Math.round(n*2)/2).replace('.',','):String(Math.round(n));
 /* q : part du tracé déjà parcourue, pour les chiffres qui défilent */
 function facts(l,q=1){
  const full=l.reduce((n,d)=>n+walked(d),0),k=full*q,all=l.reduce((n,d)=>n+d.steps.filter(s=>typeOf(s)!=='move'&&!sleeps(s)).length,0),n=q<1?Math.max(1,Math.min(all,Math.ceil(all*q))):all,o=[[String(n),n>1?'steps':'step']],m=Math.round(k/4.5*60/5)*5,km_=q<1?k.toFixed(1).replace('.',','):round_(k);
  if(full>=.5)o.unshift([k<.05?'0 km':`≈ ${km_} km`,'à pied']);if(st.what==='tout')o.push([String(T.days.length),T.days.length>1?'jours':'jour']);else if(full/4.5*60>=7.5)o.push([m?`≈ ${mins(m)}`:'0 min','de marche']);return o;
 }
 /* ---- le trait ---- */
 const hyp=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 function calm_(p,e){if(p.length<3)return p;let m=0,k=0;const a=p[0],b=p.at(-1),l=hyp(a,b)||1;for(let i=1;i<p.length-1;i++){const d=l<1.01?hyp(p[i],a):Math.abs((b[0]-a[0])*(a[1]-p[i][1])-(a[0]-p[i][0])*(b[1]-a[1]))/l;if(d>m){m=d;k=i}}return m<e?[a,b]:[...calm_(p.slice(0,k+1),e).slice(0,-1),...calm_(p.slice(k),e)]}
 function shape(d,box){
  const s0=stops(d),c=Math.cos(+s0[0].lat*Math.PI/180),legs=pairs(d).map(([a,b])=>way(a,b).map(([la,ln])=>[ln*c,-la])),all=legs.flat(),X=all.map(p=>p[0]),Y=all.map(p=>p[1]),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y),s=Math.min(box.w/Math.max(1e-9,x1-x0),box.h/Math.max(1e-9,y1-y0)),ox=box.x+(box.w-(x1-x0)*s)/2,oy=box.y+(box.h-(y1-y0)*s)/2;
  const L_=legs.map(l=>calm_(l.map(p=>[ox+(p[0]-x0)*s,oy+(p[1]-y0)*s]),box.w*.012)),line=[L_[0][0]],spots=[{p:L_[0][0],at:0,s:s0[0]}];let n=0;
  L_.forEach((l,i)=>{l.slice(1).forEach(q=>{n+=hyp(line.at(-1),q);line.push(q)});spots.push({p:l.at(-1),at:n,s:s0[i+1]})});return{line,spots,n};
 }
 function upTo(l,b){const o=[l[0]];let d=0;for(let i=1;i<l.length;i++){const n=hyp(l[i-1],l[i]);if(d+n>=b){const t=n?(b-d)/n:0;o.push([l[i-1][0]+(l[i][0]-l[i-1][0])*t,l[i-1][1]+(l[i][1]-l[i-1][1])*t]);break}o.push(l[i]);d+=n}return o}
 function stroke(l,r){if(l.length<2)return;x.beginPath();x.moveTo(...l[0]);for(let i=1;i<l.length-1;i++){const p=l[i],to=q=>{const n=hyp(p,q)||1,d=Math.min(r,n/2)/n;return[p[0]+(q[0]-p[0])*d,p[1]+(q[1]-p[1])*d]};x.lineTo(...to(l[i-1]));x.quadraticCurveTo(...p,...to(l[i+1]))}x.lineTo(...l.at(-1));x.stroke()}
 /* comme dans le logo : départ creux, arrivée pleine */
 function trace(d,box,o){
  const{line,spots,n}=shape(d,box),w=o.w,l=upTo(line,n*o.p);x.lineCap=x.lineJoin='round';
  if(o.edge){x.strokeStyle=o.edge;x.lineWidth=w*1.75;stroke(l,w*.9);x.shadowBlur=0}x.strokeStyle=o.line;x.lineWidth=w;stroke(l,w*.9);
  const dot=(p,r,f,s,sw)=>{x.beginPath();x.arc(...p,r,0,7);x.fillStyle=f;x.fill();if(s){x.strokeStyle=s;x.lineWidth=sw;x.stroke()}},seen=spots.map(s=>({...s,on:s.at<=n*o.p+.5,pop:film===null||o.still?1:Math.min(1,Math.max(0,n*o.p-s.at)/(n*.05))}));seen.line=line;
  /* en vidéo, l'arrivée voyage au bout du trait, comme un marcheur */
  if(film!==null&&o.p>0&&o.p<1){dot(l.at(-1),w*1.1,o.end);dot(l.at(-1),w*.4,o.mid)}
  seen.forEach((s,i)=>{if(!s.on)return;const w=o.w*(film===null||!i?1:.6+.4*bounce(s.pop));if(!i)dot(s.p,w*.95,o.hole,o.line,w*.62);else if(i===seen.length-1){dot(s.p,w*1.35,o.end);dot(s.p,w*.5,o.mid)}else if(!o.small)dot(s.p,w*.62,o.dot||'#fff',o.line,w*.42)});return seen;
 }
 const bounce=t=>t>=1?1:1+2.7*(t-1)**3+1.7*(t-1)**2;
 /* ---- textes ---- */
 const F=(s,w=700)=>`${w} ${s}px Gabarito,system-ui,sans-serif`;
 const fit=(t,s,max,w)=>{x.font=F(s,w);const n=x.measureText(t).width;if(n>max)x.font=F(s*max/n,w);return Math.min(s,s*max/n)};
 /* un titre long passe sur deux lignes ; rend la hauteur prise en plus */
 function title(t,size,cx,y,max){
  x.font=F(size);if(x.measureText(t).width<=max*1.25||!t.includes(' ')){fit(t,size,max);x.fillText(t,cx,y);return 0}
  const l=t.split(' '),cutAt=l.map((_,i)=>i).slice(1).sort((a,b)=>Math.max(l.slice(0,a).join(' ').length,l.slice(a).join(' ').length)-Math.max(l.slice(0,b).join(' ').length,l.slice(b).join(' ').length))[0],two=[l.slice(0,cutAt).join(' '),l.slice(cutAt).join(' ')],s=Math.min(size*.82,...two.map(q=>fit(q,size*.82,max)));
  x.font=F(s);two.forEach((q,i)=>x.fillText(q,cx,y+i*s*1.08));return s*1.08;
 }
 function brand(cx,y,col,k=1){
  const c=document.createElement('canvas');c.width=c.height=150;const g=c.getContext('2d');g.scale(.375,.375);g.lineCap=g.lineJoin='round';g.strokeStyle=g.fillStyle=col;g.lineWidth=54;g.beginPath();for(const[i,p]of[[60,240],[60,44],[190,175],[320,44],[320,240]].entries())g[i?'lineTo':'moveTo'](...p);g.stroke();
  for(const[r,m]of[[55,'source-over'],[25,'destination-out']]){g.globalCompositeOperation=m;for(const q of[60,320]){g.beginPath();g.arc(q,255,r,0,7);g.fill()}}
  x.font=F(34*k);const w=x.measureText('Mapstep').width+56*k,l=cx-w/2;x.drawImage(c,l,y-37*k,48*k,48*k);x.fillStyle=col;x.textAlign='left';x.fillText('Mapstep',l+56*k,y);x.textAlign='center';
 }
 function numbers(l,y,col){l.forEach(([v,t],i)=>{const cx=W*(i+.5)/l.length*.88+W*.06;x.textAlign='center';x.fillStyle=col;fit(v,50,W*.88/l.length-24);x.fillText(v,cx,y);x.font=F(26,500);x.fillText(t,cx,y+36)})}
 /* noms des steps, jamais l'un sur l'autre : sans place, un nom est laissé de côté */
 function names(seen,box,tag,ink_){
  const put=[],road=[];x.font=F(24,600);
  seen.line.forEach((p,i)=>{const a=seen.line[i-1];if(!a)return;const n=Math.ceil(hyp(a,p)/12);for(let k=1;k<=n;k++)road.push([a[0]+(p[0]-a[0])*k/n,a[1]+(p[1]-a[1])*k/n])});
  /* longueur de tracé cachée par le nom : la place qui en cache le moins est la meilleure */
  const hides=(q,w)=>road.reduce((n,p)=>n+(p[0]>q[0]-9&&p[0]<q[0]+w+9&&p[1]>q[1]-9&&p[1]<q[1]+49?1:0),0);
  for(const s of seen){if(!s.on)continue;const t=short(s.s.name.split(/\s+[:(–]/)[0]||s.s.name),w=x.measureText(t).width+28,[a,b]=s.p;
   const hit=q=>q[1]<box.y-60||q[1]+40>box.y+box.h+78||put.some(r=>q[0]<r[0]+r[2]+6&&q[0]+w+6>r[0]&&q[1]<r[1]+46&&q[1]+46>r[1])||seen.some(z=>z.p[0]>q[0]-20&&z.p[0]<q[0]+w+20&&z.p[1]>q[1]-20&&z.p[1]<q[1]+60);
   /* autour du step, le plus près possible, sans cacher le trait */
   const q=[-w-32,32,-w/2,-w+22,-22].flatMap((i,k)=>[-20,-34,-6,34,48,62,-74,-88,80,-104,96].map((j,n)=>[Math.max(18,Math.min(W-w-18,a+i)),b+j,k+n*.2+(k<2&&(a>W/2)!==!k?2:0)])).filter(q=>!hit(q)).map(q=>[...q,hides(q,w)*4+q[2]+Math.hypot(Math.max(q[0]-a,0,a-q[0]-w),Math.max(q[1]-b,0,b-q[1]-40))*.25]).sort((m,n)=>m[3]-n[3])[0];
   if(!q)continue;put.push([q[0],q[1],w]);if(s.pop<=0)continue;x.save();if(s.pop<1){const z=.7+.3*bounce(s.pop),m=[q[0]+w/2,q[1]+20];x.globalAlpha=Math.min(1,s.pop*2);x.translate(...m);x.scale(z,z);x.translate(-m[0],-m[1])}x.fillStyle=tag;x.beginPath();x.roundRect(q[0],q[1],w,40,20);x.fill();x.fillStyle=ink_;x.textAlign='left';x.fillText(t,q[0]+14,q[1]+28);x.restore()}
  x.textAlign='center';
 }
 /* ---- l'image ---- */
 function draw(){
  if(!cv||!T)return;const all=st.what==='tout',d=T.days.find(y=>y.date===st.what),l=all?days():[d].filter(good);if(!l.length)return;
  const stick=st.style==='colle',ph=st.style==='photo',H=stick?760:st.format==='story'?1280:900,c=LOOK[ph||stick?'nuit':st.fond];
  if(cv.width!==W*ZOOM||cv.height!==H*ZOOM){cv.width=W*ZOOM;cv.height=H*ZOOM}x.setTransform(ZOOM,0,0,ZOOM,0,0);x.clearRect(0,0,W,H);x.textBaseline='alphabetic';x.textAlign='center';x.shadowBlur=0;
  if(!stick){x.fillStyle=c[1];x.fillRect(0,0,W,H)}
  if(ph&&photo){const r=Math.max(W/photo.width,H/photo.height),w=photo.width*r,h=photo.height*r;x.drawImage(photo,(W-w)*px,(H-h)*py,w,h);const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0b150cb0');g.addColorStop(.3,'#0b150c50');g.addColorStop(.6,'#0b150c5c');g.addColorStop(1,'#0b150ce0');x.fillStyle=g;x.fillRect(0,0,W,H)}
  const ink_=c[2],over=ph||stick,o={p:prog,w:18,line:over?'#ff5a4e':c[3],hole:over?'#fff':c[4],end:over?'#1b2a1c':c[5],mid:c[6],dot:over?'#fff':c[4],edge:over?'#fff':null};if(over)o.mid='#fff';
  const big=esc_(all?T.name:d.title||placeName(d)||T.name),k=T.days.indexOf(d)+1,sub=all?`${cap(few(T.days.length,'un jour','jours'))} en ${fr(T.days[0].date,{month:'long'})}`:norm(big)===norm(T.name)?`Jour ${k}`:`${T.name}, jour ${k}`,nums=st.chiffres?facts(l,film===null?1:Math.min(1,prog)):[],come=film===null?1:Math.min(1,film/.5),ease=1-(1-come)**3;
  if(stick){x.shadowColor='#0009';x.shadowBlur=16*ZOOM;x.fillStyle='#fff'}
  const y0=stick?88:st.format==='story'?170:104;x.fillStyle=ink_;x.globalAlpha=ease;const more=title(big,all&&!stick?100:stick?60:78,W/2,y0+(stick?450:0)+(1-ease)*30,W-110);
  if(stick){
   if(all)grid(l,{x:60,y:60,w:600,h:400},o,true);else trace(d,{x:110,y:70,w:500,h:380},{...o,w:20});
   x.shadowBlur=16*ZOOM;x.fillStyle='#fff';if(nums.length){fit(nums.map(n=>n.join(' ')).join('   '),34,W-90,600);x.fillText(nums.map(n=>n.join(' ')).join('   '),W/2,y0+505+more)}x.shadowBlur=16*ZOOM;brand(W/2,y0+570+more,'#fff',.9);x.shadowBlur=0;return}
  x.font=F(30,500);fit(sub,30,W-110,500);x.fillText(sub,W/2,y0+48+more+(1-ease)*30);x.globalAlpha=1;
  const top=y0+more+108,low=nums.length?H-(st.format==='story'?285:228):H-160;
  if(all)grid(l,{x:56,y:top,w:W-112,h:low-top},o);
  else{const box={x:100,y:top+44,w:W-200,h:low-top-112},seen=trace(d,box,o);if(st.noms)names(seen,box,ph?'#fff':c[7],ph?'#1b2a1c':c[8])}
  if(nums.length)numbers(nums,H-(st.format==='story'?205:164),ink_);brand(W/2,H-(st.format==='story'?72:52),ink_);
 }
 const esc_=t=>String(t||'').replace(/\s+/g,' ').trim();
 /* l'affiche : une ligne par jour, puis deux ou trois colonnes quand le voyage est long */
 function grid(l,b,o,bare){
  const n=l.length,cols=bare?Math.min(n,n>6?4:3):n<=5?1:n<=12?2:3,rows=Math.ceil(n/cols),w=b.w/cols,h=Math.min(b.h/rows,cols===1?250:320),y0=b.y+(b.h-h*rows)/2,said=!bare&&st.noms&&(cols<3||h>95),free=st.fond==='nuit'||st.style!=='couleur',ink_=x.fillStyle;
  l.forEach((d,i)=>{const p=Math.max(0,Math.min(1,prog*(1+n*.35)-i*.35)),left=b.x+(i%cols)*w,y=y0+Math.floor(i/cols)*h,one=cols===1,line=free?DAYS[i%5]:o.line,lw=Math.max(7,Math.min(14,h*.075));
   const box=one&&said?{x:left+w*.5,y:y+24,w:w*.44,h:h-48}:{x:left+w*.16,y:y+18,w:w*.68,h:h-36-(said?34:0)};if(p)trace(d,box,{...o,p,still:true,w:lw,small:lw<9,line,edge:st.style==='couleur'?null:o.edge});
   if(!said)return;x.fillStyle=ink_;const t=short(label(d),one?34:cols===2?24:17);
   if(one){x.textAlign='left';fit(t,38,w*.42);x.fillText(t,left+4,y+h/2+2);const k=walked(d);if(st.chiffres&&k>=.5){x.font=F(26,500);x.fillText(`≈ ${round_(k)} km`,left+4,y+h/2+36)}x.textAlign='center'}
   else{fit(t,cols===2?27:22,w-24,600);x.fillText(t,left+w/2,y+h-6)}x.fillStyle=ink_});
 }
 /* la vidéo : le titre arrive, le trait se dessine, puis l'image finale reste */
 const lasts=()=>DRAWN+(st.what==='tout'?Math.min(7,4+days().length*.4):4.6)+HOLD;
 function frame(s){film=s;const t=Math.max(0,(s-DRAWN)/(lasts()-DRAWN-HOLD)),e=t<1?t<.15?t*t/.255:t>.85?1-(1-t)**2/.255:(t-.075)/.85:1;prog=t<1?e:1+Math.min(.06,(t-1)*.35);draw()}
 function loop(){if(geste.calm.matches)return frame(lasts());const t0=performance.now(),f=n=>{if(!cv?.isConnected)return;frame(Math.max(0,n-t0)/1e3%(lasts()+.4));raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)}
 function play(){cancelAnimationFrame(raf);if(st.sortie==='video')return loop();film=null;if(geste.calm.matches){prog=1;return draw()}const t0=performance.now(),D=st.what==='tout'?2600:1600,f=n=>{const t=Math.max(0,Math.min(1,(n-t0)/D));prog=t<.5?4*t*t*t:1-(-2*t+2)**3/2;draw();if(t<1&&cv?.isConnected)raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)}
 /* trajets pas encore connus : demandés un par un, le trait prend alors la forme des rues */
 const fill=()=>{const f=filling=fill_();f.then(()=>{if(filling!==f)return;filling=null;if(want)shoot();else later_()})};
 async function fill_(){
  const me=++turn,miss=(st.what==='tout'?days():T.days.filter(d=>d.date===st.what)).flatMap(d=>pairs(d).map(p=>[...p,d])).filter(([a,b])=>linked(a,b)&&km(a,b)>.03&&!trips_[legKey(a,b)]).slice(0,40);if(!miss.length||!navigator.onLine)return;run++;cut_=true;
  for(const[a,b,d]of miss){try{keepLeg(legKey(a,b),await measure(a,b,d.date))}catch{return}if(me!==turn||!cv?.isConnected||!T)return;if(st.sortie!=='video')draw();await new Promise(r=>setTimeout(r,1100));if(me!==turn)return}
 }
 /* ---- la fenêtre ---- */
 const canCopy=()=>!!(window.ClipboardItem&&navigator.clipboard?.write),vid=()=>st.sortie==='video',need=()=>st.style==='photo'&&!photo;
 const dayName=d=>cap(fr(d.date,{weekday:'long',day:'numeric'}));
 const go_=()=>`<button class="big" data-a="postersend">${ic('share',20)} <span id="go_">Partager</span></button>`;
 function paint(){
  const w=$('#poster');if(!w)return;const s=st.style,q=k=>w.querySelector(k),sq=st.format==='carre';w.dataset.style=s;w.style.setProperty('--r',s==='colle'?720/760:sq?.8:9/16);
  q('.sortie_').hidden=!codec;q('.fonds_ label:has([value=colle])').hidden=vid();q('.nomme_').hidden=s==='colle';q('.forme_').hidden=q('.tourne_').hidden=s==='colle';
  q('.tourne_').dataset.f=st.format;q('.tourne_').setAttribute('aria-label',sq?'Format publication. Passer en story':'Format story. Passer en publication');q(`[name=format][value=${st.format}]`).checked=true;
  const c=q('.quel_ b');if(c)c.textContent=st.what==='tout'?'Tout le voyage':dayName(T.days.find(d=>d.date===st.what));
  const n=s==='colle'?'Sans fond. Copie-le, puis colle-le sur ta photo dans ta story.':s==='photo'&&photo?'Glisse pour cadrer. Retouche la vignette pour changer de photo.':'';q('.note_').textContent=n;q('.note_').hidden=!n;
  const kind=need()?'photo':s==='colle'&&canCopy()?'copie':'envoi',e=q('.envoi_');if(e.dataset.k!==kind){e.dataset.k=kind;e.innerHTML=kind==='photo'?'<label class="btn big pick_" for="photo_">Choisir une photo</label>':kind==='copie'?`<button class="big" data-a="postercopy">Copier l’autocollant</button><button class="envoi2_" data-a="postersend" aria-label="Partager l’autocollant">${ic('share',20)}</button>`:go_()}
  say_();const v=photo&&photo.height/photo.width>(sq?1.25:16/9);cv.style.touchAction=s!=='photo'||!photo?'':v?'none':'pan-y';
  cv.setAttribute('aria-label',`Aperçu de ${vid()?'la vidéo':'l’image'} : ${st.what==='tout'?T.name:label(T.days.find(d=>d.date===st.what))}`);
 }
 /* le bouton dit où en est la vidéo seulement si on l'attend */
 function say_(){const e=$('#go_');if(e)e.textContent=want?far?`Encore un instant… ${far} %`:'Encore un instant…':'Partager'}
 /* un réglage changé : la vidéo prête ne vaut plus rien, une autre se prépare dès que les réglages ne bougent plus */
 function later_(){clearTimeout(soon);job++;reel=null;want=false;far=0;say_();if(vid()&&codec&&!need()&&!filling)soon=setTimeout(shoot,900)}
 function change(k,v){
  st[k]=v;if(k==='sortie'&&v==='video'&&st.style==='colle')style_(st.fond);paint();later_();/* la nouvelle forme est dessinée tout de suite, sinon l'ancienne s'étire un instant */
  if(vid())frame(0);if(k==='what'){play();fill()}else if(vid()||k==='sortie')play();else{cancelAnimationFrame(raf);film=null;prog=1;draw()}
 }
 const style_=v=>{st.style=LOOK[v]?'couleur':v;if(LOOK[v])st.fond=v;$(`#poster [name=fond][value=${v}]`).checked=true};
 const thumb_=()=>{const e=$('#poster .vignette_');if(!e||!photo)return;const c=document.createElement('canvas'),k=Math.max(96/photo.width,96/photo.height);c.width=c.height=96;c.getContext('2d').drawImage(photo,(96-photo.width*k)/2,(96-photo.height*k)/2,photo.width*k,photo.height*k);e.style.backgroundImage=`url(${c.toDataURL('image/jpeg',.8)})`;e.innerHTML=''};
 /* la barre de l'heure prend la couleur de l'écran */
 const tint=on=>document.querySelectorAll('meta[name=theme-color]').forEach(m=>{m.dataset.was??=m.content;m.content=on?'#121c14':m.dataset.was});
 const eye='<svg class="ic" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path class="non_" d="M4 20 20 4"/></svg>';
 function open(what){
  const l=days();if(!l.length)return toast('Place au moins deux steps sur la carte pour avoir un tracé.');
  st.what=what==='tout'?'tout':l.some(d=>d.date===what)?what:l[0].date;prog=0;const now=st.style==='couleur'?st.fond:st.style;
  S.innerHTML=`<div id="poster"><h2 class="sr" tabindex="-1" autofocus>Partager le tracé</h2>${crossBtn()}
  <div class="sortie_" hidden role="group" aria-label="Je partage">${chips('sortie',[['image','Image'],['video','Vidéo']],st.sortie)}</div>
  <button class="tourne_" data-a="posterturn"><i></i></button>
  <div class="scene_x"><div class="cadre_"><canvas width="1080" height="1920" role="img"></canvas><div class="poses_">
   ${l.length>1?`<label class="reglo_ quel_"><b></b>${ic('down',16)}<select name="what" aria-label="Journée à partager"><option value="tout" ${st.what==='tout'?'selected':''}>Tout le voyage</option>${l.map(d=>`<option value="${d.date}" ${d.date===st.what?'selected':''}>${esc(dayName(d)+(d.title?`, ${d.title}`:''))}</option>`).join('')}</select></label>`:''}
   <div class="textes_" role="group" aria-label="À montrer"><label class="reglo_ nomme_"><input type="checkbox" name="noms" ${st.noms?'checked':''}>${eye}<span>Noms</span></label><label class="reglo_"><input type="checkbox" name="chiffres" ${st.chiffres?'checked':''}>${eye}<span>Chiffres</span></label></div></div></div></div>
  <div class="forme_" role="group" aria-label="Format">${[['story','Story'],['carre','Publication']].map(([k,t])=>`<label data-f="${k}"><input type="radio" name="format" value="${k}"><i></i><span>${t}</span></label>`).join('')}</div>
  <p class="note_" role="status" hidden></p>
  <div class="fonds_" role="group" aria-label="Fond">${Object.entries(LOOK).map(([k,c])=>`<label><input type="radio" name="fond" value="${k}" aria-label="${c[0]}" ${k===now?'checked':''}><span style="background:${c[1]}"></span></label>`).join('')}<label><input type="radio" name="fond" value="photo" aria-label="Ma photo" ${now==='photo'?'checked':''}><span class="vignette_">${ic('photo',20)}</span></label><label><input type="radio" name="fond" value="colle" aria-label="Autocollant, sans fond" ${now==='colle'?'checked':''}><span class="damier_"><svg class="ic" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="6" cy="18" r="2.500"/><circle cx="18" cy="6" r="2.500"/><path d="M8.500 18H14a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h5.500"/></svg></span></label></div>
  <div class="envoi_"></div><input id="photo_" type="file" accept="image/*" aria-label="Choisir une photo" tabindex="-1"></div>`;
  S.staying=null;if(!S.open)S.showModal();S.scrollTop=0;tint(true);cv=$('#poster canvas');x=cv.getContext('2d');const w=$('#poster');
  w.onchange=e=>{const f=e.target;
   if(f.id==='photo_'){const file=f.files[0];f.value='';if(file)load(file);return}
   if(f.name!=='fond')return change(f.name,f.type==='checkbox'?f.checked:f.value);
   style_(f.value);change('style',st.style);if(f.value==='photo'&&!photo)$('#photo_').click()};
  /* la vignette déjà choisie rouvre les photos */
  let same=false;const ph=w.querySelector('[name=fond][value=photo]');ph.parentNode.addEventListener('pointerdown',()=>{same=ph.checked});ph.onclick=()=>{if(same)$('#photo_').click();same=false};
  /* cadrer la photo au doigt ; ailleurs, le geste ferme la fenêtre comme d'habitude */
  let grab=null;const held=()=>st.style==='photo'&&photo;cv.addEventListener('touchstart',e=>{if(held())e.stopPropagation()},{passive:true});
  cv.onpointerdown=e=>{if(!held())return;grab=[e.clientX,e.clientY,px,py,false];cv.setPointerCapture(e.pointerId)};
  cv.onpointermove=e=>{if(!grab)return;grab[4]=true;const b=cv.getBoundingClientRect(),H=cv.height/ZOOM,r=Math.max(W/photo.width,H/photo.height),k=W/b.width,go=(v,m,room)=>room<1?v:Math.max(0,Math.min(1,v-m*k/room));px=go(grab[2],e.clientX-grab[0],photo.width*r-W);py=go(grab[3],e.clientY-grab[1],photo.height*r-H);if(!vid())draw()};
  cv.onpointerup=()=>{if(grab?.[4])later_();grab=null};cv.onpointercancel=()=>{grab=null};
  film=null;filling=null;if(vid()&&!codec)st.sortie='image';paint();later_();thumb_();draw();ready_().then(()=>$('#poster')&&paint());Promise.all([document.fonts.load('700 40px Gabarito'),document.fonts.load('500 26px Gabarito')]).catch(()=>{}).then(()=>{if(!$('#poster'))return;play();fill()});
 }
 function load(file){
  const u=URL.createObjectURL(file),i=new Image();i.onload=()=>{const k=Math.min(1,2200/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(i.naturalWidth*k);c.height=Math.round(i.naturalHeight*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);if(!$('#poster'))return;photo=c;px=py=.5;style_('photo');thumb_();change('style','photo');play()};
  i.onerror=()=>{URL.revokeObjectURL(u);toast('Cette photo ne s’ouvre pas. Choisis-en une autre.')};i.src=u;
 }
 /* ---- la vidéo : dessinée image par image sur l'appareil, au format que lisent les réseaux ---- */
 let known=null;const ready_=()=>known??=(async()=>{if(!window.VideoEncoder||!window.VideoFrame)return;for(const c of['avc1.640028','avc1.4d4028','avc1.42e028'])if((await VideoEncoder.isConfigSupported(plan(c,1920)).catch(()=>0))?.supported){codec=c;return}})();
 const plan=(c,h)=>({codec:c,width:1080,height:h,bitrate:8e6,framerate:FPS,avc:{format:'avc'}});
 let muxed=null;const loadMux=()=>muxed??=new Promise((ok,ko)=>{const s=document.createElement('script');s.src='vendor/mp4-muxer/mp4-muxer.js';s.onload=ok;s.onerror=()=>{muxed=null;s.remove();ko(Error('mp4'))};document.head.append(s)});
 const wait_=n=>new Promise(r=>setTimeout(r,n));
 /* sur une toile à part : l'aperçu continue de tourner */
 async function shoot(){
  clearTimeout(soon);if(!codec||!vid()||need()||!T)return;const me=++job,here=()=>me===job&&S.open&&!!$('#poster');let enc=null,bad=null;live=me;reel=null;far=0;
  try{
   await loadMux();if(!here())return;const H=st.format==='carre'?1350:1920,c=document.createElement('canvas'),g=c.getContext('2d');c.width=1080;c.height=H;
   const shot=t=>{const was=[cv,x,film,prog];cv=c;x=g;try{frame(t)}finally{[cv,x,film,prog]=was}};
   const out=new Mp4Muxer.ArrayBufferTarget(),mux=new Mp4Muxer.Muxer({target:out,video:{codec:'avc',width:1080,height:H,frameRate:FPS},fastStart:'in-memory'});
   enc=new VideoEncoder({output:(c,m)=>mux.addVideoChunk(c,m),error:e=>{bad=e}});enc.configure(plan(codec,H));const n=Math.round(lasts()*FPS);
   for(let i=0;i<n;i++){
    if(bad)throw bad;shot(i/FPS);const v=new VideoFrame(c,{timestamp:Math.round(i*1e6/FPS),duration:Math.round(1e6/FPS)});enc.encode(v,{keyFrame:i%60===0});v.close();
    if(i%3===2||want===false){far=Math.round(i/n*100);if(want)say_();await wait_(0)}while(enc.encodeQueueSize>5&&!bad&&here())await wait_(8);if(!here())return;
   }
   await enc.flush();if(bad)throw bad;mux.finalize();if(!here())return;reel=new Blob([out.buffer],{type:'video/mp4'});if(want){want=false;say_();send()}
  }catch{if(here()&&want){want=false;say_();toast('La vidéo n’a pas pu être créée. Réessaie, ou partage une image.')}}
  finally{if(enc&&enc.state!=='closed')enc.close();if(live===me)live=0}
 }
 const picture=()=>new Promise((ok,no)=>{cancelAnimationFrame(raf);film=null;prog=1;draw();const jpg=st.style==='photo';cv.toBlob(b=>b?ok(b):no(Error('image')),jpg?'image/jpeg':'image/png',.92)});
 async function send(){
  /* vidéo pas encore prête : on la finit, puis le partage s'ouvre */
  if(vid()&&!reel){if(want)return;want=true;say_();if(filling){const f=filling;setTimeout(()=>{if(filling===f){turn++;filling=null;if(want)shoot()}},6e3)}else if(!live||live!==job)shoot();return}
  try{const film_=vid(),b=film_?reel:await picture(),name=`mapstep-${norm(st.what==='tout'?T.name:label(T.days.find(d=>d.date===st.what))).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'voyage'}.${film_?'mp4':b.type==='image/jpeg'?'jpg':'png'}`,file=new File([b],name,{type:b.type});
   if(navigator.canShare?.({files:[file]}))try{await navigator.share({files:[file]});mark(st.what);return}catch(e){if(e.name==='AbortError')return;if(e.name==='NotAllowedError'&&film_){const g=$('#go_');if(g){g.textContent='C’est prêt : partager';g.parentNode.focus({preventScroll:true})}return}}
   const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;a.click();mark(st.what);setTimeout(()=>URL.revokeObjectURL(a.href),6e4);toast(film_?'Vidéo enregistrée.':'Image enregistrée.');
  }catch{toast(vid()?'La vidéo n’a pas pu être partagée. Réessaie.':'L’image n’a pas pu être créée. Réessaie.')}
 }
 const copy=()=>navigator.clipboard.write([new ClipboardItem({'image/png':picture()})]).then(()=>{mark(st.what);toast('Autocollant copié. Colle-le dans ta story.')}).catch(()=>toast('Copie impossible ici. Utilise « Partager ».'));
 /* le tracé en tout petit, pour la carte de fin de journée ; quatre jours au plus pour un voyage */
 function mini(c){
  const l=c.dataset.mini==='tout'?days().slice(0,4):T.days.filter(d=>d.date===c.dataset.mini&&good(d)),was=[cv,x,film],n=l.length>1?2:1,s=168/n,p=n>1?16:30;if(!l.length)return;
  cv=c;x=c.getContext('2d');film=null;try{x.clearRect(0,0,168,168);l.forEach((d,i)=>trace(d,{x:i%n*s+p,y:Math.floor(i/n)*s+p+(l.length===2?s/2:0),w:s-p*2,h:s-p*2},{p:1,w:n>1?7:11,line:'#fff',hole:'#ff5a4e',end:'#1b2a1c',mid:'#fff',small:true}))}finally{[cv,x,film]=was}
 }
 /* journées déjà partagées ou écartées sur cet appareil : on ne les propose plus le lendemain */
 const seen=v=>ls.get('partages',[]).includes(id+v),mark=v=>{if(!seen(v))ls.set('partages',[...ls.get('partages',[]),id+v].slice(-40))};
 const later=()=>{if(T&&!S.open&&onDay()&&!edit&&$('.hier_'))render()};
 const turn_=()=>change('format',st.format==='story'?'carre':'story');
 S.addEventListener('close',()=>{if(!cv||S.open)return;turn++;job++;clearTimeout(soon);cancelAnimationFrame(raf);cv=x=photo=reel=film=filling=null;want=false;tint(false);if(cut_&&T&&onDay()&&!edit&&!mapAll)measureDay(curDay());cut_=false;later()});
 return{open,good,any:()=>days().length>0,send,copy,mini,seen,skip:v=>{mark(v);render();$('#phrase')?.scrollIntoView({block:'nearest'})},turn:turn_};
})();
Object.assign(groupActions,{poster:(b,v)=>poster.open(v),postersend:poster.send,postercopy:poster.copy,posterturn:poster.turn,hierno:(b,v)=>poster.skip(v)});
