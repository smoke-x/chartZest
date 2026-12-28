'use strict';
// ChartZest uses only identified public sources. Widget prices stay inside the provider widget.
const pairs={BTCUSD:'XBTUSD',ETHUSD:'ETHUSD',SOLUSD:'SOLUSD',XRPUSD:'XRPUSD',ADAUSD:'ADAUSD',DOGEUSD:'XDGUSD',BNBUSD:'BNBUSD',EURUSD:'EURUSD',GBPUSD:'GBPUSD',USDJPY:'USDJPY',AUDUSD:'AUDUSD',USDCHF:'USDCHF',USDCAD:'USDCAD',EURGBP:'EURGBP',EURJPY:'EURJPY',EURCHF:'EURCHF',EURAUD:'EURAUD',EURCAD:'EURCAD',AUDJPY:'AUDJPY'};
const metals={XAUUSD:'XAU',XAGUSD:'XAG',XPTUSD:'XPT',XPDUSD:'XPD',HGUSD:'HG'};
const ticker={},books={},pending={},errors={},api='https://api.kraken.com/0/public/';
const stamp=(t,full=false)=>new Date(t+s.tz*3600000).toISOString().slice(full?0:11,19).replace('T',' ');
const fresh=t=>!!(navigator.onLine&&t&&t<=Date.now()+5000&&Date.now()-t<65000);
const feedSource=id=>s.remote[id]?.m.minute?'snapshot':s.remote[id]?'daily':pairs[id]?'kraken':metals[id]?'metal':id==='USDPKR'?'reference':byId[id]?.group==='PSX'?'psx':'widget';
const sourceName=k=>({kraken:'Kraken',metal:'Gold API',snapshot:'Kraken snapshot',daily:'CoinLore daily',reference:'Daily reference',widget:'TradingView',psx:'PSX portal'}[k]);
const connected=id=>feedSource(id)==='kraken';
const hasHistory=id=>!!pairs[id];
const displayOnly=id=>!hasHistory(id);
const isUS=id=>['Stocks','Funds'].includes(byId[id]?.group);
const psxURL=id=>'https://dps.psx.com.pk/'+(id==='KSE100'?'':'company/'+id);
const canEmbed=id=>!['psx','reference'].includes(feedSource(id));
const hasDelta=m=>!m.empty&&Number.isFinite(m.change);
function marketSource(m){
 if(m.id==='USDPKR')return m.empty?(errors[m.id]?'Unavailable':'Daily rate'):'Daily · '+m.asOf;
 if(m.external)return m.group==='PSX'?'PSX portal':isUS(m.id)?'Delayed chart':'TradingView';
 if(m.empty)return errors[m.id]||!navigator.onLine?'Unavailable':'Connecting';
 if(m.stale)return 'Stale';
 return m.live?'Kraken':m.metal?'Gold API':m.minute?'Snapshot':'Daily'
}
function record(id,tf){
 const k=[10080,1440,240,60,30,15,5,1].find(x=>!(intervals[tf]%x));
 return books[id+k]??={id,k,raw:[],sets:{},next:0}
}
const freshBook=f=>fresh(f.at)&&!f.failed&&last(f.raw)?.t+f.k*60000+60000>Date.now();
function feedStatus(id,tf){
 if(!connected(id))return sourceName(feedSource(id));
 const f=record(id,tf);
 return !f.raw.length?(f.failed||!navigator.onLine?'Unavailable':'Connecting…'):freshBook(f)?'Kraken · Live':'Kraken · Stale'
}
function resample(a,k,n){
 if(k===n)return a;
 const span=n*60000,out=[];
 for(const b of a){
  const t=Math.floor(b.t/span)*span,p=last(out);
  if(!p||p.t!==t){if(t===b.t)out.push({...b})}
  else{p.c=b.c;p.h=Math.max(p.h,b.h);p.l=Math.min(p.l,b.l);p.v+=b.v}
 }
 return out
}
function barsFor(id,tf,closed=false,kind=feedSource(id)){
 if(!hasHistory(id)||!intervals[tf])return [];
 if(kind==='kraken'){
  const f=record(id,tf),a=f.sets[tf]??=resample(f.raw,f.k,intervals[tf]);
  return closed?a.slice(0,-1):a
 }
 const f=s.remote[id];if(!f)return [];
 if(kind==='daily')return closed?f.data.filter(b=>b.t+86400000<=Date.now()):f.data;
 if(kind==='snapshot')return f.sets[tf]??=aggregateMinutes(f.data,intervals[tf]);
 return []
}
function chartQuote(id){
 if(s.remote[id])return s.remote[id].m;
 const kind=feedSource(id),q=ticker[id],price=q?.price,prev=q?.open;
 const empty=!positive(price),external=kind==='widget'||kind==='psx';
 return {...byId[id],price,prev,change:!empty&&positive(prev)?100*(price/prev-1):null,online:true,
  live:kind==='kraken',metal:kind==='metal',external,empty,at:q?.at,asOf:q?.asOf,
  stale:!empty&&kind!=='reference'&&!fresh(q.at),history:q?.history||[]}
}
function saveQuote(id,price,open,at=Date.now(),via='REST'){
 if(!(Object.hasOwn(pairs,id)||Object.hasOwn(metals,id))||!positive(price)||!positive(at)||at>Date.now()+5000)return;
 const old=ticker[id];if(old&&old.at>at)return;
 const history=old?.history.slice()||[];
 if(!old||old.price!==price||at-old.at>4500)history.push(price);
 ticker[id]={price,at,open:positive(+open)?+open:old?.open,history:history.slice(-55),via};delete errors[id]
}
async function publicData(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(11000),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
 if(!r.ok)throw Error('Feed unavailable');
 return r.json()
}
const validBar=b=>Object.values(b).every(Number.isFinite)&&b.l>0&&b.h>=Math.max(b.o,b.c)&&b.l<=Math.min(b.o,b.c)&&b.v>=0&&b.t<=Date.now()+5000;
function cleanBars(raw,k){
 const a=raw.map(([t,o,h,l,c,avg,v])=>({t:+t*1000,o:+o,h:+h,l:+l,c:+c,v:+v}));
 if(a.length<10||!a.every((b,i)=>validBar(b)&&(!i||b.t-a[i-1].t===k*60000)))throw Error('Incomplete candles');
 return a
}
function activeBooks(){
 const wants=[];
 const want=(id,tf,force=false)=>{if((connected(id)||force&&pairs[id])&&intervals[tf])wants.push(record(id,tf))};
 if(!s.tv&&['charts','overview'].includes(s.page)){want(s.id,s.tf);if(s.compare&&!s.playback)want(s.compare,s.tf)}
 if(s.page==='multi'&&!boards.tv)panes().forEach(p=>want(p.id,p.tf));
 if(s.page==='paper'&&ticket.kind==='kraken')want(ticket.id,'1m',true);
 if(s.page==='backtest')want(lab.id,lab.tf);
 return [...new Set(wants)]
}
let polling=false,krakenNext=0,queuedPaint,metalBusy=false,referenceNext=0;
const groups=[Object.keys(pairs).slice(0,10),Object.keys(pairs).slice(10)].map(ids=>({ids,next:0}));
function schedulePaint(){
 if(queuedPaint||document.hidden)return;
 queuedPaint=setTimeout(()=>{queuedPaint=0;refreshQuotes()},550)
}
async function pullBook(f){
 const started=Date.now();
 try{
  const v=await publicData(api+'OHLC?pair='+pairs[f.id]+'&interval='+f.k);
  const a=cleanBars(Object.values(v.result).find(Array.isArray),f.k);
  const recent=last(f.raw);
  // A slower history response must never overwrite a newer streamed candle.
  if(recent&&(f.streamAt>started||recent.t>last(a).t||recent.t===last(a).t&&recent.v>last(a).v)){
   if(recent.t>last(a).t+f.k*60000)throw Error('Older history');
   if(recent.t===last(a).t&&recent.v>=last(a).v)a[a.length-1]=recent;
   if(recent.t>last(a).t&&recent.t-last(a).t===f.k*60000)a.push(recent)
  }
  Object.assign(f,{raw:a,sets:{},at:Date.now(),failed:false,next:Date.now()+18000});
  const start=Math.floor(Date.now()/86400000)*86400000;
  if(f.k===1&&freshBook(f)&&!ticker[f.id]&&last(a).t===Math.floor(started/60000)*60000)saveQuote(f.id,last(a).c,a.find(z=>z.t===start)?.o,started);
 }catch{f.failed=true;f.next=Date.now()+20000;if(!ticker[f.id])errors[f.id]=true}
}
function readTickers(result,at){
 for(const [key,b] of Object.entries(result)){
  const id=(key.length===8?key.slice(1,4)+key.slice(5):key).replace(/^XBT/,'BTC').replace(/^XDG/,'DOGE');
  if(!pairs[id]||!positive(+b.c?.[0]))continue;
  if(ticker[id]?.at>at){if(positive(+b.o))ticker[id].open=+b.o}
  else saveQuote(id,+b.c[0],+b.o,at)
 }
}
async function pollMarkets(){
 if(document.hidden||!navigator.onLine)return;
 syncStream();
 const now=Date.now();if(polling||now<krakenNext)return;
 const f=activeBooks().find(x=>now>=x.next),g=groups.find(x=>now>=x.next);
 if(!f&&!g)return;
 polling=true;krakenNext=now+1550;
 try{
  if(f)await pullBook(f);
  else{
   g.next=now+24000;
   const v=await publicData(api+'Ticker?pair='+g.ids.map(id=>pairs[id]).join(','));
   if(!v.result)throw Error('Quote service unavailable');
   readTickers(v.result,now);
   for(const id of g.ids)if(!ticker[id])errors[id]=true
  }
 }catch{if(g)for(const id of g.ids)if(!ticker[id])errors[id]=true}
 finally{polling=false}
 schedulePaint()
}
function metalNeeds(){
 const ids=new Set();
 if(s.page==='paper')ids.add(ticket.id);
 if(['charts','overview'].includes(s.page))ids.add(s.id);
 if(s.page==='multi')for(const p of panes())ids.add(p.id);
 if(['charts','overview','watchlist'].includes(s.page))for(const id of s.watch)ids.add(id);
 if(s.page==='overview')for(const id of s.pins)ids.add(id);
 if(dialog.open||s.page==='screener')for(const id of Object.keys(metals))ids.add(id);
 for(const a of Object.values(accounts))for(const o of [...a.orders,...Object.values(a.positions)])ids.add(o.id);
 return [...ids].filter(id=>metals[id])
}
async function pollMetals(){
 if(document.hidden||!navigator.onLine||metalBusy)return;
 const now=Date.now(),id=metalNeeds().find(i=>now>=(pending[i]||0));if(!id)return;
 metalBusy=true;pending[id]=now+(id===(s.page==='paper'?ticket.id:s.id)?12000:28000);
 try{
  const q=await publicData('https://api.gold-api.com/price/'+metals[id]),at=Date.parse(q.updatedAt);
  if(q.symbol!==metals[id]||!positive(+q.price)||!isFinite(at)||at>now+15000)throw Error();
  saveQuote(id,+q.price,null,at,'Gold API')
 }catch{errors[id]=true;pending[id]=Date.now()+45000}
 finally{metalBusy=false}
 schedulePaint()
}
function acceptReference(rows){
 const a=rows.filter(x=>x.base==='USD'&&x.quote==='PKR'&&positive(x.rate)&&/^\d{4}-\d\d-\d\d$/.test(x.date)&&Date.parse(x.date)<=Date.now()).sort((a,b)=>a.date.localeCompare(b.date));
 if(!a.length)throw Error('Daily rates unavailable');
 const z=last(a);
 ticker.USDPKR={price:z.rate,open:a.at(-2)?.rate,asOf:z.date,from:a[0].date,at:Date.parse(z.date),history:a.map(x=>x.rate),via:'Frankfurter'};
 delete errors.USDPKR
}
async function pollReference(){
 if(document.hidden||!navigator.onLine||Date.now()<referenceNext)return;
 referenceNext=Date.now()+3600000;
 const from=new Date(Date.now()-120*86400000).toISOString().slice(0,10);
 try{acceptReference(await publicData('https://api.frankfurter.dev/v2/rates?base=USD&quotes=PKR&from='+from))}
 catch{errors.USDPKR=true;referenceNext=Date.now()+120000}
 schedulePaint()
}

