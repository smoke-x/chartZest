'use strict';
// Routing never reads or reuses numbers from cross-origin TradingView frames.
function coverageLine(id){
 const kind=feedSource(id);
 if(kind==='reference')return 'Frankfurter · Daily reference rate. No intraday prices or paper fills.';
 if(kind==='psx')return 'PSX quotes are unavailable in ChartZest. View prices on the exchange portal.';
 if(kind==='metal')return 'Gold API quote · Indicative TradingView chart. Prices and times may differ.';
 if(kind==='kraken')return 'Kraken spot · ChartZest indicators, paper trades and historical tests.';
 if(kind==='snapshot'||kind==='daily')return sourceName(kind)+' · Historical candles only.';
 if(isUS(id))return 'TradingView · Delayed US price chart. No ChartZest quote feed.';
 if(byId[id].group==='Commodities')return 'TradingView · Energy CFD. Check the provider’s chart for price status.';
 return 'TradingView · Data may be delayed or restricted by the provider.'
}
function psxLink(id){
 return `<a class="btn access-link" href="${psxURL(id)}" target="_blank" rel="noopener noreferrer">Open PSX portal</a>`
}
function accessPanel(id,mini=false){
 const m=byId[id],rate=id==='USDPKR';
 return `<div class="access-panel ${mini?'small-panel':''}">
 ${rate?`<div class="ref-content" data-reference="${id}">${referencePanel(id)}</div>`:`<div class="exchange-message">
 ${badge(m,mini?32:52)}<h2>${m.name}</h2>
 <p>${mini?'PSX prices are available on the exchange website.':'ChartZest has no licensed PSX price feed. Open the official exchange website to check this market.'}</p>
 ${psxLink(id)}</div>`}</div>`
}
function referencePanel(id){
 const q=ticker[id],m=quote(id);
 if(!q)return `<div class="exchange-message">${badge(m,36)}<h2>USD/PKR</h2><p>${errors[id]||!navigator.onLine?'Daily reference rates unavailable.':'Loading daily reference rates…'}</p>${btn('ref-retry','','Retry','btn')}</div>`;
 const v=q.history,hi=Math.max(...v),lo=Math.min(...v),span=hi-lo||1;
 const d=v.map((val,i)=>(i?'L':'M')+(i*600/Math.max(1,v.length-1)).toFixed(2)+' '+(142-(val-lo)/span*134).toFixed(2)).join(' ');
 return `<div class="ref-price"><span class="tag">Daily reference</span><h2>${price(m)} PKR</h2>
 <span class="${changeClass(m)}">${deltaText(m)} ${v.length>1?'since prior observation':''}</span></div>
 ${v.length>1?`<svg aria-label="USD to PKR daily rates" role="img" viewBox="0 0 600 150" preserveAspectRatio="none"><path d="${d}" stroke="currentColor" stroke-linejoin="round" vector-effect="non-scaling-stroke" fill="none" stroke-width="2"/></svg>`:''}
 <div class="row between"><small>${q.from}</small><small>${q.asOf}</small></div>
 <p>Frankfurter · Daily rates for reference only.</p>`
}
function hybridView(){
 const m=current(),id=m.id,home=s.page==='overview',embedded=canEmbed(id);
 const note=isUS(id)?'Delayed · US stocks':metals[id]?'OANDA chart':embedded?'Provider chart':m.group==='PSX'?'External prices':'Daily data';
 const title=home?btn('nav','charts',icon('Maximize2',16)+'Open chart','btn primary','Open full chart'):btn('data','',icon('Database',15)+'Sources','btn','Market data');
 return `<section id="workspace" class="tv-mode hybrid ${home?'card compact-chart':'main-chart'}" aria-label="${m.name} chart workspace">
 <div class="tv-bar">
 ${btn('search','pick',badge(m,22)+'<strong>'+id+'</strong>','symbol-pick','Change chart symbol')}
 ${embedded?periodButtons():''}
 <div class="spacer"></div>${title}
 ${!home?starButton(m):''}</div>
 <div class="source-banner"><span>${note}${embedded?' · '+tvSymbol(m):''}</span>
 ${metals[id]?`<div class="row metal-live">Gold API <span data-spot="${id}">${spotPrice(id)}</span></div>${btn('paper','','Paper trade','textbtn')}`:''}
 </div>
 ${embedded?`<div class="tv-container" id="widget-body"><p id="tv-status" role="status">Opening TradingView…</p></div>`:accessPanel(id)}
 <div class="tv-byline"><span>${coverageLine(id)}</span>
 ${embedded?`<a href="${fullTV(m)}" target="_blank" rel="noopener noreferrer">Open TradingView</a>${ib('tv-reload','','RefreshCw','Reload provider chart','',15)}`:''}</div>
 </section>`
}
function leaders(){
 const up=s.mode==='Gainers';
 const list=Object.keys(pairs).filter(connected).map(chartQuote).filter(m=>hasDelta(m)&&!m.stale&&(up?m.change>0:m.change<0)).sort((a,b)=>up?b.change-a.change:a.change-b.change).slice(0,5);
 return list.map(m=>btn('result',m.id,marketRow(m,true)+spark(m,'mov'+m.id)+`<span class="tab-price">${price(m)}</span>${changeBadge(m)}`,'leader')).join('')||empty('Activity','No current '+s.mode.toLowerCase()+' to show.')
}
function highlights(){
 return `<div class="card movers"><div class="section-head"><h2>Market movers</h2><div class="seg">${['Gainers','Losers'].map(o=>btn('movers',o,o,s.mode===o?'active':'')).join('')}</div></div>
 <div class="leaders">${leaders()}</div></div>
 <div class="card heatmap"><div class="section-head"><h2>US stock heatmap <small>Delayed</small></h2>${btn('filter','Stocks','All stocks','textbtn')}</div>
 <div class="us-map" id="us-map"></div></div>`
}
function loadHeatmap(){
 const root=$('#us-map');if(!root)return;
 root.classList.add('tradingview-widget-container');
 root.innerHTML=`<div class="tradingview-widget-container__widget"></div><div class="tradingview-widget-copyright"><a href="https://www.tradingview.com/heatmap/stock/" target="_blank" rel="noopener nofollow"><span class="blue-text">Stock Heatmap by TradingView</span></a></div>`;
 const code=document.createElement('script');
 code.src='https://s3.tradingview.com/external-embedding/embed-widget-stock-heatmap.js';code.async=true;
 code.textContent=JSON.stringify({dataSource:'SPX500',blockSize:'market_cap_basic',blockColor:'change',grouping:'sector',locale:'en',colorTheme:isDark()?'dark':'light',hasTopBar:false,isZoomEnabled:true,hasSymbolTooltip:true,isDataSetEnabled:false,isMonoSize:false,width:'100%',height:'100%'});
 const fallback=()=>{if(root.isConnected&&!root.querySelector('iframe'))root.innerHTML=empty('WifiOff','TradingView heatmap unavailable. Select a stock to open its chart.')};
 code.onerror=fallback;root.append(code);setTimeout(fallback,15000)
}
