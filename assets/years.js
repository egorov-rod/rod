/* Годы жизни: «общая фотография» одного десятилетия. Ряды — возраст, цвет — ветвь. Плашки лежат в HTML, здесь — кто где стоит. */
(function(){
'use strict';
window.addEventListener('error',function(e){document.documentElement.setAttribute('data-err',String(e.message)+' @'+e.lineno);});
var box=document.getElementById('yl');if(!box) return;
var D=JSON.parse(document.getElementById('yd').textContent),NOW=D.now,P=D.p,EV=D.ev,BR=D.br,$=function(s){return box.querySelector(s);};
var stage=$('.yl-stage'),els=[].slice.call(stage.querySelectorAll('.yt')),byId={};
P.forEach(function(p,i){p.i=i;p.el=els[i];p.cap=els[i].querySelector('em');byId[p.id]=p;p.start=p.b!=null?p.b:p.f;p.on=false;p.nm=p.el.getAttribute('data-n');});
var D0=Math.floor(Math.min.apply(null,P.map(function(p){return p.start;}))/10)*10,D1=Math.floor(NOW/10)*10;
var BANDS=[[60,999,'60 и старше'],[40,59,'40–59 лет'],[20,39,'20–39 лет'],[10,19,'10–19 лет'],[0,9,'до 10 лет'],[-1,-1,'возраст неизвестен']];
var labs=BANDS.map(function(b){var e=document.createElement('div');e.className='yl-band';e.innerHTML='<span><b>'+b[2]+'</b><i></i></span>';stage.insertBefore(e,stage.firstChild);return e;});
var S={d:D1,y:null,br:{},dir:false,may:false,sel:null,play:null,sp:1};
var calm=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function plural(n,a,b,c){var m=n%100,k=n%10;return (m>10&&m<20)?c:k===1?a:(k>1&&k<5?b:c);}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function last(p){return S.may&&p.m!=null?p.m:p.e;}
function pass(p){return (!S.dir||p.dir)&&(!Object.keys(S.br).length||S.br[p.br]);}
function alive(p,a,b){return p.start<=b&&last(p)>=a;}          // жил хотя бы один год из промежутка
function age(p,y){return p.b==null?null:y-p.b;}
function bandOf(p,y){var a=age(p,y);if(a==null) return 5;for(var i=0;i<5;i++) if(a>=BANDS[i][0]) return i;return 4;}
// год, по которому человек стоит в ряду: сам год или середина десятилетия (кто не дожил или ещё не родился — ближайший свой год)
function at(p,y,d){return y!=null?y:Math.max(p.start,Math.min(last(p),d+5,NOW));}
function people(d,y){return P.filter(function(p){return pass(p)&&(y!=null?alive(p,y,y):alive(p,d,Math.min(d+9,NOW)));});}
function caption(p,d,y){
  var f=p.s==='ж',ap=p.ba?'~':'';
  if(y!=null){var a=age(p,y);
    if(p.b===y&&p.d===y) return f?'родилась и умерла':'родился и умер';
    if(p.b===y) return f?'родилась':'родился';
    if(p.d===y) return (f?'умерла':'умер')+(a!=null?', '+(ap||(p.da?'~':''))+a:'');
    if(y>p.e) return 'возможно';
    if(a==null) return 'упоминается';
    return a<=0?'до года':ap+a+' '+plural(a,'год','года','лет');}
  var b=p.b!=null&&p.b>=d,e=p.d!=null&&p.d<=d+9;
  if(b&&e) return p.b===p.d?String(p.b):p.b+'–'+p.d;
  if(b) return 'род. '+p.b;
  if(e) return 'ум. '+(p.da?'~':'')+p.d;
  if(d>p.e) return 'возможно';
  if(p.b==null) return p.f>=d?'упом. '+p.f:'упоминается';
  var z=Math.min(d+9,p.e)-p.b;return ap+(z>d-p.b?(d-p.b)+'–'+z:z+' '+plural(z,'год','года','лет'));}
function place(p,a){var r=null;p.st.forEach(function(s){if(s[1]<=a) r=s[0];});return r;}
// ── раскладка: высота рядов одна на всё десятилетие, поэтому при смене года ряды не прыгают
var LAB=96,cur={};
function lines(list,d,y,per){var c=[0,0,0,0,0,0];list.forEach(function(p){c[bandOf(p,at(p,y,d))]++;});return c.map(function(n){return Math.ceil(n/per);});}
function layout(){
  var W=stage.clientWidth,small=W<700;LAB=small?0:96;var iw=W-LAB-8,all=people(S.d,null),sets=[[all,null]];
  for(var y=S.d;y<=Math.min(S.d+9,NOW);y++) sets.push([people(S.d,y),y]);
  var room=Math.max(330,innerHeight-stage.getBoundingClientRect().top-scrollY-$('.yl-time').offsetHeight-4),k,g,TOP=small?22:0;
  // самый крупный размер, при котором всё помещается на экран; при равном размере — самые широкие плашки, чтобы имена не обрезались
  var tw,av,th,fs,per,L,h,H,TWS=small?[Math.floor(iw/Math.max(4,Math.round(iw/72)))]:[96,88,80,72,64,60],kmin=small?0.95:0.57,ok=false;
  for(k=small?1:1.7;!ok;k-=0.05){
    av=Math.round(40*k);fs=Math.max(11,Math.min(14,12*k));th=Math.round(av+3+fs*3.27+(k>0.85?8:4));var pad=k>0.85?10:5;
    for(var t=0;t<TWS.length&&!ok;t++){tw=TWS[t]+(k>1?Math.round((k-1)*24):0);per=Math.max(1,Math.floor(iw/tw));L=[0,0,0,0,0,0];
      sets.forEach(function(s){lines(s[0],S.d,s[1],per).forEach(function(n,i){L[i]=Math.max(L[i],n);});});
      h=L.map(function(n,i){return n?n*th+pad+TOP:(i===5?0:small?0:24);});H=h.reduce(function(a,b){return a+b;},0);
      ok=H<=room||(k<=kmin&&t===TWS.length-1);}}
  g={tw:tw,av:av,th:th,per:per,h:h,k:k,iw:iw,TOP:TOP};
  stage.style.setProperty('--av',av+'px');stage.style.setProperty('--tw',tw+'px');stage.style.setProperty('--fs',fs.toFixed(1)+'px');
  stage.style.height=Math.max(H,small?0:room)+'px';
  // в ряду, где людей мало, плашки шире — имена видны целиком
  var C=[0,0,0,0,0,0];sets.forEach(function(s){lines(s[0],S.d,s[1],1).forEach(function(n,i){if(n) C[i]=Math.max(C[i],Math.ceil(n/Math.ceil(n/per)));});});
  g.rw=C.map(function(c,i){return c?Math.max(tw,Math.min(112,Math.floor(iw/c))):tw;});
  var y0=0,extra=small?0:Math.max(0,room-H)/Math.max(1,h.filter(function(x){return x>30;}).length);
  g.y=h.map(function(x,i){var r=y0;y0+=x+(x>30?extra:0);g.h[i]=x+(x>30?extra:0);return r;});return g;}
var G=null;
function draw(re){
  var list=people(S.d,S.y);head(list);          // сначала подписи: от их высоты зависит место для людей
  if(re||!G) G=layout();
  var rows=[[],[],[],[],[],[]],show={};
  list.forEach(function(p){rows[bandOf(p,at(p,S.y,S.d))].push(p);show[p.i]=1;});
  rows.forEach(function(r,i){
    r.sort(function(a,b){return a.bo-b.bo||a.start-b.start||a.i-b.i;});
    var lab=labs[i];lab.style.top=G.y[i]+'px';lab.style.height=G.h[i]+'px';lab.classList.toggle('no',!G.h[i]);lab.querySelector('i').textContent=r.length||'';
    var n=Math.ceil(r.length/G.per),hh=n*G.th,oy=G.y[i]+G.TOP+(G.TOP?4:(G.h[i]-hh)/2),q=n?Math.ceil(r.length/n):1;
    r.forEach(function(p,j){var l=Math.floor(j/q),c=j%q,m=Math.min(q,r.length-l*q);
      p.x=Math.round(LAB+4+(G.iw-m*G.rw[i])/2+c*G.rw[i]);p.w=G.rw[i];p.yy=Math.round(oy+l*G.th);});});
  var fresh=[];
  P.forEach(function(p){var e=p.el,on=!!show[p.i];
    if(on){p.cap.textContent=p.cp=caption(p,S.d,S.y);
      e.classList.toggle('gone',S.y!=null?p.d===S.y&&p.b!==S.y:false);e.classList.toggle('born',S.y!=null&&p.b===S.y);
      e.classList.toggle('may',(S.y!=null?S.y:S.d)>p.e);
      if(!p.on){e.style.transition='none';fresh.push(p);}
      e.style.width=p.w+'px';e.style.transform='translate('+p.x+'px,'+p.yy+'px)';}
    if(on!==p.on&&!on) e.classList.remove('on');
    p.on=on;e.classList.toggle('sel',S.sel===p.id);});
  if(fresh.length){void stage.offsetWidth;fresh.forEach(function(p){p.el.style.transition='';p.el.classList.add('on');});}
  strip();if(hovP) unkin();
  document.documentElement.setAttribute('data-ok',list.length);
  if(!S.play) hash();}
// ── подписи: сколько людей, кто родился и умер, что происходило в стране
function names(l){var n=l.slice(0,4).map(function(p){return p.nm.split(' ')[0];}).join(', ');return l.length>4?n+' и ещё '+(l.length-4):n;}
function head(list){
  var y=S.y,d=S.d,e=Math.min(d+9,NOW),A=y!=null?y:d,B=y!=null?y:e;
  $('.yl-now').innerHTML=y!=null?y:d+'<small>-е</small>';
  var bo=list.filter(function(p){return p.b!=null&&p.b>=A&&p.b<=B;}),de=list.filter(function(p){return p.d!=null&&p.d>=A&&p.d<=B;}),di=list.filter(function(p){return p.dir===1;}).length;
  var may=P.filter(function(p){return pass(p)&&p.m!=null&&p.e<A&&p.m>=A;}).length;
  $('.yl-n').innerHTML='<b>'+list.length+'</b> '+plural(list.length,'человек','человека','человек')+(S.dir?'':'<span>'+di+' '+plural(di,'прямой предок','прямых предка','прямых предков')+'</span>');
  $('.yl-news').innerHTML=y!=null?((bo.length?'<span>+ '+(bo.length>1?'родились ':bo[0].s==='ж'?'родилась ':'родился ')+esc(names(bo))+'</span>':'')+(de.length?'<span>− '+(de.length>1?'умерли ':de[0].s==='ж'?'умерла ':'умер ')+esc(names(de))+'</span>':'')||'<span>никто не родился и не умер</span>')
    :'<span>+ родились '+bo.length+'</span><span>− умерли '+de.length+'</span>';
  var mb=$('.yl-may');mb.hidden=!may&&!S.may;mb.setAttribute('aria-pressed',S.may);mb.querySelector('span').textContent='Возможно, ещё живы: '+may;
  var yb=$('.yl-years'),h='<button data-y="" aria-pressed="'+(y==null)+'" aria-label="всё десятилетие">всё<span>десятилетие</span></button>';
  for(var q=d;q<d+10;q++){var b0=0,d0=0;P.forEach(function(p){if(pass(p)){if(p.b===q) b0++;if(p.d===q) d0++;}});
    h+='<button data-y="'+q+'"'+(q>NOW?' disabled':'')+' aria-pressed="'+(q===y)+'" aria-label="'+q+' год"><b><span>'+String(q).slice(0,2)+'</span>'+String(q).slice(2)+'</b><i>'+(b0?'<u>+'+b0+'</u>':'')+(d0?'<s>−'+d0+'</s>':'')+'</i></button>';}
  h+='<div class="yl-ev">'+EV.filter(function(v){return v.a<=e&&v.b>=d;}).map(function(v){var a=Math.max(v.a,d),b=Math.min(v.b,d+9),on=y!=null&&v.a<=y&&v.b>=y,w=v.a===v.b?v.a:v.a+'–'+v.b;
    return '<a class="'+(on?'on':'')+'" style="grid-column:'+(a-d+2)+'/span '+(b-a+1)+'" href="https://ru.wikipedia.org/wiki/'+encodeURIComponent(v.w.replace(/ /g,'_'))+'" target="_blank" rel="noopener noreferrer" data-tip="'+esc('<b class="y">'+esc(v.t)+'</b><span class="y">'+esc(v.d||w)+'</span>'+esc(v.n)+'<span class="y">Щелчок — статья в Википедии</span>')+'"><i>'+w+'</i><span>'+esc(v.t)+'</span><em>'+esc(v.n)+'</em></a>';}).join('')+'</div>';
  yb.innerHTML=h;var eo=yb.querySelector('.yl-ev .on'),es=yb.querySelector('.yl-ev');if(eo&&es.scrollWidth>es.clientWidth) es.scrollLeft=eo.offsetLeft-es.offsetLeft;
  var c={};P.forEach(function(p){if((!S.dir||p.dir)&&(y!=null?alive(p,y,y):alive(p,d,e))) c[p.br]=(c[p.br]||0)+1;});
  box.querySelectorAll('.yl-br [data-br]').forEach(function(b){var id=b.dataset.br,on=id?!!S.br[id]:!Object.keys(S.br).length;b.setAttribute('aria-pressed',on);
    if(id){b.querySelector('u').textContent=c[id]||0;b.classList.toggle('zero',!c[id]);}});
  $('[data-dir="0"]').setAttribute('aria-pressed',!S.dir);$('[data-dir="1"]').setAttribute('aria-pressed',S.dir);
  $('.yl-prev').disabled=d<=D0;$('.yl-next').disabled=d>=D1;}
// ── строка времени: сколько людей жило в каждом десятилетии
var svg=$('.yl-time svg'),TW=0,DW=0,TH=74;
function strip(){
  TW=svg.clientWidth;TH=svg.clientHeight;DW=TW/((D1-D0)/10+1);var n=[],mx=1,t=[],h='';
  for(var d=D0;d<=D1;d+=10){var a=0,b=0;P.forEach(function(p){if(p.start<=d+9&&p.e>=d){a++;if(pass(p)) b++;}});t.push([d,a,b]);mx=Math.max(mx,a);}
  var base=TH-18,k=(base-14)/mx,some=S.dir||Object.keys(S.br).length;
  t.forEach(function(r,i){var x=i*DW,on=r[0]===S.d;
    h+='<g class="'+(on?'on':'')+'"><rect class="hit" x="'+x+'" y="0" width="'+DW+'" height="'+TH+'"/><rect class="a" x="'+(x+1.5)+'" y="'+(base-r[1]*k)+'" width="'+(DW-3)+'" height="'+r[1]*k+'" rx="2"/>'+
      (some?'<rect class="b" x="'+(x+1.5)+'" y="'+(base-r[2]*k)+'" width="'+(DW-3)+'" height="'+r[2]*k+'" rx="2"/>':'')+
      (on||r[0]%50===0&&Math.abs(r[0]-S.d)*DW/10>44&&(DW>16||r[0]%100===0)?'<text x="'+Math.max(16,Math.min(TW-16,x+DW/2))+'" y="'+(TH-4)+'">'+r[0]+'</text>':'')+'</g>';});
  var X=function(y){return (y-D0)/10*DW;};
  if(S.y!=null) h+='<line class="yr" x1="'+X(S.y+.5)+'" x2="'+X(S.y+.5)+'" y1="0" y2="'+base+'"/>';
  var s=S.sel&&byId[S.sel];if(s) h+='<rect class="life" x="'+X(s.start)+'" y="3" width="'+Math.max(4,X(s.e+1)-X(s.start))+'" height="6" rx="3" style="fill:var(--b-'+s.br+')"/>';
  svg.setAttribute('viewBox','0 0 '+TW+' '+TH);svg.innerHTML=h;
  var w=svg.parentNode;w.setAttribute('aria-valuenow',S.d);w.setAttribute('aria-valuetext',S.d+'-е годы');}
// ── переходы
function go(d,y){d=Math.max(D0,Math.min(D1,d));if(y!=null){y=Math.max(D0,Math.min(NOW,y));d=Math.floor(y/10)*10;}
  var nd=d!==S.d;S.d=d;S.y=y==null?null:y;hideTip();draw(nd);}
function step(n){go(S.d+10*n,S.y!=null?Math.max(D0,Math.min(NOW,S.y+10*n)):null);}
function play(on){
  clearInterval(S.play);S.play=null;
  if(on){if(S.y==null||S.y>=NOW) go(0,S.y>=NOW?D0:S.d);
    S.play=setInterval(function(){if(S.y>=NOW){play(false);return;}go(0,S.y+1);},1400/S.sp);}
  else hash();
  var b=$('.yl-play');b.classList.toggle('on',!!S.play);b.setAttribute('aria-label',S.play?'Остановить':'Смотреть по годам');b.querySelector('span').textContent=S.play?'Стоп':'По годам';
  box.style.setProperty('--sp',calm?'0s':(S.play?Math.min(.8,1/S.sp):.6)+'s');}
function hash(){var h=(S.y!=null?'y='+S.y:'d='+S.d)+(Object.keys(S.br).length?'&br='+Object.keys(S.br).join(','):'')+(S.dir?'&dir=1':'')+(S.sel?'&p='+S.sel:'');try{history.replaceState(null,'','#'+h);}catch(e){}}
function find(p){S.sel=p.id;
  if(!pass(p)){S.br={};S.dir=false;}
  if(!alive(p,S.d,S.d+9)){play(false);go(Math.floor(Math.min(p.e,p.b!=null?p.b+30:p.start)/10)*10,null);G=null;}
  else if(S.y!=null&&!alive(p,S.y,S.y)) S.y=null;
  draw(true);
  if(p.on){var r=p.el.getBoundingClientRect();if(r.bottom>innerHeight-110||r.top<70) scrollBy({top:r.top-innerHeight/2,behavior:calm?'auto':'smooth'});}}
// ── родня под указателем: у близких вместо возраста — кем приходятся
var tip=document.querySelector('.vtip')||document.body.appendChild(Object.assign(document.createElement('div'),{className:'vtip'})),hovP=null,tapped=null,touch=false;
function kin(p){var r={};
  function put(id,m,f){var q=byId[id];if(q&&q!==p&&!r[q.i]) r[q.i]=q.s==='ж'?f:m;}
  put(p.fa,'отец','мать');put(p.mo,'отец','мать');p.sp.forEach(function(i){put(i,'муж','жена');});
  P.forEach(function(q){if(q.fa===p.id||q.mo===p.id) put(q.id,'сын','дочь');});
  P.forEach(function(q){if((p.fa&&q.fa===p.fa)||(p.mo&&q.mo===p.mo)) put(q.id,'брат','сестра');});return r;}
function unkin(){if(!hovP) return;hovP=null;stage.classList.remove('hov');P.forEach(function(q){q.el.classList.remove('kin');if(q.on) q.cap.textContent=q.cp;});}
function hover(p){if(hovP===p) return;unkin();hovP=p;var r=kin(p);stage.classList.add('hov');p.el.classList.add('kin');
  P.forEach(function(q){if(r[q.i]&&q.on){q.el.classList.add('kin');q.cap.textContent=r[q.i];}});
  var w=place(p,S.y!=null?S.y:Math.min(S.d+9,p.e));
  p.el.setAttribute('data-tip','<b class="y">'+esc(p.full)+'</b><span class="y">'+esc(p.yr)+'</span>'+(w?esc((S.y!=null?S.y+' год: ':S.d+'-е: ')+w):'')+((S.y!=null?S.y:S.d)>p.e?'<span class="y">после '+p.e+' года записей нет</span>':''));}
function hideTip(){tapped=null;if(tip) tip.classList.remove('on');}
function showTip(p){var r=p.el.getBoundingClientRect();tip.innerHTML=p.el.getAttribute('data-tip');tip.classList.add('on');
  tip.style.left=Math.max(8,Math.min(r.left,innerWidth-tip.offsetWidth-8))+'px';tip.style.top=(r.bottom+8+tip.offsetHeight>innerHeight-8?r.top-tip.offsetHeight-8:r.bottom+8)+'px';}
var of=function(e){var a=e.target.closest&&e.target.closest('.yt');return a?P[els.indexOf(a)]:null;};
stage.addEventListener('pointerdown',function(e){touch=e.pointerType!=='mouse';sx=e.clientX;sy=e.clientY;});
stage.addEventListener('pointerover',function(e){if(e.pointerType!=='mouse') return;var p=of(e);if(p) hover(p);else unkin();});
stage.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse') unkin();});
stage.addEventListener('focusin',function(e){var p=of(e);if(p&&!touch&&p.el.matches(':focus-visible')){hover(p);showTip(p);}});
stage.addEventListener('focusout',function(){if(!touch){unkin();hideTip();}});
document.addEventListener('click',function(e){var p=of(e);if(!p){if(tapped){unkin();hideTip();}return;}
  if(touch&&tapped!==p){e.preventDefault();hover(p);showTip(p);tapped=p;}});
var sx=0,sy=0;
stage.addEventListener('touchend',function(e){var t=e.changedTouches[0],dx=t.clientX-sx,dy=t.clientY-sy;if(Math.abs(dx)>60&&Math.abs(dx)>2*Math.abs(dy)){play(false);unkin();step(dx<0?1:-1);}},{passive:true});
// ── управление
$('.yl-prev').onclick=function(){play(false);step(-1);};$('.yl-next').onclick=function(){play(false);step(1);};
$('.yl-play').onclick=function(){play(!S.play);};
$('.yl-sp').onclick=function(){S.sp=S.sp===1?2:S.sp===2?4:1;this.textContent='×'+S.sp;if(S.play) play(true);};
$('.yl-years').addEventListener('click',function(e){var b=e.target.closest('button');if(!b||b.disabled) return;play(false);go(S.d,b.dataset.y?+b.dataset.y:null);});
$('.yl-br').addEventListener('click',function(e){var b=e.target.closest('[data-br]');if(!b) return;var id=b.dataset.br;if(!id) S.br={};else if(S.br[id]) delete S.br[id];else S.br[id]=1;if(Object.keys(S.br).length===BR) S.br={};draw(true);});
box.querySelectorAll('[data-dir]').forEach(function(b){b.onclick=function(){S.dir=b.dataset.dir==='1';draw(true);};});
$('.yl-may').onclick=function(){S.may=!S.may;draw(true);};
var tl=$('.yl-time'),dragging=false;
function pick(e){var r=svg.getBoundingClientRect(),d=D0+10*Math.max(0,Math.min((D1-D0)/10,Math.floor((e.clientX-r.left)/DW)));if(d!==S.d||S.y!=null) go(d,null);}
svg.addEventListener('pointerdown',function(e){play(false);dragging=true;try{svg.setPointerCapture(e.pointerId);}catch(_){}pick(e);});
svg.addEventListener('pointermove',function(e){if(dragging) pick(e);});
['pointerup','pointercancel'].forEach(function(t){svg.addEventListener(t,function(){dragging=false;});});
document.addEventListener('keydown',function(e){if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.metaKey||e.ctrlKey||e.altKey) return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();play(false);step(e.key==='ArrowLeft'?-1:1);}
  else if(e.key===' '&&!/BUTTON|A|SUMMARY/.test(e.target.tagName)){e.preventDefault();play(!S.play);}
  else if(e.key==='Escape'){hideTip();unkin();if(S.sel){S.sel=null;draw();}}});
