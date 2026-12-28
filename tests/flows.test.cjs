const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const src=['market','plot','technicals','feeds','engine'].map(f=>fs.readFileSync(__dirname+'/../dist/'+f+'.js','utf8')).join('\n');
const {wallet,placeVirtual,clearVirtual,runSimulation,defaultsLab,byId,fixtureBars,record,barsFor,resample,cleanBars,ruleSignals}=vm.runInNewContext(src+'\n'+fs.readFileSync(__dirname+'/fixture.cjs','utf8')+'\n;({wallet,placeVirtual,clearVirtual,runSimulation,defaultsLab,byId,fixtureBars,record,barsFor,resample,cleanBars,ruleSignals})');
const eq=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' != '+b);
let a=wallet('USD',1000),order={id:'BTCUSD',kind:'kraken',side:'Buy',type:'Market',fee:1,qty:2};
assert.throws(()=>placeVirtual(a,order,NaN));
assert.throws(()=>placeVirtual(a,{...order,id:'HBL'},100));
placeVirtual(a,order,100);eq(a.cash,798);
assert.throws(()=>placeVirtual(a,{...order,side:'Sell',kind:'demo'},100));
placeVirtual(a,{...order,qty:1,side:'Sell'},110);eq(a.realized,7.9);
placeVirtual(a,{...order,qty:1,side:'Sell',type:'Limit',limit:120},111);
assert.throws(()=>placeVirtual(a,{...order,qty:1,side:'Sell'},115));
assert.equal(clearVirtual(a,()=>undefined),0);
assert.equal(clearVirtual(a,()=>118),0);
assert.equal(clearVirtual(a,()=>121),1);eq(a.realized,26.69);eq(a.cash,1026.69);
placeVirtual(a,{...order,qty:10,type:'Limit',limit:100},102);
assert.throws(()=>placeVirtual(a,order,100));clearVirtual(a,()=>90);eq(a.cash,117.69);
console.log('Simulated cash, fees, limit reserves, price improvement, missing prices, wallet and feed isolation passed.');
const raw=Array.from({length:16},(_,i)=>[i*60,100,102,98,101,0,3]);
const rec=record('BTCUSD','1m');rec.raw=cleanBars(raw,1);
for(const n of [1,3,5]){
 const r=barsFor('BTCUSD',n+'m',true,'kraken');
 if(n===5){record('BTCUSD','5m').raw=resample(rec.raw,1,5);record('BTCUSD','5m').sets={}}
 const a=barsFor('BTCUSD',n+'m',true,'kraken');
 assert.equal(a.length,15/n);eq(a[0].v,3*n);eq(a.at(-1).t,(15-n)*60000)
}
assert.throws(()=>cleanBars([...raw.slice(0,3),...raw.slice(4)],1));
console.log('1m, 3m, 5m OHLCV and exclusion of the forming candle passed.');
for(const algo of ['EMA','SMA','RSI','MACD','Channel']){
 const p={...defaultsLab,algo},rows=fixtureBars(byId.BTCUSD,'5m').slice(-500),r=runSimulation(rows,p);
 eq(r.net,r.trades.reduce((n,x)=>n+x.net,0));eq(r.cash,r.curve.at(-1).value);
 assert(r.dd>=0&&r.dd<=100);
 const sig=ruleSignals(rows,p).signals;
 assert.deepEqual(sig.slice(0,400),ruleSignals(rows.slice(0,400),p).signals);
 for(const t of r.trades){const j=rows.findIndex(b=>b.t===t.begin);assert.equal(sig[j-1],1);eq(t.entry,rows[j].o*1.0003)}
}
const rows=[10,10,11,12,10].map((c,t)=>({c,t,o:c,l:c,h:c}));
rows[3].l=10;rows[3].h=14;
const test=runSimulation(rows,{...defaultsLab,algo:'Channel',period:2,fee:0,slip:0,stop:5,take:5});
assert.equal(test.trades[0].reason,'Stop');eq(test.trades[0].exit,11.4);eq(test.dd,4.5);
console.log('All 5 presets, causal signals, next-open prices, trade reconciliation, simultaneous stop and target passed.');
