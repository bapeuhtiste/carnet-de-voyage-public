/* Album photo du voyage : l'app garde seulement le lien. Les photos restent chez Apple ou Google. */
const ALBUM_HOSTS=[[/(^|\.)(icloud|apple)\.com$/,'iCloud'],[/^photos\.(app\.goo\.gl|google\.com)$/,'Google Photos']];
/* retrouve le lien dans un texte collé ; un autre site est refusé, même s'il vient d'un membre */
function albumOf(text){
 for(const x of String(text??'').match(/https:\/\/[^\s<>"«»]+/gi)||[])try{const u=new URL(x);if(u.username||u.password||u.port)continue;const h=ALBUM_HOSTS.find(([r])=>r.test(u.hostname));if(h&&(u.pathname.length>1||u.hash.length>1))return{url:u.href,by:h[1]}}catch{}
 return null;
}
const albumLine=()=>{const a=albumOf(T.album);return lineBtn('album','photo','Album photo',a?`Sur ${a.by}`:'Rassemble les photos de tous')};
/* voyage terminé : le lien s'ouvre directement */
const albumEnd=()=>{const a=albumOf(T.album);return`<h2>Photos</h2>`+(a?`<a class="info" href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">${ic('photo')}<span><b>Ouvrir l’album</b><small>Sur ${a.by}</small></span>${ic('next',18)}</a>`:albumLine())};
function albumSheet(){
 const a=albumOf(T.album);if(!a)return albumForm();
 S.innerHTML=`<h2 tabindex="-1" autofocus>Album photo</h2><p>L’album est sur ${a.by}.${shared(id)?' Tous les membres du voyage voient ce lien.':''}</p><a class="btn big" href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">Ouvrir l’album</a><button class="ghost" data-a="albumedit">Changer le lien</button><button class="ghost danger" data-a="albumdrop">Retirer du voyage</button><button class="ghost" data-a="close">Fermer</button>`;S.staying=null;if(!S.open)S.showModal();S.scrollTop=0;
}
function albumForm(){
 const a=albumOf(T.album),k=id;
 secureForm(a?'Changer le lien':'Album photo',`${a?'':`<p>Crée un album partagé dans Photos ou Google Photos, puis colle son lien ici.${shared(id)?' Tous les membres du voyage le retrouveront.':''}</p>`}<label class="field"><span>Lien de l’album</span><input name="link" inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false" required placeholder="https://"></label>
 <details class="more"><summary>Avec iCloud (iPhone, iPad)</summary><p>Dans l’app Photos, crée un album partagé et choisis le partage par lien. Copie ensuite le lien de l’album.</p></details>
 <details class="more"><summary>Avec Google Photos</summary><p>Dans l’album, touche « Partager », puis « Créer un lien ». Active « Collaborer » pour que chacun puisse ajouter ses photos.</p></details>
 <p><small>Les photos restent chez Apple ou Google, pas dans Mapstep. Selon les réglages de l’album, toute personne qui a le lien peut les voir.</small></p>`,'Enregistrer',async v=>{
  const x=albumOf(v.link);if(!x)throw refuse('Ce lien n’est pas celui d’un album iCloud ou Google Photos.');if(id!==k||!T)throw refuse('Rouvre le voyage, puis réessaie.');
  return()=>{if(id!==k||!T)return;T.album=x.url;save();render();toast('Album ajouté au voyage.')}});
}
Object.assign(groupActions,{album:albumSheet,albumedit:albumForm,
 albumdrop:()=>{const old=T.album,k=id;delete T.album;save();S.close();render();toast('Lien retiré. L’album et ses photos existent toujours.',()=>{if(id!==k||!T)return;T.album=old;save();render()})}});
