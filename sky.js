// The curtains, moonlight and village all share the scene clock. No separate animation loop.
(() => {
  'use strict';
  const {sin, cos, min, max, floor, ceil, abs} = Math;
  const clamp = x => min(1, max(0, x));
  const fade = x => (x = clamp(x), x * x * (3 - 2 * x));
  function canvas(w, h) {
    const img = document.createElement('canvas');
    img.width = w; img.height = h;
    return img;
  }

  // Small reusable washes of light, with transparent edges in the same colour.
  function wash(rgb, wide = false) {
    const img = canvas(128, 128), g = img.getContext('2d');
    const ramp = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [x, a] of [[0,1], [.15,wide ? .93:.66], [.42,wide ? .56:.24], [.72,wide ? .14:.055], [1,0]]) {
      ramp.addColorStop(x, 'rgba(' + rgb + ',' + a + ')');
    }
    g.fillStyle = ramp; g.fillRect(0, 0, 128, 128);
    return img;
  }
  const honey = wash('255,154,49'), milk = wash('255,234,177');
  const smoke = wash('192,213,244', true), moon = wash('139,196,255');
  function glow(g, sprite, x, y, rx, ry, power) {
    if (power < .003) return;
    g.globalAlpha = min(power, 1);
    g.drawImage(sprite, x - rx, y - ry, rx * 2, ry * 2);
  }

  // Optical density along a ray. Green oxygen emission lies below a much
  // taller, diffuse blue-violet veil. Tabulate the profiles once.
  const green = new Float32Array(512), blue = new Float32Array(512);
  for (let i = 0; i < 512; i++) {
    const z = (i - 80) / 432;
    green[i] = Math.exp(-max(0,z)*4.9) * fade((z+.063)/.097) * fade((1-z)*3);
    blue[i] = Math.exp(-((z-.32)**2)*7.5) * fade((z+.18)/.34) * fade((1-z)*3);
  }
  let sky;
  function buildSky(w,h) {
    const portrait = w / h < .8;
    // The silky haze needs far less resolution than the foreground stars.
    const nx = min(640, max(190, Math.round(w*.54)));
    const ny = min(254, max(110, Math.round(h*.25)));
    const layer = canvas(nx, ny), g = layer.getContext('2d');
    const n = nx * ny;
    const base = {
      w,h,nx,ny,layer,g,portrait,stamp:-1,rgba:g.createImageData(nx,ny),
      a:new Float32Array(n), b:new Float32Array(n), mask:new Float32Array(n)
    };
    // Preserve the brush-painted pine boughs, mountain rim and title.
    const margin = w/h>1.3 ? .065 : 0;
    const tx = h<=560 && w>h ? .24 : .5;
    for (let y=0, p=0; y<ny; y++) {
      const v = y / ny * .57;
      for (let x=0; x<nx; x++,p++) {
        const u = x / nx + (.32-v)*.085;
        const edge = min(u,1-u);
        const title = fade((.285-v)*10)*fade((.31-abs(u-tx))*8);
        base.mask[p] = (1-.86*title) * fade((.55-v)*12)
          * (margin ? fade((edge-margin)*13) : 1);
      }
    }
    return base;
  }
  // Project a folded strip rather than drawing a flat wave. Several rays
  // can land on one column, giving the turns of the fabric a bright seam.
  function curtain(s, t, side) {
    const {nx,ny,a,b,portrait} = s;
    const back = side === 0;
    const count = back ? nx*2 : nx + (nx>>1);
    const yf = ny / .57;
    const k = t*.23 + (side===1 ? .9 : side===-1 ? 4.3 : 2.5);
    for (let j=0; j<count; j++) {
      const u = j/count;
      const knot = 17*u + .58*sin(u*9-k) + .82*sin(k*.67) + side*.83;
      const pleat = knot*1.77 + .46*cos(k*1.4-7*u);
      const fold = sin(knot)*.020 + sin(pleat)*.006;
      let x, y, len, density;
      if (back) {
        x = u + fold*.38;
        y = .394+.09*cos(u*5.4+k*.43)+.021*cos(knot)-.060*u;
        len = .145 + .07*sin(9*u+k)**2;
        density = .145 + .24*sin(13*u-k)**2;
      } else {
        const wing = side===1;
        x = (wing ? .405:.516) + side*(u*.62 + fold);
        y = (wing ? .443:.436) - (wing ? .253:.126)*u
          + .048*sin(u*6.4+.78*cos(k)+(wing ? .38:1.65))
          + .023*cos(knot+.45) + .009*cos(pleat-.28);
        len = (.124 + .204*u + .04*cos(knot+.8)) * (portrait ? .78:1);
        density = fade(u*3.7) * (.82 + .32*sin(u*10.7-k) + .21*cos(knot*1.7+k));
        if (!wing) density *= .79;
      }
      if (portrait) y = .41+(y-.37)*.69;
      const fine = .73 + .16*sin(68*u+k*2.8) + .082*sin(199*u-2*k) + .06*sin(382*u+k*3);
      len *= fine + .22;
      density *= fine;
      // A gentle wind shear leans the tops of the columns towards the east.
      const px = (x - (.32-y)*.085)*nx, left = floor(px), sub = px-left;
      if (left<0 || left>=nx-1 || density<.002) continue;
      const feet = y*yf, dz = 432/(len*yf);
      const start = max(0,ceil(feet-431/dz)), stop = min(ny, floor(feet+80/dz)+1);
      const l = (1-sub)*density, r = sub*density;
      let z = 80+(feet-start)*dz;
      for (let row=start, p=row*nx+left; row<stop; row++, p+=nx, z-=dz) {
        const v = green[z|0], f = blue[z|0];
        a[p] += v*l; a[p+1] += v*r;
        b[p] += f*l; b[p+1] += f*r;
      }
    }
  }
  function aurora(g,w,h,t,power,dream) {
    if (!sky || sky.w!==w || sky.h!==h) sky = buildSky(w,h);
    const {layer,rgba,a,b,mask} = sky;
    const stamp = floor(t*(sky.portrait?17:22));
    if (stamp!==sky.stamp) {
      sky.stamp=stamp; a.fill(0); b.fill(0);
      curtain(sky,t,0); curtain(sky,t,-1); curtain(sky,t,1);
      const data=rgba.data;
      for (let n=0,p=0;n<a.length;n++,p+=4) {
        // A soft shoulder prevents the folded edges from clipping to white.
        const tone = a[n]/(1.31+a[n]), veil = b[n]/(3.5+b[n]);
        const light = (tone+veil*.64);
        if (light*mask[n] < .004) { data[p+3]=0; continue; }
        const mix = tone/light;
        data[p]   = 101-62*mix;
        data[p+1] = 109+146*mix;
        data[p+2] = 255-62*mix;
        data[p+3] = 220*light/(1+light*.5)*mask[n];
      }
      sky.g.putImageData(rgba,0,0);
    }
    g.save();
    g.globalAlpha = .73+.26*power-.07*dream;
    g.transform(1,0,-.085*w/h,1,.085*w*.32,0);
    g.drawImage(layer,-.031*w,0,1.062*w,.57*h);
    g.restore();
  }

  // A narrow crop loses the painted moon. Recreate just its illuminated limb.
  const crescent = canvas(144,144);
  {
    const g = crescent.getContext('2d');
    g.translate(72,72);g.rotate(-.56);
    const edge = g.createLinearGradient(-55,0,12,0);
    edge.addColorStop(0,'#fff9df'); edge.addColorStop(1,'#ffcd84');
    g.beginPath();g.moveTo(-8,-54);
    g.bezierCurveTo(-70,-44,-71,44,-8,54);
    g.bezierCurveTo(-53,37,-53,-37,-8,-54);
    g.fillStyle=edge;g.shadowColor='#ffd98c';g.shadowBlur=6;g.fill();
  }

  // Source locations on village.webp (1672 × 941). The two mobile cutouts
  // follow .land's left/right backgrounds and their feathered side masks.
  const windows = [
    [98,663,46],[119,727,56],[189,742,18],[227,626,25],[246,626,17],[258,707,23],[326,720,18],
    [1574,655,50],[1554,722,56],[1425,718,24],[1415,747,23],[1440,746,20],[1330,702,12]
  ];
  function village(g,w,h,t,light,goodnight,company) {
    const ar=w/h, mobile=ar<=1.3, narrow=ar<.8;
    const sy = h*(narrow ? .62:mobile ? .84:1)/941, sx=mobile?sy:w/1672;
    const top = (h-941*sy)*(narrow ? .8:1);
    const lx = x => x<836 ? x*sx : w-(1672-x)*sx;
    const edge = x => mobile ? fade((.36-min(x,w-x)/w)/.245) : 1;
    for (let i=0;i<windows.length;i++) {
      const [x,y,r] = windows[i], xx=lx(x), yy=top+y*sy;
      if (xx<0 || xx>w || mobile && abs(xx-w/2)<w*.14) continue;
      const flicker = .19+.06*sin(i+1.74*t)+.047*sin(i*2.93+t*.59)+.015*cos(i*1.6+t*5);
      const strength = (flicker+.11*company+.05*light)*edge(xx);
      glow(g,honey,xx,yy,r*sx*1.7,r*sy*1.46,strength);
      glow(g,milk,xx,yy,r*sx*.47,r*sy*.57,strength*.87);
    }
    for (const side of [-1,1]) {
      const x = lx(side<0?71:1598), y = top+(side<0?536:540)*sy;
      const gain = edge(x);
      for (let i=0;i<9;i++) {
        const a = (t*.173+i/9+side*.17+1)%1;
        const dx = -side*(a*45 + sin(a*11-t*.94)*a*14) + 6*sin(a*16-t*1.13);
        const r = (8+23*a)*sy;
        glow(g,smoke,x+dx*sx,y-a*103*sy,r*.86,r*1.24,
          .088*gain*fade(a*7)*fade((1-a)*2.5));
      }
    }
    // On tall screens the original crescent is cropped out by background-size: cover.
    const mx=mobile?w*.5+(380-836)*h/941:w*380/1672, my=h*197/941;
    // Hide the distant moon as the crescent moves forward to cradle the cat.
    if (goodnight>0 && mx>-h*.04) {
      g.save();
      g.globalCompositeOperation='source-over';
      g.globalAlpha=goodnight;
      const r=max(h*.112,w*.055);
      const tint=g.createRadialGradient(mx,my,0,mx,my,r);
      tint.addColorStop(0,'#14294a'); tint.addColorStop(.49,'#11294b');
      tint.addColorStop(1,'rgba(15,37,72,0)');
      g.fillStyle=tint; g.fillRect(mx-r,my-r,2*r,2*r); g.restore();
    }
    if (mx>0) {
      const r=h*(.106+.09*goodnight+.005*sin(.7*t));
      glow(g,moon,mx,my,r*1.2,r*1.2,.088+.24*goodnight);
      glow(g,milk,mx,my,r*.77,r*.77,.11+.11*goodnight+.02*sin(t*.8));
    } else if (mx < -h*.04) {
      const x = w*.146, y = h*(h<700 ? .327:.286), r = min(w*.068,h*.037);
      glow(g,moon,x,y,r*4.5,r*4.5,.16+.28*goodnight);
      glow(g,milk,x-r*.21,y+r*.14,r*2.7,r*2.7,.24+.16*goodnight+.03*sin(t*.8));
      g.globalAlpha=.87*(1-goodnight);
      g.drawImage(crescent,x-r,y-r,2*r,2*r);
    }
  }

  const trail = canvas(320,24);
  {
    const g = trail.getContext('2d');
    const ramp = g.createLinearGradient(0,0,318,0);
    ramp.addColorStop(0,'#9adaff00'); ramp.addColorStop(.65,'#98d9ff55');
    ramp.addColorStop(.94,'#dff7ffcd'); ramp.addColorStop(1,'#fff6df');
    g.beginPath();g.moveTo(0,12);g.lineTo(318,9);g.lineTo(318,15);g.closePath();
    g.fillStyle=ramp;g.fill();
  }
  function meteor(g,w,h,time,index,peak) {
    const life=.98+.44*sin(index*76.2)**2;
    const a=time/life;
    if (a<=0 || a>=1) return;
    const side=index%3===2?-1:1;
    const path=min(w*.44,h*.6)*(.57+.42*cos(index*42.5)**2);
    const angle=.32+.34*sin(index*6.79)**2;
    const x = w*(.5+side*(.31+.118*sin(index*37.44))) - side*a*path*cos(angle);
    const y = h*(.072+.133*sin(index*9.123)**2) + a*path*sin(angle);
    const alpha = peak*fade(a*5)*fade((1-a)*2.75);
    const r=min(1.15,max(.68,h/880))*(.75+.52*cos(index*55.5)**2);
    const length=path*.42*fade(a*2.9);
    g.save();g.translate(x,y);g.scale(-side,1);g.rotate(angle);
    g.globalAlpha=alpha;
    g.drawImage(trail,-length,-4*r,length,8*r);
    glow(g,moon,0,0,13*r,13*r,alpha*.79);
    glow(g,milk,0,0,4*r,4*r,alpha);
    g.restore();
  }

  window.winterSky = function(g, {w,h,t,cx,base,scale,mode,age,light=0,finale=0,paused}) {
    if (!(w>0 && h>0)) return;
    const ease=paused?1:fade(age/1.2);
    const dream=mode==='dream'?ease:0, company=mode==='company'?ease:0;
    const power=max(mode==='luck'?ease:0, finale);
    g.save();
    g.globalCompositeOperation='lighter';
    aurora(g,w,h,t,power,dream);
    village(g,w,h,t,light,dream,company);
    const strength=.13+.13*light+.05*finale;
    glow(g,honey,cx,base+scale*43,scale*660,scale*135,strength);
    glow(g,milk,cx,base+scale*41,scale*500,scale*61,strength*.82);
    const cycle=floor((t+6)/11);
    meteor(g,w,h,(t+6)%11-7.6,cycle+1,.88);
    if (power>.01) {
      for (let i=0;i<6;i++) {
        const phase = age+5.7-.56*i;
        meteor(g,w,h,phase%5.7,i+floor(phase/5.7)*7+8,power*(.59+.28*cos(i)**2));
      }
    }
    g.restore();
  };
})();
