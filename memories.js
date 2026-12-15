(() => {
  'use strict';
  const key = 'zhuzhuyu.tree-photos.v1';
  const dialog = document.createElement('dialog');
  const icon = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+d+'"/></svg>';
  const plus = icon('M12 5v14m-7-7h14');
  const picture = icon('M3 4h18v16H3zM3 16l5-5 5 5 3-3 5 5M16 8a1.3 1.3 0 1 1-2.6 0 1.3 1.3 0 1 1 2.6 0');
  dialog.id = 'tree-photos';
  dialog.setAttribute('aria-labelledby','tp-title');
  dialog.setAttribute('aria-describedby','tp-notice');
  dialog.innerHTML = `
    <div class="tp-contents">
      <button class="tp-close" type="button" aria-label="收起照片" autofocus>${icon('M5 5l14 14M19 5 5 19')}</button>
      <div class="tp-frame">
        <div class="tp-snapshot"></div>
        <svg class="tp-bow" viewBox="0 0 100 56" aria-hidden="true">
          <defs>
            <linearGradient id="tp-satin" x1="0" y1="0" x2=".35" y2="1">
              <stop stop-color="#ff8f6c"/><stop offset=".23" stop-color="#cb3640"/><stop offset=".75" stop-color="#a01325"/><stop offset="1" stop-color="#5d1426"/>
            </linearGradient>
          </defs>
          <g fill="url(#tp-satin)" stroke-linejoin="round" stroke="#f5b278" stroke-width=".85">
            <path d="M46 24Q38 40 17 44l10-1 2 9Q46 44 51 26M54 24q12 15 29 21l-10-1-3 9Q54 42 49 26"/>
            <path d="M48 21C20-4 7-1 7 20q0 25 41 5zm4 0C80-4 94 0 93 20q0 25-41 5z"/>
            <path d="M43 23Q13 9 10 23q5 15 33 0M57 23Q87 9 90 23q-5 15-33 0" fill="#7a0b22"/>
            <rect x="43" y="15" width="14" height="16" rx="4"/>
          </g>
        </svg>
        <div class="tp-sign"><span>把这一刻，挂上圣诞树</span>
          <textarea rows="2" maxlength="24" aria-label="给这张照片写一句话" placeholder="写一句想说的话…" spellcheck="false" hidden></textarea>
        </div>
      </div>
      <div class="tp-panel">
        <h2 id="tp-title">圣诞相册</h2>
        <div class="tp-edit">
          <div class="tp-strip" role="group" aria-label="选择照片"></div>
          <div class="tp-tools">
            <button type="button" class="tp-prev">${icon('M15 5l-7 7 7 7')}前移</button>
            <button type="button" class="tp-next">后移${icon('M9 5l7 7-7 7')}</button>
            <button type="button" class="tp-swap">${picture}换图</button>
            <button type="button" class="tp-remove">${icon('M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7')}删除</button>
          </div>
        </div>
        <button class="tp-primary" type="button"></button>
        <input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/avif,image/gif,image/bmp" multiple hidden>
        <div class="tp-notice" id="tp-notice">最多 3 张。照片和留言仅在本机浏览器可见，<br>不会上传，也不会随链接分享。</div>
        <div class="tp-status" role="status"></div>
      </div>
    </div>`;
  document.body.append(dialog);
  const get = s => dialog.querySelector(s);
  const strip=get('.tp-strip'), snapshot=get('.tp-snapshot'), editor=get('textarea');
  const primary=get('.tp-primary'), remove=get('.tp-remove'), prev=get('.tp-prev'), next=get('.tp-next');
  const picker=get('input'), status=get('.tp-status'), close=get('.tp-close');
  const initialRemove=remove.innerHTML;
  const entries=[];
  let selected=0, cached=Object.freeze([]), prior, replacing, busy=true, armed=false;
  let timer, saveTimer, loaded=false, unavailable=false;
  const emit = name => window.dispatchEvent(new Event('photos'+name));
  const report = message => {status.textContent=message};
  const changed = () => {
    cached=Object.freeze(entries.map(entry=>entry.image));
    emit('change');
  };
  function persist(){
    clearTimeout(saveTimer);saveTimer=null;
    if(!loaded)return;
    try{
      if(entries.length)localStorage.setItem(key,JSON.stringify(entries.map(e=>({src:e.image.src,caption:e.caption}))));
      else localStorage.removeItem(key);
      unavailable=false;
    } catch {
      unavailable=true;
    }
    if(unavailable)report('浏览器无法保存更改，刷新后可能丢失。');
  }
  function resetDelete(){
    clearTimeout(timer);
    if(armed){remove.classList.remove('tp-ask');remove.innerHTML=initialRemove;armed=false}
  }
  async function decode(src){
    const image=new Image();
    image.alt='圣诞树上的照片';image.draggable=false;
    image.src=src;await image.decode();
    return image;
  }
  async function compress(file){
    if(!file||file.size>40*1024*1024||!/^image\/(jpeg|png|heic|heif|webp|avif|gif|bmp)$/i.test(file.type)&&!(file.type===''&&/\.(jpe?g|png|heic|heif|webp|avif|gif|bmp)$/i.test(file.name)))throw Error('format');
    const src=URL.createObjectURL(file);
    try {
      const image=await decode(src), w=image.naturalWidth, h=image.naturalHeight;
      if(!w||!h)throw Error('empty');
      // Only a small, re-encoded raster is retained. The original and EXIF stay off storage.
      const canvas=document.createElement('canvas'), g=canvas.getContext('2d',{alpha:false});
      for(const edge of [960,768,560]){
        const ratio=Math.min(1,edge/Math.max(w,h));
        canvas.width=Math.max(1,Math.round(w*ratio));canvas.height=Math.max(1,Math.round(h*ratio));
        g.fillStyle='#fff9ed';g.fillRect(0,0,canvas.width,canvas.height);
        g.imageSmoothingQuality='high';g.drawImage(image,0,0,canvas.width,canvas.height);
        const result=canvas.toDataURL('image/jpeg',.86);
        if(result.length<510000)return await decode(result);
      }
      throw Error('size');
    } finally {URL.revokeObjectURL(src)}
  }
  function tile(index){
    const button=document.createElement('button');button.type='button';
    if(index===entries.length){
      button.className='tp-add';button.setAttribute('aria-label','添加照片');button.innerHTML=plus;
      button.onclick=()=>choose(false);
    } else {
      button.className='tp-tile';button.append(entries[index].image.cloneNode());
      button.setAttribute('aria-pressed',String(index===selected));
      button.setAttribute('aria-label','第 '+(index+1)+' 张照片');
      button.onclick=()=>{selected=index;show();strip.children[index].focus({preventScroll:true})};
    }
    button.disabled=busy;return button;
  }
  function show(){
    resetDelete();
    selected=Math.min(Math.max(0,selected),Math.max(0,entries.length-1));
    const item=entries[selected];
    dialog.classList.toggle('tp-empty',!item);
    get('.tp-edit').hidden=editor.hidden=!item;get('.tp-sign span').hidden=!!item;
    snapshot.replaceChildren();strip.replaceChildren();
    if(!item){
      snapshot.innerHTML='<img class="tp-preview" src="village.webp" alt="雪夜小木屋"><span class="tp-merry" lang="en">Merry Christmas</span><img class="tp-kitty" src="kitty.webp" alt="四叶草小猫">';
      primary.innerHTML=picture+'选择照片';
    } else {
      const soft=item.image.cloneNode();soft.className='tp-soft';soft.alt='';
      snapshot.append(soft,item.image);
      editor.value=item.caption;
      for(let i=0;i<Math.min(3,entries.length+1);i++)strip.append(tile(i));
      primary.innerHTML=icon('M5 12l5 5L20 7')+'挂上圣诞树';
    }
    prev.disabled=busy||selected===0;next.disabled=busy||selected>=entries.length-1;
    editor.disabled=remove.disabled=primary.disabled=get('.tp-swap').disabled=busy;
    if(!unavailable)report(busy?'正在准备照片…':'');
  }
  function commit(){
    persist();show();changed();
  }
  function choose(replace){
    if(busy||(!replace&&entries.length>=3))return;
    resetDelete();replacing=replace;picker.multiple=!replace;picker.value='';picker.click();
  }
  picker.onchange=async()=>{
    const files=Array.from(picker.files||[]), count=replacing?1:3-entries.length;
    if(!files.length||busy||count<=0)return;
    busy=true;show();
    let added=0, skipped=false;
    for(const file of files){
      if(added===count)break;
      try {
        const image=await compress(file);
        if(replacing)entries[selected].image=image;
        else entries.push({image,caption:''});
        added++;
      }catch{skipped=true}
    }
    picker.value='';busy=false;
    if(!replacing&&added)selected=entries.length-added;
    if(added)commit();else show();
    if(!unavailable){
      if(skipped)report('有照片无法打开，请换用 40 MB 以内的 JPG 或 PNG。');
      else if(files.length>count)report('树上最多挂 3 张照片，已选取前 '+count+' 张。');
    }
  };
  function move(step){
    const to=selected+step;
    if(to<0||to>=entries.length||busy)return;
    [entries[selected],entries[to]]=[entries[to],entries[selected]];
    selected=to;commit();strip.children[selected].focus({preventScroll:true});
  }
  prev.onclick=()=>move(-1);next.onclick=()=>move(1);
  get('.tp-swap').onclick=()=>choose(true);
  remove.onclick=()=>{
    if(!armed){
      armed=true;remove.classList.add('tp-ask');remove.textContent='确认删除';
      timer=setTimeout(resetDelete,4000);return;
    }
    entries.splice(selected,1);commit();
    (strip.children[selected]||primary).focus({preventScroll:true});
  };
  editor.onfocus=resetDelete;
  editor.oninput=()=>{
    if(!entries[selected])return;
    const clean=editor.value.replace(/[\r\n]+/g,' ');
    if(clean!==editor.value)editor.value=clean;
    entries[selected].caption=clean;
    clearTimeout(saveTimer);saveTimer=setTimeout(persist,240);
  };
  editor.onblur=()=>{if(saveTimer)persist()};
  editor.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();primary.focus()}};
  window.addEventListener('pagehide',()=>{if(saveTimer)persist()});
  primary.onclick=()=>entries.length?dialog.close():choose(false);
  close.onclick=()=>dialog.close();
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
  dialog.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(e.target===editor||busy||!entries.length)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();const delta=e.key==='ArrowRight'?1:-1;
      selected=(selected+entries.length+delta)%entries.length;show();
      strip.children[selected].focus({preventScroll:true});
    }
  });
  dialog.onclose=()=>{
    resetDelete();if(saveTimer)persist();
    prior?.focus({preventScroll:true});emit('end');
  };
  window.treePhotos={
    list:()=>cached,
    open(index){
      if(!busy&&Number.isInteger(index))selected=index;
      if(dialog.open){if(!busy)show();return}
      prior=document.activeElement;show();dialog.showModal();dialog.scrollTop=0;
      close.focus({preventScroll:true});emit('start');
    }
  };
  async function restore(){
    let saved;
    try{saved=JSON.parse(localStorage.getItem(key)||'[]')}catch{saved=[]}
    for(const item of Array.isArray(saved)?saved.slice(0,3):[]){
      if(typeof item?.src!=='string'||item.src.length>510000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(item.src))continue;
      try{
        entries.push({image:await decode(item.src),caption:String(item.caption||'').slice(0,24)});
      }catch{/* Skip an unreadable record without losing the remaining photos. */}
    }
    busy=false;loaded=true;if(dialog.open)show();changed();
  }
  // Defer even the empty-list notification until all page scripts have registered.
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',restore,{once:true});
  else setTimeout(restore,0);
})();
