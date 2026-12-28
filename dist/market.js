'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
function get(key,fallback){try{return JSON.parse(localStorage.getItem('cz.'+key))??fallback}catch{return fallback}}
function put(key,val){try{localStorage.setItem('cz.'+key,JSON.stringify(val))}catch{}}
const icon=(s,w=18,cls='')=>`<svg class="i ${cls}" width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[s]||''}</svg>`
const escapeText=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const num=(x,d=2)=>Number(x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const signed=(x,d=2)=>(x>=0?'+':'−')+num(Math.abs(x),d);
const pct=x=>signed(x)+'%';
const compact=x=>Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:2}).format(x)
const classes=['All','Stocks','Crypto','Forex','Indices','Commodities','PSX','Funds','Bonds'];
// Instrument metadata only. No fallback prices or percentage changes.
const catalog=[
['SPX','S&P 500','Indices','#ef3446','S&P','US'],
['NDX','Nasdaq 100','Indices','#00a8c4','N','US'],
['DJI','Dow Jones','Indices','#1763bf','DJ','US'],
['BTCUSD','Bitcoin','Crypto','#f7931a','₿','BTC',2,90],
['ETHUSD','Ethereum','Crypto','#6177e6','Ξ','ETH',2,80],
['SOLUSD','Solana','Crypto','#151526','S','SOL',2,48543],
['XRPUSD','XRP','Crypto','#202637','X','XRP',4,58],
['DOGEUSD','Dogecoin','Crypto','#c19a3f','Ð','DOGE',4,2],
['ADAUSD','Cardano','Crypto','#3153e0','A','ADA',4,257],
['BNBUSD','BNB','Crypto','#eead12','B','BNB',2,2710],
['AAPL','Apple','Stocks','#111217','A','NASDAQ'],
['MSFT','Microsoft','Stocks','#f2f4f8','M','NASDAQ'],
['NVDA','NVIDIA','Stocks','#76b900','N','NASDAQ'],
['TSLA','Tesla','Stocks','#e32238','T','NASDAQ'],
['GOOGL','Alphabet','Stocks','#f5f6f9','G','NASDAQ'],
['AMZN','Amazon','Stocks','#222b38','a','NASDAQ'],
['META','Meta Platforms','Stocks','#087cec','∞','NASDAQ'],
['NFLX','Netflix','Stocks','#101017','N','NASDAQ'],
['AMD','Advanced Micro Devices','Stocks','#1c2537','A','NASDAQ'],
['JPM','JPMorgan Chase','Stocks','#1c5793','JP','NYSE'],
['V','Visa','Stocks','#24318d','V','NYSE'],
['DIS','Walt Disney','Stocks','#135397','D','NYSE'],
['EURUSD','Euro / US Dollar','Forex','#2149a5','€','EUR',5],
['GBPUSD','Pound / US Dollar','Forex','#17439c','£','GBP',5],
['USDJPY','US Dollar / Yen','Forex','#eee','¥','JPY',3],
['AUDUSD','Australian Dollar / US Dollar','Forex','#1248a1','AU','AUD',5],
['USDCHF','US Dollar / Swiss Franc','Forex','#ef3152','CH','CHF',5],
['USDCAD','US Dollar / Canadian Dollar','Forex','#df3543','CA','CAD',5],
['EURGBP','Euro / Pound','Forex','#2149a5','EU','EUR',5],
['EURJPY','Euro / Yen','Forex','#2149a5','EU','EUR',3],
['EURCHF','Euro / Swiss Franc','Forex','#2149a5','EU','EUR',5],
['EURAUD','Euro / Australian Dollar','Forex','#2149a5','EU','EUR',5],
['EURCAD','Euro / Canadian Dollar','Forex','#2149a5','EU','EUR',5],
['AUDJPY','Australian Dollar / Yen','Forex','#1248a1','AU','AUD',3],
['USDPKR','US Dollar / Rupee','Forex','#006239','PK','PKR'],
['XAUUSD','Gold','Commodities','#ffbf32','Au','Spot'],
['XAGUSD','Silver','Commodities','#96a4bb','Ag','Spot'],
['XPTUSD','Platinum','Commodities','#7588a2','Pt','Spot'],
['XPDUSD','Palladium','Commodities','#6f6e7a','Pd','Spot'],
['HGUSD','Copper','Commodities','#ac5832','Cu','Copper',4],
['BRENT','Brent crude oil','Commodities','#33394d','Br','Brent'],
['NATGAS','Natural gas','Commodities','#3f78b4','NG','Gas',3],
['WTI','WTI crude oil','Commodities','#202a38','Oil','WTI'],
['KSE100','KSE 100','PSX','#007844','PK','PSX'],
['HBL','Habib Bank','PSX','#00978b','HBL','PSX'],
['OGDC','Oil & Gas Development','PSX','#1267a5','OG','PSX'],
['MEBL','Meezan Bank','PSX','#61248a','M','PSX'],
['SPY','SPDR S&P 500 ETF','Funds','#334781','SP','NYSE Arca'],
['QQQ','Invesco QQQ','Funds','#2273b3','Q','NASDAQ'],
['US10Y','US 10Y yield','Bonds','#244ca3','10Y','US',3],
['US02Y','US 2Y yield','Bonds','#244ca3','2Y','US',3],
['UKX','FTSE 100','Indices','#3a4e84','UK','GB'],
['DAX','DAX 40','Indices','#2d313c','DE','DE'],
['N225','Nikkei 225','Indices','#d32348','JP','JP']
].map(([id,name,group,bg,mono,venue,d=2,coin])=>({id,name,group,bg,mono,venue,d,coin,unit:group==='PSX'?'PKR':group==='Bonds'?'%':group==='Indices'?'pts':group==='Forex'?id.slice(3):'USD'}))
const byId=Object.fromEntries(catalog.map(x=>[x.id,x]));
const titleFor=m=>m.group==='Crypto'?m.name+' / US Dollar':m.group==='Commodities'&&m.venue==='Spot'?m.name+' / US Dollar':m.name;
const marketTitle=m=>m.group==='Forex'?m.id.slice(0,3)+'/'+m.id.slice(3):m.name;
const shortTitle=m=>m.group==='Crypto'?m.venue:m.group==='Forex'?m.id.slice(0,3)+'/'+m.id.slice(3):m.id;
const iconsById={
BTCUSD:'<g transform="rotate(14 16 16)" fill="#fff"><path d="M10 7h9c7 0 8 7 3.5 9 5.6 2.1 3.8 9-3.8 9H8v-3l2-.1q1 0 1-1V11q0-1-1-1H8V7zm6 3v5c6.5.6 6.5-5.2 0-5zm0 7.6V23c7.9.4 7.9-5.7 0-5.4z"/><path d="M13 4h2v5h-2zm4 0h2v5h-2zm-4 20h2v4h-2zm4 0h2v4h-2z"/></g>',
ETHUSD:'<path fill="#fff" d="M16 3 8.5 16 16 20.5 23.5 16ZM8.5 17.7 16 29l7.5-11.3-7.5 4.5z"/><path fill="#a9c1ff" d="m16 3 7.5 13-7.5 4.5zm0 19.2 7.5-4.5L16 29Z"/>',
NDX:'<path fill="white" d="M4 23 9 9h4L8 23zm7 0 5-14h5l-5 14zm8 0 5-14h4l-5 14z"/><path d="m9 9 4 14h4l-4-14zm8 0 4 14h3L21 9z" fill="#99e9f2"/>',
NVDA:'<path d="M4 16q12-13 24-3v7q-12 9-24-4zm4 0q7.8 9 17 2l-2-2q-6 5-11 0 4-4 8 0l2-2q-7-5-14 2" fill="white"/><circle cx="16" cy="16" r="1.7" fill="white"/>',
AAPL:'<path fill="white" d="M22 16c0-2 1-3.7 3-4.9C21 6.4 17 10 16 10S11 7.4 8.2 10.4C4 15.2 9.3 26.3 12.7 26c3.3-.5 2.9-1.5 6.7-.1 2.6.9 5.5-4.4 6.1-6.1-2.1-.7-3.5-2.3-3.5-3.8M16 9q.4-5.2 5-5.6Q21 8 16 9"/>',
MSFT:'<path d="M7 7h8.4v8.4H7Z" fill="#f35325"/><path d="M16.6 7H25v8.4h-8.4Z" fill="#80bc06"/><path d="M7 16.6h8.4V25H7Z" fill="#05a6f0"/><path d="M16.6 16.6H25V25h-8.4Z" fill="#ffba08"/>',
TSLA:'<path fill="white" d="M5 8q11-4.7 22 0l-1 1q-10-4-20 0zm2 2q4-2 7.5-1.6L16 11l1.5-2.6Q21 8 25 10l-2 3-4-2-3 16-3-16-4 2Z"/>',
GOOGL:'<path d="M22.5 10A9 9 0 0 0 8.7 11" stroke="#eb4536" stroke-width="4"/><path d="M9 11a9 9 0 0 0-1 9" stroke="#fabd05" stroke-width="4"/><path d="M8 20a9 9 0 0 0 14.5 2" stroke="#34a751" stroke-width="4"/><path d="M22.5 22q3-3 2-6H16" stroke="#4285f4" stroke-width="4"/>',
SOLUSD:'<path d="M10 8h16l-4 4H6Z" fill="#54edbe"/><path d="M6 14h16l4 4H10Z" fill="#65c8eb"/><path d="M10 20h16l-4 4H6Z" fill="#b887ff"/>',
XAUUSD:'<path d="M5 23l3-7h7l-2 7zm10 0 2-7h8l3 7zm-4-9 2.7-6h5.7l2.6 6Z" fill="#fff"/>'
}
function badge(m,size=32){
 if(m.group==='Forex')return `<span class="flags" style="--sz:${size}px"><b class="flag ${m.id.slice(0,3)}"></b><b class="flag ${m.id.slice(3)}"></b></span>`
 let glyph=iconsById[m.id]||`<text x="16" y="17" font-family="Arial,sans-serif" font-size="${m.mono.length>2?10.5:m.mono.length===2?13:18}" font-weight="bold" fill="white" text-anchor="middle" dominant-baseline="middle">${m.mono}</text>`
 return `<svg aria-hidden="true" class="brandicon" width="${size}" height="${size}" viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="16" fill="${m.bg}"/>${glyph}</svg>`
}
function spark(m,uid){
 const pts=m.history||[];
 if(pts.length<2||!pts.every(Number.isFinite))return '<span class="spark"></span>';
 const hi=Math.max(...pts),lo=Math.min(...pts),path=pts.map((v,i)=>(i?'L':'M')+(i*108/(pts.length-1))+' '+(3+(hi-v)/((hi-lo)||1)*37).toFixed(1)).join(' ')
 return `<svg viewBox="0 0 108 48" preserveAspectRatio="none" class="spark ${pts.at(-1)>=pts[0]?'up':'down'}" aria-hidden="true"><defs><linearGradient id="s${uid}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".2"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><path d="${path}V48H0Z" fill="url(#s${uid})"/><path d="${path}" stroke="currentColor" stroke-width="1.7" vector-effect="non-scaling-stroke" fill="none" stroke-linejoin="round"/></svg>`
}
