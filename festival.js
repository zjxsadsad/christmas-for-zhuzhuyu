// The three nights share a little stage. Preview time belongs to the animation,
// while the real New Year's Eve always follows the visitor's local clock.
(() => {
'use strict';
const $=id=>document.getElementById(id);
const {min,max,sin,cos,PI,abs,floor,ceil,exp}=Math, tau=2*PI;
const clamp=x=>max(0,min(1,x)), ease=x=>(x=clamp(x),x*x*(3-2*x));
const cal=$('calendar'),theatre=$('festival'), scene=$('fSky'), light=$('fLight');
const bg=scene.getContext('2d'), fg=light.getContext('2d');
const stage=$('fStage'), picture=$('fPicture'), object=$('fObject'), title=$('fTitle');
const action=$('fAction'), copy=$('fCopy'), sub=$('fSub'), yearLabel=$('fYear');
const card=$('keptCard'), cardCanvas=$('kCanvas'), key=$('winterKey');
const tabs=[...cal.querySelectorAll('.days button')], switches=[...theatre.querySelectorAll('[data-night]')];
const files=['clover.webp','lantern.webp','chime.webp',null,'kitty.webp'];
const season=d=>d.getMonth()===0?d.getFullYear()-1:d.getFullYear();
const today=(d=new Date())=>d.getMonth()===11?({24:1,25:2,31:3}[d.getDate()]||0):d.getMonth()===0&&d.getDate()===1?4:0;
const pad=n=>String(n).padStart(2,'0');
const hms=n=>[floor(n/3600),floor(n/60)%60,n%60].map(pad).join(' : ');
const storage={
 get(k){try{return localStorage.getItem('winter.nights.'+k)}catch{return null}},
 set(k,v){try{localStorage.setItem('winter.nights.'+k,String(v))}catch{}}
};
const sound=(name,n)=>window.festiveSound(name,n);
const stampName='stars.'+season(new Date());
let stamps=(Number(storage.get(stampName))||0)&7;
let api,selected=today(),kind=0,w=0,h=0,side=false,px=1,cx=0,cy=0,size=1;
let t=0,last=0,frame=0,still=false,trigger=null,rings=0,ringAt=-9;
let deadline=0,realEnd=0,seconds=5,year=season(new Date())+1,tick=-1,lateNote='';
let awaitingMidnight=true, autoKey='',newYearFire=0,miniature=null;
const letters=[
 ['雪夜启程','小猫正把一片雪花夹进信里。','拆开看看，今天它在忙什么？','去看小猫'],
 ['平安果里的灯','小猫在苹果里藏了一间雪屋。','那扇小小的窗，等你来点亮。','去点灯'],
 ['第三声铃响','有一辆雪橇，听见铃声才认得路。','摇三下，看看谁来了。','去摇铃'],
 ['十二点的怀表','小猫把最后五秒留了下来。','这一回，我们一起数。','去看怀表'],
 ['新年的第一朵花','昨晚的烟花落在雪地里，','一觉醒来，竟然开了花。','去看花开']
];
const captions=[
 null,
 ['点亮平安夜','猪猪鱼，雪越下越大了。','帮小猫点亮窗前的灯吧。','点亮平安果'],
 ['圣诞夜的铃声','小猫说，摇响三次金铃，','就能听见雪橇踏过星星的声音。','摇响第一声'],
 ['一起等零点','今年的最后五秒，','我想和猪猪鱼一起数。','开始五秒倒数']
];
function ornament(el,index){
 el.replaceChildren();
 if(index===3){
   window.midnightClock.mount(el);
   window.midnightClock.update({t:0,seconds:387,age:-1,year,still:true});
 }else{
   const img=new Image();img.alt='';img.draggable=false;img.src=files[index];el.append(img);
 }
}
function collected(){
 const n=[1,2,4].filter(bit=>bit&stamps).length;
 tabs.forEach((b,i)=>{
   const ok=i>0&&i<4&&!!(stamps&(1<<(i-1)));b.classList.toggle('got',ok);
   b.setAttribute('aria-label',['准备日','平安夜','圣诞节','跨年夜','元旦'][i]+(ok?'，已收藏':''));
 });
 $('souvenirs').hidden=n===3;$('keepsake').hidden=n!==3;
 $('souvenirs').textContent='已收藏 '+n+' / 3　·　集齐三个夜晚，收一张纪念卡';
}
function choose(i){
 selected=i;year=season(new Date())+1;
 tabs.forEach((b,index)=>b.setAttribute('aria-pressed',String(i===index)));
 const [name,a,b,label]=letters[i];
 const page=$('dayPage');
 page.innerHTML='<div class="fold-art" aria-hidden="true"></div><strong></strong><p></p>';
 ornament(page.firstElementChild,i);
 page.querySelector('strong').textContent=name;
 page.querySelector('p').innerHTML=i===3&&today()===3?'这一晚，怀表走的是你这里的时间。<br>等指针重合，一起听新年的钟声。':a+'<br>'+b;
 $('visitDay').textContent=label;collected();
}
function calendar(){
 autoKey=dayKey();choose(selected);if(!cal.open)cal.showModal();cal.scrollTop=0;
}
tabs.forEach((el,i)=>el.onclick=()=>{choose(i);window.chimes([69+i,76+i])});
$('visitDay').onclick=()=>{
 cal.close();api.visit(selected);
 if(selected>0&&selected<4)enter(selected);
 else if(selected===4)window.chimes([72,76,79,84]);
};
function rewards(){
 if(stamps===7&&trigger!==null){
   sub.innerHTML='<button id="fCard" type="button">✧　收下三夜纪念卡　✧</button>';
   $('fCard').onclick=showCard;
 }
}
function tell(head,line1,line2,button){
 title.textContent=head;copy.replaceChildren(document.createTextNode(line1),document.createElement('br'),document.createTextNode(line2));
 action.disabled=false;action.textContent=button;
 object.setAttribute('aria-label',button);
 if(!still&&theatre.open)copy.animate([{opacity:.25,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:390,easing:'ease-out'});
}
function counter(){
 sub.innerHTML=[1,2,3].map(n=>'<svg viewBox="0 0 24 24" class="'+(rings>=n?'on':'')+'"><path d="M12 1l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1Z" fill="'+(rings>=n?'#ffe196':'#102137')+'" stroke="#ffd995" stroke-width="1.45"/></svg>').join('');
}
function complete(){
 trigger=t;theatre.setAttribute('data-complete','');
 stamps|=1<<(kind-1);storage.set(stampName,stamps);
 sub.replaceChildren();lateNote='';
 if(kind===1){
   tell('平安夜，灯为你留','猪猪鱼，晚一点也没关系。','这盏灯，会替我等你回家。','再放一盏天灯');
   sound('light');lateNote='peace';
 }else if(kind===2){
   tell('猪猪鱼，圣诞快乐','雪橇绕了好远的路，','把今晚最亮的星星送给了你。','再唤一次雪橇');
   counter();lateNote='sleigh';
 }else{
   tell('猪猪鱼，新年快乐','去年最后一句，是「明年见」。','你看，我们又见面了。','再放一朵烟花');
   sound('midnight');newYearFire=0;
 }
 rewards();
}
function toggleSound(){
 const active=!window.winterAudio.muted;
 $('fSound').setAttribute('aria-pressed',String(active));
 $('fSound').setAttribute('aria-label',active?'关闭声音':'开启声音');
}
function pauseUI(){
 $('fPause').setAttribute('aria-pressed',String(still));
 $('fPause').setAttribute('aria-label',still?'继续动画':'暂停动画');
 theatre.classList.toggle('no-motion',still);
}
function startNight(i){
 sound('stop');kind=selected=i;trigger=null;rings=0;deadline=0;ringAt=-10;tick=-1;
 window.skyShow.clear();
 lateNote='';awaitingMidnight=true;
 const d=new Date();year=season(d)+1;
 realEnd=i===3&&today(d)===3?new Date(d.getFullYear()+1,0,1).getTime():0;
 seconds=realEnd?max(0,(realEnd-Date.now())/1000):5;
 theatre.dataset.kind=String(i);theatre.removeAttribute('data-complete');
 $('fDate').textContent=['','DEC  24','DEC  25','DEC  31'][i];
 yearLabel.textContent=year;yearLabel.style.opacity=0;
 switches.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.night===i)));
 tell(...captions[i]);sub.replaceChildren();picture.style.cssText='';object.disabled=false;
 ornament(picture,i);
 if(i===2)counter();
 if(i===3){
  if(realEnd){
   tell('一起等零点','怀表走的是你这里的时间。','我陪你等到最后一秒。','提前体验五秒倒数');
  }else sub.textContent='✧  '+(year-1)+'  ·  '+year+'  ✧';
 }
 pauseUI();toggleSound();measure();draw();
}
function enter(i){
 if(!theatre.open){
   still=document.body.classList.contains('still');t=0;last=0;
   theatre.showModal();$('fClose').focus({preventScroll:true});
 }
 startNight(i);startFrames();
}
function toCalendar(){theatre.close();calendar()}
$('fBack').onclick=toCalendar;
$('fClose').onclick=()=>theatre.close();
$('fSound').onclick=()=>{window.winterAudio.toggle();toggleSound();if(!window.winterAudio.muted)sound('tick',3)};
$('fPause').onclick=()=>{
 still=!still;last=0;pauseUI();if(still)sound('stop');draw();startFrames()
};
switches.forEach(el=>el.onclick=()=>{
 const i=+el.dataset.night;
 if(i!==kind||trigger!==null||deadline){api.visit(i);startNight(i);startFrames()}
});
theatre.addEventListener('close',()=>{
 cancelAnimationFrame(frame);frame=0;sound('stop');last=0;picture.replaceChildren();
 scene.width=light.width=1;api.resume();if(!cal.open)key.focus({preventScroll:true})
});
theatre.addEventListener('keydown',e=>{
 if(card.open)return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault();switches[(kind-1+(e.key==='ArrowLeft'?2:1))%3].click();
   switches[kind-1].focus({preventScroll:true});
 }
});
function bloom(x,y){
 window.skyShow.burst(x,y,t);sound('firework');draw()
}
scene.addEventListener('click',e=>{
 if(kind===3&&trigger!==null)bloom(e.clientX,e.clientY);
});
function interact(e){
 if(action.disabled||!theatre.open||card.open)return;
 if(trigger!==null){
   if(kind===3){
     if(e.currentTarget===object)bloom(e.clientX||cx,e.clientY||cy);
     else{newYearFire++;bloom(w*(.16+.68*((newYearFire*.618)%1)),h*(.21+.22*(.5+.5*sin(newYearFire*4.72))))}
     return;
   }
   trigger=t;ringAt=t;
   if(kind===1){sound('light');lateNote='peace'}
   else{sound('bell',3);lateNote='sleigh'}
 }else if(kind===1)complete();
 else if(kind===2){
   rings++;ringAt=t;sound('bell',rings);
   if(rings===1)tell('第一声，送你好运','愿你抬头刚好看到流星，','低头刚好捡到一片四叶草。','摇响第二声');
   if(rings===2)tell('第二声，送你好梦','嘘，远处有蹄声了。','最后一声，我们一起摇。','摇响第三声');
   counter();if(rings===3)complete();
 }else if(!deadline){
   deadline=t+5;tick=-1;
   tell('一起倒数','今年的最后一句话，','就说「明年见」吧。','正在倒数');
   action.disabled=true;object.disabled=true;
 }
 draw();startFrames();
}
object.onclick=action.onclick=interact;
function update(){
 if(kind===3){
   const live=realEnd?(realEnd-Date.now())/1000:Infinity;
   if(realEnd&&live<=5&&deadline){deadline=0;tick=-1}
   if(realEnd&&live<=5&&trigger!==null&&awaitingMidnight){
      trigger=null;tick=-1;theatre.removeAttribute('data-complete');sub.replaceChildren();
      tell('一起等零点','这一次，是真的要跨年啦。','和小猫一起数到零。','正在倒数');
   }
   if(trigger===null&&(deadline||realEnd)){
     seconds=max(0,deadline?deadline-t:live);
     const n=ceil(seconds);
     if(n!==tick){
       tick=n;
       if(n===0){if(!deadline)awaitingMidnight=false;deadline=0;object.disabled=false;complete()}
       else{
         if(n<=5){sound('tick',n);action.disabled=true;object.disabled=true;action.textContent='倒数  '+n;title.textContent='一起倒数'}
         sub.textContent=(deadline?'预演　':'')+hms(n);
       }
     }
   }
 }
 if(trigger!==null&&lateNote&&((t-trigger)>(kind===1?.79:1.06)||still)){
   sound(lateNote);lateNote='';
 }
}
function measure(){
 if(!theatre.open)return;
 w=theatre.clientWidth;h=theatre.clientHeight;side=w>h&&h<=560;
 px=min(devicePixelRatio||1,2,Math.sqrt(3000000/(w*h)));
 for(const cv of [scene,light]){cv.width=Math.round(w*px);cv.height=Math.round(h*px)}
 const box=stage.getBoundingClientRect();cx=box.left+box.width/2;cy=box.top+box.height/2;size=box.width;
}
// Painted in two passes, to place the floating brasswork between the snowfall
// and the little glints on the glass.
let seed=241225;
const rand=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
const snow=Array.from({length:235},()=>[rand(),rand(),rand()**2,rand()*tau]);
function tint(r,g,b){
 const tile=document.createElement('canvas');tile.width=tile.height=96;const ctx=tile.getContext('2d');
 const gr=ctx.createRadialGradient(48,48,0,48,48,48);
 for(const [pos,a] of [[0,1],[.13,.68],[.37,.3],[.74,.052],[1,0]])gr.addColorStop(pos,'rgba('+[r,g,b,a].join(',')+')');
 ctx.fillStyle=gr;ctx.fillRect(0,0,96,96);return tile;
}
const candle=tint(255,155,40),cream=tint(255,230,160),frost=tint(162,220,255);
function mist(g,im,x,y,r,k,ry=r){if(k<.004)return;g.globalAlpha=clamp(k);g.drawImage(im,x-r,y-ry,2*r,2*ry)}
function glint(g,x,y,r,a){
 if(a<.01)return;
 mist(g,cream,x,y,2*r,a*.53);g.globalAlpha=clamp(a);g.fillStyle='#fff1c4';g.beginPath();
 g.moveTo(x,y-r);g.quadraticCurveTo(x+r*.08,y-r*.075,x+r*.77,y);
 g.quadraticCurveTo(x+r*.08,y+r*.08,x,y+r);
 g.quadraticCurveTo(x-r*.08,y+r*.08,x-r*.77,y);
 g.quadraticCurveTo(x-r*.08,y-r*.08,x,y-r);g.fill()
}
function texture(g,time){
 g.save();g.globalCompositeOperation='lighter';
 const count=min(snow.length,roundToCount(w*h));
 for(let i=0;i<count;i++){
   const [x,y,q,a]=snow[i],u=(x*(w+50)+13*sin(a+time*.45)+time*(1+3*q))%(w+50)-13;
   const v=(y*(h+50)+(7+16*q)*time)%(h+50)-25;
   g.fillStyle='#dcecff';g.globalAlpha=(.24+.39*(sin(a+time*.74)**2))*(v>h*.65?.6:1);
   g.beginPath();g.arc(u,v,.55+q*1.12,0,tau);g.fill();
   if(q>.89)mist(g,frost,u,v,7,.17);
   if(i%9===0)glint(g,x*w,y*h*.68,1+q*4,.25+.66*sin(time*.7+a)**4);
 }
 g.restore()
}
function roundToCount(area){return floor(75+area/6500)}
function dial(time,progress,age){
 bg.save();bg.translate(cx,cy);bg.globalCompositeOperation='lighter';
 const r=size*.584,fade=kind===3?1-progress:kind===2?1-progress*.91:1-progress*.72;
 const hue=kind===1?candle:kind===2?cream:frost;
 mist(bg,hue,0,0,r*1.79,(.205+.18*(kind===1?progress:0))*fade);
 // Paired hairline arcs, broken in four places like engraved metal.
 bg.strokeStyle='#ffd798';bg.lineWidth=.7;
 for(let i=0;i<4;i++){
   const a=i*PI/2;
   bg.globalAlpha=.58*fade;bg.beginPath();bg.arc(0,0,r,a+.086,a+PI*.5-.086);bg.stroke();
   bg.globalAlpha=.32*fade;bg.beginPath();bg.arc(0,0,r+5,a+.19,a+PI*.5-.19);bg.stroke();
   glint(bg,r*cos(a),r*sin(a),size*.043,fade*(.78+.21*sin(time+i)));
 }
 for(let i=0;i<68;i++){
   const a=tau*i/68+.038*time;
   const v=r*(1.07+.026*sin(tau*i/17+time*.8));
   const x=v*cos(a),y=v*sin(a),alpha=(.31+.48*sin(time*1.15+i*7.2)**2)*fade;
   if(i%9===0)glint(bg,x,y,5,alpha);
   else{bg.fillStyle='#ffdb90';bg.globalAlpha=alpha;bg.beginPath();bg.arc(x,y,i%3?.75:1.18,0,tau);bg.fill()}
 }
 if(kind===2&&rings&&time-ringAt<1.6&&!still){
   const shift=(time-ringAt)/1.6;
   for(let i=0;i<3;i++){
    const q=shift-i*.112;if(q<0)continue;bg.globalAlpha=(1-q)**3*.85;
    bg.beginPath();bg.lineWidth=1.3;bg.arc(0,0,r*(.84+q*.94),0,tau);bg.stroke()
   }
 }
 if(kind===1&&progress){
   mist(bg,candle,0,0,r*1.78,.51*progress);
   mist(bg,candle,0,h*.79-cy,r*1.91,.16*progress,r*.3);
 }
 bg.restore();
}
function lantern(time,age,k){
 picture.firstChild.style.filter='brightness('+(.77+.27*k)+') saturate(' +(.87+.2*k)+')';
 fg.save();fg.translate(cx,cy);fg.scale(size,size);
 fg.globalCompositeOperation='lighter';
 const wells=[[-.122,.094],[-.046,.15],[.017,.149],[.1,.151],[0,.057]];
 for(let i=0;i<wells.length;i++){
   const [x,y]=wells[i],v=ease((age-.154*i)*3.6);
   mist(fg,candle,x,y,.115,v*(.4+.11*sin(i+time*3.5)));
   mist(fg,cream,x,y,.041,v*.75);
 }
 // Snow within the miniature has its own horizon and a gentler breeze.
 fg.save();fg.beginPath();fg.arc(0,.092,.235,0,tau);fg.clip();
 for(let i=0;i<53;i++){
   const [x,y,q,a]=snow[i];
   fg.fillStyle='#fffde6';fg.globalAlpha=(.13+.6*k)*(.52+.48*sin(time+a)**2);
   fg.beginPath();fg.arc(x*.52-.26+sin(time+a)*.014,((y+time*.083*(q+.6))%1)*.53-.17,.0016+.0024*q,0,tau);fg.fill();
 }
 fg.restore();
 for(const [x,y,i] of [[0,-.17,0],[-.36,-.1,1],[.296,-.113,2],[.004,.325,3],[.098,-.077,4]]){
   glint(fg,x,y,.043,(.22+.78*sin(time*1.36+i*3.74)**6)*(.78+.32*k));
 }
 fg.restore();
}
function draw(){
 if(!theatre.open||!w||!h)return;
 update();
 const age=trigger===null?-1:(still?4:t-trigger);
 const k=age<0?0:ease(age/(kind===3?1.24:1.36));
 const at=still?0:t;
 for(const g of [bg,fg]){
  g.setTransform(px,0,0,px,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,w,h);
 }
 window.winterSky(bg,{w,h,t:at+5,cx,base:h*.774,scale:min(w,h)/1240,mode:kind===1?'company':kind===2?'luck':'idle',age:max(0,age),light:.26+.74*k,finale:0,paused:still});
 texture(bg,at);
 if(!still&&age>=0&&kind===3&&age<.7)mist(bg,cream,cx,cy,size*1.6,.63*(1-age/.7));
 dial(at,k,age);
 window.skyShow(bg,{w,h,t,kind,age:kind===2&&age>=0?age*1.35+.55:age,still,side});
 picture.style.opacity='1';
 if(kind===1){
   picture.style.transform='none';
   lantern(at,age,k)
 }else if(kind===2){
   const a=max(0,at-ringAt);
   const angle=still?0:1.65*sin(at*1.76)+((rings%2)?1:-1)*27*sin(a*9.8)*exp(-2.72*a);
   const scale=1-.32*k;
   const drop=(side?.11:.24)*size*k;
   picture.style.transform='translateY('+drop+'px) rotate('+angle+'deg) scale('+scale+')';
   fg.save();fg.translate(cx,cy-.42*size+drop);fg.rotate(angle*PI/180);fg.scale(size*scale,size*scale);
   fg.globalCompositeOperation='lighter';
   for(const [x,y,i] of [[-.165,.31,0],[.236,.73,1],[0,.85,2],[-.085,.011,3],[-.28,.662,4]]){
     glint(fg,x,y,.044,.22+.77*sin(at*1.71+i*4.31)**8)
   }
   fg.restore();
 }else{
   const fade=age<0?0:ease((age-.79)/.81);
   if(fade<1)window.midnightClock.update({t:at,seconds,age,year,still});
   picture.style.opacity=String(1-fade);
   picture.style.transform='scale('+(1-.2*fade)+')';
   yearLabel.style.opacity=String(fade);
   if(fade>0){
     fg.save();fg.globalCompositeOperation='lighter';fg.translate(cx,cy);
     mist(fg,cream,0,0,size*.85,.11*fade);
     for(let i=0;i<48;i++){
       const a=tau*i/48+.081*at;
       glint(fg,cos(a)*size*.5,sin(a)*size*.287,(i%12?1.6:8),(.54+.39*sin(at+4*i))*fade)
     }
     fg.restore()
   }
 }
}
function loop(now){
 frame=0;
 if(!theatre.open||document.hidden||card.open)return;
 if(!last||now-last>=25){
   // A completely still scene does not redraw, except when a clock changes.
   if(!still||realEnd||deadline){
     const dt=last?(now-last)/1000:0;
     if(!still||deadline)t+=dt;
     const liveTick=max(0,ceil((realEnd-Date.now())/1000));
     if(!still||!last||deadline||realEnd&&awaitingMidnight&&(trigger===null?tick!==liveTick:liveTick<=5))draw();
   }
   last=now;
 }
 if(!still||deadline||realEnd&&awaitingMidnight)frame=requestAnimationFrame(loop)
}
function startFrames(){
 if(!frame&&theatre.open&&!card.open&&!document.hidden){last=0;frame=requestAnimationFrame(loop)}
}
window.addEventListener('resize',()=>{if(theatre.open){measure();draw()}});
function dayKey(d=new Date()){return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')}
let lastDate=dayKey(),forceAtMidnight=false;
function calendarTick(){
 const d=new Date(),now=dayKey(d),n=today(d);
 if(document.hidden)return;
 if(lastDate!==now){
   lastDate=now;selected=n;autoKey='';forceAtMidnight=false;
   key.classList.toggle('has-night',n>=1&&n<=3);
   if(!theatre.open&&api.canEnter())api.visit(n);
 }
 // The final five seconds are real time, even if a preview was played earlier.
 if(n===3&&d.getHours()===23&&d.getMinutes()===59&&d.getSeconds()>=55&&!forceAtMidnight){
   if(theatre.open&&kind===3){forceAtMidnight=true;return}
   if(api.canEnter()){forceAtMidnight=true;api.visit(n);enter(n);return}
 }
 if(n===0||n===4||autoKey===now||storage.get('visited.'+now))return;
 if(!api.canEnter())return;
 api.visit(n);autoKey=now;storage.set('visited.'+now,1);enter(n);
}
// These three fragments are shareable without storing any personal data in the URL.
function readLink(){
 const i=['','#eve','#christmas','#newyear'].indexOf(location.hash);
 if(i<1)return;
 if(cal.open)cal.close();
 if(card.open)card.close();
 autoKey=dayKey();api.skipIntro();
 if(theatre.open||api.canEnter()){api.visit(i);enter(i)}
}
function init(config){
 api=config;
 key.classList.toggle('has-night',[1,2,3].includes(today()));
 readLink();window.addEventListener('hashchange',readLink);
 if(dateIsClose())api.skipIntro();
 calendarTick();setInterval(calendarTick,1000);
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden){cancelAnimationFrame(frame);frame=0;last=0;return}
   calendarTick();if(theatre.open){measure();draw();startFrames()}
 })
}
function dateIsClose(){
 const d=new Date();
 return today(d)===3&&d.getHours()===23&&d.getMinutes()===59&&d.getSeconds()>=51
}
// Render a clean, printable triptych. Nothing from the visitor's album or wish
// is read by this exporter.
function imageFile(src){
 const img=new Image();img.src=src;return img.decode().then(()=>img)
}
async function showCard(){
 if(card.open||stamps!==7)return;
 card.showModal();$('kSave').disabled=true;$('kStatus').textContent='正在装裱纪念卡…';
 try{
  const [village,apple,bell,cat]=await Promise.all([imageFile('village.webp'),imageFile(files[1]),imageFile(files[2]),imageFile(files[4]),document.fonts.ready]);
  miniature=document.createElement('div');ornament(miniature,3);
  const watch=miniature.firstElementChild;
  if(kind===3&&theatre.open)ornament(picture,3);
  const g=cardCanvas.getContext('2d');cardCanvas.width=1200;cardCanvas.height=1680;
  const imageWidth=1680*village.width/village.height;
  g.drawImage(village,(1200-imageWidth)/2,0,imageWidth,1680);
  const veil=g.createLinearGradient(0,0,0,1680);
  veil.addColorStop(0,'#03152e73');veil.addColorStop(.46,'#05193348');veil.addColorStop(.75,'#00172c55');veil.addColorStop(1,'#03112ece');
  g.fillStyle=veil;g.fillRect(0,0,1200,1680);
  g.save();g.globalCompositeOperation='lighter';
  for(const [x,y,q] of snow){glint(g,1200*x,1680*y,1.7+q*6,.21+.68*q)}
  g.restore();
  function box(p,r,color,width){g.beginPath();g.roundRect(p,p,1200-2*p,1680-2*p,r);g.strokeStyle=color;g.lineWidth=width;g.stroke()}
  box(38,34,'#eecc8e',3);box(51,25,'#ffd98c8a',1.8);
  g.textAlign='center';g.textBaseline='middle';
  const pen=(s,y,size,col='#fff1cc',face='var')=>{
    g.font='500 '+size+'px '+(face==='var'?'"Songti SC","Noto Serif CJK SC",STSong,serif':face);
    g.fillStyle=col;g.fillText(s,600,y,1030)
  };
  pen('Merry Christmas',200,125,'#fbd393','Vibes,cursive');
  pen('猪猪鱼的三个冬夜',334,75);
  for(let i=0;i<3;i++){
    const x=251+349*i,img=[apple,bell,watch][i];
    g.save();g.translate(x,652);
    g.strokeStyle='#f2d39a8f';g.lineWidth=2;g.beginPath();g.arc(0,0,148,0,tau);g.stroke();
    g.drawImage(img,-123,-123,246,246);g.restore();
    g.globalAlpha=1;g.fillStyle='#f3cf8f';g.font='44px Georgia';g.fillText(['12.24','12.25','12.31'][i],x,880);
    g.fillStyle='#fff1cf';g.font='46px "Songti SC",serif';g.fillText(['平安','欢喜','相伴'][i],x,950)
  }
  g.shadowColor='#001831';g.shadowBlur=19;
  pen('一盏灯，三声铃，五秒倒数。',1105,54);
  pen('愿每一个平常的明天，',1200,54);
  pen('都有这样值得期待的小事。',1295,54);
  g.shadowBlur=0;g.drawImage(cat,512,1390,176,176*cat.height/cat.width);
  pen((year-1)+'   ✦   '+year,1585,35,'#f8deac','Georgia,serif');
  $('kSave').disabled=false;$('kStatus').textContent='';
 }catch{$('kStatus').textContent='请重新打开纪念卡，检查图片是否已加载。'}
}
$('keepsake').onclick=showCard;$('kClose').onclick=()=>card.close();
card.addEventListener('close',()=>{miniature=null;cardCanvas.width=1;if(theatre.open){draw();startFrames()}});
$('kSave').onclick=()=>{
 try{
  cardCanvas.toBlob(blob=>{
   if(!blob){$('kStatus').textContent='暂时无法生成图片，请重试。';return}
   const a=document.createElement('a');a.download='猪猪鱼的三个冬夜.png';a.href=URL.createObjectURL(blob);card.append(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(a.href),60000);$('kStatus').textContent='纪念卡已生成';
  },'image/png')
 }catch{$('kStatus').textContent='请用网页版或单文件版保存图片。'}
};
window.winterNights={init,calendar,today};
})();
