/* Chercher dans son voyage : étapes, envies, notes, réservations, infos pratiques et liste à préparer. Les codes protégés n'y sont jamais. */
let seekLast={trip:'',q:''};
const seekWords=t=>norm(t).replace(/[’']/g,' ').split(/[^a-z0-9€]+/).filter(Boolean);
/* une lettre de trop, en moins ou différente, à partir de quatre lettres */
function almost(a,b){
 if(a.length<4||Math.abs(a.length-b.length)>1)return false;let i=0;while(i<a.length&&a[i]===b[i])i++;
 return a.slice(i+1)===b.slice(i+1)||a.slice(i+1)===b.slice(i)||a.slice(i)===b.slice(i+1);
}
/* 0 : le nom commence par la recherche ; 9 : trouvé ailleurs ; -1 : rien. loose accepte une faute de frappe */
function seekRank(q,name,rest,loose){
 const n=norm(name),nw=seekWords(name),rw=rest.flatMap(seekWords),hit=(l,x)=>l.some(w=>w.startsWith(x)||x.length>3&&w.includes(x)||loose&&almost(x,w));
 if(!q.every(x=>hit(nw,x)||hit(rw,x)))return-1;const inName=q.filter(x=>hit(nw,x)).length;
 return inName===q.length?n.startsWith(q.join(' '))?0:1:inName?5:9;
}
/* le bout de texte qui contient le mot cherché, quand ce n'est pas le nom */
function seekBit(q,name,texts){
 const nw=seekWords(name),miss=q.filter(x=>!nw.some(w=>w.includes(x)));if(!miss.length)return'';
 for(const t of texts){const i=norm(t).indexOf(miss[0]);if(!t||i<0)continue;const a=i>34?t.lastIndexOf(' ',i-18)+1:0;return(a?'… ':'')+t.slice(a,a+90).trim()+(t.length>a+90?' …':'')}return'';
}
function seekAll(text){
 const q=seekWords(text);if(!q.length)return[];
 const items=[...T.days.flatMap((d,n)=>{const at_=schedule(d);return d.steps.map((s,i)=>{const f=fixedTime(d,i);return{go:'etape',v:n+'-'+i,s,name:s.name,cats:[s.cat],texts:[s.tip,s.booking,s.address,s.hours,s.desc,s.story,s.about],where:`${cap(fr(d.date,{weekday:'long',day:'numeric',month:'long'}))}, ${f?'à':'vers'} ${hm(f||Math.round(at_[i]/5)*5%1440)}`,at:n*1440+at_[i]}})}),
  ...T.days.map((d,n)=>d.title||d.city?{go:'jour',v:d.date,icon:'days',name:d.title||d.city,cats:[],texts:[d.city],where:cap(fr(d.date)),at:n*1440}:null),
  ...wishes().map((s,i)=>({go:'envie',v:i,s,name:s.name,cats:[s.cat],texts:[s.tip,s.booking,s.address,s.about],where:'Dans tes envies',at:1e6+i})),
  ...T.info.map((x,i)=>({go:'info',v:i,icon:'info',name:x.title,cats:[],texts:[x.text],where:'Infos pratiques',at:2e6+i})),
  ...T.checklist.map((x,i)=>({go:'liste',v:i,icon:'check',name:x,cats:[],texts:[],where:'À préparer',at:3e6+i}))].filter(Boolean);
 const find=loose=>items.map(x=>({...x,r:seekRank(q,x.name||'',[...x.cats,...x.texts].filter(Boolean),loose)})).filter(x=>x.r>=0).sort((a,b)=>a.r-b.r||a.at-b.at).slice(0,40);
 let l=find(false);if(!l.length)l=find(true);return l.map(x=>({...x,bit:seekBit(q,x.name||'',x.texts.filter(Boolean))}));
}
function seekSheet(){
 if(seekLast.trip!==id)seekLast={trip:id,q:''};
 S.innerHTML=`<div class="seek_"><h2>Chercher</h2><label class="seekbox">${ic('find',21)}<input type="search" autofocus autocomplete="off" enterkeyhint="search" aria-label="Chercher dans le voyage" placeholder="Un lieu, une note…" value="${esc(seekLast.q)}"></label><div id="seekout" role="status"></div></div>`;
 S.staying=null;S.showModal();S.scrollTop=0;let pics=0;const i=S.querySelector('.seekbox input'),show=()=>{seekLast.q=i.value;const l=seekAll(i.value);
  $('#seekout').innerHTML=l.length?l.map(x=>`<button class="info" data-a="seekgo" data-v="${esc(x.v)}" data-seek="${x.go}">${x.s?thumb(x.s,'rond'):ic(x.icon)}<span><b>${esc(x.name)}</b><small>${esc(x.where)}</small>${x.bit?`<small class="bit_">${esc(x.bit)}</small>`:''}</span>${ic('next',18)}</button>`).join(''):i.value.trim()?`<p>Rien dans ce voyage pour « ${esc(i.value.trim())} ».</p>`:'';clearTimeout(pics);pics=setTimeout(()=>{if(S.querySelector('.seek_'))photos()},350)};
 i.oninput=show;i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();S.querySelector('#seekout button')?.click()}};show();i.focus({preventScroll:true});i.select();
}
Object.assign(handActions,{seek:seekSheet,seekgo:(b,v)=>{const go=b.dataset.seek;
 if(go==='etape'){const[n,i]=v.split('-').map(Number),d=T.days[n];sel=d.date;shown=d.date;edit=false;render();return sheet(d,i)}
 if(go==='envie')return wishSheet(+v);
 S.close();if(go==='jour')return viewActions.openday(b,v);if(go==='liste')return viewActions.toprep();
 part='infos';render();setTimeout(()=>V.querySelector(`[data-a=info][data-v="${v}"]`)?.click(),60)}});
