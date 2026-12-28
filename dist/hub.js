'use strict';
let paneObserver;
const tfList=(id,tv=false)=>tv?Object.keys(intervals):feedSource(id)==='daily'?['1D']:feedSource(id)==='snapshot'?minuteChoices:Object.keys(intervals);
const opts=(list,current,fmt=x=>x)=>list.map(k=>`<option value="${k}" ${current===k?'selected':''}>${escapeText(fmt(k))}</option>`).join('');
function symbolSelect(current,short=false,filter=()=>true){
 return classes.slice(1).map(g=>{
  const ids=catalog.filter(m=>m.group===g&&filter(m.id)).map(m=>m.id);
  return ids.length?`<optgroup label="${g}">${opts(ids,current,id=>short?id:id+' · '+byId[id].name)}</optgroup>`:''
 }).join('')
}
const signClass=v=>v>0?'up':v<0?'down':'';
const plSpan=x=>x==null?'—':`<span class="${signClass(x)}">${signed(x)}</span>`;
const metric=(name,v,cls='')=>`<div><small>${name}</small><strong class="${cls}">${v}</strong></div>`;
function dataTable(cols,rows){
 if(!rows.length)return '';
 return `<div class="matrix"><table><thead><tr>${cols.map(c=>`<th>${c}</th>`).join('')}</tr></thead>
 <tbody>${rows.map(row=>`<tr>${row.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
}
function csvFile(name,rows){
 const text=rows.map(row=>row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n');
 const a=document.createElement('a');a.download='ChartZest-'+name+'.csv';a.href=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8;'}));a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),2500)
}
function initHub(){
 accounts=loadAccounts();setTicket(get('paperId',s.id));selectLab(get('labSymbol',s.id),s.tf);
 document.addEventListener('click',e=>{
  const l=e.target.closest('a.navlink');if(!l||!['charts','overview'].includes(s.page))return;
  if(l.hash==='#paper'){if(validPaper(s.id))setTicket(s.id);else toast(s.id+' is view-only. The paper ticket keeps its previous market.')}
  if(l.hash==='#backtest')selectLab(s.id,s.tf)
 })
}
function hubPage(){
 return s.page==='paper'?paperPage():s.page==='multi'?gridPage():s.page==='backtest'?labPage():tablePage()
}
function setupHub(){
 if(s.page==='multi')setupGrid();
 if(s.page==='overview')loadHeatmap();
 if(s.page==='paper')updatePaper();
 if(s.page==='backtest'){updateLab();setupCurve()}
 pollMarkets()
}
function openDeskChart(id,tf,tv=false){
 stopPlay();closeModal();s.id=id;put('id',id);s.compare=null;
 const list=tfList(id),native=list.includes(tf)?tf:list[0];
 setIntervalView(native);s.nativeTf=native;s.tv=tv&&!displayOnly(id);if(tv)s.tf=tf;go('charts')
}
function hubAction(k,v,b){
 if(k==='choose'&&dialog.classList.contains('sources')&&dialog.open){choose(v,true);return true}
 if(!plot&&['tool','undo','redo','delete','clear-ink','layer-delete','layer-vis','zoom','reset','download','replay','candle-modal','pen-group'].includes(k)){toast('Waiting for verified candles. Check Market data for sources.');return true}
 if(k==='newalert'&&(!hasHistory(s.id)||current().empty||current().stale)){toast('A symbol price is required');return true}
 if(k.startsWith('paper-'))return paperAction(k,v);
 if(k.startsWith('lab-'))return labAction(k);
 if(k==='board'||k.startsWith('pane-'))return boardAction(k,v);
 switch(k){
 case 'ref-retry':referenceNext=0;pollReference();break;
 case 'follow':case 'follow-pick':
  restoreFeed(v);
  if(k==='follow-pick')openDeskChart(v,s.tf);else render();break;
 case 'tv-symbol':openDeskChart(v,s.page==='backtest'?lab.tf:s.tf,true);break;
 case 'retry':record(s.id,s.tf).next=0;pollMarkets();toast('Checking market data');break;
 case 'multi':go(k);break;
 case 'paper':case 'backtest':
  if(k==='paper'){if(!validPaper(s.id))toast('This symbol is view-only. Select a supported practice market.');else setTicket(s.id)}
  else selectLab(s.id,s.tf);
  go(k);break;
 default:return false
 }
 return true
}
