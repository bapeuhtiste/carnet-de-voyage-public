/* mettre Mapstep sur l'écran d'accueil : explications iPhone, iPad et Android ; bouton direct quand le navigateur le permet */
const installed=()=>!!navigator.standalone||matchMedia('(display-mode:standalone)').matches;
const mobileOs=()=>/android/i.test(navigator.userAgent)?'android':/iphone|ipad|ipod/i.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1?'ios':'';
let askInstall=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();askInstall=e});
addEventListener('appinstalled',()=>{askInstall=null;if(S.open&&S.querySelector('.install'))S.close();toast('Mapstep est sur ton écran d’accueil.');if(!T&&!locked())home()});
const HOWTO={
 ios:['iPhone et iPad',['Ouvre mapstep.app dans <b>Safari</b>.',`Touche <b>Partager</b> ${ic('share',20)}. Si tu ne le vois pas, touche d’abord <b>•••</b>.`,'Choisis <b>Sur l’écran d’accueil</b>, en descendant dans la liste.','Laisse <b>Ouvrir comme app web</b> activé s’il est proposé, puis touche <b>Ajouter</b>.']],
 android:['Android',['Ouvre mapstep.app dans <b>Chrome</b>.','Touche le menu <b>⋮</b>, en haut à droite.','Choisis <b>Ajouter à l’écran d’accueil</b> ou <b>Installer l’application</b>.','Confirme avec <b>Installer</b>.']]};
const howTo=k=>`<div class="install"><h3>${HOWTO[k][0]}</h3><ol>${HOWTO[k][1].map(x=>`<li><span>${x}</span></li>`).join('')}</ol></div>`;
const installRow=()=>installed()||!mobileOs()?'':`<button class="info" data-a="install">${ic('phone')}<span><b>Mettre sur l’écran d’accueil</b><small>Pour ouvrir Mapstep comme une app.</small></span>${ic('next',18)}</button>`;
function installSheet(){
 const me=mobileOs()||'ios',other=me==='ios'?'android':'ios';
 S.innerHTML=`<h2 tabindex="-1" autofocus>Mettre sur l’écran d’accueil</h2><p>Mapstep s’ouvre alors en plein écran, comme une app.</p>${askInstall?'<button class="big" data-a="installnow">Installer Mapstep</button>':''}${howTo(me)}${ACCOUNTS?'<p><small>À la première ouverture depuis l’icône, connecte-toi si on te le demande. Tes voyages reviennent avec ton compte.</small></p>':''}<details class="more"><summary>${HOWTO[other][0]}</summary>${howTo(other)}</details><button class="ghost" data-a="close">Fermer</button>`;
 S.staying=null;if(!S.open)S.showModal();S.scrollTop=0;
}
/* iPhone et iPad : une fois le clavier fermé, l'écran peut rester décalé sans que ça se voie, et les doigts tombent à côté des boutons. Un pixel de défilement le recale */
let unstuck=0;
function unstick(){
 if(mobileOs()!=='ios')return;clearTimeout(unstuck);unstuck=setTimeout(()=>{if(document.activeElement?.matches('input:not([type=radio],[type=checkbox]),textarea,select'))return;
  const y=scrollY,b=document.body.style,was=b.minHeight;b.minHeight='calc(100vh + 2px)';scrollTo(0,y+1);requestAnimationFrame(()=>{scrollTo(0,y);b.minHeight=was})},300);
}
document.addEventListener('focusout',unstick);S.addEventListener('close',unstick);
async function installNow(){const e=askInstall;if(!e)return;askInstall=null;e.prompt();const r=await e.userChoice.catch(()=>null);if(r?.outcome==='accepted')S.close();else installSheet()}
Object.assign(accountActions,{install:installSheet,installnow:installNow});
