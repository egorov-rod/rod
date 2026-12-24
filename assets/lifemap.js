/* Карта жизни: где и сколько лет жил человек. Подложка — assets/basemap.js (Natural Earth), сети не требует. */
(function(){
'use strict';
var B=window.BASEMAP,NS='http://www.w3.org/2000/svg';
if(!B) return;
var R=Math.PI/180,my=function(lat){return Math.log(Math.tan(Math.PI/4+lat*R/2))/R;},mx=function(lon){return lon<-120?lon+360:lon;};
// подложка: приращения в тысячных долях градуса → координаты Меркатора и рамка каждого контура
function dec(a,from){var n=(a.length-from)/2,p=new Float32Array(n*2),x=0,y=0,b=[1e9,1e9,-1e9,-1e9];
  for(var i=0;i<n;i++){x+=a[from+2*i];y+=a[from+2*i+1];var X=x/1000,Y=my(y/1000);p[2*i]=X;p[2*i+1]=Y;
    if(X<b[0])b[0]=X;if(X>b[2])b[2]=X;if(Y<b[1])b[1]=Y;if(Y>b[3])b[3]=Y;}
  return {p:p,b:b,r:from?a[0]:0};}
var LAND=B.land.map(function(a){return dec(a,0);}),LAKES=B.lakes.map(function(a){return dec(a,0);}),RIV=B.riv.map(function(a){return dec(a,1);});
// точное русло Оки у Усадья: на близком масштабе вместо грубых рек подложки
var OKA=(B.oka||[]).map(function(l){return l.map(function(p){return [p[1],my(p[0])];});}),NEARK=700;
// ориентиры: название, широта, долгота, с какого масштаба показывать, 1 — море
var REF=[['Москва',55.75,37.62,0],['Петербург',59.94,30.32,6],['Киев',50.45,30.52,6],['Минск',53.9,27.56,14],['Варшава',52.23,21.01,8],['Берлин',52.52,13.4,8],['Казань',55.79,49.11,8],['Екатеринбург',56.84,60.6,5],['Омск',54.99,73.37,7],['Новосибирск',55.03,82.92,0],['Красноярск',56.01,92.87,7],['Иркутск',52.29,104.3,0],['Чита',52.03,113.5,8],['Якутск',62.03,129.7,0],['Владивосток',43.12,131.89,0],['Самара',53.2,50.15,12],['Волгоград',48.71,44.51,8],['Ростов-на-Дону',47.23,39.72,14],['Архангельск',64.54,40.52,5],['Мурманск',68.97,33.07,6],['Ташкент',41.3,69.24,0],['Тбилиси',41.69,44.8,8],['Стамбул',41.01,28.98,8],['Калуга',54.51,36.26,24],['Тула',54.19,37.62,24],['Рязань',54.63,39.74,24],['Тамбов',52.72,41.45,30],['Липецк',52.61,39.6,40],['Смоленск',54.78,32.05,24],['Псков',57.82,28.33,24],['Новоржев',57.03,29.34,90],['Ржев',56.26,34.33,60],['Вязьма',55.21,34.3,60],['Воронеж',51.66,39.2,24],['Харьков',49.99,36.23,16],['Владимир',56.13,40.41,30],['Вологда',59.22,39.89,20],['Саратов',51.53,46.03,20],['Пенза',53.2,45.0,24],['Рига',56.95,24.11,14],['Хабаровск',48.48,135.08,10],['Чёрное море',43.4,34.5,6,1],['Балтийское море',57.6,19.6,10,1],['Каспийское море',42,50.7,8,1],['Охотское море',55,149,3,1],['Баренцево море',72,40,4,1],['Берингово море',58,180,3,1]];
function el(n,a,p){var e=document.createElementNS(NS,n);for(var k in a) e.setAttribute(k,a[k]);if(p) p.appendChild(e);return e;}
function yrsWord(n){var m=n%100,k=n%10;return n+' '+((m>10&&m<20)||k===0||k>4?'лет':k===1?'год':'года');}
function dur(y){return y>=0.95?yrsWord(Math.round(y)):'меньше года';}
function init(box){
  var D=JSON.parse(box.querySelector('script').textContent),view=box.querySelector('.lm-view'),cv=view.querySelector('canvas'),svg=view.querySelector('svg'),ctx=cv.getContext('2d');
  var tip=view.querySelector('.lm-tip'),rng=box.querySelector('input'),out=box.querySelector('output'),play=box.querySelector('.lm-play'),all=box.querySelector('.lm-all'),items=[].slice.call(box.querySelectorAll('.lm-list li'));
  var P=D.p.map(function(p,i){return {i:i,n:p.n,x:mx(p.xy[1]),y:my(p.xy[0]),c:p.c,note:p.note,ap:p.ap,v:[]};});
  D.e.forEach(function(e,i){P[e[0]].v.push({i:i,a:e[1],b:e[2],w:e[3],t:e[4],trip:e[5]});});
  var W=0,H=0,k=1,cx=0,cy=0,year=null,hov=-1,timer=null,Y0=D.y[0],Y1=D.y[1],raf=0,KM=900;
  var X=function(x){return (x-cx)*k+W/2;},Y=function(y){return (cy-y)*k+H/2;};
  function years(p,y){var s=0;p.v.forEach(function(v){if(!v.trip) s+=Math.max(0,Math.min(v.b,y==null?1e9:y+1)-v.a);});return s;}
  function seen(p,y){return y==null||p.v.some(function(v){return Math.floor(v.a)<=y;});}
  function here(p,y){return y!=null&&p.v.some(function(v){return Math.floor(v.a)<=y&&v.b>y;});}
  function rad(yr){return Math.max(4,Math.min(1,W/760+0.25)*4.3*Math.sqrt(yr));}   // площадь круга — число лет
  function fit(list,maxk){var b=[1e9,1e9,-1e9,-1e9];list.forEach(function(p){b[0]=Math.min(b[0],p.x);b[2]=Math.max(b[2],p.x);b[1]=Math.min(b[1],p.y);b[3]=Math.max(b[3],p.y);});
    var px=W<560?56:110;k=Math.max(kmin(),Math.min(maxk||260,(W-2*px)/Math.max(1e-3,b[2]-b[0]),(H-90)/Math.max(1e-3,b[3]-b[1])));cx=(b[0]+b[2])/2;cy=(b[1]+b[3])/2;clamp();}
  function kmin(){return Math.max(W/226,H/(my(76.8)-my(33.2)));}
  function clamp(){k=Math.max(kmin(),Math.min(KM,k));var hx=W/2/k,hy=H/2/k;cx=Math.max(-12+hx,Math.min(214.9-hx,cx));cy=Math.max(my(33.1)+hy,Math.min(my(76.9)-hy,cy));}
  function home(){var L=P.filter(function(p){return years(p)>=0.5;});if(L.length<2) L=P;
    // соседние деревни: разрешаем приблизить сильнее, чтобы круги не сливались
    var xs=L.map(function(p){return p.x;}),ys=L.map(function(p){return p.y;}),sp=Math.max(Math.max.apply(null,xs)-Math.min.apply(null,xs),Math.max.apply(null,ys)-Math.min.apply(null,ys)),near=L.length>1&&sp<0.4;
    KM=near?3600:900;fit(L,near?Math.min(3600,170/sp):0);}
  function path(o){var p=o.p;ctx.moveTo(X(p[0]),Y(p[1]));for(var i=2;i<p.length;i+=2) ctx.lineTo(X(p[i]),Y(p[i+1]));}
  function base(){
    var x0=cx-W/2/k,x1=cx+W/2/k,y0=cy-H/2/k,y1=cy+H/2/k,vis=function(o){return o.b[0]<x1&&o.b[2]>x0&&o.b[1]<y1&&o.b[3]>y0;};
    ctx.fillStyle='#d9e6ea';ctx.fillRect(0,0,W,H);
    ctx.beginPath();LAND.forEach(function(o){if(vis(o)){path(o);ctx.closePath();}});ctx.fillStyle='#fbf7ee';ctx.fill('evenodd');ctx.strokeStyle='#b9cdd4';ctx.lineWidth=0.8;ctx.stroke();
    var mr=k<5?3:k<12?5:k<28?6:k<60?8:12;ctx.lineJoin='round';
    if(k>=NEARK){ctx.beginPath();OKA.forEach(function(l){l.forEach(function(p,i){ctx[i?'lineTo':'moveTo'](X(p[0]),Y(p[1]));});});ctx.strokeStyle='#b4d0dc';ctx.lineWidth=Math.min(9,k/300);ctx.lineCap='round';ctx.stroke();}
    else [[0,3,1.8],[4,6,1.3],[7,12,0.9]].forEach(function(g){if(g[0]>mr) return;ctx.beginPath();RIV.forEach(function(o){if(o.r>=g[0]&&o.r<=g[1]&&o.r<=mr&&vis(o)) path(o);});ctx.strokeStyle='#b4d0dc';ctx.lineWidth=g[2]*(k>20?1.5:1);ctx.stroke();});
    ctx.beginPath();LAKES.forEach(function(o){if(vis(o)&&(o.b[2]-o.b[0])*k>2){path(o);ctx.closePath();}});ctx.fillStyle='#d9e6ea';ctx.fill('evenodd');ctx.strokeStyle='#b9cdd4';ctx.lineWidth=0.7;ctx.stroke();
  }
  function over(){
    svg.textContent='';var gL=el('g',{},svg),gR=el('g',{},svg),gC=el('g',{},svg),gT=el('g',{},svg),busy=[[W-52,0,W,116,-1,99]];   // место кнопок масштаба
    // путь: переезды по порядку
    var seq=D.e.map(function(e,i){return i;}).filter(function(i){return !D.e[i][5]&&(year==null||Math.floor(D.e[i][1])<=year);});
    for(var j=1;j<seq.length;j++){var a=P[D.e[seq[j-1]][0]],b=P[D.e[seq[j]][0]];if(a===b) continue;
      var ax=X(a.x),ay=Y(a.y),bx=X(b.x),by=Y(b.y),dx=bx-ax,dy=by-ay;
      el('path',{'class':'lm-way'+(year!=null&&j===seq.length-1?' on':''),d:'M'+ax.toFixed(1)+','+ay.toFixed(1)+'Q'+((ax+bx)/2-dy*0.12).toFixed(1)+','+((ay+by)/2+dx*0.12-Math.abs(dx)*0.06).toFixed(1)+' '+bx.toFixed(1)+','+by.toFixed(1)},gL);}
    var L=P.filter(function(p){return seen(p,year);}).map(function(p){var y=years(p,year);return {p:p,y:y,r:y>0?rad(y):5,x:X(p.x),y0:Y(p.y),on:here(p,year)};});
    L.sort(function(a,b){return b.r-a.r;});
    L.forEach(function(o){var g=el('g',{'class':'lm-pt'+(o.y>0?'':' trip')+(o.p.ap?' ap':'')+(year!=null&&!o.on?' past':'')+(o.on?' now':'')+(hov===o.p.i?' hov':''),'data-p':o.p.i,style:'--c:'+o.p.c},gC);
      el('circle',{cx:o.x,cy:o.y0,r:o.r},g);if(o.r>9) el('circle',{'class':'d',cx:o.x,cy:o.y0,r:2.2},g);
      busy.push([o.x-Math.min(o.r,8),o.y0-Math.min(o.r,8),o.x+Math.min(o.r,8),o.y0+Math.min(o.r,8),o.p.i,o.r]);});
    // подписи: крупные места первыми, на свободное место рядом с кругом
    var free=function(b,own,min){return b[0]>2&&b[2]<W-2&&b[1]>2&&b[3]<H-2&&!busy.some(function(q){return q[4]!==own&&!(q[5]<min)&&b[0]<q[2]&&b[2]>q[0]&&b[1]<q[3]&&b[3]>q[1];});};
    L.slice().sort(function(a,b){return (hov===b.p.i)-(hov===a.p.i)||(b.on-a.on)||(b.r-a.r);}).forEach(function(o){
      if(o.x<-20||o.x>W+20||o.y0<-20||o.y0>H+20) return;
      var seg=o.p.v.filter(function(v){return year==null||Math.floor(v.a)<=year;}),live=seg.filter(function(v){return !v.trip;});if(live.length) seg=live;
      var w=seg.length>2&&o.y>1?'всего около '+Math.round(o.y)+(Math.round(o.y)%10===1&&Math.round(o.y)%100!==11?' года':' лет'):seg.slice(0,2).map(function(v){return v.w.replace(/ — /g,'–');}).join('; ')+(seg.length>2?'…':''),force=hov===o.p.i||o.on,g=el('g',{'class':'lm-lb'+(year!=null&&!o.on?' past':'')},gT);
      var t1=el('text',{'class':'n'},g),t2=el('text',{'class':'w'},g);t1.textContent=o.p.n;t2.textContent=w;
      var tw=Math.max(t1.getComputedTextLength(),t2.getComputedTextLength())+4,r=o.r+5,h=28,ok=null;
      var C=[[o.x+r,o.y0-h/2,'start'],[o.x-r-tw,o.y0-h/2,'end'],[o.x-tw/2,o.y0+r-2,'middle'],[o.x-tw/2,o.y0-r-h+2,'middle'],[o.x+r*0.75,o.y0+r*0.55,'start'],[o.x+r*0.75,o.y0-r*0.55-h,'start'],[o.x-r*0.75-tw,o.y0+r*0.55,'end'],[o.x-r*0.75-tw,o.y0-r*0.55-h,'end'],[o.x-tw/2,o.y0-(o.r>16?h/2:1e5),'middle']];
      [0,o.r>9?9:0].some(function(mn){return C.some(function(c){if(free([c[0],c[1],c[0]+tw,c[1]+h],o.p.i,mn)) ok=c;return !!ok;});});
      if(!ok&&force) ok=[Math.max(3,Math.min(W-tw-3,o.x+r)),Math.max(3,Math.min(H-h-3,o.y0-h/2)),'start'];
      if(!ok){gT.removeChild(g);return;}
      var tx=ok[2]==='start'?ok[0]:ok[2]==='end'?ok[0]+tw:ok[0]+tw/2;
      [t1,t2].forEach(function(t,i){t.setAttribute('x',tx);t.setAttribute('y',ok[1]+(i?25:12));t.setAttribute('text-anchor',ok[2]);});
      busy.push([ok[0],ok[1],ok[0]+tw,ok[1]+h,-1]);});
    if(k>=NEARK){var vis=[];OKA.forEach(function(l){l.forEach(function(p){var x=X(p[0]),y=Y(p[1]);if(x>W*0.12&&x<W*0.88&&y>30&&y<H-20) vis.push([x,y]);});});
      vis.some(function(v){var b=[v[0]-14,v[1]-22,v[0]+14,v[1]-7];if(!free(b,-2)) return false;var t=el('text',{'class':'sea',x:v[0],y:v[1]-10,'text-anchor':'middle'},gR);t.textContent='Ока';busy.push(b.concat(-1));return true;});}
    REF.forEach(function(c){if(k<c[3]) return;var x=X(c[2]),y=Y(my(c[1]));if(x<0||x>W||y<0||y>H) return;
      var t=el('text',{'class':c[4]?'sea':'ref',x:c[4]?x:x+5,y:y+3,'text-anchor':c[4]?'middle':'start'},gR);t.textContent=c[0];
      var tw=t.getComputedTextLength(),b=c[4]?[x-tw/2,y-8,x+tw/2,y+6]:[x-3,y-7,x+tw+6,y+6];
      if(!free(b,-2)){gR.removeChild(t);return;}busy.push(b.concat(-1));if(!c[4]) el('circle',{'class':'ref',cx:x,cy:y,r:1.8},gR);});
  }
  function draw(){raf=0;base();over();}
  function redraw(){if(!raf) raf=requestAnimationFrame(draw);}
  function size(){var w=view.clientWidth;if(!w) return;
    // узкий экран и далёкие переезды: карта ниже, чтобы все места поместились по ширине
    if(w!==W){view.style.height='';var L=P.filter(function(p){return years(p)>=0.5;}),xs=(L.length<2?P:L).map(function(p){return p.x;}),need=(w-(w<560?112:220))/Math.max(1e-3,Math.max.apply(null,xs)-Math.min.apply(null,xs)),lim=need*(my(76.8)-my(33.2));
      if(lim<view.clientHeight) view.style.height=Math.max(210,Math.floor(lim))+'px';}
    var h=view.clientHeight,first=w!==W;if(w===W&&h===H) return;W=w;H=h;var d=Math.min(2,window.devicePixelRatio||1);cv.width=W*d;cv.height=H*d;ctx.setTransform(d,0,0,d,0,0);svg.setAttribute('viewBox','0 0 '+W+' '+H);if(first) home();clamp();draw();}
  function zoom(f,px,py){px=px==null?W/2:px;py=py==null?H/2:py;var gx=cx+(px-W/2)/k,gy=cy-(py-H/2)/k;k*=f;k=Math.max(kmin(),Math.min(KM,k));cx=gx-(px-W/2)/k;cy=gy+(py-H/2)/k;clamp();redraw();}
  function setYear(y){year=y;var cur=y==null?null:D.e.filter(function(e){return !e[5]&&Math.floor(e[1])<=y&&e[2]>y;});
    all.classList.toggle('on',y==null);
    if(y==null){out.textContent='Двигайте ползунок или нажмите ▶, чтобы увидеть жизнь по годам.';}
    else{rng.value=y;var c=cur[cur.length-1];out.innerHTML='';var b=document.createElement('b');b.textContent=y;out.appendChild(b);out.appendChild(document.createTextNode((D.b?' · '+(y-D.b>0?dur(y-D.b):'рождение'):'')+(c?' · '+P[c[0]].n:'')));}
    items.forEach(function(li,i){var e=D.e[i];li.classList.toggle('off',y!=null&&!(Math.floor(e[1])<=y&&e[2]>y));});redraw();}
  function stop(){if(timer){clearInterval(timer);timer=null;}play.textContent='▶';play.setAttribute('aria-label','Показать жизнь по годам');}
  play.addEventListener('click',function(){if(timer){stop();return;}var y=year==null||year>=Y1?Y0:year;setYear(y);play.textContent='❚❚';play.setAttribute('aria-label','Остановить');
    timer=setInterval(function(){y++;if(y>Y1){stop();setYear(null);return;}setYear(y);},Math.max(160,Math.min(420,24000/(Y1-Y0+1))));});
  rng.addEventListener('input',function(){stop();setYear(+rng.value);});
  all.addEventListener('click',function(){stop();setYear(null);home();redraw();});
  box.querySelector('.lm-in').addEventListener('click',function(){zoom(1.7);});
  box.querySelector('.lm-out').addEventListener('click',function(){zoom(1/1.7);});
  box.querySelector('.lm-home').addEventListener('click',function(){home();redraw();});
  items.forEach(function(li,i){var pi=D.e[i][0],go=function(){var p=P[pi],near=P.filter(function(q){return q!==p&&Math.hypot((q.x-p.x)*R*Math.cos(1),(q.y-p.y)*R*Math.cos(1))*6371<260;});
      stop();hov=pi;if(near.length) fit([p].concat(near),130);else{k=Math.max(k,28);}cx=p.x;cy=p.y;clamp();redraw();};
    li.addEventListener('mouseenter',function(){hov=pi;redraw();});li.addEventListener('mouseleave',function(){hov=-1;redraw();});
    li.querySelector('button').addEventListener('click',go);});
  // мышь: перетаскивание и подсказка; колесо — с Ctrl/⌘ или после щелчка по карте
  var drag=null,active=false;
  view.addEventListener('pointerdown',function(e){if(e.pointerType==='touch'||e.target.closest('button')) return;active=true;drag={x:e.clientX,y:e.clientY,cx:cx,cy:cy};view.setPointerCapture(e.pointerId);view.classList.add('grab');});
  view.addEventListener('pointermove',function(e){if(drag){cx=drag.cx-(e.clientX-drag.x)/k;cy=drag.cy+(e.clientY-drag.y)/k;clamp();redraw();}else point(e);});
  view.addEventListener('pointerup',function(){drag=null;view.classList.remove('grab');});view.addEventListener('pointercancel',function(){drag=null;view.classList.remove('grab');});
  view.addEventListener('pointerleave',function(){active=false;tip.style.display='none';if(hov>=0){hov=-1;redraw();}});
  view.addEventListener('wheel',function(e){if(!active&&!e.ctrlKey&&!e.metaKey) return;e.preventDefault();var r=view.getBoundingClientRect();zoom(Math.exp(-e.deltaY*(e.ctrlKey?0.01:0.0022)),e.clientX-r.left,e.clientY-r.top);},{passive:false});
  view.addEventListener('dblclick',function(e){if(e.target.closest('button')) return;var r=view.getBoundingClientRect();zoom(2,e.clientX-r.left,e.clientY-r.top);});
  view.addEventListener('click',point);
  function point(e){if(e.target.closest('button')) return;var r=view.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,best=null,bd=1e9;
    P.forEach(function(p){if(!seen(p,year)) return;var d=Math.hypot(X(p.x)-x,Y(p.y)-y),q=Math.max(9,rad(years(p,year)));if(d<=q+3&&q*0.6+d<bd){bd=q*0.6+d;best=p;}});
    var i=best?best.i:-1;if(i!==hov){hov=i;redraw();}
    if(!best){tip.style.display='none';return;}
    tip.textContent='';var b=document.createElement('b');b.textContent=best.n;tip.appendChild(b);var ty=years(best),nov=best.v.every(function(v){return v.w==='годы не записаны';});
    if(ty>0&&!nov){var s=document.createElement('span');s.textContent='всего '+(ty>=0.95?'около '+Math.round(ty)+' '+(Math.round(ty)%10===1&&Math.round(ty)%100!==11?'года':'лет'):'меньше года');tip.appendChild(s);}
    best.v.forEach(function(v){var d=document.createElement('div');d.textContent=v.w+(v.trip?' (приезд)':'')+(v.t?' — '+v.t:'');tip.appendChild(d);});
    if(best.note){var n=document.createElement('i');n.textContent='Точка на карте: '+best.note;tip.appendChild(n);}
    tip.style.display='block';var tx=x+16,tyy=y+14;if(tx+tip.offsetWidth>W-6) tx=x-tip.offsetWidth-14;if(tyy+tip.offsetHeight>H-6) tyy=H-6-tip.offsetHeight;tip.style.left=Math.max(4,tx)+'px';tip.style.top=Math.max(4,tyy)+'px';}
  // касания: два пальца двигают и масштабируют карту, один — прокручивает страницу
  var tc=null;function two(e){var r=view.getBoundingClientRect(),a=e.touches[0],b=e.touches[1];return {x:(a.clientX+b.clientX)/2-r.left,y:(a.clientY+b.clientY)/2-r.top,d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)};}
  view.addEventListener('touchstart',function(e){if(e.touches.length===2){tc=two(e);e.preventDefault();}},{passive:false});
  view.addEventListener('touchmove',function(e){if(!tc||e.touches.length!==2) return;e.preventDefault();var n=two(e);cx-=(n.x-tc.x)/k;cy+=(n.y-tc.y)/k;zoom(n.d/Math.max(1,tc.d),n.x,n.y);tc=n;},{passive:false});
  view.addEventListener('touchend',function(e){if(e.touches.length<2) tc=null;});
  if('ResizeObserver' in window) new ResizeObserver(size).observe(view);else window.addEventListener('resize',size);
  size();setYear(null);box.setAttribute('data-ok','1');
  var m=/[#&]year=(\d+)/.exec(location.hash);if(m) setYear(+m[1]);
}
[].slice.call(document.querySelectorAll('.lmap')).forEach(init);
})();
