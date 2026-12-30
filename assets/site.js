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
// меню на узком экране: щелчок мимо и Escape закрывают
var bg=document.querySelector('.burger');
if(bg){document.addEventListener('click',function(e){if(!e.target.closest('.burger')) bg.open=false;});document.addEventListener('keydown',function(e){if(e.key==='Escape') bg.open=false;});}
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
// примечания в «Легендах»: карточка у номера; мышью — при наведении, на телефоне и с клавиатуры — по нажатию
if(document.querySelector('sup.fn')){
  var np=document.createElement('div'),nb=null,pin=false,nt=0;np.className='fnpop';np.hidden=true;np.setAttribute('role','note');document.body.appendChild(np);
  var nOff=function(){clearTimeout(nt);if(nb) nb.setAttribute('aria-expanded','false');nb=null;pin=false;np.hidden=true;};
  var nOn=function(b){clearTimeout(nt);if(nb===b) return;nOff();nb=b;b.setAttribute('aria-expanded','true');
    np.innerHTML='<b class="n">Примечание '+b.textContent+'</b>'+b.parentNode.nextElementSibling.innerHTML;np.hidden=false;
    var r=b.getBoundingClientRect(),W=document.documentElement.clientWidth,h=np.offsetHeight,up=r.bottom+10+h>innerHeight&&r.top-10-h>60;
    np.style.left=Math.max(12,Math.min(r.left-24,W-np.offsetWidth-12))+scrollX+'px';np.style.top=(up?r.top-h-10:r.bottom+10)+scrollY+'px';};
  var nBtn=function(e){return e.target.closest&&e.target.closest('sup.fn button');};
  document.addEventListener('pointerover',function(e){if(e.pointerType!=='mouse') return;var b=nBtn(e);if(b){if(!pin) nOn(b);}
    else if(np.contains(e.target)) clearTimeout(nt);else if(nb&&!pin){clearTimeout(nt);nt=setTimeout(nOff,220);}});
  document.addEventListener('click',function(e){var b=nBtn(e);if(b){if(nb===b&&pin) nOff();else{if(nb!==b) nOn(b);clearTimeout(nt);pin=true;}}else if(nb&&!np.contains(e.target)) nOff();});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&nb){var b=nb;nOff();b.focus();}});
  addEventListener('resize',nOff);
}
// прямые предки: шапка поколений едет вместе со схемой, под указателем — линия от Данилы и предки человека
var fan=document.getElementById('fan');
if(fan){
  var fb=fan.querySelector('.fbody'),fh=fan.querySelector('.fhead'),fc=fan.querySelector('.fcan'),fn=[].slice.call(fc.querySelectorAll('[data-n]')),tapped=null,touch=false;
  fb.addEventListener('scroll',function(){fh.scrollLeft=fb.scrollLeft;if(touch) fanOff();});
  if(innerWidth<700) fb.scrollLeft=fc.querySelector('[data-n="16"]').offsetLeft;   // на телефоне сразу видны плашки, а не пустой край у Данилы
  var up=function(a,b){while(a>b) a=Math.floor(a/2);return a===b;};
  var fanOn=function(a){var n=+a.getAttribute('data-n');fc.classList.add('hov');fn.forEach(function(e){var m=+e.getAttribute('data-n');e.classList.toggle('on',up(n,m)||up(m,n));});};
  var fanOff=function(){fc.classList.remove('hov');tip.classList.remove('on');tapped=null;};
  var fanTip=function(a){var r=a.getBoundingClientRect();tip.innerHTML=a.getAttribute('data-tip');tip.classList.add('on');
    tip.style.left=Math.max(8,Math.min(r.left,innerWidth-tip.offsetWidth-8))+'px';tip.style.top=(r.bottom+8+tip.offsetHeight>innerHeight-8?r.top-tip.offsetHeight-8:r.bottom+8)+'px';};
  fc.addEventListener('pointerdown',function(e){touch=e.pointerType!=='mouse';});
  fc.addEventListener('mouseover',function(e){var a=e.target.closest('a');if(a) fanOn(a);else if(!tapped) fc.classList.remove('hov');});
  fc.addEventListener('mouseleave',function(){if(!tapped) fanOff();});
  fc.addEventListener('focusin',function(e){var a=e.target.closest('a');if(a&&!touch&&a.matches(':focus-visible')){fanOn(a);fanTip(a);}});
  fc.addEventListener('focusout',function(){if(!touch) fanOff();});
  // на телефоне первое касание показывает подсказку, второе открывает страницу
  document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('.fcan a');if(!a){if(tapped) fanOff();return;}
    if(touch&&tapped!==a){e.preventDefault();tapped=a;fanOn(a);fanTip(a);}});
}
// подсветка оглавления
var links=[].slice.call(document.querySelectorAll('.toc > a'));
if(links.length&&'IntersectionObserver' in window){
  var map={};links.forEach(function(a){map[a.getAttribute('href').slice(1)]=a;});
  var io=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){links.forEach(function(a){a.classList.remove('on');});var a=map[en.target.id];if(a) a.classList.add('on');}});},{rootMargin:'-20% 0px -70% 0px'});
  Object.keys(map).forEach(function(id){var s=document.getElementById(id);if(s) io.observe(s);});
}
})();
