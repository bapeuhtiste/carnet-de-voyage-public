/* Voyage d'exemple : trois jours à Lisbonne, à explorer puis à supprimer. T.sample le signale. */
function samplePlan(){
 const from=nowMin()<16*60?today_():add(today_(),1),d=n=>add(from,n),st=(cat,name,time,lat,lng,duration,x={})=>({cat,name,time,lat,lng,duration,...x});
 const who={'p-toi':1,'p-lea':1,'p-tom':1},pay=(uid,n,date,what,by,eur)=>({uid,at:Date.now()-n*6e4,date,what,by,sum:{n:eur,cur:'EUR',rate:1,eur},split:{mode:'egal',parts:{...who}}});
 return{sample:true,name:'Exemple : Lisbonne',city:'Lisbonne',lat:38.7139,lng:-9.1394,currency:'EUR',checklist:['Passeport ou carte d’identité','Chaussures confortables','Crème solaire'],info:[{title:'Transports',text:'Une carte rechargeable sert dans le métro, le tram et le bus.'}],
  people:[{uid:'p-toi',name:myName()||'Moi'},{uid:'p-lea',name:'Léa'},{uid:'p-tom',name:'Tom'}],
  costs:[pay('ex-a',4,d(0),'Appartement','p-toi',21600),pay('ex-b',3,d(0),'Courses','p-tom',3420),pay('ex-c',2,d(0),'Déjeuner à Alfama','p-lea',5760)],
  wishes:[{cat:'Visite',name:'Elevador de Santa Justa',lat:38.7121,lng:-9.1394},{cat:'Pause',name:'Jardim da Estrela',lat:38.7146,lng:-9.1597}],
  days:[{date:d(0),title:'Alfama et Baixa',steps:[st('Visite','Castelo de São Jorge','09:30',38.7139,-9.1335,'1 h 30',{tip:'Belle vue sur la ville depuis les remparts.'}),st('Visite','Miradouro de Santa Luzia','11:15',38.7116,-9.1303,'30 min'),st('Restaurant','Déjeuner à Alfama','12:30',38.7118,-9.1275,'1 h'),st('Musée','Museu do Aljube','14:15',38.71018,-9.13255,'1 h'),st('Visite','Praça do Comércio','16:00',38.7075,-9.1364,'45 min')]},
   {date:d(1),title:'Belém',steps:[st('Visite','Mosteiro dos Jerónimos','10:00',38.6979,-9.2061,'1 h 30'),st('Restaurant','Pastéis de Belém','12:00',38.6975,-9.2032,'45 min'),st('Musée','MAAT','14:00',38.6959,-9.1938,'1 h 30'),st('Visite','Torre de Belém','16:30',38.6916,-9.2160,'45 min')]},
   {date:d(2),title:'Sintra',steps:[st('Visite','Palácio da Pena','10:00',38.7876,-9.3906,'2 h'),st('Restaurant','Déjeuner à Sintra','13:00',38.7973,-9.3905,'1 h'),st('Visite','Quinta da Regaleira','14:30',38.7963,-9.3960,'1 h 30')]}]};
}
const sampleButton=()=>`<button class="wide" data-a="sample">${ic('trip',20)} Voir un voyage d’exemple</button>`;
/* essai sans compte : seul le voyage d'exemple s'ouvre, il reste sur l'appareil. T.sample vaut 'essai' dès qu'on y a changé quelque chose */
const guest=()=>!!T?.sample&&locked();
const sampleKeys=()=>{const l=local();return Object.keys(l).filter(k=>l[k].sample)};
const tryButton=()=>`<button class="wide" data-a="sample">${sampleKeys().some(k=>local()[k].sample==='essai')?'Reprendre mon essai':'Essayer sans compte'}</button>`;
const sampleBar=()=>!T?.sample?'':guest()?`<div class="samplebar"><span><b>Exemple</b>, sans compte</span><span class="row"><button class="on" data-a="signup">Créer un compte</button><button class="x_" data-a="tryleave" aria-label="Quitter l’essai">✕</button></span></div>`:`<div class="samplebar"><span><b>Voyage d’exemple</b>, à explorer</span><button data-a="sampleend">Supprimer</button></div>`;
/* ce qui a besoin d'un compte pendant l'essai */
const NEED_ACCOUNT={group:'inviter tes proches',startgroup:'inviter tes proches',locktrip:'protéger un voyage par un mot de passe',dup:'garder plusieurs voyages'};
function accountFirst(a){if(!NEED_ACCOUNT[a]||!guest())return false;sheetWith('Il te faut un compte',`<p>Crée un compte gratuit pour ${NEED_ACCOUNT[a]}.</p><button class="big" data-a="signup">Créer un compte</button>`);return true}
/* retire de l'appareil les exemples jamais modifiés */
function dropSamples(){const l=local(),gone=sampleKeys().filter(k=>l[k].sample!=='essai');for(const k of gone){delete l[k];localStorage.removeItem('check-'+k)}if(gone.length)ls.set('trips',l);for(const k of gone){forget(k);if(k===id){run++;closeStream();closeMap();T=null;id=''}}}
/* à la connexion : un exemple modifié pendant l'essai rejoint le compte, les autres partent */
function endTrial(){const had=sampleKeys().length;dropSamples();const l=local(),kept=sampleKeys();for(const k of kept)l[k].sample=true;if(kept.length)ls.set('trips',l);if(T?.sample)T.sample=true;return had&&kept.length}
/* le soir, l'exemple commence demain : on montre le programme, plus parlant que « Départ demain » */
const openTry=async k=>{await open_(k);if(T&&!T.days.some(d=>d.date===today_())){tab='prog';render();scrollTo(0,0)}};
function openSample(){
 if(locked())dropSamples();const old=sampleKeys()[0];if(old)return openTry(old);
 const l=local(),k='ex'+Date.now();l[k]=samplePlan();ensureIds(l[k]);if(!ls.set('trips',l))return;ls.set('moi-'+k,'p-toi');vaultSoon();openTry(k);
}
function endSample(){if(!T?.sample)return;const l=local(),k=id;if(shared(k))return document.querySelector('[data-a=remove]')?.click();delete l[k];ls.set('trips',l);setSync(k);forget(k);home();vaultSoon();toast('Exemple supprimé. À toi de créer ton voyage.')}
Object.assign(wishActions,{sample:openSample,sampleend:endSample,tryleave:()=>{home();scrollTo(0,0)}});
