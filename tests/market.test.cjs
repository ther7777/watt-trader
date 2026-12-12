'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { days, plan, run, settlement, randomDay, round, CAP } = require('../market.js');
const { grid } = require('../regimes.js');
const { assess } = require('../analyst.js');

// 每笔申报依次指定起始小时、带方向电量和限价。省略限价时按市场边界报价。
function schedule(...entries) {
  const orders = Array(8).fill(null);
  for (const [hour, q, bid = q < 0 ? 1000 : 0] of entries) {
    orders[hour / 3] = { q, bid };
  }
  return orders;
}

function twoCycles() {
  return schedule([3, -30], [9, 27], [12, -30], [18, 27]);
}

test('酷暑晚峰启用备用设备，价差为 140 元时仍可按计划交付，实时偏差电费为零', () => {
  const day = days[2];
  const orders = twoCycles();
  const result = run(day, orders, true);
  const peak = result.rows[6];
  assert.deepEqual([peak.price, peak.real, peak.gap], [835, 975, 140]);
  assert.deepEqual([peak.win, peak.act, peak.delta], [27, 27, 0]);
  assert.deepEqual([peak.da, peak.rt, peak.cost, peak.cash], [22545, 0, 540, 22005]);
  assert.equal(result.fee, 3200);
  assert.equal(result.net, 21595);

  const report = assess(day, day.f, orders, result);
  assert.deepEqual([report.mae, report.bias, report.worst], [19, -19, 5]);
  assert.ok(report.peakHit && report.valleyHit);
  assert.deepEqual(report.planBridge, {
    plan: 24138, price: 657, fill: 0, execution: 0, wear: 0, backup: -3200, net: 21595
  });
});

test('同一申报遇到高温降额，少送的 12 兆瓦时按实时价 975 元结算', () => {
  const result = run(days[2], twoCycles());
  const peak = result.rows[6];
  assert.deepEqual([peak.win, peak.act, peak.delta], [27, 15, -12]);
  assert.equal(peak.rt, -12 * 975);
  assert.equal(peak.cash, 10545);
  assert.equal(result.net, 13335);
});

test('购电合约与日前增购均计为支出，实际少充可收回实时电费', () => {
  const row = settlement(-10, 90, -30, 120, -21, 300);
  assert.deepEqual([row.long, row.dayDiff, row.rt], [-900, -2400, 2700]);
  assert.equal(row.delta, 9);
  assert.equal(row.cost, 0);
  assert.equal(row.cash, -600);
});

test('买卖合约按各自约定价格结算，收益归因区分敞口、执行量与磨损变化', () => {
  const day = days[5];
  const orders = schedule([3, -30], [18, 27]);
  const result = run(day, orders);
  const buy = result.rows[1], sell = result.rows[6];
  assert.deepEqual([buy.long, buy.dayDiff, buy.rt], [-12 * 110, -18 * 71, 0]);
  assert.deepEqual([sell.long, sell.dayDiff, sell.rt], [10 * 580, 17 * 636, -9 * 816]);
  assert.deepEqual([sell.gross, sell.cost, sell.cash], [9268, 360, 8908]);
  assert.equal(result.net, 6310);
  const report = assess(day, day.f, orders, result);
  assert.deepEqual(report.planBridge, {
    plan: 12220, price: 1254, fill: 0, execution: -7344, wear: 180, backup: 0, net: 6310
  });
});

test('买卖限价等于出清价时中标，买价低一元会使后续卖单缺少电量', () => {
  const exact = run(days[0], schedule([12, -30, 115], [18, 27, 635]));
  assert.deepEqual([exact.rows[4].win, exact.rows[6].win], [-30, 27]);
  const missed = run(days[0], schedule([12, -30, 114], [18, 27, 635]));
  assert.equal(missed.rows[4].pass, false);
  assert.equal(missed.rows[6].pass, true);
  assert.equal(missed.rows[6].win, 0);
  assert.equal(missed.net, 0);
});