// Kraken WebSocket v2. REST supplies complete history, repairs gaps and continues if streaming is unavailable.
let socket=null,reconnectAt=0,lastPacket=0,streamRetries=0,subscriptions=new Map();
const wsName=id=>id.slice(0,-3)+'/'+id.slice(-3);
function streamBar(x){
 const id=x.symbol?.replace('/',''),k=+x.interval,f=books[id+k];
 if(!pairs[id]||!f||!f.raw.length||!subscriptions.has(id+k))return false;
 const b={t:Date.parse(x.interval_begin),o:+x.open,h:+x.high,l:+x.low,c:+x.close,v:+x.volume};
 if(!validBar(b))return false;
 const prev=last(f.raw),diff=b.t-prev.t;
 if(diff<0)return false;
 if(diff>k*60000){f.next=0;f.failed=true;return false}
 if(diff!==0&&diff!==k*60000)return false;
 if(!diff&&b.v<prev.v)return false;
 // Renderers compare array identities. Never mutate a chart already in replay.
 f.raw=diff?[...f.raw,b].slice(-720):[...f.raw.slice(0,-1),b];
 f.sets={};f.failed=false;f.at=f.streamAt=Date.now();
 if(!ticker[id]&&freshBook(f)&&k===1&&b.t===Math.floor(Date.now()/60000)*60000)saveQuote(id,b.c,null,Date.now(),'Stream');
 return true
}
function acceptStream(packet){
 if(!Array.isArray(packet.data))return;
 let dirty=false;
 for(const x of packet.data){
  if(packet.channel==='ticker'){
   const id=x.symbol?.replace('/',''),time=Date.parse(x.timestamp);
   if(!pairs[id]||!positive(x.last)||!fresh(time))continue;
   saveQuote(id,x.last,ticker[id]?.open,time,'Stream');dirty=true
  }else if(packet.channel==='ohlc'&&streamBar(x))dirty=true
 }
 if(dirty)schedulePaint()
}
function liveRequest(method,channel,symbol,interval){
 if(socket?.readyState!==1)return;
 const params={channel,symbol,interval};if(method==='subscribe')params.snapshot=true;
 socket.send(JSON.stringify({method,params}))
}
function syncStream(){
 if(document.hidden||!navigator.onLine||typeof WebSocket==='undefined')return;
 if(socket?.readyState===1){
  if(Date.now()-lastPacket>45000){socket.close();return}
  const desired=new Map(activeBooks().map(f=>[f.id+f.k,f]));
  for(const [key,f] of subscriptions)if(!desired.has(key))liveRequest('unsubscribe','ohlc',[wsName(f.id)],f.k);
  for(const [key,f] of desired)if(!subscriptions.has(key))liveRequest('subscribe','ohlc',[wsName(f.id)],f.k);
  subscriptions=desired;return
 }
 if(socket||Date.now()<reconnectAt)return;
 try{
  const ws=socket=new WebSocket('wss://ws.kraken.com/v2');
  ws.onopen=()=>{if(socket!==ws)return;lastPacket=Date.now();liveRequest('subscribe','ticker',Object.keys(pairs).map(wsName));syncStream()};
  ws.onmessage=e=>{if(socket!==ws)return;lastPacket=Date.now();streamRetries=0;try{acceptStream(JSON.parse(e.data))}catch{}};
  ws.onclose=()=>{if(socket!==ws)return;subscriptions.clear();socket=null;reconnectAt=Date.now()+Math.min(120000,10000*2**streamRetries++)};
  ws.onerror=()=>ws.close()
 }catch{socket=null;reconnectAt=Date.now()+120000}
}
function beginFeeds(){
 setInterval(pollMarkets,1650);setInterval(pollMetals,2400);setInterval(pollReference,60000);setInterval(refreshQuotes,12000);
 const wake=()=>{if(!document.hidden){refreshQuotes();pollMarkets();pollReference();pollMetals()}else socket?.close()};
 document.addEventListener('visibilitychange',wake);
 window.addEventListener('online',wake);window.addEventListener('offline',refreshQuotes);
 window.addEventListener('pagehide',()=>socket?.close());
 pollReference();pollMetals()
}

