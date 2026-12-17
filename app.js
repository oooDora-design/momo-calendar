'use strict';
const asset=path=>path;
const $=id=>document.getElementById(id);
const mobile=matchMedia('(max-width:760px)'), reduce=matchMedia('(prefers-reduced-motion:reduce)');
const smooth=()=>reduce.matches?'instant':'smooth';
const percent=n=>(n*100)+'%';
const clamp=(v,l,h)=>Math.min(Math.max(v,l),h);
let back=false,onCover=true, month=0, selected=1, flip=null, zoomLevel=1;
function make(tag,cls,parent){
 const o=document.createElement(tag);o.className=cls;if(parent)parent.append(o);return o;
}
const dialButtons=months.map((name,i)=>{
 const el=make('button','',$('dial'));
 el.innerHTML=name+'<span>· '+themes[i]+'</span>';
 el.setAttribute('aria-label',name+' '+themes[i]);el.addEventListener('click',()=>choose(i));
 return el;
});
const dial=$('dial');
const wrap=n=>((n%12)+12)%12;
const offset=(n,center)=>wrap(n-center+6)-6;
let angleIndex=0, animation=0, scrollTimer=0, hold=null, suppress=false;
function interval(){
 return mobile.matches?clamp(dial.clientWidth/5.2,66,100):dial.clientWidth*.42*Math.PI/10;
}
function paintDial(value){
 angleIndex=value;
 const flat=mobile.matches,step=interval(),radius=flat?dial.clientWidth/step/2+.55:3.8;
 const current=wrap(Math.round(value));
 dialButtons.forEach((el,i)=>{
  const d=offset(i,value),a=Math.PI*d/10,dist=Math.abs(d);
  const far=dist>=radius;
  el.style.left=flat?'calc(50% + '+d*step+'px)':percent(.5-.42*Math.cos(a));
  el.style.top=flat?'50%':percent(.5+.42*Math.sin(a));
  el.style.opacity=clamp((radius-dist)/.8,0,1);
  el.classList.toggle('distant',far);
  el.classList.toggle('centered',i===current);
  el.tabIndex=far?-1:0;
 });
}
function stopMotion(){
 cancelAnimationFrame(animation);clearTimeout(scrollTimer);
}
function setDial(m){
 stopMotion();
 dialButtons.forEach((el,i)=>el.setAttribute('aria-pressed',String(m===i)));
 const start=angleIndex,delta=offset(m,start);
 if(reduce.matches||Math.abs(delta)<.001){paintDial(m);return}
 const duration=230+Math.min(3,Math.abs(delta))*70,begin=performance.now();
 function tick(now){
  const t=clamp((now-begin)/duration,0,1);
  paintDial(start+delta*(1-(1-t)**3));
  if(t<1)animation=requestAnimationFrame(tick);
  else paintDial(m);
 }
 animation=requestAnimationFrame(tick);
}
function settle(position){
 const target=wrap(Math.round(position));
 if(target===month||flip)setDial(month);
 else choose(target);
}
function resetDial(){
 stopMotion();hold=null;dial.classList.remove('held');paintDial(month);
}
mobile.addEventListener('change',()=>{resetDial();closeMenu()});
window.addEventListener('resize',resetDial);
dial.addEventListener('pointerdown',e=>{
 if(flip||hold||!e.isPrimary||e.button!==0)return;
 stopMotion();suppress=false;
 hold={id:e.pointerId,x:e.clientX,y:e.clientY,initial:angleIndex,last:0,time:e.timeStamp,speed:0,axis:null,step:interval()};
});
dial.addEventListener('pointermove',e=>{
 const h=hold;
 if(!h||h.id!==e.pointerId)return;
 const dx=h.x-e.clientX,dy=h.y-e.clientY;
 if(!h.axis){
  if(Math.hypot(dx,dy)<5)return;
  if(mobile.matches&&Math.abs(dy)>Math.abs(dx)){resetDial();return}
  h.axis=mobile.matches||Math.abs(dx)>Math.abs(dy)*1.45?'x':'y';
  dial.setPointerCapture(h.id);dial.classList.add('held');suppress=true;
 }
 const distance=h.axis==='x'?dx:dy,dt=e.timeStamp-h.time;
 if(dt>0){h.speed=.55*h.speed+.45*(distance-h.last)/dt;h.last=distance;h.time=e.timeStamp}
 paintDial(h.initial+distance/h.step);
});
function releaseDial(e){
 const h=hold;
 if(!h||e.pointerId!==h.id||(e.type==='lostpointercapture'&&e.target!==dial))return;
 hold=null;dial.classList.remove('held');
 if(e.type!=='pointerup'||!h.axis){setDial(month);return}
 const coast=e.timeStamp-h.time<90?clamp(h.speed*36/h.step,-.25,.25):0;
 settle(angleIndex+coast);
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])dial.addEventListener(type,releaseDial);
window.addEventListener('pointerup',releaseDial);
dial.addEventListener('click',e=>{
 if(suppress&&e.detail){e.stopImmediatePropagation();e.preventDefault();suppress=false}
},true);
dial.addEventListener('wheel',e=>{
 if(hold||flip||e.ctrlKey||e.metaKey||!e.cancelable)return;
 const raw=Math.abs(e.deltaY)>=Math.abs(e.deltaX)?e.deltaY:e.deltaX;
 if(!raw)return;
 e.preventDefault();stopMotion();
 const pixels=raw*(e.deltaMode===1?32:e.deltaMode===2?100:1);
 paintDial(angleIndex+clamp(pixels/100,-1,1));
 scrollTimer=setTimeout(()=>settle(angleIndex),125);
},{passive:false});
function coverArt(m){
 const [l,t,r,b]=bounds[m],wide=r-l,high=b-t,ratio=1.1;
 const fact=Math.min(.945/wide,.965*ratio/high)*(m===0?.895:1);
 const el=make('div','sheet-art');
 const tilt=[-6,4,-4,4,-6,-5,4,5,-5,5,-4,6][m];
 const x=.5-(l+r)*fact/2,y=(m===0?.555:.50)-(t+b)*fact/(2*ratio);
 const vars={'--w':percent(1242*fact),'--x':percent(x),'--y':percent(y),'--mask':'url('+artUrl(m)+')','--tilt':tilt+'deg','--shadow':m===0?'#f83f7b':'#0d123559'};
 for(const [key,v] of Object.entries(vars))el.style.setProperty(key,v);
 if(!m)make('div','rays',el);
 make('div','echo',el);
 const img=make('img','',make('div','shape',el));img.alt='';img.src=artUrl(m);
 const old=$('cutout').lastElementChild;
 if(old){old.classList.add('leaving');setTimeout(()=>old.remove(),380)}
 $('cutout').append(el);
}
function theme(m){
 const [bg,blue,disc]=palette[m];
 document.documentElement.style.cssText='--bg:'+bg+';--blue:'+blue+';--disc:'+disc;
 $('counter').textContent=pad(m+1);$('edition').textContent=months[m]+' · '+themes[m];
 $('line').textContent=lines[m];coverArt(m);setDial(m);
}
function choose(m){
 if(flip||(!onCover&&!back&&m===month))return;
 back=false;onCover=false;
 month=m;theme(m);showPage();warm();
}
function goRead(){closeMenu();$('reader').scrollIntoView({behavior:smooth(),block:'start'})}
$('enter').onclick=goRead;
$('dial').onkeydown=e=>{
 if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
 e.preventDefault();e.stopPropagation();choose((month+(['ArrowLeft','ArrowUp'].includes(e.key)?11:1))%12);dialButtons[month].focus({preventScroll:true});
};
function rect(el,box){
 const [x,y,w,h]=box;
 Object.assign(el.style,{left:percent(x),top:percent(y),width:percent(w),height:percent(h)});
}
function page(m,interactive=true){
 const p=make('div','page');const img=make('img','',p);
 if(m===12){img.src=asset('back.webp');img.alt='桃霞团花封底';return p}
 if(m===-1){
  img.alt=interactive?'嬷嬷神序历 · 2027 桃霞封面与全年索引':'';
  img.src=asset('cover.webp');
  if(interactive){
   const overlay=make('div','hotzone',p);
   months.forEach((name,i)=>{
    const b=make('button','hot indexMonth',overlay);
    rect(b,[(724+(i%4-1.5)*327-151)/1447,(980+Math.floor(i/4)*312)/2048,302/1447,284/2048]);
    b.setAttribute('aria-label','翻至'+name); b.onclick=()=>{
     if($('closeup').open)$('closeup').close();
     if(beginFlip(1,i))finishFlip(true)
    }
   })
  }
  return p
 }
 img.alt=interactive?'2027年'+months[m]+themes[m]+'剪纸台历':'';img.src=pageUrl(m);
 if(!interactive)return p;
 const overlay=make('div','hotzone',p);
 dateBoxes(m).forEach((box,i)=>{
  const d=i+1, hot=make('button','hot',overlay), ev=eventFor(m,d);
  rect(hot,box);hot.dataset.date=d;
  const label=months[m]+d+'日 '+weekday(m,d)+' '+lunar(m,d)+(ev?' '+ev[0]:'');
  hot.setAttribute('aria-label',label);hot.title=label;
  hot.onclick=()=>openDay(d);
 });
 return p;
}
function showPage(){
 $('poster').replaceChildren(page(onCover?-1:back?12:month));
 document.querySelector('.tip').textContent=back?'向前翻页，回看四季':onCover?'拖动右下角翻开台历，或点击月份直接翻阅':'拖动页角翻页，点击日期查看农历与节令';
 $('position').textContent=back?'封底 · 团花':onCover?'封面 · 全年':months[month]+' · '+themes[month];
 $('previous').disabled=$('prevCorner').disabled=onCover;
 $('next').disabled=$('nextCorner').disabled=back;
}
const warmed=new Map();
function warm(){
 for(const n of [month,month-1,month+1]){
  if(n<0||n>11)continue;
  for(const src of [pageUrl(n),artUrl(n)])if(!warmed.has(src)){const image=new Image();image.fetchPriority="low";image.decoding="async";image.src=src;warmed.set(src,image)}
 }
}
function beginFlip(dir,target=(onCover?-1:back?12:month)+dir){
 if(flip||target< -1||target>12)return false;
 const book=$('booklet'),p=$('poster'),{width:w,height:h}=book.getBoundingClientRect();
 const print=p.querySelector('img'),curl=make('canvas','curl',book);
 curl.setAttribute('aria-hidden','true');
 const scale=Math.min(2,devicePixelRatio||1,1100/w);
 curl.width=Math.ceil(3*w*scale);curl.height=Math.ceil(1.8*h*scale);
 const ctx=curl.getContext('2d');
 const stock=document.createElement('canvas');stock.width=stock.height=128;
 const sc=stock.getContext('2d'),grain=sc.createImageData(128,128);
 for(let k=0;k<grain.data.length;k+=4){
  const shade=248-Math.random()*13;
  grain.data.set([shade+4,shade+3,shade,255],k);
 }
 sc.putImageData(grain,0,0);
 const under=page(target,false);
 p.replaceChildren(under);book.classList.add('turning');
 flip={dir,target,w,h,curl,ctx,print,scale,stock:ctx.createPattern(stock,'repeat'),progress:0,ending:false,angle:.68};
 drawFlip(0);return true;
}
function drawFlip(t){
 const f=flip;if(!f)return;
 f.progress=t;
 const {dir,w,h,ctx:c,print,scale:s,curl}=f;
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,curl.width,curl.height);
 c.setTransform(s,0,0,s,w*s,.4*h*s);
 const a=f.angle*(1-.87*t*t),nx=dir*Math.cos(a),ny=Math.sin(a);
 const length=w*Math.abs(nx)+h*ny,split=(dir>0?nx*w:0)+h*ny-t*length;
 const distance=([x,y])=>x*nx+y*ny-split;
 const corners=[[0,0],[w,0],[w,h],[0,h]];
 const flat=[],lift=[];
 corners.forEach((p,i)=>{
  const next=corners[(i+1)%4],u=distance(p),v=distance(next);
  if(u<=0)flat.push(p);
  if(u>=0)lift.push(p);
  if(u*v<0){
   const q=u/(u-v),pt=[p[0]+(next[0]-p[0])*q,p[1]+(next[1]-p[1])*q];
   flat.push(pt);lift.push(pt);
  }
 });
 function path(points){
  const p=new Path2D();
  for(const [x,y] of points)p.lineTo(x,y);
  p.closePath();return p;
 }
 function tone(from,to,stops){
  const g=c.createLinearGradient((split+from)*nx,(split+from)*ny,(split+to)*nx,(split+to)*ny);
  stops.forEach(([at,color])=>g.addColorStop(at,color));return g;
 }
 const wave=Math.sin(Math.PI*t),r=Math.max(.2,Math.min(.068*w*(.42+.58*wave),t*length*.38));
 const hasPrint=print.complete&&print.naturalWidth;
 const front=path(flat);
 c.save();c.clip(front);
 if(hasPrint)c.drawImage(print,0,0,w,h);
 else{c.fillStyle='#f8f8f5';c.fillRect(0,0,w,h)}
 c.restore();
 if(lift.length<3||t<.0001)return;
 c.save();c.beginPath();c.rect(0,0,w,h);c.clip();
 c.fillStyle=tone(0,2.4*r,[[0,'#13173287'],[.13,'#16172b53'],[.53,'#10152a22'],[1,'#13173100']]);
 c.fill(path(lift));c.restore();
 // Project the rolled edge onto a half cylinder, then continue along its tangent.
 const radius=r*Math.PI/2;
 const bend=pt=>{
  const u=Math.max(0,distance(pt));
  const retreat=u<radius?r*(1-Math.cos(u/r)):r+u-radius;
  return [pt[0]-nx*(u+retreat),pt[1]-ny*(u+retreat)];
 };
 const rim=[];
 lift.forEach((p,i)=>{
  const b=lift[(i+1)%lift.length];
  const n=Math.min(80,Math.ceil(Math.hypot(p[0]-b[0],p[1]-b[1])/5));
  for(let j=0;j<n;j++)rim.push(bend([p[0]+(b[0]-p[0])*j/n,p[1]+(b[1]-p[1])*j/n]));
 });
 const back=path(rim);
 c.save();
 c.shadowColor='rgba(12,15,37,.32)';c.shadowBlur=s*(3+wave*w*.052);
 c.shadowOffsetX=s*dir*wave*w*.012;c.shadowOffsetY=s*(2+wave*w*.039);
 c.fillStyle='#d2cfc9';c.fill(back);
 c.restore();
 c.save();c.translate(.6*dir,1.45);c.fillStyle='#aaa9aa';c.fill(back);c.restore();
 c.save();c.clip(back);c.fillStyle=f.stock;c.fill(back);
 if(hasPrint){
  c.save();
  const k=2*split+radius-r;
  c.transform(1-2*nx*nx,-2*nx*ny,-2*nx*ny,1-2*ny*ny,k*nx,k*ny);
  c.globalAlpha=.075;c.drawImage(print,0,0,w,h);c.restore();
 }
 c.fillStyle=tone(-r*5,0,[[0,'#ffffff16'],[.36,'#fffefa20'],[.65,'#55516b23'],[.8,'#83829438'],[.897,'#ffffffa8'],[.952,'#fffefae6'],[.987,'#cecdd0ce'],[1,'#878896']]);
 c.fill(back);c.strokeStyle='#ffffffc9';c.lineWidth=1.55;c.stroke(back);
 c.restore();
 curl.style.opacity=String(clamp((1-t)*5.5,0,1));
}
function finishFlip(commit){
 if(!flip||flip.ending)return;
 const f=flip,from=f.progress,to=commit?1:0;
 f.ending=true;
 const duration=reduce.matches?0:(commit?920:450)*Math.max(.32,Math.abs(to-from)),start=performance.now();
 function step(now){
  if(f!==flip)return;
  const q=duration?clamp((now-start)/duration,0,1):1;
  drawFlip(from+(to-from)*(q*q*(3-2*q)));
  if(q<1)requestAnimationFrame(step);
  else{
   f.curl.remove();$('booklet').classList.remove('turning');flip=null;
   if(commit){onCover=f.target===-1;back=f.target===12;month=clamp(f.target,0,11);theme(month);warm()}
   showPage();
   if(commit&&!reduce.matches)$("booklet").animate([{transform:"translateY(0)"},{transform:"translateY(1.5px)",offset:.25},{transform:"translateY(0)"}],{duration:240,easing:"ease-out"});
  }
 }
 requestAnimationFrame(step);
}
function turn(dir){if(beginFlip(dir))finishFlip(true)}
$('previous').onclick=()=>turn(-1);$('next').onclick=()=>turn(1);
for(const dir of [-1,1]){
 const grip=$(dir>0?'nextCorner':'prevCorner');
 grip.onclick=e=>{if(e.detail===0)turn(dir)};
 grip.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary||!beginFlip(dir))return;
  e.preventDefault();const f=flip,id=e.pointerId;
  grip.setPointerCapture(id);
  let drag=0;
  grip.onpointermove=ev=>{
   if(ev.pointerId!==id||flip!==f||f.ending)return;
   const dx=dir*(e.clientX-ev.clientX),dy=e.clientY-ev.clientY;
   drag=Math.max(drag,Math.hypot(dx,dy));
   f.angle=clamp(Math.atan2(Math.max(18,dy+18),Math.max(28,dx+36)),.13,.91);
   const a=f.angle,dist=2*(Math.cos(a)*f.w+Math.sin(a)*f.h);
   drawFlip(clamp((dx*Math.cos(a)+dy*Math.sin(a)+14)/dist,.005,.88));
  };
  const end=ev=>{
   if(ev.pointerId!==id||flip!==f)return;
   grip.onpointerup=grip.onlostpointercapture=grip.onpointercancel=grip.onpointermove=null;
   if(grip.hasPointerCapture(id))grip.releasePointerCapture(id);
   finishFlip(ev.type==='pointerup'&&(drag<7||f.progress>.125));
  };
  grip.onpointerup=grip.onpointercancel=grip.onlostpointercapture=end;
 };
}

