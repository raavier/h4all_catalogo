// Um Firestore de mentira, na memória, com o que o app usa: ler, consultar por igualdade, listar e gravar com a versão lida.
const raiz='/documents/';
export function nuvem(){
 const docs=new Map();let relogio=0,fora=false;const erro=(status,nome)=>({status,o:{error:{code:status,status:nome,message:nome}}}),doc=(c,x)=>({name:'projects/x/databases/(default)'+raiz+c,updateTime:x.v,createTime:x.v,fields:x.f}),de=v=>JSON.stringify(v);
 return{docs,cai(v){fora=v},valor:(c,k)=>{const f=docs.get(c)?.f[k];return f&&(f.stringValue??+f.integerValue)},
  /** Responde a um pedido do app: {status,o}, ou null se o endereço não é daqui. */
  atende(url,metodo,corpo){
   const u=new URL(url);if(u.host!=='firestore.googleapis.com')return null;const r=decodeURIComponent(u.pathname).split('/documents')[1]||'';
   if(!/^(:commit|:runQuery|\/f4_)/.test(r))return null;if(fora)return erro(403,'PERMISSION_DENIED');const b=corpo?JSON.parse(corpo):null;
   if(r===':commit'){const res=[];for(const w of b.writes){const c=w.update.name.split(raiz)[1],a=docs.get(c),p=w.currentDocument;if(p&&(p.exists===false?a:!a||a.v!==p.updateTime))return erro(409,p.exists===false?'ALREADY_EXISTS':'FAILED_PRECONDITION');const v=new Date(1e12+ ++relogio).toISOString();docs.set(c,{v,f:w.update.fields});res.push({updateTime:v})}return{status:200,o:{writeResults:res}}}
   if(r===':runQuery'){const q=b.structuredQuery,c=q.from[0].collectionId,f=q.where.fieldFilter;const l=[...docs].filter(([k,x])=>k.startsWith(c+'/')&&de(x.f[f.field.fieldPath])===de(f.value)).map(([k,x])=>({document:doc(k,x)}));return{status:200,o:l.length?l:[{readTime:'x'}]}}
   const c=r.slice(1);if(c.includes('/')){const x=docs.get(c);return x?{status:200,o:doc(c,x)}:erro(404,'NOT_FOUND')}return{status:200,o:{documents:[...docs].filter(([k])=>k.startsWith(c+'/')).map(([k,x])=>doc(k,x))}}}}}
