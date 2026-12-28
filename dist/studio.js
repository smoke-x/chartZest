'use strict';
const minuteChoices=['1m','2m','3m','5m','10m','15m'];
const important=['EMA','SMA','RSI','MACD','BB','VOL','VWAP','ST','ICH','ATR','STOCH','STOCHRSI','ADX','SAR','OBV','HMA','CCI','MFI','KC','DC','WMA','DMI'];
const marketsTV={BTCUSD:'BITSTAMP:BTCUSD',ETHUSD:'BITSTAMP:ETHUSD',SOLUSD:'COINBASE:SOLUSD',XRPUSD:'BITSTAMP:XRPUSD',ADAUSD:'COINBASE:ADAUSD',DOGEUSD:'COINBASE:DOGEUSD',BNBUSD:'KRAKEN:BNBUSD',SPX:'SP:SPX',NDX:'NASDAQ:NDX',DJI:'DJ:DJI',EURUSD:'FX:EURUSD',GBPUSD:'FX:GBPUSD',USDJPY:'FX:USDJPY',USDPKR:'FX_IDC:USDPKR',XAUUSD:'OANDA:XAUUSD',XAGUSD:'OANDA:XAGUSD',XPTUSD:'OANDA:XPTUSD',XPDUSD:'OANDA:XPDUSD',HGUSD:'OANDA:XCUUSD',WTI:'OANDA:WTICOUSD',BRENT:'OANDA:BCOUSD',NATGAS:'OANDA:NATGASUSD',SPY:'AMEX:SPY',QQQ:'NASDAQ:QQQ',UKX:'TVC:UKX',DAX:'XETR:DAX',N225:'TVC:NI225',US10Y:'TVC:US10Y',US02Y:'TVC:US02Y'};
function tvSymbol(m){return marketsTV[m.id]||(m.group==='Forex'?'OANDA':m.venue)+':'+m.id}
const fullTV=(m,tf=s.tf)=>'https://www.tradingview.com/chart/?symbol='+encodeURIComponent(tvSymbol(m))+'&interval='+encodeURIComponent(tvPeriod(tf));
function tvPeriod(tf){return tf==='1D'?'D':tf==='1W'?'W':String(intervals[tf])}
const studyCategories=['All','Favorites','On chart','Averages','Momentum','Trend','Volatility','Volume'];
const extraTypes={'Bars':'ChartNoAxesColumnIncreasing','Hollow candles':'ChartCandlestick','Heikin Ashi':'CandlestickChart','Line with markers':'ChartNetwork','Step line':'ChartNoAxesGantt','Columns':'ChartColumn'};
function studioInit(){
 Object.assign(chartTypes,extraTypes);
 Object.assign(s,{snap:get('snap',false),pen:get('pen','#5c54e7'),recentPens:get('recentPens',{}),hidden:get('hidden',[]),hideInk:false,params:get('params',{}),favorites:get('favorites',['EMA','RSI','MACD','BB','VWAP','VOL']),tz:get('tz',0),grid:get('grid',true),scale:get('scale','Linear'),replaySpeed:1,playback:null,side:'watch',tv:false,fold:false,templates:get('templates',[])});
 s.ind=s.ind.filter(id=>library[id]);if(!intervals[s.tf])s.tf='5m';if(!chartTypes[s.type])s.type='Candles'
}
const actualBars=()=>s.playback?.book||barsFor(s.id,s.tf);
function tfOptions(){
 if(s.tv||current().live||displayOnly(s.id))return Object.keys(intervals);
 if(current().minute)return minuteChoices;
 return current().online?['1D']:Object.keys(intervals)
}
const quickTfs=()=>['1m','3m','5m','15m','1h','4h','1D'];
function periodButtons(){
 const options=tfOptions(),standard=quickTfs(),minute=current().minute&&!s.tv;
 const items=(minute?['1m','3m','5m','10m','15m']:standard).filter(t=>options.includes(t));
 if(!items.includes(s.tf))items.push(s.tf);
 return `<div class="periods">${items.map(t=>btn('interval',t,t,'tf '+(s.tf===t?'active':'')+(standard.indexOf(t)>4&&t!==s.tf?' secondary':''),'Bar interval '+t)).join('')}
 ${ib(options.length>1?'periods':'data','','ChevronDown',options.length>1?'More time intervals':'Choose an intraday source','',14)}</div>`
}
function periods(b){
 const options=tfOptions();let html='';
 for(const [name,list] of [['Minutes',Object.keys(intervals).slice(0,8)],['Hours',Object.keys(intervals).slice(8,15)],['Days',Object.keys(intervals).slice(15)]]){
  const a=list.filter(t=>options.includes(t));
  if(a.length)html+=`<div class="menu-section">${name}</div><div class="interval-grid">${a.map(t=>btn('interval',t,t,t===s.tf?'active':'')).join('')}</div>`
 }
 if(current().online)html+=btn('data','',icon('Database',16)+'Change source');
 menu(b,html)
}
function panelTop(){
 const m=current(),isHome=s.page==='overview',sep='<span class="vdiv"></span>';
 return `<div class="studio-bar">
 <div class="bar-symbol">${btn('search','pick',badge(m,23)+'<strong>'+labelFor(m)+'</strong>','symbol-pick','Change chart symbol')}
 ${m.live?ib(s.compare?'uncompare':'search','compare',s.compare?'XCircle':'CirclePlus',s.compare?'Remove '+s.compare:'Compare symbols','',19):''}</div>
 ${sep}${periodButtons()}${sep}
 ${btn('types','',icon(chartTypes[s.type],20)+icon('ChevronDown',12),'picker','Chart type')}${sep}
 ${btn('indicators','','<b class="fx">ƒx</b><span>Indicators</span>','std-act ind-pick','Indicators')}
 ${ib('templates','','PanelsTopLeft','Indicator templates','wide-only',18)}
 ${sep}
 ${btn('newalert','',icon('AlarmClock',19)+'<span>Alert</span>','std-act create-alert','Set price alert')}
 ${btn('replay','',icon('Rewind',18)+'<span>Replay</span>','std-act replay-btn '+(s.playback?'active':''),'Bar replay')}
 ${sep}
 ${ib('undo','','Undo2','Undo last drawing','wide-only')+ib('redo','','Redo2','Redo drawing','wide-only')}
 <div class="spacer"></div>
 ${isHome&&!s.expanded?btn('nav','charts',icon('Maximize2',16)+'<span>Open chart</span>','btn primary open-native','Open full chart'):''}
 ${!isHome||s.expanded?btn('tv','',icon('ChartNoAxesCombined',17)+'<span>TradingView</span>','tv-select','TradingView advanced chart'):''}
 ${ib('options','','Settings','Chart settings','options-btn',19)}
 ${ib('expand','',s.expanded?'Minimize':'Maximize',s.expanded?'Exit full screen':'Full screen','enlarge',18)}
 ${ib('download','','Camera','Download chart image','wide-only',19)}
 ${ib('more','','Ellipsis','More chart actions','more-tools',20)}
 </div>`
}
function chartCard(){
 const m=current(),f=s.remote[s.id],minute=m.minute,periods=minute?['1h','3h','6h','All']:m.online&&!m.live?['1M','3M','6M','1Y']:Object.keys(ranges);
 const source=s.playback?'Replay':feedStatus(m.id,s.tf);
 const active=s.ind.filter(k=>k!=='VOL'),wide=s.page==='charts'||s.expanded;
 return `<section id="workspace" class="studio ${s.expanded?'expanded':''} ${wide?'main-chart':'card compact-chart'}" aria-label="Chart workspace">
 ${panelTop()}
 ${s.playback?replayBar():''}
 <div class="desk-body">${toolsMarkup()}
 <div class="work-surface">
 <div class="readout">
 <div class="readout-main">
 ${btn('search','pick',badge(m,24)+`<strong>${titleFor(m)}</strong> <span>· ${s.tf}</span>`,'pair','Find instrument')}
 ${btn('data','',source,'source-chip '+(m.online&&(!m.live||freshBook(record(m.id,s.tf)))?'actual':''),'Chart data source')}
 <span id="ohlc"></span>
 <span class="currency">${m.unit}</span>
 </div>
 <div class="legend"><span id="candle-stat"></span>${active.length?btn('indicator-fold','',icon(s.fold?'ChevronDown':'ChevronUp',13)+(s.fold?' '+active.length:''),'min-toggle','Toggle indicator legend'):''}
 ${s.fold?'':active.map(k=>btn('edit-study',k,`<span class="dot" style="background:${studyOf(k).color}"></span>${studyName(k)} <span id="val-${k}"></span>`,'study-pill '+(s.hidden.includes(k)?'muted-study':''),library[k].name+' settings')).join('')}
 <span id="current-tool"></span></div></div>
 <div class="work-graph"><canvas tabindex="0" id="chart" aria-label="${titleFor(m)} ${s.tf} ${s.type}. ${source}. Zoom with plus or minus. Drag to pan."></canvas></div></div>
 </div>
 <div class="studio-foot">
 <div class="ranges">${periods.map(r=>btn('range',r,r,s.range===r?'active':'','Show '+r+' of data')).join('')}</div>
 <div class="zoom">${ib('zoom','out','Minus','Zoom out','',16)+ib('zoom','in','Plus','Zoom in','',16)+ib('reset','','RotateCcw','Reset chart','',15)}</div>
 ${btn('timezone','','<span id="chart-clock"></span> '+tzName(),'time-action','Chart time zone')}
 <div class="scales">${btn('scale','Percent','%',s.scale==='Percent'?'active':'','Percentage scale')+btn('scale','Log','log',s.scale==='Log'?'active':'','Logarithmic scale')+btn('scale','Linear','auto',s.scale==='Linear'?'active':'','Automatic linear scale')}</div>
 </div></section>`
}
function tzName(){return s.tz?'UTC'+(s.tz>0?'+':'')+s.tz:'UTC'}
function updateClock(){if($('#chart-clock'))$('#chart-clock').innerText=new Date(Date.now()+s.tz*3600000).toISOString().slice(11,19)}
setInterval(updateClock,1000);
function updateReadout(p,studies,i){
 const m=current(),d=m.d,delta=p.c-p.o;
 const ohlc=$('#ohlc');if(!ohlc||!p)return;
 const key=[p.t,p.c,s.tz,s.type,s.side].join(',');
 if(ohlc.dataset.key===key)return;ohlc.dataset.key=key;
 const color=delta>=0?'up':'down';
 ohlc.innerHTML=`<span class="${color}">${['o','h','l','c'].map(k=>`<small>${k.toUpperCase()}</small> ${num(p[k],d)}`).join(' ')} <span class="ohlc-diff">${signed(delta,d)} (${pct(100*delta/p.o)})</span></span>`;
 $('#candle-stat').innerHTML=`<strong class="${color}">${num(p.c,d)}</strong> <small>${dateLabel(p.t+s.tz*3600000,true,intervals[s.tf]<1440)}</small>`;
 for(const k of studies){const el=$('#val-'+k.id);if(el&&!k.pane&&Number.isFinite(k.lines[0][i]))el.innerText=num(k.lines[0][i],d)}
 if($('#bar-data')){
  $('#bar-data').innerHTML=`<h3>${m.id} · ${s.tf}</h3><p>${dateLabel(p.t+s.tz*3600000,true,true)} ${tzName()}</p>`+[['Open',p.o],['High',p.h],['Low',p.l],['Close',p.c],['Volume',p.v],...studies.map(def=>[studyName(def.id),def.lines[0][i]])].map(([k,z])=>`<div class="read-pair">${k}<b>${isFinite(z)?num(z,k==='Volume'?0:d):'—'}</b></div>`).join('')
 }
}
function rightPanel(){
 const m=current(),rail=[['watch','Bookmark','Watchlist'],['data-window','Table2','Data window'],['object-tree','Layers','Object tree'],['notes','NotebookPen','Symbol notes']];
 const side=rail.find(a=>a[0]===s.side),head=side?.[2]||'Watchlist';
 const detail=detailMarkup(m);
 const content=s.side==='data-window'?'<div id="bar-data" class="pad-panel"></div>':s.side==='notes'?`<div class="pad-panel"><h3>${m.id}</h3><p>Saved on this device</p><textarea id="symbol-notes" aria-label="Notes on ${m.id}" placeholder="Add your analysis…" maxlength="5000">${escapeText(get('notes.'+s.id,''))}</textarea></div>`:s.side==='object-tree'?'<div id="objects"></div>':
 `<div class="ticker-label"><span>Symbol</span><span>Last</span><span>Chg</span><span>Chg%</span></div>
 <div class="tickers">${tickerRows()}</div>${detail}`;
 return `<aside class="desk-side ${s.hideWatch?'closed':''}"><div class="side-inside">
 <div class="side-heading"><h2>${head}</h2><div class="spacer"></div>${s.side==='watch'?ib('search','add','Plus','Add watchlist symbol','',20)+ib('manage-watch','','Ellipsis','Edit watchlist'):''}${ib('toggle-watch','','PanelRightClose','Hide side panel','',17)}</div>
 ${content}</div><nav class="right-rail" aria-label="Workspace panels">${rail.map(([key,ic,title])=>ib('side',key,ic,title,!s.hideWatch&&s.side===key?'active':'',20)).join('')}
 ${ib('alerts','','Bell','Manage alerts','',20)}
 <div class="spacer"></div>${ib('data','','Database','Market data','',19)}${ib('shortcuts','','Keyboard','Chart shortcuts','',19)}</nav></aside>`
}
function workspace(){
 return `<div class="desktop">${s.tv?widgetView():(displayOnly(s.id)?hybridView():chartCard())+(s.expanded?'':rightPanel())}</div>`
}


