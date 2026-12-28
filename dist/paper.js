'use strict';
const validPaper=id=>Object.hasOwn(funds,byId[id]?.unit)&&!!(pairs[id]||metals[id]);
const defaultKind=id=>pairs[id]?'kraken':metals[id]?'metal':null;
const defaultQty=id=>id==='BTCUSD'?.01:id==='ETHUSD'?.1:byId[id].group==='Forex'?100:1;
let ticket,accounts,blotter='Positions',simError=false,armed=false;
// Keep prior storage intact. Never merge simulated prices into a verified-price wallet.
function loadAccounts(){
 const v4=get('practice4',null),old=get('practice3',{});
 return Object.fromEntries(Object.keys(funds).map(k=>{
  const w=v4?v4[k]:old?.[k];
  const clean=w&&w.unit===k&&Array.isArray(w.orders)&&Array.isArray(w.fills)&&w.positions&&[...w.orders,...w.fills,...Object.values(w.positions)].every(o=>o&&validPaper(o.id)&&defaultKind(o.id)===o.kind);
  return [k,clean?w:wallet(k)]
 }))
}
function saveAccounts(){
 try{localStorage.setItem('cz.practice4',JSON.stringify(accounts));simError=false}
 catch{simError=true;toast('Storage unavailable. Changes are temporary.')}
}
function setTicket(id,kind,side='Buy',qty){
 id=validPaper(id)?id:'BTCUSD';
 ticket={id,kind:kind||defaultKind(id),side,type:'Market',qty:qty??defaultQty(id),fee:get('practiceFee',.1),limit:''};put('paperId',id)
}
const account=()=>accounts[byId[ticket.id].unit];
const units=x=>x.toLocaleString('en-US',{maximumFractionDigits:8});
function executable(o){
 if(!validPaper(o.id)||defaultKind(o.id)!==o.kind)return;
 const q=ticker[o.id];
 if(fresh(q?.at)&&positive(q?.price))return q.price
}
function syncOrders(){
 if(!accounts||document.hidden||simError)return;
 const n=Object.values(accounts).reduce((n,a)=>n+clearVirtual(a,executable),0);
 if(n){saveAccounts();toast(n+' simulated limit order'+(n===1?'':'s')+' filled')}
}
function paperPage(){
 const m=byId[ticket.id],a=account();
 return `<div class="heading tradeheading"><h1>Paper trading <span class="tag">Virtual only</span></h1>
 ${btn('paper-reset',a.unit,icon('RotateCcw',15)+'Reset '+a.unit,'btn')}</div>
 <section class="card metrics" id="pmetrics"></section>
 <div class="trade-columns">
 <form class="card entry" id="order-ticket"><div class="row between"><h2>Order ticket</h2><small>${a.unit} wallet</small></div>
 <label>Symbol<select name="instrument">${symbolSelect(ticket.id,false,validPaper)}</select></label>
 <div class="row between"><small>Price source</small>${btn('data','',sourceName(ticket.kind),'tag')}</div>
 <div id="quote-strip" class="quote-strip"></div>
 <div class="sides">${['Buy','Sell'].map(k=>btn('paper-side',k,k,ticket.side===k?k.toLowerCase():'')).join('')}</div>
 <div class="row split"><label>Order type<select name="type">${opts(['Market','Limit'],ticket.type)}</select></label>
 <label>Fee (%)<input name="fee" value="${ticket.fee}" type="number" min="0" max="5" step="any" required></label></div>
 <label>Quantity<input name="qty" type="number" min="0.00000001" max="10000000000" step="any" value="${ticket.qty}" required></label>
 ${ticket.type==='Limit'?`<label>Limit price (${a.unit})<input name="limit" type="number" min="0.00000001" max="1000000000000" step="any" value="${ticket.limit}" required></label>`:''}
 <div class="cutoffs">${[25,50,75,100].map(n=>btn('paper-cut',n,n+'%')).join('')}</div>
 <div id="cost-info"></div>
 <button type="submit" class="btn execute ${ticket.side.toLowerCase()}">Simulate ${ticket.side.toLowerCase()} · ${ticket.id}</button>
 <p class="form-error" id="paper-warning" aria-live="polite"></p></form>
 <div class="ledger">
 <section class="card ledger-main"><div class="ledger-top row"><div class="row" id="p-tabs"></div>${ib('paper-csv','','Download','Download transactions CSV')}</div>
 <div id="p-list"></div></section>
 <section class="card notesbox"><h3>How paper fills work</h3>
 <p>${a.unit} starts at ${num(a.initial)}. Each currency has its own wallet. You can buy fractional units and sell only what you hold. No leverage or real orders.</p>
 <p>Market orders use the latest available price. Limit orders fill in full on a qualifying quote while this tab is visible. Fees apply on each fill. Stale or missing quotes pause fills. Only live price feeds are eligible.</p>
 ${metals[ticket.id]?'<p>Metal orders use Gold API quotes. The chart uses a separate provider, so prices can differ.</p>':''}
 <p>Balances save in this browser. Keep one practice tab open. No broker connection, spread or partial fills.</p>
 <div class="row">${btn('paper-chart',ticket.id,icon('ChartCandlestick',16)+'Open chart','textbtn')+(hasHistory(ticket.id)?btn('paper-test',ticket.id,icon('History',16)+'Test strategy','textbtn'):'')}</div>
 </section></div></div>`
}
function updatePaper(){
 if(!$('#order-ticket'))return;
 const a=account(),m=byId[ticket.id],p=executable(ticket),q=ticker[m.id],positions=Object.values(a.positions);
 const available=a.cash-reserved(a,'Buy'),key=keyOf(ticket),availableQty=(a.positions[key]?.qty||0)-reserved(a,'Sell',key);
 const marks=positions.map(executable),ready=marks.every(positive);
 const value=positions.reduce((z,pos,i)=>z+pos.qty*marks[i],0),unreal=value-positions.reduce((z,pos)=>z+pos.basis,0);
 $('#pmetrics').innerHTML=metric('Equity · '+a.unit,ready?num(a.cash+value):'Awaiting quote')+metric('Available cash',num(Math.max(0,available)))+metric('Open P&L',ready?signed(unreal):'—',signClass(unreal))+metric('Realized P&L',signed(a.realized),signClass(a.realized))+metric('Fees paid',num(a.fees));
 const status=p?(q.via==='REST'?'Checked ':'Reported ')+stamp(q.at)+' '+tzName():q?.price?'Stale · orders paused':'Awaiting current price';
 $('#quote-strip').innerHTML=`<div class="row">${badge(m,26)}<strong>${p?num(p,m.d):'—'}</strong> <small>${a.unit}</small></div><small>${sourceName(ticket.kind)} · ${status}</small>`;
 const cost=ticket.qty*(ticket.type==='Limit'?ticket.limit:p),buy=ticket.side==='Buy',total=cost*(1+(buy?1:-1)*ticket.fee/100);
 $('#cost-info').innerHTML=`<div class="row between">Available units <b>${units(Math.max(0,availableQty))}</b></div><div class="row between">Est. ${buy?'cost':'proceeds'} with fee <b>${positive(total)?num(total)+' '+a.unit:'—'}</b></div>`;
 const error=orderError(a,ticket,p);
 $('#paper-warning').textContent=error||(simError?'Storage unavailable. Changes are temporary.':'');
 $('#order-ticket button[type="submit"]').disabled=!!error;
 const options=['Positions','Orders','History'];
 updatePrices($('#p-tabs'),options.map((t,i)=>btn('paper-tab',t,t+(i===0?' ('+positions.length+')':i===1?' ('+a.orders.length+')':''),blotter===t?'selected':'')).join(''));
 const name=t=>`<b>${t.id}</b><small>${sourceName(t.kind)}</small>`;
 const table=blotter==='Positions'?dataTable(['Symbol','Units','Avg. cost','Last','Open P&L',''],positions.map((o,i)=>[name(o),units(o.qty),num(o.basis/o.qty,byId[o.id].d),marks[i]?num(marks[i],byId[o.id].d):'—',plSpan(marks[i]?marks[i]*o.qty-o.basis:null),btn('paper-close',keyOf(o),'Sell','textbtn')])):
 blotter==='Orders'?dataTable(['Symbol','Side','Units','Limit','Status',''],a.orders.map(o=>[name(o),o.side,units(o.qty),num(o.limit,byId[o.id].d),executable(o)?'Pending':'Paused',btn('paper-cancel',o.number,'Cancel','textbtn')])):
 dataTable(['Symbol','Time · '+tzName(),'Side','Units','Fill','Fee','Net P&L'],a.fills.map(o=>[name(o),stamp(o.at,true),o.side+' · '+o.type,units(o.qty),num(o.price,byId[o.id].d),num(o.commission,4),plSpan(o.profit)]));
 const el=$('#p-list'),x=el.firstChild?.scrollLeft;
 updatePrices(el,table||empty(['Wallet','Clock3','History'][options.indexOf(blotter)],blotter==='Positions'?'No open positions in '+a.unit+'. Use the order ticket to practice.':blotter==='Orders'?'No open limit orders in '+a.unit+'.':'No simulated fills in '+a.unit+'.'));
 if(x)el.firstChild.scrollLeft=x
}
function paperAction(k,v){
 const a=account();
 switch(k){
 case 'paper-reset':
  modal('Reset '+a.unit+' wallet?',`<form id="reset-paper"><div class="padded"><p>This clears virtual positions, orders and fills in ${a.unit} on this device. Other wallets stay unchanged.</p><label>New starting balance<input type="number" name="capital" min="1" max="10000000000" step="any" value="${a.initial}" required></label></div><div class="modal-foot">${btn('close','','Keep wallet','btn')}<button type="submit" class="btn primary">Reset wallet</button></div></form>`);break;
 case 'paper-side':ticket.side=v;render();break;
 case 'paper-tab':blotter=v;updatePaper();break;
 case 'paper-cut':{
  const price=ticket.type==='Limit'?ticket.limit:executable(ticket),key=keyOf(ticket);
  const max=ticket.side==='Buy'?(a.cash-reserved(a,'Buy'))/(price*(1+ticket.fee/100)):(a.positions[key]?.qty||0)-reserved(a,'Sell',key);
  if(!positive(max)){toast('Check your available balance and price.');break}
  ticket.qty=Math.floor(max*Number(v)*1e6)/1e8;$('#order-ticket [name=qty]').value=ticket.qty;updatePaper();break
 }
 case 'paper-close':{
  const o=a.positions[v];if(!o)break;
  setTicket(o.id,o.kind,'Sell',+(o.qty-reserved(a,'Sell',v)).toFixed(8));render();$('#order-ticket').scrollIntoView({block:'center'});break
 }
 case 'paper-cancel':a.orders=a.orders.filter(o=>o.number!==+v);saveAccounts();updatePaper();toast('Simulated order cancelled');break;
 case 'paper-chart':{const t=ticket.kind;if(t!=='metal')restoreFeed(v);openDeskChart(v,'5m');break}
 case 'paper-test':restoreFeed(v);selectLab(v,'5m');go('backtest');break;
 case 'paper-csv':if(!a.fills.length)toast('No fills to export yet');else csvFile('paper-'+a.unit,[['Number','UTC','Symbol','Source','Side','Order','Quantity','Fill','Fee','Realized','Currency'],...a.fills.map(o=>[o.number,new Date(o.at).toISOString(),o.id,sourceName(o.kind),o.side,o.type,o.qty,o.price,o.commission,o.profit??'',a.unit])]);break;
 default:return false
 }
 return true
}
document.addEventListener('input',e=>{
 const x=e.target;if(x.form?.getAttribute("id")!=='order-ticket'||x.type!=='number')return;
 ticket[x.name]=x.value===''?'':+x.value;updatePaper()
});
document.addEventListener('change',e=>{
 const x=e.target;if(x.form?.getAttribute("id")!=='order-ticket'||x.tagName!=='SELECT')return;
 if(x.name==='instrument'){setTicket(x.value);blotter='Positions'}
 else{ticket[x.name]=x.value;ticket.limit=+(executable(ticket)?.toFixed(byId[ticket.id].d)||0)||''}
 render()
});
document.addEventListener('submit',e=>{
 const a=account();
 if(e.target.getAttribute("id")==='reset-paper'){
  e.preventDefault();accounts[a.unit]=wallet(a.unit,+e.target.elements.capital.value);saveAccounts();closeModal();setTicket(ticket.id,ticket.kind);blotter='Positions';render();return
 }
 if(e.target.getAttribute("id")!=='order-ticket')return;e.preventDefault();
 if(armed)return;
 try{
  const status=placeVirtual(a,{...ticket},executable(ticket));
  saveAccounts();put('practiceFee',ticket.fee);blotter=status==='pending'?'Orders':ticket.side==='Buy'?'Positions':'History';
  updatePaper();toast(status==='filled'?'Paper order filled · '+ticket.id:'Virtual limit order added');
  armed=true;setTimeout(()=>armed=false,650)
 }catch(e){updatePaper();toast(e.message)}
});
window.addEventListener('storage',e=>{if(e.key==='cz.practice4'){accounts=loadAccounts();updatePaper()}});

