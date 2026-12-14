'use strict';
const {CAP,RATE,EFF,WEAR,times,days,randomDay,forecastGrid,plan,run,round}=Trading;
const $=id=>document.getElementById(id);
const n=x=>Number(x).toLocaleString('zh-CN',{maximumFractionDigits:2});
const money=x=>(x<0?'−':'')+'¥'+n(Math.abs(x));
const pm=x=>(x>0?'+':'')+n(x);
const cls=x=>x<0?'red':x>0?'teal':'';
const period=i=>`${times[i]} – ${times[i+1]}`;
const iconPaths={
 map:'M3 5 9 3l6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',
 book:'M12 6C10 4 7 3.5 2.5 4.5v15c4.5-1 7.5-.5 9.5 1.5 2-2 5-2.5 9.5-1.5v-15C17 3.5 14 4 12 6v15',
 sound:'M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
 mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
 pin:'M12 22C4 14 4 10 4 9a8 8 0 1 1 16 0c0 3-2 7-8 13zM15 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 chart:'M3 3v17h18M6 14l4-5 4 3 6-8',
 pen:'M4 4h10M4 4v17h16v-9M9 12l9-9 3 3-9 9-4 1z',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2',
 buy:'M7 3h10v3h2v15H5V6h2zM9 13h6m-3-3v6',
 sell:'M7 3h10v3h2v15H5V6h2zM9 13h6',
 list:'M8 5H4v16h16V5h-4M8 3h8v4H8zM8 12h8M8 16h6',
 cash:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M9 8l3 4 3-4m-6 4h6m-6 3h6m-3-3v5',
 check:'M4 12l5 5L20 6',
 battery:'M2 6h17v12H2zM22 10v4M6 10v4m4-4v4',
 signal:'M2 12h5l3-9 4 18 3-9h5',
 retry:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
 close:'M5 5l14 14M5 19 19 5',
 plus:'M5 12h14M12 5v14',
 calc:'M4 3h16v18H4zM8 7h8M8 12h1m3 0h1m3 0h.1M8 16h1m3 0h1m3 0h.1',
};
function ic(name,size=19,color='currentColor'){
 if(name==='trophy'||name==='star')return `<svg width="${size}" height="${size}" viewBox="0 0 16 16" fill="${color}" shape-rendering="crispEdges" aria-hidden="true"><path fill-rule="evenodd" d="${name==='star'?'M7 0h2v2h1v3h5v2h-1v1h-1v1h-2v2h1v4h-2v-1H9v-1H7v1H5v1H3v-3h1V9H3V8H2V7H1V5h5V2h1z':'M3 1h10v2h3v4h-1v1h-2V6h1V5h-1v2h-1v2h-2v1H9v2h2v1h2v2H3v-2h2v-1h2v-2H6V9H4V7H3V5H2v1h1v2H1V7H0V3h3zM5 3v3h1V3z'}"/></svg>`;
 return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${iconPaths[name]}"/></svg>`;
}
const btn=(a,t,c='',extra='')=>`<button class="${c}" data-do="${a}" ${extra}>${t}</button>`;
const row=(title,value,c='')=>`<div class="row"><span>${title}</span><b class="${c}">${value}</b></div>`;
const keys=['日前申报','市场出清','实时运行','结算复盘'];
const storeKey='wattGZ-trader-v4';
let data={sound:false,record:{},recent:[],save:null};
try{let v=JSON.parse(localStorage.getItem(storeKey));if(v&&v.record&&v.recent)data=v}catch{}
function fresh(l=0,seed=Math.floor(Math.random()*4294967296)){
 return {l,seed,phase:0,forecast:null,i:(days[l]??randomDay(seed)).focus,orders:Array(8).fill(null),backup:false,progress:-1,quiz:null,answer:null};
}
let s=data.save||fresh(),d,m,result,tab='price',draft,autoTimer,ctx,tipTimer,activePopup='',compare=null;
const day=()=>s.l===days.length?randomDay(s.seed):days[s.l];
const key=()=>s.l===days.length?'r'+s.seed:String(s.l);
function save(){try{data.save=s;localStorage.setItem(storeKey,JSON.stringify(data))}catch{}}
function toast(text){$('toast').textContent=text;$('toast').className='show';clearTimeout(tipTimer);tipTimer=setTimeout(()=>$('toast').className='',2650)}
function sound(win=false){
 if(!data.sound)return;
 try{
  if(!ctx)ctx=new (window.AudioContext||window.webkitAudioContext)();
  if(ctx.state==='suspended')ctx.resume();
  (win?[523,659,784,1046]:[587,784]).forEach((f,j)=>{
    let a=ctx.createOscillator(),v=ctx.createGain(),t=ctx.currentTime+j*(win?.109:.057);
    a.type='square';a.frequency.value=f;v.gain.setValueAtTime(.033,t);v.gain.exponentialRampToValueAtTime(.001,t+.118);
    a.connect(v);v.connect(ctx.destination);a.start(t);a.stop(t+.12);
  })
 }catch{}
}
function audioIcon(){$('audio').innerHTML=ic(data.sound?'sound':'mute',20);$('audio').title=data.sound?'关闭音效':'开启音效';$('audio').setAttribute('aria-pressed',String(data.sound))}
$('levels').innerHTML=ic('map')+'<span>选择关卡</span>';$('levels').setAttribute('aria-label','选择关卡');
$('manual').innerHTML=ic('book')+'<span>交易手册</span>';$('manual').setAttribute('aria-label','交易手册');
audioIcon();
function modal(title,html,wide=false,name=''){
 activePopup=name;$('popup').className=wide?'wide':'';
 $('box').innerHTML=`<div class="dhead"><h2 id="dialogtitle">${title}</h2>${btn('close',ic('close',22),'','aria-label="关闭窗口"')}</div><div class="dbody">${html}</div>`;
 if(!$('popup').open)$('popup').showModal();$('popup').scrollTop=0;
}
function closeBox(){$('popup').close();activePopup=''}
function initDraft(dir){
 const old=s.orders[s.i],p=userPx(s.i),soc=m.rows[s.i].prev;
 dir=dir||(old?Math.sign(old.q):soc>=.1&&(p>=320||s.i===7||p===Math.max(...myCurve().slice(s.i)))?1:-1);
 const limit=Math.max(0,Math.min(RATE,Math.floor((dir===1?soc:(CAP-soc)/EFF)*10+.00001)/10));
 const same=old&&Math.sign(old.q)===dir;
 draft={dir,q:same?Math.abs(old.q):limit,bid:same?old.bid:Math.max(0,Math.min(1000,Math.round(p/10)*10-dir*40)),limit};
}
function render(reset=true){
 School.scene("day");
 d=day();m=plan(d,s.orders,myCurve());result=run(d,s.orders,s.backup);
 if(reset)initDraft();
 const mint='var(--teal)',gold='var(--gold)';
 $('banner').innerHTML=`<div class="chapter"><b>${s.l===days.length?'自由模式':'第 0'+(s.l+1)+' 关'}</b>${s.l===days.length?d.label:s.l<3?"教学篇":"第一章"} · ${data.hard?"挑战模式":"轻松模式"}</div><h1>${d.name}</h1><div class="goal">${ic('trophy',20,gold)}${data.hard?"目标净收益":"加星目标"} <b>${n(d.target)}</b> 元</div><div class="pin">${ic('pin',16,mint)}珠江储能站 · 广州</div>`;
 drawStation(s.l,s.phase,s.progress);
 $('stages').innerHTML=keys.map((x,i)=>(i?`<i class="${s.phase>=i?'ok':''}"></i>`:'')+`<div ${i===s.phase?'aria-current="step"':''} class="${i<s.phase?'done':i===s.phase?'active':''}"><b>${i<s.phase?ic('check',16):'0'+(i+1)}</b>${x}</div>`).join('');
 $('game').innerHTML=(s.phase===3?scoreHeader():'')+`<div class="board"><div class="left">
 <section class="panel chart"><div class="panelhead"><h2>${ic('chart',22,mint)}${s.phase===0?'市场行情':s.phase===1?'日前出清':s.phase===2?'实时行情':'全天行情'}</h2>
 <div class="switch">${btn('price',s.phase===0?'电价预测':'分时电价',tab==='price'?'on':'')}${s.phase>=2?btn('qty','电量对照',tab==='qty'?'on':''):''}${btn('power','供需预测',tab==='power'?'on':'')}</div></div>
 <div class="legend" id="legend"></div><div class="plot" id="plot"><svg id="lines" role="img" aria-label="电价与供需走势图"></svg><div class="hit" id="hit"></div><div class="tooltip" id="tooltip" hidden></div></div><div id="chartReading" class="chartReading" aria-live="polite"></div></section>
 <section class="coach">${traderAvatar()}<div class="words"><b>带教员 · 小满</b><p>${hint()}</p></div>${btn(s.phase===3?'forecastRead':'news',s.phase===3?'预测评价':'本关情报','ghost')}</section></div><section id="ticket" class="panel ticket ${s.phase===0?'plan':'journal'}"></section></div>`;
 if(s.phase===0)ticket();else journal();
 $('bottom').innerHTML=summary();quickIntel();displayExtra();
 if(!data.hard)DayGuide.render();
 chart();save();
}
function hint(){
 if(s.phase===3&&d.regional)return d.lesson;
 if(s.phase===3)return result.net>=d.target?'已达到目标。点选曲线上的任意时段，核对每笔成交和实时偏差。':reviewText();
 if(s.phase===2){
   if(s.progress<0)return '交易计划已锁定。开始运行后，调度系统逐段执行，你可以暂停核对每笔电费。';
   const r=result.rows[s.i];if(s.i>s.progress)return '本段尚未运行，当前显示日前中标结果。';
   if(r.delta)return `${r.event}。本段偏差为 ${pm(r.delta)} 兆瓦时，按实时价 ${UnitView.tariff(r.real)} 结算，偏差电费为 ${money(r.rt)}。`;
   return r.win?'实际电量与日前中标量一致，实时偏差为零。实时价只结算电量差额。':'本段电站待机。观察实时电价与日前出清价之间的差异。';
 }
 if(s.phase===1){
   const r=result.rows[s.i];
   if(!r.q&&r.cq)return `本段未申报，中标量为零。合约量 ${pm(r.cq)} 兆瓦时按合约价结算，日前差量 ${pm(r.dayQty)} 兆瓦时按日前价结算。`;
   if(!r.q)return '选择有申报的时段，核对每笔报价为何中标或落选。';
   if(!r.pass)return `${r.why}。${r.q<0?'买价是你愿意付的最高价。提高买价可增加成交机会。':'卖价是你愿意接受的最低价。降低卖价可增加成交机会。'}`;
   if(!r.win&&r.q<0)return '电池里没有足够的可用容量。检查此前的放电是否落选。';
   if(!r.win)return '上一笔买电可能落选了。即使卖价满足条件，电池里也要有足够的电才能放电。';
   if(r.cq)return `合约量 ${pm(r.cq)} 兆瓦时按 ${UnitView.tariff(r.cp)}计费，中标量与合约量的差额 ${pm(r.dayQty)} 兆瓦时按 ${UnitView.tariff(r.price)}计费。`;
   return `你报了 ${UnitView.tariff(r.bid)}，实际按节点出清价 ${UnitView.tariff(r.price)}结算。报价决定是否接受这个价格。`;
 }
 if(tab==='power'){const h=forecastGrid(d,s.i);if(d.regional)return `广东净负荷 ${n(h.net)} 吉瓦，预计西电送入 ${n(h.flow)} 吉瓦，本地剩余需求 ${n(h.residual)} 吉瓦。点击顶部「西电东送」试算。`;return `预计负荷 ${h.load} 吉瓦，风光发电 ${h.renew} 吉瓦，剩余 ${h.net} 吉瓦需要其他电源供应。净负荷越高，越可能用到报价高的机组。`}
 if(m.err)return `${times[m.err.i]} 的计划${m.err.err}，选择该时段调整申报量。`;
 if(m.count===0){
   if(contractCount())return `${d.desc} 期初已有合约，零申报也会有合约差价。点击顶部「合约」查看。`;
   if(s.l===4)return '尝试午间买入，再考虑分到 18 时和 21 时卖出。打开「西电东送」，比较晚峰通道放宽前后的广东电价。';
   if(s.l>0)return d.desc+' 先查看顶部情报，填入你的日前价格预测，或直接使用系统预测。';
   return s.i===4?'午间光伏充足，试着在 12:00 充电买入 30 兆瓦时，点击「加入计划」。':'点击曲线下方的时段来选择交易时间。先找出预测电价最低的时段，安排充电。';
 }
 if(m.sell===0)return s.i===6?`现在试试放电卖出。充电效率为 90%，你在本段开始时有 ${n(m.rows[6].prev)} 兆瓦时可卖。`:'买入后，选一个更晚的高价时段放电卖出。买入 10 兆瓦时只能存下 9 兆瓦时。';
 if(m.soc>0&&s.orders[7]?.q>0)return `期末仍有 ${n(m.soc)} 兆瓦时，检查较早卖电时段是否能增加放电量。`;
 if(m.soc>0)return `计划结束时还剩 ${n(m.soc)} 兆瓦时。库存不计入本局收益，可选后续高价时段继续卖电。`;
 return '买卖计划已配对。检查预计净收益，提交后看你的报价能否中标。你也可以试试凌晨充电、早高峰放电。';
}
function chart(){
 const el=$('plot');if(!el)return;
 const svg=$('lines'),isPrice=tab==='price',supply=d.f.map((p,i)=>forecastGrid(d,i));
 const top=25,wide=el.clientWidth,w=wide,short=w<490,tiny=w<385,lab=parseFloat(getComputedStyle(el).getPropertyValue('--label')),width=w-lab;
 const col=width/8;
 const x=i=>lab+(i+.5)*col;
 let plots;
 if(tab==='qty'){plots=quantityPlot(el,svg,w,lab,col,x,short)}else{
 svg.setAttribute('aria-label',isPrice?'八段电价走势，单位为元每兆瓦时':'用电负荷和风光出力预测，单位为吉瓦');
 let max=isPrice?Math.max(...myCurve(),...(s.phase?d.da:[]),...(s.phase>=2?d.rt.slice(0,s.progress+1):[])):Math.max(...supply.map(z=>z.load));
 let unit=isPrice?Math.max(100,Math.ceil((max+5)/400)*100):Math.ceil(max/40)*10;max=unit*4;
 plots=!isPrice?[['用电负荷','#ffce66',supply.map(z=>z.load)],['风光发电','#56dfbd',supply.map(z=>z.renew)],['净负荷','#83b5ff',supply.map(z=>z.net)]]:
 [[s.forecast?'本次预测':'系统预测',s.phase?'#92a6c6':'#ffce66',myCurve()]];
 if(isPrice&&s.phase)plots.push(['日前价','#ffce66',d.da]);
 if(isPrice&&s.phase>1)plots.push(['实时价','#56dfbd',d.rt.slice(0,s.progress+1)]);
 $('legend').innerHTML=plots.map(([title,color],i)=>`<span><i style="color:${color}" class="key ${isPrice&&s.phase&&i===0?'dash':''}"></i>${title}</span>`).join('')+`<span class="unit">${isPrice?'电价 · 元/兆瓦时':'功率 · 吉瓦'}</span>`+(m.count?'<span class="flowUnit">充放电量 · 兆瓦时</span>':'');
 // 先排列图例和当前读数，再按剩余高度绘图，避免低价点覆盖时刻。
 $('chartReading').innerHTML=UnitView.reading(tab,plots,s.i);
 const bottom=el.clientHeight-(short?62:67),ht=bottom-top;
 const y=v=>bottom-v/max*ht;
 let body='<defs><linearGradient id="area" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffbd45" stop-opacity=".25"/><stop offset="1" stop-color="#ff9c37" stop-opacity=".015"/></linearGradient></defs>';
 for(let j=0;j<=4;j++)body+=`<path d="M${lab},${y(j*unit)}H${w}" stroke="#304158" stroke-dasharray="${j?'4 4':'0'}"/><text x="${lab-(short?6:12)}" y="${y(j*unit)+4}" fill="#8ea2be" text-anchor="end" font-size="${short?11:13}">${j*unit}</text>`;
 body+=`<rect x="${x(s.i)-col*.44}" y="4" width="${col*.88}" height="${bottom-4}" rx="4" fill="#55e5bf" opacity=".077"/><path stroke="#56ddbd" opacity=".6" stroke-dasharray="4 4" d="M${x(s.i)},8V${bottom}"/>`;
 plots.forEach(([title,color,pts],j)=>{
   if(!pts.length)return;
   const dotted=isPrice&&s.phase&&j===0;
   const line=pts.map((v,i)=>(i?'L':'M')+x(i)+','+y(v)).join('');
   if(j===(s.phase&&isPrice?1:0))body+=`<path fill="url(#area)" d="${line} L${x(7)},${bottom} L${x(0)},${bottom}Z"/>`;
   body+=`<path fill="none" stroke="${color}" stroke-linejoin="round" stroke-width="${dotted?1.7:2.7}" ${dotted?'stroke-dasharray="5 5"':''} d="${line}"/>`;
   if(!dotted)pts.forEach((v,i)=>{body+=`<circle cx="${x(i)}" cy="${y(v)}" r="${i===s.i?5.7:3.8}" stroke="${i===s.i?'#6aefd0':color}" stroke-width="${i===s.i?3:2}" fill="#142235"/>`});
 });
 const a=isPrice?(s.phase?d.da:myCurve()):supply.map(z=>z.load);
 a.forEach((v,i)=>{
   if((s.phase||!isPrice)&&s.i!==i)return;
   const isSel=i===s.i,val=isSel&&isPrice&&s.phase>=2&&i<=s.progress?d.rt[i]:v;
   let yy=y(val)-13;
   if(isSel){
    const bw=Math.min(51,col*.98);
    body+=`<rect x="${x(i)-bw/2}" y="${yy-15}" width="${bw}" height="22" fill="#53e2bf" rx="4"/>`;
   }
   body+=`<text x="${x(i)}" y="${yy+1}" fill="${isSel?'#052b27':'#ffda83'}" text-anchor="middle" font-size="${short?12:14}" font-weight="700" stroke="${isSel?'none':'#121f32'}" stroke-width="4" paint-order="stroke">${val}</text>`;
 });
 svg.innerHTML=`<g font-family="Consolas, monospace">${body}</g>`;
 }
 $('hit').innerHTML=myCurve().map((_,i)=>{
   const {q,label,detail}=UnitView.badge(i);
   const readout=UnitView.metrics(tab,plots,i).map(v=>v.name+' '+v.value).join('，');
   return btn('slot',`<span>${tiny?times[i].slice(0,2)+'时':times[i]}</span><span class="order${q&&label.length>3?' fineOrder':''}">${label}</span>`,(i===s.i?'chosen ':'')+(q?q<0?'in':'out':s.orders[i]?'miss':''),`data-id="${i}" aria-label="${period(i)}，${readout}，${detail}" aria-pressed="${i===s.i}"`);
 }).join('');
 $('hit').querySelectorAll('button').forEach((b,i)=>{
   b.onpointerenter=e=>{
     if(e.pointerType==='touch')return;
     const tip=$('tooltip');tip.hidden=false;
     tip.innerHTML=UnitView.reading(tab,plots,i,true);
     tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,i<4?x(i)+12:x(i)-tip.offsetWidth-12))+'px';
   };
   b.onpointerleave=()=>$('tooltip').hidden=true;
 });
}
function stepper(id,val,unit,limit,step){
 const name=id==='amount'?'电量':'价格';
 return `<div class="step">${btn('less','−','',`data-for="${id}" aria-label="减少${name}"`)}<div class="entry"><input id="${id}" type="number" min="0" max="${limit}" step="${step}" value="${val}" aria-label="申报${name}，单位为${unit}"><small>${unit}</small></div>${btn('more','＋','',`data-for="${id}" aria-label="增加${name}"`)}</div>`;
}
function ticket(){
 const {dir,q,bid,limit}=draft,buy=dir<0,old=s.orders[s.i];
 $('ticket').innerHTML=`<div class="panelhead"><h2>${ic('pen',21,'var(--teal)')}交易申报</h2><span class="period">${ic('clock',16,'var(--muted)')}${period(s.i)}</span></div>
 <div class="dirs">${btn('buy',ic('buy',18)+'充电买入','buy '+(buy?'on':''),`aria-pressed="${buy}"`)}${btn('sell',ic('sell',18)+'放电卖出','sell '+(buy?'':'on'),`aria-pressed="${!buy}"`)}</div>
 <div class="field"><div class="between"><label for="amount">申报电量</label>${btn('max',`最多${buy?'买':'卖'} ${n(limit)} 兆瓦时`,'small '+(buy?'teal':'gold'))}</div>
 ${stepper('amount',q,'兆瓦时',limit,.1)}
 <input type="range" aria-label="快速选择申报电量，单位为兆瓦时" id="range" min="0" max="${limit}" value="${q}" step=".1" class="range" style="--accent:var(--${buy?'teal':'gold'});--pct:${limit?q/limit*100:0}%" ${limit?'':'disabled'}></div>
 <div class="field"><div class="between"><div class="align"><label for="bid">${buy?'最高买价':'最低卖价'}</label>${btn('limits','?','help','aria-label="什么是申报价格"')}</div><span class="small muted">预测价 <b class="gold mono">${UnitView.tariff(userPx(s.i))}</b></span></div>${stepper('bid',bid,'元/兆瓦时',1000,1)}</div>
 <div class="note" id="impact" aria-live="polite"></div>
 <div class="actions">${old?btn('cancelorder','撤销','btn'):''}${btn('add',(old?ic('check')+'更新计划':ic('plus')+'加入计划'),'btn primary','id="add"')}</div>`;
 impact();
}
function candidate(){
 const orders=[...s.orders];orders[s.i]={q:round(draft.dir*draft.q),bid:draft.bid};return orders;
}
function impact(){
 const {dir,q,bid,limit}=draft,p=userPx(s.i),buy=dir<0;
 let warn=!limit?(buy?'可用容量不足，请选择放电或其他时段。':'余电不足 0.1 兆瓦时，请先在更早时段充电。'):
 !Number.isFinite(q)||q<=0?'请填写大于零的申报电量。':q>limit?`本时段最多${buy?'买入':'卖出'} ${n(limit)} 兆瓦时。`:
 Math.abs(q*10-Math.round(q*10))>1e-5?'电量最多保留一位小数。':
 !Number.isInteger(bid)||bid<0||bid>1000?'报价范围为 0～1,000 元/兆瓦时，请填写整数。':'';
 $('add').disabled=!!warn;
const atRisk=buy?bid<p:bid>p;
 if(warn){$('impact').innerHTML=`<span class="red">${warn}</span>`;return}
 const c=contractAt(s.i),qty=dir*q,term=Trading.settlement(c.q,c.p,qty,p,qty,p);
 const memo=c.q?'（含合约）':'';
 const suffix=buy?`段末可用 ${n(round(m.rows[s.i].prev+q*EFF))} 兆瓦时`:`另计磨损 ${money(term.cost)}`;
 $('impact').innerHTML=`本段预计电费${memo} <b class="${buy?'teal':'gold'}">${money(term.da)}</b>，${suffix}。`+
 (atRisk?`<br><span class="gold">按预测价可能落选，${buy?'提高买价':'降低卖价'}更容易成交。</span>`:'');

}
function setAmount(q){
 q=round(Math.min(Math.max(0,q),draft.limit));draft.q=q;
 $('amount').value=q;$('range').value=q;$('range').style.setProperty('--pct',(draft.limit?q/draft.limit*100:0)+'%');impact();
}
function add(){
 if($('add').disabled)return;
 const prev=s.orders[s.i],was=s.i;s.orders=candidate();sound();

 if(!prev&&draft.dir<0&&s.i<7&&!s.orders.slice(s.i+1).some(o=>o)){
   const rest=myCurve().slice(s.i+1);s.i=s.i+1+rest.indexOf(Math.max(...rest));
 }
 render();toast(prev?'这笔申报已更新':draft.dir<0&&s.i!==was?'买电计划已加入，已选中后续预测最高价时段':'已加入申报计划');
 if(matchMedia('(max-width:900px)').matches)$('stages').scrollIntoView({block:'start'});
}
function stat(label,value,icon,extra=''){
 const inside=`<div class="title">${icon?ic(icon,17):''}${label}</div><div class="value">${value}</div>`;
 return extra?btn(extra,inside,'stat summarylink'):`<div class="stat">${inside}</div>`;
}
function batt(v){
 return `<div class="align"><div class="track">${Array.from({length:10},(_,i)=>`<i class="${i<Math.round(v/CAP*10)?'lit':''}"></i>`).join('')}</div><span class="${v<0||v>CAP?'red':''}">${n(v)}<small> / 30 兆瓦时</small></span></div>`;
}
function summary(){
 const sep='<div class="separator"></div>';
 const {phase}=s;
 let list;
 if(phase===0){
  list=[stat('申报计划 <span class="teal">查看</span>',`${m.count} <small>笔</small>`,'list','orders'),
   stat('预计期末电量',batt(m.soc),'battery'),
   stat(`${contractCount()?'含合约预计净收益':'预计净收益'} ${btn('profit','?','help','aria-label="查看收益估算方法"')}`,`<span class="${cls(m.net)}">${m.err?'待校正':money(m.net)}</span>`,'cash'),
   btn('submit','提交日前申报','btn confirm',!m.count||m.err?'disabled':'')];
 }else if(phase===1){
  list=[stat('中标时段 <span class="teal">查看</span>',`${result.filled} <small>/ ${m.count} 笔</small>`,'list','orders'),stat('日前期末电量',batt(result.soc),'battery'),stat('合约与日前合计',`<span class="${cls(result.da)}">${money(result.da)}</span>`,'cash'),btn('prepare','进入实时运行','btn confirm')];
 }else if(phase===2){
   const done=result.rows.slice(0,s.progress+1);
   const net=round(done.reduce((a,b)=>a+b.cash,0)-result.fee);
   list=[stat('运行进度',`${s.progress+1} <small>/ 8 段</small>`,'clock'),stat('当前电量',batt(done.at(-1)?.actual||0),'battery'),stat('累计净收益',`<span class="${cls(net)}">${money(net)}</span>`,'cash'),btn(s.progress===7?'finish':'auto',s.progress===7?'查看结算单':autoTimer?'暂停运行':s.progress<0?'开始运行':'继续运行','btn confirm')];
 }else{
  list=[stat('本局星级',medals(stars()),''),stat('期末电量',batt(result.actual),'battery'),stat('本关最佳',money(data.record[key()]?.best??result.net),'trophy'),`<div class="align">${btn('replay',ic('retry',17)+'重玩本局','btn')}${btn(s.l<8?'next':s.l===8?'toLab':'random',s.l<8?s.l===2?'进入第一章':'下一关':s.l===8?'进入第二章':'随机新局','btn primary')}</div>`];
 }
 return '<div class="bar">'+list.join(sep)+'</div>';
}
function journal(){
 const r=result.rows[s.i],ready=canSeeReal(s.i);
 let content=`<div class="panelhead"><h2>${ic(s.phase===1?'list':s.phase===2?'signal':'calc',21,'var(--teal)')}${s.phase===1?'中标详情':s.phase===2?'调度执行':'逐笔核算'}</h2><span class="period">${period(s.i)}</span></div>`;
 if(!ready){
  content+=`<div class="box">${row('你的申报',r.q?`${r.q<0?'买入':'卖出'} ${n(Math.abs(r.q))} 兆瓦时`:'未申报')}${row('申报限价',r.q?UnitView.tariff(r.bid):'—')}${row('日前出清价',UnitView.tariff(r.price),'gold')}${row('中标电量',`${pm(r.win)} 兆瓦时`,r.q&&!r.win?'red':'teal')}</div>
  <div class="between"><span class="flag" style="${r.q&&!r.win?'color:var(--red);background:#412d36':''}">${r.why}</span><span class="small muted">计划余电 ${n(r.soc)} 兆瓦时</span></div>
  <div>${row('中长期合约电费',money(r.long))}${row('日前偏差电费',money(r.dayDiff))}<div class="line">${row('前两项合计',money(r.da),cls(r.da))}</div></div>
  <div class="note">${r.cq?`合约量 ${pm(r.cq)} 兆瓦时，日前差量为 ${pm(r.dayQty)} 兆瓦时。`:`本段无合约，日前偏差电费为 ${pm(r.win)} 兆瓦时 × ${UnitView.tariff(r.price)} ＝ ${n(r.da)} 元。`}</div>`;
 }else{
  content+=`<div class="box"><div class="pairedReadings"><div>${row('日前价',UnitView.tariff(r.price),'gold')}${row('日前中标量',pm(r.win)+' 兆瓦时')}</div><div>${row('实时价',UnitView.tariff(r.real),'teal')}${row('实际执行量',pm(r.act)+' 兆瓦时')}</div></div>${row('实时偏差量',pm(r.delta)+' 兆瓦时','teal')}${row('段末余电',n(r.actual)+' 兆瓦时')}</div>
  <div>${row('中长期合约电费',money(r.long),'blue')}${row('日前偏差电费',money(r.dayDiff),'gold')}${row('实时偏差电费',money(r.rt),'teal')}${row('放电磨损',money(-r.cost))}<div class="line">${row('本段净收益',money(r.cash),cls(r.cash))}</div></div>
  <div class="note">${r.event?`${r.event}。`:''}${gapExplanation(r)}</div>`;
 }
 if(s.phase===1)content+=`<div class="actions">${btn('why','出清原理','btn fill')}${btn('orders','全部结果','btn fill')}</div>`;
 if(s.phase===2)content+=`<div class="flow"><i style="width:${(s.progress+1)*12.5}%"></i></div><div class="actions">${btn('onestep','推进一段','btn fill',s.progress===7?'disabled':'')}${btn('skip','运行至日终','btn fill',s.progress===7?'disabled':'')}</div>`;
 if(s.phase===3)content+=`<div class="actions">${btn('detail','查看公式与试算','btn fill')}${btn('forecastRead','预测评价','btn fill')}</div>`;
 $('ticket').innerHTML=content;
}
function orderTable(){
 const pending=!s.phase;
 let rows=result.rows.map((r,i)=>{
   if(!r.q&&!r.cq)return '';
   return `<tr><td>${btn('goto',times[i],'',`data-id="${i}"`)}</td>${contractCount()?`<td>${pm(r.cq)}</td><td>${r.cq?r.cp:"—"}</td>`:""}<td class="${r.q<0?'teal':'gold'}">${r.q?(r.q<0?'买 ':'卖 ')+n(Math.abs(r.q)):'无申报'}</td><td>${r.bid??'—'}</td><td>${userPx(i)}</td>${pending?`<td>${n(m.rows[i].soc)}</td><td>${money(m.rows[i].cash)}</td>`:`<td>${r.price}</td><td>${pm(r.win)}</td><td>${r.why}</td>`}</tr>`;
 }).join('');
 return `<div class="twrap"><table class="ordersWithUnits"><thead><tr>${UnitView.headers(contractCount(),pending)}</tr></thead><tbody>${rows}</tbody></table></div>`;
}
function ordersBox(submit=false){
 const pending=!s.phase,atRisk=s.orders.filter((o,i)=>o&&(o.q<0?o.bid<userPx(i):o.bid>userPx(i))).length;
 const notes=[m.soc>0?'期末库存不折现，考虑在后续时段卖出。':'',atRisk?`有 ${atRisk} 笔限价按预测价可能落选。`:'',m.err?`${times[m.err.i]} ${m.err.err}，请调整电量。`:''].filter(Boolean);
 modal(submit?'确认日前申报':pending?'申报计划':'日前中标结果',!m.count&&!contractCount()?`<p>还没有加入计划的申报。选择 12 时，在申报面板设置买入电量与最高买价。</p><div class="actions">${btn('close','返回申报','btn primary')}</div>`:
 `${!m.count&&contractCount()?'<div class="notice">尚未申报。以下合约仍需结算，当前每段中标量按 0 兆瓦时估计。合约量 ×（合约价 − 预测价）构成此时的预估电费。</div>':''}<p>${pending?'点击时间可编辑对应申报。估算假设每笔都按预测价成交，已计入合约与放电磨损。':'点击时间查看结果。充电量为负，放电量为正。'}</p>${orderTable()}
 ${pending&&notes.length?`<div class="notice">${notes.join(' ')}</div>`:''}
 <div class="box">${pending?row('预计净收益',m.err?'待校正':money(m.net),cls(m.net))+row('预计期末电量',n(m.soc)+' 兆瓦时'):row('合约与日前合计',money(result.da),cls(result.da))+row('日前期末电量',n(result.soc)+' 兆瓦时')}</div>
 ${submit?'<p style="margin-top:14px">提交后，当前预测与本局报价一起锁定。市场将公布各时段的出清价。</p>':''}
 <div class="actions">${pending&&!submit&&m.count?btn('clear','清除计划','btn'):''}${btn('close',submit?'返回编辑':'返回','btn')}${submit?btn('clearDA','确认提交','btn primary'):''}</div>`,true,'orders');
}
function clearDA(){
 if(!m.count||m.err)return;
 closeBox();s.phase=1;s.i=result.rows.find(r=>r.q&&r.win!==r.q)?.i??result.rows.find(r=>r.q)?.i??4;
 tab='price';render();sound(true);moveToGame();
}
function moveToGame(){if(innerWidth<901||$('stages').getBoundingClientRect().top<0)$('stages').scrollIntoView({block:'start'})}