test('卖单落选后仍有余电，下一笔买单仅能填满剩余容量', () => {
  const orders = schedule([3, -30], [9, 27, 900], [12, -30], [18, 27]);
  assert.equal(plan(days[0], orders).err, undefined);
  const result = run(days[0], orders);
  assert.equal(result.rows[3].pass, false);
  const noon = result.rows[4];
  assert.deepEqual([noon.prev, noon.win, noon.soc], [27, -3.33, 30]);
  assert.equal(result.actual, 3);
});

test('申报检查识别首个违反库存、容量或单段功率限制的时段', () => {
  for (const [orders, index, reason] of [
    [schedule([9, 1]), 3, '可放电量不足'],
    [schedule([3, -30], [12, -4]), 4, '超出电池容量'],
    [schedule([3, -31]), 1, '超过功率上限']
  ]) {
    const { err } = plan(days[0], orders);
    assert.deepEqual([err.i, err.err], [index, reason]);
  }
});

test('午间线路限流使晚峰余电不足，两个时段分别按当地实时价计费', () => {
  const result = run(days[1], schedule([12, -30, 295], [18, 27, 725]));
  const noon = result.rows[4], peak = result.rows[6];
  assert.deepEqual([noon.win, noon.act, noon.rt], [-30, -20, 10 * 356]);
  assert.deepEqual([peak.win, peak.act, peak.rt], [27, 18, -9 * 697]);
  assert.equal(result.actual, 0);
});

test('西电东送通道阻塞时增加水电无法降低受端价格，扩容后两地逐步同价', () => {
  const day = days[4];
  const initial = grid(day, 6, 'da');
  assert.deepEqual([initial.flow, initial.westPrice, initial.eastPrice], [9, 0, 900]);
  assert.equal(initial.blocked, true);
  assert.equal(grid(day, 6, 'da', { hydro: 100 }).eastPrice, 900);
  assert.equal(grid(day, 6, 'da', { cap: 30 }).eastPrice, 648);
  const expanded = grid(day, 6, 'da', { cap: 60 });
  assert.equal(expanded.blocked, false);
  assert.equal(expanded.spread, 0);
  assert.deepEqual(grid(day, 6, 'da'), initial);
});

test('预测平均误差下降仍可能错判峰谷，按相同日前价复算两套排程', () => {
  const day = { f: [100, 900], da: [150, 300], rt: [100, 900] };
  const orders = [null, null];
  const report = assess(day, [240, 200], orders, run(day, orders));
  assert.deepEqual([report.mae, report.baseMae], [95, 325]);
  const ref = report.reference;
  assert.deepEqual(ref.actions, [0, 0]);
  assert.deepEqual(ref.baseActions, [-30, 27]);
  assert.deepEqual(ref.optimalActions, [-30, 27]);
  assert.equal(ref.optimal, 27 * (300 - 20) - 30 * 150);
  assert.deepEqual([ref.realized, ref.gap, ref.gain], [0, 3060, -3060]);
});

test('固定种子可重放同一交易日，日前与实时价格序列保持稳定', () => {
  const day = randomDay(20261212);
  assert.deepEqual(day, randomDay(20261212));
  assert.deepEqual(day.da, [162, 84, 278, 155, 0, 220, 780, 456]);
  assert.deepEqual(day.rt, [220, 39, 291, 129, 78, 396, 708, 468]);
});

test('全部固定关卡及 64 个随机交易日的逐段库存和全日收支均可核对', () => {
  const orders = schedule([3, -30, 190], [9, 27, 430], [12, -30, 180], [18, 27, 600]);
  const sample = Array.from({ length: 64 }, (_, i) => randomDay(i + 1));
  for (const day of [...days, ...sample]) {
    const result = run(day, orders);
    const label = day.name + ' ' + (day.seed ?? '');
    for (const row of result.rows) {
      assert.ok(row.soc >= 0 && row.soc <= CAP, label);
      assert.ok(row.actual >= 0 && row.actual <= CAP, label);
    }
    const { long, dayDiff, rt, wear, fee, net } = result;
    assert.equal(round(long + dayDiff + rt - wear - fee), net, label);
    const b = assess(day, day.f, orders, result).planBridge;
    assert.equal(b.plan, plan(day, orders).net, label);
    assert.equal(round(b.plan + b.price + b.fill + b.execution + b.wear + b.backup), net, label);
  }
});
