'use strict';
const pages={overview:['Overview','LayoutGrid'],charts:['Charts','ChartCandlestick'],screener:['Screener','ListFilter'],watchlist:['Watchlist','Star'],paper:['Paper trading','Wallet'],backtest:['Backtest','History'],multi:['Multi-chart','Grid2x2']};
const chartTypes={Candles:'ChartCandlestick',Line:'ChartLine',Area:'ChartArea'};
const defaultPins=['XAUUSD','EURUSD','BTCUSD','XAGUSD','GBPUSD'];
const defaultWatch=['XAUUSD','XAGUSD','EURUSD','GBPUSD','BTCUSD','ETHUSD','USDPKR','AAPL','NVDA','KSE100'];
const linkedSymbol=()=>location.hash.startsWith('#charts/')&&Object.hasOwn(byId,location.hash.slice(8))?location.hash.slice(8):null;
const selectPage=()=>Object.keys(pages).includes(location.hash.slice(1))?location.hash.slice(1):'charts';
const s={page:selectPage(),id:linkedSymbol()||get('id','EURUSD'),pins:get('pins',defaultPins),watch:get('watch',defaultWatch),tf:get('tf','5m'),type:get('type','Candles'),ind:get('ind',['VOL','EMA']),alerts:get('alerts',[]).filter(a=>a.feed&&pairs[a.id]),compare:null,range:'',bars:0,offset:0,expanded:false,hideWatch:false,group:'All',filter:'',sort:'',direction:1,mode:'Gainers',remote:{}};
if(!byId[s.id])s.id='BTCUSD';
const isDark=()=>document.documentElement.dataset.theme==='dark';
const quote=chartQuote,current=()=>quote(s.id),watched=id=>s.watch.includes(id);
const changeClass=m=>!hasDelta(m)?'unpriced':m.change>=0?'up':'down';
const changeBadge=m=>`<span class="chg ${changeClass(m)}">${deltaText(m)}</span>`;
const labelFor=m=>m.id==='KSE100'?'KSE 100':m.group==='Forex'?marketTitle(m):m.id;
const price=m=>m.empty?"—":num(m.price,m.d)+(m.group==='Bonds'?'%':'');
const btn=(key,val,content,cls='',hint='')=>`<button type="button" class="${cls}" data-act="${key}" data-val="${val??''}" ${hint?`title="${escapeText(hint)}" aria-label="${escapeText(hint)}"`:''}>${content}</button>`;
const ib=(key,val,ic,hint,cls='',size=18)=>btn(key,val,icon(ic,size),'ib '+cls,hint);
const starButton=(m,extra='')=>ib('star',m.id,'Star',(watched(m.id)?'Remove from':'Add to')+' watchlist · '+m.id,(watched(m.id)?'star filled':'star')+' '+extra,19);
const sourceButton=()=>btn('data','',icon('Database',15)+'Market data','data-btn','Data sources');
const empty=(ic,txt)=>`<div class="empty">${icon(ic,28)}<p>${txt}</p></div>`;
const dialog=$('#dialog'),main=$('#main'),floating=$('#floating');
let plot,toastTimer,modalState=null,menuButton;
function toast(msg){
 clearTimeout(toastTimer);const el=$('#toast');el.innerText=msg;el.classList.add('show');toastTimer=setTimeout(()=>el.classList.remove('show'),2600);
}
function header(){
 const nav=Object.entries(pages).filter(([id])=>id!=="multi").map(([id,[name,ic]])=>`<a href="#${id}" class="navlink ${s.page===id?'selected':''}" ${s.page===id?'aria-current="page"':''}>${icon(ic,19)}${name}</a>`).join('');
 $('#header').innerHTML=`<div class="head wrap">
 <a href="#overview" class="wordmark" aria-label="ChartZest overview"><img src="assets/zest.svg" width="34" height="34" alt="">ChartZest</a>
 <nav aria-label="Main navigation">${nav}</nav>
 <div class="headright">
 ${s.page==='charts'&&!s.tv?sourceButton():''}
 ${btn('nav',s.page==='multi'?'charts':'multi',icon(s.page==='multi'?'ChartCandlestick':'Grid2x2',18)+'<span>'+(s.page==='multi'?'Single':'Multi-chart')+'</span>','grid-toggle btn',s.page==='multi'?'Single chart':'Multi-chart layout')}
 ${btn('search','pick',icon('Search',18)+'<span>Search markets</span><kbd>/</kbd>','global-search','Search markets')}
 ${ib('theme','',isDark()?'Sun':'Moon',isDark()?'Use light theme':'Use dark theme','theme',20)}
 ${btn('alerts','',icon('Bell',20)+(s.alerts.some(a=>a.on)?'<i class="notice"></i>':''),'ib bell','Price alerts')}
 ${btn('profile','','MA','avatar','My workspace')}
 </div></div>`;
 $('#mobile').innerHTML=nav.replace('Paper trading','Paper').replace('Screener','Screen').replace('Watchlist','List');
}
function cards(){
 return `<section class="markets" aria-label="Pinned markets">${s.pins.map(id=>{
 const m=quote(id);
 return btn('choose',id,`<span class="card-name">${badge(m,26)}<strong>${marketTitle(m)}</strong><small>${marketSource(m)}</small></span>
 <span class="card-info"><b>${priceCell(m)}</b><span class="${changeClass(m)} delta">${m.metal&&m.at?stamp(m.at)+" "+tzName():deltaText(m)}</span></span>${spark(m,'pin'+m.id)}`,'card market '+(s.id===id?'chosen':''),'Show '+m.name+' chart')
 }).join('')}</section>`;
}
function marketRow(m,tag=false){
 return `<span class="symbol">${badge(m,30)}<span><strong>${labelFor(m)}</strong><small>${marketSource(m)} · ${tag?m.group:m.name}</small></span></span>`
}
function watchCard(){
 let list=s.watch.slice(0,7);
 if(watched(s.id)&&!list.includes(s.id))list=[s.id,...list.slice(0,6)];
 return `<aside class="card watch"><div class="section-head"><h2>Watchlist</h2><div class="row">
 ${ib('search','add','Plus','Add symbols to watchlist','',20)}
 ${ib('manage-watch','','Ellipsis','Edit watchlist','',20)}</div></div>
 <div class="watch-head"><span>Symbol</span><span>Last price</span><span>Change</span></div>
 <div class="watch-rows">${list.map(id=>{const m=quote(id);return btn('choose',id,`${marketRow(m)}<span class="tab-price">${priceCell(m)}</span>${changeBadge(m)}`,'watch-row '+(s.id===id?'active':''))}).join('')||empty('ListPlus','Add a symbol to start your watchlist.')}</div>
 <div class="watch-foot">${btn('nav','watchlist','View full watchlist','textbtn')}</div></aside>`
}
function focusPage(){
 const overview=s.page==='overview';
 return `<div class="heading"><h1>${overview?'Market overview':'Chart workspace'}</h1>
 <div class="row">${sourceButton()}${overview?btn('customize','',icon('SlidersHorizontal',16)+'<span>Customize</span>','btn','Customize markets'):btn('nav','overview',icon('LayoutGrid',16)+'<span>Overview</span>','btn','Back to overview')}</div></div>
 ${overview?cards():''}
 <div class="workbench ${overview?'':'dedicated'} ${!overview&&s.hideWatch?'hide-watch':''}">${displayOnly(s.id)?hybridView():chartCard()}${!overview&&s.hideWatch?'':watchCard()}</div>
 ${overview?'<section class="more">'+highlights()+'</section>':''}`;
}
function tablePage(){
 let watch=s.page==='watchlist';
 return `<div class="heading"><h1>${watch?'Watchlist':'Market screener'}</h1><div class="row">${sourceButton()}${watch?btn('search','add',icon('Plus',17)+'Add symbol','btn primary','Add symbol'):''}</div></div>
 <section class="card tablecard">
 <div class="filters">
 <label class="field">${icon('Search',18)}<input id="filter" type="search" placeholder="Filter symbols" aria-label="Filter symbols" value="${escapeText(s.filter)}"></label>
 <div class="chips">${classes.map(c=>btn('group',c,c,s.group===c?'active':'')).join('')}</div></div>
 <div class="data-key">Kraken changes use the UTC open. Metal prices use Gold API. Open a delayed or provider chart to see its prices. PSX links go to the exchange.</div>
 <div id="instrument-table">${instrumentTable()}</div></section>`
}
const match=(m,q)=>(m.id+' '+titleFor(m)+' '+m.group+' '+m.venue+' '+marketTitle(m)).toLowerCase().includes(q.trim().toLowerCase().replace(/\s*\/\s*/g,''));
function instrumentTable(){
 const watch=s.page==='watchlist';
 const list=(watch?s.watch:catalog.map(m=>m.id)).map(quote).filter(m=>match(m,s.filter)&&(s.group==='All'||s.group===m.group));
 const cols=[['id','Symbol'],['group','Market'],['price','Last price'],['change','Change %'],['prev','Reference'],['','Trend']];
 if(s.sort)list.sort((a,b)=>a[s.sort]==null?(b[s.sort]==null?0:1):b[s.sort]==null?-1:(typeof a[s.sort]==='string'?a[s.sort].localeCompare(b[s.sort]):a[s.sort]-b[s.sort])*s.direction);
 return `<div class="table-row table-head">${cols.map(([k,h])=>k?btn('sort',k,h+icon(s.sort===k?s.direction>0?'ChevronUp':'ChevronDown':'ChevronsUpDown',14),'col-'+k):'<span class="col-spark">Trend</span>').join('')}<span></span></div>
 ${list.map(m=>`<div class="table-row">${btn('result',m.id,marketRow(m),'col-id')}<span class="col-group">${m.group}</span><span class="col-price">${m.external?btn("result",m.id,marketAction(m.id),"price-link"):price(m)}</span><span class="col-change">${changeBadge(m)}</span><span class="col-prev">${hasDelta(m)?num(m.prev,m.d):"—"}</span><span class="col-spark">${spark(m,'t'+m.id)}</span>${starButton(m)}</div>`).join('')||empty('Search','No matching symbols. Try a different search or market.')}<div class="results-total">${list.length} ${list.length===1?'symbol':'symbols'}</div>`
}
function render(){
 // The address bar always points to the selected instrument, even after a search.
 if(s.page==='charts'&&linkedSymbol()!==s.id)history.replaceState(null,'','#charts/'+s.id);
 paneObserver?.disconnect();hideMenu();if(plot)plot.dispose();plot=null;header();
 document.title='ChartZest · '+pages[s.page][0]+(s.page==='charts'?' · '+s.id:'');
 const hasChart=s.page==='overview';
 main.innerHTML=s.page==='charts'?workspace():`<div class="wrap">${hasChart?focusPage():hubPage()}<footer><span>ChartZest</span>${btn('data','','Market data and sources','foot-data')}</footer></div>`;
 document.body.classList.toggle('no-scroll',s.expanded);
 setupWorkspace();setupHub()
}
function go(page){
 closeModal();hideMenu();s.expanded=false;s.group='All';s.filter='';s.sort='';
 if(location.hash!=='#'+page)location.hash=page;
 else{render();scrollTo(0,0)}
}
window.addEventListener('hashchange',()=>{stopPlay();s.page=selectPage();if(linkedSymbol()){s.id=linkedSymbol();s.tv=false;s.compare=null;s.offset=0;if(s.remote[s.id])setIntervalView(current().minute?'5m':'1D')}if(s.tv&&s.page!=='charts'){s.tv=false;setIntervalView(s.nativeTf||'5m')}s.expanded=false;closeModal();render();scrollTo(0,0)});
function setIntervalView(tf,bars=0,range=''){
 s.tf=tf;s.offset=0;s.range=range;s.bars=bars;
 if(displayOnly(s.id)||current().live)put('tf',tf);
}
function choose(id,open=false){
 stopPlay();if(s.tv){s.tv=false;s.tf=s.nativeTf||'5m'}
 const wasOnline=!!s.remote[s.id];
 s.id=id;put('id',id);if(id===s.compare||current().online)s.compare=null;
 if(current().minute)setIntervalView(minuteChoices.includes(s.tf)?s.tf:'5m');else if(s.remote[id])setIntervalView('1D');else if(wasOnline)setIntervalView(get('tf','5m'));
 s.offset=0;closeModal();
 if(open||!['overview','charts'].includes(s.page))go('charts');
 else{
  render();
  if(!s.expanded&&innerWidth<=960&&$('#workspace').getBoundingClientRect().top<0)$('#workspace').scrollIntoView({block:'start',behavior:'smooth'})
 }
}

