(() => {
'use strict';
const $=s=>document.querySelector(s);
const scene=$('#scene'), cv=$('#magic');
let c=cv.getContext('2d',{alpha:true});
const TAU=Math.PI*2, sin=Math.sin,cos=Math.cos, max=Math.max,min=Math.min;
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(v,hi));
const smooth=t=>(t=clamp(t),t*t*(3-2*t));
let seed=122525;
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
let W,H,dpr,C,Y,S,base,theta=.54,velocity=0,T=0,blinkAt=-100,last=0,hover=false,drag=null,dragged=false;
let side,mode='idle',modeAt=0,light=1,opening=true,introAt=0,form=0,fromForm=0,shapeAt=-100,shapeDelay=0,cycle=0;
let finale=0,step=-1,catMood=-90,catDrag=null,catBack=null,catSpot=null,asleepAt=-100;
let personal='',savedAt=-100,magicDay=0,tab=0,found=0,messageUntil=0,burstStep=0,freeze=false,noticeUntil=0,stepTick=-1;
let idleAt=0,treeShot=false,trackEdge=0;
const themes=['joy','luck','dream','company'];
const hint=$('#hint'),normalHint=hint.textContent,cat=$('#sprite'),bubble=$('#bubble'),star=$('#star');
const letter=$('#letter'),book=$('#book'),calendar=$('#calendar'),wishBox=$('#wishBox');
const alpha=(n)=>clamp(n);
const audio=name=>window.winterSound?.(name);
function read(key,fallback){try{return localStorage.getItem('noel26-'+key)??fallback}catch{return fallback}}
function save(key,value){try{localStorage.setItem('noel26-'+key,value);return true}catch{return false}}
function say(txt,seconds=5){hint.textContent=txt;messageUntil=T+seconds}
function speak(txt,hold=3){bubble.textContent=txt;noticeUntil=T+hold}
function block(){return freeze||document.querySelector('dialog[open]')}
const clampIndex=(n,l)=>Number.isInteger(n)&&n>=0&&n<l?n:0;
let paused=matchMedia('(prefers-reduced-motion:reduce)').matches;
const words=$('#words');words.innerHTML=Array.from(words.textContent).map((s,i)=>'<span style="--n:'+i+'">'+s+'</span>').join('');
function resize(){
 W=scene.clientWidth;H=scene.clientHeight;dpr=min(devicePixelRatio||1,1.8,Math.sqrt(3100000/(W*H)));
 cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
 side=matchMedia('(max-height:560px) and (orientation:landscape)').matches;
 C=W*(side?.67:.5);
 const b=$('#greeting').getBoundingClientRect();
 trackEdge=side?H*.97:$('.main-actions').getBoundingClientRect().top-5;
 base=side?H*.845:min(H*.815,trackEdge+5-H*.045);
 Y=side?H*.116:max(b.bottom+.061*H,H*.257);
 S=max(.08,min((base-Y)/1000,W/(side?1550:975)));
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
 const co=cos(theta),si=sin(theta),wave=((T-introAt+3.4)%7)/1.9;
 const illuminate=y=>treeShot||!opening?1:.025+.975*smooth((light*1.23-1+y*.001)*5.4);
 function project(o){
  const x=o.x*co+o.z*si,z=o.z*co-o.x*si;
  let flat=1+z*.00019;
  let xx=x*flat,yy=o.y+z*.087;
  if(m>.0001&&o.type){
   const target=form>1?o.targets[form]:null;
   const tx=target?target[0]:o.hx, ty=target?target[1]:o.hy;
   if(fromForm && cross<1){
    const old=fromForm>1?o.targets[fromForm]:null;
    xx=old?old[0]:o.hx;yy=old?old[1]:o.hy;
   }
   const k=fromForm&&cross<1?cross:m;
   const f=k*(1-k), wiggle=sin(o.phase+T*1.4);
   o.u=xx+(tx-xx)*k+f*240*cos(o.phase+T)+k*wiggle*1.9;
   o.v=yy+(ty-yy)*k+f*265*sin(o.phase+T)+k*1.6*cos(o.phase+T);
  }else{o.u=xx;o.v=yy}
  o.lit=illuminate(o.y);
  o.depth=z*(1-m)+m*o.hz;o.f=flat;
  o.s=clamp(.5+z/(radius(o.y)*1.65))*(1-m)+m;
 }
 c.save();c.translate(0,1035);c.scale(1,.18);put(ice,0,0,645,.34);c.globalAlpha=.86;
 disk(c,0,0,543,gradient(c,0,0,543,[[0,'#031123'],[.6,'#041731b2'],[1,'#0a224000']]));c.globalCompositeOperation='lighter';
 put(amber,0,0,386,.56*light);c.restore();
 c.globalCompositeOperation='source-over';
 if(m<.995){
 c.globalAlpha=1-m;const core=c.createLinearGradient(0,60,0,950);core.addColorStop(0,'#164635');core.addColorStop(1,'#012727');
 path(c,[[0,51],[-325,930],[0,970],[325,930]],core);
 c.fillStyle='#4e3325';c.fillRect(-21,929,42,70)
 for(let o of tree){project(o);if(o.s<.20&&Math.abs(o.u)<radius(o.y)*.79)continue;
  let side=o.u/(radius(o.y)+5);const rr=o.size*1.32;
  c.globalAlpha=(1-m)*(1-m)*(.7+.3*o.s);
  c.setTransform(S*dpr,-side*S*dpr*.37,side*S*dpr*.66,S*dpr,(C+o.u*S)*dpr,(Y+o.v*S)*dpr);
  c.drawImage(o.img,-rr,-rr,2*rr,2*rr)
 }
 c.setTransform(S*dpr,0,0,S*dpr,C*dpr,Y*dpr)
 }
 c.globalCompositeOperation='lighter';
 for(let o of dust){project(o);if(o.s<.12)continue;
  let flicker=.54+.46*sin(o.phase+T*o.speed),boost=wave<1.4?max(0,1-7*Math.abs(wave-(1-o.y/1000))):0;
  put(form===1&&m>.5&&o.p>.35?pink:o.img,o.u,o.v,o.size*(1.16+.98*boost+(form===3?1.25:form===4?.48:.82)*m),o.lit*o.s*o.alpha*(.38+.53*flicker+boost*.84+.48*m))
 }
 for(let o of lamps){
  project(o);if(o.s<.1)continue;
  let v=.54+.46*sin(o.phase+T*o.speed),boost=wave<1.4?max(0,1-6*Math.abs(wave-(1-o.y/1000))):0;
  let r=o.size*(.7+.5*v+boost*.66);
  put(m>.3?shapeGlows[form]:amber,o.u,o.v,r*(form>=3&&m>.5?3.5:5.8),o.lit*o.s*(.28+v*.42+.26*boost));put(mote,o.u,o.v,r,o.lit*o.s*(.69+.31*v));
  if(o.p>.933)put(sparkle,o.u,o.v,r*4.2,o.lit*o.s*v)
 }
 c.globalCompositeOperation='source-over';
 for(let o of ornaments){
  project(o);if(o.s<.18)continue;
  let size=o.size*o.f*(.69+.36*o.s)*(1-.45*m);
  if(m>.6&&form>1){put(mote,o.u,o.v,size*.67,o.s);continue}
  const candy=!treeShot&&mode==='joy'&&o.p>.49;
  put(candy?candies[o.p>.75?1:0]:o.img,o.u,o.v,size*(candy?1.32:1),clamp(o.s*1.44-.31)*(.51+.49*o.lit));
 }
 c.globalCompositeOperation='lighter';
 let prev;
 for(let o of garland){
  project(o);
  const lit=.64+.35*sin(o.i*.18-T*2.4);
  if(o.s>.06){
   if(m<.26&&prev&&prev.s>.06){c.globalAlpha=(1-m*3.7)*o.s*.84*o.lit;c.lineWidth=1.85;c.strokeStyle='#ffba41';c.beginPath();c.moveTo(prev.u,prev.v);c.lineTo(o.u,o.v);c.stroke()}
   put(m>.4?shapeGlows[form]:amber,o.u,o.v,11+lit*6,o.s*.294*o.lit);
   put(mote,o.u,o.v,o.size,o.s*.99*o.lit);
   if(o.i%13===0)put(sparkle,o.u,o.v,15+lit*6,o.s*.95*o.lit);
  }
  prev=o
 }
 // The golden dust orbit is flattened along the snowy ground.
 for(let i=0;i<520;i++){
   let offs=(i*21.698)%1,a=TAU*i/520+T*.16+.27*offs,r=372+offs*114+24*sin(a*3+T);
   let x=r*sin(a),y=1009+r*.121*cos(a)+sin(i*4.51+T)*12;
   let val=sin(i*932.48+T*1.5)*.4+.48;
   put(i%23?simpleStar:sparkle,x,y,(i%23?1.4+offs*2.6:10+offs*7),val*.79*light)
 }
 c.globalCompositeOperation='source-over';
 c.save();c.translate(0,39);c.shadowColor='#091321bc';c.shadowBlur=12*S*dpr;c.shadowOffsetY=3*S*dpr;
 drawGift(-210,996,1.06,1,'#942033','#d74440','#610d23');
 drawGift(-126,1011,.84,-1,'#177264','#33a08b','#113f37');
 drawGift(158,1006,.97,-1,'#bb2930','#e95340','#711827');
 drawGift(88,1015,.65,1,'#c98b38','#ffce7e','#895227');
 drawGift(-35,1023,1.34,-1,'#c32630','#ef6047','#791323');c.restore();
 c.globalCompositeOperation='lighter';
 const starLight=illuminate(0),tw=hover?1.17:1+.045*sin(T*2),bright=starLight*(1+.17*sin(T*2.7)+.35*max(0,1-(T-blinkAt)));
 put(amber,0,0,185*tw,.56*bright);put(gold,0,0,92*tw,.61*bright);
 c.globalCompositeOperation='source-over';put(topper,0,0,65*tw,.27+.73*starLight);
 c.globalCompositeOperation='lighter';put(sparkle,0,-8,43*tw,.53*starLight);put(gold,0,0,128*tw,.29*starLight);
 for(let i=0;i<26;i++){let a=i*2.3999+T*.04,r=78+52*sin(i*232.3)**2;
 put(i%8?mote:sparkle,r*sin(a),r*cos(a)*.77,i%8?2.6:10,(.56+.4*cos(i+T*1.8))*starLight)}
 c.restore()
}
const simpleStar=mote;
// Shape targets are sampled once in tree coordinates. One particle keeps its identity throughout the flight.
let cross=1;
const mint=halo('77,242,158');
const shapeGlows=[amber,pink,mint,amber,gold];
const candies=['#cc2034','#429f87'].map(col=>sprite(86,g=>{
 g.rotate(-.42);for(let d of [-1,1]){path(g,[[d*.27,0],[d*.93,-.4],[d*.85,.4]],col);path(g,[[d*.28,0],[d*.92,-.08],[d*.86,.17]],'#ffe894')}
 disk(g,0,0,.56,'#fff0d2');
 for(let i=0;i<6;i++){g.rotate(TAU/6);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(.34,-.2,.54,-.12);g.arc(0,0,.55,-.21,.3);g.quadraticCurveTo(.25,.06,0,0);g.fillStyle=col;g.fill()}
 disk(g,-.19,-.25,.11,'#ffffffad')
}));
function shapePixels(paint,w,h){
 const tile=document.createElement('canvas');tile.width=500;tile.height=500;
 const g=tile.getContext('2d',{willReadFrequently:true});g.fillStyle=g.strokeStyle='#fff';paint(g);
 const p=g.getImageData(0,0,500,500).data,dots=[];
 for(let i=0;i<p.length;i+=4)if(p[i+3]>85)dots.push([((i/4)%500-250)*w/500,460+(Math.floor(i/2000)-250)*h/500]);
 return dots
}
const leaves=shapePixels(g=>{
 g.translate(250,221);
 g.beginPath();g.moveTo(0,4);g.bezierCurveTo(-35,162,56,181,94,229);g.lineWidth=11;g.lineCap='round';g.stroke();
 for(let i=0;i<4;i++){
  g.save();g.rotate(Math.PI*.5*i-.4);g.beginPath();g.moveTo(0,-10);g.bezierCurveTo(-173,-116,-73,-246,0,-183);g.bezierCurveTo(73,-246,173,-116,0,-10);g.fill();
  g.globalCompositeOperation='destination-out';g.beginPath();g.moveTo(0,-14);g.quadraticCurveTo(-11,-56,0,-116);g.lineWidth=7;g.stroke();g.restore()
 }
},940,920);
const catPoints=shapePixels(g=>{
 g.translate(-15,6);g.scale(1.4,1.4);g.lineJoin=g.lineCap='round';
 for(let d of ['tail','body','head','flower']){
  const q=new Path2D(window.catRig[d]);g.globalCompositeOperation='destination-out';g.fill(q);g.globalCompositeOperation='source-over';g.lineWidth=8;g.stroke(q)
 }
 g.lineWidth=6;g.stroke(new Path2D('M274 182l-15 7 15 9 M212 187q8 10 14 4q10 8 16 6 M182 206L175 260q12 11 22 0l3-30M131 84l5 15M179 111l-12 7M154 157l6 9M112 139l-13 6'));
 starshape(g,143,129,12,4,.33,'#fff');
},899,899);
const namePoints=shapePixels(g=>{
 g.textAlign='center';g.textBaseline='middle';g.font='bold 148px "Songti SC","Noto Serif CJK SC",serif';
 g.fillText('猪猪鱼',250,250,465);
},956,956);
const allLights=[...lamps,...ornaments,...garland,...dust];
for(const p of allLights){
 p.targets=[null,null,...[leaves,catPoints,namePoints].map(arr=>arr[Math.floor(rnd()*arr.length)]||[p.hx,p.hy])];
}
const blooms=Array.from({length:105},(_,i)=>({x:rnd(),y:.803+.202*rnd(),size:.36+.85*rnd(),on:rnd(),a:rnd()*TAU}));
const blossom=sprite(88,g=>{
 for(let i=0;i<5;i++){
  g.rotate(TAU/5);g.beginPath();g.ellipse(0,-.49,.237,.461,0,0,TAU);g.fillStyle=gradient(g,0,-.18,.74,[[0,'#93b6ae'],[.68,'#fffbd6'],[1,'#fff']]);g.fill()
 }
 disk(g,0,0,.24,'#f9b836');disk(g,-.07,-.07,.118,'#fffce1')
});
function garden(amount){
 c.save();
 for(const f of blooms){
  const x=W*f.x,y=H*f.y,k=smooth((amount-.48*Math.abs(2*f.x-1)-.29*f.on)*4.28);
  if(k<.01||Math.abs(x-C)<S*225&&y<base+60*S)continue;
  let s=(H*.0175+2)*k*f.size*(.43+3.5*(f.y-.8));
  c.save();c.translate(x,y);c.rotate(.24*sin(f.a+T));
  c.strokeStyle='#689b83';c.globalAlpha=.84;c.lineWidth=s*.1;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-s*.6,-s*.52,0,-s*1.45);c.stroke();
  c.fillStyle='#7caa92';c.beginPath();c.ellipse(-s*.53,-s*.47,s*.58,s*.2,.68,0,TAU);c.fill();
  put(gold,0,-s*1.5,s*2.4,.31*k);put(blossom,0,-s*1.5,s,k);c.restore()
 }
 c.restore()
}
function paw(x,y,r,degrees,ink=false){
 c.save();c.translate(x,y);c.rotate(degrees);c.scale(r,r*.62);c.globalAlpha=.8;
 c.shadowColor='#bbdfff';c.shadowOffsetY=1;c.shadowBlur=1;
 const color=ink?'#cbe6f4':'#21456a';
 disk(c,0,.08,.48,color);
 for(let a of [-1.1,-.37,.37,1.1])disk(c,.71*sin(a),-.68*cos(a)-.13,.193,color);
 c.restore()
}
function pairOfTracks(age){
 const steps=clamp(Math.round(W/18),16,48),end=paused?steps:Math.min(steps,Math.floor(age*steps/4.4));
 const bottom=trackEdge;
 const top=base+S*78,mid=(top+bottom)*.5,space=clamp((bottom-top)*.24,4,11);
 for(let n=0;n<end;n++){
  const k=n/(steps-1),x=.073+.854*k,y=mid+space*(.56*sin(6*k)+(n%2?.21:-.21));
  for(let d of [-1,1]){let xx=W*x,yy=y+d*space;
   paw(xx,yy,(d>0?.8:1)*clamp(space*.84,3.7,9),1.65,d>0)
  }
 }
}
function drawStarWish(){
 if(!personal||opening||mode==='finale')return;
 const age=T-savedAt,k=smooth(age/1.8),u=side?.82:.823;
 const x=W*(.5+(u-.5)*k)+sin(k*Math.PI)*.16*W,y=H*(.73-.46*k)-.18*H*sin(k*Math.PI);
 c.save();c.globalCompositeOperation='lighter';
 put(gold,x,y,38+sin(T*2.4)*6,.56);put(sparkle,x,y,17+3*sin(T*2),1);
 if(!paused&&age<1.42&&sparks.length<120)starburst(x,y,1,gold,.32);
 c.restore()
}
function renderCat(age){
 const intro=opening?clamp((T-introAt)/2.61):1;
 const end=mode==='finale',walking=intro<1||end&&age<2.1, jump=opening?Math.max(0,sin(Math.PI*clamp((T-introAt-2.18)/.76))):0;
 let home=C+S*333,ground=base-31*S,xx=home+(W+108*S-home)*(1-smooth(intro)),yy=ground-jump*S*123;
 let incline=1,shy=1-smooth((T-catMood)/1.2),lift=jump;
 const nap=mode==='dream'?smooth((age-.35)/1.58):0;
 let sleep=nap;
 if(end){
  const k=smooth(age/2);xx=home-150*S*k;yy=ground+k*22*S;lift=1-smooth((age-2)/.7)
 }else if(mode==='dream'){
  const mx=W*(side?.55:.218),my=H*(side?.32:.306);
  xx=home+(mx-home)*nap;yy=ground+(my-ground)*nap-sin(nap*Math.PI)*59*S;
  if(nap>.01){
   c.save();c.globalAlpha=nap;c.translate(mx,my+55*S);c.rotate(-.23);c.scale(S,S);put(gold,0,0,242,.48*nap);
   c.globalAlpha=nap;c.fillStyle='#ffdfa1';c.beginPath();c.moveTo(-119,-96);c.bezierCurveTo(-112,54,58,69,127,-55);c.bezierCurveTo(65,123,-160,90,-119,-96);c.fill();c.restore()
  }
 }else if(catDrag||catBack||catSpot){
  const v=catDrag||catBack||catSpot;
  let k=catDrag?0:catSpot&&!catBack?0:smooth((T-v.time)/.68);
  if(v===catSpot&&T>v.time+3){catSpot=null;catBack={x:v.x,y:v.y,time:T}}
  xx=v.x+(home-v.x)*k;yy=v.y+(ground-v.y)*k-sin(k*Math.PI)*54*S;
  if(k===1)catBack=null;
 }else if(T-idleAt>23){
  sleep=smooth((T-idleAt-23)/1.25)*(1-smooth((T-idleAt-29)/1.3));if(T-idleAt>31)idleAt=T;
 }
 if(opening||(T-introAt<7&&!end)){
  for(let i=0;i<13;i++){
   let a=i/13;if(a>smooth(intro))break;
   paw(W-(W-home)*a,base+S*(58+(i%2?10:-10)),S*(11+4*a),-1.5)
  }
 }
 c.save();c.translate(xx,yy+85*S);c.scale(1,.21);c.globalAlpha=.77;disk(c,0,0,123*S,gradient(c,0,0,123*S,[[0,'#05142ce8'],[1,'#0b194000']]));c.restore();
 cat.style.left=xx+'px';cat.style.top=yy+'px';
 window.catRig.set(T,walking?1:0,shy,sleep,end?smooth((age-1.6)/.9)*(1-smooth((age-3.3))):0,lift,incline);
 if(sleep>.55){
  c.save();c.font='italic 20px Georgia';c.fillStyle='#fff3c1';c.globalAlpha=.8*sleep;
  c.fillText('z',xx+65*S,yy-67*S+4*sin(T*2));c.font='italic 13px Georgia';c.fillText('z',xx+94*S,yy-90*S+3*cos(T*2));c.restore()
 }
 if(T<noticeUntil&&!end&&!opening){
  const hw=Math.min(W/2-4,bubble.offsetWidth*.5+10);
  bubble.style.left=clamp(xx,hw,W-hw)+'px';bubble.style.top=max(60,yy-109*S)+'px';bubble.style.opacity=1
 }else bubble.style.opacity=0
}
function drawHangingPhotos(m){
 const gallery=$('.memory-hooks');if(!gallery.childElementCount)return;
 const pos=[[-90,675],[89,824],[41,450]];
 Array.from(gallery.children).forEach((button,i)=>{
  const [dx,y]=pos[i],x=C+S*(dx+sin(theta+i)*34);
  button.style.left=x+'px';button.style.top=Y+y*S+'px';button.style.setProperty('--rotate',(sin(T*1.32+i)*4+dx*.032)+'deg')
 });
 gallery.style.visibility=(m>.12||opening||mode==='finale')?'hidden':'visible'
}
window.globeTree=()=>{
 const out=document.createElement('canvas');out.width=out.height=896;
 const old=[c,C,Y,S,dpr,light,treeShot];
 try{c=out.getContext('2d');C=448;Y=896*.11;S=896*.78/1000;dpr=1;light=1;treeShot=true;drawTree(0)}
 finally{[c,C,Y,S,dpr,light,treeShot]=old}
 return out
};