function openDay(d){
 if(flip)return;
 selected=d;
 const data=eventFor(month,d);
 $('daystamp').textContent='2027年'+(month+1)+'月'+d+'日  ·  '+weekday(month,d);
 $('moon').textContent=lunar(month,d);
 $('event').textContent=data?data[0]:months[month]+' · '+d+'日';
 const next=Object.keys(events).map(k=>k.split('-').map(Number)).find(([m,n])=>m===month+1&&n>d);
 $('detail').textContent=data?data[1]:lines[month]+(next?' 本月'+next[1]+'日是'+events[next.join('-')][0]+'。':month===11?' 距新年还有'+(32-d)+'天。':' 再翻一页，就是'+months[month+1]+'的'+themes[month+1]+'。');
 const [l,t,r,b]=bounds[month],scale=Math.min(.87/(r-l),1.2/(b-t));
 const fig=$('date-figure');fig.src=artUrl(month);
 fig.style.cssText='--w:'+percent(1242*scale)+';--x:'+percent(.5-(l+r)*scale/2)+';--shift:'+percent(-(t+b)/3320)+';--offset:'+percent(-(l+r)/2484);
 $('dayPrev').disabled=d===1;$('dayNext').disabled=d===countDays(month);
 document.querySelectorAll('.hot').forEach(e=>e.classList.toggle('picked',Number(e.dataset.date)===d));
 if(!$('day').open)$('day').showModal();
}
$('dayPrev').onclick=()=>openDay(selected-1);$('dayNext').onclick=()=>openDay(selected+1);
$('day').onclose=()=>document.querySelectorAll('.picked').forEach(b=>b.classList.remove('picked'));
function zoom(n){
 const pan=$('pan');
 const fracX=(pan.scrollLeft+pan.clientWidth/2)/pan.scrollWidth,fracY=(pan.scrollTop+pan.clientHeight/2)/pan.scrollHeight;
 zoomLevel=clamp(n,1,3);
 $('smaller').disabled=zoomLevel<=1;$('larger').disabled=zoomLevel>=3;
 $('zoom-label').textContent=Math.round(zoomLevel*100)+'%';
 const w=Math.min(pan.clientWidth,(pan.clientHeight-14)*.70643);
 $('largePage').style.width=Math.round(w*zoomLevel)+'px';
 pan.scrollLeft=fracX*pan.scrollWidth-pan.clientWidth/2;
 pan.scrollTop=fracY*pan.scrollHeight-pan.clientHeight/2;
}
$('zoom').onclick=()=>{
 if(flip)return;
 $('largePage').replaceChildren(page(onCover?-1:back?12:month));$('closeup').showModal();
 zoom(1);$('pan').scrollTop=0;$('pan').scrollLeft=0;
 if(mobile.matches&&!onCover){zoom(1.5);$('pan').scrollTop=$('pan').scrollHeight}
};
$('larger').onclick=()=>zoom(zoomLevel+.5);$('smaller').onclick=()=>zoom(zoomLevel-.5);
$('closeup').onclose=()=>$('largePage').replaceChildren();
document.querySelectorAll('#day,#closeup').forEach(dialog=>{
 dialog.querySelector('.dismiss').onclick=()=>dialog.close();
 dialog.onclick=e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
 };
});
const rail=$('rail');
months.forEach((name,i)=>{
 const tile=make('button','tile',rail),pic=make('div','page',tile);
 const img=make('img','',pic);img.src=pageUrl(i);img.loading='lazy';img.alt='';
 make('span','',tile).innerHTML=name+'<em>'+themes[i]+'</em>';
 tile.setAttribute('aria-label','翻到'+name+' · '+themes[i]);
 tile.onclick=()=>{if(!cancelClick){choose(i);goRead()}};
});
function railState(){
 const end=rail.scrollWidth-rail.clientWidth;
 $('railPrev').disabled=rail.scrollLeft<3;$('railNext').disabled=end-rail.scrollLeft<3;
 $('progress').style.width=percent(rail.clientWidth/rail.scrollWidth);
 $('progress').style.transform='translateX('+percent(rail.scrollLeft/rail.clientWidth)+')';
}
rail.onscroll=railState;railState();
function group(dir){rail.scrollBy({left:dir*rail.clientWidth*.73,behavior:smooth()})}
$('railPrev').onclick=()=>group(-1);$('railNext').onclick=()=>group(1);
let cancelClick=false;
rail.onpointerdown=e=>{
 cancelClick=false;
 if(e.pointerType!=='mouse'||e.button!==0)return;
 const start=rail.scrollLeft,x=e.clientX;
 rail.onpointermove=ev=>{
  if(!ev.buttons){endDrag();return}
  if(Math.abs(ev.clientX-x)<6&&!cancelClick)return;
  if(!cancelClick){cancelClick=true;rail.classList.add('dragging');rail.setPointerCapture(e.pointerId)}
  rail.scrollLeft=start+x-ev.clientX;
 };
 function endDrag(){
  rail.classList.remove('dragging');
  rail.onpointerup=rail.onpointercancel=rail.onpointermove=null;
  setTimeout(()=>cancelClick=false,40);
 }
 rail.onpointerup=rail.onpointercancel=endDrag;
};
rail.addEventListener('keydown',e=>{
 if(!['ArrowRight','ArrowLeft'].includes(e.key))return;
 e.stopPropagation();e.preventDefault();const tile=e.key==='ArrowRight'?e.target.nextElementSibling:e.target.previousElementSibling;
 if(tile)tile.focus();
});
function closeMenu(){
 $('hamburger').setAttribute('aria-expanded','false');$('hamburger').setAttribute('aria-label','展开导航');
 $('navigation').classList.remove('open');$('hamburger').querySelector('use').setAttribute('href','#menu');
}
$('hamburger').onclick=()=>{
 if($('navigation').classList.contains('open'))return closeMenu();
 $('navigation').classList.add('open');$('hamburger').setAttribute('aria-expanded','true');
 $('hamburger').setAttribute('aria-label','收起导航');$('hamburger').querySelector('use').setAttribute('href','#close');
};
document.addEventListener('click',e=>{if(!e.target.closest('#hamburger'))closeMenu()});
const links=[...$('navigation').querySelectorAll('a')];
function navState(){
 let active=0;links.forEach((l,i)=>{if($(l.hash.slice(1)).getBoundingClientRect().top<innerHeight*.34)active=i});
 if(scrollY+innerHeight>document.documentElement.scrollHeight-5)active=3;
 links.forEach((l,i)=>{if(i===active)l.setAttribute('aria-current','location');else l.removeAttribute('aria-current')});
 return active;
}
addEventListener('scroll',navState,{passive:true});
addEventListener('resize',()=>{navState();railState();if($('closeup').open)zoom(zoomLevel)});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')closeMenu();
 if(!['ArrowLeft','ArrowRight'].includes(e.key)||e.altKey||e.metaKey||e.ctrlKey)return;
 const dir=e.key==='ArrowLeft'?-1:1;
 if($('day').open){e.preventDefault();openDay(clamp(selected+dir,1,countDays(month)));return}
 if($('closeup').open)return;
 const area=navState();
 if(area===0)choose((month+dir+12)%12);
 if(area===1)turn(dir);
 if(area===2)group(dir);
});
const full=$('fullscreen');
function fullChange(){
 const isFull=!!document.fullscreenElement||document.body.classList.contains('focus');
 full.title=full.querySelector('span').textContent=isFull?'退出全屏':'全屏欣赏';
 full.setAttribute('aria-label',full.title);full.querySelector('use').setAttribute('href',isFull?'#exit':'#expand');
}
document.addEventListener('fullscreenchange',fullChange);
full.onclick=async()=>{
 if(document.fullscreenElement)return document.exitFullscreen();
 if(!document.body.classList.contains('focus')&&document.fullscreenEnabled){
  try{await document.documentElement.requestFullscreen();return}catch{}
 }
 document.body.classList.toggle('focus');fullChange();
};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')){document.body.classList.remove('focus');fullChange()}});
theme(0);showPage();navState();warm();



