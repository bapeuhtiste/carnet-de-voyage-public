/* La signature de Mapstep : un trait qui avance d'étape en étape et dessine le M. Quatre moments : l'ouverture, l'étape terminée, l'attente, la fin de journée.
   Rien de tout cela ne se joue si l'appareil demande moins d'animations ; l'attente montre alors un M fixe. */
const geste=(()=>{
 const calm=matchMedia('(prefers-reduced-motion:reduce)'),cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,lin=(t,a,b)=>cl((t-a)/(b-a));
 const ease=x=>{x=cl(x);return x<.5?2*x*x:1-((-2*x+2)**2)/2},out=x=>1-(1-cl(x))**3;
 /* ressort : départ (ms), durée de réponse (s), amorti (1 = sans rebond) */
 const sp=(t,t0,r=.45,z=.8)=>{const u=(t-t0)/1000;if(u<=0)return 0;const w=2*Math.PI/r,k=w*Math.sqrt(1-z*z);return 1-Math.exp(-z*w*u)*(Math.cos(k*u)+z*w/k*Math.sin(k*u))};
 const hit=(t,t0,a=.2)=>{const u=(t-t0)/1000;return u<=0?0:a*Math.exp(-7*u)*Math.sin(17*u)*1.6};
 /* le M de l'onglet Step, sur sa grille de 24 */
 const M=[[5,18],[5,5],[12,12],[19,5],[19,18]],place=(x,y,s)=>M.map(p=>[x+(p[0]-12)*s,y+(p[1]-12)*s]);
 const cut=(l,a,b)=>{const s=l.slice(1).map((p,i)=>Math.hypot(p[0]-l[i][0],p[1]-l[i][1])),T=s.reduce((x,y)=>x+y),pos=f=>{let x=cl(f)*T,i=0;while(i<s.length-1&&x>s[i])x-=s[i++];const k=x/s[i];return[mix(l[i][0],l[i+1][0],k),mix(l[i][1],l[i+1][1],k)]},r=[pos(a)];let d=0;for(let i=0;i<s.length-1;i++){d+=s[i];if(d/T>a&&d/T<b)r.push(l[i+1])}r.push(pos(b));return r};
 const line=(l,w,c='var(--ink)')=>`<path d="M${l.map(p=>p.map(x=>x.toFixed(2)).join(' ')).join('L')}" stroke-width="${w}" style="fill:none;stroke:${c}"/>`;
 const ring=(p,r,w,k=1,c='var(--ink)')=>k>.01?`<circle cx="${p[0]}" cy="${p[1]}" r="${r*k}" stroke-width="${w*Math.min(k,1)}" style="fill:var(--sol,var(--bg));stroke:${c}"/>`:'';
 const dot=(p,r,o=1)=>r>.05?`<circle cx="${p[0]}" cy="${p[1]}" r="${r}" style="fill:var(--go);stroke:none" opacity="${o}"/>`:'';
 const wave=(p,t,t0,r0,r1,w=5)=>{const k=lin(t,t0,t0+650);return k>0&&k<1?`<circle cx="${p[0]}" cy="${p[1]}" r="${mix(r0,r1,out(k))}" stroke-width="${w*(1-k)}" style="fill:none;stroke:var(--go)" opacity="${.55*(1-k)}"/>`:''};
 const cv=document.createElement('canvas').getContext('2d');
 const word=(txt,x,y,size,t,t0,gap,gone=1e9)=>{cv.font=`700 ${size}px Gabarito,system-ui,sans-serif`;const W=cv.measureText(txt).width;return[...txt].map((c,i)=>{const k=sp(t,t0+i*gap,.45,.82),g=ease(lin(t,gone+i*10,gone+140+i*10)),o=cl(lin(t,t0+i*gap,t0+150+i*gap)-g);return o?`<text x="${x-W/2+cv.measureText(txt.slice(0,i)).width}" y="${y+size*.42*(1-k)+8*g}" font-size="${size}" font-weight="700" opacity="${o}">${c}</text>`:''}).join('')};
 /* la comète de l'attente : à chaque tour, la couleur d'un autre type d'étape */
 const HUES=['--out','--in','--eat'],LAP=1450;
 const comet=(l,w,t)=>{const c=t%LAP,hue=`var(${HUES[Math.floor(t/LAP)%3]})`,track='color-mix(in oklab,var(--ink) 15%,var(--sol,var(--bg)))',h=ease(lin(c,60,1180))*1.42;let r=line(l,w,track);for(let j=0,m=20;j<m;j++){const a=h-.42*(1-j/m),b=h-.42*(1-(j+1)/m);if(b>0&&a<1)r+=line(cut(l,Math.max(a,0),Math.min(b,1)),w,`color-mix(in oklab,${hue} ${(100*((j+1)/m)**1.5).toFixed(0)}%,${track})`)}return r+ring(l[0],w*1.15,w,1+hit(c,40,.1))+ring(l[4],w*1.15,w,1+hit(c,850,.13))};
 return{calm,cl,mix,lin,ease,out,sp,hit,M,place,cut,line,ring,dot,wave,word,comet};
})();