function indicatorDialog(category='All',q=''){
 modalState={category};
 modal('Indicators',`<div class="study-search"><label class="field">${icon('Search',18)}<input type="search" aria-label="Search indicators" placeholder="Search ${Object.keys(library).length} indicators" id="study-search" autocomplete="off" value="${escapeText(q)}" autofocus></label></div>
 <div class="catalogue"><div class="study-tabs">${studyCategories.map((c,i)=>btn('study-tab',c,icon(['LayoutGrid','Star','Layers','ChartSpline','Activity','TrendingUp','Waves','ChartColumn'][i],17)+c,category===c?'active':'')).join('')}</div>
 <div id="study-hits"></div></div>
 <div class="external-studies"><a href="${fullTV(current())}" target="_blank" rel="noopener noreferrer">Pine Script and community indicators on TradingView</a></div>
 <div class="modal-foot"><div class="row">${btn('clear-study','','Remove all','textbtn')}${btn('templates','','Templates','textbtn')}</div>${btn('close','','Done','btn primary')}</div>`,'study-dialog');
 studyResults();
}
function studyResults(){
 const key=$('#study-search').value.toLowerCase().replace(/[^a-z0-9]/g,''),cat=modalState.category;
 const results=[...new Set([...important,...Object.keys(library).sort((a,b)=>library[a].name.localeCompare(library[b].name))])].map(id=>studyOf(id)).filter(k=>{
  const group=cat==='All'||cat===k.group||cat==='Favorites'&&s.favorites.includes(k.id)||cat==='On chart'&&s.ind.includes(k.id);
  return group&&(k.id+' '+k.name+' '+k.group).toLowerCase().replace(/[^a-z0-9]/g,'').includes(key)
 });
 $('#study-hits').innerHTML=results.map(({id,name,n,extra,group,color})=>{
  const active=s.ind.includes(id),favorite=s.favorites.includes(id);
  return `<div class="studyrow ${active?'is-on':''}">${ib('favorite',id,'Star',favorite?'Unfavorite '+id:'Favorite '+id,favorite?'star filled':'star',16)}
  ${btn('study',id,`<span class="study-descr"><strong>${name}</strong><small>${id}${n?' · '+n+' bars':''} · ${extra||group}</small></span>${icon(active?'Check':'Plus',18)}`,'toggle-study',(active?'Remove ':'Add ')+name)}
  ${ib('edit-study',id,'Settings2',id+' settings','',16)}</div>`
 }).join('')||empty('Search',cat==='Favorites'?'Star indicators to add them to your favorites.':cat==='On chart'?'No matching indicators on this chart.':'No results. Try EMA, volume, or relative strength.');
 $$('[data-act="study"]').forEach(el=>el.setAttribute('aria-pressed',s.ind.includes(el.dataset.val)))
}
function saveStudies(){
 for(const key of ['params','ind','favorites','hidden'])put(key,s[key]);
 render()
}
function customInputs(d){
 const input=(name,label,value,max,step=1)=>`<label>${label}<input name="${name}" value="${value}" type="number" min="${step}" max="${max}" step="${step}" required></label>`;
 if(['MACD','PPO','PVO'].includes(d.id))return `<div class="period-inputs">${input('fast','Fast',d.fast||12,500)}${input('slow','Slow',d.slow||26,500)}${input('signal','Signal',d.signal||9,500)}</div><small id="input-error" class="down"></small>`;
 if(['BB','ST','KC','CE','VSTOP','LRC','STARC'].includes(d.id))return input('mult',d.id==='BB'||d.id==='LRC'?'Standard deviations':'ATR multiplier',d.mult||(['ST','CE'].includes(d.id)?3:2),25,.1);
 return ''
}
function editStudy(id){
 const def=studyOf(id),active=s.ind.includes(id),prev=$('#study-search')?[modalState.category,$('#study-search').value]:null;
 modal(def.name,`<form id="edit-inputs"><div class="padded">
 <p>${id} · ${def.pane&&id!=='VOL'?'Separate pane':'Main chart'}${def.extra?' · '+def.extra:''}</p>
 ${def.n?`<label>Length in bars<input name="period" type="number" value="${def.n}" min="2" max="500" step="1" required></label>`:''}
 ${customInputs(def)}${id!=='VOL'&&id!=='ST'?`<label>Line color<input type="color" name="hue" value="${def.color}"></label>`:''}
 ${active?`<div class="row edit-actions">${btn('hide-study',id,icon(s.hidden.includes(id)?'Eye':'EyeOff',16)+(s.hidden.includes(id)?'Show':'Hide'),'btn')}${btn('erase-study',id,'Remove','btn')}</div>`:''}
 </div><div class="modal-foot">${btn('reset-study',id,'Defaults','textbtn')}<button class="btn primary">${active?'Apply changes':'Add to chart'}</button></div></form>`);
 $('#edit-inputs').onsubmit=e=>{e.preventDefault();const vals=new FormData(e.target);const next={n:def.n?Number(vals.get('period')):0,color:vals.get('hue')||def.color};
 for(const k of ['fast','slow','signal','mult'])if(vals.has(k))next[k]=+vals.get(k);
 if(next.fast>=next.slow&&next.fast){$('#input-error').textContent='The slow length must exceed the fast length.';return}
 if(next.fast)next.extra='EMA '+next.fast+', '+next.slow+' · Signal '+next.signal;
 if(next.mult)next.extra=next.mult+(['BB','LRC'].includes(id)?' standard deviations':' × ATR');
 s.params[id]=next;if(!active)s.ind.push(id);s.hidden=s.hidden.filter(v=>v!==id);saveStudies();if(prev)indicatorDialog(...prev);else closeModal()}
}
function templates(){
 modal('Indicator templates',`<form id="template-form"><div class="padded"><p>Save the active indicators, colors and lengths together on this device.</p><label class="field"><input name="title" placeholder="Template name" aria-label="Template name" required maxlength="32"><button class="textbtn">Save</button></label></div></form>
 <div class="list">${s.templates.map((t,i)=>`<div class="edit-row">${btn('use-template',i,escapeText(t.name),'textbtn')+ib('remove-template',i,'Trash2','Delete template')}</div>`).join('')}
 ${[['Trend',['VOL','EMA','SMA','MACD']],['Momentum',['VOL','RSI','STOCH']],['Volatility',['BB','ATR','BBW']]].map(([title,ids])=>btn('preset',ids.join(','),`<strong>${title}</strong><small>${ids.join(' · ')}</small>`,'hit')).join('')}</div>`)
 $('#template-form').onsubmit=e=>{e.preventDefault();const name=e.target.elements.title.value.trim();if(!name)return;s.templates.push({name,ids:s.ind.slice(),params:structuredClone(s.params),hidden:s.hidden.slice()});put('templates',s.templates);templates()}
}
function chartOptions(){
 modal('Chart settings',`<div class="list">
 ${btn('grid','',icon('Grid2x2',18)+'Grid lines'+`<span class="switch ${s.grid?'on':''}"></span>`,'hit')}
 ${btn('snap','',icon('Magnet',18)+'Snap drawings to candles'+`<span class="switch ${s.snap?'on':''}"></span>`,'hit')}
 <div class="edit-row"><strong>Price scale</strong><div class="row">${['Linear','Percent','Log'].map(t=>btn('scale',t,t,'btn '+(t===s.scale?'active':''))).join('')}</div></div>
 <div class="edit-row"><strong>Time zone</strong><div class="row">${[0,5,-5].map(n=>btn('zone',n,n===0?'UTC':n===5?'PKT':'UTC−5','btn '+(n===s.tz?'active':''))).join('')}</div></div>
 ${btn('data','',icon('Database')+'Market data','hit')+btn('templates','',icon('PanelsTopLeft')+'Indicator templates','hit')+btn('shortcuts','',icon('Keyboard')+'Keyboard shortcuts','hit')}</div><div class="modal-foot">${btn('close','','Done','btn primary')}</div>`)
}
function chartKeys(){
 modal('Keyboard shortcuts','<div class="padded">'+[['Symbol search','/'],['Indicators','I'],['Start or exit replay','R'],['1, 3, or 5 minute interval','1 · 3 · 5'],['Full screen','F'],['Pan chart','←  →'],['Zoom chart','+  −'],['Exit drawing tool','Esc'],['Undo drawing','Ctrl + Z'],['Redo drawing','Ctrl + Y'],['Trend line','Alt + T'],['Horizontal line','Alt + H']].map(([name,key])=>`<div class="row between key-row">${name}<kbd>${key}</kbd></div>`).join('')+'</div>')
}
function replayBar(){
 const r=s.playback;
 return `<div class="replay-controls"><b>Bar replay</b>${ib('rewind','','SkipBack','Step back')+ib('play','',r.timer?'Pause':'Play',r.timer?'Pause':'Play','active')+ib('forward','','SkipForward','Next candle')}
 <input type="range" aria-label="Replay position" min="10" max="${r.count}" value="${r.pos}" id="progress">
 <span id="replay-date"></span>${btn('speed','',s.replaySpeed+'×','rate','Playback speed')+ib('replay','','X','End replay')}</div>`
}
function stopPlay(reset=true){
 if(!s.playback)return;clearInterval(s.playback.timer);s.playback.timer=null;
 if(reset)s.playback=null
}
function playTo(n){
 const r=s.playback;if(!plot||!r)return;
 s.offset=0;r.pos=Math.max(10,Math.min(r.count,n));plot.setBars(r.pos);plot.paint();$('#progress').value=r.pos;
 $('#replay-date').textContent=dateLabel(plot.data.at(-1).t+s.tz*3600000,true,intervals[s.tf]<1440);
 if(r.pos===r.count&&r.timer)playPause()
}
function playPause(){
 const r=s.playback;
 if(r.timer)stopPlay(false);
 else{
  if(r.pos===r.count)playTo(Math.max(10,r.count-60));
  r.timer=setInterval(()=>playTo(r.pos+1),1000/s.replaySpeed)
 }
 $('[data-act="play"]').outerHTML=ib('play','',r.timer?'Pause':'Play',r.timer?'Pause':'Play','active')
}
function setupWorkspace(){
 const active=s.page==='charts';
 document.body.classList.toggle('studio-open',active);
 if(!active)s.tv=false;
 if($('#widget-body'))loadTradingView();
 else if($('#chart')){
  const n=s.ind.filter(k=>!s.hidden.includes(k)&&library[k].pane&&k!=='VOL').length;
  $('.work-graph').style.minHeight=(190+Math.max(n*93,n?140:0))+'px';
  initChart()
 }
}