// ── одно поле: год, десятилетие или имя
var inp=$('.yl-q input'),ul=$('.yl-q ul'),opt=[],act=0;
function norm(s){return s.toLowerCase().replace(/ё/g,'е');}
function options(v){v=norm(v.trim());if(!v) return [];
  var m=v.match(/^(\d{4})\s*(-?\s*[её]?е?|г\.?|год)?$/),q=v.match(/^(\d0)\s*-?\s*е?(\s+годы)?$/),o=[];
  if(m){var y=+m[1],dec=/е/.test(m[2]||'')||y%10===0;if(y<D0||y>NOW) return [{t:'Шкала — с '+D0+' по '+NOW+' год',no:1}];
    var a={t:Math.floor(y/10)*10+'-е годы',d:Math.floor(y/10)*10},b={t:y+' год',y:y};return dec?[a,b]:[b,a];}
  if(q){for(var c=Math.floor(NOW/100)*100;c>=1600;c-=100){var d=c+ +q[1];if(d>=D0&&d<=D1) o.push({t:d+'-е годы',d:d});}return o;}
  if(/^\d/.test(v)) return [];
  var w=v.split(/\s+/);
  o=P.filter(function(p){var t=norm(p.full+' '+p.yr);return w.every(function(x){return t.indexOf(x)>=0;});}).sort(function(a,b){return b.dir-a.dir||a.start-b.start;}).slice(0,12).map(function(p){return {t:p.full,s:p.yr,p:p};});
  return o.length?o:[{t:'Никого не нашлось',no:1}];}
