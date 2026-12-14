'use strict';
// 本文件的量价、线性边际报价与电站运行事件均为教学假设。
// 区域系统的功率单位为吉瓦，单站的申报与合约电量单位为兆瓦时，价格单位为元/兆瓦时。
const Regions=(()=>{
  const BASE=25;
  const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
  const tenth=x=>Math.round(x*10)/10;
  const money=x=>Math.round(clamp(x,0,1000));
  function grid(day,i,stage='f',overrides={}){
    const src=day.supply[stage][i];
    const {load,sun,wind,westLoad}=src;
    const cap=clamp(overrides.cap??src.cap,0,60);
    const hydro=clamp(overrides.hydro??src.hydro,0,100);
    const renew=sun+wind,net=load-renew;
    // 单向传输，忽略网损。功率单位为吉瓦，两地边际价相等时满足：
    // 14 × (西部负荷 + 送电 − 水电) = 12 × (广东净负荷 − 送电 − 基础供给)。
    // 若两地都在零价段，优先满足广东超出本地基础供给的部分。
    const e=net-BASE,w=westLoad-hydro;
    const need=Math.max(0,Math.min(e,(12*e-14*w)/26));
    const send=Math.min(need,cap);
    const westPrice=money(14*(w+send)),eastPrice=money(12*(e-send));
    const spread=eastPrice-westPrice;
    const blocked=send===cap&&spread>0;
    const status=blocked?'通道阻塞':!send&&spread<0?'送端价格更高':!send?'无需送电':send===cap?'满载同价':'两地同价';
    const westUnit=westPrice>=1000?'价格上限':westPrice>0?'西部常规机组':'西部水电';
    const eastUnit=eastPrice>=1000?'价格上限':eastPrice>500?'广东调峰机组':eastPrice>0?'广东常规机组':'广东零价电源';
    return {westLoad,hydro,load,sun,wind,renew,net,base:BASE,cap,
      desired:tenth(need),flow:tenth(send),residual:tenth(net-send),
      westPrice,eastPrice,spread,blocked,westUnit,eastUnit,status};
  }
  // 三个阶段单独建模。日前在预报的基础上修订，运行日再根据实际情况更新。
  // 每个修订项是该变量在该时段的最终取值。未修订项沿用上一个阶段。
  const list=(fn)=>Array.from({length:8},(_,i)=>fn(i));
  const increment=(prev,changes)=>prev.map((r,i)=>({...r,...changes[i]}));
  function makeDay(spec){
    const {profile,updates={},live={},positions={},events={},...d}=spec;
    const f=list(i=>({load:profile.load[i],sun:profile.sun[i],wind:profile.wind[i],
      westLoad:profile.westLoad[i],hydro:profile.hydro[i],cap:profile.cap[i]}));
    const da=increment(f,updates),rt=increment(da,live);
    d.regional=true;
    d.supply={f,da,rt};
    d.sun=f.map(r=>r.sun);
    d.wind=f.map(r=>r.wind);
    d.contract=list(i=>positions[i]?{q:positions[i][0],p:positions[i][1]}:null);
    d.limits=list(i=>events[i]?{...events[i]}:null);
    for(const kind of ['f','da','rt'])d[kind]=list(i=>grid(d,i,kind).eastPrice);
    return d;
  }
  const specs=[
    {
      name:'丰水西来',label:'跨区送电',target:9000,focus:4,weather:'丰水',
      desc:'跟踪西部来水，寻找广东日间低价窗口。',
      news:'西部流域连续降雨，水电有望增发。通道午间仍有余量，晚峰可能满载。站内充电设备午间有短时检修风险。',
      after:'西部午间可供水电上调，广东午间电价进一步降低。站内一组变流器临时检修，12:00 至 15:00 最多充电 24 兆瓦时。少充会影响后续放电。',
      lesson:'对比午间与晚峰。午间增加来水可以使两地价格一起下降。晚峰通道满载，西部增发没有全部传到广东。站内少充由设备检修引起。',
      profile:{
        load:    [86,81,98,117,111,117,123,106],
        sun:     [0,0,5,23,39,23,3,0],
        wind:    [11,12,11,8,10,9,6,10],
        westLoad:[32,30,38,40,42,42,48,40],
        hydro:   [54,56,65,67,74,69,68,62],
        cap:     [45,45,45,45,45,45,45,45]
      },
      updates:{0:{hydro:56},1:{wind:14},2:{load:99},3:{sun:19},4:{hydro:76},5:{wind:8},6:{load:125},7:{hydro:60}},
      live:{0:{load:84},1:{wind:11},2:{sun:7},3:{wind:9},4:{hydro:77},5:{load:115},6:{load:127,hydro:74},7:{hydro:63}},
      events:{4:{buy:24,reason:'站内检修，午间少充'}}
    },{
      name:'通道满载',label:'节点价差',target:14500,focus:4,weather:'闷热',
      desc:'送端有富余水电，广东为何仍需高价电源？',
      news:'计划检修压缩了西电东送通道。西部有富余水电，广东晚峰负荷仍高。电站并网点晚间另有外送限制，分时卖电可分散风险。',
      after:'晚峰跨区通道输电上限下调，广东节点电价升高。电站并网点另有局部限送，18:00 至 21:00 最多放电 18 兆瓦时，21:00 起恢复正常。',
      lesson:'通道满载时，广东新增需求由本地机组满足。试着增加西部水电，再扩大通道，比较两次广东价格的变化。电站限送另行影响实际量。',
      profile:{
        load:    [85,82,96,117,108,116,119,104],
        sun:     [0,0,6,26,48,28,3,0],
        wind:    [11,14,11,10,11,9,7,11],
        westLoad:[33,31,37,40,42,44,48,42],
        hydro:   [51,52,56,60,61,65,73,64],
        cap:     [26,25,28,29,26,23,11,21]
      },
      updates:{0:{wind:12},1:{hydro:54},2:{load:99},3:{sun:23},4:{sun:50},5:{wind:8},6:{cap:9},7:{wind:9}},
      live:{0:{hydro:56},1:{wind:12},2:{sun:3},3:{cap:27},4:{wind:10},5:{wind:12},6:{load:123,cap:8,hydro:80},7:{cap:26}},
      events:{6:{sell:18,reason:'站侧并网点限送，实际少放'}}
    },{
      name:'来水骤减',label:'合约与偏差',target:11000,focus:1,weather:'转干',
      desc:'外来电减少时，核算已签合约与实际少送的影响。',
      news:'上游降雨减弱，西部水电可能回落，晚峰跨区线路有临时检修风险。留意凌晨买电和晚峰卖电两笔已签合约。',
      after:'西部可供水电下修，晚峰送电能力仍有收紧风险。广东储能站的一组电池温度偏高，18:00 至 21:00 最多放电 18 兆瓦时。合约电量保持不变。',
      lesson:'来水减少会抬高西部电价，即使通道还有余量，送往广东的功率也可能下降。对比日前和实时的输送功率，再核对储能站少放的电量按广东实时价扣回了多少钱。',
      profile:{
        load:    [87,79,101,118,118,119,125,106],
        sun:     [0,0,5,20,41,25,2,0],
        wind:    [12,15,12,9,8,9,6,9],
        westLoad:[32,30,36,39,42,43,46,41],
        hydro:   [54,56,53,52,55,59,66,59],
        cap:     [44,44,44,44,44,44,44,44]
      },
      updates:{0:{hydro:51},1:{wind:17},2:{load:99},3:{hydro:47},4:{sun:44},5:{hydro:52},6:{hydro:46,cap:39},7:{hydro:51}},
      live:{0:{load:85},1:{wind:15},2:{hydro:52},3:{wind:12},4:{hydro:48},5:{hydro:40},6:{hydro:34,cap:24},7:{hydro:42}},
      positions:{1:[-12,110],6:[10,580]},
      events:{6:{sell:18,reason:'电池温度偏高，实际少放'}}
    },{
      name:'正午零价',label:'光伏消纳',target:13000,focus:4,weather:'晴朗',
      desc:'午间现货零价，核对合约电费和电池损耗。',
      news:'周末午间负荷回落，光伏出力接近峰值。现货价可能触底。已签的午间购电合约有固定价格，站内进线有检修风险。',
      after:'午间日前出清价降至 0 元/兆瓦时。午后局部云量增加，实时价格仍会变化。储能站进线检修，12:00 至 15:00 最多买入 21 兆瓦时。',
      lesson:'零价只作用于相应现货分量。合约电费、实际少充或少放产生的偏差电费，以及放电磨损，仍需分别核对。',
      profile:{
        load:    [81,76,88,104,109,106,118,100],
        sun:     [0,0,8,35,62,33,2,0],
        wind:    [13,16,12,10,15,12,8,11],
        westLoad:[32,29,34,37,39,42,46,39],
        hydro:   [44,44,42,41,42,44,47,42],
        cap:     [28,27,27,30,32,26,24,27]
      },
      updates:{0:{wind:15},1:{wind:17},2:{load:90},3:{sun:38},4:{load:104,sun:67},5:{wind:9},6:{load:120},7:{hydro:46}},
      live:{0:{wind:10},1:{hydro:45},2:{wind:13},3:{load:107},4:{load:107,sun:50,wind:12},5:{sun:21},6:{load:122},7:{cap:24}},
      positions:{4:[-10,90],6:[9,660]},
      events:{4:{buy:21,reason:'站侧进线检修，午间少充'}}
    },{
      name:'夜风错峰',label:'峰谷迁移',target:14000,focus:1,weather:'大风',
      desc:'夜间风电增强，寻找提前出现的用电高峰。',
      news:'海上风电夜间增强。工业园将部分晚班生产提前到上午，9 时可能出现全日最高价。凌晨储能站有充电限额风险。',
      after:'凌晨风电出力上调，上午工业负荷提前。储能站需配合站内测试，03:00 至 06:00 最多充电 22 兆瓦时，其他时段按中标计划执行。',
      lesson:'比较凌晨、上午与傍晚的净负荷。风电增加和工业负荷错峰都可能转移峰谷。凌晨少充时，可比较提前充一部分与减少上午申报量的结果。',
      profile:{
        load:    [83,80,109,132,112,111,108,97],
        sun:     [0,0,5,14,48,26,3,0],
        wind:    [25,32,14,7,12,13,15,24],
        westLoad:[31,30,37,40,42,44,46,39],
        hydro:   [47,44,46,46,48,47,50,48],
        cap:     [26,26,26,20,27,26,30,26]
      },
      updates:{0:{wind:24},1:{wind:36},2:{load:114},3:{load:134},4:{sun:45},5:{wind:10},6:{wind:17},7:{wind:26}},
      live:{0:{wind:29},1:{wind:30},2:{load:116},3:{load:124,sun:19},4:{wind:10},5:{sun:30},6:{load:110},7:{load:101}},
      positions:{1:[-8,115],3:[7,640]},
      events:{1:{buy:22,reason:'站内测试，凌晨少充'}}
    },{
      name:'双峰考验',label:'综合挑战',target:25400,focus:1,weather:'高温',
      desc:'在通道检修和电站降额下管理两轮充放电与合约。',
      news:'早间工业负荷上升，午间光伏出力充足。西电东送通道预计晚峰检修，电站同时有午间少充、晚峰降额的风险。关注合约持仓与备用冷却成本。',
      after:'午间站内检修，12:00 至 15:00 最多充电 25 兆瓦时。晚峰温度预警，18:00 至 21:00 最多放电 16 兆瓦时。租用备用冷却可解除高温限制，无法补回午间少充的电量。',
      lesson:'一份合约锁住部分价格，无法消除实际少送的结算风险。评估备用冷却时要用当时可用电量。也可尝试把午间充电分到两个时段。',
      profile:{
        load:    [89,81,110,126,118,122,130,115],
        sun:     [0,0,4,16,59,37,3,0],
        wind:    [13,19,12,8,10,10,8,8],
        westLoad:[32,29,37,40,44,46,50,42],
        hydro:   [51,51,55,58,59,57,57,55],
        cap:     [31,33,29,25,32,26,18,27]
      },
      updates:{0:{wind:15},1:{wind:20},2:{load:112},3:{wind:6},4:{sun:56},5:{hydro:54},6:{cap:17},7:{load:118}},
      live:{0:{hydro:55},1:{wind:16},2:{wind:11},3:{sun:12},4:{sun:45},5:{wind:6},6:{cap:14,load:131},7:{cap:33}},
      positions:{1:[-10,109],3:[9,580],4:[-15,128],6:[12,790]},
      events:{4:{buy:25,reason:'站内检修，午间少充'}},
      limitOut:16,cost:3900
    }
  ];
  const days=specs.map(makeDay);
  // 自由局按实际可执行的三条保守路线验证至少存在一种达标解。
  // 路线仅用于筛选关卡，不向玩家暴露日前或实时结果。
  function reachable(d){
    const offset=d.contract.reduce((v,c,i)=>v+(c?c.q*(c.p-d.da[i]):0),0);
    const buy=i=>Math.min(30,d.limits[i]?.buy??30);
    const sell=i=>Math.min(d.limits[i]?.sell??30,i===6?(d.limitOut??30):30);
    function evening(i){
      const out=buy(i)*.9,early=Math.min(sell(6),out);
      return early*d.da[6]+(out-early)*d.da[7]-out*20-buy(i)*d.da[i];
    }
    const morning=buy(1)*(.9*(d.da[3]-20)-d.da[1]);
    return offset+Math.max(evening(1),evening(4),morning+evening(4))>=d.target+400;
  }
  function randomDay(seed=1){
    let state=seed>>>0;
    function pick(a,b){
      state=(Math.imul(1664525,state)+1013904223)>>>0;
      return a+Math.floor((b-a+1)*state/4294967296);
    }
    for(let turn=0;turn<24;turn++){
      const source=days[pick(0,days.length-1)];
      const profile={},updates={},live={};
      for(const field of ['load','sun','wind','westLoad','hydro','cap']){
        const drift=pick(-3,3);
        const span=field==='load'||field==='hydro'?5:3;
        const low=field==='sun'?0:field==='cap'?5:1;
        profile[field]=list(i=>{
          const base=source.supply.f[i][field];
          const dark=field==='sun'&&base===0;
          const shock=drift+pick(-span,span);
          const shift=pick(-2,2);
          const step=(phase,delta)=>dark?0:Math.max(low,source.supply[phase][i][field]+shock+delta);
          (updates[i]??={})[field]=step('da',shift);
          (live[i]??={})[field]=step('rt',shift+pick(-3,3));
          return step('f',0);
        });
      }
      const buyHour=source.focus===4?4:1;
      const sellHour=source.name==='夜风错峰'?3:6;
      const constrained=pick(0,1)?buyHour:sellHour;
      const buying=constrained===buyHour;
      const limit=pick(17,25);
      const events={[constrained]:{[buying?'buy':'sell']:limit,reason:buying?'站内检修，实际少充':'局部送出受限，实际少放'}};
      const verb=buying?'充电':'放电';
      const d=makeDay({
        name:'自由值班',label:'随机行情',weather:source.weather,focus:buyHour,target:9000,
        profile,updates,live,events,
        desc:'在两地供需波动中安排充放电，核对合约与调度偏差。',
        news:'本局有购电和售电合约。'+(3*constrained)+' 时站侧可能限制'+verb+'，请结合风光预测和西电东送余量制定计划。',
        after:'运行日 '+(3*constrained)+' 时起的 3 小时内，电站受'+(buying?'设备检修':'并网点送出能力')+'影响，最多'+verb+' '+limit+' 兆瓦时。其余时段仍需满足电量约束。',
        lesson:'检查通道满载与两地价差是否同时出现。再核对站侧执行量，比较同一行情下分时申报和集中申报的结果。'
      });
      d.contract[buyHour]={q:-10,p:Math.max(10,d.f[buyHour]+pick(-50,65))};
      d.contract[sellHour]={q:9,p:clamp(d.f[sellHour]+pick(-105,80),30,1000)};
      if(reachable(d))return d;
    }
    // 极端随机序列回退到可核验的双峰场景。
    const fallback=makeDay(specs[5]);
    return {...fallback,name:'自由值班',label:'随机行情',target:9000};
  }
  return {days,grid,randomDay};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Regions;