// Decode the printed surfaces once. The lid stays mounted when reversing.
{
 const modal=$('giftbox'),stage=$('giftstage'),toggle=$('again');
 const picks=stage.querySelector('.picks');const pictures=Array.from(stage.querySelectorAll('img'));
 let serial=0;
 function show(open){
   picks.hidden=!open;stage.classList.toggle('unboxed',open);
   stage.setAttribute('aria-expanded',String(open));
   toggle.textContent=open?'合上礼盒':'打开礼盒';
 }
 function turn(){
   if(stage.getAttribute('aria-busy')==='true')return;
   if(stage.classList.contains('unboxed')){show(false);return}
   const ticket=++serial;
   stage.setAttribute('aria-busy','true');
   toggle.textContent='准备中…';
   Promise.all(pictures.map(img=>{
     img.fetchPriority='high';
     if(img.complete&&!img.naturalWidth)img.src=img.getAttribute('src');
     return img.decode();
   })).then(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
     if(ticket!==serial||!modal.open)return;
     stage.removeAttribute('aria-busy');show(true);
   }))).catch(()=>{
     if(ticket===serial){stage.removeAttribute('aria-busy');toggle.textContent='重新加载'}
   });
 }
 $('unwrap').onclick=()=>{modal.showModal();show(false);turn()};
 toggle.onclick=turn;
 stage.onclick=e=>{if(!e.target.closest('.picks')&&!stage.classList.contains('unboxed'))turn()};

 $('giftclose').onclick=()=>modal.close();
 modal.onclose=()=>{serial++;stage.removeAttribute('aria-busy');show(false)};
 modal.onclick=e=>{if(e.target===modal)modal.close()};
 modal.onkeydown=e=>e.stopPropagation();
 $('giftread').onclick=()=>pickup(0);
 picks.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>pickup(i));
}

