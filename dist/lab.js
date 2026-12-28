'use strict';
let lab;
const strategies={EMA:'EMA crossover',SMA:'SMA crossover',RSI:'RSI reversal',MACD:'MACD crossover',Channel:'Channel breakout'};
const ruleText={
 EMA:'Buy when the fast exponential average crosses above the slow average. Sell on the opposite cross.',
 SMA:'Buy when the fast simple average crosses above the slow average. Sell on the opposite cross.',
 RSI:'Buy when RSI crosses up through the lower level. Sell when it crosses down through the upper level.',
 MACD:'Buy when MACD crosses above its signal line. Sell when it crosses below.',
 Channel:'Buy on a close above the previous channel high. Sell on a close below the previous channel low.'
};
function selectLab(id,tf){
 const outside=!hasHistory(id)?id:null;
 if(outside)id='BTCUSD';
 lab={outside,...defaultsLab,...get('labPrefs',{}),id,tf:tfList(id).includes(tf)?tf:tfList(id)[0],out:null};put('labSymbol',id)
}
function labPage(){
 const input=(k,name,min=2,max=300,step='1')=>`<label>${name}<input type="number" name="${k}" value="${lab[k]}" min="${min}" max="${max}" step="${step}" required></label>`;
 const a=lab.algo;
 if(!tfList(lab.id).includes(lab.tf))lab.tf=tfList(lab.id)[0];
 return `<div class="heading tradeheading"><h1>Strategy tester</h1><div class="row">${sourceButton()+btn('lab-chart','',icon('ChartCandlestick',16)+'Open chart','btn')}</div></div>
 <div class="trade-columns"><form class="card entry" id="test-form">
 <div class="row between"><h2>Parameters</h2>${btn('lab-reset','','Defaults','textbtn')}</div>
 ${lab.outside?`<p class="feed-explain">${lab.outside} has no ChartZest candle history. Select a supported market below.</p>`:''}
 <label>Market<select name="instrument">${symbolSelect(lab.id,false,hasHistory)}</select></label>
 <div class="row split"><label>Interval<select name="tf">${opts(tfList(lab.id),lab.tf)}</select></label>
 <label>Last bars<select name="depth">${opts([100,250,500,1000,5000],lab.depth,x=>x===5000?'All':x)}</select></label></div>
 <div id="lab-feed"></div>
 <label>Strategy<select name="algo">${opts(Object.keys(strategies),a,k=>strategies[k])}</select></label>
 <small>${ruleText[a]}</small>
 <div class="row split">${a==='RSI'||a==='Channel'?input('period','Period'):input('fast','Fast')+input('slow','Slow')}${a==='RSI'?input('lower','Lower',1,98)+input('upper','Upper',2,99):a==='MACD'?input('signal','Signal'):''}</div>
 <div class="row split">${input('capital','Capital · '+byId[lab.id].unit,1,1e10,'any')+input('size','Position (%)',.01,100,'any')}</div>
 <div class="row split">${input('fee','Fee (%)',0,5,'any')+input('slip','Slippage (%)',0,5,'any')}</div>
 <div class="row split">${input('stop','Stop loss (%)',0,99,'any')+input('take','Take profit (%)',0,1000,'any')}</div>
 <small>Set either exit to 0 to disable it.</small>
 <button type="submit" class="btn primary execute">${icon('Play',15)} Run backtest</button>
 <p class="form-error" id="lab-warning" aria-live="polite"></p>
 </form><div class="ledger">
 <div id="report">${lab.out?reportView():emptyReport()}</div>
 <details class="card notesbox"><summary>How results are calculated</summary>
 <p>Closed bars only. After warm-up, each signal executes at the next open. The first eligible open starts the buy-and-hold benchmark with 100% of capital. Strategy entries use the selected fraction of available cash. One fractional long position at a time.</p>
 <p>Slippage worsens buy and sell prices. Fees apply on both sides. Stop and target prices use the entry fill. Gaps fill at the open. If both levels are touched within a candle, the stop takes priority. Any final position closes at the last close.</p>
 <p>Drawdown uses closing equity and starting capital. Times identify bars by opening time. No taxes, interest, funding, dividends or liquidity constraints. Historical results cannot predict future returns.</p></details>
 </div></div>`
}
const emptyReport=()=>`<section class="card blank-report">${icon('ChartSpline',44)}<h2>Test a trading idea</h2><p>Choose a strategy and run a backtest to compare its equity curve with buying and holding.</p>${btn('lab-run','',icon('Play',16)+'Run backtest','btn primary')}</section>`;
const labBars=()=>barsFor(lab.id,lab.tf,true).slice(-lab.depth);
function updateLab(){
 if(!$('#lab-feed'))return;
 const rows=labBars(),missing=!rows.length;
 $('#lab-feed').innerHTML=`<div class="row between"><button type="button" class="tag" data-act="data">${feedStatus(lab.id,lab.tf)}</button> <small>${rows.length} closed bars</small></div>`;
 $$('#test-form [type=submit],[data-act=lab-run]').forEach(x=>x.disabled=missing);
 const el=$('#lab-warning');
 if(!el.dataset.error)el.innerText=missing?'Waiting for verified candles. Choose another supported market or retry later.':''
}
function resetResult(){
 if(lab.out){lab.out=null;paneObserver?.disconnect();$('#report').innerHTML=emptyReport()}
 $('#lab-warning').dataset.error='';updateLab()
}
const labTime=t=>stamp(t,true).slice(0,intervals[lab.tf]<1440?16:10);
function reportView(){
 const r=lab.out,m=byId[lab.id],win=r.trades.length?num(100*r.wins/r.trades.length,1)+'%':'—';
 return `<section class="card results">
 <div class="row between report-head"><div><h2>${m.id} · ${lab.tf} · ${strategies[lab.algo]}</h2>
 <small>${r.source} · ${r.count} bars · ${r.warm} warm-up</small></div>
 ${ib('lab-csv','','Download','Download backtest CSV')}</div>
 <div class="metrics test-metrics">${metric('Net return',pct(r.total),signClass(r.total))+metric('Net · '+m.unit,signed(r.net),signClass(r.net))+metric('Max drawdown',num(r.dd)+'%')+metric('Win rate',win)+metric('Trades',r.trades.length)}</div>
 <div class="curve-title"><span><i></i>Strategy <b>${num(r.cash)}</b></span><span><i></i>Buy & hold <b>${pct(r.benchmark)}</b></span></div>
 <div class="curve"><canvas id="equity" aria-label="Strategy equity and buy-and-hold benchmark"></canvas></div>
 <div class="range-text" id="curve-info"></div>
 </section>
 <section class="card trade-list"><h3>Trades <small>${tzName()} · ${m.unit}</small></h3>
 ${dataTable(['Entry bar','Exit bar','Entry','Exit','Reason','Net P&L','Return'],r.trades.slice().reverse().map(t=>[labTime(t.begin),labTime(t.end),num(t.entry,m.d),num(t.exit,m.d),t.reason,plSpan(t.net),pct(t.percent)]))||empty('History','No matching trades. Try more history or a different period.')}</section>`
}
function setupCurve(){
 const cv=$('#equity');if(!cv)return;
 paneObserver?.disconnect();paneObserver=new ResizeObserver(()=>paintEquity());paneObserver.observe(cv);
 cv.onpointermove=cv.onpointerdown=e=>paintEquity(e.offsetX);
 cv.onpointerleave=()=>paintEquity();paintEquity()
}
function paintEquity(hit){
 const cv=$('#equity');if(!cv||!lab.out)return;
 const g=surface(cv);if(!g)return;
 const {w,h,c,col,line,label}=g,rows=lab.out.curve;
 const values=[lab.capital,...rows.flatMap(a=>[a.value,a.hold])],max=Math.max(...values),min=Math.min(...values),right=w-85;
 const x=i=>10+(right-12)*i/Math.max(1,rows.length-1),y=z=>15+(max-z)/(max-min||1)*(h-45);
 for(let j=0;j<=4;j++){
  const v=max-(max-min)*j/4;
  line(0,y(v),right,y(v),col('hair'));label(num(v),right+4,y(v))
 }
 const n=w>675?5:2;
 for(let j=0;j<n;j++){
  const i=Math.floor((rows.length-1)*j/n);
  label(labTime(rows[i].t).slice(5),x(i),h-9)
 }
 for(const [k,color] of [['hold',col('muted')],['value',col('accent')]]){
  c.beginPath();rows.forEach((b,i)=>c.lineTo(x(i),y(b[k])));
  c.strokeStyle=color;c.lineWidth=k==='value'?2:1.4;c.stroke();
  if(k==='value'){c.lineTo(x(rows.length-1),h-24);c.lineTo(10,h-24);c.closePath();c.globalAlpha=.08;c.fillStyle=color;c.fill();c.globalAlpha=1}
 }
 const info=$('#curve-info');
 if(hit!=null){
  const i=Math.min(rows.length-1,Math.max(0,Math.round((hit-10)/(right-12)*(rows.length-1)))),p=rows[i];
  c.setLineDash([3,3]);line(x(i),0,x(i),h-24,col('sub'));
  c.beginPath();c.arc(x(i),y(p.value),4,0,Math.PI*2);c.fillStyle=col('accent');c.fill();
  info.textContent=labTime(p.t)+' · Strategy '+num(p.value)+' · Hold '+num(p.hold)
 }else info.textContent=labTime(rows[0].t)+' – '+labTime(last(rows).t)+' · '+tzName()+' · '+byId[lab.id].unit
}
function labAction(k){
 switch(k){
 case 'lab-run':$('#test-form').requestSubmit();break;
 case 'lab-reset':Object.assign(lab,defaultsLab,{out:null});render();break;
 case 'lab-chart':openDeskChart(lab.id,lab.tf);break;
 case 'lab-csv':{
  const r=lab.out,keys=Object.keys(defaultsLab);
  csvFile('test-'+lab.id+'-'+lab.tf,[['Symbol','Interval','Source','Currency','Bars',...keys],[lab.id,lab.tf,r.source,byId[lab.id].unit,r.count,...keys.map(k=>lab[k])],['Net','Return %','Benchmark %','Drawdown %','Trades'],[r.net,r.total,r.benchmark,r.dd,r.trades.length],[],['Entry bar UTC','Exit bar UTC','Entry','Exit','Quantity','Reason','Net','Return %','Fees'],...r.trades.map(t=>[new Date(t.begin).toISOString(),new Date(t.end).toISOString(),t.entry,t.exit,t.qty,t.reason,t.net,t.percent,t.fees]),[],['Bar UTC','Strategy','Hold'],...r.curve.map(t=>[new Date(t.t).toISOString(),t.value,t.hold])]);break
 }
 default:return false
 }
 return true
}
document.addEventListener('input',e=>{
 const t=e.target;if(t.form?.getAttribute("id")!=='test-form'||t.type!=='number')return;
 lab[t.name]=t.value===''?'':+t.value;resetResult()
});
document.addEventListener('change',e=>{
 const t=e.target;if(t.form?.getAttribute("id")!=='test-form'||t.tagName!=='SELECT')return;
 lab[t.name==='instrument'?'id':t.name]=t.name==='depth'?+t.value:t.value;lab.out=null;
 if(t.name==='instrument'){lab.outside=null;put('labSymbol',lab.id)}
 render()
});
document.addEventListener('submit',e=>{
 if(e.target.getAttribute("id")!=='test-form')return;
 e.preventDefault();resetResult();
 try{
  const rows=labBars(),result=runSimulation(rows,lab);
  lab.out={...result,count:rows.length,source:feedStatus(lab.id,lab.tf)};
  put('labPrefs',Object.fromEntries(Object.keys(defaultsLab).map(k=>[k,lab[k]])));
  $('#report').innerHTML=reportView();setupCurve();
  if(innerWidth<=850)$('#report').scrollIntoView({behavior:'smooth',block:'start'})
 }catch(error){const el=$('#lab-warning');el.dataset.error='yes';el.textContent=error.message}
});
