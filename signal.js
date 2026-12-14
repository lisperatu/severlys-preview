// Letterforms on a common 70-unit cap height. The underlying heading stays selectable.
const signal = (() => {
  const glyphs = {
    A:[70,'M0 70 34 0H36L70 70M16 42H54'],
    C:[66,'M66 0H24Q0 0 0 24V46Q0 70 24 70H66'],
    D:[68,'M0 0H41Q68 0 68 27V43Q68 70 41 70H0Z'],
    E:[60,'M0 0H60M0 35H54M0 70H60'],
    G:[70,'M68 0H22Q0 0 0 22V48Q0 70 22 70H70V36H39'],
    I:[4,'M2 0V70'],
    K:[66,'M0 0V70M64 0 18 35 66 70M0 35H18'],
    L:[56,'M0 0V70H56'],
    M:[80,'M0 70V0H3L40 51 77 0H80V70'],
    N:[70,'M0 70V0H2L68 70H70V0'],
    O:[72,'M25 0H47Q72 0 72 25V45Q72 70 47 70H25Q0 70 0 45V25Q0 0 25 0Z'],
    P:[64,'M0 70V0H46Q64 0 64 18V22Q64 40 46 40H0'],
    R:[67,'M0 70V0H46Q64 0 64 18V20Q64 38 46 38H15M34 38 67 70'],
    S:[64,'M63 0H18Q0 0 0 17.5T18 35H46Q64 35 64 52.5T46 70H0'],
    T:[66,'M0 0H66M33 0V70'],
    U:[68,'M0 0V47Q0 70 23 70H45Q68 70 68 47V0'],
    V:[70,'M0 0 34 70H36L70 0'],
    X:[68,'M0 0 68 70M68 0 0 70'],
    Y:[68,'M0 0 34 38 68 0M34 38V70'],
    B:[66,'M0 0H45Q63 0 63 17.5T45 35Q66 35 66 52.5T45 70H0ZM45 35H0'],
    '&':[70,'M68 70 18 22Q0 0 28 0H49M24 28Q0 28 0 50Q0 70 22 70H34Q46 70 70 32'],
    ' ':[16,'']
  };
  function lettering(el) {
    const letters = [...el.textContent.toUpperCase()].map(c=>glyphs[c]);
    if(letters.some(g=>!g))return;
    let x=3;
    const shapes=letters.map(([width,path])=>{
      const shape=path?`<path transform="translate(${x} 4)" d="${path}"/>`:'';
      x+=width+17;
      return shape;
    });
    const width=x-14;
    el.style.width=width/78+'em';
    el.insertAdjacentHTML('beforeend',`<svg aria-hidden="true" viewBox="0 0 ${width} 78" fill="none" stroke="currentColor" stroke-width="4.6">${shapes.join('')}</svg>`);
  }

  const {sin,cos,abs,exp,PI}=Math;
  const palettes=[
    ['#638aff','#14ebff','#29ffac','#9dff5c','#10f1d0'],
    ['#5963ff','#30ceff','#4cffeb','#499eff','#7e65ff'],
    ['#4d83ff','#896cff','#f489ff','#886aff','#49dfff'],
    ['#ffd855','#ff9157','#ff658a','#ce65fc','#796dff'],
    ['#09bbfd','#43ffcd','#c0ff69','#60ffbc','#06bbff']
  ];
  function create(canvas) {
    const ctx=canvas.getContext('2d');
    let w,h,ratio,aurora,colors,colorsKey,ridge,twist;
    let destination=0, driftStart=0, driftEnd=0, offset=0, progress=1;
    let previousPalette=palettes[0], palette=palettes[0];
    const light=document.createElement('canvas');
    const glow=light.getContext('2d');
    // A grayscale strip describes each ray from its violet haze to its sharp lower lip.
    const strip=document.createElement('canvas');
    strip.width=2;
    strip.height=512;
    const brush=strip.getContext('2d');
    const falloff=brush.createLinearGradient(0,0,0,512);
    for(const [y,a] of [[0,0],[.26,.04],[.6,.24],[.75,.53],[.817,.94],[.827,.55],[.87,.12],[1,0]]){
      falloff.addColorStop(y,`rgba(255,255,255,${a})`);
    }
    brush.fillStyle=falloff;
    brush.fillRect(0,0,2,512);
    let seed=731;
    const rand=()=>((seed=seed*16807%2147483647)/2147483647);
    const grains=Float32Array.from({length:4096},rand);
    const sparks=Array.from({length:420},()=>[rand(),rand(),rand()]);
    const cursor={x:.5,y:.5,target:.5,targetY:.5,level:0,energy:0};
    function excite(x,y){
      cursor.target=x;
      cursor.targetY=y;
      cursor.energy=Math.min(1,cursor.energy+.24);
    }
    function resize(settled) {
      const width=canvas.clientWidth, height=canvas.clientHeight;
      // Draw a sharper frame once the wave settles. Keep the same samples
      // at both resolutions so switching density doesn't move the beams.
      const budget=settled?5200000:1600000;
      const dpr=Math.min(2,window.devicePixelRatio,Math.sqrt(budget/(width*height)));
      if(w===width && h===height && ratio===dpr)return;
      w=width;h=height;ratio=dpr;
      canvas.width=w*ratio;canvas.height=h*ratio;
      ctx.setTransform(ratio,0,0,ratio,0,0);
      light.width=Math.min(640,Math.ceil(w*devicePixelRatio));
      light.height=Math.min(340,Math.ceil(h*devicePixelRatio));
      colorsKey=null;
      ridge=new Float32Array(light.width+1);
      twist=new Float32Array(light.width+1);
    }
    function transition(section,dt,instant) {
      if(section!==destination){
        // Interpolate directly, including wraparound and interrupted transitions.
        previousPalette=palette;
        driftStart=offset;
        const delta=section-destination;
        destination=section;
        driftEnd=offset+2.1*(Math.abs(delta)===4 ? -Math.sign(delta) : Math.sign(delta));
        progress=0;
        colorsKey=null;
      }
      progress=instant?1:Math.min(1,progress+dt/1350);
      const f=progress*progress*(3-2*progress);
      const key=Math.round(f*100);
      if(colorsKey!==key){
        colorsKey=key;
        aurora=glow.createLinearGradient(0,0,light.width,0);
        colors=ctx.createLinearGradient(0,0,w,0);
        palette=palettes[section].map((target,j)=>{
          let value='#';
          for(const i of [1,3,5]){
            const a=parseInt(previousPalette[j].slice(i,i+2),16);
            const b=parseInt(target.slice(i,i+2),16);
            value+=Math.round(a+(b-a)*f).toString(16).padStart(2,'0');
          }
          for(const gradient of [aurora,colors])gradient.addColorStop(j/4,value);
          return value;
        });
      }
      offset=driftStart+(driftEnd-driftStart)*f;
      return offset;
    }
    function paint(t,section,dt,instant,settled) {
      resize(settled);
      if(!w||!h)return;
      const drift=t+transition(section,dt,instant);
      cursor.x+=(cursor.target-cursor.x)*(1-exp(-dt/155));
      cursor.y+=(cursor.targetY-cursor.y)*(1-exp(-dt/160));
      cursor.level+=(cursor.energy-cursor.level)*(1-exp(-dt/180));
      cursor.energy*=exp(-dt/560);
      const mobile=w<=740 && w<=h || w/h<=.8;

      const width=light.width,height=light.height;
      const spread=mobile ? .54 : 1;
      // Sample the moving ridge once, then reuse it for the light, traces and particles.

      for(let i=0;i<=width;i++){
        const x=i/width;
        const edge=abs(2*x-1);
        const dx=x-cursor.x;
        const ripple=cursor.level*exp(-dx*dx*30);
        const u=x*12+drift*.78+.8*sin(6*x-t*.61)+ripple;
        ridge[i]=(mobile ? .803 : .777)-(mobile ? .10 : .355)*edge**2.5
          +spread*(.065*sin(u)+.036*cos(21*x-drift)+.018*sin(30*x+t*.65))
          +ripple*((cursor.y-.63)*.13-.035*cos(21*dx));
        twist[i]=spread*(.093*sin(u*1.16+1.2)+.071*cos(16*x-drift*.66))+.032;
      }
      glow.globalCompositeOperation='source-over';
      glow.clearRect(0,0,width,height);
      for(let i=0;i<width;i++){
        const x=i/width;
        const fold=sin(20*x+drift+2.5*sin(7*x-t));
        const beams=sin(71*x+fold*3+t)+.5*sin(194*x+fold*5-2*t);
        const noise=grains[i];
        const lift=(.46+.105*fold+.045*beams+.12*noise)*(mobile ? .69 : 1);
        const base=ridge[i]+.024*twist[i]*beams;
        glow.globalAlpha=(.24+.14*fold+.1*beams+.22*noise)*.96+.10;
        glow.drawImage(strip,i,height*(base-.82*lift),1,height*lift);
        glow.globalAlpha=.17+.17*noise;
        glow.drawImage(strip,i,height*(base+twist[i]-.27*spread),1,height*.33*spread);
      }
      glow.globalAlpha=1;
      glow.globalCompositeOperation='source-in';
      glow.fillStyle=aurora;
      glow.fillRect(0,0,width,height);
      ctx.clearRect(0,0,w,h);
      ctx.drawImage(light,0,0,w,h);
      ctx.globalCompositeOperation="lighter";
      ctx.strokeStyle=ctx.fillStyle=colors;
      // The fine wires cross, separate and converge as one sheet.
      for(let j=0;j<42;j++){
        const k=j/41;
        ctx.globalAlpha=.14+.32*(1-k)**3+.09*cos(k*18);
        ctx.lineWidth=j%9===0?1:.67;
        ctx.beginPath();
        for(let i=0;i<width+3;i+=3){
          const sample=Math.min(i,width);
          const x=sample/width;
          const depth=twist[sample]*k+.052*spread*sin(k*PI)*sin(x*10+drift+k*3);
          ctx.lineTo(x*w,(ridge[sample]+depth)*h);
        }
        ctx.stroke();
      }
      ctx.fillStyle='#b4fff5';
      for(const [start,offset,lum] of sparks){
        const x=(start+t*(.012+.009*lum))%1;
        const i=Math.floor(x*width);
        const y=ridge[i]+twist[i]*offset-.19*offset**4*spread;
        ctx.globalAlpha=(.3+.68*lum)*(.65+.34*cos(offset*160+t*3.4));
        const size=lum>.94?1.8:1;
        ctx.fillRect(x*w,y*h,size,size);
      }
      ctx.globalCompositeOperation='source-over';
      ctx.globalAlpha=1;
    }
    return {paint,excite};
  }
  return {create,lettering};
})();
