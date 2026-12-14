'use strict';
const Trading=(()=>{
  const regions=typeof module!=='undefined'&&module.exports?require('./regimes.js'):Regions;
  const CAP=30, RATE=30, EFF=0.9, WEAR=20;
  const round=x=>Math.round(x*100)/100;
  const times=Array.from({length:9},(_,i)=>('0'+3*i).slice(-2)+':00');
  const days=[
    {name:'晴日初盘',label:'新手教学',target:8500,focus:4,weather:'晴朗',
     desc:'掌握充放电和报价，完成一次低买高卖。',
     news:'中午光伏充足，傍晚居民用电量攀升。观察两段电价的落差，别忘了充电损耗。',
     f:[290,200,335,425,120,310,650,445],
     da:[302,192,349,408,115,328,635,429],
     rt:[275,185,338,422,105,303,685,408],
     sun:[0,0,5,29,55,36,4,0],wind:[15,17,16,12,13,12,10,12],
     after:'晴天光伏出力稳定，电站可按日前计划运行。实时价仍在变化，留意它实际作用于多少电量。',
     lesson:'晚高峰卖出的电量少于午间买入量。把充电损耗和放电磨损都算进去，才知道价差够不够。'},
    {name:'云团过境',label:'报价挑战',target:10500,focus:4,weather:'多云',
     desc:'午间光伏预测有误，考虑准备第二个买入时段。',
     news:'午间可能有云团经过，光伏出力存在下修风险。凌晨风电稳定，午间买价限得太紧就可能落选。',
     f:[275,185,372,478,135,342,716,418],
     da:[261,175,390,468,295,361,725,398],
     rt:[238,201,373,450,356,405,697,435],
     sun:[0,0,3,31,48,30,5,0],wind:[13,22,14,10,8,11,9,12],
     after:'午间云层比预报更厚，光伏供给减少，午间日前出清价升至 295 元/兆瓦时。运行日线路限流，12:00 至 15:00 最多买入 20 兆瓦时。',
     lesson:'最高买价决定能否买到电。午间少充的部分可收回实时偏差电费，同时也会减少后续可卖电量。',limitIn:20},
    {name:'酷暑晚峰',label:'风险决策',target:14000,focus:4,weather:'高温',
     desc:'权衡备用冷却费用与高价少送电的风险。',
     news:'高温推高晚峰需求。18:00 至 21:00，电池可能因散热不足而限制放电功率。出清后可决定是否租用备用冷却设备。',
     f:[315,204,363,534,156,373,800,565],
     da:[318,210,390,540,165,415,835,589],
     rt:[282,225,377,511,188,386,975,560],
     sun:[0,0,5,31,55,34,5,0],wind:[10,14,13,9,8,9,8,7],
     after:'站内温度预警。18:00 至 21:00 共 3 小时，最多放电 15 兆瓦时。租用备用冷却可恢复原定功率。该时段实时价预计为 700～1,000 元/兆瓦时。',
     lesson:'限功率时少送的每一兆瓦时都按实时价结算。比较避免的偏差支出、增加的磨损和备用费用，再判断这笔投入是否值得。',limitOut:15,cost:3200}
  ];

  days.push(...regions.days);
  const randomDay=regions.randomDay;
  const signedContract=(d,i)=>d.contract?.[i]??{q:0,p:0};
  function settlement(q,p,win,price,act,real){
    const long=round(q*p),dayDiff=round((win-q)*price),da=round(long+dayDiff);
    const delta=round(act-win),rt=round(real*delta),gross=round(da+rt),cost=round(Math.max(0,act)*WEAR);
    return {cq:q,cp:p,long,dayDiff,da,delta,rt,gross,cost,cash:round(gross-cost),gap:round(real-price),dayQty:round(win-q)};
  }
  function forecastGrid(d,i){
    if(d.regional)return regions.grid(d,i,'f');
    const p=d.f[i], clean=d.sun[i]+d.wind[i], net=Math.round((p+26)/7.65);
    return {load:net+clean,renew:clean,net};
  }
  function plan(d,orders,forecast=d.f){
    let soc=0,net=0,buy=0,sell=0,count=0;
    const rows=orders.map((o,i)=>{
      let prev=soc,q=o?o.q:0,p=forecast[i],c=signedContract(d,i),cash=settlement(c.q,c.p,q,p,q,p).cash;
      if(o)count++;
      if(q<0) buy-=q;else sell+=q;
      soc=round(soc-(q<0?EFF*q:q));net=round(net+cash);
      let err=soc<0?'可放电量不足':soc>CAP?'超出电池容量':Math.abs(q)>RATE?'超过功率上限':'';
      return {i,q,p,cash,soc,prev,err};
    });
    return {count,buy:round(buy),sell:round(sell),rows,net,soc,err:rows.find(r=>r.err)};
  }
  function run(d,orders,backup=false){
    let soc=0,actual=0,totalDA=0,totalRT=0,wear=0,buy=0,sell=0,filled=0;
    const fee=backup?d.cost||0:0;
    const rows=orders.map((o,i)=>{
      const q=o?o.q:0,price=d.da[i],real=d.rt[i],bid=o?o.bid:null;
      const pass=!o||(q>0?price>=bid:price<=bid);
      const prev=soc,start=actual;
      let win=pass?q:0,why=!o?'本段待机':!pass?(q<0?'买价低于出清价':'卖价高于出清价'):'全量中标';
      if(win>soc){win=soc;why=soc?'余电不足，部分中标':'没有余电，无法放电'}
      if(win<0&&round(soc-win*EFF)>CAP){win=-Math.floor((CAP-soc)/EFF*100+1e-7)/100;why=win?'容量受限，部分中标':'电池满载，无法充电'}
      soc=round(soc-(win<0?win*EFF:win));
      let act=win,event='';
      const bound=d.limits?.[i];
      if(bound?.buy!=null&&act< -bound.buy){act=-bound.buy;event=bound.reason||'设备限制充电'}
      if(bound?.sell!=null&&act>bound.sell){act=bound.sell;event=bound.reason||'设备限制放电'}
      if(i===4&&d.limitIn&&act< -d.limitIn){act=-d.limitIn;event='线路限流，实际少充'}
      if(i===6&&d.limitOut&&!backup&&act>d.limitOut){act=d.limitOut;event='高温降额，实际少送'}
      if(act>actual){act=actual;event='此前少充，电量不足'}
      if(act<0&&round(actual-act*EFF)>CAP){act=-Math.floor((CAP-actual)/EFF*100+1e-7)/100;event='可用容量不足'}
      actual=round(actual-(act<0?act*EFF:act));
      const c=signedContract(d,i),terms=settlement(c.q,c.p,win,price,act,real);
      const {da,rt,cost}=terms;
      totalDA+=da;totalRT+=rt;wear+=cost;
      if(act<0)buy-=act;else sell+=act;
      if(win)filled++;
      return {i,q,bid,price,real,pass,win,act,prev,soc,start,actual,why,event,...terms};
    });
    const total=k=>round(rows.reduce((a,r)=>a+r[k],0));
    return {rows,backup,fee,soc,actual,filled,long:total("long"),dayDiff:total("dayDiff"),gross:total("gross"),buy:round(buy),sell:round(sell),da:round(totalDA),rt:round(totalRT),wear:round(wear),net:round(totalDA+totalRT-wear-fee)};
  }
  return {CAP,RATE,EFF,WEAR,round,times,days,randomDay,forecastGrid,plan,run,settlement,signedContract};
})();
if(typeof module!=='undefined')module.exports=Trading;