function startRT(backup){
 closeBox();s.backup=backup;s.phase=2;s.progress=-1;s.i=0;tab='price';render();moveToGame();sound();autoRun();
}
function pause(){clearInterval(autoTimer);autoTimer=null}
function advance(end=false){
 s.progress=end?7:Math.min(7,s.progress+1);s.i=s.progress;
 if(s.progress===7){pause();sound(true)}
 render();
}
function autoRun(){
 if(autoTimer){pause();render();return}
 if(s.progress>=7)return;
 autoTimer=setInterval(()=>{if(!$('popup').open&&!document.hidden)advance()},2400);advance();
}
function stars(){
 return Number(result.net>0)+Number(result.net>=d.target)+Number(s.answer===s.quiz?.correct);
}
function medals(v){return `<div class="medals" aria-label="${v} 颗星">${[1,2,3].map(i=>ic('star',23,i<=v?'#ffcf61':'#40516b')).join('')}</div>`}
function getQuiz(){
 const local=localQuiz();if(local)return local;
 const first=result.rows.find(r=>r.win&&r.price!==r.bid);
 if(s.l===0&&first){
   const a=[first.bid,first.price,first.real];if(new Set(a).size===3)
   return {q:`${times[first.i]} 的中标电量，日前电费按哪个价格计算？`,options:a.map(p=>`${p} 元/兆瓦时`),correct:1,why:`申报价 ${UnitView.tariff(first.bid)}决定是否接受交易。日前中标量按照节点出清价 ${UnitView.tariff(first.price)}计费。实时价 ${UnitView.tariff(first.real)}只用于偏差部分。`};
 }
 const shortfall=result.rows.find(r=>r.delta<0);
 if(shortfall)return {q:`${times[shortfall.i]} 日前中标放电 ${n(shortfall.win)} 兆瓦时，实放 ${n(shortfall.act)} 兆瓦时，实时价 ${UnitView.tariff(shortfall.real)}。偏差电费为多少？`,
 options:[`增加 ${money(-shortfall.rt)}`,'没有变化',`扣回 ${money(-shortfall.rt)}`],correct:2,why:`实际少送 ${n(-shortfall.delta)} 兆瓦时，按实时价格扣回 ${money(-shortfall.rt)}。这里单独计算偏差电费，尚未考虑磨损。`};
 if(s.l===1)return {q:'午间最高买价为 175 元/兆瓦时，当段日前出清价为 295 元/兆瓦时。这笔充电申报会怎样？',options:['未中标','按 175 元/兆瓦时买电','按 295 元/兆瓦时买电'],correct:0,why:'最高买价规定了可以接受的价格上限。295 元/兆瓦时超过了 175 元/兆瓦时，因此该笔落选。'};
 if(s.l>=2)return {q:'假设本时段没有合约，日前中标放电 10 兆瓦时，实际放电 8 兆瓦时，实时价 600 元/兆瓦时。偏差电费是多少？',options:['增加 1,200 元','扣回 1,200 元','扣回 6,000 元'],correct:1,why:'偏差电量为 8 兆瓦时 − 10 兆瓦时 ＝ −2 兆瓦时。按 600 元/兆瓦时结算，偏差电费为 −1,200 元。'};
 return {q:'按本局 90% 的充电效率，买入 20 兆瓦时，最多可以卖出多少？',options:['18 兆瓦时','20 兆瓦时','22 兆瓦时'],correct:0,why:'20 兆瓦时 × 90% ＝ 18 兆瓦时，另外 2 兆瓦时是充电损耗。'};
}
function quiz(){
 if(!s.quiz)s.quiz=getQuiz();
 const z=s.quiz,done=s.answer!==null,correct=s.answer===z.correct;
 modal('值班考题 · 知识星',`<p>${z.q}</p><div class="question">${z.options.map((t,i)=>btn('answer',t,'option '+(done?i===z.correct?'correct':s.answer===i?'wrong':'':''),`data-id="${i}" ${done?'disabled':''}`)).join('')}</div>
 ${done?`<div class="box"><b class="${correct?'teal':'gold'}">${correct?'回答正确，获得一颗知识星。':'正确答案为「'+z.options[z.correct]+'」。'}</b><br>${z.why}</div>`:'<div class="note">首次答对获得一颗星。作答不影响交易收益。</div>'}
 <div class="actions">${btn('close',done?'返回结算单':'稍后作答','btn primary')}</div>`);
}
function updateRecord(first=false){
 const prev=data.record[key()]||{stars:0,best:-Infinity,count:0};
 if(first){compare=prev.count?prev.last:null;s.prev=compare}
 data.record[key()]={best:Math.max(prev.best,result.net),last:result.net,stars:Math.max(prev.stars,stars()),count:prev.count+Number(first)};
 if(first){data.recent.unshift({l:s.l,seed:s.seed,net:result.net,count:m.count,stars:stars()});data.recent.length=Math.min(data.recent.length,10)}
 else if(data.recent.length)data.recent[0].stars=stars();
 save();
}
function finish(){
 pause();if(s.phase!==2||s.progress<7)return;
 s.phase=3;s.quiz=getQuiz();s.i=result.rows.find(r=>r.cq&&r.delta)?.i??result.rows.find(r=>r.delta)?.i??result.rows.find(r=>r.q&&!r.win)?.i??result.rows.find(r=>r.q>0)?.i??4;
 tab='price';updateRecord(true);render();sound(true);moveToGame();
}
function scoreHeader(){
 const passed=result.net>=d.target;
 return `<div class="finish"><div class="align">${ic('trophy',34,passed?'#ffcf61':'#88a4c8')}<div><b>${passed?'目标达成':data.hard?'本局结算':'完成值班'}</b><div class="small muted">${s.prev!=null?'较上次 '+pm(round(result.net-s.prev))+' 元':passed?'超过目标 '+n(round(result.net-d.target))+' 元':'距目标 '+n(round(d.target-result.net))+' 元'}</div></div></div><div class="align"><span class="muted">净收益</span><span class="big ${cls(result.net)}">${money(result.net)}</span></div><div class="align">${medals(stars())}${btn('quiz',s.answer===null?'答题赢星':'回看考题','btn slim')}</div></div>`;
}
function reviewText(){
 const fail=result.rows.find(r=>r.q&&!r.pass);
 if(fail)return `${times[fail.i]} ${fail.why}，出清价 ${UnitView.tariff(fail.price)}。试着${fail.q<0?'提高最高买价，或在凌晨提前买电':'调低最低卖价，避免错过放电机会'}。`;
 if(result.actual>0)return `期末剩余 ${n(result.actual)} 兆瓦时，没有折算收益。关注剩余容量，试着将部分放电安排到 21 时。`;
 if(result.net<d.target&&s.l===2)return '试试凌晨充电、早高峰放电，再做午间到晚峰的第二轮交易。也可以将晚峰电量分到 18 时和 21 时。';
 if(result.net<d.target&&d.regional)return d.lesson;
 if(result.net<d.target)return '试着在凌晨低价买入、早高峰卖出，午间再充电。使用同一行情检验第二轮交易能增加多少收益。';
 return d.lesson;
}