function hideMenu(){
 if(menuButton)menuButton.setAttribute('aria-expanded','false');
 floating.hidden=true;menuButton=null
}
function menu(anchor,content){
 const same=anchor===menuButton;hideMenu();if(same)return;
 menuButton=anchor;anchor.setAttribute('aria-expanded','true');
 floating.innerHTML=content;floating.hidden=false;
 const box=anchor.getBoundingClientRect(),pad=12;
 floating.style.left=Math.max(pad,Math.min(box.left,innerWidth-floating.offsetWidth-pad))+'px';
 floating.style.top=Math.max(pad,box.bottom+floating.offsetHeight+pad>innerHeight?box.top-floating.offsetHeight-6:box.bottom+6)+'px'
}
function closeModal(){if(dialog.open)dialog.close();modalState=null}
function modal(title,content,kind=''){
 hideMenu();
 dialog.className=kind;
 dialog.innerHTML=`<div class="modal-head"><h2 id="dialog-title">${title}</h2>${ib('close','','X','Close dialog','',20)}</div>${content}`;
 if(!dialog.open)dialog.showModal();
 (dialog.querySelector('[autofocus]')||dialog.querySelector('button'))?.focus()
}
function search(mode){
 modalState={mode,group:'All'};
 const title=({pick:'Search markets',add:'Add to watchlist',compare:'Compare with '+s.id})[mode];
 modal(title,`<div class="search-in"><label class="field">${icon('Search',19)}<input id="query" type="search" aria-label="Symbol or name" placeholder="Search by symbol or name" autocomplete="off" autofocus></label><div class="chips">${classes.map(c=>btn('search-tab',c,c,c==='All'?'active':'')).join('')}</div></div>
 <div id="hits" class="list"></div>${mode==='add'?`<div class="modal-foot">${btn('close','','Done','btn primary')}</div>`:''}`,'search-dialog');
 searchResults()
}
function searchResults(){
 const {mode,group}=modalState,q=$('#query').value.toLowerCase().trim();
 const list=catalog.map(m=>quote(m.id)).filter(m=>match(m,q)&&(group==='All'||group===m.group)&&(mode!=='compare'||m.id!==s.id&&connected(m.id)));
 list.sort((a,b)=>Number(b.id.toLowerCase().startsWith(q))-Number(a.id.toLowerCase().startsWith(q)));
 $('#hits').innerHTML=list.map(m=>btn(mode==='compare'?'compare':mode==='add'?'list-toggle':'choose',m.id,marketRow(m)+`<small class="category">${m.group}</small>`+(mode==='add'?icon(watched(m.id)?'CircleCheck':'Plus',20,watched(m.id)?'purple':''):`<span class="num">${priceCell(m)}</span>`),'hit')).join('')||empty('Search','No matches. Try a symbol like NVDA or BTCUSD.')
}
function toggleStar(id){
 s.watch=watched(id)?s.watch.filter(i=>i!==id):[id,...s.watch];put('watch',s.watch);
 render()
}
function manageWatch(){
 modal('Edit watchlist',`<div class="list">${s.watch.map((id,i)=>`<div class="edit-row">${marketRow(quote(id))}<div class="row">${i>0?ib('raise',id,'ChevronUp','Move '+id+' up'):''}${i<s.watch.length-1?ib('lower',id,'ChevronDown','Move '+id+' down'):''}${ib('remove',id,'X','Remove '+id)}</div></div>`).join('')||empty('Star','Your watchlist is empty.')}</div><div class="modal-foot">${btn('search','add',icon('Plus',16)+'Add symbol','btn')+btn('close','','Done','btn primary')}</div>`)
}
function customize(){
 modalState={draft:[...s.pins]};
 modal('Customize overview',`<p class="sub">Choose up to five markets in order. Deselect a market to free up a spot.</p>
 <div id="pinlist" class="list"></div>
 <div class="modal-foot">${btn('pinreset','','Restore defaults','textbtn')}${btn('savepins','','Save changes','btn primary')}</div>`);
 pinList()
}
function pinList(){
 const d=modalState.draft;
 $('#pinlist').innerHTML=catalog.map(m=>{const i=d.indexOf(m.id);
 return btn('pin',m.id,marketRow(quote(m.id))+`<span class="check ${i!==-1?'on':''}">${i!==-1?i+1:''}</span>`,'hit')}).join('');
 $('[data-act="savepins"]').disabled=!d.length
}
function newAlert(){
 const m=current();if(!hasHistory(m.id)||m.empty||m.stale){toast('Choose a ChartZest candle feed with a valid quote.');return}
 modal('Set price alert',`<form id="new-alert"><div class="padded"><div class="row between">${marketRow(m)}<strong>${price(m)} ${m.unit}</strong></div>
 <label>Condition<select name="condition"><option value="above">Closes above</option><option value="below">Closes below</option></select></label>
 <label>Price in ${m.unit}<input name="target" id="target" type="number" min="${1/10**m.d}" max="1000000000" step="${1/10**m.d}" value="${(m.price*1.01).toFixed(m.d)}" required autofocus></label>
 <div class="info">Saved in this browser. Test your alert on the last 30 ${s.tf} closes. Background notifications are off.</div></div>
 <div class="modal-foot">${btn('alerts','','My alerts','textbtn')}<button type="submit" class="btn primary">Save alert</button></div></form>`)
}
function alerts(){
 modal('Price alerts',`<p class="sub">Local rules for testing against historical closes. No live notifications.</p>
 <div class="list">${s.alerts.map((a,i)=>`<div class="rule"><div class="row">${badge(quote(a.id),28)}<span class="explain"><strong>${a.id} · ${a.test} ${num(a.price,byId[a.id].d)}</strong><small>${a.live||a.minute?'Kraken':'CoinLore'} · ${a.tf||'1D'} · ${a.on?'On':'Paused'}</small></span></div>
 <div class="row">${btn('test-alert',i,'Test','textbtn')+ib('switch-alert',i,a.on?'Pause':'Play',a.on?'Pause rule':'Resume rule')+ib('delete-alert',i,'Trash2','Delete alert')}</div><p id="rule${i}" role="status"></p></div>`).join('')||empty('Bell','You have no saved alerts.')}</div>
 <div class="modal-foot">${btn('newalert','',icon('Plus',16)+'Set alert on '+s.id,'btn primary')}</div>`);
}
function testAlert(i){
 const a=s.alerts[i],f=s.remote[a.id],tf=a.tf||'1D',bars=a.live?barsFor(a.id,tf,true,"kraken"):!a.feed?null:a.minute?(f?.m.minute?aggregateMinutes(f.data,intervals[tf]):null):f?.m.minute?null:f?.data;
 let text='Load '+a.id+' · '+tf+' from '+(a.minute||a.live?'Kraken':'CoinLore')+' to run this test.';
 if(bars?.length){
  const match=bars.slice(-30).filter(b=>a.test==='above'?b.c>a.price:b.c<a.price);
  text=match.length?`${match.length} of the last 30 ${tf} closes matched. Latest match on ${dateLabel(match.at(-1).t,true,intervals[tf]<1440)}.`:'No matches in the last 30 closes.'
 }
 $('#rule'+i).innerText=text;
}
async function loadDaily(id,button){
 const status=$('#feed-status'),m=byId[id];
 button.disabled=true;button.innerText='Loading…';status.innerText='';
 const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),9500);
 const closed=()=>ac.abort();dialog.addEventListener('close',closed,{once:true});
 try{
  const resp=await fetch(`https://api.coinlore.net/api/v2/coin/ohlcv/?coin=${m.coin}&limit=365`,{signal:ac.signal,credentials:'omit',referrerPolicy:'no-referrer'});
  if(!resp.ok)throw Error();
  const payload=await resp.json(),raw=payload.data?.candles||payload.data||payload;
  let data=raw.map(p=>({t:Date.parse(p.date||p.time),o:+p.open,h:+p.high,l:+p.low,c:+p.close,v:+p.volume}))
   .filter(b=>Object.values(b).every(Number.isFinite)&&b.l>0&&b.l<=Math.min(b.o,b.c)&&b.h>=Math.max(b.o,b.c)&&b.v>=0&&b.t<Date.now()).sort((a,b)=>a.t-b.t);
  if(data.length<30||new Set(data.map(k=>k.t)).size!==data.length)throw Error();
  if(!button.isConnected||!dialog.open)return;
  const price=data.at(-1).c,prev=data.at(-2).c;
  s.remote[id]={data,m:{...m,price,prev,change:(price/prev-1)*100,online:true,history:data.slice(-55).map(p=>p.c)}};
  s.compare=null;choose(id,true);toast(m.name+' · CoinLore daily history')
 }catch{
  if(status.isConnected){status.innerText='CoinLore history could not be loaded. The existing source is unchanged.';button.disabled=false;button.innerText='Retry'}
 }finally{clearTimeout(timer);dialog.removeEventListener('close',closed)}
}
function exportPlot(){
 plot.hover=null;plot.paint();const source=plot.el;
 const cv=document.createElement('canvas'),c=cv.getContext('2d'),ratio=source.width/source.clientWidth;
 cv.width=source.width;cv.height=source.height+Math.round(75*ratio);c.scale(ratio,ratio);
 c.fillStyle=isDark()?'#181c28':'#ffffff';c.fillRect(0,0,cv.width,cv.height);
 c.fillStyle=isDark()?'#eceef8':'#172038';c.font='bold 16px Inter, sans-serif';c.fillText('ChartZest   /   '+s.id+' · '+s.tf,12,24);
 c.font='13px Inter,sans-serif';c.fillText(feedStatus(s.id,s.tf)+' · '+dateLabel(plot.data[plot.right].t,true),12,47);
 c.drawImage(source,0,62,source.clientWidth,source.clientHeight);
 const a=document.createElement('a');a.download=`ChartZest-${s.id}-${s.tf}.png`;a.href=cv.toDataURL();a.click();
}

