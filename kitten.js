// Articulated version of the clover sticker. Coordinates follow the supplied silhouette.
(() => {
  const flower = 'M124 49 C100 30 71 43 63 72 Q56 93 72 108 C42 112 37 157 66 168 C65 196 93 215 118 196 C124 227 165 229 175 196 C208 217 244 187 214 149 C262 156 265 103 232 96 C254 54 209 41 185 65 C185 17 142 18 124 49Z';
  const tail = 'M248 236 Q275 272 301 249 C323 227 349 254 333 275 Q310 302 263 276Z';
  const body = 'M194 210 Q162 242 176 263 Q153 283 180 295 Q200 304 215 291 C227 307 259 308 269 293 Q278 281 257 230Z';
  const head = 'M154 98 Q195 40 264 104 C320 77 352 119 338 178 Q328 248 246 225 Q156 208 154 98Z';
  const stem = 'M182 198 Q177 215 172 255 Q178 273 197 261 L203 201Z';
  const paw = 'M211 233 Q185 224 197 208 Q209 196 230 217';
  const eye = 'M275 183 L260 189 L274 198';
  const border = '#47443f';
  const shape=(p,fill='white',weight=8)=>'<path d="'+p+'" fill="'+fill+'" stroke="'+border+'" stroke-width="'+weight+'"/>';
  const ivory=p=>'<path d="'+p+'" stroke="#fffdf9" fill="#fffdf9" stroke-width="22"/>';
  const kitty=document.querySelector('#sprite');
  const art=`<svg viewBox="20 2 352 320" aria-hidden="true" class="kitten" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <defs>
   <linearGradient id="catfur" x1="0" y1="0" x2=".1" y2="1"><stop stop-color="#fffefa"/><stop offset=".8" stop-color="#fffdfc"/><stop offset="1" stop-color="#f4e9e3"/></linearGradient>
   <linearGradient id="catleaf" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#eef1b7"/><stop offset=".6" stop-color="#d5dda5"/><stop offset="1" stop-color="#bfc887"/></linearGradient>
   <radialGradient id="catblush"><stop stop-color="#ff9798" stop-opacity=".67"/><stop offset="1" stop-color="#ffa39e" stop-opacity="0"/></radialGradient>
   <clipPath id="clipTail"><path d="${tail}"/></clipPath>
  </defs>
  <g id="catPose">
   <g id="catTail">${ivory(tail)}${shape(tail,'url(#catfur)')}<ellipse cx="326" cy="253" rx="21" ry="25" fill="#d8d2cf" clip-path="url(#clipTail)"/>${shape(tail,'none')}</g>
   ${ivory(body)}${shape(body,'url(#catfur)')}
   <g id="catFace">${ivory(head)}${shape(head,'url(#catfur)')}
   <path d="M216 76 Q244 79 261 107 L214 140Z" fill="#e4dad6"/>
   <ellipse cx="270" cy="205" rx="22" ry="12" fill="url(#catblush)"/>
   <path d="M211 184q7 12 16 8q7 9 16 6" stroke="${border}" stroke-width="4"/>
   <path id="catEye" d="${eye}" stroke="${border}" stroke-width="8"/>
   </g>
   <g id="catClover">
    ${shape(stem,'#c3cd87')}
    <circle cx="169" cy="229" r="12" fill="#ded6d0" stroke="${border}" stroke-width="7"/>
    ${ivory(flower)}${shape(flower,'url(#catleaf)')}
    <path d="M73 108 Q88 117 104 118 M185 65 Q181 81 165 98 M118 196 Q119 178 126 159 M214 149 Q200 142 193 142" stroke="#a8ad76" stroke-width="7"/>
    <path d="M131 84 l5 15 M179 111 l-12 7 M154 157 l6 9 M112 139 l-13 6" stroke="#fffde0" stroke-width="8"/>
    <path d="M137 117 Q144 123 154 123 Q147 131 148 141 Q140 134 130 134 Q138 127 137 117" fill="#fffde0"/>
   </g>
   ${shape(paw,'url(#catfur)',6)}
   <g id="catHeart" fill="#ee6064" stroke="#fff6d7" stroke-width="3"><path d="M321 79 C283 53 312 33 322 50 C340 31 356 56 321 79Z"/></g>
  </g></svg>`;
  kitty.innerHTML=art;
  const get=id=>kitty.querySelector('#cat'+id);
  const tailE=get('Tail'),pose=get('Pose'),face=get('Face'),clover=get('Clover'),eyeE=get('Eye'),love=get('Heart');
  let stamp=-1;
  function set(t,walk,shy,sleep,plant,lift,facing) {
    const step=t*14, a=Math.sin(t*2.3), bounce=walk*Math.abs(Math.sin(step));
    if(stamp===t&&!walk&&!shy&&!sleep&&!plant&&!lift)return;
    stamp=t;
    pose.setAttribute('transform','translate(0 '+(-15*bounce+sleep*6-lift*6)+') rotate('+(walk*5*Math.cos(step)+a*1.4+sleep*7)+' 219 287)');
    face.setAttribute('transform','rotate('+(a*2+shy*7+sleep*9-10*lift)+' 217 202)');
    clover.setAttribute('transform','rotate('+(-2*a-6*walk*Math.cos(step)+shy*28-plant*19+lift*8)+' 177 219) translate(0 '+(-shy*12+plant*22)+')');
    tailE.setAttribute('transform','rotate('+(Math.sin(t*3)*10-13+sleep*24+9*walk*Math.sin(step))+' 264 261)');
    eyeE.setAttribute('d',sleep>.4?'M258 189q10 9 19-1':shy>.2?'M275 182l-15 7 15 8':eye);
    love.style.opacity=String(Math.min(1,shy*2));
    love.setAttribute('transform','translate(0 '+((shy-1)*29)+')');
    kitty.querySelector('svg').style.transform='scaleX('+facing+')';
  }
  window.catRig={set,flower,head,body,tail};
})();
