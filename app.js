'use strict';
const asset=path=>path;
function idle(task){
 if(window.requestIdleCallback)return requestIdleCallback(task,{timeout:950});
 return setTimeout(task,75)
}
function onceNear(el,task,margin='420px'){
 if(!window.IntersectionObserver){task();return}
 const observer=new IntersectionObserver(entries=>{
  if(entries.some(e=>e.isIntersecting)){observer.disconnect();task()}
 },{rootMargin:margin});
 observer.observe(el)
}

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
 const current=wrap(Math.round(value)),dw=dial.clientWidth,dh=dial.clientHeight;
 dialButtons.forEach((el,i)=>{
  const d=offset(i,value),a=Math.PI*d/10,dist=Math.abs(d);
  const far=dist>=radius;
  const x=flat?d*step:-dw*.42*Math.cos(a),y=flat?0:dh*.42*Math.sin(a);
  el.style.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0) '+(flat?'translate(-50%,-50%)':'translate(calc(-16px - var(--diam) / 2),-50%)');
  el.style.opacity=clamp((radius-dist)/.8,0,1);
  el.classList.toggle('distant',far);
  el.classList.toggle('centered',i===current);
  if(el.tabIndex!==(far?-1:0))el.tabIndex=far?-1:0;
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
 const duration=210+Math.min(3,Math.abs(delta))*70,begin=performance.now();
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
let lastArt=-1,homeVisible=true;
function coverArt(m){
 if(m===lastArt)return;
 lastArt=m;
 const stale=$('cutout').querySelectorAll('.leaving');stale.forEach(el=>el.remove());
 const [l,t,r,b]=bounds[m],wide=r-l,high=b-t,ratio=1.1;
 const fact=Math.min(.945/wide,.965*ratio/high)*(m===0?.895:1);
 const el=make('div','sheet-art');
 const tilt=[-6,4,-4,4,-6,-5,4,5,-5,5,-4,6][m];
 const x=.5-(l+r)*fact/2,y=(m===0?.555:.50)-(t+b)*fact/(2*ratio);
 const sky=$('home').querySelector('.sky');
 if(!reduce.matches&&sky.dataset.month&&sky.dataset.month!==String(m)&&homeVisible){
   const previous=make('div','previousSky',sky);previous.style.background=palette[+sky.dataset.month][1];
   const fading=previous.animate([{opacity:1},{opacity:0}],{duration:370,easing:'ease-out'});
   fading.onfinish=()=>previous.remove()
 }
 sky.dataset.month=m;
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
 if(document.documentElement.dataset.palette!==String(m)){
   document.documentElement.dataset.palette=m;
   document.documentElement.style.cssText='--bg:'+bg+';--blue:'+blue+';--disc:'+disc;
 }
 $('counter').textContent=pad(m+1);$('edition').textContent=months[m]+' · '+themes[m];
 if(homeVisible&&!$('giftbox').open&&!$('inspect').open&&!$('closeup').open){coverArt(m);setDial(m)}
 else{stopMotion();angleIndex=m}
}
function choose(m){
 if(flip||(!verso&&!onCover&&!back&&m===month))return;
 verso=false;back=false;onCover=false;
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
 const ph=editionSize==='A4'?3508:2480,top=onCover&&el.classList.contains('indexMonth')?.016:142/ph,cover=el.classList.contains('indexMonth'),pad=cover?Math.max(0,142/ph-.016):top;
 const sx=(1-pad/.904)*(editionSize==="8in"?1684/1800:1),sy=(.904-pad)/(cover?.957:[.9027,.902,.9013,.9015,.8985,.9023,.9015,.9008,.8975,.9008,.8988,.9008][month]);
 Object.assign(el.style,{left:percent((1-sx)/2+x*sx),top:percent(editionSize==="8in"?(10+2480*(pad+y*sy)*2160/2242)/2400:pad+y*sy),width:percent(w*sx),height:percent(h*sy*(editionSize==="8in"?2480*2160/2242/2400:1))});
}
const tales=["元旦子时，第一盏岁灯照亮冰河，灯影里化生出双灯嬷嬷。她性子沉稳寡言，却总抢在岁首第一个把红灯笼举过头顶，替人间试亮新年的路。","除夕爆竹震落窗花，四色纸屑聚成四个爱热闹的迎春嬷嬷。她们生来爱串门、爱手拉手，谁家饺子下锅，她们就往谁家门槛上撒一把彩福。","春雷滚过枯枝时，她是从惊雷与花蕊里一起醒来的。性子机灵又带点急，听见土里虫儿翻身，就急着把蝶翼般的花冠抖开，催万物别赖床。","细雨打湿柳梢与青烟，她由一缕思念化生。性子安静柔和，不爱说话，只在清明时节替人添一炷香、看一眼远山，把想念化成轻烟托给风。","立夏清早，第一片新荷悄悄舒展，叶心的露珠里坐着莲花嬷嬷。她性子慢，谁急着催花开，她就递去一片荷叶，邀他坐在池边听一会儿蛙声。","艾叶与龙舟鼓声交汇时，六名剪影健儿从江浪里跃出。个个脾气豪爽、争强好胜，闻见艾草香就跳上龙舟，喊着号子把五毒邪气一路赶出水面。","小暑暑气蒸腾，泥塘里长成的白藕化成了三姐妹。她们憨厚实诚、力气不小，偏又心细，总把脆藕切成片，给热得没胃口的人家送一口清甜。","七夕夜双燕衔花掠过天河，落下的花粉与相思凝成双生嬷嬷。她们浪漫又爱笑，最爱看有情人牵手，便拿花枝与心结替人把红线系牢。","中秋夜月华最盛，两只玉兔从月宫跃入人间剪纸，化作一对神情肃穆的双生嬷嬷，合力将黄月托上中天。她们性子清冷又执拗，不爱嬉闹，只安安静静守着圆月与兔影，替人间把团圆看牢。","重阳这天，登高的脚步声惊醒了南瓜里的秋收嬷嬷。她挎着一篮红柿子追上山，见人就分，却把最甜的那几个留给了山下的老人。","立冬初雪落下的瞬间，寒气凝出冰晶雪花，与人间灶火的余温相拥，化生出这位通体冰蓝却胸藏暖意的嬷嬷神。她性子外冷内热、安静心细，总是把雪花举过头顶，却把一整个冬天的暖意悄悄揣在怀里。","冬至夜最长、寒气最重，霜雪落在腊梅枝头时，枝影与一缕暖意相融，生出了这位蓝白渐变的梅雪嬷嬷。她性子外冷内暖、安然知足，闭着眼笑迎风雪，左右梅枝一展，就把冬至的饺香与春讯悄悄递向人间。"];
function other(m){if(m===12)return asset('A4/13-rear.webp');return asset(editionSize+'/'+(m===-1?'00-inside':m===12?'13-rear':pad(m+1)+'-back')+'.webp')}
function page(m,interactive=true){
 const p=make('div','page');const img=make('img','',p);

 if(m===-1||m===12){p.classList.add('cover25');img.classList.add('coverPrint25')}
 if(m===12){img.src=other(12);img.alt='桃霞团花封底';return p}
 if(m===-1){
  img.alt=interactive?'嬷嬷神序历 · 2027 桃霞封面与全年索引':'';
  img.src=asset(editionSize+'/00-cover.webp');if(editionSize==='8in'){img.alt='8寸桃霞封面';return p}
  if(interactive){
   const overlay=make('div','hotzone',p);
   months.forEach((name,i)=>{
    const b=make('button','hot indexMonth',overlay);
    rect(b,[(724+(i%4-1.5)*327-151)/1447,(980+Math.floor(i/4)*312)/2048,302/1447,284/2048]);
    b.setAttribute('aria-label','翻至'+name); b.onclick=()=>{
     if($('closeup').open){largeGoto(i);return}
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
$('sizeSwitch').onclick=()=>{if(flip)return;editionSize=editionSize==='A4'?'8in':'A4';showPage();warm()};
function showPage(){
 Array.from($('monthJump').children).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===currentSheet())));
 document.body.classList.toggle('eight',editionSize==='8in');
 $('sizeSwitch').textContent=editionSize==='A4'?'切换 8寸':'切换 A4';
 const rev=document.querySelector('#reverse img');if(rev&&$('inspect').dataset.kind==='book')rev.src=other(12);
 $('poster').replaceChildren(page(onCover?-1:back?12:month));
 document.querySelector('.tip').textContent='拖动右下角翻页 · 点击月份直达'+(!verso&&!back&&!onCover?' · 点击日期查看节令':'');
 $('position').textContent=back?'封底 · 团花':onCover?(editionSize==='8in'?'8寸':editionSize)+(verso?' · 内侧':' · 封面'):months[month]+' · '+themes[month]+(verso?' · 背面':'');
 $('previous').disabled=$('prevCorner').disabled=onCover;
 $('next').disabled=$('nextCorner').disabled=back;
}
const warmed=new Map();
let warmId=0;
function warm(){
 const id=++warmId;
 idle(()=>{
   if(warmId!==id||flip||document.hidden)return;
   const keep=new Set();
   for(const n of [month,month-1,month+1]){
     if(n<0||n>11)continue;
     if(homeVisible)keep.add(artUrl(n));
     keep.add(pageUrl(n));
   }
   for(const key of warmed.keys())if(!keep.has(key))warmed.delete(key);
   for(const src of keep)if(!warmed.has(src)){
     const img=new Image();img.decoding='async';img.fetchPriority='low';img.src=src;warmed.set(src,img);
     if(img.decode)img.decode().catch(()=>{})
   }
 })
}
let queuedFlip=null;
const currentSheet=()=>onCover?-1:back?12:month;
months.forEach((name,i)=>{
 const b=make('button','',$('monthJump'));b.textContent=name;
 b.onclick=()=>{if(i===currentSheet())return;
 if(beginFlip(i>currentSheet()?1:-1,i))finishFlip()}
});
function beginFlip(dir,target=(onCover?-1:back?12:month)+dir){
 if(flip){if(flip.ending)queuedFlip={dir,target:arguments.length>1?target:undefined};return false}
 if(target===currentSheet()||target< -1||target>12)return false;
 const book=$('booklet'),p=$('poster'),{width:w,height:h}=book.getBoundingClientRect();
 const curl=make('div','curl',book);curl.setAttribute('aria-hidden','true');
 const top=p.firstElementChild,print=top.firstElementChild;
 top.querySelector('.hotzone')?.remove();
 const under=page(target,false);
 curl.append(top);p.replaceChildren(under);
 const underShadow=make('div','cast',make('div','shadowArea',curl));
 const fold=make('div','fold',curl);
 const ghost=print.cloneNode(false);fold.append(ghost);
 const sheen=make('div','sheen',fold);
 book.classList.add('turning');
 flip={dir,target,w,h,curl,top,fold,sheen,underShadow,progress:0,ending:false,angle:.68,frame:0};
 drawFlip(0);return true;
}
function drawFlip(t){
 const f=flip;if(!f)return;
 f.progress=t;
 const {dir,w,h,top,fold,sheen,underShadow}=f;
 const a=f.angle*(1-.87*t*t),nx=dir*Math.cos(a),ny=Math.sin(a);
 const split=(dir>0?nx*w:0)+h*ny-t*(w*Math.abs(nx)+h*ny);
 const points=[[0,0],[w,0],[w,h],[0,h]],flat=[],lift=[];
 const dot=([x,y])=>x*nx+y*ny-split;
 points.forEach((p,i)=>{
   const b=points[(i+1)%4],u=dot(p),v=dot(b);
   if(u<=0)flat.push(p);if(u>=0)lift.push(p);
   if(u*v<0){const q=u/(u-v),pt=[p[0]+(b[0]-p[0])*q,p[1]+(b[1]-p[1])*q];flat.push(pt);lift.push(pt)}
 });
 const polygon=pts=>pts.length<3?'inset(100%)':'polygon('+pts.map(([x,y])=>(100*x/w).toFixed(3)+'% '+(100*y/h).toFixed(3)+'%').join(',')+')';
 top.style.clipPath=polygon(flat);
 fold.style.clipPath=polygon(lift);
 // The back mirrors the lifted area across the moving crease.
 fold.style.transform='matrix(' +[1-2*nx*nx,-2*nx*ny,-2*nx*ny,1-2*ny*ny,2*split*nx,2*split*ny].join(',')+')';
 const matrix='matrix('+[nx,ny,-ny,nx,nx*split,ny*split].join(',')+')';
 sheen.style.transform=underShadow.style.transform=matrix;
 underShadow.style.opacity=String(Math.min(1,25*t,9*(1-t)));
 fold.style.opacity=String(clamp((1-t)*6,0,1))
}
function finishFlip(commit=true){
 if(!flip||flip.ending)return;
 const f=flip,from=f.progress,to=commit?1:0;
 f.ending=true;
 const duration=reduce.matches?0:(commit?540:300)*Math.max(.32,Math.abs(to-from)),start=performance.now();
 const deadline=setTimeout(()=>step(start+duration+1),duration+85);
 function step(now){
  if(f!==flip)return;
  const q=duration?clamp((now-start)/duration,0,1):1;
  drawFlip(from+(to-from)*(q*q*(3-2*q)));
  if(q<1)requestAnimationFrame(step);
  else{
   clearTimeout(deadline);cancelAnimationFrame(f.frame);f.curl.remove();$('booklet').classList.remove('turning');flip=null;
   if(commit){verso=false;onCover=f.target===-1;back=f.target===12;month=clamp(f.target,0,11);theme(month);warm()}
   showPage();
   if(queuedFlip){const p=queuedFlip;queuedFlip=null;if(beginFlip(p.dir,p.target))finishFlip()}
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
   f.progress=clamp((dx*Math.cos(a)+dy*Math.sin(a)+14)/dist,.005,.88);
   if(!f.frame)f.frame=requestAnimationFrame(()=>{f.frame=0;if(f===flip&&!f.ending)drawFlip(f.progress)});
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

let startPage,ignoreUntil=0;
const paperHost=$('poster');
paperHost.onpointerdown=e=>{if(e.isPrimary&&!flip)startPage=[e.clientX,e.clientY,e.pointerId]};
paperHost.onpointercancel=()=>startPage=null;
window.addEventListener('pointerup',e=>{
 if(!startPage||startPage[2]!==e.pointerId)return;
 const dx=e.clientX-startPage[0],dy=e.clientY-startPage[1];startPage=null;
 if(Math.abs(dy)>32&&Math.abs(dy)>Math.abs(dx)){ignoreUntil=performance.now()+350;turn(dy>0?1:-1)}
},true);
paperHost.addEventListener('click',e=>{
 if(flip||performance.now()<ignoreUntil){e.stopPropagation();return}
 if(!e.target.closest('button'))turn(back?-1:1)
},true);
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
 const w=Math.min(pan.clientWidth,(pan.clientHeight-14)*(editionSize==='8in'?.75:.70643));
 $('largePage').style.width=Math.round(w*zoomLevel)+'px';
 pan.scrollLeft=fracX*pan.scrollWidth-pan.clientWidth/2;
 pan.scrollTop=fracY*pan.scrollHeight-pan.clientHeight/2;
}
$('zoom').onclick=()=>{
 if(flip)return;
 $('closeup').showModal();largeGoto(currentSheet());
 zoom(1);$('pan').scrollTop=0;$('pan').scrollLeft=0;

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
const loadTile=tile=>{
 const key=tile.dataset.key;
 if(!key)return;
 delete tile.dataset.key;
 const [front,reverse]=tile.querySelectorAll('img');
 front.src=asset('A4/'+key+'-front.webp');
 reverse.src=asset('A4/'+key+'-back.webp')
};
const observeTile=window.IntersectionObserver?new IntersectionObserver(entries=>{
 for(const entry of entries)if(entry.isIntersecting){
  loadTile(entry.target);observeTile.unobserve(entry.target)
 }
},{rootMargin:'580px 420px'}):null;
months.forEach((name,i)=>{
 const tile=make('button','tile',rail),pic=make('div','page',tile);
 const img=make('img','',pic);img.decoding='async';img.alt='';
 make('span','',tile).innerHTML=name+'<em>'+themes[i]+'</em>';
 const reverseImg=make('img','cardRear',pic);reverseImg.alt='';reverseImg.decoding='async';
 tile.dataset.key=pad(i+1);if(observeTile)observeTile.observe(tile);else loadTile(tile);
 tile.setAttribute('aria-pressed','false');tile.setAttribute('aria-label',name+' · '+themes[i]+'，查看背面');
 tile.onclick=()=>{if(!cancelClick){
 loadTile(tile);const shown=tile.classList.toggle('showRear');tile.setAttribute('aria-pressed',String(shown));
 tile.setAttribute('aria-label',name+' · '+themes[i]+(shown?'，返回正面':'，查看背面'))}};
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
document.addEventListener('click',e=>{if($('navigation').classList.contains('open')&&!e.target.closest('#hamburger'))closeMenu()});
const links=[...$('navigation').querySelectorAll('a')];
let lastSection=-1;function navState(){
 let active=0;links.forEach((l,i)=>{if($(l.hash.slice(1)).getBoundingClientRect().top<innerHeight*.34)active=i});
 if(scrollY+innerHeight>document.documentElement.scrollHeight-5)active=3;
 if(lastSection===active)return active;lastSection=active;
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
 if($('closeup').open){e.preventDefault();largeGoto(currentSheet()+dir);return}
 const area=navState();
 if(area===0)choose((month+dir+12)%12);
 if(area===1)turn(dir);
 if(area===2)group(dir);
});
const full=$('fullscreen');
function fullChange(){
 const isFull=!!document.fullscreenElement||document.body.classList.contains('focus');document.body.classList.toggle('immersive',isFull);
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
theme(0);showPage();navState();
function syncHome(){
 if(!homeVisible||$('inspect').open||$('closeup').open)return;
 coverArt(month);setDial(month)
}
if('IntersectionObserver' in window)new IntersectionObserver(entries=>{
 homeVisible=entries[0].isIntersecting;if(homeVisible)syncHome()
},{rootMargin:'130px'}).observe($('home'));
for(const id of ['giftbox','closeup'])$(id).addEventListener('close',syncHome);
onceNear($('reader'),warm);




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
 let readyGift=null;
 const decode=img=>{
   if(img.dataset.file){img.src=asset(img.dataset.file);delete img.dataset.file}
   else if(img.complete&&!img.naturalWidth&&img.hasAttribute('src'))img.src=img.getAttribute('src')
   if(img.decode)return img.decode().catch(err=>{if(!img.naturalWidth)throw err});
   if(img.naturalWidth)return Promise.resolve();
   return new Promise((res,rej)=>{img.onload=res;img.onerror=rej})
 };
 function prepareGift(){
   if(readyGift)return readyGift;
   readyGift=Promise.all(pictures.map(decode)).then(async()=>{
     for(const i of [1,2]){
       const slot=picks.querySelectorAll('button')[i],img=slot.querySelector('img');
       if(slot.querySelector('canvas'))continue;
       await new Promise(ok=>setTimeout(ok,8));
       const art=stickerBoard(null,img,i===1?0:2,null,null,true);
       slot.append(art);img.style.visibility='hidden'
     }
   }).catch(err=>{readyGift=null;throw err});
   return readyGift
 }
 function preview(){prepareGift().catch(()=>{})}
 $('unwrap').addEventListener('pointerenter',preview,{once:true});
 $('unwrap').addEventListener('focus',preview,{once:true});
 setTimeout(()=>{if(homeVisible&&!document.hidden&&!flip)idle(preview)},1100);
 function toggleLid(){
   if(stage.getAttribute('aria-busy')==='true')return;
   if(stage.classList.contains('unboxed')){show(false);return}
   const ticket=++serial;
   stage.setAttribute('aria-busy','true');
   toggle.textContent='准备中…';
   prepareGift().then(()=>{let done=false;
     const present=()=>{
     if(done)return;done=true;
     if(ticket!==serial||!modal.open)return;
     stage.removeAttribute('aria-busy');show(true);
     };
     requestAnimationFrame(()=>requestAnimationFrame(present));setTimeout(present,95)
   }).catch(()=>{
     if(ticket===serial){stage.removeAttribute('aria-busy');toggle.textContent='重新加载'}
   })
 }
 $('unwrap').onclick=()=>{modal.showModal();show(false);toggleLid()};
 toggle.onclick=toggleLid;
 stage.onclick=e=>{if(!e.target.closest('.picks')&&!stage.classList.contains('unboxed'))toggleLid()};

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
   $('itemnum').textContent=(paper?titles[index]+'　':'透明亚克力冰箱贴　')+(index+1)+' / '+count;
   const tile=document.createElement('button');
   tile.className=paper?'sheetView':'magView mag'+index;
   tile.setAttribute('aria-label',paper?'轻点或上拖揭起图案，左右拖动旋转':'点击切换冰箱贴');
   const pic=new Image();pic.alt=paper?titles[index]:$('itemname').textContent;
   pic.src=asset((paper?sheets[index]:'clear'+index)+'.webp');
   tile.append(pic);pic.draggable=false;tile.onclick=e=>{if(!paper)return move(1);if(!peel)return;peel.tap(e)};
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
   if(face.firstChild)clearViewer();
   origin=document.querySelectorAll('.picks button')[i];if(!origin.offsetWidth)origin=$('giftread');
   kind=(i===0||i===5)?'book':i<=2?'paper':'mag';index=i===2?2:i===4?1:0;
   viewer.dataset.kind=kind;
   if(i===0||i===5){
     editionSize=i?'8in':'A4';verso=false;$('itemname').textContent=(editionSize==='8in'?'8寸':editionSize)+' · 嬷嬷神序历';
     back=false;onCover=true;showPage();
     face.replaceChildren(book);build();lift.after(actions);actions.after($('monthJump'));
   }else display();
   viewer.showModal();fly();
 };
 function put(){
   const a=fly(true);if(a)a.onfinish=()=>viewer.close();else viewer.close();
 }
 viewer.onclose=()=>{if(!viewer.open)clearViewer()};
 function clearViewer(){
   if(kind==='book'){document.querySelector('.read-tools').before(book);document.querySelector('.tip').before(actions,$('monthJump'))}
   peel?.destroy();peel=null;face.replaceChildren();sides.replaceChildren();reverse.replaceChildren();rotor.style.removeProperty('--cut');
 };
 viewer.onclick=e=>{if(e.target===viewer)put()};
 viewer.onkeydown=e=>{
   e.stopPropagation();
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowRight'?1:-1)}
 };
 $('putback').onclick=put;
 $('older').onclick=()=>move(-1);$('newer').onclick=()=>move(1);
 $('tofront').onclick=()=>{reset();if((!onCover||verso)&&beginFlip(-1,-1))finishFlip(true)};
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
   const mag=kind==='mag',sheet=kind==='paper',depth=mag?21:sheet?2:12;
   rotor.style.setProperty('--depth',depth+'px');
   viewer.dataset.variant=index;
   if(mag){
     yaw=-18;pitch=7;draw();
     rotor.style.setProperty('--cut','url("'+asset('clear'+index+'.webp')+'")');
     const plate=make('div','metal',reverse);
     make('i','disc',plate);if(index)make('i','disc second',plate);
   }else if(sheet){
     reverse.classList.remove('blank');
   }else{
     const backImage=new Image();backImage.src=other(12);backImage.alt='';reverse.append(backImage);
     reverse.append(book.querySelector('.rings').cloneNode(true));
   }
   if(mag){
     for(let n=1;n<depth;n+=2)make('div','rim',sides).style.transform='translateZ(-'+n+'px)';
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
   if(kind==="book"&&!drag.moved&&Math.abs(dy)>Math.abs(dx))return;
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
function stickerBoard(tile,pic,variant,reverse,move,thumbnail=false){
 const cuts=[],W=330,H=441,scale=thumbnail?1.20:2.45;
 function cut(x,y,w,h,path){
   const p=new Path2D(path||'');if(!path)p.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,Math.PI*2);
   cuts.push({x,y,w,h,p});
 }
 for(const row of contours[variant])cut(...row);
 const plane=()=>{const el=document.createElement('canvas');el.width=Math.round(W*scale);el.height=Math.round(H*scale);return el};
 const front=thumbnail?null:plane(),backing=thumbnail?null:plane(),base=plane(),liner=plane(),ctx=front?.getContext('2d'),logo=new Image();
 if(!thumbnail){tile.append(front);reverse.append(backing)}
 let peelDeadline=0,painting=0,ready=false,gone=false,active=null,progress=0,dx=0,dy=0,raf=0,mode='',hit,anchor,scaleX,scaleY;
 const btn=$('restick'),hint=$('gesture');
 let liftedSprite=null;
 function sprite(c){
   const {x,y,w,h,p}=c,margin=22;
   const left=x-margin,top=y-margin;
   const cv=document.createElement('canvas');
   cv.width=Math.ceil((w+2*margin)*scale);cv.height=Math.ceil((h+2*margin)*scale);
   const g=cv.getContext('2d');g.setTransform(scale,0,0,scale,-left*scale,-top*scale);
   g.lineJoin='round';g.lineWidth=variant===0?4.8:4.2;g.fillStyle='#fffdfa';g.strokeStyle='#fffaf1';
   g.fill(p);g.stroke(p);g.clip(p);g.drawImage(pic,0,0,400,520);
   return {cv,left,top}
 }
 function map(c){c.setTransform(scale,0,0,scale,0,0);c.translate(W/2,H/2);c.rotate(.024);c.translate(-198.5,-254)}
 function prepare(){
   if(gone||ready||!pic.naturalWidth)return;
   const b=base.getContext('2d');map(b);
   const g=liner.getContext('2d');g.setTransform(scale,0,0,scale,0,0);
   const fall=variant<2,r=g.createRadialGradient(W/2,245,8,W/2,245,202);
   r.addColorStop(0,fall?'#ded5ec':'#ff90df');r.addColorStop(1,fall?'#4f498e':'#ffe1eb');
   g.fillStyle=[r,'#ffe1ed','#fcfbed',r][variant];g.fillRect(0,0,W,H);
   if(variant===2){
     for(let row=0;row<38;row++)for(let col=0;col<11;col++){
       g.fillStyle=row%2?'#e8a1b1':'#dfc4bf';g.beginPath();
       g.arc(W/2+(col-5)*29,66+row*10,1.65,0,2*Math.PI);g.fill()
     }
   }
   // Align the photographed header independently of the level dot grid.
   g.save();g.beginPath();g.rect(0,0,W,56);g.clip();map(g);
   g.drawImage(pic,0,0,400,520);g.restore();
   {
     b.save();b.resetTransform();b.drawImage(liner,0,0);b.restore();
     const all=new Path2D();for(const cut of cuts)all.addPath(cut.p);
     b.save();b.lineJoin='round';b.shadowColor='rgba(95,38,79,.32)';b.shadowOffsetY=2;b.shadowBlur=3;
     b.strokeStyle='#fff';b.lineWidth=variant===0?4.8:4.2;b.stroke(all);b.shadowColor='transparent';
     b.clip(all);b.drawImage(pic,0,0,400,520);b.restore()
   }
   if(thumbnail)return;
   const k=backing.getContext('2d');k.drawImage(liner,0,0);
   if(logo.naturalWidth){
     const lw=170,lh=110;
     k.drawImage(logo,0,0,555,360,(W-lw)*scale/2,(H+56-lh)*scale/2,lw*scale,lh*scale)
   }
   ready=true;paint();tile.classList.add('ready')
 }
 if(thumbnail){prepare();return base}
 function logoReady(){
   if(gone||!logo.naturalWidth||!ready)return;
   const k=backing.getContext('2d');k.drawImage(liner,0,0);
   k.drawImage(logo,0,0,555,360,80*scale,193.5*scale,170*scale,110*scale)
 }
 logo.onload=logoReady;logo.src=asset('year.webp');pic.onload=prepare;if(pic.complete)prepare();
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
     const {cv,left,top}=liftedSprite;
     ctx.drawImage(cv,left,top,cv.width/scale,cv.height/scale);
     ctx.shadowColor='transparent';
     if(t>=.8){ctx.restore();return}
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
 function clear(){clearTimeout(peelDeadline);cancelAnimationFrame(raf);active=null;liftedSprite=null;progress=0;btn.hidden=true;hint.textContent='轻点或上拖揭起 · 左右拖动旋转';if(ready)paint()}
 function animate(to){
   clearTimeout(peelDeadline);cancelAnimationFrame(raf);const from=progress,start=performance.now();
   const duration=reduce.matches?0:410*Math.abs(to-from)+80;
   peelDeadline=setTimeout(()=>{cancelAnimationFrame(raf);frame(start+duration+1)},duration+80);
   function frame(now){
     const f=duration?clamp((now-start)/duration,0,1):1;
     if(f===1)clearTimeout(peelDeadline);
     progress=from+(to-from)*f*f*(3-2*f);paint();
     if(f<1)raf=requestAnimationFrame(frame);else if(!to)clear();else{btn.hidden=false;hint.textContent='拖动图案移动 · 点击贴回'}
   }raf=requestAnimationFrame(frame)
 }
 btn.onclick=()=>animate(0);
 function point(e){
   const r=tile.getBoundingClientRect();scaleX=W/r.width;scaleY=H/r.height;
   const x=(e.clientX-r.left)*scaleX-W/2,y=(e.clientY-r.top)*scaleY-H/2;
   const c=Math.cos(.024),s=Math.sin(.024);return [198.5+x*c+y*s,254+y*c-x*s]
 }
 function locate(e){
   if(!ready)return;
   const [x,y]=point(e);ctx.save();ctx.resetTransform();ctx.lineWidth=Math.min(4,Math.max(2,2*scaleX));ctx.lineJoin='round';const c=cuts.find(c=>ctx.isPointInPath(c.p,x,y))||cuts.find(c=>ctx.isPointInStroke(c.p,x,y));ctx.restore();return c
 }
 function select(c){
   clearTimeout(peelDeadline);cancelAnimationFrame(raf);active=c;liftedSprite=sprite(c);progress=0;dx=c.x>205?-14:13;dy=c.y<118?17:-18
 }
 return {
   start(e,flat){
     mode='';hit=flat?locate(e):null;
     if(flat&&active&&progress===1){
       const [x,y]=point(e),a=active;
       const cx=a.x+a.w/2,cy=a.y+a.h/2,X=(x-dx-cx)/1.055,Y=(y-dy-cy)/1.055;
       const matrix=new DOMMatrix().translate(cx,cy).rotate(.083*180/Math.PI),pt=matrix.transformPoint({x:X,y:Y});
       ctx.save();ctx.resetTransform();const inside=ctx.isPointInPath(a.p,pt.x,pt.y);ctx.restore();
       if(inside){mode='carry';anchor=[dx,dy]}
     }
   },
   pull(x,y){
     if(!mode){mode=hit&&y<0&&Math.abs(y)>Math.abs(x)?'peel':'rotate';if(mode==='peel')select(hit)}
     if(mode==='rotate')return false;
     if(mode==='peel')progress=clamp(-y*scaleY/Math.max(45,active.h*.72),0,.77);
     if(mode==='carry'){
       const a=active;dx=clamp(anchor[0]+x*scaleX,37-a.x,357-a.x-a.w);dy=clamp(anchor[1]+y*scaleY,43-a.y,464-a.y-a.h)
     }
     if(!painting)painting=requestAnimationFrame(()=>{painting=0;if(!gone)paint()});return true
   },
   end(){if(mode==='peel')animate(progress>.16?1:0);mode=''},
   tap(e){
     if(active){animate(0);return}
     const c=e.detail?locate(e):cuts[0];if(c){select(c);animate(1)}
   },
   destroy(){gone=true;clearTimeout(peelDeadline);cancelAnimationFrame(raf);cancelAnimationFrame(painting);btn.onclick=null;btn.hidden=true;pic.onload=null;logo.onload=null},
   clear
 }
}

function largeGoto(m){
 if(m< -1||m>12)return;
 const change=m-currentSheet();
 onCover=m===-1;back=m===12;month=clamp(m,0,11);verso=false;
 showPage();theme(month);warm();
 $('largePage').replaceChildren(page(m));
 $('largePrev').disabled=onCover;$('largeNext').disabled=back;
 [...$('largeMonths').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===m)));
 zoom(zoomLevel);$('pan').scrollTop=0;
 if(change&&!reduce.matches)$('largePage').animate([{opacity:.2,transform:'translateX('+Math.sign(change)*25+'px)'},{opacity:1,transform:'none'}],{duration:300})
}
months.forEach((name,i)=>{const b=make('button','',$('largeMonths'));b.textContent=name;b.onclick=()=>largeGoto(i)});
$('largePrev').onclick=()=>largeGoto(currentSheet()-1);
$('largeNext').onclick=()=>largeGoto(currentSheet()+1);
{
 const tour=$('tour'),samples=tour.querySelectorAll('img');
 const steps=[
 ['翻开台历','拖动右下角翻页，或点月份直达。点日期看节令。',pageUrl(0),pageUrl(1)],
 ['十二月令','点卡片读背面的小故事，再点一次翻回正面。',pageUrl(3),other(3)],
 ['打开礼盒','点选物件，左右拖动旋转。向上拖动贴纸就能揭起。',asset('lid.webp'),asset('a2.webp')]];
 let n=0,timer;
 function stop(){clearTimeout(timer);tour.hidden=true}
 function step(i){
   stop();if(i>=steps.length)return;
   n=i;const [title,caption,a,b]=steps[i];tour.dataset.step=i;
   samples[0].src=a;samples[1].src=b;
   tour.querySelector('small').textContent='0'+(i+1)+' / 03';
   tour.querySelector('strong').textContent=title;tour.querySelector('p').textContent=caption;
   $('tourNext').textContent=i===2?'开始体验':'下一步';
   tour.hidden=false;
   if(!reduce.matches)timer=setTimeout(()=>step(i+1),4500)
 }
 $('tourOpen').onclick=()=>step(0);$('tourNext').onclick=()=>step(n+1);$('tourSkip').onclick=stop;
 document.addEventListener('pointerdown',e=>{if(!tour.contains(e.target))stop()},true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape')stop()});
 window.addEventListener('scroll',()=>{if(!tour.hidden)stop()},{passive:true});
 if(!location.hash||location.hash==='#home')step(0)
}

{
 const slots=Array.from(document.querySelectorAll('.story-images button'));
 const colors=['#374eac','#a63660','#43c5c3','#a4d966','#94d9ee','#f5b676','#f6ad8d','#b795dd','#7099d3','#fec689','#8cc5dc','#9a89d1'];
 let showing=2;
 function renderStory(m,initial=false){
   showing=(m+12)%12;
   const ids=[(showing+1)%12,showing,initial?11:(showing+11)%12];
   slots.forEach((btn,i)=>{
     const id=ids[i],img=btn.querySelector('img'),title=months[id]+' · '+themes[id];
     btn.dataset.m=id;btn.style.background=colors[id];
     btn.querySelector('span').textContent=i===1?'点击换月':months[id];
     btn.setAttribute('aria-label',title+(i===1?'，点击换到下个月':'，查看故事'));
     img.alt=title;img.src=artUrl(id);
     position(btn);
     if(!initial&&!reduce.matches)img.animate([{opacity:.25,scale:'.96'},{opacity:1,scale:'1'}],{duration:360})
   });
   $('storyMonth').textContent=months[showing]+' · '+themes[showing];
   $('storyNote').textContent=tales[showing];
 }
 function position(btn){
   if(btn.dataset.m==null)return;
   const [l,t,r,b]=bounds[+btn.dataset.m],w=btn.clientWidth,h=btn.clientHeight;
   if(!w||!h)return;
   const scale=Math.min(w*.88/(r-l),(h-30)*.92/(b-t));
   const img=btn.querySelector('img');
   img.style.width=1242*scale+'px';img.style.left=(w-(l+r)*scale)/2+'px';
   img.style.top=(h-22-(t+b)*scale)/2+'px'
 }
 const resizeStory=new ResizeObserver(()=>slots.forEach(position));
 slots.forEach((btn,i)=>{btn.onclick=()=>renderStory(i===1?showing+1:+btn.dataset.m);resizeStory.observe(btn)});
 $('storyNext').onclick=()=>renderStory(showing+1);$('storyPrev').onclick=()=>renderStory(showing-1);
 onceNear($('story'),()=>{if(slots[1].dataset.m==null)renderStory(2,true)},'640px');
}
