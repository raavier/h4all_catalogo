// Conta de cada pessoa: a mesma do Cavaleiro Mago (Firebase Authentication e Firestore, pela API REST, sem biblioteca).
// Nada aqui é segredo: a chave da API só identifica o projeto, e quem manda são as regras no servidor,
// que ficam no repositório mk_catalogo (firestore.rules). Bloquear pessoas e trocar a chave dos dados também é por lá.
/* global S:writable, falha, sair */
'use strict';
const CONTA={projeto:'cavaleiro-mago',chave:'AIzaSyDJPmP7fQ1RZ06CTLZDGrHUGMoggO32bT4',admin:'XkC7Vhq5EZhRSkB5ApEe3JnlhF73',repo:'raavier/h4all_catalogo_dados'};
const Conta=(()=>{
 const GUARDA='f4_conta',$=s=>document.querySelector(s);
 const cria=(t,p,...f)=>{const e=document.createElement(t);for(const[k,v]of Object.entries(p||{}))if(k.startsWith('on'))e[k]=v;else if(v!==undefined&&v!==false)e.setAttribute(k,v===true?'':v);e.append(...f.flat(9).filter(x=>x!=null));return e};
 let sess=null,id=null,vence=0,perfil=null,tela='entrar',nota='',depois=()=>{},visto=0;
 try{sess=JSON.parse(localStorage.getItem(GUARDA)||'null')}catch{}

 const RUIM='E-mail ou senha incorretos';
 const ERROS={EMAIL_EXISTS:'Já existe uma conta com este e-mail. Use "Entrar".',INVALID_LOGIN_CREDENTIALS:RUIM,INVALID_PASSWORD:RUIM,EMAIL_NOT_FOUND:RUIM,INVALID_EMAIL:'Este e-mail não é válido.',WEAK_PASSWORD:'A senha precisa ter pelo menos 6 caracteres.',TOO_MANY_ATTEMPTS_TRY_LATER:'Muitas tentativas. Espere alguns minutos.',USER_DISABLED:'Esta conta foi desativada.'};
 const FIM=['TOKEN_EXPIRED','USER_DISABLED','USER_NOT_FOUND','INVALID_REFRESH_TOKEN','INVALID_GRANT_TYPE','MISSING_REFRESH_TOKEN'];
 async function pede(url,op){
  let r;try{r=await fetch(url,{cache:'no-store',...op})}catch{throw falha('Sem conexão',0)}
  const d=await r.json().catch(()=>({}));if(r.ok)return d;
  const c=String(d.error?.message||'').split(' ')[0],cod=['FAILED_PRECONDITION','ALREADY_EXISTS','ABORTED'].includes(d.error?.status)?409:r.status;
  throw Object.assign(falha(ERROS[c]||(cod===429?'O limite grátis de hoje acabou. Tente de novo amanhã.':`O servidor respondeu com erro. Tente de novo. (${r.status})`),cod),{motivo:c})}
 const auth=(rota,corpo)=>pede(`https://identitytoolkit.googleapis.com/v1/accounts:${rota}?key=${CONTA.chave}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(corpo)});
 const lembra=()=>localStorage.setItem(GUARDA,JSON.stringify(sess));
 function abreSessao(d){sess={uid:d.localId,renova:d.refreshToken};id=d.idToken;vence=Date.now()+(+d.expiresIn-120)*1000;lembra()}
 function esquece(){sess=null;id=null;perfil=null;S=null;localStorage.removeItem(GUARDA)}
 async function token(){
  if(id&&Date.now()<vence)return id;
  try{const d=await pede(`https://securetoken.googleapis.com/v1/token?key=${CONTA.chave}`,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'refresh_token',refresh_token:sess.renova})});
   id=d.id_token;vence=Date.now()+(+d.expires_in-120)*1000;sess.renova=d.refresh_token;lembra();return id}
  catch(e){if(FIM.includes(e.motivo)){esquece();throw falha('Entre de novo com o seu e-mail e a sua senha.','fora')}throw e}}

 // Firestore: textos, números inteiros e listas deles.
 const raiz=`projects/${CONTA.projeto}/databases/(default)/documents`,nomeDoc=c=>`${raiz}/${c}`;
 const valor=v=>Array.isArray(v)?{arrayValue:{values:v.map(valor)}}:typeof v==='number'?{integerValue:String(Math.round(v))}:{stringValue:v},volta=v=>v.arrayValue?(v.arrayValue.values||[]).map(volta):'integerValue'in v?+v.integerValue:v.stringValue;
 const campos=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,valor(v)])),solta=d=>Object.fromEntries(Object.entries(d.fields||{}).map(([k,v])=>[k,volta(v)]));
 const fs=async(rota,corpo)=>pede('https://firestore.googleapis.com/v1/'+raiz+rota,{method:corpo?'POST':'GET',headers:{Authorization:'Bearer '+await token(),...(corpo?{'Content-Type':'application/json'}:{})},body:corpo&&JSON.stringify(corpo)});
 const doc=c=>fs('/'+c).then(solta,e=>{if(e.cod===404)return null;throw e});
 const lido=x=>({id:x.name.split('/').pop(),versao:x.updateTime,...solta(x)}),leDoc=c=>fs('/'+c).then(lido,e=>{if(e.cod===404)return null;throw e});
 /** Todos os documentos de uma coleção. */
 async function colecao(c){const l=[];let p='';do{const d=await fs(`/${c}?pageSize=300`+(p&&'&pageToken='+encodeURIComponent(p)));for(const x of d.documents||[])l.push(lido(x));p=d.nextPageToken||''}while(p);return l}
 /** Documentos em que `campo` é igual a `v`. */
 const consulta=async(c,campo,v)=>(await fs(':runQuery',{structuredQuery:{from:[{collectionId:c}],where:{fieldFilter:{field:{fieldPath:campo},op:'EQUAL',value:valor(v)}}}})).filter(x=>x.document).map(x=>lido(x.document));
 /** Grava e devolve a versão nova. `versao` = a que foi lida (null = ainda não existe; undefined = tanto faz); se mudou no meio, dá erro 409. */
 const gravaDoc=async(c,o,versao)=>(await fs(':commit',{writes:[{update:{name:nomeDoc(c),fields:campos(o)},...(versao===undefined?{}:{currentDocument:versao?{updateTime:versao}:{exists:false}})}]})).writeResults[0].updateTime;
 const admin=()=>!!sess&&sess.uid===CONTA.admin;

 /** Lê o cadastro e, se a pessoa pode entrar, a chave dos dados. Devolve a tela que cabe a ela, ou 'dentro'. */
 async function confere(){
  if(!sess)return'entrar';
  perfil=await doc('pessoas/'+sess.uid);visto=Date.now();if(!perfil)return'apelido';
  if(perfil.estado!=='aprovado'){S=null;await Promise.all(['f4_img','f4_dados'].map(x=>caches.delete(x))).catch(()=>{});return'recusado'}
  const g=await doc('segredos/github');if(!g)return'semchave';
  S={login:perfil.apelido,repo:CONTA.repo,token:g.token};return'dentro'}
 /** A chave foi trocada com o app aberto? Busca a nova. Devolve true se mudou. */
 async function renovaChave(){const velha=S?.token;try{return await confere()==='dentro'&&S.token!==velha}catch{return false}}

 async function segue(){
  let r;try{r=await confere()}catch(e){tela=e.cod==='fora'?'entrar':'erro';nota=e.message;return pinta()}
  if(r==='dentro'){nota='';$('#vLogin').hidden=true;$('#conta').replaceChildren();return depois()}
  if(tela!==r)nota='';tela=r;pinta()}
 const APELIDO=/^[a-z0-9_-]{2,20}$/,apelidoDe=s=>{const ap=s.trim().toLowerCase();if(!APELIDO.test(ap))throw falha('Apelido: de 2 a 20 letras sem acento, números, - ou _.');return ap};
 async function pedeAcesso(ap){
  const usado=()=>falha('Este apelido já está em uso. Escolha outro.');if(await doc('apelidos/'+ap))throw usado();
  const email=(await auth('lookup',{idToken:await token()})).users[0].email,novo=(c,o)=>({update:{name:nomeDoc(c),fields:campos(o)},currentDocument:{exists:false}});
  try{await fs(':commit',{writes:[novo('pessoas/'+sess.uid,{apelido:ap,email,estado:'aprovado'}),novo('apelidos/'+ap,{uid:sess.uid})]})}catch(e){if([403,409].includes(e.cod))throw usado();throw e}}

 // ---------- telas ----------
 const entrada=(k,rot,p)=>[cria('label',{class:'c',for:'c_'+k},rot),cria('input',{id:'c_'+k,required:true,autocapitalize:'none',spellcheck:'false',...p})],v=k=>$('#c_'+k).value;
 const campoEmail=()=>entrada('email','E-mail',{type:'email',autocomplete:'username'}),campoSenha=novo=>entrada('senha','Senha',{type:'password',autocomplete:novo?'new-password':'current-password',minlength:novo?6:undefined}),campoApelido=()=>entrada('apelido','Apelido',{autocomplete:'nickname',maxlength:20});
 const troca=(para,rot)=>cria('button',{type:'button',class:'op',onclick(){tela=para;nota='';pinta()}},rot),bSair=()=>cria('button',{type:'button',class:'op',onclick:()=>sair()},'Sair desta conta');
 function form(titulo,texto,itens,botao,faz,...fim){
  const m=cria('p',{class:'errada',role:'alert'},nota),b=cria('button',{class:'pri op'},botao);
  return cria('form',{async onsubmit(e){e.preventDefault();b.disabled=true;m.textContent='';nota='';try{await faz(m)}catch(x){m.className='errada';m.textContent=x.message}finally{b.disabled=false}}},cria('h1',{},titulo),texto?cria('p',{class:'peq'},texto):null,itens,b,m,fim)}
 const MESMA='É a mesma conta do Cavaleiro Mago.';
 const TELAS={
  entrar:()=>form('Entrar',MESMA,[campoEmail(),campoSenha()],'Entrar',async()=>{abreSessao(await auth('signInWithPassword',{email:v('email').trim(),password:v('senha'),returnSecureToken:true}));await segue()},troca('criar','Criar conta'),troca('esqueci','Esqueci a senha')),
  criar:()=>form('Criar conta','Ela vale também no Cavaleiro Mago.',[campoApelido(),campoEmail(),campoSenha(true)],'Criar conta',async()=>{
   const ap=apelidoDe(v('apelido'));abreSessao(await auth('signUp',{email:v('email').trim(),password:v('senha'),returnSecureToken:true}));
   try{await pedeAcesso(ap)}catch(e){tela='apelido';nota=e.message;return pinta()}await segue()},troca('entrar','Já tenho conta')),
  esqueci:()=>form('Esqueci a senha','Você recebe um e-mail com um link para criar outra senha.',[campoEmail()],'Enviar',async m=>{
   try{await auth('sendOobCode',{requestType:'PASSWORD_RESET',email:v('email').trim()})}catch(e){if(e.motivo!=='EMAIL_NOT_FOUND')throw e}
   m.className='certa';m.textContent='Se houver uma conta com este e-mail, o link chega em alguns minutos. Olhe também o spam.'},troca('entrar','Voltar')),
  apelido:()=>form('Escolha o seu apelido',null,[campoApelido()],'Entrar',async()=>{await pedeAcesso(apelidoDe(v('apelido')));await segue()},bSair()),
  recusado:()=>form('Sem acesso','Esta conta não tem acesso. Se for engano, fale com quem administra.',[],'Verificar agora',segue,bSair()),
  semchave:()=>form('Quase pronto','Quem administra ainda está terminando a configuração.',[],'Verificar agora',segue,bSair()),
  erro:()=>form('Não consegui entrar',null,[],'Tentar de novo',segue,bSair())};
 function pinta(){$('#carga').hidden=true;$('#vLogin').hidden=false;$('#conta').replaceChildren(TELAS[tela]())}

 // Bloqueado com o app aberto: descobre ao voltar para ele.
 document.addEventListener('visibilitychange',()=>{if(document.hidden||!S||Date.now()-visto<6e5)return;confere().then(r=>{if(r!=='dentro')location.reload()}).catch(e=>{if(e.cod==='fora')location.reload()})});
 return{abre(f){depois=f;return segue()},esquece,renovaChave,admin,leDoc,colecao,consulta,gravaDoc}})();