function widgetView(){
 const m=current();
 return `<section class="tv-mode">
 <div class="tv-bar">
 ${btn('tv','','ChartZest chart','btn primary','Back to ChartZest chart')}
 ${btn('search','pick',badge(m,22)+m.id,'btn','Change starting symbol')}
 ${periodButtons()}
 <div class="spacer"></div><a href="${fullTV(m)}" target="_blank" rel="noopener noreferrer">Open Supercharts</a></div>
 <div class="tv-container" id="widget-body"><p id="tv-status" role="status">Opening TradingView…</p></div>
 <div class="tv-byline"><span>${tvSymbol(m)} · TradingView prices can differ from Kraken. Display only.</span>
 ${btn('tv-reload','',icon('RefreshCw',15)+'Reload','textbtn')}</div></section>`
}
function loadTradingView(container=$('#widget-body'),status=$('#tv-status'),m=current(),tf=s.tf,mini=false){
 if(!container)return;
 const code=document.createElement('script'),root=document.createElement('div');
 root.className='tradingview-widget-container';
 root.innerHTML=`<div class="tradingview-widget-container__widget"></div><div class="tradingview-widget-copyright"><a href="https://www.tradingview.com/?utm_source=chartzest&utm_medium=widget_new&utm_campaign=advanced-chart" rel="noopener nofollow" target="_blank"><span class="blue-text">Track all markets on TradingView</span></a></div>`;
 container.append(root);
 code.src='https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';code.async=true;
 code.textContent=JSON.stringify({autosize:true,symbol:tvSymbol(m),interval:tvPeriod(tf),timezone:'Etc/UTC',theme:isDark()?'dark':'light',style:'1',locale:'en',hide_top_toolbar:mini,hide_side_toolbar:mini,allow_symbol_change:false,withdateranges:!mini,save_image:true,show_popup_button:true,calendar:false,support_host:'https://www.tradingview.com'});
 function unavailable(){if(!container.isConnected||root.querySelector('iframe'))return;root.remove();status.innerHTML=`TradingView could not load here. ${mini||!s.tv?'':btn('tv','','Return to ChartZest','textbtn')} <a href="${fullTV(m,tf)}" target="_blank" rel="noopener noreferrer">Open Supercharts</a>`}
 code.onerror=unavailable;
 const mo=new MutationObserver(()=>{if(root.querySelector('iframe')){status.remove();mo.disconnect()}});
 mo.observe(root,{childList:true,subtree:true});root.append(code);setTimeout(()=>{mo.disconnect();unavailable()},14500)
}
function dataPanel(){sourcePicker()}
async function loadMinutes(id,b){
 const status=$('#feed-status'),m=byId[id],pair=id==='BTCUSD'?'XBTUSD':id;
 b.disabled=true;b.innerText='Loading…';status.textContent='';
 try{
  const resp=await fetch('https://api.kraken.com/0/public/OHLC?pair='+pair+'&interval=1',{signal:AbortSignal.timeout(9500),credentials:'omit',referrerPolicy:'no-referrer'});
  if(!resp.ok)throw Error();
  const {result,error}=await resp.json();if(error?.length||!result)throw Error();
  const raw=Object.values(result).find(a=>Array.isArray(a));
  const data=raw.slice(0,-1).map(([t,o,h,l,c,avg,v])=>({t:+t*1000,o:+o,h:+h,l:+l,c:+c,v:+v}));
  if(data.length<240||!data.every((z,i)=>Object.values(z).every(Number.isFinite)&&z.l>0&&z.l<=Math.min(z.o,z.c)&&z.h>=Math.max(z.o,z.c)&&z.v>=0&&(!i||z.t-data[i-1].t===60000)))throw Error();
  if(!b.isConnected||!dialog.open)return;
  const price=last(data).c,prev=data.at(-2).c;
  s.remote[id]={data,sets:{'1m':data},m:{...m,price,prev,change:100*(price/prev-1),minute:true,online:true,history:data.slice(-55).map(z=>z.c)}};
  s.compare=null;choose(id,true);toast(m.name+' · Kraken minute snapshot')
 }catch{
  if(status.isConnected){status.innerText='Minute history was unavailable. The existing source is unchanged. You can also open TradingView below.';b.disabled=false;b.innerText='Retry'}
 }
}
function studioAction(k,v,b){
 function rerender(){render();if(dialog.open)chartOptions()}
 const id=v;
 switch(k){
  case 'tool':plot.setTool(v);return true;
  case 'choose':if(s.tv&&displayOnly(v)){s.tv=false;s.tf=s.nativeTf||'5m';return false}if(s.tv){s.id=v;put('id',v);s.nativeTf=current().minute?'5m':current().online&&!current().live?'1D':get('tf','5m');s.compare=null;closeModal();render();return true}return false;
  case 'notes-modal':modal('Notes · '+s.id,`<div class="pad-panel"><p>Saved on this device</p><textarea id="mobile-notes" aria-label="Symbol notes" placeholder="Add your analysis…" maxlength="5000">${escapeText(get('notes.'+s.id,''))}</textarea></div><div class="modal-foot">${btn('close','','Done','btn primary')}</div>`);return true;
  case 'candle-modal':{
   const i=plot.hover?.i??plot.right,p=plot.data[i],m=current();
   modal('Candle data · '+s.id,`<div class="pad-panel"><p>${dateLabel(p.t+s.tz*3600000,true,true)} ${tzName()} · ${s.tf}</p>${[['Open',p.o],['High',p.h],['Low',p.l],['Close',p.c],['Volume',p.v],...plot.st.map(d=>[studyName(d.id),d.lines[0][i]])].map(([name,x])=>`<div class="read-pair">${name}<b>${isFinite(x)?num(x,m.d):'—'}</b></div>`).join('')}</div>`);return true
  }
  case 'pen-group':{
   const [title,...rows]=penGroups[+v];menu(b,`<div class="menu-section">${title}</div>`+rows.map(([key,ic,label])=>btn('tool',key,icon(ic,18)+label,plot.tool===key?'active':'')).join(''));return true
  }
  case 'ink-color':menu(b,'<div class="menu-section">Drawing color</div><div class="ink-swatches">'+[...tones,'#454a5d'].map(c=>btn('choose-ink',c,`<i style="background:${c}">${s.pen===c?icon('Check',15):''}</i>`,'swatch',c)).join('')+'</div>');return true;
  case 'choose-ink':s.pen=v;put('pen',v);return true;
  case 'snap':s.snap=!s.snap;put('snap',s.snap);rerender();return true;
  case 'hide-drawings':s.hideInk=!s.hideInk;render();return true;
  case 'layers':modal('Drawings · '+s.id+' · '+s.tf,`<div id="objects" class="list">${drawingList()}</div>`);return true;
  case 'layer-delete':plot.future.push(...plot.ink.splice(+v,1));plot.save();plot.paint();return true;
  case 'layer-vis':plot.ink[+v].hide=!plot.ink[+v].hide;plot.save();plot.paint();return true;
  case 'redo':plot.redo();return true;
  case 'tv':{
   stopPlay();closeModal();s.expanded=false;
   if(!s.tv){s.tv=true;s.nativeTf=s.tf;if(s.page!=='charts'){go('charts');return true}}
   else{s.tv=false;setIntervalView(s.nativeTf||'5m')}
   render();return true
  }
  case 'tv-reload':render();return true;
  case 'data':dataPanel();return true;
  case 'minutes':loadMinutes(id,b);return true;
  case 'periods':periods(b);return true;
  case 'interval':if(s.tv){s.tf=v;render();return true}stopPlay();return false;
  case 'range':stopPlay();if(current().minute){
   const tf=v==='All'?'5m':v==='6h'?'3m':'1m',n=v==='All'?0:parseInt(v)*60/intervals[tf];
   setIntervalView(tf,n,v);if(!n)s.bars=actualBars().length;render();return true
  }return false;
  case 'side':s.hideWatch=s.side===v?!s.hideWatch:false;s.side=v;render();return true;
  case 'options':chartOptions();return true;
  case 'shortcuts':chartKeys();return true;
  case 'timezone':menu(b,[[0,'UTC'],[5,'PKT · UTC+5'],[-5,'UTC−5'],[1,'UTC+1'],[4,'UTC+4'],[8,'UTC+8'],[9,'UTC+9']].map(([num,name])=>btn('zone',num,name,s.tz===num?'active':'')).join(''));return true;
  case 'zone':s.tz=+v;put('tz',s.tz);rerender();return true;
  case 'grid':s.grid=!s.grid;put('grid',s.grid);rerender();return true;
  case 'scale':s.scale=s.scale===v?'Linear':v;put('scale',s.scale);rerender();return true;
  case 'indicator-fold':s.fold=!s.fold;render();return true;
  case 'indicators':indicatorDialog();return true;
  case 'study-tab':modalState.category=v;$$('[data-act="study-tab"]').forEach(z=>z.classList.toggle('active',z===b));$('#study-hits').scrollTop=0;studyResults();return true;
  case 'favorite':s.favorites=s.favorites.includes(id)?s.favorites.filter(t=>t!==id):[...s.favorites,id];put('favorites',s.favorites);studyResults();return true;
  case 'clear-study':case 'study':s.ind=k==='clear-study'?[]:s.ind.includes(id)?s.ind.filter(t=>t!==id):[...s.ind,id];s.hidden=s.hidden.filter(t=>s.ind.includes(t));saveStudies();studyResults();return true;
  case 'hide-study':s.hidden=s.hidden.includes(id)?s.hidden.filter(t=>t!==id):[...s.hidden,id];saveStudies();closeModal();return true;
  case 'edit-study':editStudy(v);return true;
  case 'erase-study':s.ind=s.ind.filter(t=>t!==id);s.hidden=s.hidden.filter(t=>t!==id);saveStudies();closeModal();return true;
  case 'reset-study':delete s.params[id];saveStudies();editStudy(id);return true;
  case 'templates':templates();return true;
  case 'remove-template':s.templates.splice(+v,1);put('templates',s.templates);templates();return true;
  case 'use-template':{const t=s.templates[+v];s.ind=[...t.ids];s.params=structuredClone(t.params);s.hidden=[...t.hidden];saveStudies();closeModal();return true}
  case 'preset':s.ind=v.split(',');s.hidden=[];saveStudies();closeModal();return true;
  case 'replay':
   if(s.playback)stopPlay();else{s.playback={book:plot.book,pos:Math.max(10,plot.n-50),count:plot.n,timer:null};s.offset=0}
   render();return true;
  case 'play':playPause();return true;
  case 'rewind':playTo(s.playback.pos-1);return true;
  case 'forward':playTo(s.playback.pos+1);return true;
  case 'speed':s.replaySpeed=s.replaySpeed===4?.5:s.replaySpeed*2;b.textContent=s.replaySpeed+'×';if(s.playback.timer){playPause();playPause()}return true;
  case 'more':menu(b,[
   ['multi','Grid2x2','Multi-chart'],['paper','Wallet','Paper trading'],['backtest','History','Strategy tester'],['tv','ChartNoAxesCombined','TradingView chart'],['indicators','Activity','Indicators'],['options','Settings','Chart settings'],['notes-modal','NotebookPen','Symbol notes'],['candle-modal','Table2','Candle data'],['newalert','BellPlus','Price alert'],['replay','Rewind','Bar replay'],['undo','Undo2','Undo'],['redo','Redo2','Redo'],['download','Camera','Save chart image'],['expand','Maximize','Toggle full screen'],['templates','PanelsTopLeft','Templates'],['data','Database','Market data']
  ].map(([key,i,n])=>btn(key,'',icon(i,18)+n)).join(''));return true;
 }
 return false
}
document.addEventListener('input',e=>{
 if(e.target.id==='study-search'){studyResults();$('#study-hits').scrollTop=0}
 if(['symbol-notes','mobile-notes'].includes(e.target.id)){put('notes.'+s.id,e.target.value);if(e.target.id==='mobile-notes'&&$('#symbol-notes'))$('#symbol-notes').value=e.target.value}
 if(e.target.id==='progress')playTo(+e.target.value)
});
document.addEventListener('keydown',e=>{
 if(e.target.matches('input,textarea,select')||dialog.open||!plot)return;
 const k=e.key.toLowerCase();
 if(e.ctrlKey||e.metaKey){if(k==='y'){e.preventDefault();plot.redo()}return}
 if(e.altKey&&['h','t'].includes(k)){e.preventDefault();plot.setTool(k==='h'?'level':'line');return}
 if(['1','3','5'].includes(k)&&tfOptions().includes(k+'m')){stopPlay();setIntervalView(k+'m');render()}
 if(k==='i')indicatorDialog();
 if(k==='f'){s.expanded=!s.expanded;render()}
 if(k==='r')studioAction('replay')
});
