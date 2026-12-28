'use strict';
const penGroups=[
 ['Lines',['line','TrendSegment','Trend line'],['ray','MoveUpRight','Ray'],['extend','MoveDiagonal','Extended line'],['info','Ruler','Info line'],['level','HLine','Horizontal line'],['hray','Minus','Horizontal ray'],['vert','SeparatorVertical','Vertical line'],['cross','Crosshair','Cross line'],['parallel','Parallel','Parallel channel']],
 ['Fibonacci & Gann',['fib','Fib','Fibonacci retracement'],['extension','Fib','Fibonacci extension'],['fibtime','ChartNoAxesColumnIncreasing','Fib time zone'],['fan','Waves','Fib speed fan'],['gann','Grid2x2','Gann box']],
 ['Forecast & measure',['long','LongPos','Long position'],['short','LongPos','Short position'],['measure','Ruler','Price and date range'],['price','MoveVertical','Price range'],['time','MoveHorizontal','Date range']],
 ['Brushes',['brush','Brush','Brush'],['highlighter','Highlighter','Highlighter']],
 ['Shapes',['box','Square','Rectangle'],['ellipse','Circle','Ellipse'],['triangle','Triangle','Triangle'],['circle','CircleDot','Circle'],['path','ArrowUpRight','Arrow']],
 ['Annotations',['text','Type','Text note'],['tag','Tag','Price label'],['flag','Bookmark','Flag mark'],['pin','Target','Price marker']]
];
const penMap=Object.fromEntries(penGroups.flatMap(g=>g.slice(1)).map(l=>[l[0],l]));
const onePoint=new Set(['level','hray','vert','cross','text','tag','flag','pin']),freePen=new Set(['brush','highlighter']);
function toolsMarkup(){
 return `<div class="pens" aria-label="Drawing tools" role="toolbar">
 ${ib('tool','cursor','Crosshair','Crosshair and pan','active',20)}
 ${penGroups.map(([name,...list],i)=>{const [t,ic,label]=list.find(a=>a[0]===s.recentPens[i])||list[0];
 return `<div class="grouped" data-index="${i}">${ib('tool',t,ic,label,'',20)}${ib('pen-group',i,'ChevronRight',name,'pen-more',11)}</div>`}).join('')}
 <span class="cut"></span>
 ${ib('tool','measure','Ruler','Measure change','',20)}
 ${ib('ink-color','','SwatchBook','Drawing color','',20)}
 ${ib('snap','','Magnet','Snap to candle prices',s.snap?'active':'',20)}
 ${ib('hide-drawings','',s.hideInk?'EyeOff':'Eye',s.hideInk?'Show drawings':'Hide drawings',s.hideInk?'active':'',20)}
 <span class="cut"></span>
 ${ib('layers','','Layers','Manage drawings','',20)}
 ${ib('delete','','Trash2','Clear drawings','clear',19)}
 </div>`
}
function selectPen(t){
 if(t!=='cursor'){
  s.hideInk=false;
  const i=penGroups.findIndex(k=>k.slice(1).some(p=>p[0]===t)),group=$('.grouped[data-index="'+i+'"]');
  if(group&&t!=='measure'){
   s.recentPens[i]=t;put('recentPens',s.recentPens);
   const [id,ic,n]=penMap[t];group.querySelector('[data-act="tool"]').outerHTML=ib('tool',id,ic,n,'',20);
  }
 }
 $$('[data-act="tool"]').forEach(b=>{b.classList.toggle('active',b.dataset.val===t);b.setAttribute('aria-pressed',b.dataset.val===t)});
 const active=$('#current-tool');
 if(active)active.textContent=t==='cursor'?'':penMap[t][2]
}
function textDrawing(d){
 modal('Text note',`<form id="note-form"><div class="padded"><input type="text" name="note" aria-label="Chart annotation" maxlength="65" placeholder="Enter a chart note" autofocus required></div><div class="modal-foot">${btn('close','','Cancel','btn')}<button class="btn primary">Add note</button></div></form>`);
 $('#note-form').onsubmit=e=>{e.preventDefault();d.txt=e.target.elements.note.value.trim();if(d.txt){plot.add(d);closeModal()}}
}
function drawingList(){
 return plot?.ink.map((p,i)=>`<div class="edit-row"><span class="row">${icon(penMap[p.t]?.[1]||'Pencil',16)}<span class="explain"><strong>${penMap[p.t]?.[2]||'Drawing'}</strong><small>${p.txt?escapeText(p.txt):num(p.a.price,current().d)}</small></span></span>
 <div class="row">${ib('layer-vis',i,p.hide?'EyeOff':'Eye',p.hide?'Show object':'Hide object')+ib('layer-delete',i,'Trash2','Remove drawing')}</div></div>`).reverse().join('')||empty('PencilRuler','Choose a drawing tool and draw on the chart.')
}
function refreshLayers(){if($('#objects'))$('#objects').innerHTML=drawingList()}
function drawObject(d,{x,y,ctx,line,pill,text,w,h,green,red,purple,paper,m,step}){
 const {a,b,t}=d,c=d.color||purple,x1=x(a.i),y1=y(a.price),x2=x(b.i),y2=y(b.price),dx=x2-x1,dy=y2-y1;
 const plotLine=(x0,y0,xx,yy)=>line(x0,y0,xx,yy,c,1.65);
 const label=(xx,yy,v,color=c)=>pill(Math.max(0,Math.min(w-ctx.measureText(v).width-18,xx)),yy,v,color);
 const colorFill=(x,y,width,height,color=c)=>{ctx.fillStyle=color+'24';ctx.fillRect(x,y,width,height)};
 const priceChange=pct(100*(b.price/a.price-1)),time=Math.abs(a.i-b.i)+' bars';
 ctx.save();ctx.strokeStyle=c;ctx.lineWidth=1.5;ctx.lineJoin='round';ctx.lineCap='round';
 if(t==='level'||t==='cross'||t==='hray'){
  plotLine(t==='hray'?x1:0,y1,w,y1);label(w-65,y1,num(a.price,m.d))
 }
 if(t==='vert'||t==='cross')plotLine(x1,0,x1,h);
 if(t==='line'||t==='path'||t==='info'){
  plotLine(x1,y1,x2,y2);
  if(t==='path'){
   const ang=Math.atan2(dy,dx);
   for(const i of [-.5,.5])plotLine(x2,y2,x2-13*Math.cos(ang+i),y2-13*Math.sin(ang+i))
  }
  if(t==='info')label((x1+x2)/2-40,(y1+y2)/2-15,priceChange+' · '+time)
 }
 if(t==='ray'||t==='extend'){
  const f=dx?Math.abs(w/dx)+Math.abs(x1/dx)+2:2000;
  plotLine(t==='extend'?x1-dx*f:x1,t==='extend'?y1-dy*f:y1,x1+dx*f,y1+dy*f)
 }
 if(t==='parallel'){
  const gap=Math.max(18,Math.abs(dy)*.35);ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.lineTo(x2,y2+gap);ctx.lineTo(x1,y1+gap);ctx.closePath();ctx.fillStyle=c+'14';ctx.fill();
  plotLine(x1,y1,x2,y2);plotLine(x1,y1+gap,x2,y2+gap);line(x1,y1+gap/2,x2,y2+gap/2,c,1,[4,4])
 }
 if(t==='fib'||t==='extension'){
  const levels=t==='fib'?[0,.236,.382,.5,.618,.786,1]:[0,.618,1,1.272,1.618,2,2.618];
  const l=Math.min(x1,x2),r=Math.max(x1,x2,w-12);
  line(x1,y1,x2,y2,c,1,[4,3]);let prevY,ty=-200;
  for(const [index,k] of levels.entries()){
   const col=[red,'#df8727','#19a784','#2780cf','#6257dc','#a861c4',fgColor()][index],level=t==='fib'?b.price-k*(b.price-a.price):a.price+k*(b.price-a.price),yy=y(level);
   if(prevY!=null){ctx.fillStyle=col+'0e';ctx.fillRect(l,prevY,r-l,yy-prevY)}
   line(l,yy,r,yy,col,1);
   if(Math.abs(yy-ty)>11){text(k+'  ('+num(level,m.d)+')',Math.max(7,l+4),yy-8,col,'left',11.5);ty=yy}
   prevY=yy;
  }
 }
 if(t==='fibtime'){for(const k of [0,1,2,3,5,8,13,21,34]){const xx=x1+k*dx;line(xx,0,xx,h,c,1);text(k,xx+4,16,c)}}
 if(t==='fan'){for(const k of [0,.236,.382,.5,.618,.786,1])line(x1,y1,x1+dx*15,y1+dy*15*k,c,1.25)}
 if(t==='gann'){
  for(let i=0;i<5;i++){line(x1+dx*i/4,y1,x1+dx*i/4,y2,c);line(x1,y1+dy*i/4,x2,y1+dy*i/4,c)}
  plotLine(x1,y1,x2,y2);plotLine(x1,y2,x2,y1)
 }
 if(['box','price','time','measure'].includes(t)){
  colorFill(x1,y1,dx,dy);ctx.strokeRect(x1,y1,dx,dy);
  if(t!=='box')label((x1+x2)/2-52,Math.min(y1,y2)-14,t==='price'?signed(b.price-a.price,m.d)+' · '+priceChange:t==='time'?time:priceChange+' · '+time)
 }
 if(t==='long'||t==='short'){
  const sign=t==='long'?1:-1,move=Math.max(Math.abs(a.price-b.price),a.price*.0001),target=y(a.price+move*sign),stop=y(a.price-move*sign*.5);
  const wid=dx||80;
  colorFill(x1,y1,wid,target-y1,green);colorFill(x1,y1,wid,stop-y1,red);
  line(x1,y1,x1+wid,y1,c,1.5);line(x1,target,x1+wid,target,green);line(x1,stop,x1+wid,stop,red);
  label(Math.min(x1,x2),target,'Target '+num(a.price+move*sign,m.d),green);
  label(Math.min(x1,x2),stop,'Stop '+num(a.price-move*sign*.5,m.d),red);
  label(Math.min(x1,x2),y1,'2:1 · '+num(a.price,m.d))
 }
 if(['circle','ellipse','triangle'].includes(t)){
  ctx.beginPath();
  if(t==='triangle'){ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.lineTo(x1-dx,y2);ctx.closePath()}
  else if(t==='circle')ctx.arc(x1,y1,Math.hypot(dx,dy),0,Math.PI*2);
  else ctx.ellipse(x1+dx/2,y1+dy/2,Math.abs(dx/2),Math.abs(dy/2),0,0,Math.PI*2);
  ctx.fillStyle=c+'19';ctx.fill();ctx.stroke()
 }
 if(freePen.has(t)){
  ctx.globalAlpha=t==='brush'?.95:.28;ctx.lineWidth=t==='brush'?2.4:17;ctx.beginPath();ctx.moveTo(x1,y1);
  for(const p of d.pts||[])ctx.lineTo(x(p.i),y(p.price));ctx.stroke()
 }
 if(['text','tag','pin','flag'].includes(t)){
  ctx.beginPath();ctx.arc(x1,y1,t==='pin'?6:3,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();
  if(t==='flag'){plotLine(x1,y1,x1,y1-33);ctx.fillRect(x1,y1-33,20,12)}
  else if(t!=='pin'){plotLine(x1,y1,x1,y1-13);label(x1-6,y1-20,t==='text'?d.txt||'Text':num(a.price,m.d))}
 }
 ctx.restore()
}
const fgColor=()=>isDark()?'#d1d8ef':'#4c5772';