/* ---- l'attente : le trajet parcourt le M jusqu'à ce que ce soit prêt ---- */
let waitRun=0;
function waitM(txt,small){
 if(!waitRun&&!geste.calm.matches){let last=performance.now();const f=now=>{const l=[...document.querySelectorAll('.attente svg')].filter(e=>e.getClientRects().length);if(l.length)last=now;if(now-last>800)return waitRun=0;for(const e of l)e.innerHTML=geste.comet(geste.M,2,now);waitRun=requestAnimationFrame(f)};waitRun=requestAnimationFrame(f)}
 return`<div class="attente${small?' petite':''}"><svg viewBox="0 0 24 24" aria-hidden="true">${geste.line(geste.M,2)+geste.ring(geste.M[0],2.3,2)+geste.ring(geste.M[4],2.3,2)}</svg><p>${txt}</p></div>`;
}

/* ---- l'ouverture : une fois par lancement, pour qui a déjà des voyages ---- */
let opened=Promise.resolve();
(()=>{
 const g=geste;let known=false;try{known=!!localStorage.getItem('compte')||(localStorage.getItem('trips')||'{}').length>2;if(sessionStorage.getItem('ouvert'))known=false;sessionStorage.setItem('ouvert',1)}catch{return}
 if(!known||g.calm.matches||document.hidden)return;
 const nav=document.querySelector('#nav'),view=document.querySelector('#view'),box=document.createElement('div');box.id='ouverture';box.setAttribute('aria-hidden','true');box.innerHTML='<i></i><svg></svg>';document.body.append(box);nav.classList.add('pose');
 const svg=box.lastChild,sol=box.firstChild,HOLD=900,LAND=1420,ready=()=>nav.firstChild||view.querySelector('.homepage');
 opened=new Promise(done=>{
  let t=0,last=performance.now(),held=0,shown=false;const end=()=>{box.remove();nav.classList.remove('pose');done()};
  const f=now=>{
   const dt=Math.min(50,now-last);last=now;t+=dt;if(t>HOLD&&t-dt<=HOLD&&!ready()&&held<8000){t=HOLD;held+=dt}
   const W=innerWidth,H=innerHeight,icon=nav.querySelector('[data-v=jour] svg'),r=icon?.getBoundingClientRect(),s0=8;
   const fly=t>HOLD?1:0,fx=fly&&g.ease(g.lin(t,930,LAND-40)),fy=fly&&g.ease(g.lin(t,960,LAND)),fs=fly&&g.ease(g.lin(t,930,LAND));
   const s1=r?r.width/24:s0*1.08,s=s0*(s1/s0)**fs*(1+(r&&t>LAND?g.hit(t,LAND,.2):0)),x=g.mix(W/2,r?r.x+r.width/2:W/2,fx),y=g.mix(H*.42,r?r.y+r.height/2:H*.42,fy),l=g.place(x,y,s),w=g.mix(2,1.8,fs)*s;
   if(t>1080&&!shown){shown=true;replay()}
   sol.style.opacity=1-g.lin(t,1080,1300);if(!r)svg.style.opacity=1-g.lin(t,1080,1300);svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
   const a=g.ease(g.lin(t,60,540));
   svg.innerHTML=(held>450&&t<=HOLD?g.comet(l,w,held-450):g.wave(l[0],t,20,20,56)+(a>0?g.line(g.cut(l,0,a),w):'')+g.ring(l[0],2.3*s,w,g.sp(t,0,.36,.62))+g.ring(l[4],2.3*s,w,g.sp(t,490,.36,.55))+g.wave(l[4],t,500,24,62))+g.word('Mapstep',W/2,H*.42+140,46,t,420,20,HOLD)+(r&&t>LAND?g.wave([x,y],t,LAND,12,30,3):'');
   if(t>LAND&&r){nav.classList.remove('pose')}
   t<(r?2050:1320)?requestAnimationFrame(f):end();
  };
  box.onpointerdown=()=>{if(ready()){t=Math.max(t,3000);sol.style.opacity=0;svg.innerHTML=''}};
  requestAnimationFrame(n=>{last=n;f(n)});
 });
})();
/* l'écran découvert joue son arrivée à ce moment-là, pas derrière le rideau */
function replay(){if(!V.classList.contains('enter'))return;V.classList.remove('enter');N.classList.remove('tabhop');void V.offsetWidth;bornAt=performance.now();V.style.setProperty('--age','0ms');V.classList.add('enter');clearTimeout(bornT);bornT=setTimeout(()=>V.classList.remove('enter'),ENTRY)}

