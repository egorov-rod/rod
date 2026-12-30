// Вход по паролю для опубликованной копии архива.
// Страница содержит зашифрованный HTML (AES-CBC, ключ — PBKDF2 от пароля); ключ после входа хранится в браузере.
(function(){
'use strict';
var CFG=window.__GATE, KEYNAME='egorov-archive-key-'+CFG.salt.slice(0,8);
function b64(s){var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;}
function hex(u){return Array.prototype.map.call(u,function(x){return ('0'+x.toString(16)).slice(-2);}).join('');}
function unhex(h){var u=new Uint8Array(h.length/2);for(var i=0;i<u.length;i++)u[i]=parseInt(h.substr(i*2,2),16);return u;}
function importRaw(raw){return crypto.subtle.importKey('raw',raw,{name:'AES-CBC'},false,['decrypt']);}
function dec(key,blob){var p=blob.split(':');
  return crypto.subtle.decrypt({name:'AES-CBC',iv:unhex(p[0])},key,b64(p[1])).then(function(buf){
    var ds=new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip')));return ds.text();});}
function derive(pw){var enc=new TextEncoder();
  return crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']).then(function(k){
    return crypto.subtle.deriveBits({name:'PBKDF2',salt:unhex(CFG.salt),iterations:CFG.iter,hash:'SHA-256'},k,256);}).then(function(b){return new Uint8Array(b);});}
function stored(){try{return localStorage.getItem(KEYNAME)||sessionStorage.getItem(KEYNAME);}catch(e){return null;}}
function forget(){try{localStorage.removeItem(KEYNAME);sessionStorage.removeItem(KEYNAME);}catch(e){}}
function open(raw){return importRaw(raw).then(function(key){
  return dec(key,CFG.check).then(function(t){if(t!=='ok') throw new Error('bad');
    return Promise.all([dec(key,PAGE),window.__P?dec(key,window.__P):Promise.resolve(null)]);});}).then(function(r){
    var html=r[0];
    if(r[1]!=null) html=html.replace('<!--PEOPLE-->','<script>'+r[1].replace(/<\//g,'<\\/')+'</script>');
    document.open();document.write(html);document.close();});}
function form(err){
  document.body.innerHTML='<form id="g" style="max-width:340px;margin:18vh auto 0;padding:28px 26px;background:#fffdf8;border:1px solid #e4ddcf;border-radius:16px;font:15px/1.5 -apple-system,system-ui,sans-serif;color:#2b2620;box-shadow:0 6px 24px rgba(0,0,0,.06)">'+
    '<div style="font:600 24px/1.2 Georgia,serif;margin-bottom:6px">Семейный архив</div>'+
    '<div style="color:#7a7265;font-size:13.5px;margin-bottom:18px">Архив закрыт паролем. Спросите его у Данилы.</div>'+
    '<input id="pw" type="password" autocomplete="current-password" placeholder="Пароль" style="width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #d9d0bf;border-radius:10px;font-size:15px;background:#fff">'+
    '<label style="display:flex;gap:8px;align-items:center;margin:12px 0 16px;font-size:13.5px;color:#5a5348"><input id="rm" type="checkbox" checked> Запомнить на этом устройстве</label>'+
    '<button style="width:100%;padding:10px;border:0;border-radius:10px;background:#2b2620;color:#fff;font-size:15px;cursor:pointer">Войти</button>'+
    '<div id="er" style="color:#a8282d;font-size:13.5px;margin-top:10px;min-height:1em">'+(err||'')+'</div></form>';
  var f=document.getElementById('g'),pw=document.getElementById('pw');pw.focus();
  f.onsubmit=function(e){e.preventDefault();var rm=document.getElementById('rm').checked,b=f.querySelector('button');b.disabled=true;b.textContent='Проверяю…';
    derive(pw.value).then(function(raw){var h=hex(raw);
      return open(raw).then(function(){try{(rm?localStorage:sessionStorage).setItem(KEYNAME,h);}catch(e){}});
    }).catch(function(){form('Пароль не подошёл.');});};
}
var PAGE='';
function start(){
  var el=document.getElementById('enc');PAGE=el?el.textContent.trim():'';
  if(!window.crypto||!crypto.subtle||!window.DecompressionStream){document.body.innerHTML='<p style="font:16px system-ui;margin:20vh auto;max-width:420px">Браузер не поддерживает расшифровку. Откройте архив в свежей версии Safari, Chrome или Firefox.</p>';return;}
  var k=stored();
  if(k) open(unhex(k)).catch(function(){forget();form();}); else form();
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start); else start();
})();