function initChart(){
 const a=actualBars();
 if(!a.length){
  if(!$('#market-wait'))$('.work-graph').insertAdjacentHTML('beforeend','<div id="market-wait"></div>');
  const retry=record(s.id,s.tf).failed||!navigator.onLine;
  $('#market-wait').innerHTML=`<div class="waiting">${icon('ChartCandlestick',38)}<b>${retry?'Waiting to reconnect':'Loading '+s.id+' · '+s.tf}</b><div class="row">${btn('retry','','Retry','btn')+btn('data','','Market data','btn')+btn('tv-symbol',s.id,'TradingView','btn')}</div></div>`;return
 }
 $('#market-wait')?.remove();
 plot=new Chart($('#chart'),current(),a);
 plot.el.setAttribute('aria-label',titleFor(current())+' '+s.tf+' '+s.type+' · '+feedStatus(s.id,s.tf));
 refreshLayers();updateClock();if(s.playback)playTo(s.playback.pos)
}
function refreshQuotes(){
 if(document.hidden)return;
 syncOrders();
 for(const el of $$('[data-spot]'))el.innerHTML=spotPrice(el.dataset.spot);
 for(const el of $$('[data-reference]'))el.innerHTML=referencePanel(el.dataset.reference);
 if(s.page==='paper')return updatePaper();
 if(s.page==='backtest')return updateLab();
 if(s.page==='multi')return refreshGrid();
 if(s.tv)return;
 const chip=$('.source-chip');
 if(chip&&connected(s.id)&&!s.playback){
  const f=record(s.id,s.tf),a=barsFor(s.id,s.tf);
  chip.textContent=feedStatus(s.id,s.tf);chip.classList.toggle('actual',!!freshBook(f));
  chip.title=f.at?'Checked '+stamp(f.at,true)+' '+tzName():'Market data';
  if(plot)plot.el.setAttribute('aria-label',titleFor(current())+' '+s.tf+' '+s.type+' · '+feedStatus(s.id,s.tf));
  if(!plot)initChart();
  else if(a!==plot.book&&a.length&&!plot.drag&&!plot.first){
   const old=plot.book,span=intervals[s.tf]*60000,shift=Math.round((a[0].t-old[0].t)/span);
   if(shift)for(const d of [...plot.ink,...plot.future])for(const q of [d.a,d.b,...(d.pts||[])])if(q)q.i-=shift;
   if(s.offset>0)s.offset+=Math.round((last(a).t-last(old).t)/span);
   const hover=plot.hover;plot.book=a;plot.m=current();plot.setBars(a.length);
   if(hover&&a[hover.i])plot.hover=hover;
   $('#ohlc').dataset.key='';plot.paint();refreshLayers()
  }else if(s.compare&&plot&&!plot.drag)plot.paint()
 }
 if($('.tickers'))updatePrices($('.tickers'),tickerRows());
 if($('.symbol-detail'))updatePrices($('.symbol-detail'),detailMarkup(current()),true);
 if($('.markets')){
  updatePrices($('.markets'),cards(),true);
  updatePrices($('.workbench .watch'),watchCard(),true);updatePrices($('.leaders'),leaders())
 }
 if($('#instrument-table'))updatePrices($('#instrument-table'),instrumentTable())
}

