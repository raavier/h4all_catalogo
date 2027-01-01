// Leitura do repositório privado: dados e imagens. Nenhum conteúdo do jogo fica neste repositório.
/* global Conta */
'use strict';
const API='https://api.github.com/repos/';
const falha=(m,cod)=>Object.assign(new Error(m),{cod});
/** A versão, bem pequena, sempre no canto de baixo. */
{const v=new URL(document.currentScript.src).searchParams.get('v');if(v){const e=document.createElement('small');e.id='versao';e.textContent='v'+v;document.body.append(e)}}
let S=null; // {login,repo,token}: só na memória, preenchido por conta.js quando a pessoa tem acesso

async function sair(){Conta.esquece();await Promise.all(['f4_img','f4_dados'].map(x=>caches.delete(x)));location.hash='';location.reload()}

/** Só leitura: a chave não grava. */
async function gh(rota,{cru,denovo}={}){
 let r;try{r=await fetch(API+S.repo+rota,{cache:'no-store',headers:{Authorization:'Bearer '+S.token,Accept:cru?'application/vnd.github.raw+json':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}})}
 catch{throw falha('Sem conexão',0)}
 if(r.ok)return cru?r:r.json();
 if(r.status===401&&!denovo&&await Conta.renovaChave())return gh(rota,{cru,denovo:true});
 if(r.status===401)throw falha('O acesso expirou. Quem administra o app precisa renovar a chave.',401);
 if(r.status===403||r.status===429)throw falha('O GitHub recusou agora (limite de uso ou permissão). Tente daqui a pouco.',r.status);
 // Um repositório privado fora do alcance da chave responde 404, como se não existisse.
 if(r.status===404&&rota==='/contents/')throw falha('A chave dos dados ainda não alcança o repositório deste app.',404);
 throw falha('Erro do GitHub ('+r.status+')',r.status);
}
/** O catálogo fica no aparelho pelo sha do git, que muda junto com o conteúdo: uma pergunta diz a versão, e só baixa se mudou. */
async function lerCatalogo(){
 const sha=(await gh('/contents/')).find(f=>f.name==='catalogo.json')?.sha;if(!sha)throw falha('O catálogo não está no repositório dos dados.');
 const c=await caches.open('f4_dados').catch(()=>null),pasta=location.origin+'/_f4/dados/';
 try{const r=await c?.match(pasta+sha);if(r)return await r.json()}catch{}
 const t=await(await gh('/git/blobs/'+sha,{cru:true})).text(),o=JSON.parse(t);
 try{for(const k of await c.keys())await c.delete(k);await c.put(pasta+sha,new Response(t))}catch{}
 return o}

/* Imagens: baixadas uma vez e guardadas no aparelho. O nome muda quando a imagem muda. */
const urls=new Map(),espera=[];let ativos=0;
function vez(){if(ativos<8)return ativos++,Promise.resolve();return new Promise(r=>espera.push(r)).then(()=>{ativos++})}
async function blobDe(nome){
 const c=await caches.open('f4_img').catch(()=>null),chave=location.origin+'/_f4/img/'+nome,r=await c?.match(chave);if(r)return r.blob();
 await vez();
 try{const b=new Blob([await(await gh('/contents/img/'+nome,{cru:true})).arrayBuffer()],{type:'image/webp'});await c?.put(chave,new Response(b)).catch(()=>{});return b}
 finally{ativos--;espera.shift()?.()}}
/** Endereço da imagem; `t` é 'p' (pequena) ou 'm' (média). */
function urlImagem(img,t){const k=img+'_'+t;if(!urls.has(k)){const p=blobDe(k+'.webp').then(b=>URL.createObjectURL(b));p.catch(()=>urls.delete(k));urls.set(k,p)}return urls.get(k)}
const obs=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){obs.unobserve(e.target);e.target._ir()}}),{rootMargin:'300px'});
function imagem(img,t,p={}){const e=document.createElement('img');e.alt=p.alt||'';if(p.class)e.className=p.class;if(p.onclick)e.onclick=p.onclick;e._ir=()=>urlImagem(img,t).then(u=>e.src=u,()=>{e.alt='Imagem não carregou'});obs.observe(e);return e}
