(() => {
'use strict';
const $=s=>document.querySelector(s);
const scene=$('#scene'), cv=$('#magic'), c=cv.getContext('2d',{alpha:true});
const TAU=Math.PI*2, sin=Math.sin,cos=Math.cos, max=Math.max,min=Math.min;
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(v,hi));
const smooth=t=>(t=clamp(t),t*t*(3-2*t));
let seed=122525;
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
let W,H,dpr,C,Y,S,base,theta=.54,velocity=0,T=0,heartAt=-100,blinkAt=-100,last=0,hover=false,drag=null,dragged=false;
let paused=matchMedia('(prefers-reduced-motion:reduce)').matches;
const words=$('#words');words.innerHTML=Array.from(words.textContent).map((s,i)=>'<span style="--n:'+i+'">'+s+'</span>').join('');
function resize(){
 W=scene.clientWidth;H=scene.clientHeight;dpr=min(devicePixelRatio||1,2,Math.sqrt(4700000/(W*H)));
 cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
 const side=matchMedia('(max-height:560px) and (orientation:landscape)').matches;
 C=W*(side?.67:.5);
 const b=$('#greeting').getBoundingClientRect();
 base=side?H*.845:min(H*.815,$('#gift').getBoundingClientRect().top-H*.045);
 Y=side?H*.116:max(b.bottom+.061*H,H*.257);
 S=min((base-Y)/1000,W/(side?1550:975));
 if(!side)Y+=(base-Y-1000*S)*.74;
 base=Y+1000*S;
 scene.style.setProperty('--star',Y+'px');scene.style.setProperty('--base',base+'px');scene.style.setProperty('--scale',S+'px');
 render();
}
function sprite(size,fn){const a=document.createElement('canvas');a.width=a.height=size;let g=a.getContext('2d');g.translate(size/2,size/2);g.scale(size/2,size/2);fn(g);return a}
function gradient(g,x,y,r,pal){const gr=g.createRadialGradient(x,y,0,x,y,r);for(const [v,col] of pal)gr.addColorStop(v,col);return gr}
function disk(g,x,y,r,fill){g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=fill;g.fill()}
function path(g,xy,color){g.beginPath();xy.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=color;g.fill()}
function starshape(g,x,y,r,n,shape,fill,offset=-Math.PI/2){
 const pts=[];for(let i=0;i<2*n;i++){const a=offset+i*Math.PI/n,t=(i%2?shape:1)*r;pts.push([x+cos(a)*t,y+sin(a)*t])}path(g,pts,fill)
}
function halo(col){return sprite(96,g=>disk(g,0,0,1,gradient(g,0,0,1,[[0,'rgba('+col+',1)'],[.15,'rgba('+col+',.6)'],[.43,'rgba('+col+',.19)'],[1,'rgba('+col+',0)']])))}
const amber=halo('255,159,46'),gold=halo('255,219,122'),ice=halo('169,215,255'),pink=halo('255,85,85');
const mote=sprite(32,g=>disk(g,0,0,1,gradient(g,0,0,1,[[0,'#fff'],[.48,'#fffced'],[.68,'#ffe6a4d0'],[1,'#ffc85800']])));
const flake=sprite(24,g=>disk(g,0,0,1,gradient(g,0,0,1,[[0,'#fff'],[.44,'#fff'],[.75,'#d8eaff9f'],[1,'#dcf1ff00']])));
const sparkle=sprite(128,g=>{
 g.drawImage(amber,-1,-1,2,2);starshape(g,0,0,1,4,.081,'#fff2b7');starshape(g,0,0,.48,4,.085,'#fffce4',Math.PI/4);disk(g,0,0,.084,'#fff')
});
const topper=sprite(256,g=>{
 const bod=[];for(let i=0;i<10;i++){let a=-Math.PI/2+i*Math.PI/5,r=i%2?.41:.98;bod.push([cos(a)*r,sin(a)*r])}
 path(g,bod,'#ffd073');g.lineWidth=.018;g.strokeStyle='#fff6af';g.stroke();
 const tones=['#fffad4','#ffd05a','#ffeb92','#ed8f1d','#ffdb78','#ffab2e','#ffeb96','#fff8c6','#ffdf68','#ffc146'];
 for(let i=0;i<10;i++)path(g,[[0,0],bod[i],bod[(i+1)%10]],tones[i]);
 disk(g,0,0,.52,gradient(g,0,0,.52,[[0,'#fff'],[.5,'#fff9c887'],[1,'#fff6c100']]));
});
function bauble(colors,paint){
 return sprite(96,g=>{
 g.fillStyle='#d89e39';g.fillRect(-.19,-.98,.38,.24);
 disk(g,0,.052,.827,gradient(g,-.28,-.29,1.16,colors.map((x,i)=>[[0,.24,.52,.77,.96][i],x])));
 g.strokeStyle='#ffefb66b';g.lineWidth=.026;g.stroke();
 if(paint){g.beginPath();g.arc(0,.052,.814,0,TAU);g.clip();g.strokeStyle='#ffedbaaa';g.lineWidth=.027;
 for(let k of [-.14,.14]){g.beginPath();g.moveTo(-.9,k-.07);g.quadraticCurveTo(0,k+.26,.9,k-.07);g.stroke()}
 for(let k=-3;k<=3;k++)starshape(g,k*.25,.15-k*k*.012,.077,4,.29,'#fff1c8')}
 g.save();g.translate(-.34,-.38);g.rotate(-.65);g.scale(1,.58);disk(g,0,0,.21,'#fffdecc9');g.restore();
 disk(g,-.08,-.52,.054,'#ffffffa2');g.lineWidth=.052;g.strokeStyle='#ffda8066';g.beginPath();g.arc(-.02,.04,.692,.24,1.64);g.stroke();
 })
}
const ruby=['#ff8d68','#ec3a29','#bf101c','#67091a','#ef5c26'],brass=['#fffbe1','#ffde85','#d89638','#864114','#ffdd5b'],pearl=['#ffffff','#fff4e1','#e6bb93','#956651','#fff9cf'];
const balls=[bauble(ruby,0),bauble(brass,1),bauble(ruby,1),bauble(pearl,0),bauble(brass,0)];
// Textured sprays of pine needles are cached once and then projected in depth.
function spray(k){
 return sprite(116,g=>{
  const tint=[['#032327','#005341','#0a7351','#4b8764'],['#032629','#0b493c','#296744','#8aa067'],['#032128','#064235','#155846','#34705a'],['#0b3339','#24564a','#528267','#c0cf98']][k];
  g.lineCap='round';
  for(let i=0;i<9;i++){
   let az=rnd()*.48-.24,sy=rnd()*.53-.52,len=rnd()*.5+.62;let u=rnd()*.23-.11;
   for(let j=0;j<37;j++){
    let p=j/37,px=u+az*p,py=sy+p*len;
    let bend=(.09+rnd()*.15)*(1-.66*p)*(j%2?-1:1);
    g.strokeStyle=tint[(rnd()*rnd()*3.99)|0];g.lineWidth=.012+rnd()*.024;g.beginPath();g.moveTo(px,py);g.lineTo(px+bend,py+.115*rnd()+.03);g.stroke()
   }
  }
 })
}
const sprigs=Array.from({length:8},(_,i)=>spray(i%4));
// Sample by swept area to keep the heart evenly illuminated at both tips.
const arcs=[0];
function heartXY(t){return [16*sin(t)**3,13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t)]}
for(let i=1;i<=520;i++){
 const [x,y]=heartXY(TAU*(i-1)/520),[xx,yy]=heartXY(TAU*i/520);
 arcs.push(arcs[i-1]+Math.abs(x*yy-y*xx))
}
function heartSample(){
 let r=rnd()*arcs[520],lo=1,hi=520;
 while(lo<hi){let j=(lo+hi)>>1;if(arcs[j]<r)lo=j+1;else hi=j}
 return TAU*(lo-rnd())/520
}
const tree=[],lamps=[],ornaments=[],dust=[],sky=[],snow=[],sparks=[];
function point(a,r,y,size,img,type=0){
 const u=heartSample(),hd=Math.sqrt(rnd()),v=rnd()<.14?.988+.025*rnd():hd;
 let [xh,yh]=heartXY(u);
 return {x:sin(a)*r,z:cos(a)*r,y,size,img,type,phase:rnd()*TAU,speed:1.25+rnd()*2.5,
         hx:xh*25*v,hy:460-yh*24*v,hz:(rnd()-.5)*200*(1-hd),p:rnd()}
}
function radius(y){return 7+Math.pow(Math.max(.001,y/1000),.92)*378}
for(let tier=0;tier<18;tier++){
 const end=90+tier*50.1,r=radius(end),count=Math.ceil(9+r*.157);
 for(let i=0;i<count;i++){
  const a=(i+rnd()*.8)*TAU/count+tier*2.33,len=r*(.8+.23*rnd()),t=end+rnd()*25;
  const n=3+Math.floor(r/58);
  for(let j=0;j<n;j++){
   let f=.28+.72*j/(n-1),y=t-(1-f)*(.45*len+33)+sin(f*Math.PI)*16;
   let spr=point(a+(rnd()-.5)*.09,len*f,y,min(55,20+.14*r)*(1.12-.24*f),sprigs[(rnd()*8)|0]);
   spr.tan=sin(a)*.7;tree.push(spr);
  }
 }
}
for(let i=0;i<2950;i++){
 const y=54+910*Math.sqrt(rnd()),a=rnd()*TAU,rad=radius(y)*(.65+.4*Math.sqrt(rnd()));
 let obj=point(a,rad,y,1+rnd()**3*4,rnd()>.19?mote:flake,1);obj.alpha=.11+.86*rnd();dust.push(obj)
}
for(let i=0;i<465;i++){let y=58+896*Math.sqrt(rnd());lamps.push(point(rnd()*TAU,radius(y)*(.84+.24*rnd()),y,2+rnd()**2*4,mote,2))}
for(let i=0;i<162;i++){
 let y=75+870*Math.sqrt((i+.5)/162),p=point(i*2.39996+.21*rnd(),radius(y)*(.91+.13*rnd()),y,9+(6+rnd()*13)*Math.sqrt(y/1000),balls[[0,0,0,1,1,2,3,4][i%8]],3);
 ornaments.push(p)
}
const garland=[];
for(let i=0;i<=780;i++){
 let q=i/780,a=q*TAU*4.62-.95,y=71+865*q;
 let r=radius(y)*(1.048+.016*cos(3*a));
 let b=point(a,r,y+sin(a*2+.5)*12,2.9+rnd()*2.4,mote,4);b.i=i;garland.push(b)
}
for(let i=0;i<160;i++)sky.push([rnd(),rnd()*.81,rnd(),rnd()*TAU]);
for(let i=0;i<395;i++)snow.push([rnd(),rnd(),rnd()**2,rnd()*TAU,6+rnd()*26]);
let sx,sy;
function put(im,x,y,r,alpha=1){if(alpha<=.015)return;c.globalAlpha=clamp(alpha);c.drawImage(im,x-r,y-r,r*2,r*2)}
function starburst(x,y,amount,color,force=1){
 for(let i=0;i<amount;i++){
  const a=rnd()*TAU,v=(42+128*rnd())*force;
  sparks.push({x,y,vx:sin(a)*v,vy:cos(a)*v-29,born:T,life:.75+rnd()*1.4,col:color||[gold,amber,ice,pink][i%4],size:1.2+rnd()*3.5})
 }
}
function weather(){
 c.globalCompositeOperation='lighter';
 for(const [x,y,p,s] of sky){let v=(1+sin(s+T*(.5+p)))*.5;put(p>.88?sparkle:flake,x*W,y*H,(p>.88?4+p*v*6:1.8),.2+v*.65)}
 c.globalCompositeOperation='source-over';
}
function snowflakes(){
 for(let [x,y,p,s,v] of snow){
  let yy=((y*(H+50)+T*v*(.65+p*1.2))%(H+50))-27;
  let xx=((x*(W+110)+55+20*sin(s+T*.57)+T*(5+9*p))%(W+110))-55;
  const a=.28+.37*sin(s+T*.7)**2;
  put(p>.965?ice:flake,xx,yy,p>.965?5+p*4:.65+2.4*p,a*(p>.965?.55:1))
 }
}
function drawGift(x,y,k,flip,col,light,shade){
 c.save();c.translate(x,y);c.scale(k*flip,k);c.globalAlpha=1;
 const panel=c.createLinearGradient(-42,-80,23,-3);panel.addColorStop(0,light);panel.addColorStop(.5,col);panel.addColorStop(1,shade);
 path(c,[[-45,-65],[20,-59],[20,3],[-45,-4]],panel);
 path(c,[[20,-59],[48,-70],[48,-8],[20,3]],shade);
 path(c,[[-45,-65],[-20,-76],[48,-70],[20,-59]],light);
 path(c,[[-47,-67],[21,-61],[21,-49],[-47,-55]],col);
 path(c,[[21,-61],[50,-71],[50,-59],[21,-49]],shade);
 const ribbon=c.createLinearGradient(-22,0,-8,0);ribbon.addColorStop(0,'#c18331');ribbon.addColorStop(.52,'#ffe5a0');ribbon.addColorStop(1,'#e3a34f');
 path(c,[[-19,-65],[-7,-64],[-7,0],[-19,-1]],ribbon);
 path(c,[[-19,-65],[9,-75],[20,-74],[-7,-64]],'#ffdd8c');
 path(c,[[33,-66],[40,-69],[40,-5],[33,-3]],'#b16d2c');
 for(let i of [-1,1]){
  c.save();c.translate(0,-71);c.scale(i,1);c.beginPath();c.moveTo(0,0);c.bezierCurveTo(14,-32,44,-17,18,-5);c.lineTo(0,0);c.strokeStyle='#ffce6b';c.lineWidth=5;c.stroke();
  c.beginPath();c.moveTo(0,-1);c.quadraticCurveTo(15,-9,25,3);c.strokeStyle='#f1b44f';c.lineWidth=4;c.stroke();c.restore()
 }
 disk(c,0,-72,5,'#ffefb2');c.restore()
}
function drawTree(m){
 c.save();c.translate(C,Y);c.scale(S,S);
 const co=cos(theta),si=sin(theta),wave=(T%7)/1.9;
 function project(o){
  const x=o.x*co+o.z*si,z=o.z*co-o.x*si;
  let flat=1+z*.00019;
  o.u=x*flat*(1-m)+m*o.hx+sin(o.phase+T*1.9)*m*3;
  o.v=(o.y+z*.087)*(1-m)+m*o.hy+cos(o.phase+T*1.7)*m*3;
  o.depth=z*(1-m)+m*o.hz;o.f=flat;
  o.s=clamp(.5+z/(radius(o.y)*1.65))*(1-m)+m;
 }
 c.save();c.translate(0,1035);c.scale(1,.18);put(ice,0,0,645,.34);c.globalAlpha=.86;
 disk(c,0,0,543,gradient(c,0,0,543,[[0,'#031123'],[.6,'#041731b2'],[1,'#0a224000']]));c.globalCompositeOperation='lighter';
 put(amber,0,0,386,.55);c.restore();
 c.globalCompositeOperation='source-over';
 if(m<.97){
 c.globalAlpha=1-m;const core=c.createLinearGradient(0,60,0,950);core.addColorStop(0,'#164635');core.addColorStop(1,'#012727');
 path(c,[[0,51],[-325,930],[0,970],[325,930]],core);
 c.fillStyle='#4e3325';c.fillRect(-21,929,42,70)
 for(let o of tree){project(o);if(o.s<.20&&Math.abs(o.u)<radius(o.y)*.79)continue;
  let side=o.u/(radius(o.y)+5);const rr=o.size*1.32;
  c.globalAlpha=(1-m)*(.7+.3*o.s);
  c.setTransform(S*dpr,-side*S*dpr*.37,side*S*dpr*.66,S*dpr,(C+o.u*S)*dpr,(Y+o.v*S)*dpr);
  c.drawImage(o.img,-rr,-rr,2*rr,2*rr)
 }
 c.setTransform(S*dpr,0,0,S*dpr,C*dpr,Y*dpr)
 }
 c.globalCompositeOperation='lighter';
 for(let o of dust){project(o);if(o.s<.12)continue;
  let flicker=.54+.46*sin(o.phase+T*o.speed),boost=wave<1.4?max(0,1-7*Math.abs(wave-(1-o.y/1000))):0;
  put(m>.5&&o.p>.35?pink:o.img,o.u,o.v,o.size*(1.12+.84*boost+.77*m),o.s*o.alpha*(.37+.53*flicker+boost*.84+.32*m))
 }
 for(let o of lamps){
  project(o);if(o.s<.1)continue;
  let v=.54+.46*sin(o.phase+T*o.speed),boost=wave<1.4?max(0,1-6*Math.abs(wave-(1-o.y/1000))):0;
  let r=o.size*(.7+.5*v+boost*.66);
  put(m>.25?pink:amber,o.u,o.v,r*5.8,o.s*(.28+v*.42+.26*boost));put(mote,o.u,o.v,r,o.s*(.69+.31*v));
  if(o.p>.933)put(sparkle,o.u,o.v,r*4.2,o.s*v)
 }
 c.globalCompositeOperation='source-over';
 for(let o of ornaments){
  project(o);if(o.s<.18)continue;
  let size=o.size*o.f*(.69+.36*o.s)*(1-.45*m);
  put(o.img,o.u,o.v,size,clamp(o.s*1.44-.31));
 }
 c.globalCompositeOperation='lighter';
 let prev;
 for(let o of garland){
  project(o);
  const lit=.64+.35*sin(o.i*.18-T*2.4);
  if(o.s>.06){
   if(m<.26&&prev&&prev.s>.06){c.globalAlpha=(1-m*3.7)*o.s*.84;c.lineWidth=1.85;c.strokeStyle='#ffba41';c.beginPath();c.moveTo(prev.u,prev.v);c.lineTo(o.u,o.v);c.stroke()}
   put(m>.4?pink:amber,o.u,o.v,11+lit*6,o.s*.294);
   put(mote,o.u,o.v,o.size,o.s*.99);
   if(o.i%13===0)put(sparkle,o.u,o.v,15+lit*6,o.s*.95);
  }
  prev=o
 }
 // The golden dust orbit is flattened along the snowy ground.
 for(let i=0;i<520;i++){
   let offs=(i*21.698)%1,a=TAU*i/520+T*.16+.27*offs,r=372+offs*114+24*sin(a*3+T);
   let x=r*sin(a),y=1009+r*.121*cos(a)+sin(i*4.51+T)*12;
   let val=sin(i*932.48+T*1.5)*.4+.48;
   put(i%23?simpleStar:sparkle,x,y,(i%23?1.4+offs*2.6:10+offs*7),val*.79)
 }
 c.globalCompositeOperation='source-over';
 c.save();c.translate(0,39);c.shadowColor='#091321bc';c.shadowBlur=12*S*dpr;c.shadowOffsetY=3*S*dpr;
 drawGift(-210,996,1.06,1,'#942033','#d74440','#610d23');
 drawGift(-126,1011,.84,-1,'#177264','#33a08b','#113f37');
 drawGift(158,1006,.97,-1,'#bb2930','#e95340','#711827');
 drawGift(88,1015,.65,1,'#c98b38','#ffce7e','#895227');
 drawGift(-35,1023,1.34,-1,'#c32630','#ef6047','#791323');c.restore();
 c.globalCompositeOperation='lighter';
 const tw=hover?1.17:1+.045*sin(T*2),bright=1+.17*sin(T*2.7)+.35*max(0,1-(T-blinkAt));
 put(amber,0,0,185*tw,.56*bright);put(gold,0,0,92*tw,.61*bright);
 c.globalCompositeOperation='source-over';put(topper,0,0,65*tw,1);
 c.globalCompositeOperation='lighter';put(sparkle,0,-8,43*tw,.53);put(gold,0,0,128*tw,.29);
 for(let i=0;i<26;i++){let a=i*2.3999+T*.04,r=78+52*sin(i*232.3)**2;
 put(i%8?mote:sparkle,r*sin(a),r*cos(a)*.77,i%8?2.6:10,.56+.4*cos(i+T*1.8))}
 c.restore()
}
const simpleStar=mote;
function render(){
 c.setTransform(dpr,0,0,dpr,0,0);c.globalAlpha=1;c.clearRect(0,0,W,H);weather();
 const age=T-heartAt;
 const m=smooth(age/1.45)*(1-smooth((age-5.2)/1.45));
 drawTree(m);snowflakes();c.globalCompositeOperation='lighter';
 for(let i=sparks.length-1;i>=0;i--){let s=sparks[i],a=T-s.born,q=a/s.life;if(q>=1){sparks.splice(i,1);continue}
  let x=s.x+s.vx*a/(1+.5*a),y=s.y+s.vy*a/(1+.5*a)+53*a*a;
  put(s.col,x,y,s.size*3.7,(1-q)*.65);put(i%5?mote:sparkle,x,y,i%5?s.size:s.size*3,1-q*q)
 }
 c.globalCompositeOperation='source-over';c.globalAlpha=1;
}
let announced=false,fire1=false,fire2=false;
const hint=$('#hint'),defaultHint=hint.textContent;
function animate(now){
 if(!last)last=now;
 const dt=min(.2,(now-last)/1000);if(dt<.0155){requestAnimationFrame(animate);return}last=now;
 if(!paused&&!document.hidden&&!$('#letter').open){
  T+=dt;
  if(!drag){theta+=(.082+velocity)*dt;velocity*=Math.exp(-dt*3.15)}
  if(announced){let age=T-heartAt;
   if(age>1.1&&!fire1){fire1=true;starburst(C-320*S,Y+280*S,84,gold,1.2)}
   if(age>1.66&&!fire2){fire2=true;starburst(C+330*S,Y+210*S,84,pink,1.15)}
   if(age>6.74){announced=false;hint.textContent=defaultHint}
  }
  render();
 }
 requestAnimationFrame(animate)
}
function setPause(value){
 paused=value;document.body.classList.toggle('still',paused);
 const p=$('#pause');p.setAttribute('aria-pressed',String(paused));p.title=paused?'继续动画':'暂停动画';p.setAttribute('aria-label',p.title);

 render()
}
function wish(){
 heartAt=T-(paused?2:0);blinkAt=T;announced=true;fire1=false;fire2=false;
 if(!paused)starburst(C,Y,93,gold,1.05);
 hint.textContent=paused?'点一下圣诞树，回到雪夜':'这一颗心，送给猪猪鱼';
 window.chimes([72,76,79,84,88]);render();
}
const star=$('#star');
star.onclick=()=>{if(paused&&announced){announced=false;heartAt=-100;hint.textContent=defaultHint;render()}else wish()};
star.onpointerenter=()=>{hover=true;render()};star.onpointerleave=()=>{hover=false;render()};
$('#pause').onclick=()=>setPause(!paused);
cv.addEventListener('pointerdown',e=>{
  if(e.button!==0||drag)return;
  cv.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,start:e.clientX,y:e.clientY,time:e.timeStamp};dragged=false;velocity=0;cv.style.cursor='grabbing'
});
cv.addEventListener('pointermove',e=>{
 if(!drag){cv.style.cursor=Math.abs(e.clientX-C)<S*430&&e.clientY>Y?'grab':'default';return}
 if(e.pointerId!==drag.id)return;
 let dx=e.clientX-drag.x;
 if(Math.abs(e.clientX-drag.start)+Math.abs(e.clientY-drag.y)>5)dragged=true;
 let delta=dx/(S*330);
 theta+=delta;velocity=clamp(.6*velocity+.4*delta*1000/max(12,e.timeStamp-drag.time),-4.5,4.5);
 if(!paused&&dragged&&sparks.length<120)starburst(e.clientX,e.clientY,2,gold,.32);
 drag.x=e.clientX;drag.time=e.timeStamp;if(paused)render()
});
cv.onpointerup=e=>{
 if(!drag||e.pointerId!==drag.id)return;
 if(!dragged){
  if(Math.abs(e.clientX-C)<375*S&&e.clientY>base-105*S&&e.clientY<base+65*S)openGift();
  else if(announced&&paused)star.onclick();
  else if(!paused){starburst(e.clientX,e.clientY,38,null,.8);window.chimes([[72,76],[76,79],[79,84],[81,88]][Math.floor(rnd()*4)])}
 }
 drag=null;cv.style.cursor='grab'
};
cv.onlostpointercapture=cv.onpointercancel=()=>{drag=null};
const letter=$('#letter');
const wishes=[
 ['我和圣诞树约好了，<br>每隔七秒，它就会替我<br>悄悄为你亮一次灯。','这样，你一抬头，就会想起<br>有人在很认真地祝你快乐。','圣诞快乐，岁岁有鱼！'],
 ['小猫把四叶草举了一路，<br>舍不得放进口袋，<br>怕把你的好运气压皱了。','愿你等的车刚好到站，<br>想吃的蛋糕还剩最后一块。','最后一块，当然归你。'],
 ['今晚的烦心事，<br>就交给窗外的雪吧。<br>它会一片一片，轻轻盖好。','你只管往被窝里缩一缩，<br>做一个不舍得醒来的梦。','晚安，明天见。'],
 ['冬天有点长，<br>我给你留了靠窗的位置，<br>还有一杯热乎乎的可可。','等你慢慢喝完，<br>我们再一起去踩新雪。','第一串脚印，留给你。']
];
const tabs=Array.from(document.querySelectorAll('.wishes button'));
tabs.forEach((b,i)=>b.onclick=()=>{
 tabs.forEach((item,j)=>item.setAttribute('aria-pressed',String(i===j)));
 let [a,d,f]=wishes[i];$('#note').innerHTML='<p>'+a+'</p><p>'+d+'</p><strong>'+f+'</strong>';
 if(!paused)$('#note').animate([{opacity:.35,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:300,easing:'ease-out'});
 window.chimes([[72,76],[74,79],[76,81],[79,84]][i])
});
function openGift(){if(!letter.open){letter.showModal();window.chimes([67,72,76,79]);$('.close').focus({preventScroll:true})}}
$('#sprite').onclick=$('#gift').onclick=openGift;
$('.close').onclick=()=>letter.close();letter.onclick=e=>{if(e.target===letter)letter.close()};
$('#heart').onclick=()=>{letter.close();wish()};
window.addEventListener('keydown',e=>{
 if(letter.open)return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){theta+=(e.key==='ArrowLeft'?-1:1)*.33;render();e.preventDefault()}
});
window.addEventListener('resize',resize);document.fonts.ready.then(resize);
resize();setPause(paused);requestAnimationFrame(animate);
})();
