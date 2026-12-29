/* Le bouton qui passe de la version actuelle à la version 53, rangée dans v53/, et retour. Les deux lisent les mêmes voyages et le même compte.
   Ce fichier existe dans les deux dossiers : la première ligne et l'onglet retrouvé changent. */
const OTHER={url:'v53/',nav:'Ancienne',line:'Ancienne version',text:'La version 53, avec les mêmes voyages.'};
ICONS.swap='<path d="M4 9h15M15 5l4 4-4 4M20 16H5M9 12l-4 4 4 4"/>';
const swapButton=()=>`<button data-a="swap" aria-label="Passer à : ${OTHER.line.toLowerCase()}">${ic('swap',24)}${OTHER.nav}</button>`;
const swapLine=()=>lineBtn('swap','swap',OTHER.line,OTHER.text);
/* le jour ouvert est gardé d'une version à l'autre ; le bouton étant dans Outils, l'autre version s'ouvre sur la journée */
let there=null;try{there=JSON.parse(sessionStorage.getItem('bascule'));sessionStorage.removeItem('bascule')}catch{}
/* l'essai sans compte se rouvre aussi : au démarrage, seul un voyage de compte s'ouvre tout seul */
const tryAgain=()=>there&&locked()&&!location.hash&&local()[there.id]?.sample?there.id:'';
function backThere(){const g=there;there=null;if(!g||g.id!==id)return;if(T.days.some(d=>d.date===g.sel))sel=g.sel;if(['jour','prog','voyage','outils'].includes(g.tab))tab=g.tab}
Object.assign(accountActions,{swap:()=>{try{if(T)sessionStorage.setItem('bascule',JSON.stringify({id,sel,tab:tab==='carte'?'jour':tab==='outils'?'prog':tab}))}catch{}location.href=OTHER.url}});
