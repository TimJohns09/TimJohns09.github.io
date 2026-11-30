(() => {
  const scene = document.querySelector('.crt-scene');
  const cabinet = scene.querySelector('.crt-cabinet');
  const screen = scene.querySelector('.crt-screen');
  const housing = screen.parentElement;
  const finish = screen.querySelector('.crt-glass-finish');
  const slider = document.querySelector('#case-angle');
  const angleLabel = document.querySelector('.turntable output');
  const windows = [...screen.querySelectorAll('[data-window]')];
  const launch = scene.querySelector('.crt-launch');
  const menuButton = screen.querySelector('.desk-menu-toggle');
  const menu = screen.querySelector('.desk-menu');
  const dialog = document.querySelector('.desk-dialog');
  const expand = document.querySelector('.desk-expand');
  const active = [];
  const opener = new Map();
  let angleFrame = 0;

  function renderAngle() {
    angleFrame = 0;
    const yaw = Number(slider.value);
    housing.inert = Math.abs(yaw) > 85;
    cabinet.style.transform = `rotateX(-8deg) rotateY(${yaw}deg)`;
    finish.style.setProperty('--reflection-x', (24 + 36 * Math.sin(yaw * Math.PI / 180)) + '%');
    angleLabel.value = slider.value.replace('-', '−') + '°';
    slider.setAttribute('aria-valuetext', slider.value + ' degrees');
    scene.dispatchEvent(new CustomEvent('workstation-turn', {detail:yaw}));
  }
  function faceFront() { slider.value = 0; renderAngle(); }
  slider.addEventListener('input', () => { if (!angleFrame) angleFrame = requestAnimationFrame(renderAngle); });
  document.querySelector('.turn-front').onclick = faceFront;
  renderAngle();

  function toggleMenu(open) {
    menu.hidden = !open;
    menuButton.setAttribute('aria-expanded', String(open));
  }
  menuButton.onclick = () => toggleMenu(menu.hidden);
  document.addEventListener('pointerdown', e => {
    if (!menu.hidden && !e.target.closest('.desk-menu,.desk-menu-toggle')) toggleMenu(false);
  });
  function raise(win) {
    const index = active.indexOf(win);
    if (index >= 0) active.splice(index, 1);
    active.push(win);
    active.forEach((item, i) => item.style.zIndex = String(5+i));
  }
  function close(win, restore=true) {
    win.hidden = true;
    active.splice(active.indexOf(win),1);
    if (win.dataset.window === 'profile') launch.setAttribute('aria-expanded','false');
    if (restore) (opener.get(win)?.closest('[hidden]') ? menuButton : opener.get(win) || menuButton).focus({preventScroll:true});
  }
  function openApp(name, origin) {
    toggleMenu(false);
    if (name === 'globe') {
      [...active].forEach(win => close(win,false));
      screen.querySelector('.globe-view').focus({preventScroll:true});
      return;
    }
    const win = windows.find(w => w.dataset.window === (name === 'contact' ? 'profile' : name));
    if (!win) return;
    opener.set(win,origin);
    win.hidden = false;
    raise(win);
    if (win.dataset.window === 'profile') {
      launch.setAttribute('aria-expanded','true');
      win.querySelector(name === 'contact' ? '[data-tab="contact"]' : '[data-tab="whoami"]').click();
    }
    (win.querySelector('textarea') || win.querySelector('.crt-close')).focus({preventScroll:true});
  }
  screen.addEventListener('click', e => {
    const shortcut=e.target.closest('[data-app]');
    if(shortcut) openApp(shortcut.dataset.app,shortcut);
  });
  launch.onclick=()=>openApp('profile',launch);

  function dragWindow(event) {
    if(event.button!==0 || !event.isPrimary || event.target.closest('button')) return;
    const bar=event.currentTarget, win=bar.parentElement;
    if(win.classList.contains('desk-max')) return;
    const r=screen.getBoundingClientRect();
    const sx=screen.clientWidth/r.width, sy=screen.clientHeight/r.height;
    const x=event.clientX,y=event.clientY,l=win.offsetLeft,t=win.offsetTop;
    const mx=Math.max(0,screen.clientWidth-win.offsetWidth),my=Math.max(0,screen.clientHeight-win.offsetHeight);
    let dx=0,dy=0,frame=0;
    function paint(){
      frame=0;
      win.style.left=Math.max(0,Math.min(mx,l+dx*sx))+'px';
      win.style.top=Math.max(0,Math.min(my,t+dy*sy))+'px';
    }
    function move(e){
      if(e.pointerId!==event.pointerId)return;
      dx=e.clientX-x;dy=e.clientY-y;
      if(!frame)frame=requestAnimationFrame(paint);
    }
    bar.setPointerCapture(event.pointerId);
    bar.addEventListener('pointermove',move);
    bar.addEventListener('lostpointercapture',()=>{
      bar.removeEventListener('pointermove',move);
      if(frame){cancelAnimationFrame(frame);paint();}
    },{once:true});
  }
  for(const win of windows){
    win.addEventListener('pointerdown',()=>raise(win));
    win.addEventListener('focusin',()=>raise(win));
    win.querySelector('.crt-close').onclick=()=>close(win);
    const size=win.querySelector('.desk-size');
    size.onclick=()=>{
      const full=win.classList.toggle('desk-max');
      size.setAttribute('aria-pressed',String(full));
      size.setAttribute('aria-label',(full?'Restore ':'Maximize ')+win.getAttribute('aria-label'));
    };
    win.querySelector('.terminal-titlebar').addEventListener('pointerdown',dragWindow);
  }
  new ResizeObserver(()=>{for(const w of windows){w.style.left='';w.style.top='';}}).observe(screen);
  screen.addEventListener('keydown',e=>{
    if(e.key!=='Escape')return;
    if(!menu.hidden){e.preventDefault();toggleMenu(false);menuButton.focus();}
    else if(active.length){e.preventDefault();close(active[active.length-1]);}
  });

  expand.onclick=()=>{
    dialog.showModal();
    dialog.append(screen);
    dialog.querySelector('.desk-return').focus();
  };
  dialog.querySelector('.desk-return').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{
    housing.insertBefore(screen,launch);expand.focus({preventScroll:true});
  });

  const files=screen.querySelector('.desk-files'), preview=screen.querySelector('.desk-preview');
  let currentFile=0;
  for(const [index,entry] of entries.entries()){
    const item=document.createElement('button');
    const title=document.createElement('span'),date=document.createElement('small');
    title.textContent=entry.title;date.textContent=entry.date;
    item.append(title,date);files.append(item);
    item.onclick=()=>{
      currentFile=index;files.hidden=true;preview.hidden=false;
      preview.querySelector('h3').textContent=entry.title;
      preview.querySelector('p').textContent=entry.desc;
      preview.querySelector('.desk-back').focus({preventScroll:true});
    };
  }
  preview.querySelector('.desk-back').onclick=()=>{
    files.hidden=false;preview.hidden=true;files.children[currentFile].focus({preventScroll:true});
  };
  preview.querySelector('.desk-read').onclick=()=>{
    if(dialog.open)dialog.close();
    openArchiveEntry(currentFile);
  };
  const note=screen.querySelector('textarea'), status=screen.querySelector('.note-status');
  try {note.value=localStorage.getItem('workstation-note')||'';}
  catch {status.textContent='Session note';}
  note.addEventListener('input',()=>{
    try{localStorage.setItem('workstation-note',note.value);}
    catch{status.textContent='Session note';}
  });
  const clock=screen.querySelector('time'),format=new Intl.DateTimeFormat(undefined,{hour:'2-digit',minute:'2-digit'});
  function tick(){
    const now=new Date();clock.textContent=format.format(now);clock.dateTime=now.toISOString();
    setTimeout(tick,60000-now.getSeconds()*1000-now.getMilliseconds());
  }
  tick();
  function openLink(hash){
    if(!['#contact','#about','#terminal'].includes(hash))return;
    faceFront();openApp(hash==='#contact'?'contact':'profile',launch);
    scene.scrollIntoView({block:'center'});
  }
  document.addEventListener('click',e=>{
    const link=e.target.closest('a[href^="#"]');
    if(link && link.hash===location.hash)openLink(link.hash);
  });
  window.addEventListener('hashchange',()=>openLink(location.hash));
  if(location.hash)openLink(location.hash);
})();