{
 const viewer=$('inspect'),lift=$('lift'),book=$('booklet'),actions=document.querySelector('.reader-actions');
 const sheets=['a1','a2','b1','b2'],titles=['A 套 · 靛紫','A 套 · 浅粉','B 套 · 波点','B 套 · 桃粉'];
 let kind,index,origin,peel;
 function display(){
   const paper=kind==='paper',count=paper?4:2;
   $('itemname').textContent=paper?'四时贴纸':(index?'七月 · 小暑':'十一月 · 立冬');
   $('itemnum').textContent=(paper?titles[index]+'　':'冰箱贴　')+(index+1)+' / '+count;
   const tile=document.createElement('button');
   tile.className=paper?'sheetView':'magView mag'+index;
   tile.setAttribute('aria-label',paper?'轻点或上拖揭起图案，左右拖动旋转':'点击切换冰箱贴');
   const pic=new Image();pic.alt=paper?titles[index]:$('itemname').textContent;
   pic.src=asset((paper?sheets[index]:'magnets')+'.webp');
   tile.append(pic);pic.draggable=false;tile.onclick=e=>{if(!paper||!peel)return move(1);peel.tap(e)};
   const focused=lift.contains(document.activeElement);
   face.replaceChildren(tile);build();if(paper)peel=stickerBoard(tile,pic,index,reverse,move);if(focused)tile.focus({preventScroll:true});
 }
 function move(d){
   if(kind==='book'){reset();turn(d);return}
   const n=kind==='paper'?4:2;index=(index+d+n)%n;display();
 }
 function fly(reverse=false){
   if(reduce.matches)return;
   const a=origin.getBoundingClientRect(),b=lift.getBoundingClientRect();
   const pos='translate('+(a.x+a.width/2-b.x-b.width/2)+'px,'+(a.y+a.height/2-b.y-b.height/2)+'px) scale('+Math.min(a.width/b.width,a.height/b.height)+')';
   return lift.animate([{transform:pos,opacity:.35},{transform:'none',opacity:1}],{duration:reverse?220:380,direction:reverse?'reverse':'normal',easing:'cubic-bezier(.2,.7,.25,1)'});
 }
 window.pickup=function(i){
   if(viewer.open||flip)return;
   origin=document.querySelectorAll('.picks button')[i];if(!origin.offsetWidth)origin=$('giftread');
   kind=i===0?'book':i<=2?'paper':'mag';index=i===2?2:i===4?1:0;
   viewer.dataset.kind=kind;
   if(!i){
     $('itemname').textContent='嬷嬷神序历';
     back=false;onCover=true;showPage();
     face.replaceChildren(book);build();lift.after(actions);
   }else display();
   viewer.showModal();fly();
 };
 function put(){
   const a=fly(true);if(a)a.onfinish=()=>viewer.close();else viewer.close();
 }
 viewer.onclose=()=>{
   if(kind==='book'){document.querySelector('.read-tools').before(book);document.querySelector('.tip').before(actions)}
   peel?.destroy();peel=null;face.replaceChildren();
 };
 viewer.onclick=e=>{if(e.target===viewer)put()};
 viewer.onkeydown=e=>{
   e.stopPropagation();
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowRight'?1:-1)}
 };
 $('putback').onclick=put;
 $('older').onclick=()=>move(-1);$('newer').onclick=()=>move(1);
 $('tofront').onclick=()=>{reset();if(!onCover&&beginFlip(-1,-1))finishFlip(true)};
 $('toback').onclick=()=>{reset();if(!back&&beginFlip(1,12))finishFlip(true)};
 const rotor=$('spin'),face=$('face'),reverse=$('reverse'),sides=$('sides');
 let yaw=0,pitch=0,drag=null,suppress=false;
 function draw(smooth=false){
   rotor.style.transition=smooth&&!reduce.matches?'transform .42s cubic-bezier(.2,.7,.3,1)':'none';
   rotor.style.transform='perspective(1600px) rotateX('+pitch+'deg) rotateY('+yaw+'deg)';
 }
 function reset(){peel?.clear();yaw=360*Math.round(yaw/360);pitch=0;draw(true)}
 function build(){
   peel?.destroy();peel=null;drag=null;suppress=false;
   $("gesture").textContent=kind==="paper"?"轻点或上拖揭起 · 左右拖动旋转":"拖动旋转 360°";
   yaw=pitch=0;draw();reverse.replaceChildren();sides.replaceChildren();
   const mag=kind==='mag',sheet=kind==='paper',depth=mag?9:sheet?2:12;
   rotor.style.setProperty('--depth',depth+'px');
   viewer.dataset.variant=index;
   if(mag){
     rotor.style.setProperty('--cut','url("'+asset('magnets.webp')+'")');
     const plate=make('div','metal',reverse);
     make('i','disc',plate);if(index)make('i','disc second',plate);
   }else if(sheet){
     reverse.classList.remove('blank');
   }else{
     const backImage=new Image();backImage.src=asset('back.webp');backImage.alt='';reverse.append(backImage);
     reverse.append(book.querySelector('.rings').cloneNode(true));
   }
   if(mag){
     for(let n=1;n<depth;n++)make('div','rim',sides).style.transform='translateZ(-'+n+'px)';
   }else for(const edge of ['left','right','top','bottom'])make('div','wall '+edge,sides);
   $('older').textContent=sheet?'上一张':'上一枚';
   $('newer').textContent=sheet?'下一张':'下一枚';
 }
 $('halfturn').onclick=()=>{peel?.clear();yaw=180*(Math.round(yaw/180)+1);pitch=0;draw(true)};
 $('straight').onclick=reset;
 actions.addEventListener('click',()=>{if(viewer.open)reset()},true);
 lift.addEventListener('dragstart',e=>e.preventDefault());
 lift.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0||flip||e.target.closest('.corner'))return;
   suppress=false;
   if(peel)peel.start(e,Math.abs(yaw%360)<12||Math.abs(yaw%360)>348);
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,span:Math.max(190,lift.offsetWidth),moved:false};
 });
 lift.addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId||(e.type==='lostpointercapture'&&e.target!==lift))return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(!drag.moved&&Math.hypot(dx,dy)<5)return;
   if(!drag.moved){drag.moved=true;lift.setPointerCapture(e.pointerId);lift.classList.add('rotating')}
   if(peel&&peel.pull(dx,dy))return;
   yaw=drag.yaw+dx*290/drag.span;pitch=clamp(drag.pitch-dy*115/drag.span,-65,65);draw();
 });
 function release(e){
   if(!drag||drag.id!==e.pointerId||(e.type==='lostpointercapture'&&e.target!==lift))return;
   suppress=drag.moved;peel?.end();drag=null;lift.classList.remove('rotating');
   if(suppress){
     const target=180*Math.round(yaw/180);
     if(Math.abs(yaw-target)<10)yaw=target;
     if(Math.abs(pitch)<7)pitch=0;
     draw(true);
   }
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])lift.addEventListener(type,release);
 lift.addEventListener('click',e=>{
   if(suppress&&e.detail){e.preventDefault();e.stopImmediatePropagation();suppress=false}
 },true);
}

