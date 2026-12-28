'use strict';
// Each entry describes a real study, its lookback and the scale on which it is drawn.
const library={},tones=['#6b58ef','#ed9229','#2994db','#00a68e','#dc5485','#0078b7','#ae8022'];
function register(group,pane,rows){
 for(const [id,name,n,more={}] of rows){
  library[id]={id,name,group,n,pane,color:tones[Object.keys(library).length%tones.length],...more}
 }
}
register('Averages',false,[
 ['EMA','Exponential Moving Average',20,{color:'#6658f3'}],['SMA','Simple Moving Average',50,{color:'#258ee5'}],['WMA','Weighted Moving Average',20],['RMA','Smoothed Moving Average',14],['VWMA','Volume Weighted Moving Average',20],['VWAP','Volume Weighted Average Price',0,{color:'#278de5'}],['TWAP','Time Weighted Average Price',0],
 ['HMA','Hull Moving Average',16],['DEMA','Double Exponential Moving Average',20],['TEMA','Triple Exponential Moving Average',20],['ZLEMA','Zero Lag Exponential Moving Average',20],['TRIMA','Triangular Moving Average',20],['ALMA','Arnaud Legoux Moving Average',9],['LSMA','Least Squares Moving Average',25],['KAMA','Kaufman Adaptive Moving Average',10],['MCD','McGinley Dynamic',14],['RIB','Moving Average Ribbon',0,{extra:'EMA 10, 20, 50, 100, 200'}],['CROSS','Moving Average Cross',0,{extra:'SMA 50 and 200'}],['GMMA','Guppy Multiple Moving Average',0],['MED','Moving Median',20]
]);
register('Trend',false,[
 ['ST','Supertrend',10,{extra:'ATR multiplier 3'}],['ICH','Ichimoku Cloud',0,{extra:'9, 26, 52 · offset 26'}],['SAR','Parabolic SAR',0,{pts:true}],['PP','Pivot Points Standard',0,{extra:'Previous UTC day or bar'}],['FRACT','Williams Fractals',2,{pts:true}],['PHL','Pivot Points High Low',10,{pts:true}],['ALLIG','Williams Alligator',0,{extra:'13, 8, 5'}],['HI','Highest High',20],['LO','Lowest Low',20],['HL2','Median Price',0],['HLC3','Typical Price',0],['OHLC4','Average Price',0],['WCL','Weighted Close',0],['CE','Chandelier Exit',22],['VSTOP','Volatility Stop',20],['MID','Midpoint',14],['CKS','Chande Kroll Stop',10]
]);
register('Volatility',false,[
 ['BB','Bollinger Bands',20,{extra:'2 standard deviations',color:'#4376eb'}],['KC','Keltner Channels',20,{extra:'2 × ATR'}],['DC','Donchian Channels',20],['ENV','Moving Average Envelope',20,{extra:'2.5% bands'}],['ATRCH','ATR Channel',14],['LRC','Linear Regression Channel',50],['STARC','Stoller Average Range Channels',15]
]);
register('Momentum',true,[
 ['RSI','Relative Strength Index',14,{levels:[30,70],color:'#8661de'}],['MACD','Moving Average Convergence Divergence',0,{extra:'EMA 12, 26 · Signal 9',color:'#347df0'}],
 ['STOCH','Stochastic',14,{levels:[20,80]}],['STOCHRSI','Stochastic RSI',14,{levels:[20,80]}],['CCI','Commodity Channel Index',20,{levels:[-100,100]}],['MOM','Momentum',10],['ROC','Rate of Change',9],['WPR','Williams %R',14,{levels:[-80,-20]}],['CMO','Chande Momentum Oscillator',9,{levels:[-50,50]}],['AO','Awesome Oscillator',0,{hist:true}],['AC','Accelerator Oscillator',0,{hist:true}],['BOP','Balance of Power',0],['DPO','Detrended Price Oscillator',20],['PPO','Percentage Price Oscillator',0],['TRIX','Triple Exponential Average Oscillator',15],['TSI','True Strength Index',0],['UO','Ultimate Oscillator',0,{levels:[30,70]}],['FISH','Fisher Transform',9],['COP','Coppock Curve',10],['SMI','Stochastic Momentum Index',10],['SMIE','SMI Ergodic Indicator',0],['SMIO','SMI Ergodic Oscillator',0,{hist:true}],['RVI','Relative Vigor Index',10],['KST','Know Sure Thing',0],['PMO','Price Momentum Oscillator',0],['CMFISH','Inverse Fisher RSI',14],['RMI','Relative Momentum Index',14],['CRSI','Connors RSI',0,{levels:[10,90]}],['BBPWR','Bull Bear Power',13],['BULL','Bull Power',13],['BEAR','Bear Power',13],['RCI','Rank Correlation Index',9],['RCR','RCI Ribbon',0],['LRS','Linear Regression Slope',14]
]);
register('Trend',true,[
 ['ADX','Average Directional Index',14,{levels:[25]}],['DMI','Directional Movement Index',14],['DX','Directional Index',14],['AROON','Aroon Indicator',14],['ARO','Aroon Oscillator',14],['VI','Vortex Indicator',14],['CHOP','Choppiness Index',14,{levels:[38.2,61.8]}],['TREND','Trend Strength Index',14],['ER','Efficiency Ratio',10],['VB','Vertical Horizontal Filter',28]
]);
register('Volatility',true,[
 ['ATR','Average True Range',14],['NATR','Normalized ATR',14],['TR','True Range',0],['BBW','Bollinger Bandwidth',20],['BBP','Bollinger Bands %B',20,{levels:[0,1]}],['STDEV','Standard Deviation',20],['RNG','High Low Range',0],['AVGR','Average Bar Range',14],['UI','Ulcer Index',14],['MASS','Mass Index',25],['VOLAT','Relative Volatility Index',10,{levels:[20,80]}],['CV','Chaikin Volatility',10],['DD','Drawdown',50],['VAR','Rolling Variance',20]
]);
register('Volume',true,[
 ['VOL','Volume',0,{extra:'Price chart histogram'}],['OBV','On Balance Volume',0],['MFI','Money Flow Index',14,{levels:[20,80]}],['CMF','Chaikin Money Flow',20],['ADL','Accumulation Distribution Line',0],['CO','Chaikin Oscillator',0],['PVT','Price Volume Trend',0],['EFI','Elder’s Force Index',13],['EOM','Ease of Movement',14],['PVO','Percentage Volume Oscillator',0],['NVI','Negative Volume Index',0],['PVI','Positive Volume Index',0],['NV','Net Volume',0,{hist:true}],['UDV','Up Down Volume',0,{hist:true}],['VMA','Volume Moving Average',20],['RVOL','Relative Volume',20,{levels:[1]}],['VO','Volume Oscillator',0],['VROC','Volume Rate of Change',14],['QST','Qstick',14],['EMV','Volume Adjusted Range',14]
]);
const studyOf=id=>({...library[id],...s.params[id]});
const studyName=id=>id+(studyOf(id).n?' '+studyOf(id).n:'');
const last=a=>a[a.length-1],div=(a,b,z=0)=>b?a/b:z;
const lag=(a,n=1)=>a.map((v,i)=>a[Math.max(0,i-n)]),shift=(a,n)=>a.map((_,i)=>a[i-n]??NaN);
const diff=(a,n=1)=>a.map((v,i)=>i>=n?v-a[i-n]:0),sub=(a,b)=>a.map((v,i)=>v-b[i]),sum=a=>a.reduce((v,w)=>v+w,0),mean=a=>sum(a)/a.length;
const roll=(a,n,fn)=>a.map((_,i)=>fn(a.slice(Math.max(0,i-n+1),i+1)));
function sums(a,n){let r=0;return a.map((x,i)=>r+=x-(i>=n?a[i-n]:0))}
const sma=(a,n)=>sums(a,n).map((x,i)=>x/Math.min(i+1,n)),cum=a=>sums(a,a.length);
function ema(a,n,alpha=2/(n+1)){let v=a[0];return a.map(x=>v+=alpha*(x-v))}
function rma(a,n){let v=0;return a.map((x,i)=>v+=(x-v)/Math.min(i+1,n))}
const wma=(a,n)=>roll(a,n,k=>sum(k.map((v,i)=>v*(i+1)))*2/(k.length*(k.length+1)));
const highest=(a,n)=>roll(a,n,k=>Math.max(...k)),lowest=(a,n)=>roll(a,n,k=>Math.min(...k));
const std=(a,n)=>{const av=sma(a,n);return sma(a.map(x=>x*x),n).map((v,i)=>Math.sqrt(Math.max(0,v-av[i]*av[i])))};
const rate=(a,n)=>a.map((x,i)=>i<n?0:100*div(x-a[i-n],a[i-n]));
const above=x=>Math.max(0,x),below=x=>Math.max(0,-x);
const ratio=(up,dn)=>up.map((v,i)=>100*div(v,v+dn[i],.5));
const rsi=(a,n,step=1)=>{const d=diff(a,step);return ratio(rma(d.map(above),n),rma(d.map(below),n))};
function stats(k){
 const mid=(k.length-1)/2,mu=mean(k);
 let xy=0,xx=0,yy=0;
 k.forEach((v,i)=>{xy+=(v-mu)*(i-mid);xx+=(i-mid)**2;yy+=(v-mu)**2});
 return {slope:div(xy,xx),fit:mu+div(xy,xx)*mid,r:div(xy,Math.sqrt(xx*yy))}
}
function technical(data,def,tf){
 const {id,n}=def,mult=def.mult||(['ST','CE'].includes(id)?3:2);
 const h=data.map(b=>b.h),l=data.map(b=>b.l),o=data.map(b=>b.o),c=data.map(b=>b.c),v=data.map(b=>b.v);
 const d=diff(c),pc=lag(c),hl=sub(h,l),med=h.map((x,i)=>(x+l[i])/2),typ=h.map((x,i)=>(x+l[i]+c[i])/3);
 const tr=h.map((x,i)=>Math.max(x,pc[i])-Math.min(l[i],pc[i]));
 const atr=k=>rma(tr,k),mid=k=>{const low=lowest(l,k);return highest(h,k).map((x,i)=>(x+low[i])/2)};
 const sto=(a,b,g,k)=>{const hi=highest(b,k),lo=lowest(g,k);return a.map((x,i)=>100*div(x-lo[i],hi[i]-lo[i],.5))};
 const band=(base,width,f)=>[base,base.map((x,i)=>x+width[i]*f),base.map((x,i)=>x-width[i]*f)];
 const normalized=(a,b)=>a.map((x,i)=>div(x,b[i]));
 const sumsRatio=(a,b,k)=>normalized(sums(a,k),sums(b,k));
 const fixedBand=(a,off)=>a.map(x=>x*off);
 const rci=k=>roll(c,k,arr=>{const vals=[...arr].sort((a,b)=>a-b);return stats(arr.map(x=>(vals.indexOf(x)+vals.lastIndexOf(x))/2)).r*100});
 const ao=()=>sub(sma(med,5),sma(med,34));
 const flow=()=>c.map((x,i)=>v[i]*div(2*x-h[i]-l[i],hl[i]));
 const dual=(a,b)=>ema(ema(a,25),b);
 const efficiency=k=>normalized(diff(c,k).map(Math.abs),sums(d.map(Math.abs),k));
 const group=(a,k)=>[a,ema(a,k)];
 function calc(){
 switch(id){
  case 'EMA':return ema(c,n);
  case 'SMA':return sma(c,n);
  case 'RMA':return rma(c,n);
  case 'WMA':return wma(c,n);
  case 'VWMA':return sumsRatio(c.map((x,i)=>x*v[i]),v,n);
  case 'VWAP':case 'TWAP':{
   let a=0,b=0,prev=null;return typ.map((x,i)=>{
    const t=intervals[tf]<1440?Math.floor(data[i].t/86400000):0;if(prev!==t){a=b=0;prev=t}
    const vol=id==='VWAP'?v[i]:1;a+=x*vol;b+=vol;return div(a,b,x)
   })
  }
  case 'HMA':return wma(sub(fixedBand(wma(c,Math.floor(n/2)),2),wma(c,n)),Math.round(Math.sqrt(n)));
  case 'DEMA':case 'TEMA':{
   const a=ema(c,n),b=ema(a,n),e=ema(b,n);return a.map((x,i)=>id==='DEMA'?2*x-b[i]:3*(x-b[i])+e[i])
  }
  case 'ZLEMA':return ema(sub(fixedBand(c,2),lag(c,Math.floor((n-1)/2))),n);
  case 'TRIMA':return sma(sma(c,Math.ceil(n/2)),Math.floor(n/2)+1);
  case 'ALMA':return roll(c,n,arr=>{let a=0,b=0;arr.forEach((x,i)=>{const w=Math.exp(-.5*((i-.85*(arr.length-1))/(arr.length/6))**2);a+=x*w;b+=w});return a/b});
  case 'LSMA':case 'LRS':case 'TREND':return roll(c,n,arr=>stats(arr)[id==='LSMA'?'fit':id==='LRS'?'slope':'r']);
  case 'ER':return efficiency(n);
  case 'KAMA':{const e=efficiency(n);let y=c[0];return c.map((x,i)=>y+=(x-y)*(e[i]*(2/3-2/31)+2/31)**2)}
  case 'MCD':{let y=c[0];return c.map(x=>y+=div(x-y,n*(x/y)**4))}
  case 'GMMA':return [3,5,8,10,12,15,30,35,40,45,50,60].map(k=>ema(c,k));
  case 'RIB':return [10,20,50,100,200].map(k=>ema(c,k));
  case 'CROSS':return [sma(c,50),sma(c,200)];
  case 'MED':return roll(c,n,k=>{k.sort((a,b)=>a-b);return (k[Math.floor(k.length/2)]+k[Math.floor((k.length-1)/2)])/2});
  case 'ST':{
   const range=atr(n);let up=true,a=Infinity,b=-Infinity;
   const curve=med.map((x,i)=>{
    const hi=x+mult*range[i],lo=x-mult*range[i];
    a=hi<a||pc[i]>a?hi:a;b=lo>b||pc[i]<b?lo:b;
    if(up&&c[i]<b)up=false;else if(!up&&c[i]>a)up=true;
    return up?b:a
   });return [curve.map((x,i)=>x<=c[i]?x:NaN),curve.map((x,i)=>x>c[i]?x:NaN)]
  }
  case 'SAR':{
   let up=true,ep=h[0],y=l[0],a=.02;return c.map((x,i)=>{
    if(!i)return y;
    y+=a*(ep-y);y=up?Math.min(y,l[i-1],l[i-2]??l[i-1]):Math.max(y,h[i-1],h[i-2]??h[i-1]);
    if(up?l[i]<y:h[i]>y){y=ep;up=!up;a=.02;ep=up?h[i]:l[i]}
    else if(up?h[i]>ep:l[i]<ep){ep=up?h[i]:l[i];a=Math.min(a+.02,.2)}
    return y
   })
  }
  case 'ICH':{const a=mid(9),b=mid(26);return [a,b,shift(a.map((x,i)=>(x+b[i])/2),26),shift(mid(52),26),shift(c,-26)]}
  case 'PP':{
   let key,high,low,points=[NaN,NaN,NaN,NaN,NaN];
   const rows=c.map((x,i)=>{
    const k=intervals[tf]<1440&&data.length*intervals[tf]>=2880?Math.floor(data[i].t/86400000):i;
    if(key!==k){if(i){const p=(high+low+pc[i])/3;points=[p,p*2-low,p*2-high,p+high-low,p-high+low]}key=k;high=h[i];low=l[i]}
    else{high=Math.max(high,h[i]);low=Math.min(low,l[i])}
    return points
   });return points.map((_,k)=>rows.map(r=>r[k]))
  }
  case 'PHL':case 'FRACT':return [h.map((x,i)=>i>=n&&i+n<c.length&&x===Math.max(...h.slice(i-n,i+n+1))?x:NaN),l.map((x,i)=>i>=n&&i+n<c.length&&x===Math.min(...l.slice(i-n,i+n+1))?x:NaN)];
  case 'ALLIG':return [shift(rma(med,13),8),shift(rma(med,8),5),shift(rma(med,5),3)];
  case 'HI':return highest(h,n);
  case 'LO':return lowest(l,n);
  case 'HL2':return med;
  case 'HLC3':return typ;
  case 'OHLC4':return c.map((x,i)=>(x+o[i]+h[i]+l[i])/4);
  case 'WCL':return c.map((x,i)=>(x*2+h[i]+l[i])/4);
  case 'MID':return mid(n);
  case 'CE':case 'CKS':{
   const a=fixedBand(atr(n),id==='CE'?mult:1),hi=sub(highest(h,n),a),lo=lowest(l,n).map((x,i)=>x+a[i]);
   return id==='CE'?[hi,lo]:[highest(hi,9),lowest(lo,9)]
  }
  case 'VSTOP':{const a=atr(n);let up=true,ext=c[0],stop=ext-mult*a[0];return c.map((x,i)=>{
   ext=up?Math.max(ext,x):Math.min(ext,x);stop=up?Math.max(stop,ext-mult*a[i]):Math.min(stop,ext+mult*a[i]);
   if(up?x<stop:x>stop){up=!up;ext=x;stop=x+(up?-mult:mult)*a[i]}return stop
  })}
  case 'BB':return band(sma(c,n),std(c,n),mult);
  case 'KC':return band(ema(c,n),atr(n),mult);
  case 'DC':return [mid(n),highest(h,n),lowest(l,n)];
  case 'ENV':{const m=sma(c,n);return band(m,m,.025)}
  case 'ATRCH':return band(c,atr(n),1);
  case 'STARC':return band(sma(c,6),atr(n),mult);
  case 'LRC':{const reg=roll(c,n,k=>stats(k).fit);return band(reg,std(sub(c,reg),n),2)}
  case 'RSI':return rsi(c,n);
  case 'MACD':case 'PPO':case 'PVO':{
   const src=id==='PVO'?v:c,slow=ema(src,def.slow||26),z=sub(ema(src,def.fast||12),slow);
   const a=id==='MACD'?z:fixedBand(normalized(z,slow),100),b=ema(a,def.signal||9);return [a,b,sub(a,b)]
  }
  case 'STOCH':case 'STOCHRSI':{
   const r=rsi(c,n),a=id==='STOCH'?sto(c,h,l,n):sma(sto(r,r,r,n),3);return [a,sma(a,3)]
  }
  case 'CCI':return roll(typ,n,k=>{const mu=mean(k);return div(last(k)-mu,.015*mean(k.map(x=>Math.abs(x-mu))))});
  case 'MOM':return diff(c,n);
  case 'ROC':return rate(c,n);
  case 'WPR':return sto(c,h,l,n).map(x=>x-100);
  case 'CMO':return fixedBand(sumsRatio(d,d.map(Math.abs),n),100);
  case 'AO':return ao();
  case 'AC':{const z=ao();return sub(z,sma(z,5))}
  case 'BOP':return normalized(sub(c,o),hl);
  case 'DPO':return sub(lag(c,Math.floor(n/2)+1),sma(c,n));
  case 'TRIX':return rate(ema(ema(ema(c,n),n),n),1);
  case 'TSI':case 'SMIE':case 'SMIO':{
   const a=fixedBand(normalized(dual(d,13),dual(d.map(Math.abs),13)),id==='TSI'?100:1);
   return id==='TSI'?a:id==='SMIE'?group(a,5):sub(a,ema(a,5))
  }
  case 'UO':{
   const bp=c.map((x,i)=>x-Math.min(l[i],pc[i])),[a,b,e]=[7,14,28].map(k=>sumsRatio(bp,tr,k));return c.map((_,i)=>100*(4*a[i]+2*b[i]+e[i])/7)
  }
  case 'FISH':{
   let a=0,b=0;const z=sto(med,med,med,n).map(x=>{a=Math.min(.999,Math.max(-.999,.66*(x/100-.5)+.67*a));return b=.5*Math.log((1+a)/(1-a))+.5*b});return [z,lag(z)]
  }
  case 'COP':{const b=rate(c,11);return wma(rate(c,14).map((x,i)=>x+b[i]),n)}
  case 'SMI':{const dbl=x=>ema(ema(x,3),3);return group(fixedBand(normalized(dbl(sub(c,mid(n))),dbl(sub(highest(h,n),lowest(l,n)))),200),3)}
  case 'RVI':{const smooth=z=>z.map((x,i)=>(x+2*(z[i-1]??x)+2*(z[i-2]??x)+(z[i-3]??x))/6);const r=sumsRatio(smooth(sub(c,o)),smooth(hl),n);return [r,smooth(r)]}
  case 'KST':{const ma=[10,15,20,30].map((k,j)=>sma(rate(c,k),j===3?15:10)),a=c.map((_,i)=>sum(ma.map((x,j)=>x[i]*(j+1))));return [a,sma(a,9)]}
  case 'PMO':return group(ema(fixedBand(ema(rate(c,1),35,2/35),10),20,2/20),10);
  case 'CMFISH':return wma(rsi(c,n).map(x=>(x-50)*.1),9).map(Math.tanh);
  case 'RMI':return rsi(c,n,5);
  case 'CRSI':{
   let count=0;const streak=d.map(x=>count=x>0?Math.max(0,count)+1:x<0?Math.min(0,count)-1:0),p=roll(rate(c,1),101,arr=>100*div(arr.filter(x=>x<last(arr)).length,arr.length-1));
   const a=rsi(c,3),b=rsi(streak,2);return p.map((v,i)=>(v+a[i]+b[i])/3)
  }
  case 'BBPWR':case 'BULL':case 'BEAR':{const ma=ema(c,n);return c.map((_,i)=>(id!=='BEAR'?h[i]-ma[i]:0)+(id!=='BULL'?l[i]-ma[i]:0))}
  case 'RCI':return rci(n);
  case 'RCR':return [9,26,52].map(rci);


  case 'ADX':case 'DMI':case 'DX':{
   const u=diff(h),dn=diff(l).map(x=>-x),avg=atr(n);
   const [a,b]=[u,dn].map((z,j)=>fixedBand(normalized(rma(z.map((x,i)=>x>(j?u:dn)[i]?above(x):0),n),avg),100));
   const dx=a.map((x,i)=>100*div(Math.abs(x-b[i]),x+b[i])),adx=rma(dx,n);
   return id==='DX'?dx:id==='ADX'?adx:[adx,a,b]
  }
  case 'AROON':case 'ARO':{
   const calc=(z,fn)=>roll(z,n+1,k=>100*div(k.lastIndexOf(fn(...k)),k.length-1));
   const a=calc(h,Math.max),b=calc(l,Math.min);return id==='AROON'?[a,b]:sub(a,b)
  }
  case 'VI':return [sub(h,lag(l)),sub(l,lag(h))].map(z=>sumsRatio(z.map(Math.abs),tr,n));
  case 'CHOP':return normalized(sums(tr,n),sub(highest(h,n),lowest(l,n))).map(x=>100*Math.log(Math.max(1,x))/Math.log(n));
  case 'VB':return normalized(sub(highest(c,n),lowest(c,n)),sums(d.map(Math.abs),n));
  case 'ATR':return atr(n);
  case 'TR':return tr;
  case 'NATR':return fixedBand(normalized(atr(n),c),100);
  case 'BBW':return fixedBand(normalized(std(c,n),sma(c,n)),400);
  case 'BBP':return normalized(sub(c,sma(c,n)),std(c,n)).map(x=>.5+x/4);
  case 'STDEV':return std(c,n);
  case 'VAR':return std(c,n).map(x=>x*x);
  case 'RNG':return hl;
  case 'AVGR':return sma(hl,n);
  case 'UI':case 'DD':{
   const dd=normalized(c,highest(c,n)).map(x=>(x-1)*100);return id==='DD'?dd:sma(dd.map(x=>x*x),n).map(Math.sqrt)
  }
  case 'MASS':{const a=ema(hl,9);return sums(normalized(a,ema(a,9)),n)}
  case 'VOLAT':{const z=std(c,n);return ratio(ema(z.map((x,i)=>d[i]>0?x:0),14),ema(z.map((x,i)=>d[i]<=0?x:0),14))}
  case 'CV':return rate(ema(hl,n),n);
  case 'VOL':return v;
  case 'OBV':return cum(v.map((x,i)=>x*Math.sign(d[i])));
  case 'MFI':{
   const delta=diff(typ),z=typ.map((x,i)=>x*v[i]);return ratio(sums(z.map((x,i)=>delta[i]>0?x:0),n),sums(z.map((x,i)=>delta[i]<0?x:0),n))
  }
  case 'CMF':return sumsRatio(flow(),v,n);
  case 'ADL':return cum(flow());
  case 'CO':{const z=cum(flow());return sub(ema(z,3),ema(z,10))}
  case 'PVT':return cum(d.map((x,i)=>v[i]*div(x,pc[i])));
  case 'EFI':return ema(d.map((x,i)=>x*v[i]),n);
  case 'EOM':return sma(diff(med).map((x,i)=>div(x*hl[i]*1e8,v[i])),n);
  case 'PVI':case 'NVI':{
   let val=1000;return v.map((x,i)=>{if(i&&(id==='PVI'?x>v[i-1]:x<v[i-1]))val*=c[i]/pc[i];return val})
  }
  case 'NV':return v.map((x,i)=>x*Math.sign(d[i]));
  case 'UDV':return v.map((x,i)=>x*(c[i]>=o[i]?1:-1));
  case 'VMA':return sma(v,n);
  case 'RVOL':return normalized(v,sma(v,n));
  case 'VO':{const slow=ema(v,10);return fixedBand(normalized(sub(ema(v,5),slow),slow),100)}
  case 'VROC':return rate(v,n);
  case 'QST':return sma(sub(c,o),n);
  case 'EMV':return normalized(hl,normalized(v,sma(v,n)));
  default:throw Error('Unrecognized study')
 }
 }
 const out=calc();return {...def,lines:Array.isArray(out[0])?out:[out]}
}
