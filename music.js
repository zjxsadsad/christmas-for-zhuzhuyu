// A tiny clockwork arrangement of the traditional carol We Wish You a Merry Christmas.
(() => {
  let ctx, mix, musical=false, timer, next, index=0, bus, delay, back;
  const toggle=document.querySelector('#music');
  const score=[
    [67,1],[72,1],[72,.5],[74,.5],[72,.5],[71,.5],[69,1],[69,1],[69,1],
    [74,1],[74,.5],[76,.5],[74,.5],[72,.5],[71,1],[67,1],[67,1],
    [76,1],[76,.5],[77,.5],[76,.5],[74,.5],[72,1],[69,1],[67,.5],[67,.5],
    [69,1],[74,1],[71,1],[72,2],[67,1],
    [72,1],[72,1],[72,1],[71,2],[71,1],[72,1],[71,1],[69,1],[67,2],[74,1],
    [76,1],[74,.5],[72,.5],[79,1],[67,1],[67,1],[67,.5],[67,.5],
    [69,1],[74,1],[71,1],[72,2],[0,3]
  ];
  const chords=[[48,55,64],[53,60,65],[50,57,62],[43,55,59],[48,55,64],[53,60,64],[50,57,65],[48,55,64],
    [48,55,64],[43,55,62],[45,52,60],[43,55,59],[48,55,64],[45,53,60],[43,55,59],[48,55,64]];
  const beat=.475;
  let notes=[],time=0;
  for(const [n,b] of score){if(n)notes.push({t:time,n,v:.112,d:1.6});time+=b}
  chords.forEach((ch,i)=>{[0,1,1.5,2].forEach((v,j)=>notes.push({t:1+i*3+v,n:ch[[0,1,2,1][j]],v:j?.032:.071,d:j?1.45:2.2}))});
  notes.sort((a,b)=>a.t-b.t);
  function ready(){
    if(!ctx){
      const AC=window.AudioContext||window.webkitAudioContext;
      if(!AC)return false;
      ctx=new AC();mix=ctx.createGain();mix.gain.value=.64;mix.connect(ctx.destination);
      bus=ctx.createGain();bus.connect(mix);
      delay=ctx.createDelay();delay.delayTime.value=.29;back=ctx.createGain();back.gain.value=.20;
      mix.connect(delay);delay.connect(back);back.connect(ctx.destination);back.connect(delay);
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
    return true;
  }
  function tone(at,n,vol,dest,duration=1.8){
    const f=440*2**((n-69)/12);
    for(const [ratio,level,life] of [[1,1,1],[2.002,.28,.65],[3.013,.098,.36],[5.16,.045,.18]]){
      const a=ctx.createOscillator(),env=ctx.createGain(),end=at+duration*life;
      a.frequency.setValueAtTime(f*ratio,at);
      env.gain.setValueAtTime(.00003,at);env.gain.exponentialRampToValueAtTime(vol*level,at+.009);
      env.gain.exponentialRampToValueAtTime(Math.max(.00005,vol*level*.22),at+duration*life*.23);
      env.gain.exponentialRampToValueAtTime(.00003,end);a.connect(env).connect(dest);
      a.start(at);a.stop(end+.03);a.onended=()=>{a.disconnect();env.disconnect()};
    }
  }
  function tick(){
    while(next+notes[index].t*beat<ctx.currentTime+.25){
      const p=notes[index++];tone(next+p.t*beat,p.n,p.v,bus,p.d);
      if(index===notes.length){next+=time*beat;index=0}
    }
  }
  function play(){
    if(!ready())return;
    musical=!musical;toggle.setAttribute('aria-pressed',String(musical));
    toggle.title=musical?'关闭音乐':'播放音乐';toggle.setAttribute('aria-label',toggle.title);
    bus.gain.cancelScheduledValues(ctx.currentTime);bus.gain.setTargetAtTime(musical?1:0,ctx.currentTime,.045);
    if(musical){next=ctx.currentTime+.08;index=0;tick();timer=setInterval(tick,110)}
    else clearInterval(timer);
  }
  toggle.onclick=play;
  window.chimes=(tune=[76,79,84])=>{
    if(!ready()||toggle.title==='播放音乐'&&toggle.dataset.muted)return;
    tune.forEach((n,i)=>tone(ctx.currentTime+.015+i*.11,n,.081,mix,2.1));
  };
  toggle.addEventListener('click',()=>{toggle.dataset.muted=musical?'':'yes'});
  document.addEventListener('visibilitychange',()=>{if(!ctx)return;if(document.hidden)ctx.suspend();else if(musical)ctx.resume()});
})();
