'use strict';
const intervals={'1m':1,'2m':2,'3m':3,'5m':5,'10m':10,'15m':15,'30m':30,'45m':45,'1h':60,'2h':120,'3h':180,'4h':240,'6h':360,'8h':480,'12h':720,'1D':1440,'1W':10080};
const ranges={'1D':['15m',96],'5D':['1h',120],'1M':['4h',180],'3M':['1D',90],'6M':['1D',180],'1Y':['1D',365],'5Y':['1W',260]};
function aggregateMinutes(rows,k){
 const out=[];let b;const span=k*60000;
 for(const row of rows){
  const t=Math.floor(row.t/span)*span;
  if(!b||t!==b.t){b={...row,t,count:1};out.push(b)}
  else{b.c=row.c;b.h=Math.max(b.h,row.h);b.l=Math.min(b.l,row.l);b.v+=row.v;b.count++}
 }
 return out.filter(z=>z.count===k)
}
function heikin(rows){
 let a;
 return rows.map(b=>{
  const o=a?(a.o+a.c)/2:(b.o+b.c)/2,c=(b.o+b.h+b.l+b.c)/4;
  return a={...b,o,c,l:Math.min(o,c,b.l),h:Math.max(o,c,b.h)}
 })
}

const dateLabel=(t,full=false,time=false)=>{
 const date=new Date(t),mm=date.toLocaleString('en-US',{month:'short',timeZone:'UTC'}),day=date.getUTCDate(),year=date.getUTCFullYear(),hhmm=date.toISOString().slice(11,16);
 return full?`${day} ${mm} ${year}${time?' · '+hhmm:''}`:time?hhmm:`${mm} ${day}`;
};
class Chart {
 constructor(el,m,data){
  this.el=el;this.m=m;this.data=data;this.n=data.length;this.ctx=el.getContext('2d');
  this.book=data;this.future=[];this.setBars(s.playback?.pos||data.length);
  this.inkKey='draw.'+(m.live?'stream.':m.minute?'kraken.':m.online?'daily.':'')+m.id+'.'+s.tf;
  this.ink=get(this.inkKey,[]);
  for(const d of this.ink)for(const end of [d.a,d.b,...(d.pts||[])])if(end.t)end.i=Math.round((end.t-data[0].t)/(intervals[s.tf]*60000));this.tool='cursor';this.first=null;
  this.resize=new ResizeObserver(()=>this.paint());this.resize.observe(el);
  el.onpointermove=e=>this.move(e);el.onpointerdown=e=>this.start(e);el.onpointerup=e=>this.finish(e);
  el.onpointercancel=()=>{this.drag=null;this.first=null;this.hover=null;this.paint()};
  el.onpointerleave=()=>{if(!this.drag){this.hover=null;this.paint()}};
  el.onwheel=e=>{if(Math.abs(e.deltaY)<2)return;e.preventDefault();this.zoom(e.deltaY>0?1.16:.86,e.offsetX)};
  el.ondblclick=()=>this.reset();
  el.onkeydown=e=>{
   if(e.key==='+'||e.key==='=')this.zoom(.8);
   if(e.key==='-')this.zoom(1.25);
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();this.pan(s.offset+(e.key==='ArrowLeft'?4:-4))}
  };
  this.paint()
 }
 setBars(n){
  this.n=n;this.raw=this.book.slice(0,n);this.data=s.type==='Heikin Ashi'?heikin(this.raw):this.raw;
  this.st=s.ind.filter(k=>k!=='VOL'&&!s.hidden.includes(k)).map(k=>technical(this.data,studyOf(k),s.tf));
  this.hover=null
 }
 dispose(){this.resize.disconnect()}
 reset(){s.bars=0;s.offset=0;s.range='';this.hover=null;this.syncRange();this.paint()}
 syncRange(){$$('[data-act="range"]').forEach(b=>b.classList.toggle('active',b.dataset.val===s.range))}
 zoom(f,anchor=this.w*.55){
  if(!this.w)return;
  const ratio=Math.min(1,Math.max(0,anchor/this.w)),next=Math.min(this.n,Math.max(15,Math.round(this.count*f)));
  s.bars=next;s.range='';this.syncRange();this.pan(s.offset+(this.count-next)*(1-ratio));
 }
 pan(d){
  s.offset=Math.round(Math.min(this.n-(s.bars||this.count),Math.max(0,d)));this.hover=null;this.paint();
 }
 setTool(t){
  this.first=null;this.temp=[];this.tool=t;this.el.style.cursor=t==='cursor'?'crosshair':'cell';this.el.style.touchAction=t==='cursor'?'pan-y':'none';
  selectPen(t);
  if(t!=='cursor')toast(penMap[t][2]+' · '+(onePoint.has(t)?'Choose a position':freePen.has(t)?'Drag on the chart':'Choose two points'));
  this.paint()
 }
 clear(all){
  if(this.first)this.first=null;
  else if(all){this.future=[];this.ink=[]}
  else if(this.ink.length)this.future.push(this.ink.pop());
  this.save();this.paint()
 }
 redo(){if(this.future.length)this.ink.push(this.future.pop());this.save();this.paint()}
 save(){put(this.inkKey,this.ink);refreshLayers()}
 pointer(e){
  let x=Math.max(0,Math.min(this.w,e.offsetX)),y=Math.min(this.h,Math.max(0,e.offsetY));
  const i=Math.max(this.left,Math.min(this.right,Math.round((x-3)/this.step+this.left-.5)));
  let price=this.fromY(y);
  if(s.snap&&this.tool!=='cursor'){
   const b=this.data[i];price=[b.o,b.h,b.l,b.c].sort((a,b)=>Math.abs(price-a)-Math.abs(price-b))[0]
  }
  return {x,y,i,price,t:this.data[i].t}
 }
 start(e){
  if(e.button!==0||!this.step)return;
  this.el.setPointerCapture(e.pointerId);
  const p=this.pointer(e);this.drag={...p,offset:s.offset};this.hover=p;
  if(this.tool!=='cursor'){
   if(!this.first){this.first=p;this.temp=[p]}else this.drag.second=true;
  }
  this.paint()
 }
 move(e){
  if(!this.step)return;
  if(this.drag&&this.tool==='cursor'&&Math.abs(e.offsetX-this.drag.x)>4){
   this.pan(this.drag.offset+(e.offsetX-this.drag.x)/this.step);return;
  }
  this.hover=this.pointer(e);
  if(this.drag&&freePen.has(this.tool)&&this.temp.length<1000)this.temp.push(this.hover);
  this.paint()
 }
 add(d){this.ink.push(d);this.future=[];this.save();this.setTool('cursor')}
 finish(e){
  if(!this.drag)return;
  const a=this.first,b=this.pointer(e),t=this.tool,second=this.drag.second;
  this.drag=null;
  if(!a)return;
  if(onePoint.has(t)||second||Math.hypot(a.x-b.x,a.y-b.y)>5){
   const d={t,a,b,color:s.pen};
   if(freePen.has(t))d.pts=[...this.temp,b];
   if(t==='text'){this.setTool('cursor');textDrawing(d);return}
   this.add(d)
  }
 }
 paint(){
  const el=this.el,ctx=this.ctx,box=el.getBoundingClientRect(),W=box.width,H=box.height;
  if(W<100||H<120)return;
  const scale=Math.min(3,window.devicePixelRatio||1);
  if(el.width!==Math.round(W*scale)||el.height!==Math.round(H*scale)){el.width=Math.round(W*scale);el.height=Math.round(H*scale)}
  ctx.setTransform(scale,0,0,scale,0,0);
  const dark=document.documentElement.dataset.theme==='dark',fg=dark?'#a7b0c5':'#747f93',ink=dark?'#e2e6f1':'#20263c',paper=dark?'#181c28':'#ffffff',grid=dark?'#282e3c':'#eff1f6',green=dark?'#18c3a0':'#0ab28c',red='#f45566',purple=dark?'#9e91ff':'#6553ee';
  ctx.fillStyle=paper;ctx.fillRect(0,0,W,H);
  const text=(v,x,y,c=fg,align='left',size=11.5,bold=false)=>{
   ctx.fillStyle=c;ctx.textAlign=align;ctx.textBaseline='middle';ctx.font=`${bold?'bold ':''}${size}px Inter, sans-serif`;ctx.fillText(v,x,y);
  };
  const line=(x1,y1,x2,y2,c,width=1,dash=[])=>{
   ctx.strokeStyle=c;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.setLineDash([])
  };
  const pill=(x,y,v,c,txt='#fff',min=0)=>{
    ctx.font='11.5px Inter, sans-serif';const wid=Math.max(ctx.measureText(v).width+12,min);
    const l=Math.min(W-wid-2,Math.max(0,x)),top=Math.max(0,Math.min(H-22,y-11));
    ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(l,top,wid,22,4);ctx.fill();text(v,l+wid/2,top+11.5,txt,'center',11.5)
  };

  const arr=this.data,m=this.m,tiny=W<540,volume=s.ind.includes('VOL')&&!s.hidden.includes('VOL');
  const count=this.count=Math.min(this.n,s.bars||Math.min(185,Math.max(28,Math.round((W-76)/(tiny?6.5:7.8)))));
  s.offset=Math.min(this.n-count,Math.max(0,s.offset));
  const right=this.right=this.n-1-s.offset,left=this.left=right-count+1;
  let bars=arr.slice(left,right+1),base=arr[left].c,lastBar=last(bars);
  const pctMode=s.scale==='Percent',logMode=s.scale==='Log';
  const value=z=>pctMode?pct(100*(z/base-1)):num(z,m.d);
  const axis=Math.max(tiny?62:75,value(lastBar.c).length*7.35+16),w=this.w=W-axis;
  const step=this.step=(w-(tiny?12:34))/count,x=i=>(i-left+.5)*step+3;
  const plots=this.st.filter(z=>z.pane),overlays=this.st.filter(z=>!z.pane);
  const bottom=H-29,ph=plots.length?Math.min(142,Math.max(66,(bottom-164)/plots.length),bottom*.205):0;
  const floor=bottom-ph*plots.length,vh=volume?Math.min(100,floor*.2):0,h=this.h=floor-vh;
  const maxVol=Math.max(...bars.map(p=>p.v))||1;
  const highs=bars.map(p=>p.h),lows=bars.map(p=>p.l);
  for(const k of overlays)for(const val of k.lines)for(let i=left;i<=right;i++){
   if(Number.isFinite(val[i])&&(!logMode||val[i]>0)){highs.push(val[i]);lows.push(val[i])}
  }
  let compare;
  if(s.compare&&!s.playback&&connected(m.id)&&connected(s.compare)){
   const series=barsFor(s.compare,s.tf),other=new Map(series.map(p=>[p.t,p.c]));
   const start=other.get(arr[left].t);
   if(start){
    compare=arr.map(b=>other.get(b.t)/start*base);
    const part=compare.slice(left,right+1).filter(Number.isFinite);
    highs.push(...part);lows.push(...part)
   }
  }
  const trans=p=>logMode?Math.log(Math.max(1e-12,p)):p,inv=p=>logMode?Math.exp(p):p;
  const hi=trans(Math.max(...highs)),lo=trans(Math.min(...lows)),span=hi-lo||.0001;
  const low=lo-span*.07,high=hi+span*.14,sy=h/(high-low),y=p=>(high-trans(p))*sy;
  this.fromY=yy=>inv(high-yy/sy);
  const now=last(arr),cy=y(now.c);
  const ideal=(inv(high)-inv(low))/Math.max(3,Math.floor(h/48)),power=10**Math.floor(Math.log10(ideal)),tick=[1,2,2.5,4,5,8,10].map(z=>z*power).find(t=>t>=ideal)||power*10;
  let priorY=100000;
  for(let i=0,v=Math.ceil(inv(low)/tick)*tick;i<90&&v<=inv(high);i++,v+=tick){
   const py=Math.round(y(v))+.5;
   if(py<9||priorY-py<28)continue;priorY=py;
   if(s.grid)line(0,py,w,py,grid);
   if(Math.abs(py-cy)>20)text(pctMode?pct(100*(v/base-1)):num(v,Math.min(m.d,Math.max(0,Math.ceil(-Math.log10(tick))+1))),w+8,py,fg,'left',11.5)
  }
  const slots=Math.max(2,Math.floor(w/(tiny?72:96))),stride=Math.ceil(count/slots),intra=intervals[s.tf]<1440;
  let finalX=-100;
  for(let j=Math.floor(stride*.44);j<count;j+=stride){
   const t=bars[j].t+s.tz*3600000,xx=Math.round(x(j+left))+.5;
   if(xx-finalX<55)continue;finalX=xx;
   if(s.grid)line(xx,0,xx,bottom,grid);
   const label=lastBar.t-bars[0].t>31536000000?new Date(t).toLocaleString('en',{month:'short',year:'2-digit',timeZone:'UTC'}):(stride*intervals[s.tf]<1440?(lastBar.t-bars[0].t<86400000?dateLabel(t,false,true):new Date(t).getUTCDate()+' · '+dateLabel(t,false,true)):dateLabel(t));
   text(label,Math.max(26,Math.min(w-25,xx)),bottom+15,fg,'center',11.5)
  }
  line(w+.5,0,w+.5,bottom,grid);line(0,bottom+.5,w,bottom+.5,grid);
  const curve=(fn,color,width=1.5,area=false,stair=false,dots=false)=>{
    ctx.lineJoin='round';ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width;let prev;
    for(let i=left;i<=right;i++){
     const yy=fn(i);
     if(!Number.isFinite(yy)){prev=undefined;continue}
     if(dots){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x(i),yy,2.35,0,2*Math.PI);ctx.fill();continue}
     if(prev==null)ctx.moveTo(x(i),yy);
     else{if(stair)ctx.lineTo(x(i),prev);ctx.lineTo(x(i),yy)}
     prev=yy
    }
    if(dots)return;
    ctx.stroke();
    if(area){
     ctx.lineTo(x(right),h);ctx.lineTo(x(left),h);ctx.closePath();
     const grad=ctx.createLinearGradient(0,0,0,h);grad.addColorStop(0,color+'45');grad.addColorStop(1,color+'02');ctx.fillStyle=grad;ctx.fill()
    }
  };
  const bw=Math.max(1,Math.min(42,step*.72));
  bars.forEach((b,j)=>{
   const xx=x(j+left),color=b.c>=b.o?green:red;
   ctx.fillStyle=color;
   if(vh){ctx.globalAlpha=.4;const v=(b.v/maxVol)*(vh-4);ctx.fillRect(xx-bw/2,floor-v,bw,v);ctx.globalAlpha=1}
   const a=y(b.o),b1=y(b.c);
   if(['Candles','Heikin Ashi','Hollow candles','Bars'].includes(s.type)){
    line(xx,y(b.h),xx,y(b.l),color,step>3?1.15:.7);
    if(s.type==='Bars'){line(xx-bw/2,a,xx,a,color,1.5);line(xx,b1,xx+bw/2,b1,color,1.5)}
    else if(s.type==='Hollow candles'&&b.c>b.o){
      ctx.fillStyle=paper;ctx.fillRect(xx-bw/2,b1,bw,a-b1);ctx.strokeStyle=color;ctx.lineWidth=1.2;ctx.strokeRect(xx-bw/2,b1,bw,a-b1);
    }else ctx.fillRect(xx-bw/2,Math.min(a,b1),bw,Math.max(1.35,Math.abs(a-b1)))
   }
   if(s.type==='Columns'){ctx.globalAlpha=.8;ctx.fillRect(xx-bw/2,b1,bw,h-b1);ctx.globalAlpha=1}
  });
  if(['Line','Area','Step line','Line with markers'].includes(s.type))curve(i=>y(arr[i].c),purple,2,s.type==='Area',s.type==='Step line');
  if(s.type==='Line with markers')curve(i=>y(arr[i].c),purple,1,false,false,true);
  const colors=(k,i)=>k.id==='ST'?[green,red][i]:i===0?k.color:tones[i%tones.length];
  for(const k of overlays){
    if(['BB','KC','ICH','DC','ENV','ATRCH','STARC','LRC'].includes(k.id)){
     const [a,b]=k.id==='ICH'?k.lines.slice(2,4):k.lines.slice(1);
     for(let i=left;i<=right;i++){
      if(!isFinite(a[i])||!isFinite(b[i]))continue;
      ctx.fillStyle=(k.id==='ICH'?a[i]>b[i]?green:red:k.color)+'16';
      ctx.fillRect(x(i)-step/2,y(a[i]),step+.2,y(b[i])-y(a[i]))
     }
    }
    k.lines.forEach((a,j)=>curve(i=>y(a[i]),colors(k,j),1.6,false,k.id==='PP',k.pts))
  }
  if(compare)curve(i=>y(compare[i]),'#da8a18',1.9);
  const tip=this.hover,hovering=tip&&tip.i>=left&&tip.i<=right&&tip.x<=w,idx=hovering?tip.i:right;
  const fval=v=>!Number.isFinite(v)?'—':Math.abs(v)>=1e5?compact(v):num(v,Math.abs(v)<.01&&v!==0?5:2);
  plots.forEach((def,j)=>{
   const top=floor+j*ph,bot=top+ph;
   const visible=def.lines.flatMap(vals=>vals.slice(left,right+1)).filter(Number.isFinite);
   const histogram=['MACD','PPO','PVO'].includes(def.id);
   if(!visible.length)return;
   if(histogram||def.hist)visible.push(0);
   if(def.levels)visible.push(...def.levels);
   const hi=Math.max(...visible),lo=Math.min(...visible),rng=hi-lo||1;
   const py=v=>bot-9-(v-lo)*(ph-33)/rng;
   line(0,top,w,top,fg+'44');
   if(def.levels?.length===2){ctx.fillStyle=def.color+'0b';ctx.fillRect(0,py(def.levels[1]),w,py(def.levels[0])-py(def.levels[1]))}
   for(const v of def.levels||[])line(0,py(v),w,py(v),fg+'77',1,[3,4]);
   if(histogram||def.hist){
    line(0,py(0),w,py(0),fg+'55');
    const col=last(def.lines);ctx.globalAlpha=.68;
    for(let i=left;i<=right;i++){
     const v=col[i];ctx.fillStyle=v>=0?green:red;ctx.fillRect(x(i)-bw/2,py(v),bw,py(0)-py(v))
    }
    ctx.globalAlpha=1
   }
   def.lines.forEach((a,k)=>{if(!def.hist&&!(histogram&&k===2))curve(i=>py(a[i]),colors(def,k),1.45)});
   text(studyName(def.id),10,top+14,ink,'left',12,true);
   let xp=ctx.measureText(studyName(def.id)).width+24;
   def.lines.forEach((a,k)=>{const t=fval(a[idx]);if(xp<w-60)text(t,xp,top+14,colors(def,k),'left',12);xp+=ctx.measureText(t).width+10});
   text(fval(hi),w+8,top+16);text(fval(lo),w+8,bot-12);
  });
  const lastColor=now.c>=now.o?green:red;
  if(cy>=0&&cy<=h){line(0,cy,w,cy,lastColor,1,[4,4]);pill(w,cy,value(now.c),lastColor,'#fff',axis-4)}
  ctx.save();ctx.beginPath();ctx.rect(0,0,w,floor);ctx.clip();
  s.alerts.filter(a=>a.id===m.id&&!!a.live===!!m.live&&a.feed===!!m.online&&a.on&&!!a.minute===!!m.minute).forEach(a=>{
   const py=y(a.price);if(py>0&&py<h){line(0,py,w,py,'#d5952f',1,[6,6]);pill(0,py,num(a.price,m.d),'#b8761a')}
  });
  const draw=d=>drawObject(d,{x,y,ctx,line,pill,text,w,h,green,red,purple,paper,m,step});
  if(!s.hideInk)this.ink.filter(q=>!q.hide&&(!s.playback||q.a.i<=right&&q.b.i<=right)).forEach(draw);
  if(this.first)draw({t:this.tool,a:this.first,b:this.hover||this.first,pts:this.temp,color:s.pen});
  ctx.restore();
  if(hovering){
   const p=arr[idx],xx=x(idx),yy=tip.y,bg=dark?'#43506a':'#343e55';
   line(xx,0,xx,bottom,fg,1,[4,4]);line(0,yy,w,yy,fg,1,[4,4]);
   pill(w,yy,value(tip.price),bg,'#fff',axis-4);pill(xx-(intra?60:42),bottom+14,dateLabel(p.t+s.tz*3600000,true,intra),bg)
  }
  if(volume){text('Vol  '+compact(arr[idx].v),8,floor-vh+8,fg,'left',12)}
  if(compare&&Number.isFinite(compare[idx]))text(s.compare+'  '+pct(100*(compare[idx]/compare[left]-1)),10,14,'#c88622');
  updateReadout(arr[idx],this.st,idx);
 }
}
