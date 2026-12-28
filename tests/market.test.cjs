'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const vm=require("node:vm"),path=require("node:path");
const sources=['icons','market','technicals','draw','plot'].map(f=>fs.readFileSync(path.resolve(__dirname,'../dist/'+f+'.js'),'utf8')).join('\n');
const engine=vm.runInNewContext(sources+'\n'+fs.readFileSync(__dirname+'/fixture.cjs','utf8')+'\n;({penMap,paths,catalog,intervals,fixtureBars,last,sum,mean,library,technical})');
const {penMap,paths,catalog,intervals,fixtureBars,last,sum,mean,library,technical}=engine;
for (const t of Object.values(penMap))assert(paths[t[1]],t[0]);
for (const m of catalog){
 for (const tf of Object.keys(intervals)){
  const a=fixtureBars(m,tf);
  assert(a.every((z,i)=>z.h>=Math.max(z.o,z.c)&&z.l<=Math.min(z.o,z.c)&&z.l>0&&z.v>=0&&(!i||z.t-a[i-1].t===intervals[tf]*60000)),tf);
  assert.equal(a.at(-1).c,100,m.id+tf);
  if(['3m','5m'].includes(tf)){
    let z=last(a),group=fixtureBars(m,'1m').slice(-intervals[tf]);
    assert(z.o===group[0].o&&z.h===Math.max(...group.map(r=>r.h))&&z.l===Math.min(...group.map(r=>r.l))&&z.v===sum(group.map(r=>r.v)),tf)
  }
 }
}
for(const m of catalog.filter(x=>['BTCUSD','EURUSD','HBL','EURGBP'].includes(x.id)))for(const tf of ['1m','3m','5m','1D']){
  const a=fixtureBars(m,tf).slice(-280);
  for(const d of Object.values(library)){
   const out=technical(a,d,tf);
   if(d.id==='ST'){
    // A one-direction trend has exactly one active line per bar.
    assert.equal(out.lines.length,2);
    assert(out.lines.every(l=>l.length===a.length));
    assert(a.every((_,i)=>out.lines.filter(l=>Number.isFinite(l[i])).length===1));
    continue
   }
   for(const line of out.lines)if(line.length!==a.length||!line.some(Number.isFinite)||line.some(v=>Math.abs(v)===Infinity))assert.fail([d.id,tf,m.id].join(" "))
  }
  const mac=technical(a,library.MACD,tf),r=technical(a,library.RSI,tf);
  assert(mac.lines[2].every((z,i)=>Math.abs(z-(mac.lines[0][i]-mac.lines[1][i]))<1e-12));
  assert(r.lines[0].every(z=>z>=0&&z<=100.000001));
  assert(Math.abs(last(technical(a,library.SMA,tf).lines[0])-mean(a.slice(-50).map(p=>p.c)))<1e-6);
}
console.log(Object.keys(library).length+' studies, '+Object.keys(penMap).length+' drawing and measuring tools, '+Object.keys(intervals).length+' intervals and '+catalog.length+' catalog entries');

const rows=Array.from({length:100},(_,i)=>({o:i+10,c:i+11,h:i+12,l:i+9,v:100,t:i*60000}));
const study=id=>technical(rows,library[id],"1m").lines[0];
assert.equal(last(study('RSI')),100);
assert.equal(last(study('ATR')),3);
assert.equal(last(study('OBV')),9900);
assert.equal(last(study('VWMA')),100.5);
assert(Math.abs(last(study('LRS'))-1)<1e-10);
console.log('Minute aggregation, range checks and reference calculations passed.');
