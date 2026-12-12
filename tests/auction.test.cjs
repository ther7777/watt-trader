'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { clear } = require('../auction.js');

function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} 与 ${expected} 不符`);
}

test('需求从 65 升至 85 兆瓦，最后中标的电源从煤电变为燃气', () => {
  const valley = clear({ demand: 65 });
  assert.deepEqual(valley.units.map(u => [u.id, u.win, u.marginal]), [
    ['solar', 40, false], ['coal', 25, true], ['gas', 0, false]
  ]);
  assert.deepEqual([valley.price, valley.marginal], [400, '煤电']);
  const peak = clear();
  assert.deepEqual(peak.units.map(u => u.win), [40, 40, 5]);
  assert.deepEqual([peak.price, peak.marginal, peak.win, peak.left], [780, '燃气', 0, 27]);
  assert.deepEqual([clear({ demand: 40 }).price, clear({ demand: 80 }).price], [10, 400]);
});

test('同报 600 元，申报 3 兆瓦按燃气价成交，申报 9 兆瓦时储能只中标 5 兆瓦并定价', () => {
  const small = clear({ quantity: 3, bid: 600 });
  assert.deepEqual(small.units.map(u => u.win), [40, 40, 3, 2]);
  assert.deepEqual([small.price, small.marginal, small.win, small.sold, small.left],
    [780, '燃气', 3, 9, 18]);
  assert.deepEqual([small.gross, small.wear, small.net], [7020, 180, 6840]);
  const large = clear({ quantity: 9, bid: 600 });
  assert.deepEqual([large.price, large.marginal, large.win, large.sold, large.left],
    [600, '储能', 5, 15, 12]);
  assert.deepEqual([large.gross, large.wear, large.net], [9000, 300, 8700]);
});

test('按报价排序，低价储能排在煤电之前，高价储能落选', () => {
  const low = clear({ quantity: 9, bid: 300 });
  assert.deepEqual(low.units.map(u => u.id), ['solar', 'battery', 'coal', 'gas']);
  assert.deepEqual([low.price, low.win, low.sold, low.left], [400, 9, 27, 0]);
  const high = clear({ quantity: 9, bid: 850 });
  assert.deepEqual([high.price, high.marginal, high.win, high.net], [780, '燃气', 0, 0]);
});

test('同价电源共享剩余需求，电费和磨损使用原始中标量分别取整到分', () => {
  const r = clear({ quantity: 9, bid: 780 });
  assert.equal(r.marginal, '燃气、储能');
  assert.deepEqual(r.units.filter(u => u.marginal).map(u => u.id), ['gas', 'battery']);
  close(r.win, 5 * 9 / 29);
  close(r.units.find(u => u.id === 'gas').win, 5 * 20 / 29);
  close(r.sold, 15 * 9 / 29);
  assert.deepEqual([r.gross, r.wear, r.net], [3631.03, 93.1, 3537.93]);
});

test('外来电受通道上限约束，扩大上限后可替代燃气，减少煤电或光伏又会推高价格', () => {
  const blocked = clear({ link: 2 });
  assert.equal(blocked.units.find(u => u.id === 'import').win, 2);
  assert.equal(blocked.price, 780);
  assert.equal(clear({ link: 7 }).price, 400);
  assert.equal(clear({ link: 7, coal: 36 }).price, 780);
  assert.equal(clear({ link: 7, solar: 36 }).price, 780);
});

test('处理零需求、零价、出清上限、应急电源和完全售罄的边界', () => {
  const idle = clear({ demand: 0, quantity: 9 });
  assert.deepEqual([idle.marginal, idle.price, idle.win], ['无', 0, 0]);
  const free = clear({ demand: 2, bid: 0, quantity: 7 });
  assert.deepEqual([free.marginal, free.price, free.win, free.net], ['储能', 0, 2, -120]);
  const reserve = clear({ demand: 105 });
  assert.equal(reserve.units.find(u => u.id === 'reserve').win, 5);
  assert.deepEqual([reserve.marginal, reserve.price], ['应急电源', 1000]);
  const full = clear({ demand: 209, bid: 1000, quantity: 9 });
  assert.deepEqual([full.marginal, full.sold], ['应急电源、储能', 27]);
  assert.throws(() => clear({ demand: 210, quantity: 9 }), RangeError);
});

test('拒绝无效输入，重复试算不影响原始场景或以后的出清结果', () => {
  for (const invalid of [{ demand: -1 }, { solar: Infinity }, { coal: NaN }, { gas: -2 },
    { link: '5' }, { quantity: 10 }, { quantity: 0.5 }, { quantity: -1 },
    { bid: -1 }, { bid: 1001 }, { bid: NaN }, { bid: null }]) {
    assert.throws(() => clear(invalid), RangeError);
  }
  assert.throws(() => clear(null), TypeError);
  const frozen = Object.freeze({ quantity: 6, demand: 85 });
  const result = clear(frozen);
  result.units[0].price = 999;
  assert.equal(clear(frozen).units[0].price, 10);
});

test('逐档检查供需平衡、报价优先顺序、边际标志及储能账目', () => {
  for (const demand of [21, 40, 65.5, 80, 85, 95, 115]) {
    for (const bid of [0, 10, 200, 300, 400, 600, 780, 850, 1000]) {
      for (let quantity = 0; quantity <= 9; quantity++) {
        const r = clear({ demand, bid, quantity, link: 3 });
        close(r.units.reduce((sum, u) => sum + u.win, 0), demand);
        for (const u of r.units) {
          assert.ok(u.win >= 0 && u.win <= u.cap);
          if (u.price < r.price) assert.equal(u.win, u.cap);
          if (u.price > r.price) assert.equal(u.win, 0);
          assert.equal(u.marginal, u.price === r.price && u.win > 0);
        }
        close(r.sold + r.left, 27);
        close(r.gross - r.wear, r.net);
      }
    }
  }
});