document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]'),k=b?.dataset.act,v=b?.dataset.val;
 if(!floating.hidden&&!floating.contains(e.target)&&!menuButton?.contains(e.target))hideMenu();
 if(e.target===dialog){
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal()
 }
 if(!b)return;
 if(b.closest('#floating'))hideMenu();
 if(hubAction(k,v,b)||studioAction(k,v,b))return;
 switch(k){
  case 'close':closeModal();break;
  case 'profile':menu(b,`<div class="menu-title">My workspace<small>Saved on this device</small></div>`+
   btn('manage-watch','',icon('Star',17)+'Edit watchlist')+btn('alerts','',icon('Bell',17)+'Price alerts')+btn('data','',icon('Database',17)+'Market data')+btn('shortcuts','',icon('Keyboard',17)+'Keyboard shortcuts'));break;
  case 'theme':{
   const theme=isDark()?'light':'dark';document.documentElement.dataset.theme=theme;try{localStorage.setItem('cz.theme',theme)}catch{}
   if(s.tv||s.page==='multi'||s.page==='overview'||(s.page==='charts'&&displayOnly(s.id)))render();else{header();plot?.paint();paintEquity()}break
  }
  case 'nav':go(v);break;
  case 'choose':choose(v);break;
  case 'result':choose(v,true);break;
  case 'star':toggleStar(v);toast(watched(v)?v+' added to watchlist':v+' removed from watchlist');break;
  case 'list-toggle':toggleStar(v);searchResults();break;
  case 'manage-watch':manageWatch();break;
  case 'remove':case 'raise':case 'lower':{
   const i=s.watch.indexOf(v),j=i+(k==='raise'?-1:1);
   if(k==='remove')s.watch.splice(i,1);else [s.watch[i],s.watch[j]]=[s.watch[j],s.watch[i]];
   put('watch',s.watch);render();manageWatch();break
  }
  case 'search':search(v);break;
  case 'search-tab':modalState.group=v;$$('[data-act="search-tab"]').forEach(t=>t.classList.toggle('active',t===b));searchResults();break;
  case 'customize':customize();break;
  case 'pin':{
   const d=modalState.draft,i=d.indexOf(v);
   if(i>=0)d.splice(i,1);else if(d.length<5)d.push(v);else{dialog.querySelector('.sub').classList.add('down');dialog.querySelector('.sub').innerText='Five markets selected. Deselect one before adding another.';return}
   dialog.querySelector('.sub').classList.remove('down');dialog.querySelector('.sub').innerText='Choose up to five markets in order. Deselect a market to free up a spot.';pinList();break
  }
  case 'pinreset':modalState.draft=[...defaultPins];pinList();break;
  case 'savepins':s.pins=modalState.draft;put('pins',s.pins);closeModal();render();break;
  case 'range':{
   let [tf,n]=ranges[v];
   if(s.remote[s.id]){tf='1D';n=Math.min(v==='1M'?30:n,s.remote[s.id].data.length)}
   setIntervalView(tf,n,v);render();break
  }
  case 'interval':setIntervalView(v);render();break;
  case 'types':menu(b,Object.entries(chartTypes).map(([t,ic])=>btn('type',t,icon(ic,18)+t+(s.type===t?icon('Check',16):''),s.type===t?'active':'')).join(''));break;
  case 'type':s.type=v;put('type',v);render();break;
  case 'compare':case 'uncompare':s.compare=k==='compare'?v:null;closeModal();render();if(s.compare)toast(v+' is scaled to the first visible close');break;
  case 'undo':plot.clear(false);break;
  case 'delete':if(plot.ink.length)modal('Clear drawings?',`<p class="sub">Remove all drawings for ${s.id} at ${s.tf} on this device?</p><div class="modal-foot">${btn('close','','Cancel','btn')+btn('clear-ink','','Clear drawings','btn primary')}</div>`);else toast('No drawings to clear');break;
  case 'clear-ink':plot.clear(true);closeModal();break;
  case 'zoom':plot.zoom(v==='in'?.79:1.25);break;
  case 'reset':plot.reset();break;
  case 'expand':s.expanded=!s.expanded;render();break;
  case 'toggle-watch':s.hideWatch=!s.hideWatch;render();break;
  case 'download':exportPlot();break;
  case 'movers':s.mode=v;$('.leaders').innerHTML=leaders();$$('[data-act=movers]').forEach(el=>el.classList.toggle('active',el===b));break;
  case 'filter':go('screener');s.group=v;break;
  case 'group':s.group=v;$$('[data-act="group"]').forEach(t=>t.classList.toggle('active',t===b));$('#instrument-table').innerHTML=instrumentTable();break;
  case 'sort':s.direction=s.sort===v?-s.direction:(v==='group'||v==='id'?1:-1);s.sort=v;$('#instrument-table').innerHTML=instrumentTable();break;
  case 'newalert':newAlert();break;
  case 'alerts':alerts();break;
  case 'test-alert':testAlert(+v);break;
  case 'switch-alert':case 'delete-alert':if(k==='switch-alert')s.alerts[v].on=!s.alerts[v].on;else s.alerts.splice(+v,1);put('alerts',s.alerts);render();alerts();break;

  case 'load':loadDaily(v,b);break;

 }
});
document.addEventListener('input',e=>{
 if(e.target.id==='filter'){s.filter=e.target.value;$('#instrument-table').innerHTML=instrumentTable()}
 if(e.target.id==='query')searchResults();
 if(e.target.name==='condition')$('#target').value=(current().price*(e.target.value==='above'?1.01:.99)).toFixed(current().d)
});
document.addEventListener('submit',e=>{
 if(e.target.id!=='new-alert')return;
 e.preventDefault();const data=new FormData(e.target);
 s.alerts.unshift({id:s.id,price:Number(data.get('target')),test:data.get('condition'),on:true,tf:s.tf,live:!!current().live,minute:!!current().minute,feed:!!current().online});put('alerts',s.alerts);
 render();alerts();toast('Alert saved to this device')
});
document.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&e.target.id==='query'){$('#hits button')?.click();return}
 if(dialog.open||e.target.matches('input,select,textarea'))return;
 if(e.key==='/'){e.preventDefault();search('pick')}
 if(e.key==='Escape'){
  if(!floating.hidden)hideMenu();else if(plot&&plot.tool!=='cursor')plot.setTool('cursor');else if(s.expanded){s.expanded=false;render()}
 }
 if(plot&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();plot.clear(false)}
});
window.addEventListener('scroll',hideMenu,{passive:true});window.addEventListener('resize',hideMenu);
studioInit();initHub();render();beginFeeds();document.fonts.ready.then(()=>plot?.paint());