/* ---- la journée avance : l'étape qui vient se réveille ---- */
function stepOn(d){
 if(d.date!==today_()||!timed(d)||!d.steps.length)return;const n=nextIndex(d),c=nowIndex(d),day=id+d.date,key=`${n},${c}`,was=ls.get('avance',null);
 if(was?.day!==day||was.key!==key)ls.set('avance',{day,key});if(geste.calm.matches)return;
 if(n<0&&c<0)return void opened.then(()=>goodDay(d));
 if(was?.day!==day||was.key===key)return;
 opened.then(()=>setTimeout(()=>{const l=document.querySelector('.line:not(.compact)');if(!l||curDay()!==d)return;l.classList.add('avance');setTimeout(()=>l.classList.remove('avance'),2200)},V.classList.contains('enter')?Math.max(0,ENTRY-ageOf(bornAt)):0));
}

/* ---- la journée est finie : sa ligne se plie et devient le M. Une fois par jour ---- */
/* marche estimée d'après les trajets de la journée, en kilomètres */
function walked(d){
 const on=l=>!l?0:l.mode==='walk'?l.min:(l.legs||[]).reduce((n,x)=>n+(x.mode==='walking'?x.min:0),0),w=hasHome(d)&&wayHome(d);
 return(d.steps.reduce((n,s,i)=>n+on(leg(before_(d,i),s)),0)+(w?on(leg(w.from,w.to)):0))*4.5/60;
}
/* la ligne d'une journée, stations nommées, se parcourt en vert puis se plie et devient le M ; rend de quoi dessiner l'instant t */
function folding(svg,names,more){
 const g=geste,T0=1500,n=names.length,ys=names.map((_,i)=>n>1?40+288*i/(n-1):184),blend=k=>k<=0?'var(--ink)':k>=1?'var(--go)':`color-mix(in oklab,var(--go) ${(k*100).toFixed(1)}%,var(--ink))`;
 return t=>{
  const e=g.ease(g.lin(t,280,1180)),gy=g.mix(40,328,e),turn=[0,135,45,180],when=[0,130,70,0],grow=g.sp(t,T0+120,.8,.95),len=[130,98.99,98.99,130],root=g.sp(t,T0,.85,.9);
  /* chaque segment tourne autour de son articulation, comme un mètre pliant */
  let p=[g.mix(60,110,root),g.mix(328,210,root)];const m=[p];turn.forEach((a,i)=>{const q=(-90+a*g.sp(t,T0+when[i],.85,.74))*Math.PI/180,L=g.mix(72,len[i],grow);p=[p[0]+Math.cos(q)*L,p[1]+Math.sin(q)*L];m.push(p)});
  const w=g.mix(10,20,grow),done=t>=1180,col=done?blend(t<T0?1:1-g.ease(g.lin(t,T0+500,T0+1250))):'var(--ink)',r=g.mix(10,23,grow),rw=g.mix(5,20,grow),tick=y=>280+900*Math.sqrt((y-40)/288/2)*(y<184?1:0)+(y>=184?900*(1-Math.sqrt((1-(y-40)/288)/2)):0);
  const stop=(q,y,end)=>{const at=tick(y),c=t>=at?(done?col:'var(--go)'):'var(--ink)',k=1+g.hit(t,at,.22);return g.ring(q,end?r:10,end?rw:5,end?k:k*(1-g.ease(g.lin(t,1300,1500))),c)+(t<T0+200?g.wave(q,t,at,12,30,4):'')};
  svg.innerHTML=g.line(m,w,col)+(e>0&&!done?g.line([[60,40],[60,gy]],10,'var(--go)')+g.dot([60,gy],13*Math.sin(e*Math.PI),.25):'')
  +ys.slice(1,-1).map(y=>t<1500?stop([60,y],y):'').join('')+stop(m[0],328,1)+stop(m[4],40,1)
  +names.map((x,i)=>{const k=g.ease(g.lin(t,1260+i*30,1480+i*30));return k<1?`<text x="${92-10*k}" y="${ys[i]+7}" font-size="21" font-weight="600" opacity="${1-k}">${esc(x)}</text>`:''}).join('')
  +g.dot(m[4],13*g.sp(t,T0+1120,.42,.5))+g.wave(m[4],t,T0+1130,34,84,7)+(more?more(t,T0):'');
 };
}
function goodDay(d){
 const l=d.steps.filter(s=>typeOf(s)!=='move'),g=geste;if(!l.length||ls.get('belle','')===d.date||document.hidden||S.open||edit||$('#belle')||!T||curDay()!==d||!$('.dayview'))return;ls.set('belle',d.date);
 const cutName=s=>s.length>24?s.slice(0,23).trim()+'…':s,all=[...(leaving(d)?['Hôtel']:[]),...l.map(s=>cutName(s.name)),...(hasHome(d)?['Hôtel']:[])];
 /* neuf arrêts au plus : au-delà, un échantillon régulier */
 const names=all.length>9?Array.from({length:9},(_,i)=>all[Math.round(i*(all.length-1)/8)]):all,km_=Math.round(walked(d)),first=cap(few(l.length,'un step','steps'));
 const box=document.createElement('div');box.id='belle';box.innerHTML=`<svg viewBox="0 0 360 400" aria-hidden="true"></svg><p class="sr" role="status">Belle journée. ${first}${km_?`, environ ${km_} km à pied`:''}.</p>`;document.body.append(box);
 /* une journée qui a un tracé : l'écran reste et propose de la partager, jusqu'à la réponse */
 const offer=poster.good(d)&&!poster.seen(d.date);if(offer){box.setAttribute('role','dialog');box.tabIndex=-1;box.setAttribute('aria-label','Belle journée');box.insertAdjacentHTML('beforeend',`<div class="offre_" inert><button class="big">${ic('share',20)} Partager ma journée</button><button class="plain">Plus tard</button></div>`)}
 const svg=box.firstChild,draw=folding(svg,names,(t,T0)=>g.word('Belle journée.',180,318,33,t,T0+1230,26)
  +(t>T0+1600?`<text x="180" y="350" text-anchor="middle" font-size="18" style="fill:var(--mute)" opacity="${g.lin(t,T0+1650,T0+1950)}">${first}${km_?`, environ ${Math.round(km_*g.out(g.lin(t,T0+1700,T0+2700)))} km à pied`:''}</text>`:''));
 const t0=performance.now();let off=false;const close=()=>{if(off)return;off=true;V.inert=N.inert=false;removeEventListener('keydown',esc_);box.classList.add('part');setTimeout(()=>box.remove(),350)},esc_=e=>{if(e.key==='Escape')close()};box.onclick=e=>{const go=e.target.closest('.offre_ .big');close();if(go)poster.open(d.date)};
 if(offer){V.inert=N.inert=true;addEventListener('keydown',esc_)}let shown=false;const show=()=>{if(shown||!offer)return;shown=true;const o=box.querySelector('.offre_');o.inert=false;o.classList.add('la_');box.focus({preventScroll:true})};
 const f=now=>{const t=Math.max(0,now-t0);draw(Math.min(t,4800));if(off)return;if(t>3400)show();if(t<4800)requestAnimationFrame(f);else if(!offer)setTimeout(close,1600)};draw(0);requestAnimationFrame(f);
}