const lines=[
 ['我和圣诞树约好了，<br>每隔七秒，它就会替我<br>悄悄为你亮一次灯。','这样，你一抬头，就会想起<br>有人在很认真地祝你快乐。','圣诞快乐，岁岁有鱼！'],
 ['小猫把四叶草举了一路，<br>舍不得放进口袋，<br>怕把你的好运气压皱了。','愿你等的车刚好到站，<br>想吃的蛋糕还剩最后一块。','最后一块，当然归你。'],
 ['今晚的烦心事，<br>就交给窗外的雪吧。<br>它会一片一片，轻轻盖好。','你只管往被窝里缩一缩，<br>做一个不舍得醒来的梦。','晚安，明天见。'],
 ['冬天有点长，<br>我给你留了靠窗的位置，<br>还有一杯热乎乎的可可。','等你慢慢喝完，<br>我们再一起去踩新雪。','第一串脚印，留给你。']
];
const moods=['小猫把糖果挂满了树枝','快看，流星正从极光里落下来','嘘，小猫在月亮上睡着了','你走慢一点，等等我的脚印'];
const shapeNames=['圣诞树','这一颗心，送给猪猪鱼','四片叶子，四份好运','是那只跋山涉水的小猫呀','今晚的星星会写你的名字'];
const tabs=Array.from(document.querySelectorAll('.wishes button'));
function transform(n,delay=0){
 const age=T-shapeAt;
 fromForm=form&&age>1.1&&age<5.8?form:0;form=n;shapeAt=T+delay-(paused?2.4:0);burstStep=0;
 if(!delay&&n){blinkAt=T;if(!paused)starburst(C,Y,62,gold,.83)}
}
function morph(){
 const age=T-shapeAt;
 cross=smooth(age/1.32);
 if(form===0)return 0;
 if(mode==='finale')return cross;
 if(age>7.4){fromForm=0;form=0;return 0}
 return (fromForm?1:cross)*(1-smooth((age-5.85)/1.5));
}
function nextShape(){
 if(mode==='finale')return;
 if(opening)endIntro();
 cycle=(cycle+1)%5;
 if(!cycle){shapeAt=T-5.87;fromForm=0;if(paused)form=0}
 else transform(cycle);
 say(shapeNames[cycle],6.2);
 window.chimes([72,76,79,84,88]);render()
}
function showMode(name){
 mode=name;modeAt=T;catBack=catDrag=catSpot=null;idleAt=T;catMood=T;
 if(mode==='journey')mode='idle';
 if(mode!=='finale')finale=0;
}
function render(){
 if(!W||!H)return;
 const age=T-modeAt,oa=T-introAt;
 light=opening?smooth((oa-2.04)/1.82):1;
 finale=mode==='finale'?smooth((age-2.18)/3.1):0;
 c.setTransform(dpr,0,0,dpr,0,0);c.globalAlpha=1;c.clearRect(0,0,W,H);
 window.winterSky(c,{w:W,h:H,t:T,cx:C,base,scale:S,mode,age,light,finale,paused});
 weather();
 if(mode==='company')pairOfTracks(age);
 const m=morph();drawTree(m);
 if(finale>0)garden(finale);
 if(mode==='finale'){
  $('#outro').style.setProperty('--show',smooth((age-2.45)/1.45));
  if(age>1.6){c.save();c.translate(C+S*89,base+S*32);c.scale(S,S);
   let k=smooth((age-1.6)/.96);put(mint,0,-64*k,135*k,.66);
   c.globalAlpha=k;c.strokeStyle='#ceff9d';c.lineWidth=4;c.beginPath();c.moveTo(0,0);c.lineTo(0,-72*k);c.stroke();
   c.fillStyle='#c1e892';for(let i=0;i<4;i++){c.save();c.translate(0,-72*k);c.rotate(i*Math.PI/2+.5);c.scale(k,k);c.fill(new Path2D('M0 0C-34 -37 -9 -58 0 -46C15 -58 33 -35 0 0Z'));c.restore()}c.restore()}
 }
 if(magicDay===1&&mode!=='finale'){c.save();c.translate(C-282*S,base+5*S);c.scale(S,S);put(balls[0],0,0,55);
  c.strokeStyle='#74422b';c.lineWidth=6;c.beginPath();c.moveTo(0,-38);c.lineTo(10,-64);c.stroke();c.fillStyle='#8ea550';c.beginPath();c.ellipse(-10,-55,17,7,.45,0,TAU);c.fill();c.restore()}
 if(magicDay===4&&mode!=='finale'){garden(.88)}
 drawStarWish();drawHangingPhotos(m);renderCat(age);
 snowflakes();c.globalCompositeOperation='lighter';
 for(let i=sparks.length-1;i>=0;i--){let s=sparks[i],a=T-s.born,q=a/s.life;if(q>=1){sparks.splice(i,1);continue}
  let x=s.x+s.vx*a/(1+.5*a),y=s.y+s.vy*a/(1+.5*a)+53*a*a;
  put(s.col,x,y,s.size*3.7,(1-q)*.65);put(i%5?mote:sparkle,x,y,i%5?s.size:s.size*3,1-q*q)
 }
 c.globalCompositeOperation='source-over';c.globalAlpha=1
}
function updateClock(){
 const age=T-modeAt,sa=T-shapeAt;
 if(opening){
  const elapsed=T-introAt;
  if(elapsed>3.68&&step<1){step=1;starburst(C,Y,95,gold);window.chimes([72,76,79,84])}
  if(elapsed<2.3&&Math.floor(elapsed*4)!==stepTick){stepTick=Math.floor(elapsed*4);audio('step')}
  if(elapsed>=4.02)endIntro();
 }
 if(mode==='finale'){
  if(age>=2.2&&step===0){step=1;audio('bloom');starburst(C+S*100,base,80,mint,.74)}
  if(age>=4.4&&step===1){step=2;audio('finish')}
 }
 if(form&&sa>1.04&&burstStep===0){burstStep=1;starburst(C-314*S,Y+256*S,56,gold,1.1)}
 if(form&&sa>1.53&&burstStep===1){burstStep=2;starburst(C+308*S,Y+214*S,65,shapeGlows[form],1.16)}
 if((magicDay===2||magicDay===3&&age>5||mode==='finale'&&age>4)&&T>nextFire){
  nextFire=T+1.6+rnd()*1.9;
  const dx=(rnd()>.5?.82:.18)+.11*(rnd()-.5);starburst(W*dx,H*(.22+rnd()*.32),85,null,min(1.34,W/610))
 }
 if(magicDay===3&&mode!=='finale'&&age<6)hint.textContent=age<5?'一起倒数　'+Math.ceil(5-age):'新年快乐，猪猪鱼！';
 if(messageUntil>0&&T>messageUntil&&mode!=='finale'){
  messageUntil=0;hint.textContent=found===15&&!endingSeen?'四片叶子都亮了，快看看第五个愿望':normalHint
 }
}
let nextFire=0;
function animate(now){
 const dt=last?min(.25,(now-last)/1000):0;
 if(!last||dt>=.016){
  last=now;
  if(!paused&&!document.hidden&&!block()){
   T+=dt;
   if(!drag){theta+=(.078+velocity)*dt;velocity*=Math.exp(-dt*3.15)}
   updateClock();render()
  }
 }
 requestAnimationFrame(animate)
}
function endIntro(){
 if(!opening)return;
 opening=false;light=1;document.body.classList.remove('opening');save('intro','yes');idleAt=T;
 if(magicDay&&mode==='idle')visitDate(magicDay);
 if(found===15&&!endingSeen)say('小猫还藏了一个愿望，打开看看吧',7);
 render()
}
function startIntro(){
 if(mode==='finale')leaveEnding();
 showMode('idle');form=fromForm=0;step=-1;opening=true;stepTick=-1;introAt=T;noticeUntil=0;messageUntil=0;
 document.body.classList.add('opening');
 if(paused)endIntro();else render()
}
function setPause(value){
 paused=value;if(paused&&opening)endIntro();
 if(paused&&mode==='finale'){modeAt=T-7.1;shapeAt=T-2;step=2}
 document.body.classList.toggle('still',paused);
 const p=$('#pause');p.setAttribute('aria-pressed',String(paused));p.title=paused?'继续动画':'暂停动画';p.setAttribute('aria-label',p.title);render()
}
$('#skipStory').onclick=endIntro;$('#replay').onclick=()=>{book.close();setPause(false);startIntro()};
star.onclick=nextShape;star.onpointerenter=()=>{hover=true;render()};star.onpointerleave=()=>{hover=false;render()};
$('#pause').onclick=()=>setPause(!paused);
let endingSeen=read('ending','')==='yes';
function showFinale(){
 if(found!==15)return;
 if(letter.open)letter.close();if(book.open)book.close();
 showMode('finale');document.body.classList.add('ending');step=0;
 endingSeen=true;save('ending','yes');$('#outro').hidden=false;$('#again').focus({preventScroll:true});
 form=fromForm=0;transform(1,paused?0:3.2);
 if(paused){modeAt=T-7;step=2;audio('finish')}
 nextFire=T+4;noticeUntil=0;render()
}
function leaveEnding(){
 $('#outro').hidden=true;document.body.classList.remove('ending');form=cycle=fromForm=0;
 showMode('idle');audio('return');updateCount();hint.textContent=normalHint;$('#gift').focus({preventScroll:true});render()
}
$('#again').onclick=leaveEnding;
function updateCount(){
 const count=tabs.filter((b,i)=>found&(1<<i)).length;
 tabs.forEach((b,i)=>b.classList.toggle('lit',!!(found&(1<<i))));
 $('#progress').textContent=count===4?'四片叶子都亮了，小猫还有一封信。':'已点亮 '+count+' / 4　·　集齐四片叶子，有个秘密';
 $('#secret small').textContent=count===4?'已解锁':count+' / 4';
 $('#gift span').textContent=count===4&&!endingSeen?'第五个愿望':count===0||count===4?'拆开礼物':'再拆一封';
 $('#heart span').textContent=found&(1<<tab)?'重温这份祝福':'点亮这片叶子';
}
function selectLeaf(i){
 tab=i;tabs.forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));
 const [a,b,d]=lines[i];
 $('#note').innerHTML='<p>'+a+'</p><p>'+b+'</p><strong>'+d+'</strong>';
 updateCount();
 if(!paused)$('#note').animate([{opacity:.4,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:290,easing:'ease-out'})
}
tabs.forEach((el,i)=>el.onclick=()=>{selectLeaf(i);window.chimes([[72,76],[74,79],[76,81],[79,84]][i])});
function openGift(){
 if(opening)endIntro();
 if(mode==='finale'||letter.open)return;
 if(found===15&&!endingSeen){showFinale();return}
 const next=tabs.findIndex((_,i)=>!(found&(1<<i)));
 selectLeaf(next<0?tab:next);letter.showModal();window.chimes([67,72,76,79]);$('.close').focus({preventScroll:true});
}
$('#gift').onclick=openGift;
$('.close').onclick=()=>letter.close();
letter.onclick=e=>{if(e.target===letter)letter.close()};
$('#heart').onclick=()=>{
 const before=found;found|=1<<tab;save('leaves',String(found));updateCount();letter.close();showMode(themes[tab]);
 form=fromForm=0;cycle=0;if(paused)modeAt=T-5;
 if(tab===1)audio('wish');else window.chimes([[76,79,84],[],[74,77,81,86],[72,79,76,84]][tab]);
 if(tab===3)audio('step');
 if(!paused)starburst(C,Y+S*415,70,[amber,mint,ice,pink][tab],.84);
 say(moods[tab],6.2);
 if(before!==15&&found===15)speak('我还有一个愿望……',5.4);
 else if(tab===0)speak('请你吃颗糖！',3.4);
 render()
};
function openWish(){
 if(opening)endIntro();if(mode==='finale')return;
 $('#wishText').value=personal;$('#forget').hidden=!personal;
 $('#wishTitle').textContent=personal?'你的那颗星星':'把心愿寄给星星';
 wishBox.showModal();if(personal)$('#wishBox .dismiss').focus({preventScroll:true})
}
$('#wish').onclick=openWish;
$('#wishForm').onsubmit=e=>{
 e.preventDefault();const value=$('#wishText').value.trim();if(!value){$('#wishText').focus();return}
 personal=value;const kept=save('wish',value);savedAt=T-(paused?2:0);wishBox.close();audio('wish');showMode('luck');
 say(kept?'心愿已升空，点右边的金星可以重读':'这颗星星只会留到你关闭页面时',7);render()
};
$('#forget').onclick=()=>{personal='';save('wish','');wishBox.close();say('星星回到了夜空');render()};
for(const panel of [book,calendar,wishBox]){
 panel.querySelector('.dismiss').onclick=()=>panel.close();
 panel.addEventListener('click',e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close()}})
}
$('#pocket').onclick=()=>{endIntro();book.showModal()};
$('#secret').onclick=()=>{book.close();if(found===15)showFinale();else openGift()};
$('#write').onclick=()=>{endIntro();window.snowWriting.open()};
$('#globe').onclick=()=>{book.close();window.snowGlobe.open()};
$('#photos').onclick=()=>{book.close();window.treePhotos.open()};
for(const name of ['globe','snow','photos']){
 window.addEventListener(name+'start',()=>{freeze=true;clearPress()});
 window.addEventListener(name+'end',()=>{freeze=false;idleAt=T;last=0;render()});
}
function showPhotos(){
 const target=$('.memory-hooks');target.replaceChildren();
 window.treePhotos?.list().forEach((im,i)=>{
  let b=document.createElement('button');b.className='hook';b.setAttribute('aria-label','查看第 '+(i+1)+' 张回忆照片');b.append(im.cloneNode());b.onclick=()=>window.treePhotos.open(i);target.append(b)
 });render()
}
window.addEventListener('photoschange',showPhotos);
const today=new Date(),day=today.getDate(),month=today.getMonth()+1;
const dateMode=month===12?({24:1,25:2,31:3}[day]||0):month===1&&day===1?4:0;
let selectedDay=dateMode;
const dateLines=[
 [month===12&&day>=15&&day<=23?'Dec '+day:'Dec 15 – 23','小猫在打包礼物。它把一片雪花藏进信封，又担心一路上会融化。'],
 ['Dec 24','平安夜。小猫在树下放了一颗平安果。愿你惦念的人，今夜都安好。'],
 ['Dec 25','圣诞快乐！灯火亮起来了，今晚的烟花和星星都为你盛开。'],
 ['Dec 31','再数五秒，就把今年的小遗憾留给昨天。我们一起迎接新年。'],
 ['Jan 1','新年的第一场雪里，开出了第一朵花。愿今年的每一个清晨都有好消息。']
];
const dateTabs=Array.from(document.querySelectorAll('.days button'));
function dateSelect(i){
 selectedDay=i;dateTabs.forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));
 const [d,l]=dateLines[i];$('#dayPage').innerHTML='<strong>'+d+'</strong><p>'+l+'</p>';
}
dateTabs.forEach((b,i)=>b.onclick=()=>dateSelect(i));
$('#dates').onclick=()=>{book.close();dateSelect(magicDay);calendar.showModal()};
function visitDate(i){
 magicDay=i;nextFire=T;form=0;showMode(['idle','company','luck','idle','idle'][i]);
 if(i===0){let line=['给礼物系了第一个蝴蝶结。','偷偷尝了一块姜饼。','挑好了第一张贺卡。','抱回一大把松枝。','把星星擦得亮亮的。','往口袋里装了一点月光。','给你留了最大的草莓。','围好围巾，准备出门！','明天就能见到你了。'];speak(line[month===12&&day>=15&&day<=23?day-15:0],5)}
 say(['今天，小猫在为你准备礼物','平安果就放在树下啦','圣诞快乐，猪猪鱼！','一起倒数　5','新年快乐，愿好事慢慢发芽'][i],8.5);
 if(i===3&&paused)say('新年快乐，猪猪鱼！');
 if(i===2||i===3)window.chimes([72,76,79,84]);
 render()
}
$('#visitDay').onclick=()=>{calendar.close();visitDate(selectedDay)};
let press=0;
function clearPress(){clearTimeout(press);press=0}
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.onpointerdown=e=>{
 if(e.button!==0||drag||mode==='finale')return;
 if(opening){endIntro();return}
 cv.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,start:e.clientX,y:e.clientY,time:e.timeStamp};dragged=false;velocity=0;cv.style.cursor='grabbing';
 if(e.clientY<H*.55&&Math.abs(e.clientX-C)>S*155)press=setTimeout(()=>{drag=null;openWish();cv.style.cursor='default'},1600)
};
cv.onpointermove=e=>{
 if(!drag){cv.style.cursor=Math.abs(e.clientX-C)<S*430&&e.clientY>Y?'grab':'default';return}
 if(e.pointerId!==drag.id)return;
 const dx=e.clientX-drag.x;
 if(Math.abs(e.clientX-drag.start)+Math.abs(e.clientY-drag.y)>6){dragged=true;clearPress()}
 const delta=dx/(S*330);
 theta+=delta;velocity=clamp(.6*velocity+.4*delta*1000/max(12,e.timeStamp-drag.time),-4.5,4.5);
 if(!paused&&dragged&&sparks.length<120)starburst(e.clientX,e.clientY,2,gold,.32);
 drag.x=e.clientX;drag.time=e.timeStamp;if(paused)render()
};
cv.onpointerup=e=>{
 clearPress();if(!drag||e.pointerId!==drag.id)return;
 if(!dragged){
  if(personal&&Math.hypot(e.clientX-W*.823,e.clientY-H*.27)<32)openWish();
  else if(Math.abs(e.clientX-C)<375*S&&e.clientY>base-105*S&&e.clientY<base+65*S)openGift();
  else if(form&&paused){form=0;hint.textContent=normalHint;render()}
  else if(!paused){starburst(e.clientX,e.clientY,38,null,.8);window.chimes([[72,76],[76,79],[79,84],[81,88]][Math.floor(rnd()*4)])}
 }
 drag=null;cv.style.cursor='grab'
};
cv.onlostpointercapture=cv.onpointercancel=()=>{clearPress();drag=null};
let movedCat=false;
cat.onpointerdown=e=>{
 if(e.button!==0||mode==='finale')return;
 if(mode==='dream')showMode('idle');
 const r=cat.getBoundingClientRect();cat.setPointerCapture(e.pointerId);
 catBack=catSpot=null;catDrag={x:r.left+r.width/2,y:r.top+r.height/2,ox:e.clientX,oy:e.clientY,id:e.pointerId};
 movedCat=false;audio('cat')
};
cat.onpointermove=e=>{
 if(!catDrag||e.pointerId!==catDrag.id)return;
 if(Math.hypot(e.clientX-catDrag.ox,e.clientY-catDrag.oy)>6)movedCat=true;
 if(movedCat){catDrag.x=clamp(e.clientX,49,W-49);catDrag.y=clamp(e.clientY,45,H-42);if(paused)render()}
};
cat.onpointerup=e=>{
 if(!catDrag)return;
 const x=catDrag.x,y=catDrag.y;catDrag=null;
 if(!movedCat)return;
 if(!paused){
  if(Math.hypot(x-C,y-Y)<99){catSpot={x:C,y:Y+70*S,time:T};speak('这里能看到整片星空！',2.7)}
  else catBack={x,y,time:T};
  starburst(x,y,32,gold,.64)
 }else render()
};
cat.onpointercancel=()=>{catDrag=null;movedCat=false};
cat.onclick=e=>{if(movedCat&&e.detail){movedCat=false;return}openGift()};
cat.onpointerenter=()=>{catMood=T;idleAt=T};
window.addEventListener('pointerdown',()=>{idleAt=T},{passive:true});
window.addEventListener('keydown',e=>{
 if(block())return;
 if(e.key==='Escape'){if(opening)endIntro();else if(mode==='finale')leaveEnding();else if(form){form=0;render()}}
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){theta+=(e.key==='ArrowLeft'?-1:1)*.33;render();e.preventDefault()}
});
found=clampIndex(Number(read('leaves',0)),16);personal=read('wish','').slice(0,100);magicDay=dateMode;
opening=!paused&&read('intro','')!=='yes';document.body.classList.toggle('opening',opening);
if(!opening){introAt=-12;light=1}
updateCount();resize();setPause(paused);
if(!opening&&magicDay)visitDate(magicDay);
if(found===15&&!endingSeen)say('小猫还藏了一个愿望，打开看看吧',7);
window.addEventListener('resize',resize);document.fonts.ready.then(resize);
requestAnimationFrame(animate);
})();
