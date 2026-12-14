// Use the real letter strokes as the two endpoints of a single travelling wave.
const ribbon = (() => {
  const samples = new Map();
  const smooth = value => {
    const v = Math.max(0,Math.min(1,value));
    return v*v*(3-2*v);
  };

  // The same glyph can occur many times at different scales.
  function trace(path) {
    const d = path.getAttribute('d');
    if (!samples.has(d)) {
      const length = path.getTotalLength();
      const count = Math.ceil(length/2);
      const points = [];
      for(let i=0; i<=count; i++){
        const {x,y} = path.getPointAtLength(length*i/count);
        points.push({x,y});
      }
      samples.set(d,points);
    }
    return samples.get(d);
  }

  function capture(article) {
    const title=article.querySelector('h1');
    const paths=[...title.querySelectorAll('path')];
    const box=title.getBoundingClientRect();
    const points=[];
    for(const path of paths){
      const m=path.getScreenCTM();
      const glyph=trace(path);
      for(let j=0;j<glyph.length;j++){
        const {x,y}=glyph[j];
        const previous=glyph[j-1];
        points.push({
          x:m.a*x+m.c*y+m.e,
          y:m.b*x+m.d*y+m.f,
          move:!previous || Math.abs(previous.x-x)+Math.abs(previous.y-y)>5
        });
      }
    }
    return {points,box,title,color:getComputedStyle(title.querySelector('em')).color};
  }

  function create(from,to,direction) {
    const canvas=document.createElement('canvas');
    canvas.setAttribute('aria-hidden','true');
    const ctx=canvas.getContext('2d');
    const width=innerWidth;
    const height=innerHeight;
    const dpr=Math.min(1.5,devicePixelRatio);
    const amp=Math.min(width*.044,height*.055,64);
    const top=Math.min(from.box.top,to.box.top)-amp*1.7;
    const bottom=Math.max(from.box.bottom,to.box.bottom)+amp*1.7;
    canvas.width=width*dpr;
    canvas.height=Math.ceil((bottom-top)*dpr);
    canvas.style.cssText=`position:fixed;left:0;top:${top}px;width:${width}px;height:${bottom-top}px;pointer-events:none`;
    document.body.append(canvas);
    ctx.scale(dpr,dpr);
    ctx.translate(0,-top);
    ctx.lineCap=ctx.lineJoin='round';
    const middle=(from.box.top+from.box.bottom+to.box.top+to.box.bottom)/4;
    const span=Math.min(.79*width,height*1.62);
    const ink=ctx.createLinearGradient((width-span)/2,0,(width+span)/2,0);
    ink.addColorStop(0,'#edffff');
    ink.addColorStop(.38,'#c3faff');
    ink.addColorStop(.6,from.color);
    ink.addColorStop(1,to.color);
    ctx.strokeStyle=ink;
    const lanes=7;
    const strand = new Float32Array(Math.max(from.points.length,to.points.length));
    const coords = new Float32Array(strand.length*2);
    // Both words reach the same ribbon, even when their lengths differ.
    function paint(t){
      const departing=t<.5;
      const progress=departing?t*2:2-2*t;
      const {points}=departing?from:to;
      const blend=smooth(progress/.23);
      from.title.style.opacity=departing?1-blend:0;
      to.title.style.opacity=departing?0:1-blend;
      ctx.clearRect(0,top,width,bottom-top);
      if(blend===0)return;
      const travel=direction*(t-.5)*3.5;
      const spread=smooth(progress*1.35);
      ctx.lineWidth=1+1.65*(1-spread);
      const step=1/(points.length-1);
      for(let i=0;i<points.length;i++){
        const p=points[i];
        const u=i*step;
        const lead=direction*(u-.5)*(departing?1:-1);
        const mix=smooth((progress-.15-lead*.23)/.715);
        strand[i]=mix;
        coords[2*i]=p.x+(width*.5+(u-.5)*span-p.x)*mix;
        coords[2*i+1]=p.y+(middle-p.y)*mix;
      }
      for(let k=0;k<lanes;k++){
        const lane=k/(lanes-1)-.5;
        ctx.globalAlpha=blend*(.78-.83*Math.abs(lane));
        ctx.beginPath();
        for(let i=0;i<points.length;i++){
          const p=points[i];
          const u=i*step;
          const wave=Math.sin(10*u-travel+lane*.95)*.69
            +Math.sin(17*u+travel*.6+lane*2.4)*.28+lane*.28;
          const px=coords[2*i];
          const py=coords[2*i+1]+amp*wave*strand[i];
          if(p.move)ctx.moveTo(px,py);
          else ctx.lineTo(px,py);
        }
        ctx.stroke();
      }
      // Pass a single glint through the seam when both shapes coincide.
      const glint=smooth((progress-.53)/.47);
      if(glint>0){
        const u=.5+direction*(t-.5)*1.95;
        const x=width*.5+(u-.5)*span;
        const y=middle+amp*(Math.sin(10*u-travel)*.69+Math.sin(17*u+travel*.6)*.28);
        const size=Math.max(24,amp*1.1);
        const halo=ctx.createRadialGradient(x,y,0,x,y,size);
        halo.addColorStop(0,'#f4ffff');
        halo.addColorStop(.1,to.color);
        halo.addColorStop(1,'transparent');
        ctx.save();
        ctx.translate(x,y);
        ctx.scale(1,.5);
        ctx.translate(-x,-y);
        ctx.fillStyle=halo;
        ctx.globalAlpha=.48*glint;
        ctx.globalCompositeOperation='lighter';
        ctx.fillRect(x-size,y-size,2*size,2*size);
        ctx.restore();
      }
    }
    function close(){
      canvas.remove();
      to.title.style.removeProperty('opacity');
    }
    return {paint,close};
  }
  return {capture,create,smooth};
})();
