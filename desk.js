'use strict';
// 表格按列标注单位，避免电价和电费混在一起。算式中的数字则与单位一同换行。
const deskCols=(titles,unit='')=>titles.map(title=>`<th scope="col">${title}${unit?`<span class="deskColUnit">${unit}</span>`:''}</th>`).join('');
function deskValue(value,unit,group=false){
 const label=`${n(Math.abs(value))} <span>${unit}</span>`;
 return `<span class="deskValue">${value<0?(group?'(−'+label+')':'−'+label):label}</span>`;
}
const deskFee=x=>deskValue(x,'元',true);
const deskCost=(gross,cost,cash)=>`${deskFee(gross)} − ${deskFee(cost)} ＝ ${deskValue(cash,'元')}`;
const signCash=x=>(x>0?'+':'')+money(x);
const contractAt=i=>Trading.signedContract(d,i);
const contractCount=()=>d.contract?.filter(c=>c?.q).length||0;
const userPx=i=>s.forecast?.[i]??d.f[i];
const myCurve=()=>d.f.map((_,i)=>userPx(i));
const canSeeReal=i=>s.phase===3||(s.phase===2&&s.progress>=i);
const stageName={f:'开局预测',da:'日前出清',rt:'实时运行'};
const available=i=>canSeeReal(i)?'rt':s.phase?'da':'f';
const gridIcon=(size=19)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2 5 22m7-20 7 20M7 8h10M4 13h16M7 20l9-7M17 20l-9-7M9 8l6 5m-6 0 6-5"/></svg>`;
function quickIntel(){
 const count=contractCount();
 const headline=s.phase===0?d.news:s.phase===1?d.after:(s.progress>=0&&result.rows[s.progress]?.event?`${times[s.progress]} ${result.rows[s.progress].event}。`:'')+d.after;
 $('intel').innerHTML=`<div class="wrap briefing">${btn('news',`${ic('signal',18)}本关情报`,'intelTitle')}<button class="ticker" data-do="news" title="${headline}">${headline}</button><div class="quick">${count?btn('contracts','合约 '+count+' 段','gold'):''}${d.regional?btn('network',gridIcon()+'西电东送','teal'):''}${btn(s.phase?'forecastRead':'forecast',ic('chart',17)+(s.phase===3?'预测评价':s.phase?'预测档案':s.forecast?'我的预测':'填写预测'),'editPx')}</div></div>`;
}
function positionTable(){
 const grid=d.f.map((v,i)=>forecastGrid(d,i));
 return `<div class="twrap"><table class="deskTable"><thead><tr><th scope="col">时段</th>${deskCols(['用电负荷','光伏','风电','净负荷',...(d.regional?['西电受入','本地剩余需求']:[])],'吉瓦')}</tr></thead><tbody>${grid.map((h,i)=>`<tr><td>${times[i]}</td><td>${n(h.load)}</td><td>${n(d.sun[i])}</td><td>${n(d.wind[i])}</td><td>${n(h.net)}</td>${d.regional?`<td>${n(h.flow)}</td><td>${n(h.residual)}</td>`:''}</tr>`).join('')}</tbody></table></div>`;
}
function chooseInfo(){
 let notices=[];
 const line=(name,msg,kind='')=>`<div class="intelLine ${kind}"><b>${name}</b><div>${msg}</div></div>`;
 notices.push(line('开局情报',d.news,'new'));
 if(s.phase>0)notices.push(line('出清公告',`共申报 ${m.count} 笔，${result.filled} 笔有中标电量。${d.after}`,'new'));
 else notices.push(line('运行通知','提交申报后公布，本页会保留开局情报。'));
 if(s.phase>=2){
   if(d.limitOut&&result.rows[6].win>d.limitOut)notices.push(line('值班决定',s.backup?`已租用备用冷却，租金 ${money(result.fee)}，18 时解除高温限制。`:`保留原设备，18 时放电上限为 ${d.limitOut} 兆瓦时。`));
   let r=result.rows.filter(r=>canSeeReal(r.i)&&r.event);
   notices.push(line('执行记录',r.length?r.map(r=>`${times[r.i]}　${r.event}，中标 ${pm(r.win)} 兆瓦时，实际 ${pm(r.act)} 兆瓦时。`).join('<br>'):'截至当前，调度执行量与中标量一致。'));
 }
 modal(`本关情报 · ${d.name}`,`<div class="between"><span class="flag">${d.label} · ${d.weather}</span><strong class="gold">目标 ${money(d.target)}</strong></div>
 <div class="intelLog">${notices.join('')}</div>
 <div class="miniActions">${contractCount()?btn('contracts','查看中长期合约','btn slim'):''}${d.regional?btn('network','查看通道与节点','btn slim'):''}${btn(s.phase?'forecastRead':'forecast',s.phase?'核对预测':'填写预测','btn slim')}</div>
 <h3>开局供需预测</h3><div class="note">区域供需看功率，1 吉瓦 ＝ 1,000 兆瓦。本站充放电看电量，1 兆瓦持续 3 小时对应 3 兆瓦时。</div>${positionTable()}<div class="note">净负荷＝用电负荷 − 光伏 − 风电。${d.regional?'本地剩余需求＝净负荷 − 预计西电受入，仍需由本地其他电源承担。':''}</div>
 <div class="box">储能站可用容量 30 兆瓦时，充电效率 90%，每段最多充放 30 兆瓦时。放电磨损费为 20 元/兆瓦时。</div>`,true,'intel');
}
function contracts(){
 modal('本关中长期合约',`<p>这些合约在值班前已经签订，锁定部分电量的价格。电站仍要按可用电量提交日前计划。合约本身不会给电池充电。</p>
 <div class="twrap"><table class="deskTable"><thead><tr><th scope="col">起始时刻</th>${deskCols(['合约量'],'兆瓦时')}${deskCols(['合约价'],'元/兆瓦时')}${deskCols(['合约电费'],'元')}${deskCols(['日前差量'],'兆瓦时')}</tr></thead><tbody>
 ${result.rows.filter(r=>r.cq).map(r=>`<tr><td>${times[r.i]}</td><td class="${r.cq<0?'teal':'gold'}">${r.cq<0?'买':'卖'} ${n(Math.abs(r.cq))}</td><td>${n(r.cp)}</td><td>${money(r.long)}</td><td>${s.phase?pm(r.dayQty):'待出清'}</td></tr>`).join('')}</tbody></table></div>
 <div class="note">日前差量 ＝ 日前中标量 − 合约量。卖电记正，买电记负。未列出的时段合约量为零。</div>
 <div class="box">例如约定卖出 10 兆瓦时，日前中标卖出 27 兆瓦时。前 10 兆瓦时按合约价结算，另外 17 兆瓦时按日前价结算。若完全没有中标，日前差量为 −10 兆瓦时，相当于按日前价买回 10 兆瓦时。</div>
 <div class="actions">${btn('news','本关情报','btn')}${btn('close','返回交易台','btn primary')}</div>`,false,'contracts');
}
function threeParts(r,hasReal=true){
 const qty=x=>deskValue(x,'兆瓦时',true);
 const difference=(label,a,b,diff)=>`<div class="deskSub">${label}</div><div class="deskDiff">${qty(a)} − ${qty(b)} ＝ ${deskValue(diff,'兆瓦时')}</div>`;
 const charge=(energy,price,fee)=>`<div class="numeric">${qty(energy)} × ${deskValue(price,'元/兆瓦时')} ＝ ${deskValue(fee,'元')}</div>`;
 const formula=(title,expression,values,moneyValue,color)=>`<div class="part ${color}"><div class="between"><b>${title}</b><strong>${moneyValue===null?'待执行':money(moneyValue)}</strong></div><div class="math">${expression}</div>${values}</div>`;
 const first=formula('中长期合约电费','Q<sub>中长期</sub> × P<sub>中长期</sub>',
   r.cq?`<div class="deskSub">合约量 × 合约价</div>${charge(r.cq,r.cp,r.long)}`:
   '<div class="deskSub">本段没有合约</div><div class="deskDiff">合约量为 0 兆瓦时，合约电费为 0 元。</div>',r.long,'skyC');
 const second=formula('日前偏差电费','(Q<sub>日前</sub> − Q<sub>中长期</sub>) × P<sub>日前</sub>',
   difference('日前中标量 − 合约量',r.win,r.cq,r.dayQty)+charge(r.dayQty,r.price,r.dayDiff),r.dayDiff,'sunC');
 const third=formula('实时偏差电费','(Q<sub>实际</sub> − Q<sub>日前</sub>) × P<sub>实时</sub>',
   hasReal?difference('实际量 − 日前中标量',r.act,r.win,r.delta)+charge(r.delta,r.real,r.rt):
   `<div class="deskSub">日前中标量为 ${qty(r.win)}</div><div class="deskDiff">本段执行后公布实际量和实时价。</div>`,hasReal?r.rt:null,'seaC');
 const sum=[r.long,r.dayDiff,...(hasReal?[r.rt]:[])].map(deskFee).join(' ＋ ');
 return `<div class="meta deskKey">Q 表示电量（兆瓦时），P 表示电价（元/兆瓦时）。充电记负，放电记正。电量乘电价得到电费（元）。</div>
 <div class="threeParts">${first}${second}${third}</div><div class="totalFormula"><span>${hasReal?'本段总电费':'前两项合计'}</span><b>${sum} ＝ ${deskValue(hasReal?r.gross:r.da,'元')}</b></div>`;
}
function gapExplanation(r){
 if(!r.delta&&!r.gap)return `实测量与日前中标量相同，均为 ${n(r.act)} 兆瓦时。实时电价与日前电价也相同，实时偏差电费为 0 元。`;
 if(!r.delta)return `实际与日前均为 ${n(r.act)} 兆瓦时，偏差电量为 0 兆瓦时。即使实时价比日前价${r.gap>0?'高':'低'} ${n(Math.abs(r.gap))} 元/兆瓦时，实时偏差电费仍是 0 元。`;
 const movement=r.win<0?(r.delta>0?'少买':'多买'):(r.delta>0?'多卖':'少卖');
 return `实际${movement} ${n(Math.abs(r.delta))} 兆瓦时，按实时价 ${n(r.real)} 元/兆瓦时${!r.rt?'结算，电费为零':r.rt>0?'计入 '+money(r.rt):'扣回 '+money(-r.rt)}。`;
}
function gapLabels(r){
 return `<div class="gapPair"><div>实时价 − 日前价<strong>${pm(r.gap)} <small>元/兆瓦时</small></strong></div><div>实际量 − 中标量<strong class="teal">${pm(r.delta)} <small>兆瓦时</small></strong></div></div>`;
}
function mathPanel(){
 const r=result.rows[s.i],ready=canSeeReal(s.i);
 return `<section class="panel records statement"><div class="panelhead"><h2>${ic('calc',21,'var(--teal)')}${period(s.i)}　${ready?'三项电费':'合约与日前电费'}</h2>${ready?btn('detail','调整电量试算','btn slim'):btn('profit','公式说明','ghost')}</div>
 ${ready?gapLabels(r):''}${threeParts(r,ready)}
 ${ready?`<div class="equationEnd"><span>本段净收益 ＝ 总电费 − 放电磨损</span><b>${deskCost(r.gross,r.cost,r.cash)}</b></div><div class="note">${gapExplanation(r)}${result.fee?' 备用冷却费在日终单独扣除。':''}</div>`:'<div class="note">日前中标量已确定。实际执行量和实时结算价将在该时段运行后公布。</div>'}
 </section>`;
}
let testRow;
function detail(i,example=false){
 if(!example&&!canSeeReal(i))return;
 const r=example?{i:6,win:27,price:835,act:27,real:975,start:27,example:true,...Trading.settlement(0,0,27,835,27,975)}:result.rows[i];
 testRow=r;
 const lower=r.win<0?-Math.min(RATE,Math.floor((CAP-r.start)/EFF*100+.00001)/100):0;
 const upper=r.win>=0?Math.min(RATE,r.start):0;
 const sample=r.win>0?round(r.win>15?15:r.win*.6):r.win<0?round(r.win*.6):0;
 modal(period(i)+(example?'　晚峰示例':'　电费试算'),`<div class="between"><span class="flag">原本段净收益 ${money(r.cash)}</span>${btn('restoreSim','还原账单','ghost')}</div>
 ${example?'<div class="box">日前中标 27 兆瓦时，日前价 835 元/兆瓦时。先调整实时价，观察满额执行时电费是否变化。再把放电量调整为 15 兆瓦时，看看结果。</div>':''}
 <div class="knobs"><div class="knob"><label for="simQ">实际${r.win<0?'充':'放'}电量　<b id="showQ" class="teal"></b></label>
 <input type="range" min="${lower}" max="${upper}" step=".01" value="${r.act}" aria-label="试算实际电量，单位兆瓦时" class="range" id="simQ" style="--accent:var(--teal)" ${lower===upper?'disabled':''}>
 <div class="between"><span class="meta">${n(lower)} 至 ${n(upper)} 兆瓦时</span>${sample&&sample!==r.act?btn('tryQ',`试试 ${pm(sample)} 兆瓦时`,'ghost',`data-id="${Math.max(lower,Math.min(upper,sample))}"`):''}</div></div>
 <div class="knob"><label for="simP">实时电价　<b id="showP" class="gold"></b></label>
 <input type="range" min="0" max="1000" step="1" value="${r.real}" aria-label="试算实时电价，单位元/兆瓦时" class="range" id="simP" style="--accent:var(--gold)">
 <div class="between"><span class="meta">0 至 1,000 元/兆瓦时</span>${btn('samePx','与日前同价','ghost')}</div></div></div>
 ${example?`<label class="align small"><input id="demoContract" type="checkbox">加入中长期售电合约，10 兆瓦时，每兆瓦时 600 元</label>`:''}
 <div id="simBody" aria-live="polite"></div>
 <div class="note">只试算当前时段，保留日前中标量和日前价。按段初电量和额定功率限制试算，暂时放宽设备降额。后续库存、备用费用及本局成绩保持原值。</div>${example?`<div class="actions">${btn('profit','返回结算手册','btn')}${btn('close','返回交易台','btn primary')}</div>`:''}`,true,'sim');
 if(example)$('demoContract').checked=false;
 updateSim();
}
function updateSim(q){
 if(q!==undefined)$('simQ').value=q;
 const el=$('simQ'),act=round(+el.value),real=+$('simP').value,contract=testRow.example&&$('demoContract').checked;
 const r={...testRow,act,real,...Trading.settlement(contract?10:testRow.cq,contract?600:testRow.cp,testRow.win,testRow.price,act,real)};
 el.style.setProperty('--pct',((act-el.min)/Math.max(.01,el.max-el.min)*100)+'%');
 $('simP').style.setProperty('--pct',real/10+'%');
 $('showQ').textContent=`${pm(act)} 兆瓦时`;
 $('showP').textContent=`${n(real)} 元/兆瓦时`;
 el.setAttribute('aria-valuetext',$('showQ').textContent);
 $('simP').setAttribute('aria-valuetext',$('showP').textContent);
 $('simBody').innerHTML=`${gapLabels(r)}<div class="note" style="margin-top:10px">${gapExplanation(r)}</div>${threeParts(r)}
 <div class="box deskBill">${row('总电费 − 磨损费',deskCost(r.gross,r.cost,r.cash))}
 ${row('相对原账单的变化',signCash(round(r.cash-testRow.cash)),cls(r.cash-testRow.cash))}${row('段初 → 段末余电',`${deskValue(r.start,'兆瓦时')} → ${deskValue(round(r.start-(act<0?act*EFF:act)),'兆瓦时')}`)}</div>`;
}
let gridIndex=0,gridPhase='f',lastExperiment=null;
function cable(h){
 return `<div class="gridview ${h.blocked?'congested':''}">
   <div class="nodeWest"><div>西部送端电价</div><strong>${n(h.westPrice)}</strong><span class="nodeRate">元/兆瓦时</span><small>${h.westUnit}</small></div>
   <div class="cable"><small>送电功率 / 上限</small><b>${n(h.flow)} / ${n(h.cap)} 吉瓦</b><div class="wire"><i style="width:${Math.min(100,h.flow/Math.max(h.cap,1)*100)}%"></i></div><span>${h.status}</span></div>
   <div class="nodeEast"><div>广东受端电价</div><strong>${n(h.eastPrice)}</strong><span class="nodeRate">元/兆瓦时</span><small>${h.eastUnit}</small></div>
 </div>`;
}
function gridPanel(){
 const stage=available(s.i),z=Regions.grid(d,s.i,stage);
 return `<section class="panel records"><div class="panelhead"><h2>${gridIcon(21)}西电东送 · ${times[s.i]} ${stageName[stage]}</h2>${btn('network','模拟通道变化','btn slim')}</div>
 ${cable(z)}
 <div class="between"><div class="note">广东节点价 − 西部节点价 ＝ <b class="gold">${pm(z.spread)} 元/兆瓦时</b>。${z.blocked?'通道送满了，更多低价电暂时送不过来。':z.spread<0?'模型只允许由西向东输电，此时送电没有价格优势。':'两地在这一段没有形成价差。'}</div><span class="flag">按广东价结算</span></div></section>`;
}
function network(i=s.i,stage=available(i)){
 if(!d.regional)return;
 gridIndex=i;
 gridPhase=stage==='rt'&&!canSeeReal(i)?available(i):stage==='da'&&!s.phase?'f':stage;
 const h=Regions.grid(d,i,gridPhase);
 const knob=(label,k,val,max)=>`<label class="knob"><div class="between"><span>${label}</span><b class="teal" id="${k}Value">${val} 吉瓦</b></div><input class="range" style="--accent:var(--teal);--pct:${val/max*100}%" id="${k}" type="range" min="0" max="${max}" step="1" aria-label="${label}，单位吉瓦" value="${val}"></label>`;
 modal('西电东送 · 两地电价实验',`<div class="between"><b>${period(i)}</b><div class="switch">${Object.entries(stageName).map(([k,label])=>btn('setStage',label,k===gridPhase?'on':'',`data-stage="${k}" ${k==='rt'&&!canSeeReal(i)||k==='da'&&!s.phase?'disabled':''}`)).join('')}</div></div>
 <div class="timeTabs">${d.f.map((p,j)=>btn('netTime',times[j].slice(0,2)+' 时',j===i?'on':'',`data-id="${j}"`)).join('')}</div>
 <div class="note">试着增加西部水电，再提高输电上限。通道图中间表示功率，左右两端表示每兆瓦时电的价格。</div>
 <div id="gridLive"></div>
 <div class="knobs">${knob('通道输电上限','netCap',h.cap,60)}${knob('西部可供水电','water',h.hydro,100)}</div>
 <div class="miniActions">${btn('netReset','还原本段','btn slim')}${btn('netNarrow','通道收紧','btn slim')}${btn('netWide','通道放宽','btn slim')}${!s.phase?btn('useNode','将广东试算价填入预测','btn slim primary'):''}</div>
 <div class="note" style="margin-top:12px">试算不会影响出清价和调度指令。${!s.phase?'填入预测后沿用已加入计划的报价，未申报的时段会使用新预测建议限价。':''}</div>
 <details><summary>查看两节点模型和计算假设</summary>
 <p>西部电源先满足本地负荷，广东扣除风光出力和 25 吉瓦基础供给。系统先寻找让两地边际成本相等的送电功率，再考虑单向通道上限。若两地均为零价，优先满足广东超出基础供给的需求。</p>
 <p>下式括号内的功率都以吉瓦计，所得电价以元/兆瓦时计。14 和 12 是本游戏设定的系数。常规机组所需出力每增加 1 吉瓦，西部报价提高 14 元/兆瓦时，广东报价提高 12 元/兆瓦时。</p>
 <p>西部电价 ＝ 14 ×（西部负荷 ＋ 送电功率 − 可供水电功率）<br>广东电价 ＝ 12 ×（广东净负荷 − 受入功率 − 25 吉瓦）</p>
 <p>两地电价都限定在 0 至 1,000 元/兆瓦时之间。计算采用未取整功率，展示功率最多保留一位小数，电价取整数。</p><p>这是虚构的两节点报价曲线，省略网损、其他联络线和多机组约束。两地价差用于理解阻塞，本站只能在广东节点交易。</p></details>`,true,'net');
 redrawNetwork();
}
function redrawNetwork(){
 const v=k=>Number($(k).value);
 const orig=Regions.grid(d,gridIndex,gridPhase),z=Regions.grid(d,gridIndex,gridPhase,{cap:v('netCap'),hydro:v('water')});
 lastExperiment=z;
 for(const k of ['netCap','water']){
   $(k+'Value').textContent=n(v(k))+' 吉瓦';
   $(k).setAttribute('aria-valuetext',n(v(k))+' 吉瓦');
   $(k).style.setProperty('--pct',v(k)/Number($(k).max)*100+'%');
 }
 const diff=z.eastPrice-orig.eastPrice;
 const sentence=z.blocked?`若通道容量充足，经济送电需求约 ${n(z.desired)} 吉瓦。现在只能送 ${n(z.flow)} 吉瓦，广东还需本地电源补足。继续增加西部水电，广东价也可能保持原位。`:z.spread<0?'送端价格更高，模型禁止反向送电。即使通道放宽，广东也没有从西部买入的价格优势。':'通道能容纳当前经济送电需求，两地边际价一致。此时再提高通道上限，广东价不会继续下降。';
 $('gridLive').innerHTML=`${cable(z)}<div class="netReadout">
  <div>${row('西部自身负荷',n(z.westLoad)+' 吉瓦')}${row('西电送入广东',n(z.flow)+' 吉瓦')}</div>
  <div>${row('广东净负荷',n(z.net)+' 吉瓦')}${row('广东本地剩余需求',n(z.residual)+' 吉瓦')}</div>
  </div><div class="note deskGridMath">广东净负荷 ＝ 用电负荷 − 光伏 − 风电<br>${deskValue(z.load,'吉瓦')} − ${deskValue(z.sun,'吉瓦')} − ${deskValue(z.wind,'吉瓦')} ＝ ${deskValue(z.net,'吉瓦')}</div>
  <div class="box"><div class="between deskPriceDiff"><span>广东价 − 西部价 <b class="gold">${pm(z.spread)} 元/兆瓦时</b></span><span>广东价较原场景 <b class="teal">${pm(diff)} 元/兆瓦时</b></span></div><div class="note" style="margin-top:6px">${sentence}</div></div>`;
}
function forecastEditor(){
 const locked=s.phase>0;
 if(s.phase===3){showReview();return}
 const h=d.f.map((v,i)=>forecastGrid(d,i));
 const priceFields=d.f.map((p,i)=>`<tr><td>${times[i]}</td><td>${n(h[i].net)}</td>${d.regional?`<td>${n(h[i].flow)}</td>`:''}<td class="muted">${p}</td>
 <td>${locked?`<b class="teal">${userPx(i)}</b>`:`<input type="number" inputmode="numeric" min="0" max="1000" step="1" id="forecast${i}" aria-label="${times[i]} 日前预测价，单位元/兆瓦时" value="${userPx(i)}">`}</td><td id="pxGap${i}" class="gold">${locked?d.da[i]:pm(userPx(i)-p)}</td></tr>`).join('');
 modal(locked?'预测档案 · 已锁定':'预测员值班表',`<p>${locked?'查看提交时的预测和日前出清价。日终会给出逐段评价和排程对比。':'预测本站的日前出清价。按开局情报选择需要修正的时段，其余沿用系统预测。提交申报时，预测一起锁定。'}</p>
 <div class="note" style="margin-top:8px">${d.news}</div><div class="twrap pxInputs"><table class="deskTable"><thead><tr><th scope="col">时段</th>${deskCols(d.regional?['净负荷','西电受入']:['净负荷'],'吉瓦')}${deskCols(['系统预测','本次预测',locked?'日前价':'调整价差'],'元/兆瓦时')}</tr></thead><tbody>${priceFields}</tbody></table></div>
 <div class="meta">${locked?'日前价为本次出清结果，供日终复盘使用。':'调整价差 ＝ 本次预测 − 系统预测。每段可填 0 至 1,000 元/兆瓦时的整数。'}</div>
 ${locked?'':`<div class="box">预测影响电价曲线、预计净收益和新订单的默认报价。已经加入计划的申报限价保持原值。实际成交由出清决定。</div><div id="pxWarn" class="note" role="status"></div>`}
 <div class="actions">${locked?btn('close','返回交易台','btn primary'):btn('basePx','恢复系统预测','btn')+btn('savePx','采用这组预测','btn primary')}</div>`,true,'forecast');
}
function priceEdits(){
 let vals=d.f.map((v,i)=>$('forecast'+i).valueAsNumber),bad=false;
 vals.forEach((p,i)=>{
   let ok=Number.isInteger(p)&&p>=0&&p<=1000;
   $('pxGap'+i).textContent=ok?pm(p-d.f[i]):'请检查';bad||=!ok;
 });
 $('pxWarn').textContent=bad?'预测价须为 0 至 1,000 元/兆瓦时之间的整数。':`已调整 ${vals.filter((p,i)=>p!==d.f[i]).length} 段。`;
 return bad?null:vals;
}
function saveForecast(prices){
 if(!prices||s.phase)return;
 s.forecast=prices.some((v,i)=>v!==d.f[i])?prices:null;
 closeBox();tab='price';render();toast(s.forecast?'预测已更新，已加入的报价保持原值':'已采用系统预测');
}
let reportTab='account',assessment=null,assessmentKey='';
function getAnalysis(){
 const k=JSON.stringify([s.l,s.seed,myCurve(),s.orders,s.backup]);
 if(assessmentKey!==k){assessment=Analyst.assess(d,myCurve(),s.orders,result);assessmentKey=k}
 return assessment;
}
function showReview(){
 if(s.phase!==3)return;
 reportTab='evaluation';displayExtra();
 $('reports').scrollIntoView({block:'start'});
}
function showForecast(){
 const a=getAnalysis(),b=a.planBridge,v=a.reference;
 const label=q=>q<0?'充 '+n(-q):q>0?'放 '+n(q):'待机';
 const hours=arr=>arr.map(i=>times[i]).join('、');
 const metric=(title,score,sub,unit='元/兆瓦时')=>`<div class="metric"><span>${title}</span><strong>${score} <small class="metricUnit">${unit}</small></strong><small>${sub}</small></div>`;
 const peakMessage=(t,actual)=>`${hours(t)}，实际 ${hours(actual)}`;
 const worst=Math.max(...a.rows.map(r=>r.absError),1);
 return `<div class="panelhead"><h2>${ic('chart',21,'var(--teal)')}预测员评价</h2><span class="flag">${a.changed?'自主调整 '+a.changed+' 段':'采用系统基准'}</span></div>
 <p class="copy" style="margin:10px 0">${a.verdict} 评价对象为八个时段的日前出清价。${s.prev!=null?'本局为同一行情复玩，评分仅供练习。':''}</p>
 <div class="metrics">
 ${metric('平均绝对误差',n(a.mae),`系统基准 ${n(a.baseMae)} 元/兆瓦时`)}
 ${metric('平均有向误差',pm(a.bias),`高估 ${a.high} 段，低估 ${a.low} 段`)}
 ${metric('峰谷时段命中',`${+a.peakHit+ +a.valleyHit} / 2`,`峰值${a.peakHit?'命中':'错过'}，谷值${a.valleyHit?'命中':'错过'}`,'项')}
 ${metric('最大绝对误差',n(a.rows[a.worst].absError),`${times[a.worst]} 时段`)}
 </div>
 <div class="feedback">${a.tips.map((tip,i)=>`<div><b>${['价格判断','时段选择','交易执行'][i]}</b><span>${tip}</span></div>`).join('')}</div>
 <h3>逐段预测误差</h3><div class="note">误差＝预测价 − 日前价。正数表示高估，负数表示低估。价差对计划的影响＝（申报量 − 合约量）×（日前价 − 预测价）。</div>
 <div class="twrap"><table class="deskTable"><thead><tr><th scope="col">时段</th>${deskCols(['系统基准','本次预测','日前价','误差'],'元/兆瓦时')}${deskCols(['价差对计划的影响'],'元')}</tr></thead><tbody>${a.rows.map(r=>`<tr><td>${times[r.i]}</td><td>${n(r.base)}</td><td>${n(r.forecast)}</td><td>${n(r.actual)}</td><td><div class="errbar"><i style="width:${r.absError/worst*100}%;background:${r.error>0?'var(--gold)':'var(--blue)'}"></i><span>${pm(r.error)}</span></div></td><td class="${cls(r.hedgedImpact)}">${signCash(r.hedgedImpact)}</td></tr>`).join('')}</tbody></table></div>
 <div class="note">峰值预测 ${peakMessage(a.peaks,a.actualPeaks)}。谷值预测 ${peakMessage(a.valleys,a.actualValleys)}。并列极值要求时段完全匹配。均方根误差为 ${n(a.rmse)} 元/兆瓦时。</div>
 <div class="reportGrid"><div><h3>预期和实收为何不同</h3>
 <div class="box bridge">${row('申报时预计净收益',money(b.plan))}
 ${[['日前价变化',b.price],['成交量变化（含对应磨损）',b.fill],['实时偏差电费',b.execution],['执行量变化带来的磨损差',b.wear],['备用冷却费',b.backup]].map(([k,x])=>row(k,signCash(x),cls(x))).join('')}
 <div class="line">${row('实际净收益',money(b.net),cls(b.net))}</div></div>
 <div class="note">本栏使用你的申报计划，含中长期合约。逐项替换为真实出清和执行结果，同一笔损益只计一次。</div></div>
 <div><h3>预测能否选对交易时段</h3>
 <div class="box bridge">${row('基准预测排程的实收',money(v.baseRealized))}${row('本次预测排程的实收',money(v.realized))}${row('本次相对基准',signCash(v.gain),cls(v.gain))}${row('事后最优排程的收益',money(v.optimal))}<div class="line">${row('与事后最优的差距',money(v.gap),'gold')}</div></div>
 <div class="note">同一套自动排程分别使用系统预测、本次预测和已知的日前价，统一按日前价核算。假设全量成交、期初期末电量均为零，考虑效率和磨损，剔除合约与实时调度影响。</div></div></div>
 <details><summary>对照三组自动排程</summary><div class="twrap"><table class="deskTable"><thead><tr><th scope="col">时段</th>${deskCols(['系统基准','本次预测','事后最优'],'兆瓦时')}</tr></thead><tbody>${a.rows.map(r=>`<tr><td>${times[r.i]}</td><td>${label(v.baseActions[r.i])}</td><td>${label(v.actions[r.i])}</td><td>${label(v.optimalActions[r.i])}</td></tr>`).join('')}</tbody></table></div><div class="note">表中为各时段的充放电量。排程按每段 3 小时计算，遵守功率、容量及 0.1 兆瓦时的申报步长限制。</div></details>`;
}
function ledger(){
 const comparison=d.limitOut&&result.rows[6].win>d.limitOut?run(d,s.orders,!s.backup):null;
 const diff=comparison?round(result.net-comparison.net):0;
 const any=result.rows.filter(r=>r.delta!==0),priceDiff=result.rows.filter(r=>r.gap!==0);
 const hintQty=any.length?`有 ${any.length} 段执行量与中标量不同。${any.map(r=>times[r.i]+' 差量 '+pm(r.delta)+' 兆瓦时，实时偏差电费 '+signCash(r.rt)).join('。')}。`:`共 ${priceDiff.length} 个时段的实时价与日前价不同，全部时段的实际量都等于中标量，因此实时偏差电费为 0 元。`;
 return `<div class="panelhead"><h2>${ic('calc',20,'var(--teal)')}日终结算单</h2>${btn('profit','结算假设','ghost')}</div>
 <div class="box">${hintQty}</div><div class="twrap"><table class="deskTable"><thead><tr><th scope="col">时段</th>${deskCols(['合约量','中标量','实测量','实时差量'],'兆瓦时')}${deskCols(['日前价','实时价'],'元/兆瓦时')}${deskCols(['合约电费','日前偏差电费','实时偏差电费','磨损费','净额'],'元')}</tr></thead><tbody>${result.rows.map(r=>`<tr class="${r.delta?'hasDelta':''}"><td>${btn('detail',times[r.i],'',`data-id="${r.i}"`)}</td><td>${pm(r.cq)}</td><td>${pm(r.win)}</td><td>${pm(r.act)}</td><td class="${r.delta?'gold':''}">${pm(r.delta)}</td><td>${n(r.price)}</td><td>${n(r.real)}</td><td>${n(r.long)}</td><td>${pm(r.dayDiff)}</td><td class="${cls(r.rt)}">${pm(r.rt)}</td><td>${n(r.cost)}</td><td class="${cls(r.cash)}">${pm(r.cash)}</td></tr>`).join('')}</tbody></table></div>
 <div class="meta">点击时段可试算。充电量记负，放电量记正。实时差量 ＝ 实测量 − 日前中标量。净额已扣除磨损，备用冷却费在日终单独扣除。</div>
 <div class="reportGrid"><div class="box">${row('中长期合约电费',money(result.long))}${row('日前偏差电费',money(result.dayDiff))}${row('实时偏差电费',money(result.rt),cls(result.rt))}
 <div class="line">${row('总电费',money(result.gross))}</div>${row('电池磨损',money(-result.wear))}${row('备用冷却',money(-result.fee))}<div class="line">${row('日净收益',money(result.net),cls(result.net))}</div></div>
 <div><h3>当日复盘</h3><div class="copy"><p>${reviewText()}</p>${comparison?`<p>如果${s.backup?'放弃':'租用'}备用冷却，同一计划的净收益为 ${money(comparison.net)}。本次选择让净收益${diff>=0?'增加':'减少'} ${money(Math.abs(diff))}。</p>`:''}<p>申报时预计 ${money(m.net)}，实际 ${money(result.net)}。期末余电 ${n(result.actual)} 兆瓦时，未折现。</p></div>
 <div class="miniActions">${btn('forecastRead','查看预测评价','btn slim primary')}${btn('orders','核对中标情况','btn slim')}</div></div></div>`;
}
function regionReport(){
 const cell=i=>{
  const f=Regions.grid(d,i),a=Regions.grid(d,i,'da'),t=Regions.grid(d,i,'rt');
  return `<tr><td>${btn('network',times[i],'',`data-id="${i}"`)}</td><td>${n(f.flow)}</td><td>${n(a.flow)}</td><td>${n(t.flow)}</td><td>${n(t.cap)}</td><td>${t.westPrice}</td><td>${t.eastPrice}</td><td class="${t.blocked?'gold':''}">${pm(t.spread)}</td><td>${t.status}</td></tr>`;
 };
 return `<h2>${gridIcon()}通道运行对照</h2><div class="twrap"><table class="deskTable"><thead><tr><th scope="col">时段</th>${deskCols(['预测送电','日前送电','实时送电','实时限额'],'吉瓦')}${deskCols(['西部实时价','广东实时价','两地价差'],'元/兆瓦时')}<th scope="col">状态</th></tr></thead><tbody>${d.f.map((_,i)=>cell(i)).join('')}</tbody></table></div>
 <p class="copy">${d.lesson}</p><div class="note">点选时段可模拟通道放宽或来水变化。两地价差 ＝ 广东实时价 − 西部实时价。两地价差不直接计入电站净收益。</div>`;
}
function displayExtra(){
 const full=s.phase===3;
 const report=full?`<section class="panel records" id="reports"><div class="switch reviewTabs">${[['account','日终结算'],['evaluation','预测评价'],...(d.regional?[['region','通道复盘']]:[])].map(([k,t])=>btn('report',t,reportTab===k?'on':'',`data-tab="${k}"`)).join('')}</div>${reportTab==='evaluation'?showForecast():reportTab==='region'&&d.regional?regionReport():ledger()}</section>`:'';
 $('extended').innerHTML=(s.phase>0?mathPanel():'')+(d.regional?gridPanel():'')+report;
}
function newMenu(){School.menu()}
function localQuiz(){
 const r=result.rows.find(r=>r.cq&&r.delta)||result.rows.find(r=>r.cq);
 if(d.name==='通道满载'||d.name==='丰水西来'){
   return {q:'西部水电增加，输电通道已经满载且广东价格更高。只增加西部水电，其他条件相同，广东节点价会怎样？',options:['一定降到西部价','可能保持原位','自动上涨'],correct:1,why:'本局模型中通道已用满，广东受入量没有增加。额外水电无法继续替代广东边际机组。'};
 }
 if(r&&s.l===5)return {q:`${times[r.i]} 合约量 ${pm(r.cq)} 兆瓦时，日前中标量 ${pm(r.win)} 兆瓦时，实际量 ${pm(r.act)} 兆瓦时。计算日前偏差电费时，哪两个量相减？`,options:['实际量减合约量','实际量减日前中标量','日前中标量减合约量'],correct:2,why:`日前差量为 ${pm(r.dayQty)} 兆瓦时，乘以日前价 ${n(r.price)} 元/兆瓦时得到 ${money(r.dayDiff)}。实际量要等到计算实时偏差时才使用。`};
 if(s.l===6)return {q:'日前充电中标价为 0 元/兆瓦时，若因检修少充 6 兆瓦时，实时价为 100 元/兆瓦时，实时偏差电费是多少？',options:['增加 600 元','没有变化','扣回 600 元'],correct:0,why:'充电记负。少充 6 兆瓦时，实际量减中标量等于 +6 兆瓦时，乘以实时价 100 元/兆瓦时得到 600 元。后续可售电量也会减少。'};
 if(s.l===7)return {q:'若夜间风电增发，用电负荷和其他条件保持不变，净负荷怎样变化？',options:['增加','减少','保持不变'],correct:1,why:'净负荷等于用电负荷减去风光出力。夜间风电增发会减少其他机组需要承担的负荷。'};
 if(r&&s.l>=8)return {q:'电站按全部日前中标量执行，实时电价高于日前价。实时偏差电费是多少？',options:['全部电量乘两种价格之差','合约量乘实时价','零元'],correct:2,why:'只有实际量与日前中标量的差额才按实时价计费。即使有中长期合约，这一项也为零。'};
 return null;
}
function prepare(){
 const r=result.rows[6],risk=d.limitOut&&r.win>d.limitOut;
 const extra=risk?round(run(d,s.orders,true).rows[6].act-r.act):0;
 modal('运行日快讯',`<p>${d.after}</p>${risk?`<div class="box">${row('晚峰中标量',n(r.win)+' 兆瓦时')}${row('预计段初余电',n(r.start)+' 兆瓦时')}${row('备用冷却可多送',n(extra)+' 兆瓦时','gold')}${row('备用冷却租金',money(d.cost))}${row('仅计本段的回本实时价',extra?n(round(d.cost/extra+WEAR))+' 元/兆瓦时':'没有额外可送电量')}</div><p style="margin-top:14px">每多送 1 兆瓦时，能避免按实时价扣回电费，同时增加 ${WEAR} 元磨损。回本价只考虑本段，若后续还有卖电计划，请同时评估余电。选择将锁定至本局结束。</p>`:
 `<div class="box">${d.limitOut?'晚峰中标量在降额上限内，无需租用备用冷却。':'调度系统将按计划和可用容量执行。'}实时偏差按实际电量与日前中标量的差额计算。</div>`}
 <div class="actions">${btn('close','回看出清','btn')}${risk?btn('startRT','接受限功率','btn')+btn('backup','租用备用冷却','btn primary'):btn('startRT','进入运行日','btn primary')}</div>`);
}
function extraStep(action,b,id){
 switch(action){
  case 'levels':newMenu();break;
  case 'news':chooseInfo();break;
  case 'contracts':contracts();break;
  case 'network':network(Number.isInteger(id)?id:s.i);break;
  case 'netTime':network(id,gridPhase);break;
  case 'setStage':network(gridIndex,b.dataset.stage);break;
  case 'netReset':network(gridIndex,gridPhase);break;
  case 'netNarrow':case 'netWide':$('netCap').value=action==='netNarrow'?8:55;redrawNetwork();break;
  case 'useNode':{const f=myCurve();f[gridIndex]=lastExperiment.eastPrice;s.i=gridIndex;saveForecast(f);break}
  case 'forecast':case 'forecastRead':forecastEditor();break;
  case 'basePx':d.f.forEach((p,i)=>$('forecast'+i).value=p);priceEdits();break;
  case 'savePx':saveForecast(priceEdits());break;
  case 'report':reportTab=b.dataset.tab;displayExtra();$('reports').scrollIntoView({block:'start'});break;
  case 'sampleCase':detail(6,true);break;
  case 'samePx':$('simP').value=testRow.price;updateSim();break;
  case 'restoreSim':if(testRow.example)$('demoContract').checked=false;$('simP').value=testRow.real;updateSim(testRow.act);break;
  case 'tryQ':updateSim(id);break;
  default:return false;
 }
 return true;
}
document.addEventListener('input',e=>{
 const id=e.target.id;
 if(id==='netCap'||id==='water')redrawNetwork();
 if(['simQ','simP','demoContract'].includes(id))updateSim();
 if(/^forecast\d$/.test(id))priceEdits();
});
function quantityPlot(el,svg,w,lab,col,x,short){
 $('legend').innerHTML='<span><i class="key barline gold"></i>日前中标量</span><span><i class="key barline teal"></i>实际量</span><span class="unit">兆瓦时 · 充负放正</span>';
 const sets=[['日前中标','#ffce66',result.rows.map(r=>r.win)],['实际执行','#55e5bf',result.rows.map(r=>canSeeReal(r.i)?r.act:null)]];
 const plots=[...sets,['偏差量','#fff',result.rows.map(r=>canSeeReal(r.i)?pm(r.delta):null)]];
 $('chartReading').innerHTML=UnitView.reading('qty',plots,s.i);
 const top=22,bottom=el.clientHeight-(short?75:80),mid=(bottom+top)/2,height=Math.max(20,(bottom-top)/2);
 const y=v=>mid-v/30*height,bw=Math.min(24,col*.31);
 let html=`<rect x="${x(s.i)-col*.46}" y="4" width="${col*.92}" height="${bottom+13}" fill="#55e5bf" opacity=".075" rx="4"/>`;
 for(const v of [-30,-15,0,15,30])html+=`<path d="M${lab},${y(v)}H${w}" stroke="${v===0?'#839ab8':'#354862'}" stroke-dasharray="${v===0?'0':'4 4'}"/><text x="${lab-6}" y="${y(v)+4}" text-anchor="end" font-size="${short?11:13}" fill="#9caec7">${v}</text>`;
 sets.forEach(([,color,pts],k)=>pts.forEach((v,i)=>{
   if(!v)return;
   html+=`<rect x="${x(i)+(k?1.3:-bw-1.3)}" y="${Math.min(mid,y(v))}" width="${bw}" height="${Math.max(1,Math.abs(mid-y(v)))}" fill="${color}" rx="2"/>`;
 }));
 result.rows.forEach((r,i)=>{
   if(!canSeeReal(i)||!r.delta)return;
   const ty=r.win>=0?y(Math.max(r.win,r.act))-6:y(Math.min(r.win,r.act))+14;
   html+=`<text x="${x(i)}" y="${ty}" text-anchor="middle" font-size="${short?11:13}" font-weight="700" fill="#f2f7ff">${short?pm(r.delta):'差 '+pm(r.delta)}</text>`;
 });
 svg.innerHTML=`<g font-family="Consolas,monospace">${html}</g>`;
 svg.setAttribute('aria-label','八段中标与实测电量，单位兆瓦时，充电为负，放电为正');
 return plots;
}
