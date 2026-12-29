/* Jours fériés nationaux, pays par pays, calculés sans réseau. Un pays absent de la table n'affiche rien.
   mois/jour ; E+n : n jours après Pâques (O+n : Pâques orthodoxe) ; 5/L1 : 1er lundi de mai ; 5/L9 : dernier lundi ; « =nom » facultatif.
   Un « ~ » devant une date : tombée un week-end, elle est aussi chômée le lundi suivant ; « ~~ » en tête : toutes les dates du pays. */
const FERIES={
 fr:'1/1 E+1 5/1 5/8=Victoire_de_1945 E+39 E+50 7/14=Fête_nationale 8/15 11/1 11/11=Armistice_de_1918 12/25',
 gb:'~~ 1/1 E-2 5/L1 5/L9 12/25 12/26',
 'gb-eng':'E+1 8/L9','gb-wls':'E+1 8/L9','gb-sct':'~~ 1/2 8/L1 11/30=Saint-André','gb-nir':'~~ E+1 3/17=Saint-Patrick 7/12=Bataille_de_la_Boyne 8/L9',
 it:'E+0 1/1 1/6 E+1 4/25=Libération 5/1 6/2=Fête_de_la_République 8/15 10/4=Saint-François 11/1 12/8 12/25 12/26',
 es:'1/1 1/6 E-2 5/1 8/15 10/12=Fête_nationale 11/1 12/6=Jour_de_la_Constitution 12/8 12/25',
 pt:'E+0 1/1 E-2 4/25=Jour_de_la_Liberté 5/1 E+60 6/10=Fête_nationale 8/15 10/5=Jour_de_la_République 11/1 12/1=Restauration_de_l’indépendance 12/8 12/25',
 de:'1/1 E-2 E+1 5/1 E+39 E+50 10/3=Unité_allemande 12/25 12/26',
 at:'1/1 1/6 E+1 5/1 E+39 E+50 E+60 8/15 10/26=Fête_nationale 11/1 12/8 12/25 12/26',
 ch:'1/1 E+1 E+39 E+50 8/1=Fête_nationale 12/25',
 be:'E+0 E+49 1/1 E+1 5/1 E+39 E+50 7/21=Fête_nationale 8/15 11/1 11/11=Armistice_de_1918 12/25',
 nl:'E+0 E+49 1/1 E+1 4/27=Fête_du_Roi E+39 E+50 12/25 12/26',
 lu:'1/1 E+1 5/1 5/9=Journée_de_l’Europe E+39 E+50 6/23=Fête_nationale 8/15 11/1 12/25 12/26',
 mc:'1/1 1/27=Sainte-Dévote E+1 5/1 E+39 E+50 E+60 8/15 11/1 11/19=Fête_nationale 12/8 12/25',
 ie:'1/1 2/B=Sainte-Brigitte 3/17=Saint-Patrick E+1 5/L1 6/L1 8/L1 10/L9 12/25 12/26',
 dk:'E+0 E+49 1/1 E-3 E-2 E+1 E+39 E+50 12/25 12/26',
 se:'E+0 E+49 1/1 1/6 E-2 E+1 5/1 E+39 6/6=Fête_nationale 6/20+S=Saint-Jean 10/31+S 12/25 12/26',
 no:'E+0 E+49 1/1 E-3 E-2 E+1 5/1 5/17=Fête_nationale E+39 E+50 12/25 12/26',
 fi:'E+0 E+49 1/1 1/6 E-2 E+1 5/1 E+39 6/20+S=Saint-Jean 10/31+S 12/6=Fête_de_l’Indépendance 12/25 12/26',
 is:'E+0 E+49 1/1 E-3 E-2 E+1 4/19+J=Premier_jour_de_l’été 5/1 E+39 E+50 6/17=Fête_nationale 8/L1 12/25 12/26',
 pl:'E+0 E+49 1/1 1/6 E+1 5/1 5/3=Jour_de_la_Constitution E+60 8/15 11/1 11/11=Fête_de_l’Indépendance 12/24 12/25 12/26',
 cz:'1/1 E-2 E+1 5/1 5/8=Victoire_de_1945 7/5=Saints_Cyrille_et_Méthode 7/6=Jan_Hus 9/28=Saint-Venceslas 10/28=Fête_nationale 11/17=Liberté_et_démocratie 12/24 12/25 12/26',
 sk:'5/8=Victoire_de_1945 9/15=Notre-Dame_des_Sept_Douleurs 1/1 1/6 E-2 E+1 5/1 7/5=Saints_Cyrille_et_Méthode 8/29=Soulèvement_national 11/1 12/24 12/25 12/26',
 hu:'E+0 E+49 1/1 3/15=Révolution_de_1848 E-2 E+1 5/1 E+50 8/20=Fête_nationale 10/23=Révolution_de_1956 11/1 12/24 12/25 12/26',
 si:'E+0 E+49 1/1 1/2 2/8=Jour_de_la_Culture E+1 4/27=Jour_de_la_Résistance 5/1 5/2 6/25=Fête_nationale 8/15 10/31=Fête_de_la_Réforme 11/1 12/25 12/26',
 hr:'E+0 1/1 1/6 E+1 5/1 E+60 5/30=Fête_nationale 6/22=Lutte_antifasciste 8/5=Jour_de_la_Victoire 8/15 11/1 11/18=Jour_du_Souvenir 12/25 12/26',
 ro:'O+0 O+49 1/1 1/2 1/6 1/7=Saint-Jean 1/24=Union_des_principautés O-2 O+1 5/1 6/1=Jour_de_l’Enfant O+50 8/15 11/30=Saint-André 12/1=Fête_nationale 12/25 12/26',
 bg:'~~ O-1=Samedi_saint O+0 1/1 3/3=Fête_nationale O-2 O+1 5/1 5/6=Saint-Georges 5/24=Culture_et_alphabet 9/6=Jour_de_l’Unification 9/22=Fête_de_l’Indépendance 12/24 12/25 12/26',
 gr:'1/1 1/6 O-48 3/25=Fête_nationale O-2 O+1 5/1 O+50 8/15 10/28=Jour_du_Non 12/25 12/26',
 cy:'O+0 1/1 1/6 O-48 3/25=Fête_nationale_grecque 4/1=Fête_nationale O-2 O+1 5/1 O+50 8/15 10/1=Fête_de_l’Indépendance 10/28=Jour_du_Non 12/25 12/26',
 mt:'1/1 2/10=Naufrage_de_saint_Paul 3/19=Saint-Joseph E-2 3/31=Jour_de_la_Liberté 5/1 6/7=Sette_Giugno 6/29=Saints_Pierre_et_Paul 8/15 9/8=Notre-Dame_des_Victoires 9/21=Fête_de_l’Indépendance 12/8 12/13=Jour_de_la_République 12/25',
 ee:'E+0 E+49 1/1 2/24=Fête_de_l’Indépendance E-2 5/1 6/23=Jour_de_la_Victoire 6/24=Saint-Jean 8/20=Restauration_de_l’indépendance 12/24 12/25 12/26',
 lv:'E+0 1/1 E-2 E+1 5/1 ~5/4=Restauration_de_l’indépendance 6/23=Veille_de_la_Saint-Jean 6/24=Saint-Jean ~11/18=Fête_nationale 12/24 12/25 12/26 12/31=Saint-Sylvestre',
 lt:'E+0 1/1 2/16=Fête_nationale 3/11=Restauration_de_l’indépendance E+1 5/1 6/24=Saint-Jean 7/6=Couronnement_de_Mindaugas 8/15 11/1 11/2=Jour_des_Morts 12/24 12/25 12/26',
 ad:'E-48=Carnaval 1/1 1/6 3/14=Jour_de_la_Constitution E-2 E+1 5/1 E+50 8/15 9/8=Fête_nationale 11/1 12/8 12/25 12/26',
 us:'1/1 1/L3=Martin_Luther_King 2/L3=Presidents’_Day 5/L9=Memorial_Day 6/19=Juneteenth 7/4=Fête_nationale 9/L1=Labor_Day 10/L2=Columbus_Day 11/11=Veterans_Day 11/J4=Thanksgiving 12/25',
 ca:'~1/1 E-2 7/1=Fête_du_Canada 9/L1=Fête_du_travail ~12/25',
 mx:'1/1 2/L1=Jour_de_la_Constitution 3/L3=Benito_Juárez 5/1 9/16=Fête_de_l’Indépendance 11/L3=Révolution_mexicaine 12/25',
 br:'1/1 E-2 4/21=Tiradentes 5/1 9/7=Fête_de_l’Indépendance 10/12=Notre-Dame_d’Aparecida 11/2=Jour_des_Morts 11/15=Jour_de_la_République 11/20=Conscience_noire 12/25',
 jp:'1/1 1/L2=Passage_à_l’âge_adulte 2/11=Fondation_du_Japon 2/23=Anniversaire_de_l’Empereur 3/EQ=Équinoxe 4/29=Jour_de_Shōwa 5/3=Jour_de_la_Constitution 5/4=Jour_de_la_Nature 5/5=Jour_des_Enfants 7/L3=Jour_de_la_Mer 8/11=Jour_de_la_Montagne 9/L3=Respect_des_aînés 9/EQ=Équinoxe 10/L2=Jour_du_Sport 11/3=Jour_de_la_Culture 11/23=Fête_du_Travail',
 au:'~~ 1/1 1/26=Fête_nationale E-2 E+1 4/25=Anzac_Day 12/25 12/26',
 nz:'~~ 1/1 1/2 2/6=Waitangi E-2 E+1 4/25=Anzac_Day 6/L1=Anniversaire_du_Roi 10/L4 12/25 12/26',
 za:'1/1 3/21=Droits_de_l’homme E-2 E+1 4/27=Jour_de_la_Liberté 5/1 6/16=Jour_de_la_Jeunesse 8/9=Journée_des_Femmes 9/24=Jour_du_Patrimoine 12/16=Réconciliation 12/25 12/26'
};
const FETES={'1/1':'Jour de l’an','1/6':'Épiphanie','5/1':'Fête du travail','8/15':'Assomption','11/1':'Toussaint','12/8':'Immaculée Conception','12/24':'Veille de Noël','12/25':'Noël','12/26':'Lendemain de Noël','10/31+S':'Toussaint',
 '-48':'Lundi pur','+0':'Pâques','+49':'Pentecôte','-3':'Jeudi saint','-2':'Vendredi saint','+1':'Lundi de Pâques','+39':'Ascension','+50':'Lundi de Pentecôte','+60':'Fête-Dieu'};
