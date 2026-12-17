// Painted above the distant landscape and below the tree. All trajectories
// use the card's clock, so stopping the scene doesn't advance the show.
(() => {
  'use strict';
  const {sin,cos,PI,abs,min,max,sqrt,exp,floor,atan,round} = Math;
  const turn = 2*PI;
  const clamp = v => min(1,max(0,v));
  const ease = x => (x=clamp(x),x*x*(3-2*x));
  let seed = 242526;
  const rand = () => (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const hash = i => {const a=sin(i*127.1+31.91)*43758.5453;return a-floor(a);};
  function gradient(gr, stops) {
    for(const [value,color] of stops) gr.addColorStop(value,color);
    return gr;
  }
  function texture(w,h,paint) {
    const bitmap=document.createElement('canvas');
    bitmap.width=w; bitmap.height=h;
    paint(bitmap.getContext('2d'));
    return bitmap;
  }
  function path(g,d,color,line,width) {
    const p=new Path2D(d);
    if(color){g.fillStyle=color;g.fill(p);}
    if(line){g.strokeStyle=line;g.lineWidth=width;g.stroke(p);}
  }
  function ellipse(g,x,y,rx,ry,fill,a=0) {
    g.beginPath();g.ellipse(x,y,rx,ry,a,0,turn);g.fillStyle=fill;g.fill();
  }
  function sprite(g,img,x,y,r,a,height=r) {
    if (a<.007 || r<.02) return;
    g.globalAlpha=min(a,1);
    g.drawImage(img,x-r,y-height,r*2,height*2);
  }
  function glow(color,solid) {
    return texture(64,64,g=>{
      const stops=solid?[[0,'#fffdf1'],[.24,solid],[.52,color+'b3'],[1,color+'00']]:
        [[0,color],[.12,color+'c8'],[.32,color+'5b'],[.6,color+'18'],[1,color+'00']];
      g.fillStyle=gradient(g.createRadialGradient(32,32,0,32,32,32),stops);
      g.fillRect(0,0,64,64);
    });
  }
  const inks = [
    ['#ff9e35','#ffe2a0'], ['#ff387e','#ffafbf'], ['#9c65ff','#edcbff'],
    ['#20e5af','#c3ffe8'], ['#ffc65d','#fff7cd'], ['#6eafff','#e8fbff']
  ].map(([tint,star])=>({tint,star,haze:glow(tint),tip:glow(tint,star)}));
  const glint=texture(80,80,g=>{
    g.drawImage(inks[0].haze,0,0,80,80);
    g.translate(40,40);
    for(let i=0;i<4;i++){
      g.rotate(PI/2);
      path(g,'M-3 0 Q-.9 -4 0 -39 Q.85 -4 3 0Z','#fff4c7');
    }
    ellipse(g,0,0,3.6,3.6,'#fff');
  });
  const mist=texture(100,100,g=>{
    const pebble=glow('#eccfd1');
    for(let i=0;i<54;i++) {
      const a=rand()*turn,r=27*sqrt(rand()),size=9+rand()*14;
      sprite(g,pebble,50+r*cos(a),50+r*sin(a),size,.22);
    }
  });

  // Shell stars use analytic linear drag with a separate gravitational fall.
  // Equal-area spherical sampling gives a dense rim with a translucent core.
  function shell(style,primary,accent) {
    const heart=style==='heart', willow=style==='willow';
    const n=willow?112:heart?102:121;
    const groups=[[],[],[]], fall=willow ? .78:heart ? .163:.35, drag=willow?1.34:1.69;
    for(let i=0;i<n;i++) {
      const q=(i+rand()*.65)/n, theta=i*2.399963+rand()*.11;
      const phase=rand()*turn, z=2*q-1;
      let group=willow ? (i%8===0?2:0) : (i%7===0?2:i%3?0:1);
      let vx,vy;
      if(heart) {
        const a=turn*q, r=(1+(.5-rand())*.036)*(i%9===0 ? .77:1);
        vx=r*sin(a)**3;
        vy=r*(-13*cos(a)+5*cos(2*a)+2*cos(3*a)+cos(4*a)-2.8)/16;
        group=i%11===0?2:i%6===0?1:0;
      } else {
        const speed=(.86+.21*rand())*(willow?(.89+.13*rand()):sqrt(1-z*z));
        const az=willow?turn*q:theta;
        vx=cos(az)*speed;
        vy=sin(az)*speed*(willow ? .9:1);
        if (willow) {vx*=.62+.43*rand();vy-=.29;}
        if (group===2) {vx*=.55;vy*=.55;}
      }
      const speed=drag*(willow?1.11:1.22);
      groups[group].push({vx:vx*speed,vy:vy*speed,phase,
        end:(heart?1.45:willow?2.2:1.36)*(.83+.43*rand()),
        depth:heart ? .88:.66+.22*z+.26*rand(), twinkle:13+rand()*19,
        heat:.58+.42*rand(),weight:(.8+.35*rand())*fall,
        curl:(rand()-.5)*.047,scatter:rand()*2-1});
    }
    return {groups,paints:[inks[primary],inks[accent],inks[4]],heart,willow,drag,ink:inks[primary]};
  }
  const fireworks=[
    shell('willow',0,4),shell('heart',1,2),shell('peony',3,5),
    shell('peony',2,1),shell('peony',0,1),shell('peony',1,4),
    shell('peony',5,3),shell('willow',4,0)
  ];
  function rocket(g,x,y,h,age,delay,size,ratio,bend) {
    const a=1+age/delay;
    if (a<0 || age>.65) return;
    const base=max(h*.593,y+size*1.33), lift=base-y;
    const curve= u => u*(1.77-.77*u);
    const px=u=>x+bend*(1-u)*(1-.38*u)+sin(7*u)*1.5*ratio*(1-u);
    const body=min(1,a);
    for(let i=0;i<16;i++){
      const u=body-i*.049;
      if (u<=0) break;
      const f=a-u, q=ease(1-f);
      sprite(g,mist,px(u)+f*f*9*ratio,base-curve(u)*lift+f*4*ratio,ratio*(6+15*f),.061*q);
    }
    if (age>0) return;
    const xx=px(a),yy=base-curve(a)*lift;
    g.lineCap='round';
    g.beginPath();g.moveTo(xx,yy);
    for(let i=1;i<9;i++){
      const u=max(0,a-i*.013);g.lineTo(px(u),base-curve(u)*lift);
    }
    g.lineWidth=max(.63,1.36*ratio);g.strokeStyle='#ffcb7d';g.globalAlpha=.8;g.stroke();
    for(let j=0;j<57;j++) {
      const r=(j*.618034+6.1*a)%1,u=a-r*.5;
      if(u<0)continue;
      const spread=ratio*(.5+6*r)*sin(j*237);
      sprite(g,inks[0].tip,px(u)+spread,base-curve(u)*lift+ratio*r*r*18,ratio*(1.8+cos(j)),(.91-r*.94)*(.76+.24*sin(22*a+j)));
    }
    sprite(g,inks[0].haze,xx,yy,19*ratio,.86);
    sprite(g,glint,xx,yy,6.5*ratio,.98);
  }
  function explode(g,x,y,r,a,s,k,h) {
    if(a<0 || a>3.0) return;
    const flash=exp(-a*7.1), fade=ease((2.67-a)*.83);
    const flashSize=r*(.56+min(a,.9));
    // Light reaching the snow and the slopes is softer than the burst itself.
    sprite(g,s.ink.haze,x,h*.656,r*1.49,(.109*exp(-a*1.7)+.104*flash),r*.47);
    sprite(g,s.ink.haze,x,h*.824,r*1.15,.065*exp(-a*2.3),r*.122);
    sprite(g,s.ink.haze,x,y,flashSize,flash*.65+.13*fade);
    if (a<.42) {
      sprite(g,inks[4].haze,x,y,r*.53,flash*.84);
      sprite(g,glint,x,y,16*k+flashSize*.21,flash);
    }
    for(let j=0;j<8;j++) {
      const u=j*2.4+a*.14,d=r*(.12+.14*sin(j*59))*(.5+a);
      sprite(g,mist,x+d*cos(u)+r*.084*a,y+d*sin(u)-a*r*.06,r*(.23+.19*a),fade*(.05+.15*flash));
    }
    const drag=s.drag;
    const travel=(1-exp(-a*drag))/drag, drop=(a-travel)/drag;
    const duration=s.heart ? .19:s.willow ? .88:.37;
    const tailTime=max(0,a-duration), tail=(1-exp(-tailTime*drag))/drag, fall=(tailTime-tail)/drag;
    const midTime=(a+tailTime)/2, mid=(1-exp(-midTime*drag))/drag, midY=(midTime-mid)/drag;
    const drift=a*a*.022, trailDrift=tailTime*tailTime*.022;
    // Grouped paths keep paint changes independent of the star count.
    for(let group=0;group<s.groups.length;group++) {
      const hue=s.paints[group], stars=s.groups[group];
      if (!stars.length)continue;
      g.beginPath();
      for(const p of stars) {
        if (a>=p.end) continue;
        const flicker=sin(p.phase+a*p.twinkle);
        const burn=ease((p.end-a)*1.94);
        const lum=p.heat*burn*(.77+.23*flicker);
        const xx=x+r*(p.vx*travel+drift+p.curl*a*a), yy=y+r*(p.vy*travel+p.weight*drop);
        const olderX=x+r*(p.vx*tail+trailDrift+p.curl*tailTime*tailTime);
        const olderY=y+r*(p.vy*tail+p.weight*fall);
        const halfX=x+r*(p.vx*mid+(.022+p.curl)*midTime*midTime), halfY=y+r*(p.vy*mid+p.weight*midY);
        if (lum>.15) {
          g.moveTo(olderX,olderY);
          g.quadraticCurveTo(2*halfX-(xx+olderX)*.5,2*halfY-(yy+olderY)*.5,xx,yy);
        }
        const radius=k*(1.46+1.11*p.depth)*(s.heart?1.19:1);
        sprite(g,hue.haze,xx,yy,radius*3.4,lum*(s.heart ? .59:.37));
        sprite(g,hue.tip,xx,yy,radius,lum*1.55);
        if(flicker>.6) sprite(g,glint,xx,yy,radius*2.85,lum*(flicker-.6)*1.32);
        if(!s.heart) {
          // Lingering sparks shed from each burning point. Quadratic
          // interpolation follows the curve of the trajectory, not a chord.
          const steps=s.willow?9:3;
          for(let j=1;j<=steps;j++) {
            const f=(j+p.scatter*.44)/(steps+1), v=1-f, w=4*v*f;
            const spark=sin(p.phase*4+j*35.9-a*18);
            const intensity=lum*(.27+.65*v)*(.72+.43*spark);
            const tx=xx*v+olderX*f+w*(halfX-.5*(xx+olderX))+k*f*cos(j+p.phase)*2.9;
            const ty=yy*v+olderY*f+w*(halfY-.5*(yy+olderY))+k*f*(3.8+2.9*sin(j*73+p.phase));
            sprite(g,(s.willow?inks[0]:hue).tip,tx,ty,radius*(.75-.28*f),intensity);
          }
        }
      }
      g.strokeStyle=hue.tint;g.lineWidth=k*(s.willow?1.04:.89);
      g.globalAlpha=(s.heart ? .21:.37)*ease(((s.willow?2.35:1.39)-a)*1.28)*(.35+.65*ease(a*5));g.stroke();
    }
  }
  // Seconds of detonation, horizontal fraction, altitude, radius, shell, ascent.
  const score=[
    [.82,.196,.381,.97,0,.82],[1.13,.804,.312,.91,1,1.03],[1.51,.326,.311,.46,2,.81],
    [2.48,.899,.418,.45,6,.75],[3.08,.76,.341,.88,3,1.04],[3.65,.165,.341,.78,2,.85],
    [4.59,.282,.366,.62,4,.94],[4.93,.822,.289,.95,7,.94],
    [6.41,.193,.358,.86,1,.9],[6.64,.726,.388,.59,2,.93],[7.26,.844,.323,.59,5,.88],
    [8.59,.26,.32,1,3,1.13],[8.93,.778,.364,.95,0,.97],[9.33,.134,.43,.45,4,.69],
    [10.57,.812,.305,.93,2,1.03],[11.11,.184,.344,.81,7,.99],
    [12.1,.725,.359,.61,4,.8],[12.47,.319,.352,.61,6,.93]
  ];
  const clicked=[];
  function festival(g,w,h,elapsed,side,still) {
    const portrait=w/h<.9, scale=min(h*.193,w*.183);
    const k=clamp(scale/122)*.65+.5;
    const period=13.71;
    const time=still?1.92:elapsed;
    for(const [due,u,v,size,type,rise] of score) {
      let a=time-due;
      if (a>=period-rise) a-=floor((a+rise)/period)*period;
      if (a < -rise || a>2.89) continue;
      const x=w*(portrait?u<.5 ? .206+(u-.21)*.68:.792+(u-.79)*.73:u);
      const y=h*(portrait?v+(u<.5 ? .04:.011):side?v+.047:v);
      const r=scale*size;
      if(a<.66)rocket(g,x,y,h,a,rise,r,k,(u>.5?-1:1)*r*.25);
      explode(g,x,y,r,a,fireworks[type],k*(.6+.4*size),h);
    }
  }

  // A thin paper envelope, a lit lower rim, bamboo stays and the little
  // burner are drawn at high resolution and reused at several depths.
  const paper=texture(160,210,g=>{
    g.translate(80,105);
    const body='M-42 66 Q-58 39 -61 -44 Q-60 -76 -42 -82 Q0 -91 42 -82 Q60 -76 61 -44 Q58 39 42 66 Q0 82 -42 66Z';
    const silk=gradient(g.createLinearGradient(0,-87,0,76),[
      [0,'#f45730'],[.24,'#f97c38'],[.58,'#ffb850'],[.88,'#ffdf89'],[1,'#ffb43a']]);
    path(g,body,silk,'#ffd687',2.4);
    g.save(); g.clip(new Path2D(body));
    const shade=gradient(g.createLinearGradient(-61,0,61,0),[
      [0,'#99141c9e'],[.15,'#ff811900'],[.5,'#fff88b52'],[.85,'#ff7f0000'],[1,'#ac132295']]);
    g.fillStyle=shade;g.fillRect(-65,-90,130,180);
    for (const d of [-1,1]) {
      g.save();g.scale(d,1);
      path(g,'M29 -87 C44 -50 30 45 25 72',null,'#b8322377',2.6);
      path(g,'M27 -87 C42 -50 28 45 23 72',null,'#ffdf9077',1.7);
      for(let i=0;i<70;i++) {
        ellipse(g,rand()*61,rand()*154-80,.7,2.7,'#fff8c41c');
      }
      g.restore();
    }
    g.restore();
    ellipse(g,0,65,42,10,'#ab3b17');
    ellipse(g,0,63,36,7,'#ffe291');
    path(g,'M-38 64 Q0 84 38 64',null,'#893915',2);
    path(g,'M-7 68 Q-18 55 3 28 Q2 45 11 55 Q17 66 -7 68','#fffde0');
    sprite(g,inks[4].haze,0,60,54,.86);
  });
  const lanterns = [
    [.135,.74,.74],[.324,.392,.45],[.768,.68,.61],[.874,.32,.81],[.196,.085,.52],
    [.334,.555,.38],[.682,.145,.38],[.935,.546,.43],[.072,.442,.33],[.698,.82,.31],
    [.228,.264,.93],[.82,.03,.51],[.074,.185,.4],[.656,.445,.74],[.298,.85,.28],[.902,.796,.25]
  ];
  function wishes(g,w,h,age,side) {
    const portrait=w/h<.86, k=min(h*.039,w*.052);
    const launch=ease((age+.05)*.56);
    const floor=side ? .49:portrait ? .55:.595;
    for(let i=0;i<lanterns.length;i++) {
      const [slot,start,size]=lanterns[i];
      const life=15+hash(i+161)*9;
      const p=(age/life+start)%1;
      const d=age/life*turn+i*5.36;
      const fx=slot<.5?slot:1-slot;
      const drift=.02*sin(d*1.6)+.011*cos(i*4.1+d);
      const u=(portrait?(slot<.5 ? .012+fx*.838:.988-fx*.838):slot)+drift;
      const v=floor-(floor-.188)*p;
      const a=launch*ease(p*8)*ease((1-p)*5.5)*(.66+.34*size);
      if(a<.01)continue;
      const r=k*size*(1.13-.35*p), x=u*w,y=v*h;
      const flame=.88+.08*sin(3.54*age+i*17)+.038*sin(8*age+i);
      sprite(g,inks[0].haze,x,y+r*.12,2.66*r,a*.54*flame);
      sprite(g,inks[1].haze,x,y-.12*r,r*1.65,a*.19);
      g.save();g.translate(x,y);g.rotate(.123*sin(i+age*.71)+.039*sin(i+age*1.43));
      g.globalCompositeOperation='source-over';g.globalAlpha=a;
      g.drawImage(paper,-r*.58,-r*.76,r*1.16,r*1.52);g.restore();
      sprite(g,inks[4].haze,x,y+.42*r,.94*r,a*flame*.8);
      sprite(g,inks[4].tip,x,y+.435*r,.195*r,a);
      for(let j=0;j<4;j++) {
        const f=(j*.27+age*.41+i*.71)%1;
        sprite(g,inks[0].tip,x+r*f*.55*cos(i*37+j*7+d),y+r*(.5+f*1.76),r*.057*hash(i+j+29)+.61,a*(1-f));
      }
    }
    // Out-of-focus lights across the valley and specks of escaped gold.
    const num=portrait?56:112;
    for(let i=0;i<num;i++) {
      const p=(hash(i+36)+age*(.052+.034*hash(i+97)))%1;
      const x=w*(hash(i+448)+.019*sin(i+age*.7+p)),y=h*(floor+.044-.394*p);
      const r=(.74+hash(63+i))*min(1.6,w/490);
      const a=launch*ease(p*6)*ease((1-p)*3)*(.52+.42*sin(i+age*1.89));
      sprite(g,i%11?inks[0].tip:glint,x,y,i%11?r:4*r,a);
    }
  }

  // Reindeer in profile. The shoulder, knee, hock and hoof follow different
  // phases of a gallop. Far legs are darker to preserve depth at small sizes.
  const fur='#40202a', umber='#211626', rim='#efaf69', light='#ffda8a';
  function leg(g,x,y,front,near,a) {
    const swing=sin(a), lift=cos(a);
    const upper=(front?1:-1)*(.26+.72*swing);
    const lower=upper+(front?-1:1)*(.52+.8*max(0,lift));
    const kneeX=x+sin(upper)*13, kneeY=y+cos(upper)*12;
    const toeX=kneeX+sin(lower)*14, toeY=kneeY+cos(lower)*14;
    g.lineJoin='round';g.lineCap='round';
    g.beginPath();g.moveTo(x,y);g.lineTo(kneeX,kneeY);g.lineTo(toeX,toeY);
    g.strokeStyle=near?'#f8be78':'#ac6746';g.lineWidth=4.1;g.stroke();
    g.lineWidth=2.53;g.strokeStyle=near?fur:umber;g.stroke();
    g.beginPath();g.moveTo(x,y-3);g.quadraticCurveTo(x+sin(upper)*8,y+7,kneeX,kneeY);
    g.strokeStyle=near?'#6e3430':'#381c27';g.lineWidth=4.5;g.stroke();
    g.save();g.translate(toeX,toeY);g.rotate(-lower);
    path(g,'M-1.6 -1 L2 -1 L4 3 Q3 4 -1.9 3Z',umber,rim,.72);g.restore();
  }
  function bell(g,x,y,a) {
    g.save();g.translate(x,y);g.rotate(a);
    path(g,'M0 -2 L0 1 M-3 6 Q-2 6 -2 3 Q-2 0 0 0 Q2 0 2 3 Q2 6 3 6Z','#f9ad32','#ffdb7e',.9);
    ellipse(g,0,6.2,2.7,.88,'#ffedac');
    ellipse(g,0,7,.78,.84,'#fff5b1');g.restore();
  }
  function deer(g,x,y,k,a,lead) {
    g.save();g.translate(x,y);g.scale(k,k);g.rotate(-.052+.062*sin(a+.8));
    leg(g,-15,4,false,false,a+2.45);leg(g,14,1,true,false,a+3.3);
    path(g,'M-19 -5 Q-23 -14 -31 -11 Q-26 -5 -18 -2','#fff0c5',rim,.9);
    const coat=gradient(g.createLinearGradient(0,-13,0,12),[[0,'#96512d'],[.33,'#57272a'],[1,'#201629']]);
    path(g,'M-23 -2 C-20 -13 -10 -10 1 -10 Q14 -8 19 -19 L23 -27 L31 -24 Q27 -15 25 -5 Q22 9 10 9 Q1 7 -6 7 Q-17 15 -22 9 Q-26 4 -23 -2Z',coat,rim,1.35);
    path(g,'M29 -20 Q32 -10 22 3 L23 -2 L17 1 Q21 -7 23 -19Z','#ffe1a9');
    for(let j=0;j<4;j++)ellipse(g,-17+4*j,-5+1.5*(j%2),1,.8,'#ffdb9a');
    leg(g,-15,5,false,true,a-.7);leg(g,15,3,true,true,a+.1);
    g.save();g.translate(25,-22);g.rotate(.129*sin(a+.4));
    g.lineCap='round';g.lineJoin='round';
    path(g,'M-1 -6 C-5 -10 -16 -10 -17 -22 M-11 -12 L-11 -20 M-7 -10 L-4 -17 M-15 -15 L-23 -17 M2 -6 Q-2 -17 3 -22 M0 -14 L-6 -21 M0 -16 L6 -18',null,'#ffdd96',2.22);
    path(g,'M-1 -6 C-5 -10 -16 -10 -17 -22 M-11 -12 L-11 -20 M2 -6 Q-2 -17 3 -22 M0 -14 L-6 -21',null,'#874529',.92);
    path(g,'M-4 -4 Q-16 -3 -13 -11 Q-4 -11 0 -6 Q5 -10 9 -4 L16 -1 Q18 4 12 5 Q3 8 -4 2Z',fur,rim,1.13);
    ellipse(g,6,-2,1.36,1.25,'#ffefb0');
    ellipse(g,15.6,.6,2.03,1.91,lead?'#ff5e36':'#ffae61');
    g.globalCompositeOperation='lighter';
    sprite(g,inks[lead?1:0].haze,16,.8,lead?10:6,lead ? .92:.65);
    sprite(g,inks[4].tip,16,.8,2.05,.88);g.restore();
    path(g,'M17 -16 Q21 -11 31 -11',null,'#ce2f2f',3.8);
    path(g,'M16 -17 Q23 -12 31 -12',null,light,.94);
    bell(g,28,-11,.31*sin(a+.41));
    path(g,'M-6 -9 Q-7 0 -4 7',null,'#de994b',2.51);
    path(g,'M-21 -4 Q-4 2 19 -10',null,'#ffca78',1.09);
    g.restore();
  }
  function present(g,x,y,w,h,color,ang) {
    g.save();g.translate(x,y);g.rotate(ang);
    const a=w/2;
    g.fillStyle=color;g.fillRect(-a,-h,w,h);g.strokeStyle=light;g.lineWidth=.9;g.strokeRect(-a,-h,w,h);
    g.fillStyle='#ffcf71';g.fillRect(-1.6,-h,3.2,h);g.fillRect(-a-1,-h-.4,w+2,2.36);
    for(const sign of [-1,1]) {
      g.save();g.scale(sign,1);g.translate(0,-h);path(g,'M0 0 C2 -9 14 -4 0 0',null,'#ffe09f',1.46);g.restore();
    }
    g.restore();
  }
  const sleigh=texture(450,325,g=>{
    g.scale(4,4);g.translate(60,43);g.lineCap='round';g.lineJoin='round';
    path(g,'M-43 -4 C-41 -27 -26 -22 -23 -32 L-26 -37 L-15 -38 L-19 -34 Q1 -13 -11 4Z','#9f2e2b','#ffba6e',1.09);
    path(g,'M-25 -31 L-17 -34',null,'#fcdb90',2);
    present(g,-27,1,23,18,'#0b6752',-.28);
    present(g,-6,-2,23,28,'#b53935',-.17);
    present(g,11,1,18,18,'#00736d',.23);
    present(g,20,0,14,10,'#c75e29',.05);
    path(g,'M-30 13 Q-17 21 -30 26 M17 14 Q25 21 17 26',null,'#ffd27e',2.7);
    path(g,'M-44 25 Q13 29 34 24 C53 20 46 8 39 15 C37 17 42 20 43 17',null,'#ffe3a0',2.16);
    const lacquer=gradient(g.createLinearGradient(0,-15,0,17),[[0,'#e14833'],[.39,'#aa2322'],[.91,'#581326'],[1,'#c74d23']]);
    path(g,'M-47 -17 Q-38 -24 -33 -9 C-28 6 -9 2 0 2 Q22 3 27 -4 C32 -15 42 -8 37 -3 C33 -5 31 -1 31 2 Q29 18 16 18 L-25 18 C-35 18 -38 14 -39 2 Q-41 -12 -47 -17Z',lacquer,'#f7bb61',1.54);
    path(g,'M-46 -17 Q-38 -23 -33 -9 C-28 6 -9 2 0 2 Q22 3 27 -4 C32 -15 42 -8 37 -3',null,'#ffedb7',2.72);
    path(g,'M-36 5 C-30 19 -14 9 -10 12 Q-2 15 6 11 C17 6 19 17 28 6',null,'#f6ae60',1.14);
    for(let i=-2;i<=2;i++)ellipse(g,i*10-3,8,1.24,1.22,'#fff2a4');
    bell(g,-39,-8,-.14);bell(g,32,0,.11);
  });
  function crossing(g,w,h,time,side,still) {
    const slim=w/h<.92;
    const k=slim?min(w*.00191,h*.00094):min(w*.00118,h*.00121);
    const duration=slim?10:11.75, gap=1.45, length=w+338*k;
    const lap=floor(time/(duration+gap)), phase=time-lap*(duration+gap);
    const progress=still?((slim ? .526:side ? .475:.734)*w+153*k)/length:phase/duration;
    const cx=length*progress-153*k;
    const t=still?3.82:time;
    const cycle=t*6.32;
    // The entire team follows the same arc, including the trail shed earlier.
    const height = x => {
      const u=x/w;
      return h*((slim ? .279:side ? .327:.291)+(slim ? .31:.442)*(u-.56)**2+
        (slim ? .0065:.012)*sin(8.6*u+lap*.68)+.004*sin(14*u+1.8));
    };
    const pitch = x => atan((height(x+4)-height(x-4))*.125);
    const tow=cx-105*k, tilt=pitch(tow);
    const right=tow-k*(43*cos(tilt)+17*sin(tilt));
    const startY=height(tow)+k*(9+1.55*sin(cycle*2)-43*sin(tilt)+17*cos(tilt));
    const reach=min(w*.55,466*k);
    if(right>reach+w || cx<-159*k)return;
    const offset=startY-height(right);
    const tail=x=>height(x)+offset;
    const edge=clamp((w+reach-right)/reach);
    for(let j=0;j<3;j++){
      const beam=gradient(g.createLinearGradient(right-reach,0,right,0),[[0,'#ffc77200'],[.56,'#ffad3988'],[.88,'#ffe8aadd'],[1,'#fff5cd']]);
      g.globalAlpha=(j===0 ? .66:.29)*edge;
      g.lineWidth=(j===0?1.44:.68)*k;g.strokeStyle=beam;
      g.beginPath();
      for(let i=0;i<=40;i++){
        const f=i/40,x=right-reach*f;
        g.lineTo(x,tail(x)+k*(sin(f*11-t*2.8+j*1.4)*(4+13*f)+j*4-6));
      }
      g.stroke();
    }
    for(let j=0;j<183;j++){
      const f=(hash(j+19)+t*(length/duration)/reach)%1;
      const x=right-reach*f;
      const y=tail(x)+(3+f*38)*k*sin(j*71.16)+f*f*k*24;
      const size=k*(1.14+hash(j+633)**2*2.44);
      const alive=(1-f**1.34)*(.71+.32*cos(j*88+t*3.21))*edge;
      if(j%15===0)sprite(g,glint,x,y,size*4.3,alive);
      else sprite(g,inks[j%3?0:4].tip,x,y,size,alive);
      if(j%4===0)sprite(g,inks[0].haze,x,y,size*4,alive*.41);
    }
    // A near deer, a slightly smaller lead deer and a red lacquer sleigh.
    const team=[[-105,9,1],[0,1,.98],[100,-2,.91]].map(([dx,dy,z],i)=>{
      const x=cx+dx*k;
      return {x,y:height(x)+k*(dy+sin(cycle*2-i*1.5)*(i?2.5:1.55)),angle:pitch(x),z};
    });
    g.save();g.globalAlpha=1;g.globalCompositeOperation='source-over';g.lineCap='round';
    for(let i=0;i<2;i++) {
      const a=team[i],b=team[i+1];
      for(const offset of [-2,2]) {
        const x1=a.x+(i?9:28)*k,y1=a.y+((i?-4:-5)+offset)*k+(x1-a.x)*a.angle;
        const x2=b.x+15*k,y2=b.y+(-10+offset)*k+(x2-b.x)*b.angle;
        g.beginPath();g.moveTo(x1,y1);g.quadraticCurveTo((x1+x2)/2,(y1+y2)/2+(17+2*sin(cycle+i))*k,x2,y2);
        g.strokeStyle=offset>0?'#ffc16b':'#f9e1ae';g.lineWidth=max(.68,1.16*k);g.stroke();
      }
    }
    for(let i=0;i<3;i++) {
      const item=team[i];
      g.save();g.translate(item.x,item.y);g.rotate(item.angle);g.scale(k,k);
      if(i)deer(g,0,0,item.z,cycle+i*1.89,i===2);
      else g.drawImage(sleigh,-60,-43,112.5,81.25);
      g.restore();
    }
    g.restore();
    for(let i=0;i<3;i++) {
      const {x,y,angle}=team[i];
      const dx=(i?27:-39)*k, dy=(i?-5:-3)*k;
      sprite(g,inks[4].haze,x+dx*cos(angle)-dy*sin(angle),y+dx*sin(angle)+dy*cos(angle),11*k,.72+.12*sin(cycle+i));
    }
  }

  function skyShow(g,{w,h,t,kind,age=-1,still=false,side=false}) {
    if (!(w>0 && h>0) || (age<0 && !clicked.length)) return;
    g.save();
    g.globalAlpha=1;
    g.globalCompositeOperation='lighter';
    if(age>=0) {
      if(kind===1)wishes(g,w,h,still?3.8:age,side);
      if(kind===2)crossing(g,w,h,age,side,still);
      if(kind===3 || kind===4)festival(g,w,h,age,side,still);
    }
    for(let i=clicked.length-1;i>=0;i--) {
      const fire=clicked[i],a=t-fire.start;
      if(a>2.9 || a<-.03) {clicked.splice(i,1);continue;}
      const r=min(w*.184,h*.17);
      explode(g,fire.x,fire.y,r,still ? .66:max(0,a),fireworks[fire.type],.54+.54*clamp(r/136),h);
    }
    g.restore();
  }
  let cursor=0;
  skyShow.clear=()=>{clicked.length=0};
  skyShow.burst=(x,y,t)=>{
    if(!Number.isFinite(x+y+t))return;
    if(clicked.length>=4)clicked.shift();
    clicked.push({x,y,start:t,type:[1,2,0,3,7,5,6][cursor++%7]});
  };
  window.skyShow=skyShow;
})();
