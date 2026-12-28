'use strict';
// Client-side simulation. No broker, private endpoints, or order transport.
const funds={USD:10000,PKR:1000000,JPY:1000000,GBP:10000,AUD:10000,CAD:10000,CHF:10000};
const wallet=(unit,initial=funds[unit])=>({unit,initial,cash:initial,realized:0,fees:0,positions:{},orders:[],fills:[],seq:0});
const keyOf=o=>o.kind+'.'+o.id;
const positive=x=>Number.isFinite(x)&&x>0;
const within=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
const hits=(o,p)=>o.type==='Market'||(o.side==='Buy'?p<=o.limit:p>=o.limit);
const reserved=(a,side,key)=>a.orders.reduce((n,x)=>n+(x.side===side?(side==='Buy'?x.qty*x.limit*(1+x.fee/100):key===keyOf(x)?x.qty:0):0),0);
function orderError(a,o,p){
 if(!(o.kind==='kraken'&&pairs[o.id]||o.kind==='metal'&&metals[o.id]))return 'No eligible source for this instrument.';
 if(!byId[o.id]||byId[o.id].unit!==a.unit||!['Buy','Sell'].includes(o.side)||!['Market','Limit'].includes(o.type))return 'Check symbol and order type.';
 if(!positive(p))return 'A fresh quote is required.';
 if(!within(o.qty,1e-8,1e10)||!within(o.fee,0,5))return 'Review quantity and fee.';
 if(o.type==='Limit'&&!within(o.limit,1e-8,1e12))return 'Enter a positive limit price.';
 const key=keyOf(o),cost=(hits(o,p)?p:o.limit)*o.qty*(1+o.fee/100);
 if(o.side==='Buy'&&cost>a.cash-reserved(a,'Buy')+1e-10)return 'Insufficient virtual cash.';
 if(o.side==='Sell'&&o.qty>(a.positions[key]?.qty||0)-reserved(a,'Sell',key)+1e-12)return 'You can only sell available units held on this feed.';
 return ''
}
function fillVirtual(a,o,price){
 const key=keyOf(o),p=a.positions[key]||{id:o.id,kind:o.kind,qty:0,basis:0},value=o.qty*price,fee=value*o.fee/100;
 let profit=null;
 if(o.side==='Buy'){
  a.cash=Math.max(0,a.cash-value-fee);p.basis+=value+fee;p.qty+=o.qty;a.positions[key]=p
 }else{
  const basis=p.basis*o.qty/p.qty;
  profit=value-fee-basis;a.realized+=profit;a.cash+=value-fee;p.basis-=basis;p.qty-=o.qty;
  if(p.qty<1e-12)delete a.positions[key]
 }
 a.fees+=fee;a.fills.unshift({...o,price,at:Date.now(),commission:fee,profit});
 return 'filled'
}
function placeVirtual(a,o,p){
 const error=orderError(a,o,p);if(error)throw Error(error);
 const next={...o,number:++a.seq,created:Date.now()};
 if(hits(next,p))return fillVirtual(a,next,p);
 a.orders.push(next);return 'pending'
}
function clearVirtual(a,lookup){
 let n=0;
 for(const o of a.orders.slice()){
  const p=lookup(o);
  if(!positive(p)||!hits(o,p))continue;
  a.orders.splice(a.orders.indexOf(o),1);fillVirtual(a,o,p);n++
 }
 return n
}
const defaultsLab={algo:'EMA',fast:9,slow:21,period:14,lower:30,upper:70,signal:9,capital:10000,size:90,fee:.1,slip:.03,stop:0,take:0,depth:500};
function ruleSignals(rows,p){
 const c=rows.map(b=>b.c),{algo,fast,slow,upper,lower,period,signal}=p;
 let warm=slow,a,b;
 const ok=n=>Number.isInteger(n)&&within(n,2,300);
 if(algo==='RSI'){
  if(!ok(period)||!within(lower,1,98)||!within(upper,2,99)||lower>=upper)throw Error('Check the RSI period and levels.');
  warm=period+1;a=rsi(c,period)
 }else if(algo==='Channel'){
  if(!ok(period))throw Error('Choose a period between 2 and 300.');warm=period
 }else{
  if(!['EMA','SMA','MACD'].includes(algo)||!ok(fast)||!ok(slow)||fast>=slow)throw Error('The fast period must be shorter than the slow period.');
  const ma=algo==='SMA'?sma:ema;
  a=ma(c,fast);b=ma(c,slow);
  if(algo==='MACD'){
   if(!ok(signal))throw Error('Check the signal period.');
   a=a.map((v,i)=>v-b[i]);b=ema(a,signal);warm+=signal
  }
 }
 if(rows.length<warm+3)throw Error('Too few completed bars. Use shorter periods or more history.');
 const signals=c.map((z,i)=>{
  if(i<warm)return 0;
  if(algo==='Channel'){
   const h=rows.slice(i-period,i);
   return z>Math.max(...h.map(r=>r.h))?1:z<Math.min(...h.map(r=>r.l))?-1:0
  }
  const r=algo==='RSI';
  return a[i-1]<=(r?lower:b[i-1])&&a[i]>(r?lower:b[i])?1:a[i-1]>=(r?upper:b[i-1])&&a[i]<(r?upper:b[i])?-1:0
 });
 return {warm,signals}
}
function runSimulation(rows,p){
 if(!within(p.capital,1,1e10)||!within(p.size,.01,100)||![p.fee,p.slip].every(x=>within(x,0,5))||!within(p.stop,0,99)||!within(p.take,0,1000))throw Error('Check capital, position size and costs.');
 if(!rows.length||!rows.every((b,i)=>Number.isFinite(b.t)&&(!i||rows[i-1].t<b.t)&&[b.o,b.h,b.l,b.c].every(positive)&&b.h>=Math.max(b.o,b.c)&&b.l<=Math.min(b.o,b.c)))throw Error('Valid OHLC prices are required.');
 const {warm,signals}=ruleSignals(rows,p),f=p.fee/100,sl=p.slip/100;
 let cash=p.capital,peak=cash,dd=0,pos=null;
 const trades=[],curve=[],start=warm+1,ref=rows[start].o*(1+sl)*(1+f);
 function close(price,i,reason){
  const exit=price*(1-sl),proceeds=exit*pos.qty*(1-f),net=proceeds-pos.cost;
  trades.push({...pos,exit,reason,net,end:rows[i].t,percent:100*net/pos.cost,fees:(pos.entry+exit)*pos.qty*f});
  cash+=proceeds;pos=null
 }
 for(let i=start;i<rows.length;i++){
  const b=rows[i],sig=signals[i-1]; // signal only on the previous close
  if(pos&&sig===-1)close(b.o,i,'Signal');
  if(!pos&&sig===1){
   const cost=cash*p.size/100,entry=b.o*(1+sl);
   pos={entry,qty:cost/((1+f)*entry),cost,begin:b.t};cash-=cost
  }
  if(pos){
   const stop=pos.entry*(1-p.stop/100),target=pos.entry*(1+p.take/100);
   if(p.stop&&b.o<=stop)close(b.o,i,'Stop gap');
   else if(p.take&&b.o>=target)close(b.o,i,'Target gap');
   else if(p.stop&&b.l<=stop)close(stop,i,'Stop');
   else if(p.take&&b.h>=target)close(target,i,'Target');
   else if(i===rows.length-1)close(b.c,i,'End')
  }
  const value=cash+(pos?pos.qty*b.c:0),hold=p.capital*b.c*(i===rows.length-1?(1-sl)*(1-f):1)/ref;
  peak=Math.max(value,peak);dd=Math.max(dd,100*(1-value/peak));curve.push({t:b.t,value,hold})
 }
 return {trades,curve,dd,cash,net:cash-p.capital,total:100*(cash/p.capital-1),benchmark:100*(last(curve).hold/p.capital-1),wins:trades.filter(t=>t.net>0).length,warm:start}
}
