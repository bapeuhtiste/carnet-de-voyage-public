/* Coucher du soleil : l'heure sur chaque journée, et l'idée de finir par un point de vue, un pont ou un parc.
   Tout se calcule sur l'appareil ; seul le fuseau horaire d'une ville est demandé, une fois (voir zone). */
/* minutes du coucher, à l'heure du lieu ; null si le fuseau est inconnu ou si le soleil ne se couche pas */
const sunMemo=new Map();
function sunsetUtc(date,lat,lng){
 const r=Math.PI/180,n=Math.round(Date.parse(date+'T12:00Z')/864e5-10957.5+.0008),j=n-lng/360,m=(357.5291+.98560028*j)%360,c=1.9148*Math.sin(m*r)+.02*Math.sin(2*m*r)+.0003*Math.sin(3*m*r),l=(m+c+282.9372)%360,noon=2451545+j+.0053*Math.sin(m*r)-.0069*Math.sin(2*l*r),
  dec=Math.asin(Math.sin(l*r)*Math.sin(23.4397*r)),h=(Math.sin(-.833*r)-Math.sin(lat*r)*Math.sin(dec))/(Math.cos(lat*r)*Math.cos(dec));
 return Math.abs(h)>1?null:new Date((noon+Math.acos(h)/r/360-2440587.5)*864e5);
}
const zoneName=p=>inLondon(p)?'Europe/London':tzones[tzKey(p)]||'';
function sunset(d){
 const p=ferieSpot(d),tz=p&&zoneName(p);if(!tz)return null;const k=[d.date,p.lat,p.lng,tz].join();if(sunMemo.has(k))return sunMemo.get(k);
 let out=null;try{const u=sunsetUtc(d.date,+p.lat,+p.lng),t=u&&localTime(+u,tz);out=t&&t.slice(0,10)===d.date?toMin(t.slice(11,16)):null}catch{}
 sunMemo.set(k,out);return out;
}
const sunLine=d=>{const m=d.date>=today_()?sunset(d):null;return m==null?'':`${ic('sunset',18)} <span class="sr">Soleil jusqu’à </span>${sunClock(m)}`};
const sunClock=m=>oclock(m).replaceAll(' ','\u00a0');
/* ---- finir la journée au soleil couchant ---- */
const VIEWS=/\bhill\b|colline|belvedere|panorama|point de vue|viewpoint|mirador|miradouro|lookout|rooftop|\bpont\b|bridge|\bponte\b|\bpuente\b|brucke|\bparcs?\b|\bparks?\b|\bjardins?\b|\bgardens?\b|\bplages?\b|\bbeach\b|\bquais?\b|\bquay\b|\bpier\b|\bjetee\b|\bvieux port\b|harbour|falaise|\bcliffs?\b|\bphare\b|promenade|\blac\b|\blake\b|waterfront|south ?bank|\bbutte\b|montmartre|trocadero/,
 NOVIEW=/notting|covent|\bzoo\b|botani|\bkew\b|madison square|sky garden|hyde park corner|parc des expo|\bdisney|\bbateau|croisiere|cruise/,PARKS=/\bparcs?\b|\bparks?\b|\bjardins?\b|\bgardens?\b/;
