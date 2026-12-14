'use strict';

// 电价、功率、时段电量各有独立的单位。数字本身仍以交易引擎的值为准。
const UnitView=(()=>{
 const chartUnits={price:'元/兆瓦时',power:'吉瓦',qty:'兆瓦时'};
 const cell=(name,unit)=>`<th scope="col">${name}<small>${unit}</small></th>`;
 const tariff=value=>`${n(value)} 元/兆瓦时`;
 const rateHeader=title=>cell(title,chartUnits.price);
 const energyHeader=title=>cell(title,chartUnits.qty);
 function headers(contract,pending){
  return '<th scope="col">起始时刻</th>'+
   (contract?energyHeader('合约量')+rateHeader('合约价'):'')+
   energyHeader('申报量')+rateHeader('限价')+rateHeader('预测价')+
   (pending?energyHeader('段末余电')+cell('预计净额','元'):rateHeader('出清价')+energyHeader('中标量')+'<th scope="col">结果</th>');
 }
 // 时段按钮下的数字始终是电量。实时阶段尚未执行的时段只展示已知的日前计划。
 function badge(i){
  const row=result.rows[i],order=s.orders[i],actual=s.phase>=2&&canSeeReal(i);
  const q=s.phase===0?order?.q:actual?row.act:row.win;
  const source=s.phase===0?'申报':actual?'实际':'日前中标';
  const label=q?(q<0?'充':'放')+n(Math.abs(q)):!s.phase?'+':!order?'待机':!row.pass?'落选':row.win?'限为零':'未中标';
  const detail=q?`${source}${q<0?'充电':'放电'} ${n(Math.abs(q))} 兆瓦时`:label==='+'?'未申报':`${label} · 0 兆瓦时`;
  return {q,label,detail};
 }
 function metrics(tab,plots,i){
  const fields=plots.filter(([, ,pts])=>pts[i]!=null).map(([name,color,pts])=>({
   name,color,value:(typeof pts[i]==='number'?n(pts[i]):pts[i])+' '+chartUnits[tab]
  }));
  if(tab==='power')fields.push({name:'光伏',value:n(d.sun[i])+' 吉瓦'},{name:'风电',value:n(d.wind[i])+' 吉瓦'});
  return fields;
 }
 function reading(tab,plots,i,hover=false){
  const values=metrics(tab,plots,i).map(({name,color,value})=>`<span>${name} <b style="color:${color||'var(--ink)'}">${value}</b></span>`).join('');
  const b=badge(i);
  const energy=tab!=='qty'&&b.q?`<span class="flowRead">${b.detail}</span>`:'';
  const time=hover?`<b>${period(i)}</b><div class="meta">${s.i===i?'当前时段':'点击选中时段'}</div>`:`<b class="readTime">${times[i]}</b>`;
  return `${time}${values}${energy}`;
 }
 function show(){
  modal('单位速查',`<section class="unitsGuide">
   <p>看一个放电时段，先算卖出了多少电，再算这笔电值多少钱。</p>
   <div class="unitExample">
    <div class="between"><label for="demoMW">放电功率</label><b class="teal" id="demoMWText"></b></div>
    <input type="range" class="range" id="demoMW" min="1" max="9" step="1" value="5" style="--accent:var(--teal)" aria-label="示例放电功率，单位为兆瓦">
    <div class="between"><label for="demoTariff">成交电价</label><b class="gold" id="demoTariffText"></b></div>
    <input type="range" class="range" id="demoTariff" min="0" max="1000" step="5" value="600" style="--accent:var(--gold)" aria-label="示例电价，单位为元每兆瓦时">
    <div id="unitResult" aria-live="polite"></div>
    <div class="meta">示例按 3 小时全额交付计算，仅展示售电费，未扣购电成本和磨损。滑动试算不会改变本局申报。</div>
   </div>
   <dl class="unitList">
    <div><dt>功率 · 兆瓦</dt><dd>这一刻供电或用电有多快。区域负荷和跨区送电常用吉瓦，1 吉瓦 = 1,000 兆瓦。</dd></div>
    <div><dt>电量 · 兆瓦时</dt><dd>这段时间共充入或放出多少电。1 兆瓦时 = 1,000 度电。账单中充电记负，放电记正。</dd></div>
    <div><dt>单价 · 元/兆瓦时</dt><dd>每买卖 1 兆瓦时电对应的价格。<span id="demoPerKwh"></span></dd></div>
    <div><dt>金额 · 元（¥）</dt><dd>电量乘以电价得到电费。<span id="demoCash"></span>磨损、备用费和净收益也按金额显示。</dd></div>
   </dl>
   <div class="actions">${btn('close','回到游戏','btn primary')}</div></section>`,false,'units');
  demo();
 }
 function demo(){
  const getValue=(id,unit)=>{
   const node=$(id),value=Number(node.value);
   node.style.setProperty('--pct',100*(value-node.min)/(node.max-node.min)+'%');
   $(id+'Text').textContent=n(value)+' '+unit;
   node.setAttribute('aria-valuetext',n(value)+' '+unit);
   return value;
  };
  const power=getValue('demoMW','兆瓦'),rate=getValue('demoTariff','元/兆瓦时'),energy=power*3;
  $('demoPerKwh').textContent=`示例中的 ${tariff(rate)}，相当于每度电 ${(rate/1000).toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:3})} 元。`;
  $('demoCash').textContent=`示例中的 ${money(energy*rate)} 表示共计 ${n(energy*rate)} 元。`;
  $('unitResult').innerHTML=`<div><span>卖出电量</span><b>${power} 兆瓦 × 3 小时 = <em>${energy} 兆瓦时</em></b></div>
   <div><span>售电费</span><b>${energy} 兆瓦时 × ${tariff(rate)} = <em>${n(energy*rate)} 元</em></b></div>`;
 }
 return {chartUnits,headers,tariff,badge,metrics,reading,show,demo};
})();
