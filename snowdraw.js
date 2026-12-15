(() => {
  'use strict';
  const card = document.createElement('dialog');
  const icon = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+d+'"/></svg>';
  card.id = 'snow-writing';
  card.setAttribute('aria-label','雪地写字');
  card.innerHTML = `
    <canvas aria-hidden="true"></canvas><canvas aria-hidden="true"></canvas>
    <div class="sw-pad" aria-label="用手指或鼠标在雪地上写字画画" role="img"></div>
    <div class="sw-prompt"><svg viewBox="0 0 84 68" fill="none" aria-hidden="true">
      <path d="M42 60C31 49 4 35 7 19C9 3 31 3 40 22C47 4 70 1 76 15C83 31 58 51 38 61" stroke="#688ab4" stroke-width="2.8" stroke-linecap="round" stroke-dasharray="4 7"/>
    </svg>在雪地上写句话，或画一颗心</div>
    <div class="sw-air" aria-hidden="true"></div>
    <button class="sw-back" type="button" title="收起雪地" aria-label="收起雪地" autofocus>${icon('M5 5l14 14M19 5 5 19')}</button>
    <div class="sw-toolbar" role="group" aria-label="明信片工具">
      <button type="button" class="sw-undo">${icon('M9 4 3 10l6 6M3 10h10c5 0 7.5 3.5 7.5 8v1')}撤销</button>
      <button type="button" class="sw-clear">${icon('M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7')}清空</button>
      <button type="button" class="sw-save">${icon('M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5')}保存明信片</button>
    </div>
    <div class="sw-status" role="status"></div>`;
  document.body.append(card);
  const find = s => card.querySelector(s);
  const [land, ink] = card.querySelectorAll('canvas');
  const pad = find('.sw-pad'), air = find('.sw-air'), back = find('.sw-back');
  const undo = find('.sw-undo'), clear = find('.sw-clear'), save = find('.sw-save');
  const village = new Image(), cat = new Image();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stopped = () => reduced.matches || document.body.classList.contains('still');
  const min = Math.min, max = Math.max, tau = Math.PI*2;
  const history = [];
  let strokes = [], active, focused, width, height, scale, top, bottom, kitty, ready, snowGrain;
  let resizeFrame, drawFrame, messageTimer;
  function prepare(){
    village.src = 'village.webp';
    cat.src = 'kitty.webp';
    return Promise.all([village.decode(),cat.decode(),document.fonts.load('44px Vibes')]);
  }
  function init(canvas){
    canvas.width = Math.round(width*scale);
    canvas.height = Math.round(height*scale);
    const g = canvas.getContext('2d');
    g.setTransform(scale,0,0,scale,0,0);
    return g;
  }
  function soft(g,x,y,rx,ry,color){
    g.save();g.translate(x,y);g.scale(rx,ry);
    const grad = g.createRadialGradient(0,0,0,0,0,1);
    grad.addColorStop(0,color);grad.addColorStop(1,color.slice(0,7)+'00');
    g.fillStyle = grad;g.fillRect(-1,-1,2,2);g.restore();
  }
  function scenery(){
    const w = width, h = height, g = init(land);
    const wide = w/h>1.8, horizon = h*(wide?.32:.305);
    const vh = min(h*1.15,max(w*.563,h*.394)), vw = max(w,vh*1.777);
    g.drawImage(village,0,horizon-vh*.804,vw,vh);
    const snow = g.createLinearGradient(0,horizon,0,h);
    for (const [k,c] of [[0,'#95bfed00'],[.035,'#a1c8f151'],[.105,'#bcdafa'],[.34,'#dbe8fa'],[.65,'#dceafa'],[1,'#aac5e5']]) snow.addColorStop(k,c);
    g.fillStyle = snow;g.fillRect(0,horizon,w,h-horizon);
    soft(g,.17*w,horizon+.11*h,.41*w,.32*h,'#ffdab17a');
    soft(g,.84*w,.72*h,.55*w,.39*h,'#f6d5df8c');
    soft(g,.55*w,.52*h,.49*w,.36*h,'#f1faffc0');
    soft(g,.12*w,.94*h,.38*w,.18*h,'#8badd976');
    // A repeatable, fine-grained crust with occasional ice crystals and wind ripples.
    let seed = 2512;
    const rnd = () => (seed = Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
    const tile = document.createElement('canvas');
    tile.width = 251; tile.height = 233;
    const grain = tile.getContext('2d'), pixels = grain.createImageData(tile.width,tile.height);
    for (let i=0;i<pixels.data.length;i+=4) {
      const v = rnd()<.5 ? 255 : 62;
      pixels.data.set([v,v,v,Math.floor(rnd()**2*22)],i);
    }
    grain.putImageData(pixels,0,0);
    snowGrain = g.createPattern(tile,'repeat');g.fillStyle = snowGrain;g.fillRect(0,horizon,w,h-horizon);
    for(let i=0;i<w*h/225;i++){
      const x=rnd()*w, y=horizon+rnd()*(h-horizon), z=rnd()**3;
      g.fillStyle = i%4 ? '#ffffff8a' : '#799dc037';
      g.beginPath();g.ellipse(x,y,.3+z*1.7,.2+z*.72,-.35+rnd()*.6,0,tau);g.fill();
      if(i%69===0){
        soft(g,x,y,10,9,'#ffffffaa');
        g.fillStyle='#fff';g.fillRect(x-3,y-.5,6,1);g.fillRect(x-.5,y-4,1,8);
      }
    }
    g.save();
    g.textAlign='center';g.textBaseline='middle';
    g.shadowColor='#092143';g.shadowOffsetY=scale;g.shadowBlur=scale*6;
    const size=min(w*.111,h*(wide?.096:.079)), cn=min(w*.046,h*(wide?.047:.03));
    const titleY=h*(w/h<.8?.121:.085);
    g.font=size+'px Vibes,cursive';
    g.fillStyle='#ffe0a1';g.fillText('Merry Christmas',w/2,titleY);
    g.font='500 '+cn+'px "Songti SC","Noto Serif CJK SC",STSong,serif';
    g.fillStyle='#fff2d8';
    const title='祝猪猪鱼圣诞节快乐';
    Array.from(title).forEach((char,i)=>g.fillText(char,w/2+(i-4)*cn*1.19,titleY+size*.76+cn*.4));
    g.restore();
    const cw=min(166,w*.235,h*.177), x=w-cw*.69, y=bottom-cw*.38;
    kitty={x,y,cw};
    soft(g,x,y+cw*.3,cw*.58,cw*.11,'#53658c7a');
    g.drawImage(cat,x-cw*.5,y-cw*.45,cw,cw*cat.height/cat.width);
  }

  // Build a single path so crossed strokes share one continuous hollow.
  function paint(){
    drawFrame=0;
    const g=ink.getContext('2d');
    g.clearRect(0,0,width,height);
    if(!strokes.length)return;
    const path=new Path2D(), h=bottom-top;
    const size=max(5.7,min(14,min(width,h*1.75)*.019));
    for(const stroke of strokes){
      const k=min(width/stroke.w,h/stroke.h);
      const points=stroke.points.map(([x,y])=>[width/2+x*k,top+h/2+y*k]);
      const [x,y]=points[0];
      path.moveTo(x,y);path.lineTo(x+.01,y);
      for(let i=1;i<points.length;i++){
        const a=points[i],b=points[i+1]||a;
        path.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2);
      }
    }
    g.lineCap=g.lineJoin='round';
    for(const [thickness,offset,color] of [
      [1.85,.11,'#90abcb38'],[1.59,.145,'#fafcffcc'],[1.25,-.025,'#adbed5'],
      [1.03,-.035,'#6684af'],[.92,.037,'#7996c0'],[.73,.105,'#92afd4'],[.51,.147,'#a2bcdc']
    ]){
      g.save();g.translate(size*offset*.5,size*offset);g.strokeStyle=color;g.lineWidth=size*thickness;g.stroke(path);g.restore();
    }
    g.save();
    g.globalCompositeOperation='source-atop';g.globalAlpha=.92;
    g.strokeStyle=snowGrain;g.lineWidth=size*1.8;g.stroke(path);
    g.restore();
    // The kitten's small reply, pressed into the same snow.
    const {x,y,cw}=kitty;
    g.save();g.translate(x-.67*cw,y+.21*cw);g.rotate(-.42);g.scale(cw/100,cw/100);
    for(const [cx,cy,rx,ry,a] of [[0,2,9,6.7,0],[-11,-5,3,4.7,-.52],[-4,-10,3.35,5,-.15],[4,-10,3.35,5,.15],[11,-5,3,4.7,.52]]){
      for(const [off,c] of [[1.8,'#fff'],[0,'#718bb3'],[1,'#92acd1']]){
        g.beginPath();g.ellipse(cx,cy+off,rx,ry,a,0,tau);g.fillStyle=c;g.fill();
      }
    }
    g.restore();
  }
  function sync(){
    undo.disabled=!history.length;clear.disabled=!strokes.length;
    card.classList.toggle('sw-used',!!strokes.length);
    paint();
  }
  function resize(){
    if(!card.open||!cat.naturalWidth||!village.naturalWidth)return;
    active=null;
    width=card.clientWidth;height=card.clientHeight;
    scale=min(3,Math.sqrt(4000000/(width*height)),max(devicePixelRatio,2160/max(width,height)));
    top=height*.345;
    bottom=find('.sw-toolbar').offsetTop-max(9,height*.022);
    pad.style.top=top+'px';pad.style.height=(bottom-top)+'px';
    scenery();init(ink);sync();
    save.disabled=false;
  }
  function notify(text){
    clearTimeout(messageTimer);find('.sw-status').textContent=text;
    messageTimer=setTimeout(()=>find('.sw-status').textContent='',2200);
  }
  function addPoint(e){
    const points=active.stroke.points, prev=points.at(-1);
    const x=e.clientX-width/2, y=min(bottom,max(top,e.clientY))-(top+bottom)/2;
    if(!prev||Math.hypot(x-prev[0],y-prev[1])>.85)points.push([x,y]);
  }
  pad.onpointerdown=e=>{
    if(active||e.button!==0||save.disabled||!e.isPrimary)return;
    e.preventDefault();pad.setPointerCapture(e.pointerId);
    const stroke={w:width,h:bottom-top,points:[]};
    active={id:e.pointerId,stroke};addPoint(e);
    history.push(null);strokes.push(stroke);
    notify('');sync();
  };
  pad.onpointermove=e=>{
    if(active?.id!==e.pointerId)return;
    const samples=e.getCoalescedEvents?.();
    for(const sample of samples?.length?samples:[e])addPoint(sample);
    if(!drawFrame)drawFrame=requestAnimationFrame(paint);
  };
  pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{
    if(active?.id!==e.pointerId)return;
    if(e.type==='pointerup')addPoint(e);
    active=null;paint();
    if(strokes.length===1&&!stopped()){
      window.chimes?.([79,84]);
      const {x,y,cw}=kitty, mark=document.createElement('span');
      mark.textContent='✦';mark.style.cssText='position:absolute;color:#f0b453;pointer-events:none;left:'+(x-.67*cw)+'px;top:'+(y-.13*cw)+'px;font-size:23px';
      card.append(mark);
      mark.animate([{opacity:0},{opacity:1,offset:.3},{opacity:0,transform:'translateY(-24px)'}],{duration:850}).onfinish=()=>mark.remove();
    }
  };
  undo.onclick=()=>{
    if(!history.length)return;
    active=null;
    const old=history.pop();
    if(old)strokes=old;else strokes.pop();
    sync();
  };
  clear.onclick=()=>{
    if(!strokes.length)return;
    active=null;history.push(strokes);strokes=[];sync();
  };
  save.onclick=()=>{
    const output=document.createElement('canvas');
    output.width=land.width;output.height=land.height;
    const g=output.getContext('2d');
    g.drawImage(land,0,0);g.drawImage(ink,0,0);
    try {
      output.toBlob(blob=>{
        if(!blob){notify('图片生成失败，请重试');return}
        const link=document.createElement('a');
        link.href=URL.createObjectURL(blob);link.download='猪猪鱼的雪地明信片.png';
        card.append(link);link.click();link.remove();
        setTimeout(()=>URL.revokeObjectURL(link.href),60000);
        notify('明信片已生成');
      },'image/png');
    }catch{notify('请用网页版或单文件版保存图片')}
  };
  back.onclick=()=>card.close();
  card.addEventListener('keydown',e=>{
    e.stopPropagation();
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undo.click()}
  });
  card.addEventListener('close',()=>{
    active=null;air.replaceChildren();cancelAnimationFrame(drawFrame);drawFrame=0;
    cancelAnimationFrame(resizeFrame);notify('');
    land.width=ink.width=1;
    focused?.focus({preventScroll:true});
    window.dispatchEvent(new Event('snowend'));
  });
  window.addEventListener('resize',()=>{
    if(card.open){cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(resize)}
  });
  window.snowWriting = {
    open(){
      if(card.open)return;
      focused=document.activeElement;
      save.disabled=true;card.showModal();back.focus({preventScroll:true});
      window.dispatchEvent(new Event('snowstart'));
      for(let i=0;i<36;i++){
        const el=document.createElement('i'), v=1+Math.random()*3.2;
        el.style.cssText='left:'+Math.random()*100+'%;width:'+v+'px;height:'+v+'px;animation-duration:'+(24-v*3)+'s;animation-delay:-'+Math.random()*24+'s';
        air.append(el);
      }
      (ready ||= prepare()).then(resize).catch(()=>{ready=null;notify('雪景加载失败，请重新打开')});
    }
  };
})();