const GOLD=35,FREE=180;
/* encore ouvert au coucher : un parc sans horaires connus n'est pas proposé */
function openLate(d,s,from,to){
 const h=hoursOf(s)?.h;if(!h)return!(PARKS.test(norm(s.name))||s.cat==='Pause');
 const l=slots(h,d.date,s);return!!l&&l.some(([a,b])=>a<=from&&b>=to);
}
/* la meilleure idée du jour : {s,steps,at,free,sun} ou null */
function sunIdea(d){
 const sun=d.nosun||edit||!timed(d)?null:sunset(d);if(sun==null||sun<15.5*60||sun>21.75*60)return null;
 const at=Math.floor((sun-GOLD)/5)*5,now=schedule(d),view=s=>typeOf(s)==='out'&&VIEWS.test(norm(s.name))&&!NOVIEW.test(norm(s.name));if(d.date===today_()&&nowMin()>at-30)return null;
 if(d.steps.some((s,i)=>view(s)&&now[i]<=sun&&now[i]+stay(s)>=sun-30))return null;
 const meals=d.steps.map((s,i)=>typeOf(s)==='eat'?i:-1).filter(i=>i>=0),bad=alertsOf(d).length,out=[];
 for(const i of movable(d)){
  const s=d.steps[i];if(!view(s)||s.booking||!openLate(d,s,at,sun))continue;
  const rest=d.steps.filter(x=>x!==s);
  /* la suivante reprend le moment de celle qui part, sinon la journée commencerait trop tôt */
  if(moment(s)&&rest[i]&&!moment(rest[i])&&typeOf(rest[i])!=='move')rest[i]={...rest[i],time:s.time};
  for(let j=i+1;j<=rest.length;j++){
   if(!rest.slice(0,j).some(x=>typeOf(x)!=='move')||rest.slice(j).some(x=>!['eat','move'].includes(typeOf(x))))continue;
   const steps=[...rest.slice(0,j),{...s,time:clock(at)},...rest.slice(j)],day={...d,_of:d,steps},t=schedule(day),p=before_(day,j),ready=t[j-1]+stay(steps[j-1])+(leg(p,s)?.min??999),free=at-ready;
   if(free<0||free>FREE||meals.some(k=>{const n=steps.findIndex(x=>x.uid?x.uid===d.steps[k].uid:x.name===d.steps[k].name&&x.lat===d.steps[k].lat);return n<0||Math.abs(t[n]-now[k])>30})||alertsOf(day).length>bad||t.at(-1)+stay(steps.at(-1))>23*60)continue;
   out.push({s,steps,at,free,sun,before:steps.slice(j+1).some(x=>typeOf(x)==='eat')});
  }
 }
 return out.sort((a,b)=>a.free-b.free)[0]||null;
}
/* conseils d'une journée, du plus important au plus léger : un seul est montré, les autres d'une touche */
let tipsOpen='';
const sunBox=d=>{const x=sunIdea(d);return x?`<button class="info movebox" data-a="sunset">${ic('sunset')}<span><b>${esc(x.s.name)} au coucher du soleil ?</b><small>${x.before?'En y passant avant le dîner':'En y passant en dernier'}</small></span>${ic('next',18)}</button>`:''};
function paintTips(d,alerts){
 const l=$('#sunline');if(l)put(l,sunLine(d));const e=$('#tips');if(!e)return;
 const all=[dayWarn(d,alerts||alertsOf(d)),whenBox(d),...(edit?[]:[ferieBox(d),lunchBox(d),sunBox(d)])].filter(Boolean),n=all.length-1,key=id+d.date,open=tipsOpen===key;
 put(e,(open?all:all.slice(0,1)).join('')+(n>0?`<button class="plain moretips" data-a="tips" aria-expanded="${open}">${open?'Montrer un seul conseil':n>1?`Et ${n} autres conseils`:'Et un autre conseil'}</button>`:''));
}
let sunPlan=null;
function sunSheet(d){
 const x=sunIdea(d);if(!x)return paintTips(d);sunPlan={x,d,trip:T,was:JSON.stringify(d.steps)};
 const day={...d,_of:d,steps:x.steps},t=schedule(day);
 S.innerHTML=`<div id="sunbox"><h2 tabindex="-1" autofocus>${esc(x.s.name)} au soleil couchant</h2><p>Tu y serais vers ${sunClock(x.at)}. Le soleil se couche à ${sunClock(x.sun)}.</p><div class="sunpic" aria-hidden="true"><i></i></div>
 <div class="choice"><h3>${cap(onDate(d))}, dans ce nouvel ordre</h3><ol class="order">${x.steps.map((s,i)=>`<li><small>${hm(fixedTime(day,i))||hm(Math.round(t[i]/5)*5%1440)}</small><b>${esc(s.name)}</b>${s.name===x.s.name&&hour(s)===clock(x.at)?'<em>au coucher</em>':''}</li>`).join('')}</ol></div>
 ${x.free>=45?`<p><small>Il te resterait environ ${mins(Math.round(x.free/15)*15)} libres avant d’y aller.</small></p>`:''}${hoursOf(x.s)?.h?'':'<p><small>Vérifie que le lieu est accessible le soir.</small></p>'}
 <button class="big" data-a="sunyes">Adopter cet ordre</button><button class="ghost" data-a="sunno">Garder mon ordre</button></div>`;if(!S.open)S.showModal();S.scrollTop=0;
}
const dayBoxActions={
 tips:()=>{const d=curDay(),k=id+d.date;tipsOpen=tipsOpen===k?'':k;paintTips(d);$('.moretips')?.focus({preventScroll:true})},
 ferie:()=>ferieSheet(curDay()),
 sunset:()=>sunSheet(curDay()),
 sunyes:()=>{const p=sunPlan;sunPlan=null;S.close();if(!p||T!==p.trip||JSON.stringify(p.d.steps)!==p.was||!T.days.includes(p.d))return toast('Le programme a changé entre-temps. Recommence.');
  const undo=undoTrip();p.d.steps=p.x.steps;save();render();toast(`« ${p.x.s.name} » au coucher du soleil.`,undo)},
 sunno:()=>{const p=sunPlan;sunPlan=null;S.close();if(!p||T!==p.trip||!T.days.includes(p.d))return;p.d.nosun=true;save();render()}
};