// Preserve keyboard focus, horizontal scroll and in-progress clicks during ticks.
function updatePrices(node,html,outer=false){
 if(!node||(node.lastMarkup===html&&node.lastContent===node.firstChild)||node.matches(':active'))return;
 const active=node.contains(document.activeElement)?document.activeElement:null;
 const left=node.scrollLeft,top=node.scrollTop;
 if(outer){
  const v=document.createElement('template');v.innerHTML=html;
  const part=v.content.firstElementChild;
  node.replaceChildren(...part.childNodes)
 }else node.innerHTML=html;
 node.lastMarkup=html;node.lastContent=node.firstChild;
 if(active?.dataset.act){
  const next=[...node.querySelectorAll('[data-act]')].find(n=>n.dataset.act===active.dataset.act&&n.dataset.val===active.dataset.val);
  next?.focus({preventScroll:true})
 }
 if(left)node.scrollLeft=left;
 if(top)node.scrollTop=top
}
const marketAction=id=>feedSource(id)==='psx'?'PSX portal':id==='USDPKR'?'Daily rate':isUS(id)?'Delayed chart':'View chart';
const deltaText=m=>hasDelta(m)?pct(m.change):'—';
const priceCell=m=>m.external?`<span class="price-link">${marketAction(m.id)}</span>`:price(m);
function detailMarkup(m){
 const kind=feedSource(m.id),desc=kind==='reference'?'Frankfurter · Daily reference':m.external?coverageLine(m.id):m.live?'Kraken · UTC day open':sourceName(kind);
 const when=m.at&&!m.external&&m.id!=='USDPKR'?`<small>${m.stale?'Stale · ':''}${ticker[m.id]?.via==='Stream'?'Streamed':m.metal?'Reported':'Checked'} ${stamp(m.at,true)} ${tzName()}</small>`:'';
 const paper=validPaper(m.id)?btn('paper','',icon('Wallet',15)+'Paper trade','btn'):'';
 const analysis=hasHistory(m.id)?btn('backtest','',icon('History',15)+'Backtest','btn'):btn('data','','Data sources','btn');
 return `<div class="symbol-detail"><div class="detail-title">${badge(m,30)}<div><strong>${labelFor(m)}</strong><small>${titleFor(m)}</small></div>${starButton(m)}</div>
 ${m.external?'':`<div class="detail-last">${price(m)} <small>${m.unit}</small></div>`}
 ${hasDelta(m)?`<div class="delta ${changeClass(m)}">${signed(m.price-m.prev,m.d)} (${pct(m.change)})</div>`:''}
 <div class="detail-meta">${desc}${when}</div><div class="quick-links">${paper+analysis}</div></div>`
}
function tickerRows(){
 return s.watch.map(id=>{const m=quote(id);
 return btn('choose',id,`<strong>${badge(m,20)}${labelFor(m)}</strong>${m.stale?`<span class="ticker-external stale-mark">Stale · ${price(m)}</span>`:m.external?`<span class="ticker-external">${marketAction(id)} ${icon('ChartCandlestick',15)}</span>`:`<span>${price(m)}</span><span class="${changeClass(m)}">${hasDelta(m)?signed(m.price-m.prev,m.d):'—'}</span><span class="${changeClass(m)}">${deltaText(m)}</span>`}`,'ticker '+(s.id===id?'focus ':'')+(!m.empty&&!m.stale&&(m.live||m.metal)?'real-symbol':m.stale?'stale-symbol':''),m.name+' · '+marketSource(m))}).join('')||empty('Plus','Add symbols to your watchlist.')
}
function spotPrice(id){
 const m=quote(id);
 return `<b>${m.empty?'—':price(m)+' USD'}</b><small>${m.empty?marketSource(m):(m.stale?'Stale · ':'')+stamp(m.at,true)+' '+tzName()}</small>`
}
function spotPanel(){
 return Object.keys(metals).map(id=>`<div class="spot-row">${btn('result',id,badge(byId[id],21)+byId[id].name,'row')}<span class="spot-update" data-spot="${id}">${spotPrice(id)}</span></div>`).join('')
}
function sourcePicker(pick){
 const id=pick||(s.page==='backtest'?lab.id:s.page==='paper'?ticket.id:s.id),kind=feedSource(id);
 modal('Market data',`<div class="padded sources-body">
 <div class="feed-row"><div class="row">${badge(byId[id],26)}<strong>${id}</strong></div>
 ${canEmbed(id)?btn('tv-symbol',id,'TradingView chart','btn'):id==='USDPKR'?btn('result',id,'Daily rates','btn'):psxLink(id)}</div>
 <p>${coverageLine(id)}</p>
 ${s.remote[id]?btn('follow',id,'Restore Kraken feed','btn primary'):''}
 <h3>Metals · Gold API</h3><p>Latest USD quotes with source times. The TradingView chart has its own provider and can differ from these prices. Spot quotes are used for paper trades only while fresh.</p>
 <div id="feed-spot">${spotPanel()}</div>
 <h3>Forex · Kraken</h3><div class="market-picks">${pairButtons('Forex')}</div>
 <p>${btn('result','USDPKR','USD/PKR · Daily reference','textbtn')}</p>
 <h3>Crypto · Kraken</h3><div class="market-picks">${pairButtons('Crypto')}</div>
 <p>Kraken updates arrive by stream where available. ChartZest also checks candles about every 18 seconds. Changes use the UTC open. The last candle is forming. A checked time marks the latest request for the last traded price. A streamed time comes from the exchange.</p>
 <h3>Other markets</h3>
 <p>US stock and ETF charts use delayed TradingView data. Other widget symbols depend on provider coverage. For PSX, open the exchange portal. ChartZest does not receive PSX quotes.</p>
 <div class="market-picks">${['WTI','BRENT','NATGAS','AAPL','SPY','KSE100'].map(k=>btn('result',k,k,'btn')).join('')}</div>
 <details><summary>Historical crypto snapshots</summary>
 <p>Load completed Kraken minutes or CoinLore daily candles. These replace the selected chart for this session. They never supply paper fills.</p>
 ${['BTCUSD','ETHUSD','SOLUSD'].map(k=>`<div class="feed-row"><b>${k}</b><div class="row">${btn('minutes',k,'Minutes','btn')+btn('load',k,'Daily','btn')}</div></div>`).join('')}<div id="feed-status"></div></details>
 <div class="info">Only ChartZest candle feeds support native alerts and backtests. TradingView data stays inside its widget. Unavailable data is left blank.</div></div>`,'sources')
}
function pairButtons(group){
 return Object.keys(pairs).filter(id=>byId[id].group===group).map(k=>btn('follow-pick',k,badge(byId[k],18)+labelFor(byId[k]),'btn')).join('')
}
function restoreFeed(id){
 stopPlay();delete s.remote[id];
 if(s.id===id){s.compare=null;s.offset=0;s.bars=0;s.range=''}
 if(lab.id===id)lab.out=null;
 closeModal()
}
