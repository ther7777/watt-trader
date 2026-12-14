'use strict';
// 预测针对日前出清价。基准策略只使用给定的价格序列，交易员的限价和实时执行单独核算。
const Analyst=(()=>{
  const money=x=>Math.round(x*100)/100||0;
  const num=x=>money(x).toLocaleString('zh-CN',{maximumFractionDigits:2});
  const slot=i=>String(i*3).padStart(2,'0')+':00';
  const wear=20, sellCost=q=>money(Math.max(0,q)*wear);
  const sum=(list,fn)=>list.reduce((s,v,i)=>s+fn(v,i),0);
  const series=(values,n)=>{
    if(!Array.isArray(values)||values.length!==n||!Array.from(values).every(Number.isFinite))
      throw new TypeError('预测和出清价格必须是等长的数字数组。');
    return values;
  };
  const extreme=(values,f)=>{
    const value=f(...values);
    return values.map((v,i)=>v===value?i:-1).filter(i=>i>=0);
  };
  const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
  const choose=(list,fn)=>list.reduce((target,v)=>!target||fn(v)>fn(target)?v:target,null);
  const action=q=>q===0?'待机':`${q>0?'放':'充'}电 ${num(Math.abs(q))} 兆瓦时`;

  // 申报最小步长 0.1 兆瓦时。充电一步入库 0.09，放电一步扣减 0.10。
  // 每个时段把“充电、待机、放电”从同一上一层转移，禁止段内同时买卖。
  // 同余电量的候选按“前一层收益 − 序号 × 每步收益”排序。滑动窗口限制单段至多 300 步。
  // 复杂度为时段数 × 3001 个电量状态。收益相同优先减少吞吐量，避免零价或平价时多余交易。
  function dispatch(prices){
    const cap=3000, maxSteps=300, length=cap+1, slots=prices.length;
    const index=new Int16Array(length), score=new Float64Array(length), volume=new Int32Array(length);
    const back=[];
    let prior=new Float64Array(length).fill(-Infinity), used=new Int32Array(length);
    prior[0]=0;
    for(const p of prices){
      const after=prior.slice(), qty=used.slice(), how=new Int16Array(length);
      for(const dir of [-1,1]){
        const stride=dir<0?9:-10, gain=Math.round((dir<0?-p:p-wear)*10000);
        for(let offset=0;offset<Math.abs(stride);offset++){
          let left=0,right=0;
          for(let k=0,s=dir<0?offset:cap-offset;s>=0&&s<=cap;k++,s+=stride){
            while(left<right&&index[left]<k-maxSteps)left++;
            if(left<right){
              const value=score[left]+k*gain, v=volume[left]+k;
              if(value>after[s]||value===after[s]&&v<qty[s]){
                after[s]=value;qty[s]=v;how[s]=(k-index[left])*dir;
              }
            }
            if(prior[s]===-Infinity)continue;
            const value=prior[s]-k*gain, v=used[s]-k;
            while(right>left&&(score[right-1]<value||score[right-1]===value&&volume[right-1]>=v))right--;
            index[right]=k;score[right]=value;volume[right]=v;right++;
          }
        }
      }
      prior=after;used=qty;back.push(how);
    }
    let soc=0;
    const result=Array(slots);
    for(let i=slots-1;i>=0;i--){
      const q=back[i][soc];result[i]=q/10;
      soc+=q*(q<0?9:10);
    }
    return result;
  }
  // 比较在完全相同的设备约束下进行。此处一次性对日收益取整至分，无限价、合同或调度修正。
  const value=(acts,prices)=>money(sum(acts,(q,i)=>q*prices[i]-Math.max(q,0)*wear));
  function benchmark(prices,base,actual){
    const actions=dispatch(prices);
    const optimalActions=same(prices,actual)?actions.slice():dispatch(actual);
    const baseActions=same(base,prices)?actions.slice():same(base,actual)?optimalActions.slice():dispatch(base);
    const optimal=value(optimalActions,actual), realized=value(actions,actual), baseRealized=value(baseActions,actual);
    return {actions,optimalActions,baseActions,predicted:value(actions,prices),realized,optimal,baseRealized,
      gap:money(optimal-realized),gain:money(realized-baseRealized)};
  }

  // 分步替换价格、成交量、合同基差与实测量。同一行的价差影响先固定申报量，避免混入落选影响。
  function attribute(rows,orders,result){
    let plan=0,repriced=0,won=0,plannedWear=0,hedgedPlan=0,hedgedRepriced=0;
    for(const row of rows){
      const i=row.i, q=orders[i]?.q||0, r=result.rows[i], win=r.win;
      const estimate=money(q*row.forecast-sellCost(q)), revised=money(q*row.actual-sellCost(q));
      const matched=money(win*row.actual);
      // 界面申报时的预计净收益包含合约，只有超出或不足合约的电量暴露在日前价上。
      const exposed=q-(r.cq||0),long=r.long||0;
      const allInEstimate=money(long+money(exposed*row.forecast)-sellCost(q));
      const allInRevised=money(long+money(exposed*row.actual)-sellCost(q));
      row.q=q;row.win=win;
      row.impact=money(revised-estimate);
      row.exposure=money(exposed);
      row.hedgedImpact=money(allInRevised-allInEstimate);
      row.planImpact=row.hedgedImpact;
      row.hedgedFill=money(r.da-sellCost(win)-allInRevised);
      row.fill=money(matched-sellCost(win)-revised);
      row.execution=r.rt;
      row.delta=money(r.act-win);
      plan+=estimate;repriced+=revised;won+=matched;plannedWear+=sellCost(win);
      hedgedPlan+=allInEstimate;hedgedRepriced+=allInRevised;
    }
    const bridge={
      plan:money(plan),price:money(repriced-plan),fill:money(won-plannedWear-repriced),
      contract:money(result.da-won),execution:money(result.rt),wear:money(plannedWear-result.wear),
      backup:money(-(result.fee||0)),net:money(result.net)
    };
    const planBridge={
      plan:money(hedgedPlan),price:money(hedgedRepriced-hedgedPlan),fill:money(result.da-plannedWear-hedgedRepriced),
      execution:bridge.execution,wear:bridge.wear,backup:bridge.backup,net:bridge.net
    };
    return {bridge,planBridge};
  }

  function condition(d,r){
    const i=r.i, pre=d.supply?.f?.[i], da=d.supply?.da?.[i];
    if(pre&&da){
      const changes=[
        ['广东负荷','load',1,'核对气温和工作日用电'],
        ['广东光伏','sun',-1,'检查云层变化，重算净负荷'],
        ['广东风电','wind',-1,'对照风速预报，重算净负荷'],
        ['西部可供水电','hydro',-1,'复核来水，再看可外送余量'],
        ['送电通道上限','cap',-1,'比较限额与原定送电需求'],
        ['西部负荷','westLoad',1,'复核送端自用负荷与可外送余量']
      ].map(([name,k,dir,check])=>({name,change:money(da[k]-pre[k]),dir,check}));
      // 并列供需变化只提供核对线索，不能把单一变量当作价差的唯一原因。
      const c=choose(changes.filter(v=>v.change*v.dir*r.error<0),v=>Math.abs(v.change));
      if(c)return `该段${c.name}比系统预报${c.change>0?'高':'低'} ${num(Math.abs(c.change))} 吉瓦。下次${c.check}。`;
      return '复核两地净负荷、可送功率和通道余量，看看负责补足最后缺口的机组是否发生变化。';
    }
    if((d.sun?.[i]||0)>=20)return `下次按光伏${r.error<0?'减发':'增发'}再算一遍净负荷，观察这个时段的电价变化。`;
    if(i===6||i===7)return '复核晚峰用电和光伏退出时间，再估算卖电收入。';
    if(i<=1)return '检查夜间风电和低谷负荷，判断是否要提前充电。';
    return '比较相邻时段的负荷和风光出力，核对净负荷变化。';
  }
  function feedback(d,a,orders,result){
    const r=a.rows[a.worst], ref=a.reference;
    const baseMsg=a.improvement===0?'与系统基准持平':`比系统基准${a.improvement>0?'少':'多'} ${num(Math.abs(a.improvement))} 元/兆瓦时`;
    const verdict=a.changed?`调整了 ${a.changed} 个时段，平均绝对误差${baseMsg}。`:'沿用系统预测，本次误差反映系统基准。';
    let accuracy;
    if(!r.absError)accuracy='各时段预测都与日前价一致。下次选一组随机行情，检验新情境下的判断。';
    else {
      const label=a.worstIndices.length>1?`有 ${a.worstIndices.length} 段误差并列最大。以 ${slot(r.i)} 为例，`:`${slot(r.i)} 误差最大，`;
      const revert=a.changed&&r.absError>Math.abs(r.baseError)?`系统原预测为 ${num(r.base)} 元/兆瓦时，复查这次调整的依据。`:'';
      accuracy=`${label}预测价 ${num(r.forecast)} 元/兆瓦时，日前价 ${num(r.actual)} 元/兆瓦时，${r.error>0?'高估':'低估'} ${num(r.absError)} 元/兆瓦时。${revert||condition(d,r)}`;
    }
    let strategy;
    if(ref.gap>0){
      const i=choose(a.rows.filter(v=>ref.actions[v.i]!==ref.optimalActions[v.i]),v=>Math.abs((ref.actions[v.i]-ref.optimalActions[v.i])*v.error))?.i;
      strategy=`按本次预测排程，按日前价核算比事后最优少 ${num(ref.gap)} 元。${i===undefined?'':`对照 ${slot(i)}，预测方案${action(ref.actions[i])}，事后方案${action(ref.optimalActions[i])}。`}`;
    }else if(!ref.optimal){
      strategy='当天价差不足以覆盖损耗和磨损，参考策略的最优选择是待机。';
    }else{
      strategy='按本次预测排程，在日前价下已达到参考最优收益。可继续检查限价是否让关键交易落选。';
    }
    if(a.changed&&a.improvement>0&&ref.gain<0)strategy=`平均误差下降，参考策略却比系统方案少赚 ${num(-ref.gain)} 元。优先检查充放电时段的选择。`;
    if(a.changed&&a.improvement<0&&ref.gain>0)strategy=`平均误差上升，参考策略比系统方案多赚 ${num(ref.gain)} 元。复核交易时段排序是否更准。`;
    const missed=choose(result.rows.filter(t=>t.q&&!t.pass),t=>Math.abs(a.rows[t.i].fill));
    const short=choose(result.rows.filter(t=>t.act!==t.win),t=>Math.abs(t.rt));
    const equal=choose(result.rows.filter(t=>t.win&&t.act===t.win),t=>Math.abs(t.real-t.price));
    let execution;
    if(missed){
      const t=missed, bid=orders[t.i].bid;
      execution=`${slot(t.i)} ${t.q<0?'最高买价':'最低卖价'} ${num(bid)} 元/兆瓦时，${t.q<0?'低于':'高于'}日前价 ${num(t.price)} 元/兆瓦时，申报落选。复盘时只调整这笔限价，比较后续余电。`;
    }else if(short){
      const t=short;
      execution=`${slot(t.i)} ${t.event||'实际量与中标量有差额'}。偏差电量 ${num(t.delta)} 兆瓦时，按实时价 ${num(t.real)} 元/兆瓦时计算，实时偏差电费为 ${num(t.rt)} 元。核查设备可用功率及此前各段的余电。`;
    }else if(equal){
      const t=equal;
      execution=`${slot(t.i)} 日前价 ${num(t.price)} 元/兆瓦时，实时价 ${num(t.real)} 元/兆瓦时。中标和实际电量均为 ${num(t.win)} 兆瓦时，实时偏差电费为 0 元。`;
    }else execution='本局没有中标量，无法从成交收益判断预测效果。可先配对一笔低价充电与稍后高价放电。';
    return {verdict,tips:[accuracy,strategy,execution]};
  }

  function assess(d,forecast,orders,result){
    const count=d.da.length;
    if(!count)throw new RangeError('至少需要一个时段。');
    const prices=series(forecast??d.f,count), actual=series(d.da,count), base=series(d.f,count);
    const rows=prices.map((forecast,i)=>{
      const error=money(forecast-actual[i]),baseError=money(base[i]-actual[i]);
      return {i,forecast,base:base[i],actual:actual[i],error,absError:Math.abs(error),baseError};
    });
    const mean=fn=>sum(rows,fn)/count;
    const rawMae=mean(r=>r.absError),rawBaseMae=mean(r=>Math.abs(r.baseError));
    const worstIndices=extreme(rows.map(r=>r.absError),Math.max);
    const peaks=extreme(prices,Math.max),valleys=extreme(prices,Math.min);
    const actualPeaks=extreme(actual,Math.max),actualValleys=extreme(actual,Math.min);
    const a={
      rows,mae:money(rawMae),baseMae:money(rawBaseMae),improvement:money(rawBaseMae-rawMae),
      rmse:money(Math.sqrt(mean(r=>r.error*r.error))),bias:money(mean(r=>r.error)),
      changed:rows.filter(r=>r.forecast!==r.base).length,
      high:rows.filter(r=>r.error>0).length,low:rows.filter(r=>r.error<0).length,exact:rows.filter(r=>r.error===0).length,
      peaks,valleys,actualPeaks,actualValleys,peakHit:same(peaks,actualPeaks),valleyHit:same(valleys,actualValleys),
      worst:worstIndices[0],worstIndices,
      reference:benchmark(prices,base,actual),...attribute(rows,orders,result)
    };
    return Object.assign(a,feedback(d,a,orders,result));
  }
  return {assess};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Analyst;
