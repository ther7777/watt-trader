'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const Lessons = require('../lessons.js');
const { list, offers, clear } = Lessons;
const unit = (r, id) => r.units.find(u => u.id === id);
const gas = r => unit(r, 'gas').win;

test('前六关的初始边际机组、价格和各电源实际出力与情报一致', () => {
  // 按顺序记录光伏、西部来电、煤电、燃气的供电功率，单位为兆瓦。
  const profiles = [
    [40, 0, 25, 0], [40, 0, 40, 5], [28, 0, 40, 6],
    [40, 0, 20, 15], [40, 0, 30, 8], [40, 6, 40, 4]
  ];
  profiles.forEach((expected, i) => {
    const before = clear(i, list[i].base);
    assert.deepEqual([before.price, before.marginal], [400, '煤电'], list[i].name);
    const r = clear(i);
    const supply = ['solar', 'import', 'coal', 'gas'].map(id => unit(r, id)?.win ?? 0);
    assert.deepEqual(supply, expected, list[i].name);
    assert.equal(r.demand, supply.reduce((a, b) => a + b, 0));
    assert.deepEqual([r.price, r.marginal], i === 0 ? [400, '煤电'] : [780, '燃气']);
  });
});

test('轻松模式前六关各有一个正确选项，临界答案再差一兆瓦就必须调用燃气', () => {
  const answers = [85, 80, 34, 30, 16, 10];
  answers.forEach((answer, i) => {
    const l = list[i];
    const correct = l.steps.filter(x => l.check(x, clear(i, x)));
    assert.deepEqual(correct, [answer], l.name);
    if (i === 0 || i === 3) {
      assert.equal(gas(clear(i, answer)), 5, l.name);
    } else {
      assert.equal(gas(clear(i, answer)), 0, l.name);
      const justShort = answer + (l.key === 'demand' ? 1 : -1);
      assert.equal(gas(clear(i, justShort)), 1, l.name);
    }
  });
});

test('爬坡给煤电设置增发上限，通道受阻后煤电与燃气共同填补缺口', () => {
  for (const ramp of [0, 8, 16, 25]) {
    const coal = unit(clear(4, ramp), 'coal');
    assert.equal(coal.cap, Math.min(40, 22 + ramp));
    assert.equal(coal.win, Math.min(38, coal.cap));
  }
  const original = clear(5, 16);
  const limited = clear(5, 6);
  assert.equal(unit(original, 'import').win - unit(limited, 'import').win, 10);
  assert.equal(unit(limited, 'coal').win - unit(original, 'coal').win, 6);
  assert.equal(gas(limited) - gas(original), 4);
});

test('储能入场的三种申报分别产生全额成交、部分成交并定价、落选三种结果', () => {
  const outcomes = offers.map(order => clear(6, undefined, order));
  assert.deepEqual(outcomes.map(r => [r.win, gas(r), r.price, r.marginal]), [
    [3, 2, 780, '燃气'], [5, 0, 600, '储能'], [0, 5, 780, '燃气']
  ]);
  const winners = offers.filter((_, i) => outcomes[i].marginal === '储能');
  assert.deepEqual(winners, [{ quantity: 9, bid: 600 }]);
});

test('挑战模式根据实际需求重新出清，七关均可通过整数申报达标', () => {
  // 每行依次是实际需求、申报功率、最低卖价、中标功率、统一电价和扣磨损后净额。
  const examples = [
    [68, 9, 300, 9, 400, 10260],
    [87, 7, 700, 7, 700, 14280],
    [72, 9, 300, 9, 400, 10260],
    [72, 9, 600, 9, 780, 20520],
    [80, 9, 600, 9, 780, 20520],
    [92, 6, 700, 6, 700, 12240],
    [85, 5, 750, 5, 750, 10950]
  ];
  assert.equal(list.length, examples.length);
  examples.forEach(([demand, quantity, bid, win, price, net], i) => {
    const r = clear(i, undefined, { quantity, bid }, true);
    assert.deepEqual([r.demand, r.win, r.price, r.net], [demand, win, price, net], list[i].name);
    assert.equal(r.gross, win * 3 * price);
    assert.equal(r.wear, win * 3 * 20);
    assert.equal(r.net, r.gross - r.wear);
    assert.ok(r.net >= list[i].target, list[i].name);
    assert.equal(clear(i).demand, list[i].demand);
  });
});

test('第 11 关同报 600 元，多报 1 兆瓦挤出燃气，扣磨损净额减少 1,500 元', () => {
  const submit = quantity => clear(1, undefined, { quantity, bid: 600 }, true);
  const a = submit(6), b = submit(7);
  assert.deepEqual([a.demand, b.demand], [87, 87]);
  assert.deepEqual([a.marginal, a.price, gas(a), a.sold, a.net], ['燃气', 780, 1, 18, 13680]);
  assert.deepEqual([b.marginal, b.price, gas(b), b.sold, b.net], ['储能', 600, 0, 21, 12180]);
  assert.equal(a.net - b.net, 1500);
  assert.equal(a.sold * (a.price - b.price) - (b.sold - a.sold) * (b.price - 20), a.net - b.net);
});

test('逐关遍历全部 63,063 种整数报价与报量组合，各有达标和未达标的策略', () => {
  for (const [i, lesson] of list.entries()) {
    let successes = 0, failures = 0;
    for (let quantity = 1; quantity <= 9; quantity++) {
      for (let bid = 0; bid <= 1000; bid++) {
        const r = clear(i, undefined, { quantity, bid }, true);
        assert.ok(r.win >= 0 && r.win <= quantity);
        assert.ok(r.win === 0 || r.price >= bid);
        assert.equal(r.net, Math.round((r.gross - r.wear) * 100) / 100);
        if (r.net >= lesson.target) successes++;
        else failures++;
      }
    }
    assert.ok(successes > 0 && failures > 0, lesson.name);
  }
});
