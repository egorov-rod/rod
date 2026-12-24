(function(){
'use strict';
var root=document.body.getAttribute('data-root')||'.';
// поиск по людям
var inp=document.getElementById('q'),ul=document.getElementById('qr');
function norm(s){return s.toLowerCase().replace(/ё/g,'е');}
if(inp&&window.PEOPLE){
  var found=[],act=-1;
  function draw(){ul.innerHTML=found.length?found.map(function(p,i){return '<li><a class="'+(i===act?'act':'')+'" href="'+root+'/'+p.u+'">'+p.n+'<span>'+p.y+'</span></a></li>';}).join(''):'<li style="padding:6px 8px;color:var(--ink3)">Никого не нашлось</li>';ul.classList.add('on');}
  inp.addEventListener('input',function(){var v=norm(inp.value.trim());act=-1;
    if(!v){ul.classList.remove('on');return;}
    var w=v.split(/\s+/);
    found=window.PEOPLE.filter(function(p){var t=norm(p.n+' '+p.y);return w.every(function(x){return t.indexOf(x)>=0;});}).sort(function(a,b){return (b.l-a.l)||(b.r-a.r);}).slice(0,14);draw();});
  inp.addEventListener('keydown',function(e){
    if(e.key==='ArrowDown'){act=Math.min(found.length-1,act+1);draw();e.preventDefault();}
    else if(e.key==='ArrowUp'){act=Math.max(0,act-1);draw();e.preventDefault();}
    else if(e.key==='Enter'&&found.length){location.href=root+'/'+found[Math.max(0,act)].u;}
    else if(e.key==='Escape'){ul.classList.remove('on');inp.blur();}});
  document.addEventListener('click',function(e){if(!e.target.closest('.srch')) ul.classList.remove('on');});
  document.addEventListener('keydown',function(e){if(e.key==='/'&&document.activeElement!==inp){inp.focus();e.preventDefault();}});
}
// просмотр изображений
var lb=document.createElement('div');lb.className='lb';lb.innerHTML='<button class="x" aria-label="Закрыть">×</button><img alt=""><div class="cap"></div>';document.body.appendChild(lb);
var lbi=lb.querySelector('img'),lbc=lb.querySelector('.cap');
document.addEventListener('click',function(e){var im=e.target.closest('img[data-full]');if(!im) return;
  lbi.src=im.getAttribute('src');lbc.innerHTML=(im.getAttribute('alt')||'')+(im.getAttribute('data-full')?' <a href="'+im.getAttribute('data-full')+'" target="_blank">Оригинал ↗</a>':'');lb.classList.add('on');});
lb.addEventListener('click',function(e){if(e.target===lb||e.target.classList.contains('x')) lb.classList.remove('on');});
document.addEventListener('keydown',function(e){if(e.key==='Escape') lb.classList.remove('on');});
// подсказки на диаграммах: элементы с data-tip
var tip=document.createElement('div');tip.className='vtip';document.body.appendChild(tip);
document.addEventListener('mouseover',function(e){var t=e.target.closest&&e.target.closest('[data-tip]');if(!t){tip.classList.remove('on');return;}tip.innerHTML=t.getAttribute('data-tip');tip.classList.add('on');});
document.addEventListener('mousemove',function(e){if(!tip.classList.contains('on')) return;var x=e.clientX+14,y=e.clientY+14;
  if(x+tip.offsetWidth>innerWidth-8) x=e.clientX-tip.offsetWidth-14;if(y+tip.offsetHeight>innerHeight-8) y=e.clientY-tip.offsetHeight-14;tip.style.left=x+'px';tip.style.top=y+'px';});
// подсветка оглавления
var links=[].slice.call(document.querySelectorAll('.toc > a'));
if(links.length&&'IntersectionObserver' in window){
  var map={};links.forEach(function(a){map[a.getAttribute('href').slice(1)]=a;});
  var io=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){links.forEach(function(a){a.classList.remove('on');});var a=map[en.target.id];if(a) a.classList.add('on');}});},{rootMargin:'-20% 0px -70% 0px'});
  Object.keys(map).forEach(function(id){var s=document.getElementById(id);if(s) io.observe(s);});
}
})();
