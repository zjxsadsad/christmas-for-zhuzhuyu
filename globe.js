(() => {
  'use strict';
  const {min,max,hypot,abs,sin,cos,sqrt,PI,floor,ceil} = Math, tau = 2*PI;
  const clamp = (x,lo=0,hi=1) => max(lo,min(hi,x));
  const ease = x => (x=clamp(x),x*x*(3-2*x));
  const icon = d => '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.65" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>';
  const dialog = document.createElement('dialog');
  dialog.id = 'snow-globe';
  dialog.setAttribute('aria-label','圣诞水晶球');
  dialog.innerHTML = `
    <canvas class="sg-air" aria-hidden="true"></canvas>
    <button type="button" class="sg-toy" autofocus aria-label="摇动水晶球" aria-describedby="sg-tip"><canvas aria-hidden="true"></canvas></button>
    <div class="sg-caption">
      <span id="sg-tip" class="sg-hint">${icon('M2 12h20M6 8l-4 4 4 4M18 8l4 4-4 4')}轻轻滑动，摇一场雪</span>
      <button type="button" class="sg-motion" aria-pressed="false" hidden>${icon('M9 3h6q2 0 2 2v14q0 2-2 2H9q-2 0-2-2V5q0-2 2-2M11 18h2M3 8q-2 4 0 8M21 8q2 4 0 8')}<span>体感摇雪</span></button>
      <span class="sg-status" role="status"></span>
    </div>
    <div class="sg-controls">
      <button type="button" class="sg-pause" aria-pressed="false"></button>
      <button type="button" class="sg-close" title="收起水晶球" aria-label="收起水晶球">${icon('M5 5l14 14M19 5 5 19')}</button>
    </div>`;
  document.body.appendChild(dialog);
  const find = selector => dialog.querySelector(selector);
  const toy = find('.sg-toy'), screen = find('.sg-toy canvas'), air = find('.sg-air');
  const motion = find('.sg-motion'), pause = find('.sg-pause'), status = find('.sg-status');
  const village = new Image(), kitty = new Image();
  let seed = 241224;
  function random() { return (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296; }
  function sheet(w,h=w) {
    const a = document.createElement('canvas'); a.width=Math.round(w); a.height=Math.round(h);
    return a;
  }
  function paint(g,stops) {
    for (const [k,c] of stops) g.addColorStop(k,c);
    return g;
  }
  function oval(g,x,y,rx,ry,fill,angle=0) {
    g.beginPath(); g.ellipse(x,y,rx,ry,angle,0,tau); g.fillStyle=fill; g.fill();
  }
  function blur(g,x,y,rx,ry,color,angle=0) {
    g.save();g.translate(x,y);g.rotate(angle);g.scale(rx,ry);
    const gradient = paint(g.createRadialGradient(0,0,0,0,0,1),[[0,color],[1,color.slice(0,7)+'00']]);
    g.fillStyle=gradient;g.fillRect(-1,-1,2,2);g.restore();
  }
  function star(g,x,y,r,color) {
    g.beginPath();
    for(let i=0;i<8;i++) {
      const radius = i%2?r*.21:r;
      g.lineTo(x+radius*sin(i*PI/4),y-radius*cos(i*PI/4));
    }
    g.closePath();g.fillStyle=color;g.fill();
  }
  const X=500,Y=470,R=442;
  let frame, glass, tree, res, key='', snow=[], last=0, raf=0, active=false, paused=false, pointer;
  let clock=0, twist=0, torque=0, gust=0, direction=0, serial=0, previous, motionOn=false;
  let lastShake=0, lastChime=0, messageTimer;
  function snapshot() {
    if (typeof window.globeTree==='function') return window.globeTree();
    const original=document.getElementById('magic'), scene=document.getElementById('scene');
    const box=document.getElementById('star').getBoundingClientRect();
    const k=parseFloat(scene.style.getPropertyValue('--scale'));
    const ratio=original.width/scene.clientWidth, size=k*1000*ratio/.78;
    const source=sheet(1080), g=source.getContext('2d');
    g.drawImage(original,(box.x+box.width/2)*ratio-size*.5,(box.y+box.height/2)*ratio-size*.11,size,size,0,0,1080,1080);
    g.globalCompositeOperation='destination-in';
    g.fillStyle=paint(g.createLinearGradient(0,0,0,1080),[[0,'#0000'],[.13,'#000'],[1,'#000']]);
    g.fillRect(0,0,1080,1080);
    return source;
  }
  // A deep blue out-of-focus room. The spheres of light are static, so only
  // the tabletop toy needs repainting when the snow moves.
  function room(w,h,k,rect) {
    air.width=Math.round(w*k);air.height=Math.round(h*k);
    const g=air.getContext('2d');g.scale(k,k);
    const ground=rect.top+rect.height*.942, mid=w/2;
    const pal=['#ffb553','#fecf83','#fff4c4','#a6d6ff','#7cbfff'];
    seed=18356;
    g.globalCompositeOperation='lighter';
    for (let i=0;i<86;i++) {
      const u=random(), x=(i%2?u:1-u)*w, y=ground-h*(.04+random()**1.9*.78);
      if (abs(x-mid)<rect.width*.36) continue;
      const r=(.003+.029*random()**2)*min(w,h);
      const c=pal[(random()*(y>ground-.27*h?3:5))|0];
      blur(g,x,y,r*1.9,r*1.9,c+'18');
      const b=paint(g.createRadialGradient(x,y,0,x,y,r),[[0,c+'11'],[.67,c+'1c'],[.8,c+'25'],[1,c+'00']]);
      oval(g,x,y,r,r,b);
    }
    blur(g,mid,rect.top+rect.height*.45,rect.width*.77,rect.width*.74,'#2075ae56');
    g.globalCompositeOperation='source-over';
    const surface=paint(g.createLinearGradient(0,ground-.14*rect.width,0,h),[[0,'#07152a00'],[.23,'#0a1c38a6'],[.38,'#203853c7'],[1,'#030c1ff2']]);
    g.fillStyle=surface;g.fillRect(0,ground-.14*rect.width,w,h);
    blur(g,mid,ground+rect.width*.014,rect.width*.62,rect.width*.095,'#89baf23b');
    blur(g,mid,ground+rect.width*.021,rect.width*.39,rect.width*.12,'#e5954561');
    blur(g,mid,ground+rect.width*.01,rect.width*.51,rect.width*.054,'#000617de');
    blur(g,mid,ground,rect.width*.39,rect.width*.036,'#020711fb');
    for(let i=0;i<310;i++) {
      const x=random()*w, y=ground+(.2*random()-.064)*rect.width;
      if (y>h) continue;
      oval(g,x,y,random()*rect.width*.042+.7,.2+random()*.6,'#ffefd60a');
    }
  }

  function miniature(g) {
    // Recompose the sides of the painting so both cottages fall inside the
    // circular crop. Mirror the very edges into the thickest part of the glass.
    g.fillStyle='#09264a';g.fillRect(0,0,1000,1000);
    const source=sheet(1050,790), s=source.getContext('2d');
    if (village.naturalWidth) s.drawImage(village,0,0,1050,790);
    if (window.winterSky) {
      s.save();s.beginPath();s.rect(0,0,1050,445);s.clip();
      window.winterSky(s,{w:1050,h:790,t:4.75,cx:525,base:650,scale:.48,mode:'idle',age:0,light:.5,finale:0,paused:true});
      s.restore();
    }
    for(let y=0;y<790;y++) {
      const width=1050-282*ease((y-280)/240), x=(1000-width)/2;
      g.drawImage(source,0,y,1050,1,x,y,width,1.2);
      if (x>0) {
        g.save();g.scale(-1,1);
        g.drawImage(source,0,y,160,1,-x,y,160*width/1050,1.2);
        g.drawImage(source,890,y,160,1,-1000+x-160*width/1050,y,160*width/1050,1.2);
        g.restore();
      }
    }
    // Snow drifts and the warm spill from cottage windows.
    const snowBed=paint(g.createLinearGradient(0,617,0,912),[
      [0,'#c2e2ff'],[.16,'#e9f5ff'],[.49,'#9dbce3'],[.82,'#486eac'],[1,'#0e305e']]);
    g.fillStyle=snowBed;g.beginPath();g.moveTo(0,600);g.bezierCurveTo(160,713,335,605,530,627);
    g.bezierCurveTo(700,628,800,692,1000,606);g.lineTo(1000,1000);g.lineTo(0,1000);g.fill();
    for(const x of [164,836]) {
      blur(g,x,593,86,91,'#ffa34d52');blur(g,x,642,119,21,'#ffc06d67');
    }
    blur(g,X,678,344,52,'#1737699c');
    blur(g,X,659,270,52,'#f5b65788');
    seed=7183;
    for(let i=0;i<1100;i++){
      const x=130+random()*740, y=662+random()*160;
      oval(g,x,y,.6+random()*2,.4+random()*.84,i%5?'#ffffff87':'#4566a952');
    }
    tree && g.drawImage(tree,170,69,660,660);
    blur(g,698,681,89,16,'#183865b5');
    if (kitty.naturalWidth) g.drawImage(kitty,618,557,165,165*kitty.naturalHeight/kitty.naturalWidth);
    // A reflection under the snow line gives the bowl a concave lower edge.
    g.fillStyle=paint(g.createLinearGradient(0,711,0,892),[[0,'#061d4600'],[.67,'#0b275383'],[1,'#011d43']]);
    g.fillRect(0,711,1000,210);
    blur(g,500,810,315,36,'#99ddff64');
    for(let i=0;i<125;i++) {
      const x=115+random()*770, y=74+random()*397;
      if(abs(x-500)<(y-62)*.41)continue;
      if(i%11)oval(g,x,y,.95,1,'#f9f7ffbc');
      else star(g,x,y,2+random()*5,'#fff1bde0');
    }
  }
  // The photographic layer is traced once when opening or resizing the toy.
  // Compress the edges, then turn the image back on itself in the glass rim.
  function lens(src, target) {
    const n=src.width, k=n/1000;
    let data;
    try {data=src.getContext('2d').getImageData(0,0,n,n).data;}
    catch (_) {
      // The local-file origin in some browsers disallows pixel readback.
      target.save();target.beginPath();target.arc(X,Y,R,0,tau);target.clip();
      target.drawImage(src,0,0,1000,1000);target.restore();return;
    }
    const out=target.createImageData(n,n), dst=out.data, mid=X*k, high=Y*k, radius=R*k;
    for(let y=floor(high-radius);y<high+radius;y++) {
      const dy=y-high, span=sqrt(max(0,radius*radius-dy*dy));
      for(let x=ceil(mid-span),i=(y*n+x)*4;x<mid+span;x++,i+=4) {
        const dx=x-mid, r2=(dx*dx+dy*dy)/(radius*radius), r4=r2*r2, r8=r4*r4;
        const m=.943+.032*r2+.086*r8-.152*r8*r8*r8*r8;
        const u=mid+dx*m,v=high+dy*m,a=u|0,b=v|0,fx=u-a,fy=v-b, j=(b*n+a)*4;
        const upper=(1-fx)*(1-fy),right=fx*(1-fy),lower=(1-fx)*fy,diag=fx*fy;
        for (let c=0;c<3;c++){
          const q=j+c;
          dst[i+c]=data[q]*upper+data[q+4]*right+data[q+n*4]*lower+data[q+n*4+4]*diag;
        }
        dst[i+3]=255;
      }
    }
    target.putImageData(out,0,0);
  }

  function optics(g) {
    g.save();
    g.beginPath(); g.arc(X,Y,R,0,tau);g.clip();
    const edge=paint(g.createRadialGradient(X,Y,0,X,Y,R),[
      [0,'#f0fdff00'],[.64,'#b7dcff00'],[.78,'#91caff0d'],[.866,'#3359841f'],
      [.919,'#0e173f77'],[.937,'#5e8eb03f'],[.954,'#ddf8ff61'],[.964,'#13356887'],
      [.973,'#9dbeee4f'],[.982,'#ebfcff91'],[.991,'#5b8dc5b0'],[1,'#e8faffd0']]);
    g.fillStyle=edge; g.fillRect(0,0,1000,1000);
    function shine(r,from,to,width,alpha,offset=0) {
      const x=X+cos(from)*r,y=Y+sin(from)*r;
      const gloss=paint(g.createLinearGradient(x,y,X+cos(to)*r,Y+sin(to)*r),[
        [0,'#d7fbff00'],[.26,'#dcf4ff80'],[.5,'#ffffff'],[.74,'#e7f8ff87'],[1,'#acd4ff00']]);
      g.beginPath();g.arc(X,Y+offset,r,from,to);g.lineWidth=width;
      g.globalAlpha=alpha;g.strokeStyle=gloss; g.stroke();g.globalAlpha=1;
    }
    shine(438,2.94,5.35,4.8,.96);shine(429,3.3,4.57,7,.74);
    shine(416,3.15,4.91,2.5,.78);
    shine(437,5.66,7.13,5.4,.92);shine(419,-.49,.92,3,.7);
    shine(425,.87,2.61,12,.63);shine(393,.76,2.39,2.5,.83);
    shine(435,1.91,3.57,2.8,.74);
    // Long, bowed reflections of the two softboxes in the convex surface.
    const high=paint(g.createLinearGradient(190,133,348,285),[
      [0,'#ffffff20'],[.36,'#fcffff85'],[.81,'#d3efff11'],[1,'#e1faff00']]);
    g.fillStyle=high;g.beginPath();g.moveTo(117,367);
    g.bezierCurveTo(143,224,267,106,417,89);g.bezierCurveTo(313,122,223,217,186,309);
    g.bezierCurveTo(161,365,124,397,117,367);g.fill();
    blur(g,242,180,165,22,'#f7ffff75',-.749);
    blur(g,174,244,83,12,'#ffffff87',-.951);
    blur(g,373,95,133,10,'#ffffff64',-.29);
    blur(g,757,185,151,49,'#bfdfff34',.792);
    blur(g,865,308,89,13,'#f2fbffb6',1.15);
    blur(g,882,355,48,5,'#ffffffec',1.2);
    blur(g,856,644,126,18,'#a5ebff83',-1.1);
    blur(g,812,714,75,7,'#f2feffae',-.87);
    blur(g,144,671,108,9,'#eefbffaa',1.02);
    blur(g,113,612,70,4,'#ffffffbe',1.2);
    blur(g,466,841,263,28,'#defbff92');
    const windowLight=paint(g.createLinearGradient(81,0,174,0),[[0,'#f2faff42'],[.62,'#98caff16'],[1,'#bddfff00']]);
    g.fillStyle=windowLight;g.beginPath();g.moveTo(104,388);g.quadraticCurveTo(85,473,117,568);
    g.lineTo(154,576);g.quadraticCurveTo(127,484,153,391);g.closePath();g.fill();
    g.restore();
    g.beginPath();g.arc(X,Y,R-.5,0,tau);g.strokeStyle='#d6f5ffba';g.lineWidth=1.7;g.stroke();
  }

  function pedestal(g) {
    const metal=[[0,'#542a17'],[.032,'#b27638'],[.086,'#f0c06a'],[.145,'#fff3ba'],[.235,'#c78f49'],
      [.37,'#875021'],[.53,'#e6ae60'],[.7,'#ffda87'],[.793,'#bb7933'],[.916,'#744019'],[.96,'#f3c882'],[1,'#683117']];
    const walnut=[[0,'#230d16'],[.05,'#47191c'],[.12,'#803e2b'],[.2,'#a45731'],[.29,'#72321d'],[.43,'#4a1d17'],
      [.62,'#572418'],[.74,'#702e1d'],[.85,'#531a14'],[.936,'#411516'],[.98,'#7c3b27'],[1,'#280e10']];
    function band(r,top,bottom,q,stops,shade=0) {
      const l=X-r, u=X+r, b=q*1.33333;
      g.beginPath();g.moveTo(l,top);g.bezierCurveTo(l,top+b,u,top+b,u,top);
      g.lineTo(u,bottom);g.bezierCurveTo(u,bottom+b,l,bottom+b,l,bottom);g.closePath();
      g.fillStyle=paint(g.createLinearGradient(l,0,u,0),stops);g.fill();
      if (shade) {g.fillStyle='rgba(20,6,7,'+shade+')';g.fill();}
    }
    function lip(r,y,depth,q) {
      band(r,y-3,y+depth+4,q,walnut,.48);
      band(r+1,y,y+depth,q,metal,.07);
      band(r+1,y+1,y+2.8,q,metal);band(r+1,y+depth-2,y+depth,q,metal,.44);
    }
    // The back half of the collar sits behind the bowl.
    g.save();
    g.beginPath();g.rect(0,742,1000,144);g.arc(X,Y,R-1,0,tau);g.clip('evenodd');
    oval(g,X,815,308,45,paint(g.createLinearGradient(192,0,808,0),metal));
    g.restore();
    oval(g,X,1002,348,59,'#140a0f');
    band(348,976,1009,51,walnut,.17);lip(348,994,13,51);
    band(339,955,990,54,walnut);lip(340,969,10,53);
    band(322,935,970,53,walnut,.16);lip(324,952,7,55);
    band(304,843,954,54,walnut);
    g.save();g.clip();
    seed=2412;
    for(let i=0;i<122;i++){
      const dy=random()*119+841, phase=random()*tau;
      g.beginPath();
      for(let j=-310;j<=310;j+=8) {
        const y=dy+54*sqrt(max(0,1-(j/306)**2))+sin(j*.034+phase)*1.47+sin(j*.056+phase)*.59;
        g.lineTo(X+j,y);
      }
      g.lineWidth=.25+random()*1.6;g.strokeStyle=i%2?'#ecaa6717':'#19060629';g.stroke();
    }
    g.restore();
    band(304,845,860,54,walnut,.48);
    lip(305,856,4.4,54);lip(305,948,3.2,54);
    band(294,826,855,55,walnut,.14);lip(297,841,8,55);
    lip(309,812,20,55);lip(305,805,7,55);
    band(303,798,805,55,metal,.26);
    const text='圣诞快乐  猪猪鱼';
    g.font='600 40px "Songti SC","Noto Serif CJK SC",STSong,serif';
    g.textAlign='center';g.textBaseline='middle';
    const gold=paint(g.createLinearGradient(0,-21,0,25),[[0,'#fff4be'],[.35,'#ffe6a0'],[.69,'#edb866'],[1,'#c4843c']]);
    let cursor=-181;
    for(const ch of text) {
      const advance=ch===' '?13:48;
      const x=cursor+advance/2;
      g.save();g.translate(X+x,957-54*(1-sqrt(1-(x/304)**2)));g.rotate(-x*.00067);
      g.fillStyle='#24100f';g.fillText(ch,0,-2.6);g.fillStyle=gold;g.fillText(ch,0,0);g.restore();
      cursor+=advance;
    }
    for(const side of [-1,1]) {
      g.save();g.translate(X+side*222,940);g.rotate(-side*.18);
      star(g,0,0,14,'#f6d18e');
      for(const dx of [-24,24]) {star(g,dx,0,5,'#e5b066');oval(g,dx*.57,0,1.5,1.5,'#fed593');}
      g.restore();
    }
  }
  function layout() {
    if (!active) return;
    const rect=toy.getBoundingClientRect(), w=dialog.clientWidth,h=dialog.clientHeight;
    if(!rect.width || !rect.height)return;
    const ratio=min(2,window.devicePixelRatio||1,Math.sqrt(3200000/(w*h)));
    room(w,h,ratio,rect);
    const width=clamp(Math.round(rect.width*min(2.6,devicePixelRatio||1)),480,1390);
    if(width===key)return;
    key=width;res=width/1000;screen.width=width;screen.height=Math.round(1120*res);
    frame=sheet(width,1120*res);glass=sheet(width,1120*res);
    const src=sheet(width), s=src.getContext('2d',{willReadFrequently:true});
    s.scale(res,res);miniature(s);
    const g=frame.getContext('2d');g.scale(res,res);
    lens(src,g);
    const f=glass.getContext('2d');f.scale(res,res);optics(f);pedestal(f);
    draw();
  }

  const crystals=[0,1,2,3].map(kind=>{
    const a=sheet(48),g=a.getContext('2d');g.translate(24,24);
    if (kind===3) {
      g.strokeStyle='#f6fdff';g.lineCap='round';g.lineWidth=2.5;
      for(let i=0;i<6;i++){
        g.beginPath();g.moveTo(0,0);g.lineTo(0,20);g.moveTo(-5,13);g.lineTo(0,9);g.lineTo(5,13);g.stroke();g.rotate(PI/3);
      }
    } else if (kind===2) {
      blur(g,0,0,24,24,'#fff1aecc');star(g,0,0,20,'#fffde4');
    } else {
      const color=paint(g.createRadialGradient(0,0,0,0,0,23),[[0,'#fff'],[kind ? .18 : .57,'#f1fbffeb'],[1,'#c9e3ff00']]);
      oval(g,0,0,23,23,color);
    }
    return a;
  });
  function settle(p,airborne) {
    const a=random()*tau,r=sqrt(random())*.844;
    p.x=cos(a)*r;p.z=sin(a)*r;
    const floor=.427+.166*p.z+.02*random();
    p.y=airborne ? floor-(floor+sqrt(.93-r*r))*random() : floor;
    p.vx=p.vz=0; p.vy=airborne ? .026+random()*.038 : 0;
  }
  function fill() {
    seed=18225;
    snow=Array.from({length:screen.width>830?820:560},(_,i)=>{
      const p={type:i%41===0?3:i%21===0?2:i%11===0?1:0, dust:i%4===0, phase:random()*tau,mass:.76+random()*.46, r:1.08+random()**2*3.2};
      settle(p,p.dust || i%7===0); return p;
    });
  }
  function advance(dt) {
    clock+=dt;
    torque-=twist*123*dt;torque*=Math.exp(-8.8*dt);
    twist=clamp(twist+torque*dt,-.095,.095);gust*=Math.exp(-1.18*dt);
    for (const p of snow) {
      const floor=.438+.17*p.z;
      if (p.y>=floor-.002 && p.vy>=0 && gust<.01) {
        if (p.dust) {
          p.x=(random()-.5)*1.3;p.z=(random()-.5)*.9;
          p.y=-sqrt(max(.03,.94-p.x*p.x-p.z*p.z));p.vy=.047;
        } else continue;
      }
      const wind=gust*direction*1.32, drag=1/(1+dt*1.65*p.mass);
      p.vx=(p.vx+dt*(wind*p.z+.072*sin(clock*1.12+p.phase)))*drag;
      p.vz=(p.vz-dt*(wind*p.x+.032*cos(clock+p.phase)))*drag;
      p.vy=(p.vy+dt*((p.dust ? .125 : .4)*p.mass+.053*sin(1.7*clock+p.phase)))*drag;
      p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;
      const d=p.x*p.x+p.y*p.y+p.z*p.z;
      if(d>.945) {
        const factor=sqrt(.945/d);p.x*=factor;p.y*=factor;p.z*=factor;
        const bounce=max(0,(p.x*p.vx+p.y*p.vy+p.z*p.vz)*1.32);
        p.vx-=p.x*bounce; p.vy-=p.y*bounce; p.vz-=p.z*bounce;
      }
      if(p.y>floor) {p.y=floor;p.vx*=.71;p.vz*=.71;p.vy=0;}
    }
  }
  function draw() {
    if (!active || !frame) return;
    const g=screen.getContext('2d');
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,screen.width,screen.height);
    g.save();g.translate(500*res,1028*res);g.rotate(twist);g.translate(-500*res,-1028*res);
    g.drawImage(frame,0,0);g.save();g.scale(res,res);
    g.beginPath();g.arc(X,Y,R-8,0,tau);g.clip();
    for(const p of snow) {
      const x=X+R*p.x, y=Y+R*p.y;
      if (p.z<-.06 && y>147 && y<692 && abs(x-X)<(y-122)*.417) continue;
      const r=p.r*(1+p.z*.4)*(p.type===3?3.35:p.type===2?2.7:p.type===1?1.75:1);
      g.globalAlpha=clamp(.73+.21*p.z+.12*sin(clock*2.2+p.phase));
      g.drawImage(crystals[p.type],x-r,y-r,2*r,2*r);
    }
    g.globalCompositeOperation='lighter';g.globalAlpha=1;
    blur(g,500,143,43,43,'#ffd6786e');
    for(let i=0;i<29;i++){
      const progress=(i+1)/31, x=500+sin(i*79.5)*progress*193, y=161+progress*475;
      const twinkle=sin(i*51.7+clock*1.45);
      if(twinkle>.49) {g.globalAlpha=(twinkle-.49)*1.93;star(g,x,y,3.2+twinkle*5,'#fff1a4');}
    }
    g.restore();g.drawImage(glass,0,0);g.scale(res,res);
    g.globalCompositeOperation='lighter';
    const rim=4.06+.09*sin(clock*.45)-twist*2;
    const x=X+cos(rim)*431,y=Y+sin(rim)*431;
    blur(g,x,y,37,37,'#d4f5ff82');star(g,x,y,12+4*sin(clock*2),'#ffffffe6');
    blur(g,259,884,70,13,'#fff1bd52',.18);
    g.restore();
  }
  function play(now) {
    raf=0;
    if (!active || paused || document.hidden) return;
    const dt=last ? min(.054,(now-last)/1000):1/60;
    last=now;
    if(dt>.026){advance(dt/2);advance(dt/2);} else advance(dt);
    draw(); raf=requestAnimationFrame(play);
  }
  function running() {
    cancelAnimationFrame(raf);last=0;
    if (active && !paused && !document.hidden) raf=requestAnimationFrame(play);
  }
  function setPause(value) {
    paused=value;
    pause.innerHTML=icon(value?'M7 4l12 8-12 8z':'M8 5v14M16 5v14');
    pause.title=value?'继续飘雪':'暂停飘雪';pause.setAttribute('aria-label',pause.title);
    pause.setAttribute('aria-pressed',String(value));
    if(value){twist=torque=0;draw();}
    running();
  }
  function shake(x=1,power=1) {
    if(!active || !snow.length)return;
    const now=performance.now();
    direction=x<0?-1:1;
    if(now-lastChime>790) {
      window.chimes?.([72,79,83,88]);lastChime=now;
    }
    if(paused) {
      for(const p of snow) if(random()<.68)settle(p,true);
      draw();return;
    }
    const swirling=gust>.24;
    gust=min(2.2,gust+.88*power);
    torque=clamp(torque+direction*1.06*power,-1.4,1.4);
    for (const p of snow) {
      // A second flick stirs the current, without sending every crystal
      // to the top at the same speed.
      const up=.4+2.48*random(), side=.12+random()*.9;
      if ((p.dust && random()<.55) || (swirling && random()<.58))continue;
      const kick=up*power*(swirling && p.vy<-.4 ? .36 : 1);
      p.vy=clamp(p.vy-((p.y+.98)*.64+.19)*kick,-2.1-p.mass*.42,.1);
      p.vx=clamp(p.vx+.57*direction*side*power+(random()-.5)*1.54*power,-2.1,2.1);
      p.vz=clamp(p.vz+power*(random()-.5)*2.2,-2,2);
    }
  }
  toy.addEventListener('pointerdown',e=>{
    if(!active || pointer || e.button!==0)return;
    toy.setPointerCapture(e.pointerId);
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp,drag:false};
  });
  toy.addEventListener('pointermove',e=>{
    if(e.pointerId!==pointer?.id)return;
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y,d=hypot(dx,dy),dt=e.timeStamp-pointer.time;
    if(d<7 || dt<42)return;
    shake(dx||dy,clamp(d/max(45,dt)*.81,.22,1.15));
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp,drag:true};
  });
  toy.onpointerup=e=>{
    if(pointer?.id!==e.pointerId)return;
    if (!pointer.drag) shake(direction>0?-1:1,.91);
    pointer=null;
  };
  toy.onlostpointercapture=toy.onpointercancel=()=>{pointer=null;};
  toy.onclick=e=>{if(e.detail===0)shake(direction>0?-1:1);};
  dialog.addEventListener('keydown',e=>{
    if (e.key==='Tab')dialog.classList.add('sg-keys');
    if (e.key.startsWith('Arrow')) {e.preventDefault();if(!e.repeat)shake(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1);}
    e.stopPropagation();
  });
  function tell(text) {
    clearTimeout(messageTimer);status.textContent=text;
    messageTimer=setTimeout(()=>{status.textContent='';},3600);
  }
  function moved(e) {
    if (!active || !motionOn || document.hidden) return;
    const a=e.accelerationIncludingGravity,now=performance.now();
    if(!a || a.x==null || a.y==null || a.z==null)return;
    if(previous && now-lastShake>430){
      const strength=hypot(a.x-previous.x,a.y-previous.y,a.z-previous.z);
      if(strength>8){shake(a.x-previous.x,clamp(strength*.064,.6,1.25));lastShake=now;}
    }
    previous={x:a.x,y:a.y,z:a.z};
  }
  function sense(on) {
    motionOn=on;previous=null;
    window.removeEventListener('devicemotion',moved);
    if(on)window.addEventListener('devicemotion',moved,{passive:true});
    motion.setAttribute('aria-pressed',String(on));
    motion.querySelector('span').textContent=on?'关闭体感':'体感摇雪';
  }
  motion.onclick=async()=>{
    if(motionOn){sense(false);return;}
    const session=serial;
    try {
      const api=window.DeviceMotionEvent;
      const ok=typeof api.requestPermission!=='function' || await api.requestPermission()==='granted';
      if(!active || serial!==session)return;
      if(!ok){tell('未获体感授权，仍可滑动摇雪');return;}
      sense(true);tell('轻轻晃动手机，雪就会扬起来');
    } catch (_) {if (active && serial===session)tell('体感暂不可用，仍可滑动摇雪');}
  };
  pause.onclick=()=>setPause(!paused);
  function close() {if(dialog.open)dialog.close();}
  find('.sg-close').onclick=close;
  dialog.addEventListener('close',()=>{
    if(!active || dialog.open)return;
    active=false;serial++;sense(false);running();clearTimeout(messageTimer);
    pointer=null;frame=null;glass=null;tree=null;key='';snow=[];
    window.removeEventListener('resize',layout);
    document.removeEventListener('visibilitychange',running);
    window.dispatchEvent(new Event('globeend'));
  });
  function open() {
    if (active || dialog.open)return;
    active=true;dialog.classList.remove('sg-keys');const session=++serial;
    pointer=null;clock=twist=torque=gust=direction=0;status.textContent='';
    lastChime=-1000;
    motion.hidden=!(window.isSecureContext && window.DeviceMotionEvent && (navigator.maxTouchPoints>0 || matchMedia('(pointer:coarse)').matches));
    const stopped=document.body.classList.contains('still') || matchMedia('(prefers-reduced-motion: reduce)').matches;
    try {tree=snapshot();} catch(error) {active=false;throw error;}
    dialog.showModal();
    window.dispatchEvent(new Event('globestart'));
    window.addEventListener('resize',layout);document.addEventListener('visibilitychange',running);
    if (!village.src) {village.src='village.webp';kitty.src='kitty.webp';}
    const prepare=()=>{
      if(!active || serial!==session)return;
      key='';layout();fill();draw();setPause(stopped);
    };
    if(village.naturalWidth && kitty.naturalWidth)prepare();
    else Promise.allSettled([village.decode(),kitty.decode()]).then(prepare);
  }
  window.snowGlobe={open,close};
})();
