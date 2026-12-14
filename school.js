'use strict';
const School=(()=>{
const chapters=[
 {title:'低买高卖',name:'教学篇',first:0,end:2,desc:'选两个时段，试试低价充电、高价放电。',color:'teal'},
 {title:'西电东送',name:'第一章',first:3,end:8,desc:'看天气、来水和线路，判断广东电价。',color:'blue'},
 {title:'谁决定电价',name:'第二章',first:9,end:15,desc:'按报价顺序供电，找出谁补上了最后的缺口。',color:'gold'}
];
const code=i=>String(i+1).padStart(2,'0');
const idTag=i=>`data-id="${i}"`;
// 本章用功率出清，连续供电 3 小时后才得到计费电量。
const power=x=>n(x)+' 兆瓦';
const energy=x=>n(x)+' 兆瓦时';
const price=x=>n(x)+' 元/兆瓦时';
const bidEnergy=q=>`${power(q)} × 3 小时 = ${energy(q*3)}`;
const priceOptions=(list,picked)=>list.map(p=>`<option value="${p}" ${picked===p?'selected':''}>${price(p)}</option>`).join('');
const mode=()=>data.hard?'hard':'easy';
const modeName=()=>data.hard?'挑战模式':'轻松模式';
const currentLab=()=>data.labs[mode()];
const ranks=i=>i>=9?data.badges[mode()][i-9]:data.record[i]?.stars;
const done=i=>i>=9?!!ranks(i):!!data.record[i]?.count;
const indices=c=>Array.from({length:c.end-c.first+1},(_,i)=>i+c.first);
const arrows='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>';
function scene(name){
 data.scene=name;
 if(name==='day')data.dayStarted=true;
 document.body.className=name+'Scene'+(name==='day'&&!data.hard?' easyDay':'');
 $('mapHome').hidden=name==='home';
 $('mapHome').innerHTML=ic('map')+'<span>章节地图</span>';
 $('levels').innerHTML=ic('list')+'<span>选择关卡</span>';
}
function home(){
 pause();closeBox();scene('home');
 $('banner').innerHTML=`<div class="chapter"><b>值班大厅</b>广州 · 珠江储能站</div><h1>储能交易员</h1><div class="goal">从第一笔充放电，到看懂市场出清。</div><div class="pin">${ic('battery',17,'var(--teal)')}额定功率 10 兆瓦　容量 30 兆瓦时</div>`;
 drawStation(2,0,4);
 for(const k of ['intel','stages','extended','bottom'])$(k).innerHTML='';
 const dayResume=data.dayStarted?btn('resumeDay',ic('clock',16)+`返回${s.l===9?'随机局':days[s.l].name} · ${keys[s.phase]}`,'btn slim'):'';
 const labResume=currentLab()?btn('resumeLab',ic('chart',17)+'返回'+Lessons.list[currentLab().i].name,'btn slim'):'';
 $('game').innerHTML=`<section class="lobby">
 <div class="routeSelect"><div><h2>${ic('map',22,'var(--teal)')}选择章节</h2><p class="small muted">${data.hard?'自行申报电量和价格。第二章提交后揭晓实际需求。':'小满陪你逐步操作。可以跳关，答错也能继续。'}</p></div>
 <div class="difficulty" role="group" aria-label="选择难度">${['轻松模式','挑战模式'].map((v,i)=>btn('mode',v,'',idTag(i)+` aria-pressed="${!!i===data.hard}"`)).join('')}</div></div>
 <div class="chapters">${chapters.map((c,j)=>{
   const levels=indices(c),finished=levels.filter(done).length,total=levels.length,next=levels.find(i=>!done(i))??c.first;
   return `<article class="panel course" style="--tone:var(--${c.color})">
   <button class="cover" data-do="chapter" data-id="${j}" aria-label="查看${c.name}关卡"><canvas id="cover${j}" aria-hidden="true"></canvas><span>${c.name}</span></button>
   <div class="courseInner"><div class="between"><h2>${c.title}</h2><span class="small muted">${finished} / ${total} 关</span></div>
   <p>${c.desc}</p><div class="routeDots">${levels.map(i=>`<i class="${done(i)?'known':''}"></i>`).join('')}</div>
   <div class="courseActs">${btn('enter',(finished===total?'重温':finished?'继续':'开始')+`第 ${code(next)} 关`+arrows,'btn '+(j===0?'primary':''),idTag(next))}${btn('chapter','选关','pickChapter',idTag(j)+` aria-label="${c.name}选关"`)}</div></div></article>`
 }).join('')}</div>
 <div class="coach">${traderAvatar()}<div class="words"><b>带教员 · 小满</b><p>${data.hard?'第二章可以在同一组行情下重复报价，比较每次中标的电量。':'第一次值班，从第 01 关学买卖。想知道电价怎么来，直接去第 10 关。'}</p></div>${btn('randomDay',ic('retry',17)+'随机值班','btn slim')}</div>
 ${dayResume||labResume?`<div class="resumeList"><span class="muted small">最近游玩</span>${dayResume}${labResume}</div>`:''}
 </section>`;
 chapters.forEach((_,i)=>drawChapterArt($('cover'+i),i));save();
}
function menu(page=data.scene==='lab'?2:data.scene==='day'?(s.l<3?0:1):0){
 const c=chapters[page];
 const content=indices(c).map(i=>{
  const level=i>=9?Lessons.list[i-9]:days[i],best=ranks(i);
  const label=i>=9?level.tag:level.label;
  const active=i<9?data.dayStarted&&s.l===i:currentLab()?.i===i-9;
  return btn('enter',`<span class="num">${code(i)}</span><div class="levelCopy"><div class="between"><strong>${level.name}</strong><em>${best?medals(best):done(i)?'已完成':label}</em></div><span class="small">${i<9?level.desc:level.news}</span><div class="levelBottom"><b>${i<9?(data.hard?'目标 ':'加星目标 ')+money(level.target):data.hard?'挑战 '+money(level.target):i===15?'亲自报价':'预测与试验'}</b>${active?'<span>继续本关</span>':done(i)?'<span>重新体验</span>':''}</div></div>`,'level '+(active?'active':''),idTag(i));
 }).join('');
 modal('选择关卡',`<div class="switch routeTabs">${chapters.map((t,i)=>btn('chapter',t.name,i===page?'on':'',idTag(i))).join('')}</div>
  <p class="note">${modeName()} · ${c.title}　${page===2?'三小时单时段练习，市场规模已缩小。':'完整交易日，储能站接受市场价格。'}</p>
  <div class="levelGrid">${content}</div>
  <div class="between"><button data-do="home" class="ghost">章节地图与难度</button>${btn('randomDay','随机值班','btn slim')}</div>
  ${data.recent.length?`<details><summary>近期交易日</summary>${data.recent.map(a=>row(a.l===9?'随机值班':days[a.l].name,`${a.count} 笔　${money(a.net)}　${a.stars} 星`)).join('')}</details>`:''}`,true,'menu');
}
function top(){window.scrollTo({top:0,behavior:'instant'})}
function enter(i){
 if(i>=9){
   if(currentLab()?.i===i-9)openLab();
   else start(i-9);
 }else if(data.dayStarted&&s.l===i){
   closeBox();render();top();
 }else selectLevel(i);
}
function start(i){
 data.labs[mode()]={i,chosen:'',value:Lessons.list[i].now,exp:false,solved:false,shots:[],q:3,bid:600,guess:400,sent:false,seen:[]};
 openLab();
}
function openLab(){pause();closeBox();scene('lab');lab();top()}
function init(){
 data.hard=!!data.hard;
 data.dayStarted=data.dayStarted??!!(data.save&&(s.phase||s.forecast||s.orders.some(Boolean)));
 data.badges??={hard:{},easy:{}};
 data.labs??={};
 // 第 15 关在旧版中保存的是以「元」结尾的选项。
 const old=data.labs.easy;
 if(old?.i===5&&/^\d+ 元$/.test(old.chosen))old.chosen+='/兆瓦时';
 d=day();m=plan(d,s.orders,myCurve());result=run(d,s.orders,s.backup);
 if(data.scene==='lab'&&currentLab())openLab();
 // 旧存档只记录交易日。保留进行中的交易，后续按玩家离开时的页面恢复。
 else if((data.scene==='day'||!data.scene)&&data.dayStarted)render();
 else home();
}
function resize(){
 if(data.scene==='day'){chart();drawStation(s.l,s.phase,s.progress)}
 else if(data.scene==='lab'){drawStation(currentLab().i,0,4);plot()}
 else drawStation(2,0,4);
}
const palette={solar:'#ffd269',coal:'#8cb6ed',gas:'#fa937e',battery:'#54eac5',import:'#78d6ec',reserve:'#cca4ff'};
const symbols={
 solar:'M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
 coal:'M2 21V10l6 3v-3l6 3 2-10h4l2 18H2Zm5-4h1m4 0h1m4 0h1',
 gas:'M13 2c1 8-10 9-9 15a8 8 0 0 0 16-2c0-3-1-5-3-7l-2 4c1-4 0-7-2-10Zm-1 11c4 4 4 8 0 9-5-2-3-6 0-9Z',
 battery:iconStub(),import:'M3 8h17m-6-6 6 6-6 6M3 16h9M3 21h16',reserve:'M12 3 2 21h20L12 3Zm0 6v5m0 2v2'
};
function iconStub(){return 'M5 5h14v17H5zM9 2h6m-2 6-4 6h6l-4 5'}
function pict(id){
 return `<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="${palette[id]}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${symbols[id]}"/></svg>`;
}
function info(z=currentLab()){
 const i=z.i,l=Lessons.list[i],trade=data.hard||i===6;
 const revealed=trade?z.sent:!!z.chosen;
 const order=trade&&(data.hard||z.sent)?{quantity:z.q,bid:z.bid}:{};
 const known=data.hard&&(revealed||z.shots.length>0);
 const r=Lessons.clear(i,z.value,order,known);
 const ref=Lessons.clear(i,l.now,{},known);
 const base=trade?ref:Lessons.clear(i,l.base);
 return {z,i,l,trade,revealed,r,ref,base};
}
function meritBoard(v){
 const {z,i,r,l,trade,revealed,base}=v;
 const compare=!revealed?'':trade?'储能未入场':z.exp?'原题':i>0?'变化前':'';
 const old=z.exp&&!trade?v.ref:base;
 const label=data.hard?(revealed||z.shots.length?'实际需求':'预计需求'):z.exp?'试验需求':'用电需求';
 const rows=r.units.map(u=>{
  const active=revealed&&u.marginal;
  const share=revealed?u.win/u.cap*100:0;
   return `<div class="sourceLine ${active?'setsPrice':''} ${u.id==='battery'?'ownBid':''}" style="--source:${palette[u.id]}">
   <div class="sourceName">${pict(u.id)}<b>${u.name}</b>${active?'<em>边际</em>':u.id==='battery'?'<em>你</em>':''}</div>
   <div class="sourceBid mono">${n(u.price)}</div>
   <div class="meter"><div style="width:${Math.min(100,u.cap/40*100)}%"><i style="width:${share}%"></i></div></div>
   <span class="mono awarded">${revealed?n(u.win):'待定'}<span class="muted"> / ${n(u.cap)}</span></span>
  </div>`;
 }).join('');
 return `<div class="panelhead"><h2>${ic('list',21,'var(--teal)')}机组报价</h2><span class="need">${label} <b>${n(r.demand)}</b> 兆瓦</span></div>
  <div class="orderHint">按报价从低到高排列。功率 × 3 小时 = 本段电量。</div>
  <div class="sourceLine labels"><span>电源</span><span>报价<small>元/兆瓦时</small></span><span>供电情况</span><span>中标 / 可供<small>兆瓦</small></span></div>
  ${rows}
  ${revealed?`<div class="marketResult" aria-live="polite">
    <div><small>边际机组</small><strong>${r.marginal}</strong></div>
    <div><small>统一出清价</small><strong class="gold">${n(r.price)} <small>元/兆瓦时</small></strong></div>
    ${compare?`<div><small>${compare}电价</small><strong>${n(old.price)} <small>元/兆瓦时</small></strong></div>`:''}
   </div>`:`<div class="unseen">${ic('signal',18)}${data.hard?(z.shots.length?'行情保持不变，提交后重新出清。':'提交后公布实际需求和中标结果。'):trade?'选一笔申报，看看能否替代燃气。':'先做一次判断，揭晓后查看各家中标量。'}</div>`}
  ${revealed?`<div class="labTools"><span class="small muted">实色表示中标部分</span>${btn('steps','逐步看出清 '+arrows,'ghost')}</div>`:''}`;
}
function plot(){
 if($('auctionPlot'))$('auctionPlot').innerHTML=meritBoard(info());
}
function hintFor(v){
 const {z,l,i,r,trade,revealed,base}=v;
 if(!revealed){
  if(data.hard){
   if(z.shots.length)return `同一轮行情，实际需求仍为 ${r.demand} 兆瓦。试试只变更一项申报条件，对照两次结果。`;
   return '你已有 27 兆瓦时，最多连续 3 小时放电 9 兆瓦。需求可能在预报上下 3 兆瓦内变化。';
  }
  return l.tip;
 }
 if(trade){
  if(!r.win)return `其他机组已满足需求。你的最低卖价 ${price(z.bid)} 高于出清价 ${price(r.price)}，这次没有中标。`;
  const marginal=r.units.find(x=>x.id==='battery').marginal;
  if(marginal&&r.marginal.includes('、'))return `储能与其他机组同报 ${price(r.price)}。同价档一起定价，所需功率按申报量占比分配。`;
  if(marginal)return `轮到储能时还缺 ${n(r.win)} 兆瓦。${r.win<z.q?'你报了 '+z.q+' 兆瓦，只需其中一部分。':''}现在你的报价决定了市场电价。`;
  return `储能中标 ${n(r.win)} 兆瓦。${r.marginal}补足最后的缺口，你报了 ${price(z.bid)}，成交价是 ${price(r.price)}。`;
 }
 if(!z.exp)return l.lesson;
 const gas=r.units.find(u=>u.id==='gas').win;
 const last=r.units.find(u=>u.marginal);
 const room=r.units.filter(u=>u.price<780).reduce((total,u)=>total+u.cap-u.win,0);
 const why=gas?`燃气还要补 ${n(gas)} 兆瓦。`:room?`不用燃气，便宜的电源还剩 ${n(room)} 兆瓦可供。`:'正好用完比燃气便宜的电，再增加 1 兆瓦需求就得用燃气。';
 const hint=l.check(z.value,r)?'':i===0?'试着再提高需求。':i===3?(gas>5?'让煤电多供一些。':'把煤电可供功率调低一点。'):gas?(i===1?'试着降低需求。':'试着多供应一些低价电。'):i===1?'需求还能再增加。':'试试更小的数值。';
 return `${why}${last.name}定价 ${price(r.price)}。${hint}`;
}
function awardedEnergy(r){
 const op=round(r.win)===r.win&&round(r.sold)===r.sold?'=':'≈';
 return `${power(r.win)} × 3 小时 ${op} ${energy(r.sold)}`;
}
function settlementLines(r){
 const op=round(r.sold)===r.sold?'=':'≈';
 const subtotal=(quantity,rate,total)=>`${quantity} × ${price(rate)} ${op} ${money(total)}`;
 return `<div class="labMath">${row('中标电量',awardedEnergy(r))}
 ${row('售电费',subtotal(energy(r.sold),r.price,r.gross))}
 ${row('放电磨损',subtotal(energy(r.sold),WEAR,r.wear))}
 ${row('扣磨损净额',`${money(r.gross)} − ${money(r.wear)} = ${money(r.net)}`,'teal')}
 ${row('剩余电量',`${energy(27)} − ${energy(r.sold)} ${op} ${energy(r.left)}`)}</div>`;
}
function explain(){
 const v=info(),{r,l,i,trade,base,z}=v;
 let rest=r.demand;
 const bands=[];
 for(const u of r.units){
   if(u.win===0)continue;
   if(bands.at(-1)?.price===u.price)bands.at(-1).units.push(u);
   else bands.push({price:u.price,units:[u]});
 }
 let process=bands.map((g,k)=>{
  const before=rest;
  rest-=g.units.reduce((sum,u)=>sum+u.win,0);
  const last=k===bands.length-1;
  const same=g.units.length>1;
  return `<div class="walk"><span>${k+1}</span><div><b>${g.units.map(u=>u.name).join('、')} · ${price(g.price)}</b><p>还需 ${n(before)} 兆瓦。${same?'同价按申报比例分配，':''}${g.units.map(u=>`${u.name}供应 ${n(u.win)} 兆瓦`).join('，')}。${last?'需求刚好满足，按这一档的报价定价。':'还差 '+n(rest)+' 兆瓦，继续看下一个报价。'}</p></div></div>`;
 }).join('');
 const rejected=r.units.filter(u=>!u.win).map(u=>u.name).join('、');
 const pv=r.units.find(u=>u.id==='solar');
 modal('出清过程 · '+l.name,`<p>需要 ${r.demand} 兆瓦，按报价由低到高依次供电。</p>${process}
 ${rejected?`<p>${rejected}没有中标，需求已经满足。</p>`:''}
 <div class="box"><b class="gold">所有中标电源按 ${price(r.price)}计费</b>
 ${pv?`<p>光伏报价 ${price(pv.price)}，按出清价收款。本段光伏电费为 ${power(pv.win)} × 3 小时 × ${price(r.price)} = ${money(pv.win*3*r.price)}。</p>`:''}</div>
 ${trade?`<h3>储能账单</h3>${settlementLines(r)}
 <p class="note">库存起始为 27 兆瓦时，计算采用未取整功率。只核算这三小时的售电费和磨损，未计入期初电量成本。若本次不申报，出清价为 ${price(base.price)}。</p>`:''}
 <div class="actions">${btn('close','返回练习','btn primary')}</div>`,false,'walk');
}
function question({i,ref}){
 const unit=id=>ref.units.find(u=>u.id===id);
 if(i===2)return {title:'燃气需要补多少？',help:'把光伏和煤电的可供功率相加，再看离需求差多少。',choices:['0 兆瓦','6 兆瓦','12 兆瓦'],answer:n(unit('gas').win)+' 兆瓦'};
 if(i===4)return {title:'为什么煤电只能供 30 兆瓦？',help:'煤电额定上限仍有 40 兆瓦。回看本关情报，找出限制。',choices:['需求只有 30 兆瓦','燃气报价更低','本段增发速度受限'],answer:'本段增发速度受限'};
 if(i===5)return {title:'受端电价是多少？',help:'先算出能送到这里的电量，再看哪一档补齐需求。',choices:[200,400,780].map(price),answer:price(ref.price)};
 return {title:'谁决定电价？',help:'找到刚好满足需求时，最后用到的那一档电源。',choices:ref.units.map(u=>u.name),answer:ref.marginal,units:ref.units};
}
function stepControls(v){
 const {l,z,r}=v;
 const q=question(v);
 if(!z.chosen){
  return `<h2>${ic('pen',21,'var(--teal)')}${q.title}</h2>
  <p class="subline">${q.help}</p>
  <div class="answers">${q.choices.map((name,k)=>btn('guessUnit',q.units?pict(q.units[k].id)+`<b>${name}</b><span>${price(q.units[k].price)}</span>`:`<b>${name}</b>`,'option',idTag(k))).join('')}</div>
  <p class="note">选一个就能看到结果。答错也可以继续。</p>`;
 }
 const hit=q.answer===z.chosen,success=z.exp&&l.check(z.value,r);
 return `<div class="verdict ${hit?'teal':'gold'}">${hit?'判断正确 · '+q.answer:'你选了「'+z.chosen+'」，原题答案为「'+q.answer+'」'}</div>
   <h3>动手试试</h3><p>${l.task}</p><div class="small muted">${l.label}</div>
   <div class="threeWays">${l.steps.map(x=>btn('experiment',`${n(x)} <small>兆瓦</small>`,'btn',idTag(x)+` aria-pressed="${z.exp&&x===z.value}"`)).join('')}</div>
   <div class="experimentNote">${z.exp?success?'<span class="teal">目标达成，获得试验星。</span>':'看一眼中标量，再试一个数值。':'选择数值后，市场会重新出清。'}</div>
   <div class="labTools">${btn('original','还原原题','ghost')}${btn('steps','查看计算','ghost')}</div>`;
}
function options(v){
 const {z,r}=v;
 return `<h2>${ic('battery',21,'var(--teal)')}你来报量报价</h2>
 <p class="subline">已有 27 兆瓦时。争取让储能替代燃气，成为边际电源。</p>
 <div class="answers">${Lessons.offers.map((o,k)=>btn('offer',`<b>${o.quantity} 兆瓦</b><span>最低卖价 ${price(o.bid)}</span>${z.seen.includes(k)?ic('check',16):''}`,'option',idTag(k)+` aria-pressed="${z.sent&&z.q===o.quantity&&z.bid===o.bid}"`)).join('')}</div>
 <p class="note">已试 ${z.seen.length} / 3 种。每次都从 27 兆瓦时重新开始。</p>
 ${z.sent?bill(r):''}`;
}
function bill(r){
 return `<div class="bill"><div class="energyLine"><span>中标功率 × 时长 = 中标电量</span><b>${awardedEnergy(r)}</b></div>${row('售电费',money(r.gross))}${row('放电磨损',money(-r.wear))}${row('扣磨损净额',money(r.net),'teal')}</div>`;
}
function advanced(v){
 const {r,z,l,revealed}=v;
 const field=(id,title,value,min,max,unit)=>`<div class="bidKnob"><label class="between" for="${id}">${title}<span><b id="${id}Value">${value}</b> ${unit}</span></label>
  <div class="fineTune">${btn('nudge','−','',idTag(-1)+` data-for="${id}" aria-label="减少${title}"`)}
  <input type="range" id="${id}" class="range" value="${value}" min="${min}" max="${max}" step="1" aria-valuetext="${n(value)} ${unit}" style="--accent:var(--teal);--pct:${(value-min)/(max-min)*100}%">
  ${btn('nudge','＋','',idTag(1)+` data-for="${id}" aria-label="增加${title}"`)}</div></div>`;
 if(revealed)return `<div class="verdict ${r.net>=l.target?'teal':'gold'}">${r.net>=l.target?'挑战达成':r.win?'已中标，试试另一种报价':'本次未中标'}</div>
 <p class="subline">需求预报 ${power(l.demand)}，实际 ${power(r.demand)}。申报 ${power(z.q)}，最低卖价 ${price(z.bid)}。</p>
 ${bill(r)}<div class="small muted">目标净额 ${money(l.target)} · ${z.guess===r.price?'电价预测正确':`预测 ${price(z.guess)}，出清 ${price(r.price)}`}</div>
 ${btn('rebid','沿用行情，再报一次','btn confirm')}`;
 const prices=[...new Set(r.units.map(u=>u.price))];
 return `<h2>${ic('pen',21,'var(--teal)')}储能申报</h2><p class="subline">本段目标净额 ${money(l.target)}，只计售电费和放电磨损。</p>
 ${field('askMW','申报功率',z.q,1,9,'兆瓦')}
 <p class="small muted bidEnergy">全额中标时将卖出<br><b id="askEnergy">${bidEnergy(z.q)}</b></p>
 ${field('askPrice','最低卖价',z.bid,0,1000,'元/兆瓦时')}
 <label class="between guessSelect">预测出清价<select id="askGuess" aria-label="预测出清价">${priceOptions(prices,z.guess)}</select></label>
 ${btn('clearAuction','提交报价并出清','btn primary')}`;
}
function award(v){
 const {z,r,trade,l}=v;
 if(!v.revealed)return 0;
 if(!trade)return 1+Number(z.chosen===question(v).answer)+Number(z.solved);
 if(!data.hard)return 1+Number(z.seen.includes(1))+Number(z.seen.length===3);
 return 1+Number(r.net>=l.target)+Number(z.guess===r.price);
}
function logTable(v){
 const {z,trade}=v;
 if(!trade||!z.shots.length)return '';
 const prev=z.shots[1],now=z.shots[0];
 let explanation=prev?`${now.net===prev.net?'与上次净额相同':'比上次'+(now.net>prev.net?'多得 ':'少得 ')+money(round(Math.abs(now.net-prev.net)))}。${now.price!==prev.price?`出清价从 ${price(prev.price)} 变为 ${price(now.price)}，`:'出清价没变，'}中标电量从 ${energy(prev.sold)} 变为 ${energy(now.sold)}。`:'再报一次，在同样的行情下比较结果。';
 if(prev&&now.sold>prev.sold&&now.price<prev.price&&now.net<prev.net){
  const loss=round(prev.sold*(prev.price-now.price)),extra=round((now.sold-prev.sold)*(now.price-WEAR));
  explanation+=`原来能卖出的 ${n(prev.sold)} 兆瓦时也跟着降价，少收 ${money(loss)}。新增电量扣除磨损后只带来 ${money(extra)}。`;
 }
 return `<section class="panel labHistory"><div class="panelhead"><h3>${ic('chart',20,'var(--teal)')}报价对照</h3><small class="muted">最近 5 次 · 每次独立计费</small></div>
 <p class="note">${explanation}</p><div class="twrap"><table><thead><tr><th>申报功率</th><th>最低卖价</th><th>谁定价</th><th>出清价</th><th>中标电量</th><th>扣磨损净额</th></tr></thead><tbody>${z.shots.map((t,k)=>`<tr><td>${!k?'本次 · ':''}${t.q} 兆瓦</td><td>${price(t.bid)}</td><td>${t.setter}</td><td>${price(t.price)}</td><td>${n(t.sold)} 兆瓦时</td><td class="teal">${money(t.net)}</td></tr>`).join('')}</tbody></table></div></section>`;
}
function log(){
 const {z,r}=info();
 const shot={q:z.q,bid:z.bid,price:r.price,sold:r.sold,net:r.net,setter:r.marginal};
 z.shots=[shot,...z.shots].slice(0,5);
}
function lab(){
 const v=info(),{l,z,i,r,trade,revealed}=v;
 const starsNow=award(v),records=data.badges[mode()];
 if(starsNow)records[i]=Math.max(starsNow,records[i]||0);
 $('banner').innerHTML=`<div class="chapter"><b>第二章 · 第 ${i+10} 关</b>${modeName()}</div><h1>${l.name}</h1><div class="goal">${l.tag}　·　单时段练习<span class="mobilePeriod"> · 3 小时</span></div><div class="pin">${ic('clock',16,'var(--teal)')}时长 3 小时</div>`;
 drawStation(i,0,4);
 const ticker=data.hard?'预报 · '+l.news:z.exp?`试验中 · ${l.label}从 ${power(l.now)} 调至 ${power(z.value)}。点击回看原题。`:l.news;
 $('intel').innerHTML=`<div class="wrap briefing">${btn('labNews',ic('signal',18)+'本关情报','intelTitle')}${btn('labNews',ticker,'ticker')}<div class="quick">${btn('labRules',ic('book',17)+'出清规则','editPx')}</div></div>`;
 const step=trade?(revealed?2:1):!z.chosen?0:z.exp?2:1;
 const names=trade?['查看情报','储能报价','出清复盘']:['预测结果','查看出清','动手试验'];
 $('stages').innerHTML=names.map((x,j)=>(j?`<i class="${j<=step?'ok':''}"></i>`:'')+`<div class="${j<step?'done':j===step?'active':''}"><b>${j<step?ic('check',16):'0'+(j+1)}</b>${x}</div>`).join('');
 const controls=data.hard?advanced(v):trade?options(v):stepControls(v);
 $('game').innerHTML=`<div class="board labBoard"><div class="left"><section class="panel" id="auctionPlot">${meritBoard(v)}</section>
  <section class="coach">${traderAvatar()}<div class="words"><b>带教员 · 小满</b><p>${hintFor(v)}</p></div></section></div>
  <section class="panel choiceDesk" aria-label="本关操作">${controls}</section></div>`;
 const scoreText=data.hard?'完成出清、达到目标、猜中价格各得一星。':trade?'尝试报价、成为边际电源、试完三种方案各得一星。':'揭晓结果、判断正确、完成试验各得一星。';
 $('bottom').innerHTML=`<div class="bar labBar"><div><div class="align">本关最佳 ${medals(records[i]||0)}</div><p class="small muted">${scoreText}</p></div><div class="align">${btn('resetLab',ic('retry',16)+'重玩','btn')}${btn(i===6?'graduate':'nextLab',i===6?'完成本章':'下一关'+arrows,'btn primary',!revealed?'disabled':'')}</div></div>`;
 $('extended').innerHTML=logTable(v);
 save();
}
function refresh(){
 const el=document.activeElement;
 const token=el?.dataset.do,val=el?.dataset.id;
 
 lab();
 if(token){
 const target=Array.from(document.querySelectorAll('#game [data-do]')).find(e=>e.dataset.do===token&&e.dataset.id===val);
 target?.focus({preventScroll:true});
 }
 if(innerWidth<901)$('stages').scrollIntoView({block:'start'});
}
function guideModal(news){
 const {l,z,trade,r}=info();
 const rules=`<h3>边际机组是什么？</h3><p>看还需要哪一家供电，才能刚好满足需求。这家电源处在成交的边缘，称为边际机组。本章以最后中标的一档报价作为统一出清价。</p>
 <div class="box">光伏最多供 40 兆瓦，报价 10 元/兆瓦时。煤电最多供 40 兆瓦，报价 400 元/兆瓦时。若需要 65 兆瓦，光伏供 40 兆瓦，煤电补 25 兆瓦。两家都按 400 元/兆瓦时卖电。</div>
 <h3>怎样看报价表？</h3><p>从上到下优先用便宜的电。条形越长，可供功率越大。实色表示中标部分。同价按各自申报功率占比分配，刚好用尽一档时用该档定价。每次只模拟 3 小时。</p>
 <h3>本章与前九关有什么区别？</h3><p>前九关按市场给出的电价交易。这里把市场缩小到一个节点，让你看清某一次报价怎样影响出清价。第 15 关的西部来电只算能送到这里的部分。</p>`;
 modal(news?'本关情报 · '+l.name:'出清规则',`${news?`<p>${l.news}</p><div class="box">${data.hard?'预计需求 '+l.demand+' 兆瓦，实际需求最多上下浮动 3 兆瓦。同一关重玩时行情固定。':l.tip}</div>`:rules}
 ${trade?'<h3>怎样计算储能收入？</h3><p>已备好 27 兆瓦时，整段最大放电功率 9 兆瓦。中标功率乘 3 小时得到电量，再乘出清价得到售电费。放电磨损按 20 元/兆瓦时计算。期初购电成本、实时偏差和合约均不计入。</p>':''}
 <div class="actions">${news?btn('labRules','出清规则','btn'):''}${btn('close','回到本关','btn primary')}</div>`);
}
function graduate(){
 const count=indices(chapters[2]).filter(done).length;
 const next=indices(chapters[2]).find(i=>!done(i));
 modal(count===7?'第二章完成':'第 16 关完成',`<div class="box"><b class="teal">${modeName()} · 已体验 ${count} / 7 关</b><p>先看每档有多少电，再看最后还需要谁。你的电量足以替代燃气时，自己也可能决定成交价。</p></div>
 <div class="actions">${btn('home','回到章节地图','btn')}${next!==undefined?btn('enter','前往第 '+code(next)+' 关','btn primary',idTag(next)):btn('chapter','回顾本章','btn primary',idTag(2))}</div>`);
}
function action(name,b,id){
 switch(name){
  case 'home':home();top();return true;
  case 'mode':data.hard=!!id;home();return true;
  case 'chapter':menu(id);return true;
  case 'enter':enter(id);return true;
  case 'resumeDay':closeBox();render();top();return true;
  case 'resumeLab':openLab();return true;
  case 'randomDay':selectLevel(days.length);return true;
  case 'toLab':enter(9);return true;
 }
 if(data.scene!=='lab')return false;
 const v=info(),{l,r,z,i}=v;
 switch(name){
  case 'manual':guideModal(false);return true;
  case 'labNews':guideModal(true);return true;
  case 'labRules':guideModal(false);return true;
  case 'steps':explain();return true;
  case 'graduate':graduate();return true;
  case 'nextLab':start(i+1);return true;
  case 'resetLab':start(i);return true;
  case 'nudge':{
   const input=$(b.dataset.for);
   input.value=Math.max(+input.min,Math.min(+input.max,+input.value+id));
   changeOffer(input);return true;
  }
  case 'guessUnit':{const q=question(v);z.chosen=q.choices[id];sound(z.chosen===q.answer);break}
  case 'experiment':z.value=id;z.exp=true;
    if(l.check(id,Lessons.clear(i,id))){z.solved=true;sound(true)}
    break;
  case 'original':z.value=l.now;z.exp=false;break;
  case 'offer':{
    const o=Lessons.offers[id];z.q=o.quantity;z.bid=o.bid;z.sent=true;
    if(!z.seen.includes(id))z.seen.push(id);
    log();sound(id===1);break;
  }
  case 'clearAuction':z.guess=Number($('askGuess').value);z.sent=true;log();sound(info().r.net>=l.target);break;
  case 'rebid':z.sent=false;break;
  default:return false;
 }
 refresh();return true;
}
function changeOffer(input){
 if(!['askMW','askPrice','askGuess'].includes(input.id))return;
 const z=currentLab(),val=Number(input.value);
 if(input.id==='askGuess'){z.guess=val;save();return}
 if(input.id==='askMW'){z.q=val;$('askEnergy').textContent=bidEnergy(z.q)}
 else z.bid=val;
 $(input.id+'Value').textContent=val;
 input.setAttribute('aria-valuetext',input.id==='askMW'?power(val):price(val));
 input.style.setProperty('--pct',(val-Number(input.min))/(Number(input.max)-Number(input.min))*100+'%');
 const select=$('askGuess'),prices=[...new Set(info().r.units.map(u=>u.price))];
 z.guess=prices.includes(+select.value)?+select.value:z.bid;
 select.innerHTML=priceOptions(prices,z.guess);
 plot();save();
}
document.addEventListener('input',event=>changeOffer(event.target));
return {init,scene,action,resize,menu};
})();
