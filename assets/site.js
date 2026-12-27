
/* Pentecostal Responde — JS compartilhado da versão com URLs próprias */
(function(){
"use strict";
var PREFIX=document.body.getAttribute("data-prefix")||"";
function $(id){return document.getElementById(id);}
function norm(t){return (t||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");}
function esc(t){return String(t||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
window.prToast=function(msg){var t=$("toast");if(!t)return;t.textContent=msg;t.className="toast show";
 setTimeout(function(){t.className="toast";},3200);};
window.copyText=function(text,okMsg){
 if(navigator.clipboard&&navigator.clipboard.writeText){
  navigator.clipboard.writeText(text).then(function(){prToast(okMsg);},
   function(){prToast("Não foi possível copiar automaticamente.");});
 }else{prToast("Copie o texto manualmente neste aparelho.");}};

/* menu do celular */
var btn=$("menuBtn"),nav=$("mainNav");
if(btn&&nav){var header=btn.closest("header"),label=btn.querySelector(".menu-btn-label");
 function setOpen(open){header.classList.toggle("menu-open",open);
  btn.setAttribute("aria-expanded",open?"true":"false");
  btn.setAttribute("aria-label",open?"Fechar menu":"Abrir menu");
  if(label)label.textContent=open?"Fechar":"Menu";
  document.documentElement.classList.toggle("menu-lock",open&&window.innerWidth<=900);}
 function isOpen(){return header.classList.contains("menu-open");}
 btn.addEventListener("click",function(){setOpen(!isOpen());});
 Array.prototype.forEach.call(nav.querySelectorAll("a"),function(a){
  a.addEventListener("click",function(){setOpen(false);});});
 document.addEventListener("click",function(e){
  if(isOpen()&&!header.contains(e.target))setOpen(false);});
 document.addEventListener("keydown",function(e){
  if(e.key==="Escape"&&isOpen()){setOpen(false);btn.focus();}});
 window.addEventListener("resize",function(){
  if(window.innerWidth>900&&isOpen())setOpen(false);});}

/* submenus do desktop */
var navItems=document.querySelectorAll(".nav-item");
function closeSubmenus(except){Array.prototype.forEach.call(navItems,function(item){
 if(item===except)return;item.classList.remove("open");
 var tg=item.querySelector(".nav-toggle");if(tg)tg.setAttribute("aria-expanded","false");
 var sub=item.querySelector(".submenu");if(sub)sub.style.transform="";});}
Array.prototype.forEach.call(navItems,function(item){
 var toggle=item.querySelector(".nav-toggle");if(!toggle)return;
 toggle.addEventListener("click",function(){
  var willOpen=!item.classList.contains("open");closeSubmenus(item);
  item.classList.toggle("open",willOpen);
  toggle.setAttribute("aria-expanded",willOpen?"true":"false");
  var sub=item.querySelector(".submenu");
  if(sub){sub.style.transform="";
   if(willOpen&&window.getComputedStyle(sub).position==="absolute"){
    var r=sub.getBoundingClientRect(),shift=0;
    if(r.right>window.innerWidth-12)shift=window.innerWidth-12-r.right;
    if(r.left+shift<12)shift=12-r.left;
    if(shift)sub.style.transform="translateX("+shift+"px)";}}});
 item.addEventListener("focusout",function(e){
  if(!item.contains(e.relatedTarget)){item.classList.remove("open");
   toggle.setAttribute("aria-expanded","false");}});});
document.addEventListener("click",function(e){
 var navEl=document.querySelector("nav");
 if(navEl&&!navEl.contains(e.target))closeSubmenus(null);});

/* painéis com abas (hubs) */
function showPanel(hubId,panelId){var hub=$(hubId);if(!hub)return;
 var tabPanel=(hubId==="hub-correntes"&&panelId!=="corr-estudos"&&
  panelId!=="corr-estudos-arminianos")?"corr-visao":panelId;
 Array.prototype.forEach.call(hub.querySelectorAll(".hub-tab"),function(t){
  t.setAttribute("aria-selected",t.getAttribute("data-panel")===tabPanel?"true":"false");});
 Array.prototype.forEach.call(hub.querySelectorAll(".hub-panel"),function(p){
  p.hidden=p.id!==panelId;});}
Array.prototype.forEach.call(document.querySelectorAll(".hub"),function(hub){
 Array.prototype.forEach.call(hub.querySelectorAll(".hub-tab"),function(t){
  t.addEventListener("click",function(){showPanel(hub.id,t.getAttribute("data-panel"));});});});
if(location.hash.length>1){var hp=$(location.hash.slice(1));
 if(hp&&hp.classList.contains("hub-panel")){
  var hubEl=hp.closest(".hub");if(hubEl)showPanel(hubEl.id,hp.id);}}

/* links antigos com #: leva para o endereço novo */
if(location.hash.length>1){
 var oldAnchor=location.hash.slice(1);
 var sm=/^strong-([HG]\d+)$/.exec(oldAnchor);
 if(sm&&location.pathname.indexOf("/strong")<0){
  location.replace(PREFIX+"strong/#strong-"+sm[1]);
 }else if(!$(oldAnchor)){
  fetch(PREFIX+"assets/hash-map.json").then(function(r){return r.json();})
  .then(function(map){var target=map[oldAnchor];
   if(target&&target.split("#")[0]!==location.pathname.replace(/^\//,"")){
    location.replace(PREFIX+target);}}).catch(function(){});}}

/* busca interna (índice separado, baixado só ao abrir) */
var overlay=$("prSearchOverlay"),input=$("prSearchInput"),form=$("prSearchForm"),
 results=$("prSearchResults"),status=$("prSearchStatus"),clearBtn=$("prSearchClear"),
 closeBtn=$("prSearchClose"),openBtn=$("prSearchBtn"),INDEX=null,loading=false;
var STOP={o:1,a:1,os:1,as:1,de:1,do:1,da:1,dos:1,das:1,e:1,em:1,no:1,na:1,nos:1,nas:1,que:1,para:1,com:1,por:1,um:1,uma:1,ao:1,aos:1,se:1};
function renderSearch(){
 if(!INDEX){status.textContent="Carregando o índice de busca…";return;}
 var q=norm(input.value).trim();results.innerHTML="";
 if(clearBtn)clearBtn.hidden=!q;
 if(!q){status.textContent="Digite uma palavra: batismo, línguas, Spurgeon, glossolalia…";return;}
 var words=q.split(/\s+/).filter(function(w){return !STOP[w];});
 if(!words.length)words=q.split(/\s+/);
 var scored=[];
 INDEX.forEach(function(p){
  var title=norm(p.t),hay=title+" "+norm(p.d)+" "+norm(p.k||"");
  var score=0,ok=true;
  words.forEach(function(w){
   if(hay.indexOf(w)<0)ok=false;
   if(title.indexOf(w)>-1)score+=10;
   if(norm(p.k||"").indexOf(w)>-1)score+=4;});
  if(ok)scored.push({p:p,score:score});});
 scored.sort(function(a,b){return b.score-a.score;});
 var hits=scored.slice(0,30);
 status.textContent=hits.length?hits.length+" resultado(s) para a sua busca.":
  "Nada encontrado com essa palavra. Tente outra — ou faça a sua pergunta.";
 hits.forEach(function(h){var li=document.createElement("li"),a=document.createElement("a");
  a.href=PREFIX+h.p.u;
  a.innerHTML="<em class=pr-search-type></em><b class=pr-search-title></b><span class=pr-search-snippet></span>";
  a.querySelector("b").textContent=h.p.t;
  a.querySelector("span").textContent=h.p.d;
  a.querySelector("em").textContent=h.p.y||"";
  li.appendChild(a);results.appendChild(li);});}
function openSearch(term){
 if(!overlay)return;
 overlay.hidden=false;overlay.classList.add("open");document.body.style.overflow="hidden";
 if(term!=null)input.value=term;
 setTimeout(function(){input.focus();},30);
 if(INDEX){renderSearch();return;}
 if(loading)return;loading=true;status.textContent="Carregando o índice de busca…";
 fetch(PREFIX+"assets/busca-indice.json").then(function(r){return r.json();})
 .then(function(data){INDEX=data;loading=false;renderSearch();})
 .catch(function(){loading=false;
  status.textContent="Não foi possível carregar a busca agora. Confira a conexão.";});}
function closeSearch(){if(!overlay)return;overlay.hidden=true;overlay.classList.remove("open");document.body.style.overflow="";}
if(overlay&&input&&form&&results){
 if(openBtn)openBtn.addEventListener("click",function(){openSearch();});
 if(closeBtn)closeBtn.addEventListener("click",closeSearch);
 if(clearBtn)clearBtn.addEventListener("click",function(){input.value="";renderSearch();input.focus();});
 input.addEventListener("input",renderSearch);
 form.addEventListener("submit",function(e){e.preventDefault();
  var a=results.querySelector("a");if(a)location.href=a.href;});
 overlay.addEventListener("click",function(e){if(e.target===overlay)closeSearch();});
 document.addEventListener("keydown",function(e){
  if(e.key==="Escape"&&!overlay.hidden)closeSearch();});
 var heroForm=$("searchForm");
 if(heroForm)heroForm.addEventListener("submit",function(e){e.preventDefault();
  var i=heroForm.querySelector("input");openSearch(i?i.value:"");});
 var params=new URLSearchParams(location.search);
 var qParam=params.get("q")||params.get("busca");
 if(qParam)openSearch(qParam);}
Array.prototype.forEach.call(document.querySelectorAll("[data-open-search]"),
 function(a){a.addEventListener("click",function(e){e.preventDefault();openSearch("");});});
var searchFirst=$("searchFirstBtn");
if(searchFirst)searchFirst.addEventListener("click",function(){openSearch("");});

/* filtros genéricos das prateleiras e listas */
function genericFilter(sec,input){
 var itemSel="[data-arm-item],[data-mono-item],[data-dic-item],[data-dicbib-item],"+
  "[data-diccat-item],[data-dictermos-item],[data-map-card],[data-study],"+
  "[data-apo-book],[data-sei-book],[data-teo-book],[data-book]";
 var items=sec.querySelectorAll(itemSel);
 if(!items.length)items=sec.querySelectorAll(".q-row,details.pb-qa,details[data-hymn]");
 if(!items.length)items=sec.querySelectorAll("a.card,.book-card,.gal-card,.theme-card,.pb-theme");
 if(!items.length)return;
 var countEl=sec.querySelector("[id$='Count'],[data-map-count]");
 var emptyEl=sec.querySelector("[id$='Empty']");
 var clearEl=sec.querySelector("[id$='Clear']");
 var originalCount=countEl?countEl.textContent:"";
 function apply(){
  var q=norm(input.value).trim(),shown=0;
  Array.prototype.forEach.call(items,function(c){
   var hay=norm(c.textContent+" "+(c.getAttribute("data-search")||""));
   var ok=!q||q.split(/\s+/).every(function(w){return hay.indexOf(w)>-1;});
   c.hidden=!ok;if(ok)shown++;});
  Array.prototype.forEach.call(
   sec.querySelectorAll("[data-arm-group],[data-mono-group],[data-dic-group],"+
    "[data-dicbib-group],[data-diccat-group],[data-dictermos-group],.pb-serie"),
   function(g){var any=g.querySelector(":not([hidden])");
    g.hidden=!Array.prototype.some.call(g.querySelectorAll(
     "[data-arm-item],[data-mono-item],[data-dic-item],[data-dicbib-item],"+
     "[data-diccat-item],[data-dictermos-item],.q-row"),
     function(x){return !x.hidden;});});
  if(clearEl)clearEl.hidden=!q;
  if(emptyEl)emptyEl.hidden=shown>0;
  if(countEl)countEl.textContent=q?
   (shown===1?"1 item encontrado nesta busca.":shown+" itens encontrados nesta busca."):
   originalCount;}
 input.addEventListener("input",apply);
 if(clearEl)clearEl.addEventListener("click",function(){
  input.value="";apply();input.focus();});
 apply();}
Array.prototype.forEach.call(document.querySelectorAll("section.block"),function(sec){
 Array.prototype.forEach.call(
  sec.querySelectorAll("input[type=search],input[id$='Search']"),function(input){
   if(input.id==="bibRef"||input.id==="strongInput"||input.id==="searchInput"||
      input.id==="materiaSearch")return;
   genericFilter(sec,input);});});

/* matérias do curso (filtro por período) */
(function(){var grid=$("materiasGrid");if(!grid)return;
 var cards=Array.prototype.slice.call(grid.querySelectorAll(".materia-card"));
 var heads=Array.prototype.slice.call(grid.querySelectorAll("[data-group-head]"));
 var search=$("materiaSearch"),count=$("materiaCount"),empty=$("materiaEmpty");
 var btns=Array.prototype.slice.call(document.querySelectorAll("[data-materia-filter]"));
 var group="todas";
 function apply(){var q=norm(search.value.trim()),shown=0;
  cards.forEach(function(c){
   var ok=(group==="todas"||c.getAttribute("data-group")===group)&&
    (!q||norm(c.textContent).indexOf(q)>=0);
   c.hidden=!ok;if(ok)shown++;});
  heads.forEach(function(h){var g=h.getAttribute("data-group-head");
   h.hidden=!cards.some(function(c){return !c.hidden&&c.getAttribute("data-group")===g;});});
  if(empty)empty.hidden=shown>0;
  if(count)count.textContent=shown===1?"1 matéria encontrada.":shown+" matérias encontradas.";}
 if(search)search.addEventListener("input",apply);
 btns.forEach(function(b){b.addEventListener("click",function(){
  group=b.getAttribute("data-materia-filter");
  btns.forEach(function(x){x.setAttribute("aria-pressed",x===b?"true":"false");});
  apply();});});
 apply();})();

/* artigos: filtro por categoria */
(function(){var cardsBox=$("cards");if(!cardsBox)return;
 var cards=Array.prototype.slice.call(cardsBox.querySelectorAll(".card"));
 var search=$("searchInput"),count=$("count"),empty=$("empty"),cat="todas";
 var params=new URLSearchParams(location.search);
 if(params.get("cat"))cat=params.get("cat");
 function apply(){var q=norm(search?search.value:"").trim(),shown=0;
  cards.forEach(function(c){
   var ok=(cat==="todas"||c.getAttribute("data-cat")===cat)&&
    (!q||norm(c.textContent).indexOf(q)>-1);
   c.hidden=!ok;if(ok)shown++;});
  if(empty)empty.hidden=shown>0;
  if(count)count.textContent=shown===1?"1 artigo":shown+" artigos";
  Array.prototype.forEach.call(document.querySelectorAll("#filters .fbtn"),function(b){
   b.setAttribute("aria-pressed",b.getAttribute("data-cat")===cat?"true":"false");});}
 Array.prototype.forEach.call(document.querySelectorAll("#filters .fbtn"),function(b){
  b.addEventListener("click",function(){cat=b.getAttribute("data-cat");apply();});});
 if(search)search.addEventListener("input",apply);
 apply();})();

/* abas simples: versículos, testemunhos, EBD */
function tabFilter(btnSel,groupSel,attr){
 var btns=document.querySelectorAll(btnSel);if(!btns.length)return;
 Array.prototype.forEach.call(btns,function(b){
  b.addEventListener("click",function(){
   var v=b.getAttribute(attr);
   Array.prototype.forEach.call(btns,function(x){
    x.setAttribute("aria-pressed",x===b?"true":"false");});
   Array.prototype.forEach.call(document.querySelectorAll(groupSel),function(g){
    var gv=g.getAttribute(attr+"-group")||g.getAttribute("data-testi-type");
    g.hidden=!(v==="Todos"||gv===v);});});});}
tabFilter("[data-vtheme]","[data-vtheme-group]","data-vtheme");
tabFilter("[data-ebd]","[data-ebd-group]","data-ebd");
tabFilter("[data-testi]","details[data-testi-type]","data-testi");

/* versículo do dia e pergunta da semana */
var VERSES=[["O temor do Senhor é o princípio da sabedoria, e o conhecimento do Santo é a prudência.", "Provérbios 9:10", "Quem começa o dia temendo a Deus acerta o resto do caminho: sabedoria não é saber muito, é saber diante de quem estamos."], ["Mas recebereis a virtude do Espírito Santo, que há de vir sobre vós; e ser-me-eis testemunhas.", "Atos 1:8", "O poder do Espírito não é para guardar: é para testemunhar. Hoje, seja testemunha de Jesus onde Deus te colocar."], ["Alegrai-vos na esperança, sede pacientes na tribulação, perseverai na oração.", "Romanos 12:12", "Três ordens para o dia difícil: alegria na esperança, paciência na prova e oração sem desistir."], ["Eis que cedo venho; guarda o que tens, para que ninguém tome a tua coroa.", "Apocalipse 3:11", "Jesus vem cedo. Guarde a sua fé, a sua santidade e a sua coroa — ninguém pode guardá-las por você."], ["O coração alegre aformoseia o rosto, mas pela dor do coração o espírito se abate.", "Provérbios 15:13", "A alegria que vem de Deus aparece no rosto. Entregue a dor a ele e receba um coração novo para hoje."], ["Posso todas as coisas naquele que me fortalece.", "Filipenses 4:13", "Não é força própria: é Cristo fortalecendo. O que hoje parece impossível, encare de joelhos primeiro."], ["Deleita-te também no Senhor, e te concederá o que deseja o teu coração.", "Salmo 37:4", "Quando o Senhor é o nosso deleite, os desejos do coração se alinham aos dele — e ele concede."], ["Esforça-te e tem bom ânimo; não temas, nem te espantes, porque o Senhor, teu Deus, é contigo por onde quer que andares.", "Josué 1:9", "A ordem de Deus para Josué vale para você: coragem não é ausência de medo, é andar sabendo que Deus vai junto."], ["Mas os que esperam no Senhor renovarão as suas forças; subirão com asas como águias.", "Isaías 40:31", "Esperar no Senhor não é ficar parado: é trocar a força cansada pela força que vem do céu."], ["Deus é o nosso refúgio e fortaleza, socorro bem presente na angústia.", "Salmo 46:1", "Na angústia, Deus não está longe nem atrasado: ele é socorro bem presente. Corra para o refúgio."], ["Porque Deus amou o mundo de tal maneira que deu o seu Filho unigênito, para que todo aquele que nele crê não pereça, mas tenha a vida eterna.", "João 3:16", "O maior amor da história tem nome e endereço: a cruz. Quem crê em Jesus não perece — tem vida eterna."], ["O Senhor é o meu pastor, nada me faltará.", "Salmo 23:1", "Com o Pastor cuidando, pode faltar muita coisa ao redor — mas o essencial nunca falta. Descanse nele hoje."], ["Deixo-vos a paz, a minha paz vos dou; não vo-la dou como o mundo a dá.", "João 14:27", "A paz de Jesus não depende da notícia do dia. Receba essa paz e não deixe o coração se turbar."], ["Ora, a fé é o firme fundamento das coisas que se esperam, e a prova das coisas que se não veem.", "Hebreus 11:1", "Fé enxerga antes de ver. Segure firme na promessa, mesmo enquanto os olhos ainda não veem o resultado."], ["E acontecerá, depois, que derramarei o meu Espírito sobre toda a carne, e vossos filhos e vossas filhas profetizarão.", "Joel 2:28", "A promessa do derramamento é para filhos, filhas, jovens e velhos. O Espírito continua sendo derramado hoje."], ["As misericórdias do Senhor são a causa de não sermos consumidos; novas são cada manhã.", "Lamentações 3:22-23", "Você acordou porque a misericórdia de Deus se renovou. Grande é a fidelidade dele — comece o dia agradecendo."], ["Não temas, porque eu sou contigo; não te assombres, porque eu sou teu Deus; eu te fortaleço, e te ajudo.", "Isaías 41:10", "Deus não promete ausência de luta; promete presença, força e ajuda no meio dela."], ["Vinde a mim, todos os que estais cansados e oprimidos, e eu vos aliviarei.", "Mateus 11:28", "O convite de Jesus é para cansados, não para perfeitos. Venha como está e receba alívio."], ["E conhecereis a verdade, e a verdade vos libertará.", "João 8:32", "Libertação de verdade vem pelo conhecimento da verdade, que é o próprio Jesus. Fique na Palavra."], ["Mas o fruto do Espírito é: amor, gozo, paz, longanimidade, benignidade, bondade, fé, mansidão, temperança.", "Gálatas 5:22-23", "Dom mostra o que Deus faz por nós; fruto mostra quem estamos nos tornando. Cultive o caráter de Cristo hoje."], ["Agora, pois, permanecem a fé, a esperança e o amor, estes três; mas o maior destes é o amor.", "1 Coríntios 13:13", "Fé move montanhas e esperança sustenta — mas o amor é o maior. Ame alguém de forma prática hoje."], ["Confia no Senhor de todo o teu coração e não te apoies no teu próprio entendimento.", "Provérbios 3:5", "Quando o entendimento não alcança, a confiança alcança. Entregue o caminho a Deus e ele endireita as veredas."], ["Porque Deus não nos deu o espírito de temor, mas de fortaleza, e de amor, e de moderação.", "2 Timóteo 1:7", "Medo covarde não vem de Deus. O Espírito que habita em você é de poder, amor e equilíbrio."], ["Este é o dia que fez o Senhor; regozijemo-nos e alegremo-nos nele.", "Salmo 118:24", "Hoje não é um dia qualquer: é dia que o Senhor fez. Alegria também é decisão de fé."], ["Porque pela graça sois salvos, por meio da fé; e isso não vem de vós, é dom de Deus.", "Efésios 2:8", "Salvação não se compra nem se merece: recebe-se. Descanse na graça e viva em gratidão."], ["Nós o amamos a ele porque ele nos amou primeiro.", "1 João 4:19", "Antes de você buscar a Deus, ele já tinha te amado. Responda a esse amor com obediência alegre."], ["O meu socorro vem do Senhor, que fez o céu e a terra.", "Salmo 121:2", "O socorro não vem da sorte nem dos homens: vem do Criador do céu e da terra. Levante os olhos."], ["Ensina-nos a contar os nossos dias, de tal maneira que alcancemos corações sábios.", "Salmo 90:12", "Dia contado com sabedoria é dia vivido para a eternidade. Use bem as horas que Deus te deu hoje."], ["Ele te declarou, ó homem, o que é bom; e que é o que o Senhor pede de ti, senão que pratiques a justiça, e ames a benignidade, e andes humildemente com o teu Deus?", "Miqueias 6:8", "Deus não pede espetáculo: pede justiça, misericórdia e humildade. Simples de entender, santo de viver."], ["Aquele que começou em vós a boa obra a aperfeiçoará até ao dia de Jesus Cristo.", "Filipenses 1:6", "Deus não abandona obra pela metade. O que ele começou na sua vida, ele vai completar."], ["Certamente cedo venho. Amém. Ora vem, Senhor Jesus.", "Apocalipse 22:20", "A última oração da Bíblia é a nossa esperança de todo dia: vem, Senhor Jesus. Viva pronto."]],WEEKLY=[{"id": "batismo-espirito", "hook": "A promessa do Pai não ficou no livro de Atos: é para você, hoje.", "q": "O que é o batismo no Espírito Santo?", "short": "É o revestimento de poder que Jesus prometeu aos discípulos: uma experiência distinta da conversão, em que o Espírito Santo enche o crente para testemunhar com ousadia. Na linha pentecostal clássica, a evidência inicial é o falar em outras línguas, como aconteceu em Atos.", "url": "perguntas/o-que-e-o-batismo-no-espirito-santo/"}, {"id": "linguas-hoje", "hook": "Dom para a igreja de hoje ou coisa do passado? A Bíblia responde.", "q": "Falar em línguas é para os dias de hoje?", "short": "Sim. A Bíblia não marca data para o fim dos dons, e Paulo manda não proibir o falar em línguas. O dom continua para a igreja de hoje — com ordem no culto, interpretação quando é mensagem para a congregação e amor como regra de tudo.", "url": "perguntas/falar-em-linguas-e-para-os-dias-de-hoje/"}, {"id": "cura-divina", "hook": "O mesmo Jesus que curava na Galileia continua o mesmo.", "q": "Deus ainda cura hoje? O que a Bíblia diz sobre cura divina?", "short": "Sim. A cura faz parte da obra de Cristo e da vida da igreja: Jesus curou, mandou os discípulos curar e Tiago ensina a igreja a orar pelos enfermos com unção de óleo. Cremos na cura divina — sem transformar a fé em fórmula nem culpar quem ainda espera.", "url": "perguntas/deus-ainda-cura-hoje-o-que-a-biblia-diz-sobre-cura-divina/"}, {"id": "arrebatamento", "hook": "A bendita esperança da igreja: o que a Bíblia realmente ensina.", "q": "O que é o arrebatamento da igreja?", "short": "É o momento em que Cristo vem buscar a sua igreja: os mortos em Cristo ressuscitam e os vivos são transformados e arrebatados ao encontro do Senhor nos ares. Na linha da Assembleia de Deus, o arrebatamento acontece antes da grande tribulação.", "url": "perguntas/o-que-e-o-arrebatamento-da-igreja/"}, {"id": "perder-salvacao", "hook": "Segurança da salvação sem relaxar na santidade: onde está o equilíbrio?", "q": "Crente pode perder a salvação?", "short": "Na linha da Assembleia de Deus, a salvação é dom de Deus guardado pela fé — mas quem abandona Cristo de forma consciente e definitiva pode cair da graça. Deus não perde ninguém por acidente; o perigo é o crente soltar a mão dele.", "url": "perguntas/crente-pode-perder-a-salvacao/"}, {"id": "dizimo", "hook": "Fidelidade ou obrigação? Entenda o princípio por trás do dízimo.", "q": "O que é o dízimo?", "short": "É a décima parte da renda que o crente devolve a Deus, com alegria e fidelidade, para sustentar a obra, os obreiros e a casa do Senhor. Na Assembleia de Deus, o dízimo é ensinado como princípio bíblico de fidelidade e gratidão.", "url": "perguntas/o-que-e-o-dizimo/"}, {"id": "mulher-pregar", "hook": "O Espírito distribui dons a quem ele quer — veja o que a Palavra diz.", "q": "Mulher pode pregar?", "short": "Sim. Na visão pentecostal da Assembleia de Deus, o Espírito Santo derramou dons sobre filhos e filhas, e a Bíblia mostra mulheres profetizando, ensinando e servindo na obra. Mulher chamada por Deus pode pregar a Palavra, com ordem e submissão à Escritura.", "url": "perguntas/mulher-pode-pregar/"}, {"id": "anticristo", "hook": "Sem medo e sem especulação: o que a Escritura revela sobre ele.", "q": "Quem é o anticristo?", "short": "É o governante mundial que surgirá no tempo da grande tribulação, exaltando-se contra Deus e enganando as nações com sinais e mentiras, até ser destruído por Cristo na sua vinda. A igreja não deve temê-lo: deve vigiar e permanecer em Cristo.", "url": "perguntas/quem-e-o-anticristo/"}];
(function(){var today=new Date();
 var verse=VERSES[(today.getDate()-1)%VERSES.length];
 if($("dailyVerse"))$("dailyVerse").textContent="“"+verse[0]+"”";
 if($("dailyRef"))$("dailyRef").textContent=verse[1];
 var dias=["domingo","segunda-feira","terça-feira","quarta-feira","quinta-feira","sexta-feira","sábado"];
 var meses=["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
 if($("verseDayDate"))$("verseDayDate").textContent=
  dias[today.getDay()]+", "+today.getDate()+" de "+meses[today.getMonth()];
 if($("verseDayText"))$("verseDayText").textContent="“"+verse[0]+"”";
 if($("verseDayRef"))$("verseDayRef").textContent=verse[1];
 if($("verseDayRefl"))$("verseDayRefl").textContent=verse[2];
 var copyBtn=$("copyVerseDay");
 if(copyBtn)copyBtn.addEventListener("click",function(){
  copyText("Versículo do Dia — Pentecostal Responde\n“"+verse[0]+"” ("+verse[1]+")\n"+verse[2],
   "Versículo copiado. Compartilhe com alguém hoje.");});
 if(WEEKLY.length&&$("weekTitle")){
  var monday=new Date(today.getFullYear(),today.getMonth(),
   today.getDate()-((today.getDay()+6)%7));
  var weekIndex=Math.floor(monday.getTime()/604800000);
  var pick=WEEKLY[((weekIndex%WEEKLY.length)+WEEKLY.length)%WEEKLY.length];
  if($("weekWhen"))$("weekWhen").textContent="Pergunta da semana";
  $("weekTitle").innerHTML='<a href="'+PREFIX+pick.url+'">'+esc(pick.q)+'</a>';
  if($("weekHook"))$("weekHook").textContent=pick.hook;
  if($("weekShort"))$("weekShort").textContent=pick.short;}})();

/* plano de leitura em um ano */
(function(){var list=$("planList");if(!list)return;
 var BOOKS=[["Gênesis", 50], ["Êxodo", 40], ["Levítico", 27], ["Números", 36], ["Deuteronômio", 34], ["Josué", 24], ["Juízes", 21], ["Rute", 4], ["1 Samuel", 31], ["2 Samuel", 24], ["1 Reis", 22], ["2 Reis", 25], ["1 Crônicas", 29], ["2 Crônicas", 36], ["Esdras", 10], ["Neemias", 13], ["Ester", 10], ["Jó", 42], ["Salmos", 150], ["Provérbios", 31], ["Eclesiastes", 12], ["Cantares", 8], ["Isaías", 66], ["Jeremias", 52], ["Lamentações", 5], ["Ezequiel", 48], ["Daniel", 12], ["Oseias", 14], ["Joel", 3], ["Amós", 9], ["Obadias", 1], ["Jonas", 4], ["Miqueias", 7], ["Naum", 3], ["Habacuque", 3], ["Sofonias", 3], ["Ageu", 2], ["Zacarias", 14], ["Malaquias", 4], ["Mateus", 28], ["Marcos", 16], ["Lucas", 24], ["João", 21], ["Atos", 28], ["Romanos", 16], ["1 Coríntios", 16], ["2 Coríntios", 13], ["Gálatas", 6], ["Efésios", 6], ["Filipenses", 4], ["Colossenses", 4], ["1 Tessalonicenses", 5], ["2 Tessalonicenses", 3], ["1 Timóteo", 6], ["2 Timóteo", 4], ["Tito", 3], ["Filemom", 1], ["Hebreus", 13], ["Tiago", 5], ["1 Pedro", 5], ["2 Pedro", 3], ["1 João", 5], ["2 João", 1], ["3 João", 1], ["Judas", 1], ["Apocalipse", 22]],MONTHS=[["Janeiro",31],["Fevereiro",28],["Março",31],["Abril",30],
  ["Maio",31],["Junho",30],["Julho",31],["Agosto",31],["Setembro",30],["Outubro",31],
  ["Novembro",30],["Dezembro",31]];
 var total=BOOKS.reduce(function(a,b){return a+b[1];},0);
 function chapterAt(n){var acc=0;
  for(var i=0;i<BOOKS.length;i++){if(n<=acc+BOOKS[i][1])
   return BOOKS[i][0]+" "+(n-acc);acc+=BOOKS[i][1];}
  return BOOKS[BOOKS.length-1][0]+" "+BOOKS[BOOKS.length-1][1];}
 function readingForDay(doy){
  var start=Math.floor((doy-1)*total/365)+1;
  var end=Math.floor(doy*total/365);
  if(end<start)end=start;
  return start===end?chapterAt(start):chapterAt(start)+" a "+chapterAt(end);}
 function monthStart(m){var acc=0;for(var i=0;i<m;i++)acc+=MONTHS[i][1];return acc+1;}
 var today=new Date();
 var todayDoy=Math.floor((today-new Date(today.getFullYear(),0,0))/86400000);
 if(todayDoy>365)todayDoy=365;
 var planMonth=today.getMonth();
 var planDone={};
 try{planDone=JSON.parse(localStorage.getItem("pr-plano-leitura")||"{}");}catch(e){}
 function save(){try{localStorage.setItem("pr-plano-leitura",JSON.stringify(planDone));}catch(e){}}
 function render(){
  var tabs=$("monthTabs");
  if(tabs){tabs.innerHTML=MONTHS.map(function(m,i){
   return '<button type="button" class="month-tab" data-month="'+i+
    '" aria-pressed="'+(planMonth===i)+'">'+m[0]+'</button>';}).join("");
   Array.prototype.forEach.call(tabs.querySelectorAll("[data-month]"),function(b){
    b.addEventListener("click",function(){
     planMonth=parseInt(b.getAttribute("data-month"),10);render();});});}
  var start=monthStart(planMonth),html="";
  for(var d=1;d<=MONTHS[planMonth][1];d++){var doy=start+d-1;
   html+='<label class="plan-day'+(doy===todayDoy?" today":"")+(planDone[doy]?" done":"")+'">'+
    '<input type="checkbox" data-plan-day="'+doy+'"'+(planDone[doy]?" checked":"")+
    ' aria-label="Marcar leitura de '+d+' de '+MONTHS[planMonth][0]+' como lida">'+
    '<span class="d">'+d+'/'+(planMonth+1)+'</span><span class="r">'+
    esc(readingForDay(doy))+'</span>'+
    (doy===todayDoy?'<span class="hoje">Hoje</span>':'')+'</label>';}
  list.innerHTML=html;
  Array.prototype.forEach.call(list.querySelectorAll("[data-plan-day]"),function(cb){
   cb.addEventListener("change",function(){
    var doy=cb.getAttribute("data-plan-day");
    if(cb.checked)planDone[doy]=true;else delete planDone[doy];
    save();render();});});
  var done=Object.keys(planDone).length;
  if($("planTodayLabel"))$("planTodayLabel").textContent="Leitura de hoje";
  if($("planTodayReading"))$("planTodayReading").textContent=readingForDay(todayDoy);
  if($("planTodayCheck"))$("planTodayCheck").checked=!!planDone[todayDoy];
  if($("planProgressText"))$("planProgressText").textContent=
   done+" de 365 dias marcados ("+Math.round(done/365*100)+"%)";
  if($("planBarFill"))$("planBarFill").style.width=(done/365*100)+"%";}
 var todayCheck=$("planTodayCheck");
 if(todayCheck)todayCheck.addEventListener("change",function(){
  if(this.checked){planDone[todayDoy]=true;
   prToast("Leitura de hoje marcada. Deus abençoe o seu dia na Palavra!");}
  else delete planDone[todayDoy];
  save();render();});
 var copyPlan=$("copyPlanBtn");
 if(copyPlan)copyPlan.addEventListener("click",function(){
  var days=Object.keys(planDone).map(Number).sort(function(a,b){return a-b;});
  if(!days.length){prToast("Marque pelo menos um dia lido para copiar o progresso.");return;}
  var lines=days.map(function(doy){var m=0,rest=doy;
   while(rest>MONTHS[m][1]){rest-=MONTHS[m][1];m++;}
   return rest+" de "+MONTHS[m][0].toLowerCase()+": "+readingForDay(doy);});
  copyText("Meu Plano de Leitura da Bíblia em um ano — Pentecostal Responde\n"+
   days.length+" de 365 dias lidos ("+Math.round(days.length/365*100)+"%)\n\n"+
   lines.join("\n"),"Progresso copiado. Cole onde quiser guardar.");});
 render();})();

/* formulários por e-mail */
function mailtoSend(subject,body,okMsg){
 var mail=document.createElement("a");
 mail.href="mailto:contato@pentecostalresponde.com.br?subject="+
  encodeURIComponent(subject)+"&body="+encodeURIComponent(body);
 document.body.appendChild(mail);mail.click();mail.remove();prToast(okMsg);}
function radioValue(name){
 var r=document.querySelector('input[name="'+name+'"]:checked');
 return r?r.value:"";}
function field(id){var e=$(id);return e?e.value.trim():"";}
function bindForm(formId,copyId,validate,subject,body,copyLabel){
 var form=$(formId);if(!form)return;
 form.addEventListener("submit",function(e){e.preventDefault();
  var msg=validate();if(msg){prToast(msg);return;}
  mailtoSend(subject(),body(),
   "Abrindo o seu e-mail com tudo pronto para enviar.");});
 var copy=$(copyId);
 if(copy)copy.addEventListener("click",function(){
  copyText(copyLabel+"\n"+body(),"Copiado! Cole onde quiser enviar.");});}
bindForm("askForm","copyAskBtn",
 function(){return(!field("askName")||!field("askEmail")||!field("askText"))?
  "Preencha nome, e-mail e a sua pergunta.":"";},
 function(){return "Pergunta — Pentecostal Responde ("+field("askCat")+")";},
 function(){return "Nome: "+field("askName")+"\nE-mail para resposta: "+
  field("askEmail")+"\nCategoria: "+field("askCat")+
  "\n\nPergunta:\n"+field("askText");},
 "Pergunta para o site Pentecostal Responde");
bindForm("prayerForm","copyPrayerBtn",
 function(){return(!field("prayerName")||!field("prayerText"))?
  "Preencha seu nome e o pedido de oração.":"";},
 function(){return "Pedido de Oração — Pentecostal Responde ("+field("prayerType")+")";},
 function(){return "Nome: "+field("prayerName")+"\nÁrea do pedido: "+
  field("prayerType")+"\nCompartilhamento: "+radioValue("prayerShare")+
  "\n\nPedido de oração:\n"+field("prayerText");},
 "Pedido de Oração — Pentecostal Responde");
bindForm("testiForm","copyTestiBtn",
 function(){return(!field("testiName")||!field("testiText"))?
  "Preencha seu nome e o seu testemunho.":"";},
 function(){return "Testemunho — Pentecostal Responde ("+field("testiType")+")";},
 function(){return "Nome: "+field("testiName")+"\nTipo: "+field("testiType")+
  "\nPublicação: "+radioValue("testiShare")+"\n\nTestemunho:\n"+field("testiText");},
 "Testemunho — Pentecostal Responde");
bindForm("bookForm","copyBookBtn",
 function(){return(!field("bookName")||!field("bookEmail"))?
  "Preencha seu nome e o e-mail para receber o livro.":"";},
 function(){return "Comprovante Pix — Download de livro ("+field("bookTitle")+")";},
 function(){return "Nome: "+field("bookName")+
  "\nE-mail para receber o livro: "+field("bookEmail")+
  "\nLivro/curso: "+field("bookTitle")+"\nValor: "+field("bookValue")+
  "\n\n"+field("bookText");},
 "Compra de livro — Pentecostal Responde");

/* sermão novo: prévia, enviar, copiar, baixar */
(function(){var form=$("sermonForm");if(!form)return;
 function read(){var s={t:field("sermonTitle"),ref:field("sermonRef"),
   series:field("sermonSeries"),when:field("sermonWhen"),
   sum:field("sermonSummary"),
   points:field("sermonOutline").split(/\n+/).map(function(p){return p.trim();}).filter(Boolean),
   apply:field("sermonApply"),link:field("sermonLink")};
  if(!s.t||!s.ref){prToast("Preencha pelo menos o título e o texto bíblico do sermão.");return null;}
  if(!s.sum&&!s.points.length){
   prToast("Escreva um resumo ou o esboço da mensagem, para o sermão entrar completo.");
   return null;}
  return s;}
 function plain(s){var lines=["SERMÃO — Pentecostal Responde","",s.t,
   "Texto bíblico: "+s.ref];
  if(s.series)lines.push("Série: "+s.series);
  if(s.when)lines.push("Pregado: "+s.when);
  if(s.sum)lines.push("","Resumo:",s.sum);
  if(s.points.length)lines.push("","Esboço:",s.points.map(function(p,i){
   return (i+1)+". "+p;}).join("\n"));
  if(s.apply)lines.push("","Aplicação:",s.apply);
  if(s.link)lines.push("","Link: "+s.link);
  return lines.join("\n");}
 form.addEventListener("submit",function(e){e.preventDefault();
  var s=read();if(!s)return;
  var box=$("sermonNewList");
  if(box){box.innerHTML='<div class="card-grid"><details class="acc" open><summary>'+
   '<span class="k">'+esc(s.series||"Sermão")+' · '+esc(s.ref)+'</span>'+
   '<span class="t">'+esc(s.t)+'</span><span class="s">'+esc(s.sum)+'</span></summary>'+
   '<div class="acc-body">'+
   (s.points.length?'<p class="meta">Esboço da mensagem</p><ul>'+
    s.points.map(function(p){return "<li>"+esc(p)+"</li>";}).join("")+"</ul>":"")+
   (s.apply?"<p>"+esc(s.apply)+"</p>":"")+'</div></details></div>';}
  prToast("Sermão colocado na lista! Confira como ficou — e envie para publicar quando estiver pronto.");
  var wrap=$("sermonNewWrap");if(wrap)wrap.scrollIntoView({behavior:"smooth"});});
 var send=$("sendSermonBtn");
 if(send)send.addEventListener("click",function(){var s=read();if(!s)return;
  mailtoSend("Novo sermão para publicar — "+s.t,plain(s),
   "Abrindo o seu e-mail com o sermão pronto para publicar.");});
 var copy=$("copySermonBtn");
 if(copy)copy.addEventListener("click",function(){var s=read();if(!s)return;
  copyText(plain(s),"Sermão copiado! Cole onde quiser guardar ou enviar.");});
 var dl=$("downloadSermonBtn");
 if(dl)dl.addEventListener("click",function(){var s=read();if(!s)return;
  var blob=new Blob([plain(s)],{type:"text/plain;charset=utf-8"});
  var a=document.createElement("a");a.href=URL.createObjectURL(blob);
  a.download="sermao.txt";document.body.appendChild(a);a.click();a.remove();});})();

var reminder=$("reminderBtn");
if(reminder)reminder.addEventListener("click",function(){
 prToast("Os lembretes entram junto com o canal, na primeira transmissão.");});

/* mapas: marca seção de detalhe */
Array.prototype.forEach.call(document.querySelectorAll("section.block .map-figure"),
 function(fig){var sec=fig.closest("section.block");
  if(sec)sec.classList.add("map-detail");});
})();

/* Contador em tempo real (2026-12-26, ordem de Marcos; correcao robusta
   2026-12-27 apos telas mostrarem 14, 15 e 0 com a conta real em 77):
   "visitantes nas ultimas 24 horas" andando com o relogio: quem entra
   soma +1 no balde da hora atual (uma vez em 24 horas por pessoa) e sai
   da conta quando passam 24 horas. "Online agora" na janela de 2 minutos.
   Contagem no servico Abacus, sem guardar nome nem IP nosso; robos sem
   JavaScript nao contam.
   Regras da correcao robusta:
   - Leitura que falha (rede, limite do servico) NUNCA vira zero: so o
     "nao existe ainda" (404) vale zero. Falha = sem numero novo.
   - O total de 24h so e mostrado com as 24 horas lidas por completo;
     soma parcial nao aparece na tela. Sem leitura completa, fica o
     ultimo numero bom guardado no aparelho.
   - Poucos pedidos: paginas internas so registram a visita; a pagina
     inicial le o online a cada 15s e as 23 horas anteriores uma vez
     por hora, em lotes pequenos com nova tentativa. Antes eram 3
     pedidos a cada 5s por visitante, o que estourava o limite do
     servico gratuito e derrubava as leituras para zero parcial. */
(function(){
  var NS="pentecostalresponde-7f3a9c", API="https://abacus.jasoncameron.dev";
  var HORA=3600000;
  var temPainel=!!(document.getElementById("contadorOnline")||document.getElementById("contadorHoje"));
  function fmt(n){return n.toLocaleString("pt-BR");}
  function pegar(chave){
    return fetch(API+"/get/"+NS+"/"+chave,{cache:"no-store"}).then(function(r){
      if(r.status===404)return 0;
      if(!r.ok)return null;
      return r.json().then(function(d){return typeof d.value==="number"?d.value:null;});
    }).catch(function(){return null;});
  }
  function somar(chave){
    return fetch(API+"/hit/"+NS+"/"+chave,{cache:"no-store"}).then(function(r){
      if(!r.ok)return null;
      return r.json().then(function(d){return typeof d.value==="number"?d.value:null;});
    }).catch(function(){return null;});
  }
  function espera(ms){return new Promise(function(res){setTimeout(res,ms);});}
  function pegarComRetry(chave,tentativas){
    return pegar(chave).then(function(v){
      if(v!==null||tentativas<=0)return v;
      return espera(800).then(function(){return pegarComRetry(chave,tentativas-1);});
    });
  }
  var atual24=null,timer24=null,ultimoOnline=null;
  function mostrar24(total){
    var h=document.getElementById("contadorHoje");
    if(!h||total===null)return;
    try{localStorage.setItem("pr-contador-24h-bom",JSON.stringify({total:total,quando:Date.now()}));}catch(e){}
    if(atual24===null||total<atual24||total-atual24>60){atual24=total;h.textContent=fmt(total);return;}
    if(total===atual24){h.textContent=fmt(total);return;}
    if(timer24)clearInterval(timer24);
    timer24=setInterval(function(){
      atual24++;h.textContent=fmt(atual24);
      if(atual24>=total){clearInterval(timer24);timer24=null;}
    },140);
  }
  function mostrarOnline(n){
    var o=document.getElementById("contadorOnline");
    if(o&&n!==null)o.textContent=fmt(n);
  }
  /* Ultimo numero bom guardado: a tela abre mostrando ele (se tiver
     menos de 3 horas) em vez de zero ou traco, e so troca quando uma
     leitura completa nova chega. */
  try{
    var bom=JSON.parse(localStorage.getItem("pr-contador-24h-bom")||"null");
    if(bom&&typeof bom.total==="number"&&Date.now()-bom.quando<3*HORA)mostrar24(bom.total);
  }catch(e){}
  /* Soma das 23 horas anteriores: lida uma vez por hora, em lotes de 6
     com nova tentativa. Se qualquer hora falhar de vez, devolve null e
     o total nao e mostrado parcial; tenta de novo no proximo ciclo. */
  var somaAnteriores=null,horaDaSoma=null,pedindoAnteriores=false;
  function anteriores(h){
    if(somaAnteriores!==null&&horaDaSoma===h)return Promise.resolve(somaAnteriores);
    if(pedindoAnteriores)return Promise.resolve(null);
    pedindoAnteriores=true;
    var chaves=[];
    for(var i=1;i<=23;i++)chaves.push("visitas-h-"+(h-i));
    var soma=0,falhou=false;
    function lote(inicio){
      if(inicio>=chaves.length)return Promise.resolve();
      var parte=chaves.slice(inicio,inicio+6).map(function(c){return pegarComRetry(c,2);});
      return Promise.all(parte).then(function(v){
        v.forEach(function(x){if(x===null)falhou=true;else soma+=x;});
        return lote(inicio+6);
      });
    }
    return lote(0).then(function(){
      pedindoAnteriores=false;
      if(falhou)return null;
      somaAnteriores=soma;horaDaSoma=h;
      return soma;
    });
  }
  var baldeAnterior=null,valorAnterior=0;
  function atualizar(){
    var agora=Date.now(),balde=Math.floor(agora/120000),h=Math.floor(agora/HORA);
    var chaveOnline="online-"+balde,chaveHora="visitas-h-"+h;
    var jaOnline=false,deveContar=true;
    try{
      jaOnline=!!sessionStorage.getItem("pr-contou-"+chaveOnline);
      if(!jaOnline)sessionStorage.setItem("pr-contou-"+chaveOnline,"1");
    }catch(e){}
    try{
      var ultima=+localStorage.getItem("pr-ultima-visita-24h")||0;
      if(agora-ultima<24*HORA)deveContar=false;
      else localStorage.setItem("pr-ultima-visita-24h",String(agora));
    }catch(e){
      try{
        if(sessionStorage.getItem("pr-contou-24h-sessao"))deveContar=false;
        else sessionStorage.setItem("pr-contou-24h-sessao","1");
      }catch(e2){}
    }
    /* Registro: soma no balde online uma vez por balde e na hora uma
       vez em 24h. Aba escondida continua registrada; pagina interna
       (sem painel) nao faz leitura nenhuma. */
    var registroOnline=jaOnline?null:somar(chaveOnline);
    var registroHora=deveContar?somar(chaveHora):null;
    if(!temPainel||document.hidden)return;
    var lerAnterior=(baldeAnterior!==balde);
    /* Online e total de 24h separados: a leitura lenta das 23 horas
       nao segura o numero do online na tela. */
    Promise.all([
      registroOnline||pegar(chaveOnline),
      lerAnterior?pegar("online-"+(balde-1)):Promise.resolve(valorAnterior)
    ]).then(function(v){
      if(lerAnterior&&v[1]!==null){baldeAnterior=balde;valorAnterior=v[1];}
      if(v[0]!==null){
        ultimoOnline=Math.max(v[0],valorAnterior||0,1);
        mostrarOnline(ultimoOnline);
      }else if(ultimoOnline!==null){
        mostrarOnline(ultimoOnline);
      }
    });
    Promise.all([
      registroHora||pegar(chaveHora),
      anteriores(h)
    ]).then(function(v){
      if(v[0]!==null&&v[1]!==null)mostrar24(v[0]+v[1]);
      /* Sem leitura completa, a tela mantem o ultimo numero bom. */
    });
  }
  atualizar();
  setInterval(atualizar,temPainel?15000:60000);
  document.addEventListener("visibilitychange",function(){
    if(!document.hidden)atualizar();
  });
})();