function restart(l,seed,reuse=false){
 pause();const orders=s.orders,forecast=s.forecast;reportTab='account';
 s=fresh(l,seed);if(reuse){s.orders=orders;s.forecast=forecast}
 tab='price';closeBox();render();window.scrollTo({top:0,behavior:'instant'});
}
function replay(){
 modal('重玩同一行情',`<p>市场出清价、实时价格和设备事件保持一致。可以沿用上次的预测和申报计划，只变更一笔交易后观察差异。</p>
 <div class="actions">${btn('again','全新计划','btn')}${btn('keep','沿用上次计划','btn primary')}</div>`);
}
function selectLevel(i){
 if(data.dayStarted&&(s.orders.some(Boolean)||s.phase||s.forecast)&&s.phase<3){
  pause();modal('开始新一局',`<p>当前交易日尚未结算，开启新局会清除这一天的进度。已完成关卡的成绩保留。</p><div class="actions">${btn('close','返回本局','btn')}${btn('newgame','开始新局','btn primary',`data-id="${i}"`)}</div>`);if(s.phase===2&&data.scene==='day')render();
 }else restart(i);
}
function manual(page='play'){
 const intro=`<div class="between"><strong>学习三项电费</strong>${btn('sampleCase','晚峰试算','btn slim primary')}</div><h3>游玩路线</h3><p>第 1～9 关和自由值班练习完整的交易日。第 10～16 关只看一个时段，专门研究电价怎样产生。点击顶部「章节地图」可随时选择难度。两种难度均可自由选关。</p><h3>前九关的岗位</h3><p>你负责珠江储能站的现货申报。站内初始可用电量为零，先买入充电，再把储存的电量卖到更晚的时段，争取完成关卡收益目标。</p>
 <h3>怎样完成第一局</h3><p>① 点选 12 时，选择充电买入 30 兆瓦时，保留默认买价，点击「加入计划」。</p><p>② 点选 18 时，选择放电卖出。充电有 10% 损耗，最多卖出 27 兆瓦时。提交前可点相应时段更新或撤销。</p><p>③ 提交日前申报，核对出清结果，进入运行日。系统按模拟调度指令执行。日终查看结算单，回答值班考题。选择关卡后可直接进入任意情景，第四关开始启用西电东送实验。</p>
 <h3>预测员与交易员</h3><p>顶部「填写预测」让你逐段判断本站日前价格，未调整的时段沿用系统预测。填写预测不会替你申报。限价决定能否接受市场价格。日终「预测评价」分开报告预测误差、自动排程对照和实际盈亏。点击「本关情报」随时查看天气和已公布的站内限制。</p><h3>第二章怎么玩？</h3><p>轻松模式先猜谁定价，揭晓后动手试一次。猜错也能继续。最后一关可以加入报价。挑战模式从第 10 关起就能自己报量报价，提交后公布实际供需。开局已备好 27 兆瓦时，仅比较这 3 小时内的售电收入与磨损。</p><h3>交易日如何计分？</h3><p>净收益大于零、达到关卡目标、答对本局考题各得一颗星。关卡可以自由选择，支持同一行情重玩。进度保存在当前浏览器中。</p>`;
 const price=`<h3>电价是怎么来的？</h3><p>先用用电负荷减去风电、光伏出力，得到本局的净负荷。其他供电条件相同时，净负荷增加，可能需要调用报价更高的机组。</p>
 <h3>试试边际出清</h3><p>假设没有输电约束和网损，三组机组按报价从低到高供应。拖动滑块，观察满足最后 1 兆瓦需求的机组。</p>
 <div class="box"><div class="between">用电需求 <strong id="demand"></strong></div><input type="range" id="merit" class="range" aria-label="用电需求，单位为兆瓦" min="5" max="100" step="5" value="65" style="--accent:var(--teal);--pct:63%"><div id="meritText"></div></div>
 <h3>什么是节点电价？</h3><p>可理解为某一位置在这一刻多用一单位电，系统为满足它而增加的成本。输电受限时，不同地点的价格可能不同。本局电站只使用所在节点的价格。</p>
 <h3>储能怎样申报？</h3><p>买入申报填最高愿付价，出清价低于或等于它才有机会成交。卖出申报填最低接受价，出清价达到或超过它才有机会成交。可用电量和容量也会限制实际中标量。</p>`;
 const accounting=`<div class="between"><strong>晚峰为什么有价差却没有偏差电费？</strong>${btn('sampleCase','晚峰试算','btn slim primary')}</div><h3>电量和功率</h3><p>功率为 10 兆瓦的电站连续运行 3 小时，最多交换 30 兆瓦时电量。1 兆瓦时等于 1,000 度电。本局电池可用容量 30 兆瓦时，损耗全部在充电端计算，充入 10 兆瓦时增加 9 兆瓦时可用电量。</p>
 <h3>预计收益与实际结算</h3><p>预计净收益假设申报量全额按预测价成交，计入固定合约和每放电 1 兆瓦时 20 元的磨损。真实成交情况要等市场出清后才能看到。</p>
 <div class="box">中长期电费 ＝ 合约量 × 合约价<br>日前偏差电费 ＝（日前中标量 − 合约量）× 日前出清价<br>实时偏差电费 ＝（实际量 − 日前中标量）× 实时价<br>净收益 ＝ 中长期电费 ＋ 日前偏差电费 ＋ 实时偏差电费 − 放电磨损 − 备用费用</div>
 <h3>为什么少发电还要扣钱？</h3><p>假设日前中标放电 10 兆瓦时，日前价 400 元/兆瓦时，计入 4,000 元。若实际只放出 8 兆瓦时，实时价 600 元/兆瓦时，则偏差电费为 −1,200 元。两项合计 2,800 元，扣除 160 元磨损后剩余 2,640 元。</p><p>买电量记负，卖电量记正。实际执行量与日前中标量一致时，实时偏差电费为零，日前偏差仍取决于合约量。期末库存单列，本局只计算当日现金收支和设定成本。</p>`;
 const sources=`<h3>教学模型的范围</h3><p>本游戏借鉴广东独立储能参与现货交易的流程。场站、天气、负荷、电价及费用均为虚构数据。仅供学习，不连接真实市场。</p>
 <h3>第 1～9 关及自由值班</h3><p>一天压缩为 8 个三小时时段，每段允许一个方向、一笔限价申报，报价范围为 0～1,000 元/兆瓦时。系统按预设节点价格、报价条件与电量约束顺序判断成交，储能站不影响价格。前三关电价由关卡设定。第四关起，两地边际报价和西电东送通道共同决定本站电价。使用无网损、单向输电的两节点模型。</p>
 <p>真实市场可涉及分段报价、96 点计划、网络安全约束和跨时段优化。游戏略去这些计算及整点荷电约束。实时执行由模拟调度与设备事件决定，备用冷却是练习风险决策的虚构选项。</p>
 <p>第 6～9 关和随机局带有中长期合约。假设合约结算参考点价格等于本站日前节点价，因此合约阻塞电费为零。统一用有符号电量展示充放电，省略辅助服务、分摊返还、考核和税费。日终成绩仅表示本局模拟净收益。</p>
 <h3>第二章 · 单节点练习</h3><p>使用缩小的虚构市场。各电源按报价从低到高供电，最后中标的一档报价为本段统一电价。同一档按申报功率比例分配。刚好用尽一档时，按该档报价计价。西部来电视为受通道上限约束的一档供电。第 14 关只考虑上一时段出力对本次增发的限制。练习不计算实时偏差、合约和期初电量成本。</p><h3>规则参考</h3><p><a href="https://drc.gd.gov.cn/attachment/0/517/517468/4148213.pdf#page=3" target="_blank" rel="noopener noreferrer">广东省新型储能参与电力市场交易实施方案</a>，第 3～4 页。</p>
 <p><a href="https://nfj.nea.gov.cn/xwzx/jgdt/202401/t20240131_235360.html" target="_blank" rel="noopener noreferrer">国家能源局南方监管局关于新型储能报量报价的介绍</a>。</p>
 <p><a href="https://nxepta.com/attached/file/20260205/20260205011306600.pdf#page=28" target="_blank" rel="noopener noreferrer">广东电力现货市场结算实施细则（2026 年修订）</a>，第 7.3 节，转载文本。</p>
 <p><a href="https://www.nea.gov.cn/20260109/b7b32f9ae65f417886574d3a3ccd5c1c/c.html" target="_blank" rel="noopener noreferrer">国家能源局 · 南方电网西电东送</a>，背景资料。游戏参数仅用于教学。</p>`;
 const sections={play:['玩法',intro],why:['出清',price],profit:['结算',accounting],sources:['依据',sources]};
 modal('交易手册',`<div class="switch" style="justify-content:space-around;margin-bottom:17px">${Object.entries(sections).map(([k,v])=>btn(k,v[0],k===page?'on':'')).join('')}</div><div>${sections[page][1]}</div>`,false,'manual');
 if(page==='why')merit();
}
function merit(){
 const load=+$('merit').value,price=load<=40?10:load<=80?400:780;
 $('demand').textContent=load+' 兆瓦';$('merit').style.setProperty('--pct',(load-5)/95*100+'%');
 $('meritText').innerHTML=[['光伏',40,10,0],['煤电',40,400,40],['燃气',20,780,80]].map(([name,cap,p,base])=>{
  const used=Math.min(cap,Math.max(0,load-base));
  return row(name+' · '+UnitView.tariff(p),`中标 ${used} / 可供 ${cap} 兆瓦`,p===price?'gold':'');
 }).join('')+`<div class="line">边际机组为 <b class="gold">${price===10?'光伏':price===400?'煤电':'燃气'}</b>，同一节点中标电量统一按 <b class="gold">${price} 元/兆瓦时</b> 计费。<br>光伏以 ${Math.min(load,40)} 兆瓦运行 1 小时，发电量为 ${Math.min(load,40)} 兆瓦时，售电费为 ${money(Math.min(load,40)*price)}。</div>`;
}
document.addEventListener('input',e=>{
 const t=e.target;
 if(t.id==='demoMW'||t.id==='demoTariff'){UnitView.demo();return}
 if(t.id==='merit'){merit();return}
 if(t.id==='range'){setAmount(+t.value);return}
 if(t.id==='amount'){draft.q=t.valueAsNumber;$('range').value=t.value;$('range').style.setProperty('--pct',(draft.limit?Math.min(100,+$('range').value/draft.limit*100):0)+'%');impact()}
 if(t.id==='bid'){draft.bid=t.valueAsNumber;impact()}
});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]');if(!b||b.disabled)return;
 const action=b.dataset.do,id=Number(b.dataset.id),delta=action==='less'?-1:1;
 if(School.action(action,b,id)||DayGuide.action(action,b,id)||extraStep(action,b,id))return;
 switch(action){
  case 'audio':data.sound=!data.sound;save();audioIcon();sound();toast(data.sound?'音效已开启':'音效已关闭');break;
  case 'units':UnitView.show();break;
  case 'choose':selectLevel(id);break;
  case 'newgame':restart(id);break;
  case 'manual':case 'play':manual();break;
  case 'sources':case 'why':case 'profit':manual(action);break;
  case 'limits':modal('为什么要报一个限价？',`<p>买电时，最高买价是你愿意付的上限。假如最高买价填 160 元/兆瓦时，市场出清价为 120 元/兆瓦时，满足成交条件时你按 120 元/兆瓦时买入。</p><p>卖电时，最低卖价是你愿意接受的底价。假如卖价填 600 元/兆瓦时，出清价只有 550 元/兆瓦时，这笔就会落选。</p><div class="actions">${btn('why','体验边际出清','btn')}${btn('close','返回申报','btn primary')}</div>`);break;

  case 'slot':case 'goto':
    if(action==='goto')closeBox();
    if(autoTimer)pause();
    s.i=id;render();if(action==='goto')moveToGame();if(e.detail===0)$('hit').querySelectorAll('button')[id].focus({preventScroll:true});break;
  case 'power':case 'qty':case 'price':tab=action;render(false);break;
  case 'buy':case 'sell':{const next=action==='buy'?-1:1;if(next!==draft.dir){initDraft(next);ticket()}break}
  case 'max':setAmount(draft.limit);break;
  case 'more':case 'less':
   if(b.dataset.for==='amount'){setAmount(round((draft.q||0)+delta))}
   else{draft.bid=Math.max(0,Math.min(1000,Math.round((draft.bid||0)+delta*10)));$('bid').value=draft.bid;impact()}break;
  case 'add':add();break;
  case 'cancelorder':s.orders[s.i]=null;render();toast('已撤销本段申报');break;
  case 'orders':ordersBox();break;
  case 'clear':modal('清除全部计划',`<p>将撤销当前的 ${m.count} 笔申报，保留本局行情。</p><div class="actions">${btn('orders','返回','btn')}${btn('reset','确认清除','btn primary')}</div>`);break;
  case 'reset':s.orders=Array(8).fill(null);s.i=d.focus;closeBox();render();break;
  case 'submit':ordersBox(true);break;
  case 'clearDA':clearDA();break;
  case 'prepare':prepare();break;
  case 'startRT':case 'backup':startRT(action==='backup');break;
  case 'auto':autoRun();break;
  case 'onestep':case 'skip':pause();advance(action==='skip');break;
  case 'finish':finish();break;
  case 'detail':detail(Number.isInteger(id)?id:s.i);break;
  case 'quiz':quiz();break;
  case 'answer':
   if(s.answer===null){s.answer=id;updateRecord();render();if(id===s.quiz.correct)sound(true)}quiz();break;
  case 'replay':replay();break;
  case 'keep':case 'again':restart(s.l,s.seed,action==='keep');break;
  case 'next':restart(s.l+1);break;
  case 'random':restart(days.length);break;
  case 'close':closeBox();break;
 }
});
$('popup').addEventListener('click',e=>{if(e.target===$('popup')){let a=$('popup').getBoundingClientRect();if(e.clientX<a.left||e.clientX>a.right||e.clientY<a.top||e.clientY>a.bottom)closeBox()}});
let resizeId;
window.addEventListener('resize',()=>{clearTimeout(resizeId);resizeId=setTimeout(()=>School.resize(),75)});
School.init();
