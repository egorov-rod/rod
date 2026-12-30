/* главная: ближайшие дни рождения и легенды дня — по дате просмотра */
(function(){
var M=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
var el=document.getElementById('hbd'),box=document.getElementById('hbs'),now=new Date(),t0=new Date(now.getFullYear(),now.getMonth(),now.getDate());
function yr(n){var a=n%10,b=n%100;return n+' '+(a===1&&b!==11?'год':a>1&&a<5&&(b<12||b>14)?'года':'лет');}
function txt(tag,s,c){var e=document.createElement(tag);e.textContent=s;if(c)e.className=c;return e;}
if(el&&box){
  var L=JSON.parse(el.textContent).map(function(p,i){var y=t0.getFullYear(),d=new Date(y,p.m-1,p.d);if(d<t0)d=new Date(++y,p.m-1,p.d);
    return {p:p,i:i,k:Math.round((d-t0)/864e5),n:y-p.y};});
  L.sort(function(a,b){return a.k-b.k||b.p.a-a.p.a||a.p.b-b.p.b;});
  L.slice(0,5).forEach(function(q){var p=q.p,a=document.createElement('a');a.href=p.u;a.className='hb'+(q.k===0?' now':'');a.style.setProperty('--c',p.c);
    var h=txt('div','','hbd');h.appendChild(txt('b',p.d));h.appendChild(txt('span',M[p.m-1]));h.appendChild(txt('em',q.k===0?'сегодня':q.k===1?'завтра':'через '+q.k+' '+(q.k%10===1&&q.k%100!==11?'день':q.k%10>1&&q.k%10<5&&(q.k%100<12||q.k%100>14)?'дня':'дней')));
    var f=document.querySelector('template[data-n="'+q.i+'"]');a.appendChild(h);if(f)a.appendChild(f.content.cloneNode(true));
    a.appendChild(txt('b',p.n,'hbn'));a.appendChild(txt('span',(p.l?(q.k?'исполнится ':'исполняется '):'исполнилось бы ')+yr(q.n),'hba'));a.appendChild(txt('em',p.s?p.s.replace(' по старому',' '+p.b+' года по старому'):p.b+' год','hbo'));box.appendChild(a);});
}
var g=document.getElementById('hlegs');
if(g){var c=[].slice.call(g.children),s=Math.floor(t0/864e5)*3%c.length;c.forEach(function(e,i){e.hidden=((i-s+c.length)%c.length)>2;});}
})();
