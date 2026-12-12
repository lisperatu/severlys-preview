(() => {
  'use strict';
  const $ = query => document.querySelector(query);
  const all = query => [...document.querySelectorAll(query)];
  const root = document.documentElement;
  const chapters = [
    ['studio','Software design & engineering','Severlys','Studio',
      'We design and build web, desktop, and mobile apps with 20+ years of software engineering experience.'],
    ['applications','Web, desktop & mobile','Apps by','design',
      'We start with the task someone needs to finish. We sketch the flow, test a prototype, then build an interface that works as well with a keyboard as it does by touch.'],
    ['ai','AI integrations','AI tools','& MCP',
      'We build AI features into the software you already use. A Model Context Protocol (MCP) server can let an assistant search your records and draft an update for you to approve.'],
    ['systems','Architecture & development','Complex','systems',
      'When a single order crosses five services, a retry can become a duplicate charge. We design APIs, queues, and recovery paths that keep your data consistent when a service goes offline.'],
    ['toolkit','20+ years in engineering','Our','toolkit',
      'We use Python and Common Lisp to explore ideas, Rust and Go for demanding services, and TypeScript for interfaces. The choice starts with your constraints and the team maintaining the code.']
  ];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let playing = !reduce.matches;
  let current = -1, frame, last = 0, phase = 0;
  const sky=signal.create($('#field canvas'));
  const main = $('main'), scene = $('.scene'), menu = $('#chapters');
  const links=all('nav [data-go]');
  for (const link of links) {
    $('.links').append(link.cloneNode(true));
    const marker=link.cloneNode(false);
    marker.setAttribute('aria-label',link.textContent);
    marker.title=link.textContent;
    $('.positions').append(marker);
  }

  // The stars keep the same positions across chapters.
  for (let i = 0; i < 100; i++) {
    const star = document.createElement('i');
    const size = i%7 ? 1 : 2;
    star.style.cssText = `left:${(i*61.8)%100}%;top:${(i*i*3.14)%78}%;width:${size}px;height:${size}px;animation-delay:-${i*.7}s`;
    $('.dust').append(star);
  }
  function draw(dt=0,instant=!playing) {
    sky.paint(phase,current,dt,instant);
  }
  function tick(time) {
    const dt = Math.min(time - last,50);
    phase += dt * .00038;
    draw(dt);
    last = time;
    frame = requestAnimationFrame(tick);
  }
  function animate() {
    cancelAnimationFrame(frame);
    draw();
    if (playing && !document.hidden && !menu.open) {
      frame = requestAnimationFrame(tick);
    }
  }
  function syncMotion() {
    playing = !reduce.matches;
    root.toggleAttribute('data-paused',!playing);
    if (!playing) {
      document.getAnimations().filter(a=>a instanceof Animation && !('animationName' in a)).forEach(a=>a.finish());
    }
    animate();
  }
  function enter(direction,initial) {
    const [,label,a,b,text] = chapters[current];
    const next = document.createElement('article');
    next.innerHTML = '<div class="eyebrow"></div><h1><span></span> <em></em></h1><p></p>';
    [label,a,b,text].forEach((value,i)=>next.querySelectorAll('.eyebrow,span,em,p')[i].textContent=value);
    next.querySelectorAll('h1 span,h1 em').forEach(signal.lettering);
    const outgoing=main.lastElementChild;
    if(playing && !initial && outgoing?.animate){
      outgoing.setAttribute('aria-hidden','true');
      outgoing.style.pointerEvents='none';
      main.replaceChildren(outgoing,next);
      const exit=outgoing.animate([
        {opacity:1,transform:'translateX(0)'},
        {opacity:0,transform:'translateX('+(-40*direction)+'px)'}
      ],{duration:220,easing:'ease-in',fill:'forwards'});
      exit.onfinish=()=>outgoing.remove();
    } else main.replaceChildren(next);
    if (!playing || !next.animate) return;
    const easing = 'cubic-bezier(.17,.84,.19,1)';
    const parts = next.querySelectorAll('.eyebrow,span,em,p');
    parts.forEach((el,i)=>{
      const distance = [26,62,48,34][i] * direction;
      const cut = direction>0?'inset(-40% 42% -40% -25%)':'inset(-40% -25% -40% 42%)';
      el.animate([
        {opacity:0,transform:`translate3d(${distance}px,0,0)`,clipPath:cut},
        {opacity:1,transform:'none',clipPath:'inset(-40% -25% -40% -25%)'}
      ],{duration:810,delay:(initial?0:180)+i*45,easing,fill:'backwards'});
    });
    if(initial) scene.animate([{opacity:.18},{opacity:1}],{duration:600,easing});
  }
  function show(page,direction=1,save=true) {
    if (page===current) return;
    const initial=current===-1;
    // Freeze the leaving chapter before the next chapter changes the heading size.
    if(playing && !initial){
      const old=main.lastElementChild;
      const title=old.querySelector("h1");
      title.style.fontSize=getComputedStyle(title).fontSize;
      old.style.top=old.offsetTop+"px";
      old.style.width=old.offsetWidth+"px";
      old.style.position="absolute";
      old.style.left="0";
    }
    current=page;
    root.toggleAttribute('data-detail',page!==0);
    root.style.setProperty('--accent',['#acff82','#79eaff','#e0b0ff','#ffac93','#75ffe1'][page]);
    all('[data-go]').forEach(button=>{
      if(+button.dataset.go===page) button.setAttribute('aria-current','page');
      else button.removeAttribute('aria-current');
    });
    document.title='Severlys Studio — '+links[page].textContent;
    enter(direction,initial);
    if (initial) draw(0,true);
    else animate();
    if (save) location.hash = chapters[current][0];
  }
  function readLocation() {
    // Accept earlier links that included a concept prefix.
    const slug = location.hash.slice(1).split('/').pop();
    const page = chapters.findIndex(ch=>ch[0]===slug);
    show(Math.max(0,page),page<current?-1:1,false);
  }
  function step(delta) {
    show((current+delta+chapters.length)%chapters.length,delta);
  }
  $('#menu').onclick=()=>{menu.showModal();animate()};
  menu.querySelector('.close').onclick=()=>menu.close();
  menu.addEventListener('close',animate);
  menu.addEventListener('click',event=>{
    if(event.target!==menu)return;
    const r=menu.getBoundingClientRect();
    if(event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) menu.close();
  });
  all('[data-go]').forEach(button=>button.onclick=()=>{
    if(menu.open)menu.close();
    show(+button.dataset.go,+button.dataset.go<current?-1:1);
  });
  $('#next').onclick=()=>step(1);
  $('#prev').onclick=()=>step(-1);
  addEventListener('keydown',event=>{
    if(event.altKey || event.ctrlKey || event.metaKey || menu.open)return;
    if(['ArrowLeft','ArrowRight'].includes(event.key)){
      event.preventDefault();
      if(!event.repeat)step(event.key==='ArrowLeft'?-1:1);
    }
  });
  let sum=0, previousWheel=0, lock=0;
  addEventListener('wheel',event=>{
    if(event.ctrlKey || menu.open)return;
    const horizontal=Math.abs(event.deltaX)>Math.abs(event.deltaY);
    if(!horizontal && root.scrollHeight>innerHeight+1)return;
    event.preventDefault();
    const now=performance.now();
    if(now-previousWheel>170)sum=0;
    else if(now<lock)lock=Math.max(lock,now+155);
    previousWheel=now;
    if(now<lock)return;
    const delta=(horizontal?event.deltaX:event.deltaY)*(event.deltaMode?32:1);
    sum+=delta;
    if(Math.abs(sum)>38){step(Math.sign(sum));sum=0;lock=now+780}
  },{passive:false});
  let start;
  $('.stage').addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
  $('.stage').addEventListener('touchend',e=>{
    if(!start)return;
    const dx=e.changedTouches[0].clientX-start.clientX;
    const dy=e.changedTouches[0].clientY-start.clientY;
    if(Math.abs(dx)>48 && Math.abs(dx)>1.5*Math.abs(dy))step(dx<0?1:-1);
    start=null;
  });
  addEventListener('pointermove',e=>{
    if(!playing || menu.open)return;
    sky.excite(e.clientX/innerWidth,e.clientY/innerHeight);
  });
  new ResizeObserver(()=>draw()).observe($('#field'));
  addEventListener('hashchange',readLocation);
  document.addEventListener('visibilitychange',animate);
  reduce.addEventListener('change',syncMotion);
  readLocation();
  syncMotion();
})();