function list(){ul.innerHTML=opt.map(function(o,i){return '<li class="'+(o.no?'no':i===act?'act':'')+'" data-i="'+i+'">'+esc(o.t)+(o.s?'<span>'+esc(o.s)+'</span>':'')+'</li>';}).join('');ul.classList.toggle('on',!!opt.length);}
function choose(o){if(!o||o.no) return;play(false);ul.classList.remove('on');inp.value='';inp.blur();if(o.p) find(o.p);else go(o.d!=null?o.d:0,o.y);}
inp.addEventListener('input',function(){opt=options(inp.value);act=0;list();});
inp.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();choose(opt[act]);}else if(e.key==='Escape'){ul.classList.remove('on');}
  else if((e.key==='ArrowDown'||e.key==='ArrowUp')&&opt.length){e.preventDefault();act=(act+(e.key==='ArrowDown'?1:-1)+opt.length)%opt.length;list();}});
ul.addEventListener('mousedown',function(e){var l=e.target.closest('li');if(l){e.preventDefault();choose(opt[+l.dataset.i]);}});
inp.addEventListener('blur',function(){ul.classList.remove('on');});
// ── запуск
function fromHash(){var h={};location.hash.replace(/^#/,'').split('&').forEach(function(x){var a=x.split('=');if(a[0]) h[a[0]]=decodeURIComponent(a[1]||'');});
  S.br={};(h.br||'').split(',').forEach(function(b){if(b) S.br[b]=1;});S.dir=h.dir==='1';
  if(+h.y) go(0,+h.y);else if(+h.d) go(Math.floor(h.d/10)*10,null);else go(D.home,null);
  G=null;if(h.p&&byId[h.p]) find(byId[h.p]);else draw(true);}
fromHash();play(false);window.addEventListener('hashchange',fromHash);
var rw=0;window.addEventListener('resize',function(){if(rw!==innerWidth||innerWidth>700){rw=innerWidth;draw(true);}});
if(document.fonts&&document.fonts.ready) document.fonts.ready.then(function(){draw(true);});
box.classList.add('ready');
})();
