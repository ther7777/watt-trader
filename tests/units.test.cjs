'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Trading = require('../market.js');

// 在内存中调用实际的读数和账单组件。使用固定行情，避免依赖浏览器或远程服务。
function harness() {
  const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
  const n = value => value.toLocaleString('zh-CN', {maximumFractionDigits: 2});
  const nodes = {};
  const $ = id => nodes[id] ??= {style:{setProperty(){}}, setAttribute(){}};
  const world = vm.createContext({
    $, n, money: value => '¥' + n(value), document: {addEventListener(){}},
    s:{orders: [{q: -30}], phase: 0, progress: -1}, d:{sun:[12],wind:[7]},
    result: {rows:[{pass:true, win:-30, act:-20}]}, times:['12:00'], period: () => '12:00 – 15:00'
  });
  vm.runInContext(read('desk.js'), world);
  const view = vm.runInContext(read('units.js') + '\nUnitView;', world);
  return {view, world, $};
}
const plain = html => html.replace(/<[^>]+>/g, '');

test('分时电价、供需和电量对照切换时各自带单位，包含零值与负数', () => {
  const {view} = harness();
  for (const hover of [false, true]) {
    const text = (tab,name,v) => plain(view.reading(tab,[[name,'#fff',[v]]],0,hover));
    assert.match(text('price','预测价',0), /预测价 0 元\/兆瓦时/);
    assert.match(text('power','用电负荷',87), /用电负荷 87 吉瓦.*光伏 12 吉瓦.*风电 7 吉瓦/);
    assert.match(text('qty','日前中标',-30), /日前中标 -30 兆瓦时/);
    assert.match(text('price','预测价',120), /申报充电 30 兆瓦时/);
  }
});

test('时段电量的身份随进度变化，实时执行前只显示已经公开的中标量', () => {
  const {world, view} = harness();
  world.s.phase = 2;
  assert.equal(view.badge(0).detail,'日前中标充电 30 兆瓦时');
  world.s.progress = 0;
  assert.equal(view.badge(0).detail,'实际充电 20 兆瓦时');
  const pre = plain(view.headers(true,true)), post = plain(view.headers(false,false));
  assert.match(pre,/合约量兆瓦时合约价元\/兆瓦时申报量兆瓦时限价元\/兆瓦时预测价元\/兆瓦时段末余电兆瓦时预计净额元/);
  assert.match(post,/出清价元\/兆瓦时中标量兆瓦时/);
});

test('高温少送 12 兆瓦时，实时偏差算式逐项注明电量、单价、金额', () => {
  const {world} = harness();
  const r={win:27,act:15,price:835,real:975,...Trading.settlement(0,0,27,835,15,975)};
  const bill=plain(world.threeParts(r));
  assert.match(bill,/15 兆瓦时 − 27 兆瓦时 ＝ −12 兆瓦时/);
  assert.match(bill,/\(−12 兆瓦时\) × 975 元\/兆瓦时 ＝ −11,700 元/);
  assert.doesNotMatch(plain(world.threeParts(r,false)), /975 元\/兆瓦时/);
});

test('速查换算随功率和电价同步更新，可换算成每度电价格', () => {
  const {view,$}=harness();
  Object.assign($('demoMW'), {value:5,min:1,max:9});
  Object.assign($('demoTariff'), {value:600,min:0,max:1000});
  view.demo();
  assert.match(plain($('unitResult').innerHTML), /5 兆瓦 × 3 小时 = 15 兆瓦时/);
  assert.match(plain($('unitResult').innerHTML), /15 兆瓦时 × 600 元\/兆瓦时 = 9,000 元/);
  $('demoMW').value=9;
  $('demoTariff').value=835;
  view.demo();
  assert.match($('demoPerKwh').textContent,/0\.835 元/);
  assert.match($('demoCash').textContent,/22,545 元/);
});