// Die lines are measured in the printed sheet's 400 x 520 reference coordinates.
function stickerBoard(tile,pic,variant,reverse,move){
 const cuts=[],W=330,H=441,scale=2.45;
 function cut(x,y,w,h,path){
   const p=new Path2D(path||'');if(!path)p.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,Math.PI*2);
   cuts.push({x,y,w,h,p});
 }
 function round(x,y,w,h,r=10){
   cut(x,y,w,h,'M'+(x+r)+' '+y+' h'+(w-2*r)+'q'+r+' 0 '+r+' '+r+'v'+(h-2*r)+'q0 '+r+' -'+r+' '+r+'h-'+(w-2*r)+'q-'+r+' 0 -'+r+' -'+r+'v-'+(h-2*r)+'q0 -'+r+' '+r+' -'+r+'Z')
 }
 if(variant<2){
   cut(51,155,172,199,'M102 352 Q78 342 94 309 L86 273 94 237 Q65 243 64 212 Q46 205 57 187 Q47 160 72 160 L88 189 101 194 Q89 148 139 158 Q186 146 177 193 L192 184 Q195 152 214 161 L221 195 211 214 Q205 241 170 235 L190 269 188 304 Q213 352 166 353Z');
   cut(241,101,113,139,'M242 236 L245 156 Q235 139 254 123 L256 104 268 102 272 124 Q294 93 318 122 L323 102 334 102 337 123 350 139 346 155 353 233 Q296 242 242 236Z');
   cut(57,361,186,101,'M58 417 Q67 397 95 401 L90 378 100 361 126 375 162 371 196 360 210 389 202 400 Q254 393 231 429 Q239 459 199 456 L85 461 Q57 463 58 417Z');
   cut(257,251,101,64,'M260 301 Q247 257 279 252 L306 256 Q321 246 337 261 L358 262 343 314 317 314 316 303 Q293 327 281 302Z');
   for(let i=0;i<4;i++)round(45+i*45,96-i,45,49,13);
   for(let i=0;i<3;i++){cut(215,250+i*45,31,40);cut(46+(i===1?9:0),243+[0,38,99][i],31,31)}
   for(let i=0;i<2;i++){round(305,328+i*53,53,54);round(255,322+i*67,44,63)}
 }else{
   cut(176,332,184,134,'M177 387 Q180 336 226 350 Q260 315 297 349 Q346 337 360 396 L345 425 351 463 296 465 288 435 282 464 247 465 240 434 232 466 189 467 189 424Z');
   cut(50,257,88,139,'M79 260 Q131 248 121 296 L135 334 126 346 Q150 392 107 394 Q75 392 76 365 L52 327 68 301Z');
   cut(220,146,138,105,'M221 189 L237 179 232 162 256 161 274 146 313 149 Q356 138 358 178 L337 190 339 214 320 227 328 249 248 250 242 229 227 213Z');
   cut(145,242,105,97,'M147 269 Q171 240 200 243 Q245 244 249 280 L244 326 206 339 151 331Z');
   cut(223,91,121,58,'M223 117 L242 113 231 93 283 102 327 91 317 109 343 120 333 148 281 137 226 149Z');
   round(93,109,119,83,22);round(267,255,76,74,25);
   for(let i=0;i<2;i++)round(42,111+71*i,42,61,18);
   for(let i=0;i<3;i++)cut(94+i*44,196,38,37);
   cut(52,405,132,66,'M51 467 L55 418 74 407 115 427 166 405 185 443 182 470 164 468 157 453 122 461 86 454 61 471Z');
 }
 const plane=()=>{const el=document.createElement('canvas');el.width=Math.round(W*scale);el.height=Math.round(H*scale);return el};
 const front=plane(),backing=plane(),base=plane(),liner=plane(),ctx=front.getContext('2d'),logo=new Image();
 tile.append(front);reverse.append(backing);
 let ready=false,gone=false,active=null,progress=0,dx=0,dy=0,raf=0,mode='',hit,anchor,scaleX,scaleY;
 const btn=$('restick'),hint=$('gesture');
 function map(c){c.setTransform(scale,0,0,scale,0,0);c.translate(W/2,H/2);c.rotate(.024);c.translate(-198.5,-254)}
 function prepare(){
   if(gone||!pic.naturalWidth)return;
   const b=base.getContext('2d');map(b);b.drawImage(pic,0,0,400,520);
   const g=liner.getContext('2d');map(g);
   const fall=variant<2,r=g.createRadialGradient(198,273,8,198,273,202);
   r.addColorStop(0,fall?'#ded5ec':'#ff90df');r.addColorStop(1,fall?'#4f498e':'#ffe1eb');
   g.fillStyle=[r,'#ffe1ed','#fcfbed',r][variant];g.fillRect(0,0,400,520);
   if(variant===2)for(let y=96;y<500;y+=10)for(let x=27+(y%20?0:14);x<380;x+=29){
     g.fillStyle=y%20?'#e9a1ad':'#dfc8be';g.beginPath();g.arc(x,y,1.75,0,Math.PI*2);g.fill()
   }
   g.drawImage(pic,0,0,pic.naturalWidth,pic.naturalHeight*89/520,0,0,400,89);
   const k=backing.getContext('2d');k.drawImage(liner,0,0);
   if(logo.naturalWidth)k.drawImage(logo,0,0,555,360,80*scale,193*scale,170*scale,110*scale);
   ready=true;paint();tile.classList.add('ready')
 }
 logo.onload=prepare;logo.src=asset('year.webp');pic.onload=prepare;if(pic.complete)prepare();
 function paint(){
   ctx.resetTransform();ctx.clearRect(0,0,front.width,front.height);ctx.drawImage(base,0,0);
   if(!active||!progress)return;
   const {x,y,w,h,p}=active,t=progress;
   map(ctx);
   const surface=el=>{ctx.save();ctx.translate(198.5,254);ctx.rotate(-.024);ctx.translate(-W/2,-H/2);ctx.drawImage(el,0,0,W,H);ctx.restore()};
   ctx.save();ctx.clip(p);surface(liner);ctx.fillStyle='rgba(255,251,236,.63)';ctx.fill(p);
   ctx.lineWidth=2;ctx.strokeStyle='#5a31563b';ctx.stroke(p);ctx.restore();
   const q=Math.min(t/.8,1),fold=y+h*(1-q),bend=Math.sin(Math.PI*t),lifted=Math.max(0,(t-.55)/.45);
   function pose(){
     ctx.translate(dx*lifted,dy*lifted);
     ctx.translate(x+w/2,y+h/2);ctx.rotate(-.083*t);ctx.scale(1+.055*t,1+.055*t);ctx.translate(-x-w/2,-y-h/2)
   }
   function piece(){
     ctx.save();pose();
     ctx.shadowColor='rgba(55,22,63,.45)';ctx.shadowOffsetY=(2+9*t)*scale;ctx.shadowOffsetX=3*t*scale;ctx.shadowBlur=(3+6*t)*scale;
     ctx.fillStyle='#fffdfa';ctx.fill(p);ctx.shadowColor='transparent';
     ctx.lineWidth=4;ctx.lineJoin='round';ctx.strokeStyle='#fffaf1';ctx.stroke(p);
     ctx.clip(p);surface(base);
     let grad=ctx.createLinearGradient(0,fold-15,0,fold+26);
     grad.addColorStop(0,'#ffffff00');grad.addColorStop(.36,'rgba(65,29,66,'+.32*bend+')');grad.addColorStop(.6,'rgba(255,255,255,'+.56*bend+')');grad.addColorStop(1,'#ffffff00');ctx.fillStyle=grad;ctx.fill(p);ctx.restore()
   }
   if(t>=.8)piece();
   else{
     const unfold=clamp((q-.55)/.45,0,1);ctx.save();ctx.beginPath();ctx.rect(-100,-100,650,fold+100);ctx.clip();piece();ctx.restore();
     if(unfold>0){ctx.save();ctx.globalAlpha=unfold;piece();ctx.restore()}ctx.save();ctx.globalAlpha=1-unfold;pose();ctx.translate(0,fold);ctx.transform(1,0,.16,-1,0,0);ctx.translate(0,-fold);
     ctx.beginPath();ctx.rect(-80,fold,650,600);ctx.clip();
     ctx.shadowColor='#41133c77';ctx.shadowBlur=12;ctx.shadowOffsetY=-7;
     const grad=ctx.createLinearGradient(0,fold,0,fold+Math.max(16,h*q));
     grad.addColorStop(0,'#bc9c98');grad.addColorStop(.12,'#fffef2');grad.addColorStop(.4,'#fbeedc');grad.addColorStop(1,'#fffdf2');
     ctx.fillStyle=grad;ctx.fill(p);ctx.restore()
   }
 }
 function clear(){cancelAnimationFrame(raf);active=null;progress=0;btn.hidden=true;hint.textContent='轻点或上拖揭起 · 左右拖动旋转';if(ready)paint()}
 function animate(to){
   cancelAnimationFrame(raf);const from=progress,start=performance.now();
   function frame(now){
     const f=reduce.matches?1:clamp((now-start)/(480*Math.abs(to-from)+90),0,1);
     progress=from+(to-from)*f*f*(3-2*f);paint();
     if(f<1)raf=requestAnimationFrame(frame);else if(!to)clear();else{btn.hidden=false;hint.textContent='拖动图案移动 · 点击贴回'}
   }raf=requestAnimationFrame(frame)
 }
 btn.onclick=()=>animate(0);
 function point(e){
   const r=tile.getBoundingClientRect();scaleX=W/r.width;scaleY=H/r.height;
   const x=(e.clientX-r.left)*scaleX-W/2,y=(e.clientY-r.top)*scaleY-H/2;
   return [198.5+x+y*.024,254+y-x*.024]
 }
 function locate(e){
   if(!ready)return;
   const [x,y]=point(e);ctx.save();ctx.resetTransform();const c=cuts.find(c=>ctx.isPointInPath(c.p,x,y));ctx.restore();return c
 }
 function select(c){
   cancelAnimationFrame(raf);active=c;progress=0;dx=c.x>205?-14:13;dy=c.y<118?17:-18
 }
 return {
   start(e,flat){
     mode='';hit=flat?locate(e):null;
     if(flat&&active&&progress===1){
       const [x,y]=point(e),a=active;
       if(x>a.x+dx-6&&x<a.x+dx+a.w+6&&y>a.y+dy-6&&y<a.y+dy+a.h+6){mode='carry';anchor=[dx,dy]}
     }
   },
   pull(x,y){
     if(!mode){mode=hit&&y<0&&Math.abs(y)>Math.abs(x)?'peel':'rotate';if(mode==='peel')select(hit)}
     if(mode==='rotate')return false;
     if(mode==='peel')progress=clamp(-y*scaleY/Math.max(45,active.h*.72),0,.77);
     if(mode==='carry'){
       const a=active;dx=clamp(anchor[0]+x*scaleX,37-a.x,357-a.x-a.w);dy=clamp(anchor[1]+y*scaleY,43-a.y,464-a.y-a.h)
     }
     paint();return true
   },
   end(){if(mode==='peel')animate(progress>.16?1:0);mode=''},
   tap(e){
     if(active){animate(0);return}
     const c=e.detail?locate(e):cuts[0];if(c){select(c);animate(1)}else move(1)
   },
   destroy(){gone=true;cancelAnimationFrame(raf);btn.hidden=true;pic.onload=null;logo.onload=null},
   clear
 }
}
