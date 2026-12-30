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
var LAND=B.land.map(function(a){return dec(a,0);}),LAKES=B.lakes.map(function(a){return dec(a,0);}),RIV=B.riv.map(function(a,i){var o=dec(a,1);o.n=B.rivn[i];return o;}),RAIL=B.rail.map(function(a){return dec(a,0);}),URB=B.urban.map(function(a){return dec(a,0);});
// подробные края (OpenStreetMap): леса, вода, реки, дороги, селения
function dec4(a,from){var o=dec(a.map(function(v,i){return i<from?v:v/10;}),from);return o;}
var LOC=(window.BASELOCAL||[]).map(function(L){var g=function(k,f){return L[k].map(function(a){return dec4(a,f||0);});};
  return {b:[L.b[0],my(L.b[1]),L.b[2],my(L.b[3])],wood:g('wood'),water:g('water'),riv:L.riv.map(function(a){var o=dec4(a,2);o.n=a[1];return o;}),rail:g('rail'),r1:g('r1'),r2:g('r2'),r3:g('r3'),pl:L.pl};}),LOCK=150;
// точное русло Оки у Усадья: на близком масштабе вместо грубых рек подложки
var OKA=(B.oka||[]).map(function(l){return l.map(function(p){return [p[1],my(p[0])];});}),NEARK=700;
// ориентиры: название, широта, долгота, с какого масштаба показывать, 1 — море
var SEA=[['Чёрное море',43.4,34.5,6],['Балтийское море',57.6,19.6,10],['Каспийское море',42,50.7,8],['Охотское море',55,149,3],['Баренцево море',72,40,4],['Берингово море',58,180,3],['Белое море',65.6,37.6,12],['Финский залив',59.9,26.2,22],['Азовское море',46.1,36.6,16],['Японское море',41,135,5]];
var MINK=[0,2.6,4,6.5,11,17,26,38,55];   // с какого масштаба показывать город каждого разряда
function el(n,a,p){var e=document.createElementNS(NS,n);for(var k in a) e.setAttribute(k,a[k]);if(p) p.appendChild(e);return e;}
function yrsWord(n){var m=n%100,k=n%10;return n+' '+((m>10&&m<20)||k===0||k>4?'лет':k===1?'год':'года');}
function dur(y){return y>=0.95?yrsWord(Math.round(y)):'меньше года';}
function init(box){
  var D=JSON.parse(box.querySelector('script').textContent),view=box.querySelector('.lm-view'),cv=view.querySelector('canvas'),svg=view.querySelector('svg'),ctx=cv.getContext('2d');
  var tip=view.querySelector('.lm-tip'),rng=box.querySelector('input'),out=box.querySelector('output'),play=box.querySelector('.lm-play'),all=box.querySelector('.lm-all'),items=[].slice.call(box.querySelectorAll(D.pm?'.lm-list [data-i]':'.lm-list li'));
  var P=D.p.map(function(p,i){return {i:i,tip:p.tip,me:p.me,by:p.by,s:p.s,far:p.far,u:p.u,n:p.n,x:mx(p.xy[1]),y:my(p.xy[0]),c:p.c,note:p.note,ap:p.ap,v:[]};});
  D.e.forEach(function(e,i){P[e[0]].v.push({i:i,a:e[1],b:e[2],w:e[3],t:e[4],trip:e[5]});});
  var W=0,H=0,k=1,cx=0,cy=0,year=null,hov=-1,timer=null,LB=[],Y0=D.y[0],Y1=D.y[1],raf=0,KM=900;
  var X=function(x){return (x-cx)*k+W/2;},Y=function(y){return (cy-y)*k+H/2;};
  function years(p,y){var s=0;p.v.forEach(function(v){if(!v.trip) s+=Math.max(0,Math.min(v.b,y==null?1e9:y+1)-v.a);});return s;}
  function seen(p,y){return y==null||p.v.some(function(v){return Math.floor(v.a)<=y;});}
  function here(p,y){return y!=null&&p.v.some(function(v){return Math.floor(v.a)<=y&&v.b>y;});}
  // карта мест: размер точки — вид места (1 — родовое гнездо, 2 — место жизни, 3 — где бывали)
  function psz(p){return p.me?12:[6,10.5,6,3.4][p.s||0]*(W<560?0.85:1);}
  // место на экране; точку с пометкой by (сад рядом с городом) отодвигаем от соседней, чтобы на мелкой карте они не слились
  function pos(p){var x=X(p.x),y=Y(p.y);if(p.by!=null){var q=P[p.by],qx=X(q.x),qy=Y(q.y),dx=x-qx,dy=y-qy,d=Math.hypot(dx,dy)||1,m=psz(p)+psz(q)+1;if(d<m){x=qx+dx/d*m;y=qy+dy/d*m;}}return [x,y];}
  function rad(yr){return Math.max(4,Math.min(1,W/760+0.25)*4.3*Math.sqrt(yr));}   // площадь круга — число лет
  function fit(list,maxk){var b=[1e9,1e9,-1e9,-1e9];list.forEach(function(p){b[0]=Math.min(b[0],p.x);b[2]=Math.max(b[2],p.x);b[1]=Math.min(b[1],p.y);b[3]=Math.max(b[3],p.y);});
    var px=W<560?56:110;k=Math.max(kmin(),Math.min(maxk||260,(W-2*px)/Math.max(1e-3,b[2]-b[0]),(H-90)/Math.max(1e-3,b[3]-b[1])));cx=(b[0]+b[2])/2;cy=(b[1]+b[3])/2;clamp();}
  function kmin(){return Math.max(W/226,H/(my(76.8)-my(33.2)));}
  function clamp(){k=Math.max(kmin(),Math.min(KM,k));var hx=W/2/k,hy=H/2/k;cx=Math.max(-12+hx,Math.min(214.9-hx,cx));cy=Math.max(my(33.1)+hy,Math.min(my(76.9)-hy,cy));}
  function home(){var L=P.filter(function(p){return years(p)>=0.5&&!p.far;});if(L.length<2) L=P;
    // соседние деревни: разрешаем приблизить сильнее, чтобы круги не сливались
    var xs=L.map(function(p){return p.x;}),ys=L.map(function(p){return p.y;}),sp=Math.max(Math.max.apply(null,xs)-Math.min.apply(null,xs),Math.max.apply(null,ys)-Math.min.apply(null,ys)),near=L.length>1&&sp<(D.pm?1.5:0.4);
    KM=near?3600:D.pm?3000:1500;fit(L,near?Math.min(P.some(function(p){return p.by!=null;})?260:3600,170/sp):0);}
  function path(o){var p=o.p;ctx.moveTo(X(p[0]),Y(p[1]));for(var i=2;i<p.length;i+=2) ctx.lineTo(X(p[i]),Y(p[i+1]));}
  function base(){
    var x0=cx-W/2/k,x1=cx+W/2/k,y0=cy-H/2/k,y1=cy+H/2/k,vis=function(o){return o.b[0]<x1&&o.b[2]>x0&&o.b[1]<y1&&o.b[3]>y0;};
    function area(l,fill,stroke,w){ctx.beginPath();l.forEach(function(o){if(vis(o)){path(o);ctx.closePath();}});ctx.fillStyle=fill;ctx.fill('evenodd');if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke();}}
    function line(l,col,w,dash){ctx.beginPath();l.forEach(function(o){if(vis(o)) path(o);});ctx.strokeStyle=col;ctx.lineWidth=w;ctx.setLineDash(dash||[]);ctx.stroke();ctx.setLineDash([]);}
    ctx.lineJoin='round';ctx.lineCap='butt';
    ctx.fillStyle='#d3e3ea';ctx.fillRect(0,0,W,H);area(LAND,'#faf6ec','#a9c3ce',0.8);
    var locs=k>=LOCK?LOC.filter(function(L){return L.b[0]<x1&&L.b[2]>x0&&L.b[1]<y1&&L.b[3]>y0;}):[],full=locs.some(function(L){return L.b[0]<=x0&&L.b[2]>=x1&&L.b[1]<=y0&&L.b[3]>=y1;});
    // леса подробного края; к границе края сходят на нет, чтобы не было видно обреза
    locs.forEach(function(L){area(L.wood,'#e2ebd3');var b=[X(L.b[0]),Y(L.b[3]),X(L.b[2]),Y(L.b[1])],f=Math.min(b[2]-b[0],b[3]-b[1])*0.16;
      [[b[0],b[1],f,b[3]-b[1],1,0],[b[2]-f,b[1],f,b[3]-b[1],-1,0],[b[0],b[1],b[2]-b[0],f,0,1],[b[0],b[3]-f,b[2]-b[0],f,0,-1]].forEach(function(q){
        var g=ctx.createLinearGradient(q[4]<0?q[0]+q[2]:q[0],q[5]<0?q[1]+q[3]:q[1],q[4]>0?q[0]+q[2]:q[0],q[5]>0?q[1]+q[3]:q[1]);g.addColorStop(0,'rgba(250,246,236,1)');g.addColorStop(1,'rgba(250,246,236,0)');ctx.fillStyle=g;ctx.fillRect(q[0]-1,q[1]-1,q[2]+2,q[3]+2);});});
    if(k>=9&&!full) area(URB,'#ece2d3');
    // координатная сетка: шаг по масштабу
    var st=k<8?10:k<20?5:k<60?2:k<160?1:k<500?0.5:0.1;ctx.beginPath();for(var g=Math.ceil(x0/st)*st;g<x1;g+=st){ctx.moveTo(X(g),0);ctx.lineTo(X(g),H);}
    for(var la=Math.floor(30/st)*st;la<78;la+=st){var yy=Y(my(la));if(yy>0&&yy<H){ctx.moveTo(0,yy);ctx.lineTo(W,yy);}}ctx.strokeStyle='rgba(120,110,90,.09)';ctx.lineWidth=1;ctx.stroke();
    var inloc=function(o){return locs.some(function(L){return o.b[0]>=L.b[0]&&o.b[2]<=L.b[2]&&o.b[1]>=L.b[1]&&o.b[3]<=L.b[3];});};
    var mr=k<5?3:k<9?5:k<20?6:k<45?8:12,rv=RIV.filter(function(o){return o.r<=mr;});
    ctx.lineCap='round';
    if(!full) [[0,3,1.9],[4,6,1.35],[7,12,0.9]].forEach(function(q){line(rv.filter(function(o){return o.r>=q[0]&&o.r<=q[1];}),'#a3c6d6',q[2]*(k>20?1.4:1));});
    area(LAKES.filter(function(o){return (o.b[2]-o.b[0])*k>2;}),'#d3e3ea','#a9c3ce',0.7);
    locs.forEach(function(L){
      if(k>=450) line(L.riv.filter(function(o){return o.r===2;}),'#b3d0dd',k>600?1.1:0.7);line(L.riv.filter(function(o){return o.r===1;}),'#a3c6d6',k>900?2.4:k>400?1.7:1.2);area(L.water,'#c3dbe6','#a3c6d6',0.6);});
    if(k>=NEARK){ctx.beginPath();OKA.forEach(function(l){l.forEach(function(p,i){ctx[i?'lineTo':'moveTo'](X(p[0]),Y(p[1]));});});ctx.strokeStyle='#a3c6d6';ctx.lineWidth=Math.min(9,k/300);ctx.stroke();}
    ctx.lineCap='butt';
    locs.forEach(function(L){if(k>=500) line(L.r3,'#e3d6bd',1);if(k>=260) line(L.r2,'#dccaa6',1.4);line(L.r1,'#d6bd8d',k>=500?2.4:1.5);});
    if(k>=12){var rl=full?[]:RAIL.filter(function(o){return !inloc(o);});locs.forEach(function(L){rl=rl.concat(L.rail);});
      line(rl,k>=60?'#b9ae9d':k>=30?'#d0c7b8':'#e0d8ca',k>=60?1.6:0.8);if(k>=60) line(rl,'#faf6ec',0.8,[5,5]);}
  }
  function over(){
    LB=[];svg.textContent='';var gL=el('g',{},svg),gR=el('g',{},svg),gC=el('g',{},svg),gT=el('g',{},svg),busy=[[W-52,0,W,116,-1,99]];   // место кнопок масштаба
    // путь: переезды по порядку
    var seq=D.e.map(function(e,i){return i;}).filter(function(i){return !D.e[i][5]&&(year==null||Math.floor(D.e[i][1])<=year);});
    for(var j=1;j<seq.length;j++){var a=P[D.e[seq[j-1]][0]],b=P[D.e[seq[j]][0]];if(a===b||D.pm) continue;
      var ax=X(a.x),ay=Y(a.y),bx=X(b.x),by=Y(b.y),dx=bx-ax,dy=by-ay;
      el('path',{'class':'lm-way'+(year!=null&&j===seq.length-1?' on':''),d:'M'+ax.toFixed(1)+','+ay.toFixed(1)+'Q'+((ax+bx)/2-dy*0.12).toFixed(1)+','+((ay+by)/2+dx*0.12-Math.abs(dx)*0.06).toFixed(1)+' '+bx.toFixed(1)+','+by.toFixed(1)},gL);}
    var L=P.filter(function(p){return seen(p,year);}).map(function(p){var y=years(p,year),c=pos(p);return {p:p,y:y,r:D.pm?psz(p):y>0?rad(y):5,x:c[0],y0:c[1],on:here(p,year)};});
    L.sort(function(a,b){return b.r-a.r;});
    L.forEach(function(o){var g=el('g',{'class':'lm-pt'+(o.y>0?'':' trip')+(o.p.ap?' ap':'')+(D.pm&&o.p.s?' s'+o.p.s:'')+(year!=null&&!o.on?' past':'')+(o.on?' now':'')+(hov===o.p.i?' hov':''),'data-p':o.p.i,style:'--c:'+o.p.c},gC);
      el('circle',{cx:o.x,cy:o.y0,r:o.r},g);if(o.r>9) el('circle',{'class':'d',cx:o.x,cy:o.y0,r:2.2},g);
      busy.push([o.x-Math.min(o.r,8),o.y0-Math.min(o.r,8),o.x+Math.min(o.r,8),o.y0+Math.min(o.r,8),o.p.i,o.r]);});
    // подписи: крупные места первыми, на свободное место рядом с кругом
    var free=function(b,own,min){return b[0]>2&&b[2]<W-2&&b[1]>2&&b[3]<H-2&&!busy.some(function(q){return q[4]!==own&&!(q[5]<min)&&b[0]<q[2]&&b[2]>q[0]&&b[1]<q[3]&&b[3]>q[1];});};
    L.slice().sort(function(a,b){return (hov===b.p.i)-(hov===a.p.i)||(b.on-a.on)||(b.r-a.r);}).forEach(function(o){
      if(o.x<-20||o.x>W+20||o.y0<-20||o.y0>H+20) return;
      if(D.pm&&o.p.s===3&&k<40&&hov!==o.p.i&&!o.p.me) return;   // где только бывали — без подписи, пока карту не приблизят
      var seg=o.p.v.filter(function(v){return year==null||Math.floor(v.a)<=year;}),live=seg.filter(function(v){return !v.trip;});if(live.length) seg=live;
      var w=seg.length>2&&o.y>1?'всего около '+Math.round(o.y)+(Math.round(o.y)%10===1&&Math.round(o.y)%100!==11?' года':' лет'):seg.slice(0,2).map(function(v){return v.w.replace(/ — /g,'–');}).join('; ')+(seg.length>2?'…':''),force=hov===o.p.i||o.on,g=el('g',{'class':'lm-lb'+(D.pm&&o.p.s?' s'+o.p.s:'')+(year!=null&&!o.on?' past':'')},gT);
      var t1=el('text',{'class':'n'},g),t2=el('text',{'class':'w'},g);t1.textContent=o.p.n;t2.textContent=w;
      var tw=Math.max(t1.getComputedTextLength(),t2.getComputedTextLength())+4,r=o.r+5,h=28,ok=null;
      var C=[[o.x+r,o.y0-h/2,'start'],[o.x-r-tw,o.y0-h/2,'end'],[o.x-tw/2,o.y0+r-2,'middle'],[o.x-tw/2,o.y0-r-h+2,'middle'],[o.x+r*0.75,o.y0+r*0.55,'start'],[o.x+r*0.75,o.y0-r*0.55-h,'start'],[o.x-r*0.75-tw,o.y0+r*0.55,'end'],[o.x-r*0.75-tw,o.y0-r*0.55-h,'end'],[o.x-tw/2,o.y0-(o.r>16?h/2:1e5),'middle']];
      [0,o.r>9?9:0].some(function(mn){return C.some(function(c){if(free([c[0],c[1],c[0]+tw,c[1]+h],o.p.i,mn)) ok=c;return !!ok;});});
      if(!ok&&force) ok=[Math.max(3,Math.min(W-tw-3,o.x+r)),Math.max(3,Math.min(H-h-3,o.y0-h/2)),'start'];
      if(!ok){gT.removeChild(g);return;}
      var tx=ok[2]==='start'?ok[0]:ok[2]==='end'?ok[0]+tw:ok[0]+tw/2;
      [t1,t2].forEach(function(t,i){t.setAttribute('x',tx);t.setAttribute('y',ok[1]+(i?25:12));t.setAttribute('text-anchor',ok[2]);});
      if(o.p.u){g.setAttribute('class',g.getAttribute('class')+' go');LB.push([ok[0],ok[1],ok[0]+tw,ok[1]+h,o.p.i]);}
      busy.push([ok[0],ok[1],ok[0]+tw,ok[1]+h,-1]);});
    if(k>=NEARK){var vis=[];OKA.forEach(function(l){l.forEach(function(p){var x=X(p[0]),y=Y(p[1]);if(x>W*0.12&&x<W*0.88&&y>30&&y<H-20) vis.push([x,y]);});});
      vis.some(function(v){var b=[v[0]-14,v[1]-22,v[0]+14,v[1]-7];if(!free(b,-2)) return false;var t=el('text',{'class':'sea',x:v[0],y:v[1]-10,'text-anchor':'middle'},gR);t.textContent='Ока';busy.push(b.concat(-1));return true;});}
    var own=P.map(function(p){return [p.x,p.y,p.n.replace(/ \(.*/,'')];});
    function town(n,la,lo,cls,dot){var X0=mx(lo),Y0_=my(la);if(own.some(function(p){return Math.abs(p[0]-X0)*k<7&&Math.abs(p[1]-Y0_)*k<7||(p[2]===n&&Math.abs(p[0]-X0)<0.5&&Math.abs(p[1]-Y0_)<0.5);})) return;var x=X(X0),y=Y(Y0_);if(x<0||x>W||y<0||y>H) return;
      var t=el('text',{'class':cls,x:x+5,y:y+3,'text-anchor':'start'},gR);t.textContent=n;var tw=t.getComputedTextLength(),b=[x-3,y-7,x+tw+6,y+6];
      if(!free(b,-2)){b=[x-tw-6,y-7,x+3,y+6];if(!free(b,-2)){gR.removeChild(t);return;}t.setAttribute('x',x-5);t.setAttribute('text-anchor','end');}
      busy.push(b.concat(-1));el('circle',{'class':'ref',cx:x,cy:y,r:dot},gR);}
    function water(n,x,y,cls){if(x<30||x>W-30||y<12||y>H-12) return false;var t=el('text',{'class':cls,x:x,y:y,'text-anchor':'middle'},gR);t.textContent=n;var tw=t.getComputedTextLength(),b=[x-tw/2-3,y-10,x+tw/2+3,y+3];if(!free(b,-2)){gR.removeChild(t);return false;}busy.push(b.concat(-1));return true;}
    busy.push([0,H-40,140,H,-1]);
    SEA.forEach(function(c){if(k>=c[3]) water(c[0],X(c[2]),Y(my(c[1])),'sea');});
    var L4=k>=LOCK?LOC.filter(function(L){return L.b[0]<cx+W/2/k&&L.b[2]>cx-W/2/k&&L.b[1]<cy+H/2/k&&L.b[3]>cy-H/2/k;}):[];
    B.places.forEach(function(c){if(k>=MINK[c[3]]*(W<560?1.5:1)) town(c[0],c[1],c[2],c[3]<3?'ref big':'ref',c[3]<3?2.4:1.8);});
    L4.forEach(function(L){L.pl.forEach(function(c){if(k>=[150,150,800,1900][c[3]]) town(c[0],c[1],c[2],c[3]<2?'ref big':'ref',c[3]<2?2.4:1.4);});});
    var done={};if(k>=NEARK) done['Ока']=1;
    function river(l,mn){l.forEach(function(o){if(!o.n||done[o.n]||(o.b[2]-o.b[0]+o.b[3]-o.b[1])*k<mn) return;
      var n=o.p.length/2,c=[0.5,0.35,0.65,0.2,0.8,0.1,0.9,0.42,0.58];c.some(function(f){var i=Math.floor(n*f)*2;if(water(o.n,X(o.p[i]),Y(o.p[i+1])-4,'riv')){done[o.n]=1;return true;}return false;});});}
    L4.forEach(function(L){if(k>=300) river(L.riv.filter(function(o){return o.r===1;}),90);if(k>=1400) river(L.riv.filter(function(o){return o.r===2;}),70);});
    if(!L4.length){var mr=k<5?1:k<9?3:k<20?5:k<45?7:9;river(RIV.filter(function(o){return o.r<=mr;}),110);}
    if(k>=9) B.llab.forEach(function(c){if(k>=[0,9,14,22,34,50][c[3]]) water(c[0].replace(/^озеро /,''),X(c[2]),Y(my(c[1])),'riv');});
    // линейка
    var kmpx=111.32*Math.cos(2*Math.atan(Math.exp(cy*R))-Math.PI/2)/k,q=[1,2,5,10,20,50,100,200,500,1000,2000].filter(function(v){return v/kmpx<=110;}).pop()||1,w0=q/kmpx,gs=el('g',{'class':'scale'},gT);
    el('path',{d:'M12,'+(H-16)+'v5h'+w0.toFixed(1)+'v-5'},gs);var ts=el('text',{x:12+w0/2,y:H-19,'text-anchor':'middle'},gs);ts.textContent=q+' км';
  }
  function draw(){raf=0;base();over();}
  function redraw(){if(!raf) raf=requestAnimationFrame(draw);}
  function size(){var w=view.clientWidth;if(!w) return;
    // узкий экран и далёкие переезды: карта ниже, чтобы все места поместились по ширине
    if(w!==W){view.style.height='';var L=P.filter(function(p){return years(p)>=0.5&&!p.far;}),xs=(L.length<2?P:L).map(function(p){return p.x;}),need=(w-(w<560?112:220))/Math.max(1e-3,Math.max.apply(null,xs)-Math.min.apply(null,xs)),lim=need*(my(76.8)-my(33.2));
      if(lim<view.clientHeight) view.style.height=Math.max(210,Math.floor(lim))+'px';}
    var h=view.clientHeight,first=w!==W;if(w===W&&h===H) return;W=w;H=h;var d=Math.min(2,window.devicePixelRatio||1);cv.width=W*d;cv.height=H*d;ctx.setTransform(d,0,0,d,0,0);svg.setAttribute('viewBox','0 0 '+W+' '+H);if(first) home();clamp();draw();}
  function zoom(f,px,py){px=px==null?W/2:px;py=py==null?H/2:py;var gx=cx+(px-W/2)/k,gy=cy-(py-H/2)/k;k*=f;k=Math.max(kmin(),Math.min(KM,k));cx=gx-(px-W/2)/k;cy=gy+(py-H/2)/k;clamp();redraw();}
  function setYear(y){year=y;var cur=y==null?null:D.e.filter(function(e){return !e[5]&&Math.floor(e[1])<=y&&e[2]>y;});
    all.classList.toggle('on',y==null);
    if(y==null){out.textContent='Двигайте ползунок или нажмите ▶, чтобы увидеть жизнь по годам.';}
    else{rng.value=y;var c=cur[cur.length-1];out.innerHTML='';var b=document.createElement('b');b.textContent=y;out.appendChild(b);out.appendChild(document.createTextNode((D.b?' · '+(y-D.b>0?dur(y-D.b):'рождение'):'')+(c?' · '+P[c[0]].n:'')));}
    items.forEach(function(li,i){var e=D.e[i];li.classList.toggle('off',!D.pm&&y!=null&&!(Math.floor(e[1])<=y&&e[2]>y));});redraw();}
  function stop(){if(timer){clearInterval(timer);timer=null;}play.textContent='▶';play.setAttribute('aria-label','Показать жизнь по годам');}
  play.addEventListener('click',function(){if(timer){stop();return;}var y=year==null||year>=Y1?Y0:year;setYear(y);play.textContent='❚❚';play.setAttribute('aria-label','Остановить');
    timer=setInterval(function(){y++;if(y>Y1){stop();setYear(null);return;}setYear(y);},Math.max(160,Math.min(420,24000/(Y1-Y0+1))));});
  rng.addEventListener('input',function(){stop();setYear(+rng.value);});
  all.addEventListener('click',function(){stop();setYear(null);home();redraw();});
  box.querySelector('.lm-in').addEventListener('click',function(){zoom(1.7);});
  box.querySelector('.lm-out').addEventListener('click',function(){zoom(1/1.7);});
  box.querySelector('.lm-home').addEventListener('click',function(){home();redraw();});
  items.forEach(function(li,i){var pi=D.pm?+li.getAttribute('data-i'):D.e[i][0],go=function(){var p=P[pi],near=P.filter(function(q){return q!==p&&Math.hypot((q.x-p.x)*R*Math.cos(1),(q.y-p.y)*R*Math.cos(1))*6371<260;});
      stop();hov=pi;if(near.length) fit([p].concat(near),130);else{k=Math.max(k,28);}cx=p.x;cy=p.y;clamp();redraw();};
    li.addEventListener('mouseenter',function(){hov=pi;redraw();});li.addEventListener('mouseleave',function(){hov=-1;redraw();});
    if(!D.pm) li.querySelector('button').addEventListener('click',go);});
  // мышь: перетаскивание и подсказка; колесо — с Ctrl/⌘ или после щелчка по карте
  var drag=null,active=false,moved=false,touch=false;
  view.addEventListener('pointerdown',function(e){moved=false;touch=e.pointerType==='touch';if(e.pointerType==='touch'||e.target.closest('button')) return;active=true;drag={x:e.clientX,y:e.clientY,cx:cx,cy:cy};view.setPointerCapture(e.pointerId);view.classList.add('grab');});
  view.addEventListener('pointermove',function(e){if(drag){if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6) moved=true;cx=drag.cx-(e.clientX-drag.x)/k;cy=drag.cy+(e.clientY-drag.y)/k;clamp();redraw();}else point(e);});
  view.addEventListener('pointerup',function(){drag=null;view.classList.remove('grab');});view.addEventListener('pointercancel',function(){drag=null;view.classList.remove('grab');});
  view.addEventListener('pointerleave',function(){active=false;tip.style.display='none';if(hov>=0){hov=-1;redraw();}});
  view.addEventListener('wheel',function(e){if(!active&&!e.ctrlKey&&!e.metaKey) return;e.preventDefault();var r=view.getBoundingClientRect();zoom(Math.exp(-e.deltaY*(e.ctrlKey?0.01:0.0022)),e.clientX-r.left,e.clientY-r.top);},{passive:false});
  view.addEventListener('dblclick',function(e){if(e.target.closest('button')) return;var r=view.getBoundingClientRect();zoom(2,e.clientX-r.left,e.clientY-r.top);});
  // мышь: щелчок по точке или подписи открывает страницу места; касание — сначала подсказка, второе касание открывает
  view.addEventListener('click',function(e){if(moved||e.target.closest('button')) return;var was=hov,b=point(e);if(b&&b.u&&(!touch||was===b.i)){if(e.metaKey||e.ctrlKey) window.open(b.u);else location.href=b.u;}});
  function point(e){if(e.target.closest('button')) return;var r=view.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,best=null,bd=1e9;
    P.forEach(function(p){if(!seen(p,year)) return;var c=pos(p),d=Math.hypot(c[0]-x,c[1]-y),q=Math.max(9,D.pm?psz(p):rad(years(p,year)));var sc=D.pm?(p.me?400:(p.s||2)*100)+d:q*0.6+d;if(d<=q+3&&sc<bd){bd=sc;best=p;}});
    if(!best) LB.some(function(l){if(x>=l[0]&&x<=l[2]&&y>=l[1]&&y<=l[3]){best=P[l[4]];return true;}return false;});
    view.classList.toggle('link',!!(best&&best.u));
    var i=best?best.i:-1;if(i!==hov){hov=i;redraw();}
    if(!best){tip.style.display='none';return null;}
    if(best.tip) tip.innerHTML=best.tip;else{tip.textContent='';var b=document.createElement('b');b.textContent=best.n;tip.appendChild(b);var ty=years(best),nov=best.v.every(function(v){return v.w==='годы не записаны';});
    if(ty>0&&!nov&&!D.pm){var s=document.createElement('span');s.textContent='всего '+(ty>=0.95?'около '+Math.round(ty)+' '+(Math.round(ty)%10===1&&Math.round(ty)%100!==11?'года':'лет'):'меньше года');tip.appendChild(s);}
    best.v.forEach(function(v){var d=document.createElement('div');d.textContent=v.w+(v.trip?' (приезд)':'')+(v.t?' — '+v.t:'');tip.appendChild(d);});
    }if(best.note){var n=document.createElement('i');n.textContent='Точка на карте: '+best.note;tip.appendChild(n);}
    tip.style.display='block';var tx=x+16,tyy=y+14;if(tx+tip.offsetWidth>W-6) tx=x-tip.offsetWidth-14;if(tyy+tip.offsetHeight>H-6) tyy=H-6-tip.offsetHeight;tip.style.left=Math.max(4,tx)+'px';tip.style.top=Math.max(4,tyy)+'px';return best;}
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
