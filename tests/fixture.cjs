const keyHash=s=>[...s].reduce((a,b)=>((a*31)+b.charCodeAt(0))>>>0,17);
function random(seed){let z=seed;return ()=>((z=(Math.imul(z,1664525)+1013904223)>>>0)/4294967296)}
const demoCache=new Map();
const demoEnd=Date.UTC(2026,11,23);
function fixtureBars(m,tf){
 m={...m,score:keyHash(m.id),price:100,prev:99,change:1};
 const key=m.id+tf;
 if(demoCache.has(key))return demoCache.get(key);
 if(intervals[tf]>1&&intervals[tf]<=15){
  const series=aggregateMinutes(fixtureBars(m,'1m'),intervals[tf]).slice(-900);
  demoCache.set(key,series);return series
 }
 const n=tf==='1m'?4320:620,dt=intervals[tf]*60000,rng=random(m.score+keyHash(tf)),base=m.price;
 const fixed=m.id==='BTCUSD'&&(tf==='1D'||tf==='1m'),v=({Stocks:.016,PSX:.011,Crypto:.022,Indices:.008,Commodities:.012,Funds:.01,Bonds:.009,Forex:.003}[m.group])*(tf==='1W'?1.85:Math.pow(intervals[tf]/1440,.43));
 const values=[base],dir=Math.sign(m.change);
 const profile=[[0,0],[2,-1.3],[5,-1.95],[9,-.43],[12,-.85],[17,-3.65],[20,-2.7],[24,-3.3],[28,-5.6],[32,-5.1],[35,-4.25],[38,-5.8],[43,-3.3],[46,-2.85],[50,-4.7],[53,-4.1],[59,-7.1],[63,-6.8],[68,-8.15],[71,-7.4],[76,-5.4],[79,-5.25],[83,-6.7],[88,-7.9],[92,-7.2],[98,-8.2],[104,-6.4]];
 for(let i=1;i<=n;i++){
  let next=values[i-1]*Math.exp(v*((rng()-.5)*1.8+(rng()-.5)*.56-dir*.032));
  if(fixed&&i<=(tf==='1m'?520:104)){
    const z=tf==='1m'?i/5:i;
    const j=profile.findIndex(k=>k[0]>=z),[a,b]=profile[j-1],[c,d]=profile[j];
    next=base*(1+((tf==='1m'?.00193:.0158)*(b+(d-b)*(z-a)/(c-a)+(rng()-.5)*(tf==='1m'?.62:.94))));
  }
  const prior=1440/intervals[tf];
  if(i<prior&&i>prior*.4)next+=(m.prev-next)/(1+prior-i);
  if(i===prior)next=m.prev;
  values.push(next);
 }
 const arr=values.slice(0,n).map((c,i)=>{
  const o=values[i+1],extent=Math.abs(o-c);
  const h=Math.max(o,c)+(rng()*.45+.05)*v*c*.83,l=Math.min(o,c)-(rng()*.45+.05)*v*c*.83;
  return {t:demoEnd-(i+1)*dt,o,h,l,c,v:(.2+rng()*.92+extent/(v*c)*.85)*(1+Math.pow(rng(),8)*1.65)*(110000+m.score%700000)};
 }).reverse();
 demoCache.set(key,arr);return arr;
}
