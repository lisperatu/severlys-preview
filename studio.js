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
  let passage=null, pending=null;
  let current = -1, phase = 0;
  let frame=0, lastTick=0, lastPaint=0, activeUntil=0;
  const sky=signal.create($('#field canvas'));
  const main = $('main'), scene = $('.scene'), menu = $('#chapters');
  const more=$('#more'), overview=$('#overview'), details=$('#details');
  const dock=$('.dock'), footer=$('footer'), stage=$('.stage');
  history.scrollRestoration='manual';
  const links=all('nav [data-go]');
  // The menu lettering and the aurora share the same five points on an arc.
  const nodes=links.map((_,i)=>[17-2*(i-2)**2,10+i*20]);
  const strands=$('.arc g');
  for(let i=-8;i<=8;i++){
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    const bend=i*.44;
    let d=`M ${-6+bend*3} -18 Q ${3+bend*2} -4 9 10`;
    for(let j=1;j<nodes.length;j++){
      const [x,y]=nodes[j];
      const mid=(nodes[j-1][0]+x)/2+1;
      const twist=bend*(j%2===0?1:-1);
      d+=` Q ${mid+twist} ${y-10} ${x} ${y}`;
    }
    path.setAttribute('d',d+` Q ${3-bend*2} 104 ${-6-bend*3} 118`);
    path.setAttribute('opacity',i===0 ? .86 : .34-Math.abs(i)*.029);
    path.setAttribute('vector-effect','non-scaling-stroke');
    strands.append(path);
  }
  for (const [i,link] of links.entries()) {
    const button=link.cloneNode(false);
    const label=document.createElement('span');
    label.textContent=link.textContent;
    signal.lettering(label);
    button.style.setProperty('--node',nodes[i][0]+'%');
    button.style.setProperty('--delay',i*48+'ms');
    button.append(label);
    $('.links').append(button);
    const marker=link.cloneNode(false);
    marker.setAttribute('aria-label',link.textContent);
    marker.title=link.textContent;
    $('.positions').append(marker);
  }

  // The stars keep the same positions across chapters.
  for (let i = 0; i < 100; i++) {
    const star = document.createElement('i');
    const size = i%7 ? 1 : 2;
    star.style.cssText = `left:${(i*61.8)%100}%;top:${(i*i*3.14)%78}%;width:${size}px;height:${size}px;opacity:${.14+(i*17%61)/100}`;
    $('.dust').append(star);
  }
  function draw(dt=0,instant=!playing,settled=instant) {
    sky.paint(phase,current,dt,instant,settled);
  }
  // Idle drift uses the last canvas frame. Only interaction and chapter
  // changes need fresh geometry. The title ribbon keeps its own frame rate.
  function tick(time) {
    frame=0;
    if(scene.hasAttribute('data-still'))return;
    const remaining=activeUntil-time;
    const interval=passage?1000/15:remaining<900?1000/12:1000/30;
    const elapsed=time-lastPaint;
    if(elapsed>=interval-1 || remaining<=0){
      phase+=elapsed*.00038*ribbon.smooth(remaining/900);
      draw(elapsed,remaining<=0);
      lastPaint=time;
    }
    passage?.advance(Math.max(0,time-lastTick));
    lastTick=time;
    if(passage || remaining>0)frame=requestAnimationFrame(tick);
  }
  function wake(duration){
    if(scene.hasAttribute('data-still'))return;
    const now=performance.now();
    activeUntil=Math.max(activeUntil,now+duration);
    if(!frame){
      lastTick=lastPaint=now;
      frame=requestAnimationFrame(tick);
    }
  }
  function syncScene(){
    const still=!playing || document.hidden || scrollY>0;
    if(scene.hasAttribute('data-still')===still)return;
    scene.toggleAttribute('data-still',still);
    if(still){
      const active=!!frame;
      cancelAnimationFrame(frame);
      frame=0;
      if(active && !document.hidden)draw(0,true,!playing);
    }else{
      wake(1700);
    }
  }
  function syncMotion() {
    playing = !reduce.matches;
    root.toggleAttribute('data-paused',!playing);
    if (!playing) {
      passage?.finish();
      document.getAnimations().filter(a=>a instanceof Animation && !('animationName' in a)).forEach(a=>a.finish());
    }
    position(true);
  }
  function chapterArticle() {
    const [,label,a,b,text] = chapters[current];
    const article = document.createElement('article');
    article.innerHTML = '<div class="eyebrow"></div><h1><span></span> <em></em></h1><p></p>';
    const parts = article.querySelectorAll('.eyebrow,span,em,p');
    [label,a,b,text].forEach((value,i)=>parts[i].textContent=value);
    article.querySelectorAll('h1 span,h1 em').forEach(signal.lettering);
    return article;
  }

  function introduce(next,initial) {
    main.replaceChildren(next);
    if(!initial || !playing)return;
    next.querySelectorAll('.eyebrow,h1,p').forEach((el,i)=>{
      el.animate([{opacity:0,translate:'0 9px'},{opacity:1,translate:'0 0'}],
        {duration:730,delay:i*65,easing:'cubic-bezier(.19,.8,.22,1)',fill:'backwards'});
    });
    scene.animate([{opacity:.25},{opacity:1}],{duration:680,easing:'ease-out'});
  }

  // Give the paragraph a much smaller version of the wave in the heading.
  function copyWave(article,direction){
    const p=article.querySelector('p');
    const words=p.textContent.split(' ');
    p.replaceChildren();
    const spans=words.map((word,i)=>{
      const span=document.createElement('span');
      span.textContent=word;
      span.style.display='inline-block';
      if(i)p.append(' ');
      p.append(span);
      return span;
    });
    const label=article.querySelector('.eyebrow');
    return t=>{
      const amount=ribbon.smooth(t);
      label.style.opacity=amount;
      label.style.transform='translateY('+(1-amount)*-6+'px)';
      for(let i=0;i<spans.length;i++){
        const phase=direction*(i/Math.max(1,spans.length-1)-.5);
        const a=ribbon.smooth(t-phase*.39);
        spans[i].style.opacity=a;
        spans[i].style.transform='translateY('+(1-a)*9+'px)';
      }
    };
  }

  function weave(outgoing,from,next,direction) {
    main.append(next);
    const transition=ribbon.create(from,ribbon.capture(next),direction);
    const fadeOut=copyWave(outgoing,direction);
    const fadeIn=copyWave(next,-direction);
    const text=chapters[current][4];
    let elapsed=0;
    function finish(){
      transition.close();
      outgoing.remove();
      next.querySelector('p').textContent=text;
      next.querySelector('.eyebrow').removeAttribute('style');
      passage=null;
      measure();
      if(pending){
        const {page,direction,save}=pending;
        pending=null;
        queueMicrotask(()=>show(page,direction,save));
      }
    }
    function advance(dt){
      elapsed+=dt*(pending?2.6:1);
      const t=Math.min(1,elapsed/880);
      transition.paint(t);
      fadeOut((.46-t)/.33);
      fadeIn((t-.425)/.4);
      if(t===1)finish();
    }
    passage={advance,finish};
    advance(0);
  }

  const reveal=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(!isIntersecting)continue;
      target.classList.remove('waiting');
      reveal.unobserve(target);
    }
  },{rootMargin:'0px 0px -3% 0px'});

  function loadDetails(){
    const {label,topics}=readings[chapters[current][0]];
    more.setAttribute('aria-label','Show details: '+label);
    details.setAttribute('aria-label',label);
    $('#continue').setAttribute('aria-label','Next chapter: '+links[(current+1)%links.length].textContent);
    reveal.disconnect();
    $('.topics').replaceChildren(...topics.map(([title,copy,example])=>{
      const topic=document.createElement('section');
      topic.className='topic waiting';
      for(const [tag,text] of [['h2',title],['p',copy],['code',example]]){
        if(!text)continue;
        const element=document.createElement(tag);
        element.textContent=text;
        topic.append(element);
      }
      reveal.observe(topic);
      return topic;
    }));
  }

  // Measure once per layout, then move the actual letterforms on scroll.
  let travel, placeTitle, lastProgress;
  function measure(){
    const title=main.lastElementChild.querySelector('h1');
    const dockStyle=getComputedStyle(dock);
    const size=parseFloat(dockStyle.fontSize);
    const scale=size/parseFloat(getComputedStyle(title).fontSize);
    const left=dock.offsetLeft-main.offsetLeft-title.offsetLeft;
    const top=dock.offsetTop-main.offsetTop-title.offsetTop;
    const expanded=travel && scrollY>=travel-1;
    travel=Math.max(1,Math.round(details.offsetTop-parseFloat(getComputedStyle(details).scrollMarginTop)));
    if(expanded && !motion && touchOrigin===null && scrollY<travel-1)scrollTo(0,travel);

    if(dockStyle.getPropertyValue('--vertical')==='1'){
      // Turn the whole line around its center. Fit the longest titles in the
      // space below the chevron, including on short laptop screens.
      const [first,last]=title.children;
      const length=last.offsetLeft+last.offsetWidth-first.offsetLeft;
      const inset=overview.offsetHeight+size;
      const available=dock.offsetHeight-inset;
      const ratio=Math.min(scale,available/length);
      const x=left+(dock.offsetWidth-title.offsetWidth)/2;
      const y=top+inset+(available-title.offsetHeight)/2;
      for(const word of title.children)word.style.transform='';
      placeTitle=(progress,amount)=>{
        const turn=playing?ribbon.smooth((progress-.12)/.7):amount;
        const shrink=playing?ribbon.smooth(progress/.45):amount;
        const across=playing?ribbon.smooth(progress/.78):amount;
        const down=playing?ribbon.smooth((progress-.24)/.74):amount;
        title.style.transform=amount?
          `translate3d(${x*across}px,${y*down}px,0) rotate(${-90*turn}deg) scale(${1+(ratio-1)*shrink})`:'';
      };
    }else{
      title.style.transform='';
      const sideBySide=getComputedStyle(title).flexDirection==='row';
      const words=[...title.children].map((el,i)=>({
        el, x:left-el.offsetLeft, y:top-el.offsetTop, line:i*size*1.35
      }));
      placeTitle=(progress,amount)=>{
        // On small screens the words stack in the upper corner.
        const wrap=playing && sideBySide;
        const row=wrap?ribbon.smooth(progress/.42):amount;
        const shrink=wrap?ribbon.smooth(progress/.65):amount;
        for(const {el,x,y,line} of words){
          const across=wrap && line?ribbon.smooth((progress-.38)/.62):amount;
          el.style.transform=amount?`translate3d(${x*across}px,${y*amount+line*row}px,0) scale(${1+(scale-1)*shrink})`:'';
        }
      };
    }
    position(true);
  }

  function position(force=false){
    const progress=Math.min(1,Math.max(0,scrollY/travel));
    syncScene();
    if(!force && progress===lastProgress)return;
    lastProgress=progress;
    const amount=playing?ribbon.smooth(progress):Number(progress>.32);
    const fade=playing?ribbon.smooth(progress*3.4):amount;
    const back=playing?ribbon.smooth((progress-.72)/.28):amount;
    const steps=playing?ribbon.smooth(scrollY/72):Number(scrollY>20);
    stage.style.setProperty('--fade',fade);
    stage.style.setProperty('--back',back);
    stage.style.setProperty('--steps',steps);
    root.style.setProperty('--depth',playing?ribbon.smooth(progress*2.6):Number(progress>.1));
    placeTitle(progress,amount);
    overview.inert=back===0;
    footer.inert=steps===1;
    more.inert=fade===1;
  }

  // A short pull moves just the arrow. Once committed, the transition runs
  // on its own clock, independent of the speed and inertia of the gesture.
  const threshold=32;
  let motion=0, pull=0, release;
  let start=null, touchOrigin=null, vertical=false, settleTimer;
  function resetPull(){
    clearTimeout(release);
    pull=0;
    more.style.removeProperty('--pull');
  }
  function stopMotion(){
    clearTimeout(settleTimer);
    touchOrigin=null;
    resetPull();
    cancelAnimationFrame(motion);
    motion=0;
  }
  function moveToDetails(open,focus=false){
    stopMotion();
    const from=scrollY;
    const distance=Math.abs((open?travel:0)-from);
    const duration=(open?720:600)*Math.min(1,Math.sqrt(distance/travel));
    const startTime=performance.now();
    function move(now){
      const t=playing && duration?Math.min(1,(now-startTime)/duration):1;
      const to=open?travel:0;
      scrollTo({top:from+(to-from)*ribbon.smooth(t),behavior:'instant'});
      position();
      if(t<1){
        motion=requestAnimationFrame(move);
        return;
      }
      motion=0;
      if(focus)(open?details:more).focus({preventScroll:true});
    }
    move(startTime);
  }
  function atBoundary(delta,y=scrollY){
    return (y<=0 && delta>0) || (Math.abs(y-travel)<=1 && delta<0);
  }
  function gesture(distance){
    clearTimeout(release);
    pull=distance;
    if(Math.abs(pull)>=threshold){
      moveToDetails(pull>0);
    }else{
      if(playing)more.style.setProperty('--pull',Math.max(0,pull)*.25+'px');
      release=setTimeout(resetPull,160);
    }
  }
  overview.onclick=()=>moveToDetails(false,true);
  more.onclick=()=>moveToDetails(true,true);
  addEventListener('scroll',()=>{
    if(scrollY>0 && passage)passage.finish();
    if(!motion)position();
    if(!start && touchOrigin!==null){
      clearTimeout(settleTimer);
      if(!('onscrollend' in window))scheduleSettle();
    }
  },{passive:true});
  // Let a native swipe finish before settling. Returning from the reading
  // column should continue upward even if the title is still near its dock.
  function settle(){
    if(start || motion || menu.open || visualViewport.scale>1)return;
    const origin=touchOrigin;
    touchOrigin=null;
    if(scrollY<=1 || scrollY>=travel-1)return;
    const returning=origin!==null && origin>scrollY && travel-scrollY>=threshold;
    moveToDetails(!returning && scrollY>travel/2);
  }
  function scheduleSettle(){
    clearTimeout(settleTimer);
    settleTimer=setTimeout(settle,150);
  }
  addEventListener('scrollend',settle);
  new ResizeObserver(measure).observe(stage);

  function show(page,direction=1,save=true) {
    stopMotion();
    // Complete the current stroke before spelling the last requested title.
    if(passage){
      pending=page===current?null:{page,direction,save};
      return;
    }
    if(page===current){
      if(scrollY>0)moveToDetails(false);
      return;
    }
    const initial=current===-1;
    const outgoing=main.lastElementChild;
    const inDetails=scrollY>0;
    if(inDetails)scrollTo({top:0,behavior:'instant'});
    let from;
    if(playing && !initial && !inDetails){
      for(const animation of outgoing.getAnimations({subtree:true}))animation.cancel();
      from=ribbon.capture(outgoing);
      const box=outgoing.getBoundingClientRect();
      outgoing.setAttribute('aria-hidden','true');
      outgoing.style.cssText=`position:fixed;inset:auto;left:${box.left}px;top:${box.top}px;width:${box.width}px;pointer-events:none;--accent:${from.color}`;

      from.title.style.fontSize=getComputedStyle(from.title).fontSize;
    }
    current=page;
    root.toggleAttribute('data-detail',page!==0);
    root.style.setProperty('--accent',['#acff82','#79eaff','#e0b0ff','#ffac93','#75ffe1'][page]);
    all('[data-go]').forEach(button=>{
      if(+button.dataset.go===page) button.setAttribute('aria-current','page');
      else button.removeAttribute('aria-current');
    });
    document.title='Severlys Studio — '+links[page].textContent;
    const next=chapterArticle();
    if(from)weave(outgoing,from,next,direction);
    else introduce(next,initial || inDetails);
    loadDetails();
    measure();
    if(details.contains(document.activeElement))more.focus({preventScroll:true});
    if(initial || !playing)draw(0,true,!playing);
    wake(1700);
    if (save) history.pushState(null,'','#'+chapters[current][0]);
  }
  function readLocation() {
    // Accept earlier links that included a concept prefix.
    const slug = location.hash.slice(1).split('/').pop();
    const page = chapters.findIndex(ch=>ch[0]===slug);
    show(Math.max(0,page),page<current?-1:1,false);
  }
  function step(delta) {
    const start=pending?.page??current;
    show((start+delta+chapters.length)%chapters.length,delta);
  }
  const toggle=$('#menu');
  toggle.onclick=()=>{
    toggle.setAttribute('aria-expanded','true');
    menu.showModal();
    menu.scrollTop=0;
  };
  menu.querySelector('.close').onclick=()=>menu.close();
  menu.addEventListener('close',()=>toggle.setAttribute('aria-expanded','false'));
  menu.addEventListener('click',event=>{
    if(event.target===menu)menu.close();
  });
  matchMedia('(min-width:961px)').addEventListener('change',event=>{
    if(event.matches && menu.open)menu.close();
  });
  all('[data-go]').forEach(button=>button.onclick=()=>{
    if(menu.open)menu.close();
    show(+button.dataset.go,+button.dataset.go<current?-1:1);
  });
  $('#next').onclick=()=>step(1);
  $('#continue').onclick=()=>step(1);
  $('#prev').onclick=()=>step(-1);
  addEventListener('keydown',event=>{
    if(event.altKey || event.ctrlKey || event.metaKey || menu.open)return;
    if(['Home','End'].includes(event.key))stopMotion();
    const down=['ArrowDown','PageDown'].includes(event.key);
    const up=['ArrowUp','PageUp'].includes(event.key);
    if((down && scrollY<travel-1) || (up && scrollY<=travel+1 && scrollY>0)){
      event.preventDefault();
      if(!motion)moveToDetails(down);
    }
    if(['ArrowLeft','ArrowRight'].includes(event.key)){
      event.preventDefault();
      if(!event.repeat)step(event.key==='ArrowLeft'?-1:1);
    }
  });
  let sum=0, previousWheel=0, lock=0;
  addEventListener('wheel',event=>{
    if(event.ctrlKey || menu.open || visualViewport.scale>1)return;
    const horizontal=Math.abs(event.deltaX)>Math.abs(event.deltaY);
    if(!horizontal){
      if(motion)event.preventDefault();
      else if(atBoundary(event.deltaY)){
        event.preventDefault();
        gesture(pull+event.deltaY*(event.deltaMode?32:1));
      }else resetPull();
      return;
    }
    event.preventDefault();
    const now=performance.now();
    if(now-previousWheel>170)sum=0;
    else if(now<lock)lock=Math.max(lock,now+155);
    previousWheel=now;
    if(now<lock)return;
    const delta=event.deltaX*(event.deltaMode?32:1);
    sum+=delta;
    if(Math.abs(sum)>38){step(Math.sign(sum));sum=0;lock=now+780}
  },{passive:false});
  addEventListener('touchstart',e=>{
    stopMotion();
    start=!menu.open && e.touches.length===1?e.touches[0]:null;
    if(start)touchOrigin=scrollY;
    vertical=false;
  },{passive:true});
  addEventListener('touchmove',e=>{
    if(!start || !e.cancelable || visualViewport.scale>1)return;
    const dx=start.clientX-e.touches[0].clientX;
    const dy=start.clientY-e.touches[0].clientY;
    if(!vertical && Math.abs(dy)>Math.abs(dx) && atBoundary(dy,touchOrigin))vertical=true;
    if(!vertical)return;
    e.preventDefault();
    if(touchOrigin!==null && atBoundary(dy,touchOrigin))gesture(dy);
  },{passive:false});
  addEventListener('touchend',e=>{
    if(!start)return;
    const dx=e.changedTouches[0].clientX-start.clientX;
    const dy=e.changedTouches[0].clientY-start.clientY;
    if(!vertical && Math.abs(dx)>48 && Math.abs(dx)>1.5*Math.abs(dy))step(dx<0?1:-1);
    resetPull();
    start=null;
    if(touchOrigin!==null && (!('onscrollend' in window) || scrollY===touchOrigin))scheduleSettle();
  });
  addEventListener('touchcancel',()=>{
    start=null;
    resetPull();
    if(touchOrigin!==null)scheduleSettle();
  });
  addEventListener('pointermove',e=>{
    if(!playing || menu.open || scrollY>0 || e.pointerType==='touch')return;
    sky.excite(e.clientX/innerWidth,e.clientY/innerHeight);
    wake(2200);
  });
  new ResizeObserver(()=>{
    passage?.finish();
    measure();
    draw(0,!playing,!frame);
  }).observe($('#field'));
  addEventListener('hashchange',readLocation);
  document.addEventListener('visibilitychange',syncScene);
  reduce.addEventListener('change',syncMotion);
  root.toggleAttribute('data-paused',!playing);
  readLocation();
})();
