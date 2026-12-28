'use strict';
const boards=get('boards',{layout:'quad',sync:false,ma:true,tv:false,slots:[
 {id:'XAUUSD',tf:'5m'},{id:'EURUSD',tf:'5m'},{id:'BTCUSD',tf:'15m'},{id:'AAPL',tf:'1h'}
]});
const panes=()=>boards.slots.slice(0,boards.layout==='quad'?4:2);
function gridPage(){
 const lay=(v,i,w)=>btn('board',v,icon(i,18),boards.layout===v?'active':'',w);
 for(const p of panes()){const list=tfList(p.id,boards.tv);if(!list.includes(p.tf))p.tf=list[0]}
 return `<div class="heading grid-intro"><h1>Multi-chart</h1>
 <div class="row"><div class="seg">${lay('pair','PanelsTopLeft','Two side by side')+lay('stack','Rows3','Two stacked')+lay('quad','Grid2x2','Four charts')}</div>
 ${boards.tv?'':btn('board','sync',icon('Link2',15)+(boards.sync?'Linked':'Link intervals'),'btn '+(boards.sync?'on':''),'Link intervals')+btn('board','ma','EMA 20','btn '+(boards.ma?'on':''),'Toggle EMA 20')}
 ${btn('board','tv',boards.tv?'ChartZest':'TradingView','btn '+(boards.tv?'on':''))}</div></div>
 <section class="board layout-${boards.layout}">${panes().map((p,i)=>`<section class="card pane">
 <div class="panehead row">${badge(byId[p.id],22)}
 <select aria-label="Chart ${i+1} symbol" data-pane="${i}" data-attr="id">${symbolSelect(p.id,true)}</select>
 ${canEmbed(p.id)?`<select aria-label="Chart ${i+1} interval" data-pane="${i}" data-attr="tf">${opts(tfList(p.id,boards.tv),p.tf)}</select>`:''}<div class="spacer"></div>
 ${boards.tv||displayOnly(p.id)?'':ib('pane-minus',i,'Minus','Zoom out chart '+(i+1),'',16)+ib('pane-plus',i,'Plus','Zoom in chart '+(i+1),'',16)}
 ${ib('pane-open',i,'Maximize2','Open '+p.id+' in full chart','',16)}</div>
 ${!canEmbed(p.id)?accessPanel(p.id,true):boards.tv||displayOnly(p.id)?`<div class="chart-meta">${tvSymbol(byId[p.id])} · ${isUS(p.id)?'Delayed':'TradingView'}</div><div class="tv-container"><p>Opening TradingView…</p></div>`:`<div class="panequote"><button data-act="pane-feed" data-val="${i}" class="tag"></button><strong></strong><small></small></div><div class="mini-height"><canvas aria-label="${p.id} ${p.tf} candlesticks"></canvas></div>`}
 </section>`).join('')}</section>
 <p class="helper">${boards.tv?'TradingView charts may be delayed or unavailable by market.':'ChartZest and TradingView panels can have different providers. US stock charts are delayed. Layouts save on this device.'}</p>`
}
function setupGrid(){
 paneObserver=new ResizeObserver(refreshGrid);
 $$('.pane').forEach((node,i)=>{
  const {id,tf}=panes()[i],canvas=node.querySelector('canvas');
  if(!canEmbed(id))return;
  if(boards.tv||displayOnly(id)){loadTradingView(node.querySelector('.tv-container'),node.querySelector('p'),byId[id],tf,true);return}
  paneObserver.observe(canvas);
  canvas.onpointermove=canvas.onpointerdown=e=>{canvas.px=e.offsetX;drawPane(node,i)};
  canvas.onpointerleave=()=>{canvas.px=null;drawPane(node,i)}
 });refreshGrid()
}
function refreshGrid(){if(s.page==='multi'&&!boards.tv)$$('.pane').forEach(drawPane)}
function surface(cv){
 const w=cv.clientWidth,h=cv.clientHeight,scale=Math.min(3,devicePixelRatio||1);
 if(w<20||h<20)return;
 const c=cv.getContext('2d');
 cv.width=Math.round(w*scale);cv.height=Math.round(h*scale);c.scale(scale,scale);
 c.font='12px Inter,sans-serif';c.textBaseline='middle';
 const colors=getComputedStyle(cv),col=name=>colors.getPropertyValue('--'+name).trim();
 const line=(x,y,x2,y2,color,width=1)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke()};
 const label=(text,x,y,color=col('sub'),align='left')=>{c.fillStyle=color;c.textAlign=align;c.fillText(text,x,y)};
 return {w,h,c,col,label,line}
}
function drawPane(node,i){
 const cfg=boards.slots[i],{id,tf}=cfg,cv=node.querySelector('canvas'),ctx=cv&&surface(cv);if(!ctx)return;
 const {w,h,c,col,label,line}=ctx,m=byId[id],series=barsFor(id,tf);
 const source=node.querySelector('.tag'),stat=node.querySelector('strong'),ohlc=node.querySelector('small');
 source.innerText=feedStatus(id,tf);source.classList.toggle('fresh',connected(id)&&!!freshBook(record(id,tf)));
 if(!series.length){label(record(id,tf).failed?'Price history unavailable · Change source':'Requesting '+id+' candles…',w/2,h/2,col('sub'),'center');return}
 const right=w-79,base=h-26,count=Math.min(cfg.n||Math.max(32,Math.round(right/6)),series.length);
 cv.n=count;
 const values=series.slice(-count),avg=ema(series.map(b=>b.c),20).slice(-count);
 const hi=Math.max(...values.map(b=>b.h),...(boards.ma?avg:[])),lo=Math.min(...values.map(b=>b.l),...(boards.ma?avg:[])),step=(right-12)/count;
 const y=v=>14+(hi-v)/((hi-lo)||1)*(base*.80-16),x=j=>7+(j+.5)*step,vol=Math.max(1,...values.map(b=>b.v));
 const ticks=Math.max(2,Math.floor(h/64));
 for(let j=0;j<=ticks;j++){const v=hi-(hi-lo)*j/ticks;line(0,y(v),right,y(v),col('hair'));label(num(v,m.d),right+6,y(v))}
 const labels=Math.max(2,Math.floor(right/112));
 for(let j=0;j<labels;j++){
  const ind=Math.floor((count-1)*j/labels),d=stamp(values[ind].t,true);
  line(x(ind),4,x(ind),base,col('hair'));label(intervals[tf]<1440?d.slice(11,16):d.slice(0,10),x(ind),h-11)
 }
 const green=col('green'),red=col('coral'),width=Math.max(1,step*.72);
 values.forEach((b,j)=>{
  const color=b.c>=b.o?green:red;
  line(x(j),y(b.h),x(j),y(b.l),color);
  c.fillStyle=color;c.fillRect(x(j)-width/2,Math.min(y(b.c),y(b.o)),width,Math.max(1,Math.abs(y(b.c)-y(b.o))));
  c.globalAlpha=.32;c.fillRect(x(j)-width/2,base,width,-base*.13*b.v/vol);c.globalAlpha=1
 });
 if(boards.ma){const a=col('accent');for(let j=1;j<count;j++)line(x(j-1),y(avg[j-1]),x(j),y(avg[j]),a,1.35)}
 const b=last(values),color=b.c>=b.o?green:red;
 c.setLineDash([3,3]);line(0,y(b.c),right,y(b.c),color);c.setLineDash([]);
 c.fillStyle=b.c>=b.o?'#078969':'#d53650';c.fillRect(right,y(b.c)-10,78,20);label(num(b.c,m.d),right+39,y(b.c),'#fff','center');
 const index=cv.px==null?count-1:Math.max(0,Math.min(count-1,Math.floor((cv.px-7)/step))),p=values[index];
 if(cv.px!=null){c.setLineDash([4,3]);line(x(index),0,x(index),base,col('sub'));c.setLineDash([])}
 stat.className=p.c>=p.o?'up':'down';stat.textContent=num(p.c,m.d)+'  '+pct(100*(p.c/p.o-1));
 ohlc.textContent=(cv.px==null?'':stamp(p.t,true).slice(5,16)+'  ')+['o','h','l'].map(a=>a.toUpperCase()+' '+num(p[a],m.d)).join('  ')
}
function saveBoard(){put('boards',boards);render()}
function syncBoard(tf){for(const p of boards.slots)if(tfList(p.id).includes(tf))p.tf=tf}
document.addEventListener('change',e=>{
 const t=e.target;if(t.dataset.pane==null)return;
 const p=boards.slots[t.dataset.pane];p[t.dataset.attr]=t.value;
 if(t.dataset.attr==='tf'&&boards.sync&&!boards.tv)syncBoard(p.tf);
 saveBoard()
});
function boardAction(k,v){
 if(k==='board'){
  if(['ma','tv','sync'].includes(v))boards[v]=!boards[v];else boards.layout=v;
  if(boards.sync&&!boards.tv)syncBoard(boards.slots[0].tf);
  saveBoard();return true
 }
 const p=boards.slots[v];
 if(k==='pane-feed'){sourcePicker(p.id);return true}
 if(k==='pane-open'){openDeskChart(p.id,p.tf,boards.tv);return true}
 const canvas=$$('.pane')[v].querySelector('canvas');
 p.n=Math.min(Math.max(16,barsFor(p.id,p.tf).length),Math.max(16,Math.round((canvas.n||75)*(k==='pane-plus'?.72:1.36))));
 put('boards',boards);refreshGrid();return true
}
