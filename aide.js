/* Signaler un problème : prépare un e-mail. Rien ne part tout seul, et rien du voyage n'y est mis. */
const VERSION='108',faults=[];
/* seulement le type d'erreur et sa place dans le code : le message pourrait citer le voyage */
const fault=(e,f,l)=>{const at_=f?`${String(f).split('/').pop().split('?')[0]}:${l||0}`:(String(e?.stack||'').match(/([\w-]+\.js)[^:\s)]*:(\d+)/)||[]).slice(1).join(':');faults.push(`${e?.name||'Erreur'} ${at_}`.trim());faults.splice(0,faults.length-3)};
addEventListener('error',e=>{if(e.error)fault(e.error,e.filename,e.lineno)});addEventListener('unhandledrejection',e=>fault(e.reason));
function deviceInfo(){
 const u=navigator.userAgent,os=mobileOs()==='android'?'Android '+(u.match(/Android ([\d.]+)/)?.[1]||''):/iPhone/.test(u)?'iPhone, iOS '+(u.match(/OS (\d+[_\d]*)/)?.[1]||'').replace(/_/g,'.'):mobileOs()==='ios'?'iPad':/Mac/.test(u)?'Mac':/Windows/.test(u)?'Windows':'Autre',nav=/EdgA?\//.test(u)?'Edge':/SamsungBrowser/.test(u)?'Samsung Internet':/Firefox|FxiOS/.test(u)?'Firefox':/Chrome|CriOS/.test(u)?'Chrome':/Safari|AppleWebKit/.test(u)?'Safari':'Autre';
 return[['Version',VERSION],['Appareil',os.trim()],['Navigateur',nav+(u.match(/(?:Version|Chrome|CriOS|Firefox|FxiOS)\/(\d+)/)?.[1]?' '+u.match(/(?:Version|Chrome|CriOS|Firefox|FxiOS)\/(\d+)/)[1]:'')],['Écran',`${innerWidth} x ${innerHeight}`],['Ouvert depuis l’icône',installed()?'oui':'non'],['Réseau',navigator.onLine?'oui':'non'],...(faults.length?[['Erreurs',faults.join(', ')]]:[])];
}
function reportSheet(){
 if(!CONTACT)return;const info=deviceInfo().map(x=>x.join(' : ')).join('\n');
 S.innerHTML=`<h2 tabindex="-1" autofocus>Signaler un problème</h2><label class="field"><span>Que s’est-il passé ?</span><textarea id="pb" rows="5" maxlength="1500" placeholder="Ce que tu faisais, et ce qui n’a pas marché"></textarea></label><p>Ces informations sont ajoutées pour nous aider. Rien de tes voyages n’est envoyé.</p><pre class="tech">${esc(info)}</pre><a class="btn big" id="pbsend">Ouvrir l’e-mail</a><button class="ghost" data-a="pbcopy">Copier le message</button><p><small>Pas d’application e-mail ? Copie le message et envoie-le à ${esc(CONTACT)}. Tu peux y joindre une capture d’écran.</small></p><button class="ghost" data-a="close">Fermer</button>`;
 const a=$('#pb'),go=$('#pbsend'),put=()=>{S.report=`${a.value.trim()||'(décris le problème ici)'}\n\n---\n${info}\n`;go.href=`mailto:${CONTACT}?subject=${encodeURIComponent('Mapstep : un problème')}&body=${encodeURIComponent(S.report)}`};a.oninput=put;put();
 S.staying=null;if(!S.open)S.showModal();S.scrollTop=0;
}
Object.assign(accountActions,{report:reportSheet,pbcopy:b=>navigator.clipboard.writeText(S.report).then(()=>b.textContent='Copié ✓').catch(()=>toast('Copie impossible sur cet appareil.'))});
