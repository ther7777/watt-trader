'use strict';
// 第二章的情报、对照组、试验目标共用同一个出清函数。前六关只改变一项条件。
const Lessons=(()=>{
 const engine=typeof module!=='undefined'&&module.exports?require('./auction.js'):Auction;
 const list=[
  {name:'谁在定价',tag:'边际机组',demand:65,key:'demand',label:'用电需求',base:65,now:65,steps:[35,65,85],
   news:'需要 65 兆瓦。光伏最便宜，但最多只能供 40 兆瓦。',tip:'从报价最低的一排开始。先用完光伏，再找谁能补齐剩下的 25 兆瓦。',lesson:'光伏先供 40 兆瓦，煤电补上 25 兆瓦。煤电的报价决定了统一电价，光伏也按这个价格卖电。',
   task:'让燃气刚好供 5 兆瓦。',check:(x,r)=>r.units.some(u=>u.id==='gas'&&u.win===5),
   shift:3,target:9500},
  {name:'临界负荷',tag:'价格跳升',demand:85,key:'demand',label:'用电需求',base:78,now:85,steps:[79,80,81],
   news:'晚高峰到了，用电需求从 78 兆瓦增至 85 兆瓦。',tip:'把光伏和煤电能提供的功率加起来，看看离 85 兆瓦还差多少。',lesson:'光伏和煤电合计最多供 80 兆瓦。需求一旦超过 80 兆瓦，就要用上更贵的燃气。',
   task:'找到无需燃气的最高需求。',check:x=>x===80,shift:2,target:13200},
  {name:'光伏骤降',tag:'天气变化',demand:74,key:'solar',label:'光伏可供功率',base:40,now:28,steps:[28,34,40],
   news:'云团遮住了太阳，光伏可供功率从 40 兆瓦降到 28 兆瓦。用电需求仍是 74 兆瓦。',tip:'需求没有变化，便宜的光伏却少了 12 兆瓦。现在光伏与煤电合起来还够吗？',lesson:'少了 12 兆瓦光伏。煤电增发 6 兆瓦就已满载，最后 6 兆瓦交给燃气供应。',
   task:'光伏至少恢复到多少，才用不到燃气？',check:x=>x===34,shift:-2,target:8000},
  {name:'煤机检修',tag:'可用容量',demand:75,key:'coal',label:'煤电可供功率',base:40,now:20,steps:[25,30,35],
   news:'煤电检修，可供功率从 40 兆瓦减至 20 兆瓦。各家报价不变。',tip:'煤电报价不变，可供功率却减少了。先扣除 40 兆瓦光伏，再看剩下的需求。',lesson:'报价虽然都没变，煤电现在只能供 20 兆瓦。燃气补上 15 兆瓦，电价随之升高。',
   task:'检修逐步结束，让燃气只供 5 兆瓦。',check:x=>x===30,shift:-3,target:18000},
  {name:'爬坡不足',tag:'增发速度',demand:78,key:'ramp',label:'本段最大增发功率',base:18,now:8,steps:[8,12,16],
   news:'煤电上段出力 22 兆瓦，本段最多增加 8 兆瓦。设备额定上限仍为 40 兆瓦。',tip:'爬坡表示机组改变出力的速度。煤电本段可供功率上限为 22 兆瓦 + 8 兆瓦 = 30 兆瓦。',lesson:'机组有容量，也需要时间提高出力。煤电本段只能达到 30 兆瓦，燃气因此补了 8 兆瓦。',
   task:'煤电至少要能增发多少，才够用？',check:x=>x===16,shift:2,target:18000},
  {name:'西电受阻',tag:'输电瓶颈',demand:90,key:'link',label:'通道输电上限',base:16,now:6,steps:[6,10,16],
   news:'西部有 16 兆瓦低价电可送，线路检修后只送得进 6 兆瓦。',tip:'西部来电比煤电便宜。算一算光伏、来电和煤电加起来能否供满 90 兆瓦。',lesson:'西部有富余电力，线路却限制了到货量。通道少送 10 兆瓦，煤电多供 6 兆瓦，燃气补上 4 兆瓦。',
   task:'通道至少要能送入多少兆瓦，才无需燃气？',check:x=>x===10,shift:2,target:11500},
  {name:'储能入场',tag:'你的报价',demand:85,key:'quantity',label:'储能功率',base:0,now:0,
   news:'光伏与煤电合计能供 80 兆瓦。你有 27 兆瓦时，能否替代燃气？',tip:'缺口只有 5 兆瓦。先试少量放电，再试多报一些，最后把报价提高到燃气之上。',lesson:'市场按报价排序。储能若能在燃气之前补齐缺口，就有机会成为边际电源。',
   shift:0,target:10500}
 ];
 const offers=[{quantity:3,bid:600},{quantity:9,bid:600},{quantity:9,bid:850}];
 function params(i,value,actual=false){
   const l=list[i],opts={demand:l.demand};
   if(l.key==='ramp')opts.coal=Math.min(40,22+value);
   else opts[l.key]=value;
   if(actual)opts.demand+=l.shift;
   return opts;
 }
 function clear(i,value=list[i].now,order={},actual=false){
   return engine.clear({...params(i,value,actual),...order});
 }
 return {list,offers,params,clear};
})();
if(typeof module!=='undefined')module.exports=Lessons;
