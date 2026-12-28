'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=['market','plot','technicals','engine','feeds','paper','coverage'].map(k=>fs.readFileSync(__dirname+'/../dist/'+k+'.js','utf8')).join('\n');
const state={remote:{},tz:0}, net={onLine:true}, storage=new Map();
const ctx={s:state,navigator:net,document:{addEventListener(){},hidden:true},window:{addEventListener(){}},localStorage:{getItem:k=>storage.get(k)??null}};
const {catalog,byId,pairs,metals,ticker,feedSource,feedStatus,canEmbed,psxURL,chartQuote,readTickers,saveQuote,validPaper,executable,acceptReference,record,barsFor,streamBar,subscriptions,wallet,loadAccounts,placeVirtual,clearVirtual,acceptStream}=vm.runInNewContext(src+
'\n;({catalog,byId,pairs,metals,ticker,feedSource,feedStatus,canEmbed,psxURL,chartQuote,readTickers,saveQuote,validPaper,executable,acceptReference,record,barsFor,streamBar,subscriptions,wallet,loadAccounts,placeVirtual,clearVirtual,acceptStream})',ctx);
assert.equal(catalog.length,54);
assert.equal(Object.keys(pairs).filter(k=>byId[k].group==='Forex').length,12);
assert.equal(Object.keys(metals).length,5);
for(const {id} of catalog){
 assert.equal(byId[id].price,undefined);
 assert.equal(chartQuote(id).empty,true);
 assert.equal(chartQuote(id).change,null);
 assert.equal(barsFor(id,'5m').length,0);
 assert.equal(validPaper(id),!!(pairs[id]||metals[id]));
 assert.equal(executable({id,kind:feedSource(id)}),undefined);
}
for(const id of ['KSE100','MEBL','HBL','OGDC']){
 assert.equal(feedSource(id),'psx');assert.equal(canEmbed(id),false);
 assert(psxURL(id).startsWith('https://dps.psx.com.pk/'));
 saveQuote(id,111,100);assert(chartQuote(id).empty);
}
for(const id of ['AAPL','SPY','WTI','SPX','US10Y']){
 assert.equal(feedSource(id),'widget'); assert(canEmbed(id));
 saveQuote(id,111,100); assert(chartQuote(id).empty)
}
const now=Date.now();
for(const value of [0,NaN,-1,undefined,Infinity])saveQuote('EURUSD',value,1);
saveQuote('EURUSD',10,1,now+1e6);
assert(chartQuote('EURUSD').empty);
readTickers({XXBTZUSD:{c:['101'],o:'100'},ZEURZUSD:{c:['1.2'],o:'1.1'},USDCHF:{c:['0.9'],o:'0.92'},XDGUSD:{c:['0.3'],o:'0.4'}},now-2000);
for(const id of ['BTCUSD','EURUSD','DOGEUSD','USDCHF'])assert(!chartQuote(id).empty);
assert(Math.abs(chartQuote('BTCUSD').change-1)<1e-8);
acceptStream({channel:'ticker',data:[{symbol:'EUR/USD',timestamp:new Date(now).toISOString(),last:1.21}]});
saveQuote('EURUSD',1.16,1.1,now-500);
assert.equal(chartQuote('EURUSD').price,1.21);
assert.equal(executable({id:'EURUSD',kind:'kraken'}),1.21);
assert.equal(executable({id:'EURUSD',kind:'metal'}),undefined);
const metal={id:'XAUUSD',kind:'metal',side:'Buy',type:'Limit',limit:200,fee:0,qty:1};
saveQuote(metal.id,210,null,now-70000,'Gold API');
assert(chartQuote(metal.id).stale);
assert.equal(chartQuote(metal.id).change,null);
assert.equal(executable(metal),undefined);
const a=wallet('USD');
saveQuote(metal.id,210,null,now-10,'Gold API');
assert.equal(placeVirtual(a,metal,executable(metal)),'pending');
saveQuote(metal.id,190,null,now,'Gold API');
net.onLine=false;assert(chartQuote(metal.id).stale);assert.equal(clearVirtual(a,executable),0);
net.onLine=true;assert.equal(clearVirtual(a,executable),1);assert.equal(a.fills[0].price,190);
assert.throws(()=>acceptReference([{date:'2001-01-01',base:'USD',quote:'GBP',rate:.8}]));
const day=date=>({date,base:'USD',quote:'PKR',rate:280});
acceptReference([day('2001-01-02'),{...day('2001-01-01'),rate:279},day('3050-01-01')]);
assert.equal(chartQuote('USDPKR').asOf,'2001-01-02');assert.equal(ticker.USDPKR.open,279);
assert(!canEmbed('USDPKR'));assert.equal(executable({id:'USDPKR',kind:'reference'}),undefined);
console.log('Routing, price-less catalog, timestamps, exchange aliases, reference rates and practice fills passed.');
const f=record('EURUSD','1m'),t=Math.floor(now/60000)*60000;
f.raw=[{t:t-60000,o:1,h:2,l:1,c:1.5,v:4}];subscriptions.set('EURUSD1',f);
const msg=(time,close,volume)=>({symbol:'EUR/USD',interval:1,interval_begin:new Date(time).toISOString(),open:1,high:2,low:1,close,volume});
const first=barsFor(f.id,'1m');
assert(streamBar(msg(t-60000,1.6,5)));assert.equal(first[0].c,1.5);
const updated=barsFor(f.id,'1m');assert.notEqual(updated,first);assert.equal(updated[0].c,1.6);
assert(streamBar(msg(t,1.8,2)));assert.equal(updated.length,1);assert.equal(barsFor(f.id,'1m').length,2);
assert(!streamBar(msg(t,1.7,1)));assert(!streamBar(msg(t,3,3)));
assert.equal(feedStatus(f.id,'1m'),'Kraken · Live');
net.onLine=false;assert.match(feedStatus(f.id,'1m'),/Stale/);net.onLine=true;
f.raw=[{t:t-120000,o:1,h:2,l:1,c:1.5,v:4}];f.next=999;
assert(!streamBar(msg(t,1.5,8)));assert.equal(f.next,0);assert.match(feedStatus(f.id,'1m'),/Stale/);
const old={USD:{...wallet('USD'),cash:7,fills:[{kind:'demo',id:'AAPL'}]},JPY:{...wallet('JPY'),cash:777,orders:[{kind:'kraken',id:'USDJPY'}]}};
const copy=JSON.stringify(old);storage.set('cz.practice3',copy);
assert.equal(loadAccounts().USD.cash,wallet('USD').cash);
assert.equal(loadAccounts().JPY.cash,777);
assert.equal(storage.get('cz.practice3'),copy);
console.log('Stream snapshots, gap detection, replay isolation and previous wallet separation passed.');