/* « au Royaume-Uni », « en Italie » */
const EN_PAYS={fr:'en France',gb:'au Royaume-Uni',it:'en Italie',es:'en Espagne',pt:'au Portugal',de:'en Allemagne',at:'en Autriche',ch:'en Suisse',be:'en Belgique',nl:'aux Pays-Bas',lu:'au Luxembourg',mc:'à Monaco',ie:'en Irlande',dk:'au Danemark',se:'en Suède',no:'en Norvège',fi:'en Finlande',is:'en Islande',pl:'en Pologne',cz:'en Tchéquie',sk:'en Slovaquie',hu:'en Hongrie',si:'en Slovénie',hr:'en Croatie',ro:'en Roumanie',bg:'en Bulgarie',gr:'en Grèce',cy:'à Chypre',mt:'à Malte',ee:'en Estonie',lv:'en Lettonie',lt:'en Lituanie',ad:'en Andorre',us:'aux États-Unis',ca:'au Canada',mx:'au Mexique',br:'au Brésil',jp:'au Japon',au:'en Australie',nz:'en Nouvelle-Zélande',za:'en Afrique du Sud'};
const GB_PART={england:'eng',wales:'wls',cymru:'wls',scotland:'sct','northern ireland':'nir'};
const isoOf=(y,m,d)=>`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`,weekday_=x=>new Date(x+'T12:00Z').getUTCDay();
function easter(y){const a=y%19,b=y/100|0,c=y%100,h=(19*a+b-(b>>2)-((b-((b+8)/25|0)+1)/3|0)+15)%30,l=(32+2*(b%4)+2*(c>>2)-h-c%4)%7,m=(a+11*h+22*l)/451|0,n=h+l-7*m+114;return isoOf(y,n/31|0,n%31+1)}
/* calendrier julien, 13 jours d'écart jusqu'en 2099 */
function easterOrtho(y){const d=(19*(y%19)+15)%30,e=(2*(y%4)+4*(y%7)-d+34)%7,n=d+e+114;return add(isoOf(y,n/31|0,n%31+1),13)}
const LETTER={L:1,J:4,S:6};
function dateOf(rule,y){
 let m;if(m=rule.match(/^([EO])([+-]\d+)$/))return add(m[1]==='E'?easter(y):easterOrtho(y),+m[2]);
 if(m=rule.match(/^(\d+)\/EQ$/))return isoOf(y,+m[1],Math.floor((+m[1]===3?20.8431:23.2488)+.242194*(y-1980))-Math.floor((y-1980)/4));
 if(m=rule.match(/^(\d+)\/([LJ])(\d)$/)){const w=LETTER[m[2]],n=+m[3];if(n<9){const f=isoOf(y,+m[1],1);return add(f,(w-weekday_(f)+7)%7+7*(n-1))}const z=isoOf(y,+m[1],new Date(Date.UTC(y,+m[1],0)).getUTCDate());return add(z,-((weekday_(z)-w+7)%7))}
 if(m=rule.match(/^(\d+)\/(\d+)\+([JS])$/)){const f=isoOf(y,+m[1],+m[2]);return add(f,(LETTER[m[3]]-weekday_(f)+7)%7)}
 /* Irlande : 1er février si c'est un vendredi, sinon le premier lundi */
 if(rule==='2/B')return weekday_(isoOf(y,2,1))===5?isoOf(y,2,1):dateOf('2/L1',y);
 m=rule.split('/');return isoOf(y,+m[0],+m[1]);
}
const MATARIKI={2026:'07-10',2027:'06-25',2028:'07-14',2029:'07-06',2030:'06-21',2031:'07-11',2032:'07-02'},ferieMemo=new Map();
/* tous les fériés d'une année : {date:nom} */
function feriesOf(cc,y,part=''){
 const k=cc+part+y;if(ferieMemo.has(k))return ferieMemo.get(k);
 const out={},late=[],read=text=>{if(!text)return;const all=text.startsWith('~~ ');for(const x of text.replace('~~ ','').split(' ')){const[r,name]=x.split('='),rule=r.replace('~',''),d=dateOf(rule,y);out[d]??=name?.replaceAll('_',' ')||FETES[rule]||FETES[rule.replace(/^[EO](?=[+-])/,'')]||'';if((all||r!==rule)&&!/^[EO]/.test(rule))late.push(d)}};
 read(FERIES[cc]);if(part)read(FERIES[cc+'-'+part]);if(cc==='nz'&&MATARIKI[y])out[`${y}-${MATARIKI[y]}`]='Matariki';
 const taken=n=>n in out,push=(d,n)=>{while(taken(d)||[0,6].includes(weekday_(d)))d=add(d,1);out[d]=n};
 for(const d of late.sort())if([0,6].includes(weekday_(d))&&!(cc==='au'&&/-04-25$/.test(d)))push(d,out[d]);
 if(cc==='za')for(const d of Object.keys(out))if(weekday_(d)===0&&!taken(add(d,1)))push(d,out[d]);
 if(cc==='mc')for(const d of Object.keys(out))if(weekday_(d)===0&&!/-01-27$/.test(d))push(d,out[d]);
 if(cc==='jp')for(const d of Object.keys(out).sort())if(weekday_(d)===0){let x=add(d,1);while(taken(x))x=add(x,1);out[x]='Jour chômé'}
 if(cc==='jp')for(const d of Object.keys(out)){const x=add(d,1);if(!taken(x)&&taken(add(d,2))&&weekday_(x))out[x]='Jour chômé'}
 if(cc==='us')for(const d of Object.keys(out)){const w=weekday_(d);if(w===0||w===6)out[add(d,w?-1:1)]??=out[d]}
 if(cc==='nl'){const d=y+'-04-27';if(weekday_(d)===0){out[add(d,-1)]=out[d];delete out[d]}}
 ferieMemo.set(k,out);return out;
}
/* le férié d'une journée du voyage, d'après la ville de ce jour : {name,where} ou null */
const ferieSpot=d=>{const b=baseOf(d);return b&&placed(b)?b:d.steps.find(s=>placed(s)&&typeOf(s)!=='move')||null};
function ferie(d){
 const p=ferieSpot(d),a=p?address(p):null,cc=a?.country_code||(T.country&&T.cc||'').toLowerCase();if(!FERIES[cc])return null;
 const part=cc==='gb'?GB_PART[norm(a?.state)]||'':'',y=+d.date.slice(0,4),l={...feriesOf(cc,y+1,part),...feriesOf(cc,y,part)};if(!(d.date in l))return null;
 return{name:l[d.date],where:EN_PAYS[cc]};
}
/* pays et fuseau de chaque ville du voyage, demandé une fois puis gardé sur l'appareil ; après un échec, pas de nouvel essai avant 5 min */
let ferieRun=0;const ferieAsk=new Map();
async function ferieZones(){
 const me=++ferieRun,trip=T;for(const d of trip.days){const p=ferieSpot(d);if(!p||inLondon(p)||address(p).country_code&&zoneName(p)||!navigator.onLine)continue;const k=(+p.lat).toFixed(1)+','+(+p.lng).toFixed(1);const old=ferieAsk.get(k);if(old&&old.done&&old.at>Date.now()-3e5)continue;if(!old||old.done){const x={at:Date.now()};x.job=zone(p).finally(()=>x.done=true);ferieAsk.set(k,x)}await ferieAsk.get(k).job;if(me!==ferieRun||T!==trip)return;paintFeries()}
}
const ferieChip=d=>`<i class="ferie_" data-ferie="${esc(d.date)}" ${d.date>=today_()&&ferie(d)?'':'hidden'}>Férié</i>`;
function paintFeries(){
 V.querySelectorAll('[data-ferie]').forEach(e=>{const d=T.days.find(x=>x.date===e.dataset.ferie);if(d)e.hidden=!(d.date>=today_()&&ferie(d))});
 if(onDay())paintTips(curDay());
}
/* lieux dont les horaires peuvent changer : musées, restaurants, et tout ce qui a des horaires connus */
const toVerify=d=>d.steps.filter(s=>['Visite','Musée','Activité','Pause','Restaurant','Supermarché'].includes(s.cat)&&placed(s)&&(['in','eat'].includes(typeOf(s))||hoursOf(s)?.h));
function ferieBox(d){
 const f=d.date>=today_()&&ferie(d);if(!f)return'';const n=toVerify(d).length;
 return`<button class="info movebox" data-a="ferie">${ic('alert')}<span><b>${cap(onDate(d))} est férié ${f.where}</b><small>${n?`${n>1?`${n} lieux à vérifier, leurs`:'Un lieu à vérifier, ses'} horaires peuvent changer`:'Magasins et transports peuvent changer d’horaires'}</small></span>${ic('next',18)}</button>`;
}
function ferieSheet(d){
 const f=ferie(d);if(!f)return;const l=toVerify(d),site=s=>/^https?:\/\//i.test(hoursOf(s)?.site)?hoursOf(s).site:'';
 S.innerHTML=`<div id="feriebox"><h2 tabindex="-1" autofocus>${f.name?esc(f.name):cap(onDate(d))+' est férié'}</h2><p>${cap(onDate(d))} est un jour férié ${f.where}. Certains lieux ferment ou changent d’horaires, et les transports peuvent être plus rares.</p>
 ${l.length?`<h3>À vérifier</h3>${l.map(s=>`<a class="info" target="_blank" rel="noopener" href="${esc(site(s)||`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.name+', '+whereOf(d))}`)}">${ic(stepIcon(s))}<span><b>${esc(s.name)}</b><small>${site(s)?'Voir son site':'Chercher ses horaires'}</small></span>${ic('out',18)}</a>`).join('')}`:''}
 <button class="ghost" data-a="close">Fermer</button></div>`;if(!S.open)S.showModal();S.scrollTop=0;
}
