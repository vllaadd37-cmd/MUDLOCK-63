
const challengeSlot=document.getElementById('challengeData');
const rivalData=challengeSlot.textContent;challengeSlot.textContent='';
const gameSource='<!doctype html>\n'+document.documentElement.outerHTML;
const $=id=>document.getElementById(id);
function fail(err){$('loading').hidden=false;$('loading').textContent='Не удалось запустить 3D. Проверьте поддержку WebGL 2 и аппаратное ускорение в браузере. '+(err?.message||'');const btn=document.createElement('button');btn.textContent='В меню';btn.onclick=()=>location.reload();$('loading').append(btn)}
window.addEventListener('error',e=>fail(e.error||e));
window.addEventListener('unhandledrejection',e=>fail(e.reason));
// Same pinned CDN release, packed so a downloaded copy works without a connection.
async function loadThree(){
 const urls=[];
 function moduleURL(source){
  let u=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));urls.push(u);return u
 }
 async function inflate(id){
  const packed=atob($(id).textContent.trim()),bytes=new Uint8Array(packed.length);
  for(let i=0;i<bytes.length;i++)bytes[i]=packed.charCodeAt(i);
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
 }
 try{
  const [core,webgl]=await Promise.all([inflate('r180-core'),inflate('r180-webgl')]);
  return await import(moduleURL(webgl.replaceAll('./three.core.min.js',moduleURL(core))))
 }catch{
  return import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js').catch(()=>import('https://unpkg.com/three@0.180.0/build/three.module.min.js'))
 }finally{for(let url of urls)URL.revokeObjectURL(url)}
}
