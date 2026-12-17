(() => {
  'use strict';
  // 1024 design units. Only the hands, calendar and light move.
  const PI = Math.PI, TAU = PI*2, deg = PI/180, sin = Math.sin, cos = Math.cos;
  const clamp = x => Math.min(1,Math.max(0,x));
  const size = 1152, ratio = size/1024;
  let base, screen, glass, g, previous = '', seed;
  const random = () => (seed = Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  const point = (r,a) => [r*sin(a),-r*cos(a)];
  const gold = ['#663313','#c77f38','#fff4bc','#f3cd75','#bc7029','#ffdc88','#ffffd5','#ac6626','#693017'];
  const bright = ['#a35527','#ffe4a3','#fffde4','#f5b348','#fdd591','#ae6228'];
  const ridge = ['#3c1c14','#ad5f24','#fff3b7','#ffcb6b','#b77031','#743515','#d9954e','#ffedac','#744224'];
  function canvas() {
    const c = document.createElement('canvas');
    c.width=c.height=size;
    g=c.getContext('2d'); g.setTransform(ratio,0,0,ratio,size/2,size/2);
    return c;
  }
  function stops(gradient,colors) {
    colors.forEach((v,i)=>Array.isArray(v)?gradient.addColorStop(v[0],v[1]):gradient.addColorStop(i/(colors.length-1),v));
    return gradient;
  }
  const grad = (x,y,u,v,colors) => stops(g.createLinearGradient(x,y,u,v),colors);
  const radial = (x,y,r,colors) => stops(g.createRadialGradient(x,y,0,x,y,r),colors);
  function draw(fill,stroke,width=1) {
    if(fill){g.fillStyle=fill;g.fill('evenodd')}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
  }
  function disc(x,y,r,fill,stroke,width) {
    g.beginPath();g.arc(x,y,r,0,TAU);draw(fill,stroke,width);
  }
  function ring(r,stroke,width=1){disc(0,0,r,null,stroke,width)}
  function path(d,fill,stroke,width=1) {
    const p = new Path2D(d);
    if(fill){g.fillStyle=fill;g.fill(p,'evenodd')}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke(p)}
  }
  function line(x,y,u,v,c,w=1){
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);draw(null,c,w);
  }
  function glow(x,y,r,c) {
    disc(x,y,r,radial(x,y,r,[c,[.33,c.slice(0,7)+'50'],c.slice(0,7)+'00']));
  }
  function star(x,y,r,c,tilt=0) {
    g.save();g.translate(x,y);g.rotate(tilt);
    g.beginPath();g.moveTo(0,-r);
    for(let i=0;i<4;i++){
      const a=(i+.5)*PI/2;
      g.quadraticCurveTo(...point(r*.156,a),...point(r,(i+1)*PI/2));
    }
    draw(c);g.restore();
  }
  function around(n,fn) {
    g.save();
    for(let i=0;i<n;i++){fn(i);g.rotate(TAU/n)}
    g.restore();
  }
  // Alternating warm and cool reflections on the turned brass.
  function brass(angle=0) {
    const bands=['#ffe8a9','#9a5121','#c4873b','#fff4c0','#fff9d8','#b97736','#6a3017','#ce8940',
      '#f9c16b','#fff1bd','#b87031','#783e21','#d28738','#fffed0','#ffeaa2','#ebac53','#83472b','#905225',
      '#f8ba63','#ffe8a9'];
    return g.createConicGradient ? stops(g.createConicGradient(angle-.83,0,0),bands) : grad(-360,-380,370,380,gold);
  }
  function cabochon(x,y,r,blue=false){
    disc(x,y,r,grad(x-r,y-r,x+r,y+r,bright),'#4a2116',1.5);
    disc(x,y,r*.76,radial(x-r*.21,y-r*.32,r*1.19,blue?
      ['#c0fffc','#2096ad','#034e68','#022447','#6acecf']:
      ['#ffbda1','#df3241','#911323','#3c081a','#fa7060']),'#4d1d15',1.2);
    disc(x-r*.27,y-r*.35,r*.149,'#fffdeb');
    g.beginPath();g.arc(x,y,r*.56,.54,1.64);draw(null,'#fff0a293',r*.079);
  }
  function crown(){
    g.save();g.rotate(PI/4);
    const lip=grad(-72,-660,69,-531,gold);
    for(const [r,w,c] of [[57,24,'#472211'],[57,21,lip],[56,12,grad(-36,-671,41,-549,bright)],[54,2.6,'#fff3b2'],[63,2,'#ffdd8d']]){
      disc(0,-594,r,null,c,w);
    }
    g.beginPath();g.arc(0,-594,60,3.42,4.69);draw(null,'#fffbe1',4.8);
    const metal=grad(-44,0,44,0,ridge);
    path('M-30-459Q-26-489-18-514H18Q26-489 30-459Z',metal,'#48210d',4);
    path('M-18-495Q-56-510-45-537Q-39-550-16-553H16Q39-550 45-537Q56-510 18-495Z',metal,'#552416',4);
    for(let i=-6;i<=6;i++){
      let x=i*6.65;
      path('M'+x*.46+' -550Q'+(x*1.63)+' -528 '+x*.61+' -500',null,'#582610b8',3.1);
      path('M'+(x*.46-1.8)+' -550Q'+(x*1.63-1.8)+' -528 '+(x*.61-1.8)+' -500',null,'#ffdf98d1',1.4);
    }
    for(const [y,w] of [[-551,25],[-499,28],[-491,33],[-483,42]]){
      g.beginPath();g.roundRect(-w,y-4,2*w,9,4);draw(grad(-w,0,w,0,gold),'#663416',1.8);
    }
    cabochon(0,-553,9);g.restore();
  }
  function casing() {
    crown();
    disc(0,4,486,grad(-170,-470,168,473,ridge),'#33170c',3);
    disc(0,0,485,brass(.14),'#fdde96',2);
    ring(481,'#fff4bb',1.1);ring(476,brass(-.21),6);
    ring(472,'#784320',3);ring(469,'#ffde8e',2.5);
    disc(0,0,467,grad(147,-471,-266,412,['#0b1b24','#104157','#081c33','#15384c','#041326']));
    ring(465,'#582f1e',1.5);ring(462,'#d3964c',1);
    ring(437,'#dba764',1.3);
    // Double acanthus borders interlace in each of the twelve enamel compartments.
    around(12,i=>{
      cabochon(0,-450,i%3===0?14.3:10.75,i%3!==0);
      for(const side of [-1,1]){
        g.save();g.scale(side,1);
        path('M16-450C38-455 51-434 75-438S105-448 112-435C118-423 96-422 99-432Q101-436 105-433',null,'#d5964f',2.45);
        path('M11-451Q25-467 47-454Q37-440 11-451M30-448Q51-431 69-438Q49-449 30-448M57-442Q69-458 92-449Q79-435 57-442',
          grad(29,-460,70,-427,['#ffdfa1','#b76430','#fff2bd','#b26532']),'#612e1f',.95);
        path('M21-451L41-454M40-444L61-440M67-443L83-448',null,'#783821',1.8);
        disc(53,-451,2.4,'#fff2ac');disc(83,-433,3,'#e8ac67');
        g.restore();
      }
      g.save();g.rotate(PI/12);
      path('M0-461L8-450L0-439L-8-450Z',i%2?'#b6ddd1':'#f0a66c','#ffdb8b',1.2);
      g.restore();
    });
    ring(434,'#6a3016',4);ring(429,brass(-.32),10);ring(422,'#582612',4);
    ring(419,brass(.31),4);ring(413,'#63321c',9);
    around(168,()=>disc(0,-414,4.4,radial(-1.8,-416,6,['#fff9d5','#f6c569','#a45924','#603218'])));
    ring(408,'#f6c16d',3);ring(405,'#1c1014',4);
  }
  function dial(){
    disc(0,0,403,radial(-82,-157,572,['#204a73','#102952','#051b39','#04122b','#122744']));
    // Fine guilloche under the hour chapter, like a silk blue enamel wash.
    g.save();g.beginPath();g.arc(0,0,401,0,TAU);g.clip();
    around(180,()=>{
      path('M-52-309Q32-319 31-405',null,'#62b3be28',1.25);
      path('M52-309Q-32-319-31-405',null,'#77a9d01c',1.15);
    });g.restore();
    ring(398,'#ac8250',1.3);ring(378,'#846238',1.35);
    around(60,i=>{
      if(i%5===0)path('M0-402L6-391L0-375L-6-391Z','#ffdf90','#ffefb7',1.4);
      else line(0,-395,0,-383,'#f9dfac',2.7);
    });
    ring(374,'#ffdc9269',1);
    const nums=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
    const ink=grad(-86,-331,195,298,['#fff0bf','#efb971','#fff8da','#ffe59d','#edb771','#ffedb3']);
    for(let i=0;i<12;i++){
      const [x,y]=point(340,i*PI/6);
      g.save();g.translate(x,y);
      const k=i%3===0?1.06:1;
      g.scale(k*(i===8?.78:.91),k);
      g.font='bold 55px "Baskerville","Times New Roman",serif';
      g.textBaseline='alphabetic';g.textAlign='center';
      g.shadowColor='#010819';g.shadowOffsetY=3;g.shadowBlur=2;
      g.fillStyle=ink;g.fillText(nums[i],0,18,87);
      g.restore();
    }
    ring(304,'#ffda886e',1.25);ring(300,brass(),3.2);
    around(120,()=>disc(0,-292,1.65,'#ffda8cb5'));
    ring(286,'#af8054',1.4);
    around(12,()=>{
      path('M0-298L6-292L0-284L-6-292Z','#ffe0a2','#9f6c44',1.1);
      disc(0,-292,2.4,'#a94f37');
    });
  }
  function night(){
    g.save();g.beginPath();g.arc(0,0,284.8,0,TAU);g.clip();
    g.fillStyle=grad(0,-289,0,229,['#04122f','#0c2750','#1c5682','#668eb5','#2e526e','#0e2644']);
    g.fillRect(-290,-290,580,580);
    softCloud();
    for(let j=0;j<285;j++){
      const x=random()*574-287,y=random()*381-286;
      disc(x,y,.4+random()**4*2.5,random()<.16?'#ffdc8e':'#edf8ffb0');
    }
    for(let i=0;i<2;i++){
      const stars=i?[[24,-219],[65,-200],[84,-154],[114,-141],[139,-180],[180,-168],[162,-120],[114,-141]]:
        [[-259,-30],[-220,-62],[-180,-52],[-149,-72],[-89,-63],[-55,-112]];
      g.beginPath();for(const p of stars)g.lineTo(...p);draw(null,'#efdfa685',1.35);
      for(const [x,y] of stars)disc(x,y,3.35,'#ffeeae');
    }
    for(const [x,y,r] of [[-53,-218,13],[94,-152,19],[175,-70,30],[211,-112,10],[-189,-164,9],[-216,-25,13],[36,-58,11],[-70,-97,10]]){
      glow(x,y,r*1.09,'#ffd481bb');star(x,y,r,'#fff9c8');
      if(r>15)star(x,y,r*.48,'#fff8da',PI/4);
    }
    g.save();g.translate(-114,-153);g.rotate(-.43);
    glow(0,0,108,'#edc57888');
    around(32,i=>line(0,-60,0,i%4===0?-75:-65,'#ffdf9461',1.15));
    path('M17-49A52 52 0 1 0 42 31A47 47 0 0 1 17-49Z',
      grad(-28,-44,35,50,['#fffadd','#fbcc7e','#fff6bf','#eaa454']),'#fff7ce',2.3);
    path('M-21-44Q-66-10-30 35',null,'#fffde0d9',2.3);
    star(23,-10,16,'#fff1a1');disc(23,-10,3,'#fffef5');g.restore();
    landscape();
    g.restore();
  }
  function softCloud(){
    g.save();g.rotate(-.5);g.scale(1,.43);
    for(let i=0;i<57;i++){
      const x=random()*640-320,y=random()*200-235;
      const a=radial(x,y,35+random()*84,['#b9d3ff12','#6685f300']);
      disc(x,y,124,a);
    }
    g.restore();
  }
  function landscape(){
    // Tiny alpine scene, painted inside the dial rather than borrowed from the page.
    path('M-300 12L-239 28-182 5-154 22-89 6-39 49 26 28 64 36 132-10 195 11 229-4 301 18V287H-300Z',
      grad(0,-10,0,120,['#7da9ca','#224775']));
    path('M-310 28L-251 17-237 28-181-9-161 4-132-14-111-3-47 55 24 69 76 35 117 17 168-24 178-18 193-1 204 0 237 26 259 11 301 13V291H-310Z',
      grad(0,-50,0,170,['#e9f6ff','#78a5cb','#14365f','#092047']));
    path('M-180-9L-163 15-171 10-154 52-221 95-189 31-205 39ZM-132-14L-151 25-137 15-147 47-108 12-90 21ZM168-24L143 18 155 13 121 62 172 23 165 52 193 27 217 44 198 15 213 22 193-1Z',
      '#2a5485');
    path('M-132-14L-83 29-99 18-106 32-123 1-131 11-132 0-152 18ZM167-24L144 3 126 25 112 23 84 47 110 20ZM168-24L180-11 208 8 188 1 182 7Z','#e6f5ff');
    for(let j=0;j<3;j++){
      const col=['#244d74','#173458','#0a1e39'][j], ground=x=>91+37*j+24*sin(x*.014+j*.9)-Math.abs(x)*.16;
      g.beginPath();g.moveTo(-300,310);
      for(let x=-300;x<=300;x+=5)g.lineTo(x,ground(x));
      g.lineTo(300,310);draw(col);
      for(let x=-300;x<298;x+=2.5+random()*4){
        let h=(random()**2+.3)*(16+j*15),y=ground(x)+3;
        g.beginPath();g.moveTo(x,y-h);g.lineTo(x-h*.23,y);g.lineTo(x+h*.23,y);draw(col);
      }
    }
    path('M-295 156Q-204 104-126 150Q-86 172-37 164Q101 125 159 154Q232 164 284 127L266 279H-280Z',
      grad(0,139,0,264,['#93bad9','#27547d','#12324d','#0a213f']));
    for(const [x,y,s] of [[-207,134,.89],[-154,141,.84],[139,144,1.25],[194,143,.8]]){
      g.save();g.translate(x,y);g.scale(s,s);
      path('M-26 1V-28L-7-49 11-34H28V1Z',grad(0,-33,0,0,['#341c22','#874327','#351c21']));
      path('M-24-26L-7-45 10-25V0H-24Z','#512c25');
      path('M15-38V-57H22V-38Z','#392733');
      path('M12-58L16-61H23L26-57H13Z','#fff5d7');
      path('M-34-23L-9-53H21L39-28H12L-7-44-25-22Z','#cfebf4');
      g.fillStyle='#ffc36a';g.fillRect(-13,-24,10,10);g.fillRect(14,-20,7,10);
      glow(-9,-16,27,'#ff962caa');glow(17,-13,18,'#ffd1678e');
      line(-8,-24,-8,-14,'#78351c',1.6);line(-13,-19,-3,-19,'#77311a',1.6);
      line(-24,0,28,0,'#07182d',2.5);line(-10,-30,-6,-30,'#fff0a8',3);
      g.restore();
    }
    for(let i=0;i<24;i++){
      const x=(random()<.5?-1:1)*(80+random()*144),y=139+random()*14;
      const r=random()*1.9+1;disc(x,y,r,'#ffe5a7');glow(x,y,r*3,'#ffb46685');
    }
    for(let i=0;i<49;i++){
      const x=(i%2?-1:1)*(158+random()*105),y=207+random()*37,h=31+random()**2*121;
      g.save();g.translate(x,y);g.scale(h/90,h/90);
      path('M0-90L-11-53-6-55-17-31-11-34-24 0H24L11-34 17-31 6-55 11-53Z','#071934');g.restore();
    }
  }
  function calendar(){
    const shape='M-91 164Q-72 164-72 148H72Q72 164 91 164V203Q72 203 72 219H-72Q-72 203-91 203Z';
    for(const d of [-1,1]){
      g.save();g.scale(d,1);
      path('M91 182Q118 152 160 183Q145 182 136 189Q159 192 172 178Q162 211 126 200Q103 190 91 195',
        grad(92,173,165,209,['#c78145','#ffda83','#926037','#e5b56d']),'#4b221b',2);
      path('M87 186Q120 177 128 188Q117 197 108 186',null,'#704120',2.7);
      g.restore();
    }
    path(shape,'#061933',grad(-85,158,82,224,bright),5.1);
    g.save();g.translate(0,183);g.scale(.92,.83);g.translate(0,-183);
    path(shape,null,'#995c32',1.7);g.restore();
    disc(-81,184,3.1,'#ffc56c');disc(81,184,3.1,'#ffc56c');
    star(0,247,13,'#ffd690');
    for(const x of [-24,24])disc(x,245,2.45,'#ffcb7d');
  }
  function crystal(){
    g.save();g.beginPath();g.arc(0,0,405,0,TAU);g.clip();
    disc(0,0,405,radial(0,0,405,[[0,'#07132800'],[.91,'#07132800'],[.976,'#020a1c29'],[1,'#020617ca']]));
    path('M-403 21C-260-92 7-256 335-197L216-402-264-473-475-274Z',
      grad(-285,-342,-64,-36,['#e5f6ff34','#ddf7ff11','#acc5ed03']));
    path('M-405-145Q-290-237-146-340L-287-406-424-282Z',
      grad(-362,-230,-183,-268,['#fffffa06','#c7e8ff29','#d5edff00']));
    path('M-95 407Q343 417 422-80Q396 255-95 407Z','#fefedf0f');
    g.beginPath();g.arc(0,0,400,3.50,4.2);draw(null,'#ffffece3',2.4);
    g.beginPath();g.arc(0,0,397,.19,.87);draw(null,'#a9cfe485',2);
    g.restore();
    for(const [x,y,s] of [[-317,-353,29],[-415,231,21],[308,357,15],[101,-417,17]]){
      glow(x,y,s*1.2,'#ffdd8eaa');star(x,y,s,'#fff9d6d9',.25);
    }
  }
  function engrave(){
    seed=241232;
    base=canvas();casing();dial();night();calendar();
    glass=canvas();crystal();
  }
  function date(year,light){
    g.save();
    if(light>0){g.globalAlpha=light*.42;glow(0,182,117,'#ffc663');g.globalAlpha=1}
    g.fillStyle=grad(0,165,0,203,['#fffce1','#ffde98','#e5a251']);
    g.font='bold 52px "Baskerville","Times New Roman",serif';g.textAlign='center';
    for(const [i,ch] of Array.from(String(year)).entries())g.fillText(ch,(i-1.5)*30,201);
    g.restore();
  }
  function hand(rotation,hour){
    g.save();g.rotate(rotation);
    const body=hour?
      'M0-231C-7-200-40-176-36-144C-35-128-27-116-16-108L-11-76-12-23Q-22 12-8 32L0 59 8 32Q22 12 12-23L11-76 16-108C27-116 35-128 36-144C40-176 7-200 0-231ZM0-194C-12-177-37-146-9-120L0-139 9-120C37-146 12-177 0-194Z':
      'M0-339C-5-319-19-277-23-252Q-26-231-9-215L-7-25Q-11 9-6 41L0 78 6 41Q11 9 7-25L9-215Q26-231 23-252C19-277 5-319 0-339ZM0-301C-16-253-16-244 0-226C16-244 16-253 0-301Z';
    const h=hour?36:23;
    g.lineJoin='round';
    g.shadowColor='#010718cb';g.shadowBlur=ratio*7;g.shadowOffsetY=ratio*6;
    path(body,grad(-h,0,h,0,['#eda95e','#ffe0a0','#fff9d3','#bc722f','#fee597']),'#502012',3.25);
    g.shadowColor='transparent';path(body,null,'#ffe5a2',1.7);
    if(hour){
      path('M0-231V-194M0-137L0-22',null,'#a2632b',3);
      path('M-4-110L-3-37',null,'#fffbe1',2.6);
      line(0,-196,0,-135,'#efc271',3);
      path('M-8-154L0-172 8-154 0-140Z','#27a9b2','#ffdd8a',2.4);
      for(const d of [-1,1]){
        g.save();g.scale(d,1);
        path('M10-69Q30-79 26-99Q42-76 10-57Z','#ebae55','#fff1ac',1.6);g.restore();
      }
    }else{
      line(2,-212,2,-24,'#955020',2.5);
      line(-3,-216,-3,-22,'#fff8d0',2.3);
      path('M0-327V-301M0-226V-217',null,'#fffcd6',2.5);
    }
    g.restore();
  }
  function second(a){
    g.save();g.rotate(a);
    path('M0-389L-8-353H-3.4L-4 89H4L3.4-353H8Z',
      grad(-5,0,4,0,['#982029','#ff976f','#ed3633','#911225']),'#720c16',1.65);
    line(-2,-364,-2,86,'#ff9578',1.35);
    disc(0,101,15,null,'#73201d',7.8);disc(0,101,15,null,'#ff674e',4.5);
    disc(0,101,5,'#ffe0a0');
    g.restore();
    disc(0,3,32,'#10071370');disc(0,0,30,brass(.25),'#653719',1.8);
    ring(23,'#662e1c',3.5);cabochon(0,0,21);
  }
  function update({t=0,seconds=0,age=-1,still=false,year=new Date().getFullYear()+1}={}){
    if(!screen)return;
    const past=age>=0, time=past?age:-Math.max(0,seconds);
    const stamp=(still?'s':'m')+Math.floor(time*(still?1:30))+'-'+year+'-'+past+'-'+(still?0:Math.floor(t*30));
    if(previous===stamp)return;
    previous=stamp;
    const now=still?Math.floor(time):time;
    const lastFive=!past&&seconds<=5;
    const surge=still?0:past?Math.exp(-age*.79):lastFive?(.17+.48*Math.pow(Math.cos(PI*seconds),6)):0;
    const intensity=lastFive?surge:past?surge*.9:0;
    g=screen.getContext('2d');g.setTransform(1,0,0,1,0,0);
    g.clearRect(0,0,size,size);g.drawImage(base,0,0);g.setTransform(ratio,0,0,ratio,size/2,size/2);
    date(past?year:year-1,intensity);
    if(!still){
      g.save();g.globalCompositeOperation='lighter';
      g.globalAlpha=.18+.67*Math.pow(.5+.5*sin(t*1.73),4);
      glow(175,-70,46,'#ffc2639f');star(175,-70,37,'#fff4b7');
      g.globalAlpha=.53+.4*sin(t*1.42);star(-317,-353,32,'#fffbe6',.25+t*.08);
      g.restore();
    }
    hand(now*TAU/43200,true);hand(now*TAU/3600,false);second(now*TAU/60);
    g.drawImage(glass,-512,-512,1024,1024);
    if(intensity>0){
      g.save();g.globalCompositeOperation='lighter';
      g.globalAlpha=intensity;
      glow(0,-392,90,'#ffb331');star(0,-392,46,'#fff6d1');
      if(past){
        for(let i=0;i<12;i++){
          const [x,y]=point(450,i*PI/6);
          glow(x,y,63,'#f8ab4d');star(x,y,26,'#fff6da',age*.36);
        }
        ring(283+116*clamp(age/1.2),'#ffde93b8',2.6);
      }else{
        const [x,y]=point(389,now*TAU/60);
        glow(x,y,46,'#ffad3b');star(x,y,19,'#fff5ad');
      }
      g.restore();
    }
  }
  function mount(el){
    if(!base)engrave();
    screen=canvas();
    screen.style.cssText='width:100%;height:100%;display:block;pointer-events:none';
    screen.setAttribute('aria-hidden','true');
    el.replaceChildren(screen);previous='';
    update({seconds:10,still:true});
  }
  window.midnightClock={mount,update};
})();
