/* Modèles de journées proposés dans l'onglet « Explorer ». Lieux et rues : © les contributeurs d'OpenStreetMap.
   Un step : [nom, type, latitude, longitude, heure, durée, conseil, à réserver].
   chemins : la rue suivie jusqu'au step suivant (tracé compressé), et sa longueur en km ; vide quand on prend un transport. */
const MODELES=[
 {id:"lisbonne-alfama",title:"Alfama sans se presser",city:"Lisbonne",cc:"PT",lat:38.7139,lng:-9.1394,cur:"EUR",look:"corail",days:[
  {title:"Alfama et Baixa",steps:[
   ["Castelo de São Jorge","Visite",38.7139,-9.1335,"09:30","1 h 30","Arrive à l’ouverture, avant la foule.","Billet à prendre"],
   ["Miradouro de Santa Luzia","Pause",38.7116,-9.1303,"11:15","30 min"],
   ["Déjeuner à Alfama","Restaurant",38.7118,-9.1275,"12:15","1 h","Éloigne-toi des grandes places pour trouver une petite salle."],
   ["Cathédrale de Lisbonne","Visite",38.7098,-9.1326,"14:00","45 min"],
   ["Praça do Comércio","Visite",38.7075,-9.1364,"15:15","45 min","Finis au bord du Tage."]],
   chemins:[["mehkFfzvv@pBuAz@\\z@Me@uEfAwA\\gEj@CF[",0.4],["ozgkFjgvv@Ef@`@F[}BP}@oAiANYa@}Ah@}@^yC[S",0.4],["q{gkFpuuv@pBtAAxBpCzE~A~@b@bB^NVrHWnB",0.6],["kngkFtuvv@@dCn@i@fAT[xH|AUBbCf@hCh@OHf@xCt@",0.6]]}]},
 {id:"lisbonne-3-jours",title:"Trois jours, trois ambiances",city:"Lisbonne",cc:"PT",lat:38.7139,lng:-9.1394,cur:"EUR",look:"soleil",days:[
  {title:"Alfama et Baixa",steps:[
   ["Praça do Comércio","Visite",38.7075,-9.1364,"10:00","30 min"],
   ["Cathédrale de Lisbonne","Visite",38.7098,-9.1326,"11:00","45 min"],
   ["Déjeuner à Alfama","Restaurant",38.7118,-9.1275,"12:30","1 h"],
   ["Castelo de São Jorge","Visite",38.7139,-9.1335,"14:30","1 h 30","","Billet à prendre"],
   ["Miradouro da Graça","Pause",38.7164,-9.1316,"17:00","45 min","Reste pour la lumière de fin de journée."]],
   chemins:[["u`gkFfmwv@yCu@Ig@i@Ng@iCCcC}ATZyHgAUo@h@AeC",0.6],["kngkFtuvv@VoBWsH_@Oc@cB_B_AqC{E@yBqBuA",0.6],["q{gkFpuuv@ZR_@xCi@|@`@|AOX`@h@sAzBz@nAE~AWfBgAzAd@pE{@L{@]qBtA",0.7],["mehkFfzvv@pBuAz@\\z@M_@_FsBeDk@DyBqAsBJkCfAmFx@g@f@",0.8]]},
  {title:"Belém",steps:[
   ["Monastère des Hiéronymites","Visite",38.6979,-9.2061,"10:00","1 h 30","Fermé le lundi.","Billet à prendre"],
   ["Pastéis de Belém","Restaurant",38.6975,-9.2032,"12:00","45 min","Il y a de la place à l’intérieur : la file dehors est surtout pour emporter."],
   ["Musée MAAT","Musée",38.6959,-9.1938,"14:00","1 h 15"],
   ["Monument aux Découvertes","Visite",38.6936,-9.2057,"16:00","30 min"],
   ["Tour de Belém","Visite",38.6916,-9.216,"17:00","30 min","Très belle même sans entrer."]],
   chemins:[["}bekFf`ew@h@Q_@cE|@aAMwBe@ERoC",0.3],["uaekF`odw@`A}Ko@}GjEo@y@{MLy@UuHu@UBa@YGpBi@nAgD@\\l@@Ko@",1.1],["_xdkFftbw@Jn@m@AYtDVlFdAnFDlB}@NdAnP^BD^QBbCnRh@vHpCw@JpA\\I",1.3],["qjdkFv~dw@]HLjAwCHKTvBpQ~@rVb@XRnDdEbBnCrF",1.1]]},
  {title:"Sintra",steps:[
   ["Palais national de Pena","Visite",38.7876,-9.3906,"10:00","2 h","Le billet donne une heure d’entrée.","Créneau à réserver"],
   ["Déjeuner à Sintra","Restaurant",38.7973,-9.3905,"13:00","1 h"],
   ["Quinta da Regaleira","Visite",38.7963,-9.396,"14:30","1 h 30","","Billet à prendre"]],
   chemins:[["",0],["crxkFraix@h@`@XKfA`BnApEAnBfFn@|AtAoClFu@|CaBlAFPaACJ`@",0.8]]}]},
 {id:"porto",title:"Porto, du haut vers le fleuve",city:"Porto",cc:"PT",lat:41.1494,lng:-8.6108,cur:"EUR",look:"bleu",days:[
  {title:"Du centre à Gaia",steps:[
   ["Librairie Lello","Visite",41.1469,-8.6148,"09:30","45 min","","Créneau à réserver"],
   ["Tour des Clercs","Visite",41.1458,-8.6139,"10:30","45 min"],
   ["Gare de Porto-São Bento","Visite",41.1456,-8.6104,"11:30","20 min","Regarde les azulejos du hall."],
   ["Déjeuner à Ribeira","Restaurant",41.1409,-8.613,"12:30","1 h 15"],
   ["Pont Dom-Luís","Visite",41.14,-8.6094,"14:15","30 min","Traverse par le bas, reviens par le haut."],
   ["Caves de Vila Nova de Gaia","Visite",41.137,-8.6134,"15:00","1 h 30","","Visite à réserver"]],
   chemins:[["qnczF`rqs@dBeDj@DRo@d@F",0.2],["ehczFxkqs@m@mGA_APBQmHlAaA",0.4],["ggczF~ups@rANAb@x@NG|@xHbLl@_@|AjCdF}B`CW",0.7],["uibzFzeqs@ODMw@HsAMDq@_CE{Aa@MQcBNsBcB_AoABDdA`NiC",0.7],["_dbzFxops@~I{BbD|EDf@pC`Cl@?_@vBN\\w@UnA^UlDkEvAp@lC",0.9]]}]},
 {id:"rome",title:"Rome antique et baroque",city:"Rome",cc:"IT",lat:41.8967,lng:12.4822,cur:"EUR",look:"vert",days:[
  {title:"La Rome antique",steps:[
   ["Colisée","Visite",41.8902,12.4922,"09:00","1 h 30","Le même billet ouvre le Forum et le Palatin.","Créneau à réserver"],
   ["Forum romain","Visite",41.8925,12.4853,"10:45","1 h 30"],
   ["Déjeuner à Monti","Restaurant",41.895,12.492,"12:45","1 h"],
   ["Piazza del Campidoglio","Visite",41.8934,12.4828,"14:15","30 min"],
   ["Panthéon de Rome","Visite",41.8986,12.4769,"15:15","45 min","","Billet à prendre"]],
   chemins:[["cst~Fe{fkA|Al@oAtCKdDi@SeBnJm@JgB|BwAlFmCzG",0.8],["mcu~FkpekA~AmEuBoB_@aA_Aa@aAkFOFwDeUaAV",0.7],["oqu~F_zfkA`AWvDdUNGtA~G}GlNr@|A`@HDr@x@H`Ax@XfB]HBj@",1.0],["uhu~Fm`ekAmAfD_@GIp@wBjBPdAsAlBDlAi@B{CrEeI`@e@fAMfBqABAtAcDX[^@r@`AE",1.0]]},
  {title:"Fontaines et places",steps:[
   ["Fontaine de Trevi","Visite",41.9009,12.4833,"08:30","30 min","Viens tôt, c’est là qu’elle est la plus calme."],
   ["Piazza di Spagna","Visite",41.9058,12.4823,"09:30","30 min"],
   ["Villa Borghèse","Pause",41.9128,12.4852,"10:30","1 h 15"],
   ["Piazza del Popolo","Visite",41.9107,12.4763,"12:15","20 min"],
   ["Déjeuner vers la piazza Navona","Restaurant",41.8995,12.4722,"13:15","1 h"],
   ["Piazza Navona","Visite",41.8992,12.4731,"14:30","30 min"],
   ["Château Saint-Ange","Visite",41.9031,12.4663,"15:30","1 h 15","Belle vue depuis la terrasse."]],
   chemins:[["kwv~FwcekAg@s@oBNmCiB_@LG[eA`DaDSwDjAuE~CIe@QD",0.7],["kvw~Fy}dkA}@eACcAi@[eH|BqAzAkCvFOMyAlCc@PyCuFoCp@wFqT_BcB",1.2],["kby~FunekAp@h@AdAaDdJuA~JH`BpIvU^fD`FqA",1.0],["uux~FowckAJt@z@YM}@n@SRpAnAU|\\hC^PN~@zDhBtCnCrDjJXOPp@vDiBJ^`B{@jBx@xAA",1.5],["{nv~Fs~bkA|@CD_D",0.1],["wlv~FwcckAIl@wBH@lBiCy@eOtHf@bD]rApAtMs@OEb@qCc@ObAHbDl@?",1.1]]}]},
 {id:"barcelone",title:"Tout Gaudí en un jour",city:"Barcelone",cc:"ES",lat:41.3874,lng:2.1686,cur:"EUR",look:"soleil",days:[
  {title:"Sur les pas de Gaudí",steps:[
   ["Sagrada Família","Visite",41.4036,2.1744,"09:00","1 h 30","Les billets se prennent en ligne.","Créneau à réserver"],
   ["Casa Milà","Visite",41.3953,2.1619,"11:15","1 h 15","","Billet à prendre"],
   ["Déjeuner dans l’Eixample","Restaurant",41.3925,2.163,"12:45","1 h"],
   ["Casa Batlló","Visite",41.3917,2.1649,"14:00","1 h","","Billet à prendre"],
   ["Parc Güell","Visite",41.4145,2.1527,"16:00","1 h 30","Prends un transport pour y monter.","Créneau à réserver"]],
   chemins:[["{tu{FqvgLOqAd@o@h@?bClDLpAh@EhBnC@z@|@XpBrCN`A`@BlBpCRvAh@G`BdCNQh@b@lAzBvEbYn@DzBhDNrAj@EjBlCPzAf@MpBrC",1.7],["c_t{FqgeL`@l@`@Ut@vApIaLrAjB",0.4],["cns{FwmeLsAkBxBuChAmCXQLR",0.3],["",0]]}]},
 {id:"paris-marais",title:"Le Marais et les îles",city:"Paris",cc:"FR",lat:48.8566,lng:2.3522,cur:"EUR",look:"corail",days:[
  {title:"Le Marais et les îles",steps:[
   ["Hôtel de ville de Paris","Visite",48.8564,2.3525,"10:00","15 min"],
   ["Musée Carnavalet","Musée",48.8574,2.3622,"10:45","1 h 30","Les collections permanentes sont gratuites. Fermé le lundi."],
   ["Déjeuner rue des Rosiers","Restaurant",48.8573,2.359,"12:30","45 min"],
   ["Place des Vosges","Pause",48.8556,2.3655,"13:45","45 min"],
   ["Île Saint-Louis","Visite",48.8517,2.3568,"15:00","45 min"],
   ["Cathédrale Notre-Dame de Paris","Visite",48.853,2.3499,"16:00","1 h","L’entrée est gratuite."]],
   chemins:[["ofeiHmrjMw@]MSLw@_Ak@~DeXS[pAaKoDeC_AiCkCuB",0.9],["eneiHmilMjCtBr@nB{CnJ",0.3],["ameiHwvkMxCaJq@}BwAkAfD}NLcBRe@vAj@j@qB",0.7],["cbeiHq~lMJWxAp@]pDhA`@Kd@`B|@g@jBTTUrAfCzByB~QpOjMPHJi@",1.1],["ejdiHaikMgFdSDf@WLn@`EEdAoBrJ",0.6]]}]},
 {id:"paris-montmartre",title:"Montmartre avant tout le monde",city:"Paris",cc:"FR",lat:48.8566,lng:2.3522,cur:"EUR",look:"vert",days:[
  {title:"Montmartre",steps:[
   ["Sacré-Cœur de Montmartre","Visite",48.8867,2.3431,"08:30","45 min","La place du Tertre est encore vide à cette heure."],
   ["Place du Tertre","Visite",48.8865,2.3408,"09:30","20 min"],
   ["Musée de Montmartre","Musée",48.8878,2.3406,"10:00","1 h"],
   ["Moulin de la Galette","Visite",48.8873,2.337,"11:15","15 min"],
   ["Déjeuner rue des Abbesses","Restaurant",48.8848,2.3363,"12:00","1 h"],
   ["Cimetière de Montmartre","Visite",48.8878,2.3302,"13:30","45 min"]],
   chemins:[["{dkiHeuhMjARB|Ad@d@Hz@a@nDuAN@dAb@L",0.3],["mckiH}ehMqAaA{Co@ChDWR",0.2],["wkkiHqchMRBQhCYJqBfHJdAfF`DA^",0.4],["ohkiHgmgMMjDbDfBfAsCvF`Cn@aB",0.4],["ixjiHghgMiChK~GdHiCfQm@dAmCf@_FfH}BkD",1.0]]}]},
 {id:"amsterdam",title:"Au fil des canaux",city:"Amsterdam",cc:"NL",lat:52.3728,lng:4.8936,cur:"EUR",look:"nuit",days:[
  {title:"Les canaux et les musées",steps:[
   ["Rijksmuseum","Musée",52.36,4.8852,"09:00","2 h 30","","Créneau à réserver"],
   ["Déjeuner au Negen Straatjes","Restaurant",52.3702,4.885,"12:15","1 h"],
   ["Maison d’Anne Frank","Musée",52.3752,4.884,"13:45","1 h 15","Billets seulement en ligne, à prendre longtemps avant.","Créneau à réserver"],
   ["Jordaan","Visite",52.3745,4.88,"15:15","1 h","Flâne sans plan, les petits canaux sont les plus beaux."],
   ["Place du Dam","Visite",52.3731,4.8926,"16:45","20 min"]],
   chemins:[["}pq~Hucy\\}E{FqGpPiD~BaA~AqC}BsI{TiDnHaBrAkPi@",1.5],["wps~H_by\\iWkAMxBwAc@qAnFk@g@",0.7],["ept~Hm{x\\dB|AzANRbB_AAx@jGgB~@t@hF",0.4],["gkt~Hgcx\\u@iFfB_Ay@kG~@FSuANSGuFl@yEtAsDf@oJPwJoA{@XkH`AuD`@P",1.1]]}]},
 {id:"londres",title:"La Tamise à pied",city:"Londres",cc:"GB",lat:51.5074,lng:-0.1278,cur:"GBP",look:"bleu",days:[
  {title:"De Westminster à Tower Bridge",steps:[
   ["Big Ben","Visite",51.5007,-0.1246,"09:30","20 min"],
   ["London Eye","Visite",51.5033,-0.1196,"10:00","45 min","","Créneau à réserver"],
   ["Tate Modern","Musée",51.5076,-0.0994,"11:15","1 h 15","Les collections permanentes sont gratuites."],
   ["Borough Market","Restaurant",51.5055,-0.091,"12:45","1 h","Fermé le lundi."],
   ["Tour de Londres","Visite",51.5081,-0.0759,"14:15","2 h","","Billet à prendre"],
   ["Tower Bridge","Visite",51.5055,-0.0754,"16:30","30 min"]],
   chemins:[["awiyHtiW@oDi@EVmV}MmB",0.6],["ofjyHbiVoFoA_H{D{EqHaDaMgBwR`@oAE{BuAsR`@eTIyHXcA[_FbBFH{EP@",1.8],["ickyHtlRQAJsHnBMh@u@o@kBnC_]nD_@EeBfAmAGc@",0.8],["ktjyHvwPOcH]oBeDoBLDRkFZ{AaAm@JoJuASS_Ck@}^eB|@uAmAF[dANXe@bBaLg@S",1.4],["e`kyHh|Mf@RpAgL?t@dDpB@b@VQz@f@",0.4]]}]},
 {id:"seville",title:"Séville à l’ombre",city:"Séville",cc:"ES",lat:37.3886,lng:-5.9823,cur:"EUR",look:"soleil",days:[
  {title:"De l’Alcazar à la place d’Espagne",steps:[
   ["Alcazar de Séville","Visite",37.383,-5.9902,"09:30","1 h 45","Commence par les jardins s’il fait chaud.","Créneau à réserver"],
   ["Cathédrale de Séville","Visite",37.3858,-5.9931,"11:30","1 h 15","La montée à la Giralda est comprise.","Billet à prendre"],
   ["Déjeuner à Santa Cruz","Restaurant",37.3857,-5.9885,"13:15","1 h 15"],
   ["Parc de María Luisa","Pause",37.3747,-5.9886,"16:30","45 min"],
   ["Plaza de España de Séville","Visite",37.3772,-5.9869,"17:30","45 min","La lumière est plus douce en fin de journée."]],
   chemins:[["ijdcFn}pc@FNeC~AUm@c@AqAjBiExDAh@eHnA@zCpBk@",0.7],["q~dcF~oqc@qBj@GgCL[lAKH_Bb@o@?eD_@oCn@qCsAgEjBqANl@",0.7],["i|dcFvqpc@[oAlB{CnWbMd@KPm@bAHrFlBRhAf@PlAm@Rk@nF|BVs@ZEdD|@`AC`EsBYaAlAaAt@LEqA",1.6],["gwbcFptpc@m@{B{Av@y@q@ULw@mC_Bz@Me@ULsA{C",0.4]]}]},
 {id:"florence",title:"Florence, des deux côtés de l’Arno",city:"Florence",cc:"IT",lat:43.7696,lng:11.2558,cur:"EUR",look:"corail",days:[
  {title:"Du Duomo à San Miniato",steps:[
   ["Cathédrale Santa Maria del Fiore","Visite",43.7731,11.256,"09:30","1 h","La montée à la coupole se réserve."],
   ["Piazza della Signoria","Visite",43.7696,11.2558,"10:45","20 min"],
   ["Galerie des Offices","Musée",43.7678,11.2553,"11:15","2 h","Fermée le lundi.","Créneau à réserver"],
   ["Déjeuner à l’Oltrarno","Restaurant",43.7668,11.249,"13:45","1 h"],
   ["Ponte Vecchio","Visite",43.768,11.2531,"15:00","20 min"],
   ["Piazzale Michelangelo","Pause",43.7629,11.265,"16:30","1 h","Reste pour le coucher du soleil."]],
   chemins:[["ikdjG_lucA~BL@{@xCK`HDj@n@",0.4],["_xcjGclucAQrAvBXpBhBJe@nBfAt@iC",0.3],["ukcjGshucAgCfJzDnC_ChQpGfD",0.7],["oecjGiatcAqGgD|BeQ{AeA",0.5],["_mcjG}ztcAzAdAf@YfAiGnEuJnEwGbAyFGwGj@aEjHiF_@]RJf@}@CyAu@PsAkC?wA\\i@^sCj@b@",1.4]]}]},
 {id:"prague",title:"Prague en deux rives",city:"Prague",cc:"CZ",lat:50.0755,lng:14.4378,cur:"CZK",look:"nuit",days:[
  {title:"La vieille ville",steps:[
   ["Place de la Vieille-Ville de Prague","Visite",50.0875,14.4213,"09:30","45 min"],
   ["Horloge astronomique de Prague","Visite",50.087,14.4207,"10:15","15 min","Elle s’anime à chaque heure pile."],
   ["Quartier de Josefov","Visite",50.09,14.4186,"10:45","1 h 30","Les synagogues sont fermées le samedi."],
   ["Déjeuner dans la vieille ville","Restaurant",50.086,14.42,"12:45","1 h"],
   ["Place Venceslas","Visite",50.0813,14.4277,"14:15","30 min"]],
   chemins:[["gvupHav_wA|@]pAnFWc@",0.2],["orupHsp_wASc@q@JeBnAAj@mLnGBv@",0.4],["gevpHgc_wA?b@r@DjE_@vDsCbBDdBu@j@y@hBe@",0.5],["qlupHal_wABgCz@CvHwQlPkX",0.8]]},
  {title:"Le château et Malá Strana",steps:[
   ["Pont Charles","Visite",50.0865,14.4114,"08:00","30 min","Avant neuf heures, il est presque à toi."],
   ["Château de Prague","Visite",50.09,14.4005,"09:30","2 h","","Billet à prendre"],
   ["Déjeuner à Malá Strana","Restaurant",50.088,14.404,"12:15","1 h"],
   ["Mur John Lennon","Visite",50.0862,14.4068,"13:45","15 min"],
   ["Colline de Petřín","Pause",50.0833,14.395,"14:30","1 h 15","La vue porte sur toute la ville."]],
   chemins:[["ooupHgv}vAw@vLwC`Zc@tOqGd@@`CkA`LTzDgCjA_AsAe@qCMqBfAm@cAcEzAkBx@hC",1.6],["kdvpHqs{vAVn@FjEt@xBIqAjAaLAaC|AQJaIfA?ZsA",0.6],["gyupHyh|vAB]j@`@FvAX@Bq@zAVfA_@lAaGSeBlAm@ScD",0.5],["ymupHoy|vARbDmAl@\\|AbCc@@b@x@ATvEdDMDzI_@N]jBe@nKeAvBKhC|@xCbBfBNfBv@zAbBSMvA^~@n@FDbC",1.3]]}]},
];
