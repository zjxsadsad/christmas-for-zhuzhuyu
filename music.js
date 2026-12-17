// We Wish You a Merry Christmas, a little waltz for felt piano and music box.
// Everything, including the soundboard, room and snow, is synthesized locally.
(() => {
  'use strict';
  const button = document.querySelector('#music');
  const Audio = window.AudioContext || window.webkitAudioContext;
  let ctx, room, master, music, effects, festive, timer;
  let armed = false, playing = false, muted = false, finale = false;
  let away = document.hidden, origin = 0, cursor = 0, saved = 0, foot = 1;
  const samples = new Map(), last = new Map();
  const rate = 24000, tau = Math.PI * 2;
  const freq = n => 440 * 2 ** ((n - 69) / 12);
  const quiet = () => !armed || muted || away || document.hidden;

  // Each row is one 3/4 measure. The pickup belongs outside the first measure.
  const tune = [
    [[72,1],[72,.5],[74,.5],[72,.5],[71,.5]], [[69,1],[69,1],[69,1]],
    [[74,1],[74,.5],[76,.5],[74,.5],[72,.5]], [[71,1],[67,1],[67,1]],
    [[76,1],[76,.5],[77,.5],[76,.5],[74,.5]], [[72,1],[69,1],[67,.5],[67,.5]],
    [[69,1],[74,1],[71,1]], [[72,2],[67,1]],
    [[72,1],[72,1],[72,1]], [[71,2],[71,1]],
    [[72,1],[71,1],[69,1]], [[67,2],[74,1]],
    [[76,1],[74,.5],[72,.5],[79,1]], [[67,1],[67,1],[67,.5],[67,.5]],
    [[69,1],[74,1],[71,1]], [[72,2.8]]
  ];
  const harmony = [
    [48,55,64,67],[41,53,57,60],[50,57,62,65],[43,55,59,62],
    [40,52,55,60],[41,53,57,64],[43,50,59,65],[48,55,60,64],
    [48,55,60,64],[47,55,59,62],[45,52,60,64],[43,50,59,62],
    [40,52,60,64],[41,53,57,64],[43,50,59,65],[36,48,55,64]
  ];
  const interlude = [
    [41,53,57,64,69,72],[40,52,55,62,67,71],[45,52,60,64,69,76],[43,50,59,62,67,74],
    [41,53,57,60,64,72],[40,52,55,59,64,71],[38,50,57,60,65,69],[43,50,55,59,62,67]
  ];
  function arrange() {
    const events = [], bars = [];
    let time = 0;
    function note(offset, type, n, level, pan, length) {
      events.push({ t: time + offset, type, n, level, pan, length });
    }
    for (let pass = 0; pass < 2; pass++) {
      note(0, pass ? 'box' : 'felt', 67, .14, .02, 1.6);
      time += .60;
      tune.forEach((row, i) => {
        bars.push({time, chord:harmony[i]});
        const beat = (pass ? .546 : .575) * (i === 15 ? 1.16 : i === 7 ? 1.045 : 1);
        const [root, fifth, third, top] = harmony[i];
        const celesta = (i >= 8) !== !!pass;
        let pos = 0;
        row.forEach(([n, d], j) => {
          const offset = pos * beat + (j ? .009 * Math.sin(i + 2*j) : .005);
          const accent = (j ? .86 : 1) * (d < 1 ? .88 : 1);
          note(offset, celesta ? 'box' : 'felt', n, (celesta ? .115 : .149)*accent, .10, .66+d*.53);
          if (celesta || (!j && i % 2 === 0))
            note(offset+.014, 'felt', n-12, (celesta ? .074 : .042)*accent, -.13, .84+d*.54);
          pos += d;
        });
        note(0, 'felt', root, .118, -.24, 2.34);
        if (pass || i >= 4) note(.025, 'pad', root, .064, -.03, 3*beat+.57);
        if (pass && i !== 15) {
          [fifth, third, top, third, fifth].forEach((n,j) =>
            note((j+1)*beat/2+.016, 'felt', n, j===2 ? .061 : .043, -.20+j*.085, 1.39));
        } else {
          note(beat*.97, 'felt', fifth, .062, -.16, 1.58);
          note(beat+ .013, 'felt', third, .046, .07, 1.36);
          note(beat*1.99, 'felt', top, .049, .22, 1.54);
        }
        if ([1,5,9,15].includes(i)) {
          note(beat*1.61, 'bell', top+12, .031, -.52, 2.35);
          note(beat*2.25, 'bell', i===15 ? 79 : third+12, .022, .58, 2.32);
        }
        time += beat * 3;
      });
      if (!pass) {
        interlude.forEach((ch,i) => {
          bars.push({time, chord:ch});
          const beat = .62;
          note(0,'pad',ch[0],.079,-.06,2.83);
          note(.015,'felt',ch[0],.101,-.18,2.73);
          [1,2,3,4,3].forEach((k,j) =>
            note((j+1)*beat/2, 'felt', ch[k], j===3 ? .083 : .059, -.20+j*.10, 1.95));
          note(.07,'box',ch[5],.078,.23,2.46);
          if (!(i%2)) note(1.35,'bell',ch[4]+12,.027,-.48,2.7);
          time += beat*3;
        });
      }
    }
    return { events: events.sort((a,b)=>a.t-b.t), bars, length: time+1.45 };
  }
  const song = arrange();

  // Damped resonators share a few cached buffers across pitches, instead of
  // keeping a bank of real-time oscillators alive on a phone.
  const voices = {
    felt: [3.5, .008, [[1,.67,.91],[1.0014,.23,.80],[2.001,.23,.50],[3.005,.099,.28],[4.012,.049,.17],[5.022,.034,.10]]],
    box:  [3.0, .005, [[1,.77,.68],[1.003,.15,.62],[2.005,.095,.39],[3.94,.053,.24],[5.37,.023,.13]]],
    bell: [3.3, .007, [[1,.62,.85],[1.008,.19,.81],[2.72,.093,.4],[4.17,.034,.21]]],
    pad:  [4.5, .27,  [[1,.51,4],[.997,.24,3.2],[1.002,.21,3.7],[2.006,.15,2.5],[3,.046,2]]],
    bronze: [4.8,.009, [[.5,.27,1.56],[1,.48,1.28],[1.004,.17,1.06],[1.49,.10,.63],[2.006,.14,.72],[2.79,.066,.29],[4.1,.032,.16]]],
    jingle: [.45,.003, [[1,.30,.102],[1.018,.23,.083],[1.71,.26,.064],[2.37,.20,.049],[3.82,.12,.055],[4.31,.064,.031]]],
    clock: [.10,.001, [[.49,.31,.013],[1,.50,.016],[1.53,.28,.011],[2.24,.18,.008],[3.83,.09,.006]]]
  };
  // A soft pressure wave, two bands of distant rumble and a few dying sparks.
  function fireworkBuffer() {
    const audio=ctx.createBuffer(1,Math.floor(1.65*rate),rate);
    const data=audio.getChannelData(0);
    let low=0, body=0, air=0, spark=0;
    for (let i=0;i<data.length;i++) {
      const t=i/rate, noise=Math.random()*2-1;
      low+=.018*(noise-low); body+=.084*(noise-body); air+=.31*(noise-air);
      if (t>.09 && Math.random()<.0023) spark=Math.random();
      spark*=.989;
      const thump=Math.sin(tau*(58*t+1.1*(1-Math.exp(-32*t))))*.35*Math.exp(-9*t);
      const roll=(body-low)*1.7*Math.exp(-4.3*t)+low*2.3*Math.exp(-3*t);
      data[i]=(thump+roll+(air-body)*spark*.53*Math.exp(-2.2*t))*Math.min(1,t/.009);
    }
    return audio;
  }
  function sample(type, key) {
    const id = type + key;
    if (samples.has(id)) return samples.get(id);
    if (type==='firework') {
      const sound=fireworkBuffer();
      samples.set(id,sound);
      return sound;
    }
    const noise = type === 'snow' || type === 'air';
    const [life, attack, partials] = noise ? [type==='snow' ? .32 : 1.08,0,[]] : voices[type];
    const audio = ctx.createBuffer(1,Math.ceil(life*rate),rate);
    const data = audio.getChannelData(0);
    for (const [ratio, amp, decay] of partials) {
      const speed = tau * freq(key) * ratio / rate;
      const r = Math.exp(-1 / (decay*rate));
      const a = 2*r*Math.cos(speed), b = r*r;
      let prev = 0, value = Math.sin(speed)*amp;
      for (let i=0;i<data.length;i++) {
        data[i] += value;
        const next = a*value-b*prev;
        prev=value; value=next;
      }
    }
    let low=0, mid=0, grit=0;
    for (let i=0;i<data.length;i++) {
      const t=i/rate;
      if (noise) {
        const z=Math.random()*2-1;
        low += .071*(z-low); mid += .40*(z-mid);
        if (Math.random()<.009) grit=Math.random();
        grit *= .969;
        data[i] = type==='snow'
          ? (low*1.65+(mid-low)*(.18+grit))*Math.min(1,t/.018)*Math.exp(-t*12)*(1+.26*Math.sin(86*t))
          : (mid-low)*.49*Math.sin(Math.PI*t/life)**2;
      } else {
        data[i] *= Math.min(1,t/attack) * Math.min(1,(life-t)/.12);
      }
    }
    samples.set(id,audio);
    return audio;
  }
  function makeRoom() {
    const length = Math.floor(ctx.sampleRate * 1.64);
    const ir = ctx.createBuffer(2,length,ctx.sampleRate);
    for (let side=0;side<2;side++) {
      const data=ir.getChannelData(side);
      let filtered=0;
      for(let i=0;i<length;i++) {
        const t=i/ctx.sampleRate;
        filtered += .32 * (Math.random()*2-1-filtered);
        data[i]=filtered*Math.exp(-4.4*t)*Math.min(1,t/.024);
      }
    }
    return ir;
  }
  function connect() {
    if (master) return;
    master=ctx.createGain();
    master.gain.value=.80;
    master.connect(ctx.destination);
    const input=ctx.createGain(), filter=ctx.createBiquadFilter();
    filter.type='lowpass'; filter.frequency.value=6100; filter.Q.value=.4;
    input.connect(filter); filter.connect(master);
    const hall=ctx.createConvolver(), wet=ctx.createGain();
    hall.buffer=room || (room=makeRoom());
    wet.gain.value=.19;
    filter.connect(hall); hall.connect(wet); wet.connect(master);
    const makeBus=()=>{
      const gain=ctx.createGain();
      gain.connect(input);
      return {gain,active:new Set()};
    };
    music=makeBus(); effects=makeBus();
  }
  function ready() {
    if (quiet() || !Audio) return false;
    try {
      if (!ctx || ctx.state==='closed') {
        ctx=new Audio();
        master=null;
      }
      // Must run synchronously in the gesture on iOS, before an animation or await.
      if (ctx.state!=='running') ctx.resume().catch(()=>{});
      connect();
      return true;
    } catch { return false; }
  }
  function strike(bus,at,type,n,level,pan=0,duration=2) {
    const noise = type==='snow'||type==='air';
    const key = noise ? 60 : type==='pad' ? 43 : n<55 ? 48 : n<68 ? 60 : n<79 ? 72 : 81;
    const src=ctx.createBufferSource(), gain=ctx.createGain();
    const panner=ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    src.buffer=sample(type,key);
    const speed=2**((n-key)/12);
    src.playbackRate.value=speed;
    const end=at+Math.min(duration,src.buffer.duration/speed);
    // A cancelled, not-yet-started note must never fall back to unity gain.
    gain.gain.value=level;
    gain.gain.setValueAtTime(level,at);
    gain.gain.setValueAtTime(level,Math.max(at,end-(type==='pad' ? .57 : Math.min(.25,duration*.28))));
    gain.gain.linearRampToValueAtTime(0,end);
    src.connect(gain);
    if (panner) { panner.pan.value=pan; gain.connect(panner); panner.connect(bus.gain); }
    else gain.connect(bus.gain);
    const voice={src,gain,at};
    bus.active.add(voice);
    src.onended=()=>{
      bus.active.delete(voice);
      src.disconnect(); gain.disconnect(); if (panner) panner.disconnect();
    };
    src.start(at); src.stop(end+.008);
  }
  function fade(bus,seconds=.055) {
    if (!bus) return;
    const now=ctx.currentTime;
    for (const {src,gain,at} of bus.active) {
      if (at>=now) { src.stop(now); continue; }
      const param=gain.gain;
      if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(now);
      else { const value=param.value; param.cancelScheduledValues(now); param.setValueAtTime(value,now); }
      param.linearRampToValueAtTime(0,now+seconds);
      src.stop(now+seconds+.004);
    }
    bus.active.clear();
  }
  function tick() {
    if (quiet() || !playing || finale || !master) return;
    const now=ctx.currentTime;
    // Never replay a backlog after the screen was locked or the browser stalled.
    if (now-origin>song.length) {
      origin+=Math.floor((now-origin)/song.length)*song.length;
      cursor=0;
    }
    while (origin+song.events[cursor].t < now+.29) {
      const e=song.events[cursor++], at=origin+e.t;
      if(at>=now-.044) strike(music,Math.max(now,at),e.type,e.n,e.level,e.pan,e.length);
      if(cursor===song.events.length) { cursor=0; origin+=song.length; }
    }
  }
  function halt(remember) {
    if(timer!=null && remember) saved=((ctx.currentTime-origin)%song.length+song.length)%song.length;
    clearInterval(timer); timer=null;
    fade(music,.11);
  }
  function start() {
    if (!playing || finale || timer!=null || !ready()) return;
    cursor=song.events.findIndex(e=>e.t>=saved);
    if(cursor<0) { cursor=0; saved=0; }
    origin=ctx.currentTime+.055-saved;
    tick(); timer=setInterval(tick,105);
  }
  function silence() {
    stopFestive();
    halt(true);
    fade(effects,.012); last.clear();
    if (!ctx) return;
    // Disconnect the complete graph, including its reverb tail. Build a clean one on return.
    if (master) { master.gain.value=0; master.disconnect(); master=null; }
    music=effects=null;
    if (ctx.state!=='closed') ctx.suspend().catch(()=>{});
  }
  function gesture(event) {
    if (!event.isTrusted || document.hidden || event.isPrimary===false || event.button>0) return;
    armed=true; away=false;
    if (!muted && !button.contains(event.target)) {
      if (ready() && playing) start();
    }
  }
  for (const name of ['pointerup','touchend','click','keydown'])
    document.addEventListener(name,gesture,{capture:true,passive:true});
  button.onclick = event => {
    if (!event.isTrusted || !armed || !Audio) return;
    playing=!playing; muted=!playing; restoreSong=false; finale=false; saved=0;
    if (!playing) { silence(); saved=0; }
    else { fade(effects); start(); }
    button.dataset.muted=muted ? 'yes' : '';
    button.setAttribute('aria-pressed',String(playing));
    button.title=playing ? '关闭音乐' : '播放音乐';
    button.setAttribute('aria-label',button.title);
  };
  // A separate sound control inside the full-screen holiday scenes.
  // Unmuting effects does not opt a visitor into background music.
  let restoreSong=false;
  window.winterAudio={
    get muted(){return muted},
    toggle(){
      if(!muted){restoreSong=playing;muted=true;silence();playing=false}
      else{muted=false;playing=restoreSong;restoreSong=false;if(ready()&&playing)start()}
      button.dataset.muted=muted?'yes':'';
      button.setAttribute('aria-pressed',String(playing));
      button.title=playing?'关闭音乐':'播放音乐';
      button.setAttribute('aria-label',button.title);
    }
  };
  function visibility(hidden) {
    away=hidden;
    if (hidden) silence();
    else if (playing && !finale) start();
  }
  document.addEventListener('visibilitychange',()=>visibility(document.hidden));
  window.addEventListener('pagehide',()=>visibility(true));
  window.addEventListener('pageshow',()=>visibility(document.hidden));
  window.addEventListener('blur',()=>visibility(true));
  window.addEventListener('focus',()=>visibility(document.hidden));

  function cue(name, cooldown) {
    if (!ready() || finale) return false;
    const now=ctx.currentTime;
    if(now-(last.get(name) ?? -10)<cooldown) return false;
    last.set(name,now);
    return true;
  }
  function run(notes,step,level,type='box') {
    const now=ctx.currentTime+.014;
    notes.forEach((n,i)=>strike(effects,now+step*i,type,n,level*(1-.055*i),-.27+.54*i/Math.max(1,notes.length-1),2.02));
  }
  window.chimes=(notes=[76,79,84])=>{
    if (!Array.isArray(notes) || !cue('chimes',.095)) return;
    fade(effects,.043);
    run(notes.filter(Number.isFinite).slice(0,8).map(n=>Math.max(36,Math.min(92,n))),.113,.084);
  };
  window.winterSound=name=>{
    if (name==='return') {
      if (!finale) return;
      finale=false; fade(effects,.18); last.clear();
      if (playing) start();
      return;
    }
    if (!['step','bloom','wish','cat','finish'].includes(name) || !cue(name,name==='step' ? .13 : .28)) return;
    const at=ctx.currentTime+.013;
    if (name==='step') {
      foot=-foot;
      strike(effects,at,'snow',59+foot*.85,.115,foot*.22,.35);
      return;
    }
    fade(effects,.065);
    if(name==='bloom') {
      run([60,67,72,76,79],.113,.085,'felt');
      strike(effects,at+.48,'bell',84,.043,.35,2.1);
    } else if(name==='wish') {
      strike(effects,at,'air',60,.063,-.26,1.1);
      run([67,72,76,79,83,86],.09,.063,'bell');
    } else if(name==='cat') {
      strike(effects,at,'bell',83,.081,.21,.56);
      strike(effects,at+.115,'bell',88,.061,.28,.86);
    } else {
      finale=true; halt(true);
      // A separate three-chord cadence leaves the letter's last line in silence.
      [[41,53,60,64,69,72],[43,55,59,62,67,74],[36,48,55,64,67,72]].forEach((ch,j)=>{
        const when=at+.87*j;
        strike(effects,when,'pad',ch[0],.087,-.03,j===2?3.6:1.64);
        ch.forEach((n,k)=>strike(effects,when+.050*k,'felt',n,k===0 ? .125 : .078,-.29+k*.113,j===2 ? 3.5 : 1.75));
      });
      [76,79,84].forEach((n,i)=>strike(effects,at+2.13+i*.206,'box',n,.080-i*.01,.29-i*.26,2.68));
    }
  };

  // The visiting scenes have their own short reflections. Leaving one silences
  // even its delayed notes without disturbing the carol or the letter sounds.
  const recent = new Map();
  function festiveBus() {
    const gain=ctx.createGain(), tone=ctx.createBiquadFilter(), out=ctx.createGain();
    tone.type='lowpass'; tone.frequency.value=4700; tone.Q.value=.46;
    gain.connect(tone); tone.connect(out); out.connect(master);
    for (const [seconds,level] of [[.049,.13],[.109,.069]]) {
      const tap=ctx.createDelay(.15), bounce=ctx.createGain();
      tap.delayTime.value=seconds; bounce.gain.value=level;
      tone.connect(tap); tap.connect(bounce); bounce.connect(out);
    }
    return {gain,out,active:new Set()};
  }
  function stopFestive() {
    recent.clear();
    if (!festive) return;
    const {out}=festive;
    fade(festive,.038);
    out.gain.setValueAtTime(1,ctx.currentTime);
    out.gain.linearRampToValueAtTime(0,ctx.currentTime+.042);
    setTimeout(()=>out.disconnect(),80);
    festive=null;
  }
  function currentChord() {
    if (timer!=null) {
      const t=(ctx.currentTime-origin+song.length)%song.length;
      for(let i=song.bars.length-1;i>=0;i--) {
        if(song.bars[i].time<=t) return song.bars[i].chord;
      }
    }
    return harmony[0];
  }
  const spacing = {light:.24,peace:1.4,bell:.095,sleigh:1.86,tick:.55,midnight:2.9,firework:.16};
  window.festiveSound=(name,n=0)=>{
    if (name==='stop') { stopFestive(); return; }
    if (!Object.prototype.hasOwnProperty.call(spacing,name) || !ready()) return;
    const at=ctx.currentTime+.012;
    const count=Math.trunc(Number(n)) || 1;
    const index=Math.max(1,Math.min(name==='tick' ? 5 : 3,count));
    const id=(name==='bell' || name==='tick') ? name+index : name;
    if (at-(recent.get(id) ?? -10)<spacing[name]) return;
    recent.set(id,at);
    if (!festive) festive=festiveBus();
    const play=(offset,type,key,level,pan,duration)=>
      strike(festive,at+offset,type,key,level,pan,duration);
    const [root,bass,mid,top]=currentChord();
    switch(name) {
      case 'light':
        play(0,'clock',65,.039,-.12,.09);
        play(.009,'air',68,.058,.05,.65);
        play(.037,'felt',mid,.079,-.19,1.48);
        play(.129,'box',top+12,.042,.24,1.56);
        break;
      case 'peace':
        play(0,'pad',root,.061,0,2.63);
        [bass,mid,top,bass+12].forEach((key,i)=>
          play(.082*i,'felt',key,.070-i*.006,-.28+i*.16,2.34));
        play(.41,'bell',top+12,.039,.28,2.58);
        break;
      case 'bell': {
        const key=[67,72,76][index-1], pan=(index-2)*.21;
        play(0,'bronze',key,.101,pan,2.27);
        play(.036,'jingle',key+12,.028,pan,.28);
        break;
      }
      case 'sleigh':
        // A pair of harness bells passes from left to right in uneven strides.
        for (let i=0;i<8;i++) {
          const u=i/7, pan=1.56*u-.78, level=.025+.032*Math.sin(Math.PI*u);
          const pitch=[83,86,88,84][i%4]-.75*u;
          play(.056+i*.23,'jingle',pitch,level,pan,.36);
          play(.133+i*.23+(i%2)*.016,'jingle',pitch+4.2,level*.62,pan,.31);
        }
        break;
      case 'tick': {
        const side=index%2 ? -1 : 1;
        play(0,'clock',81+side*2,.072+(5-index)*.004,side*.14,.096);
        play(.027,'clock',67+side,.027,side*.10,.068);
        break;
      }
      case 'midnight':
        play(0,'bronze',55,.112,-.19,4.28);
        play(.059,'pad',36,.078,0,3.85);
        [48,55,64,67,72].forEach((key,i)=>
          play(.115+i*.066,'felt',key,.073-i*.005,-.28+i*.14,2.88));
        play(.94,'bronze',60,.092,.18,3.82);
        play(1.34,'box',76,.049,-.22,2.32);
        play(1.57,'bell',79,.034,.26,2.15);
        break;
      case 'firework':
        play(.082,'firework',58+Math.random()*4,.111,Math.random()*.94-.47,1.72);
        break;
    }
  };
})();
