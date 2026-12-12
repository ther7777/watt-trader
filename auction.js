'use strict';

// 第二章只观察一个三小时时段。储能已备好电量，按中标功率持续放电。
// 西部来电视为受输电上限约束的一档供给。此处仅计算受端的统一电价。
const Auction = (() => {
  const HOURS = 3, STOCK = 27, WEAR = 20;
  const cents = x => Math.round(x * 100);

  function clear(options = {}) {
    if (!options || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError('请提供本时段的供需与申报参数。');
    }
    const { demand = 85, solar = 40, coal = 40, gas = 20, link = 0,
      quantity = 0, bid = 600 } = options;
    for (const [name, value] of [['用电需求', demand], ['光伏出力', solar],
      ['煤电出力', coal], ['燃气出力', gas], ['输电上限', link]]) {
      if (!Number.isFinite(value) || value < 0) {
        throw new RangeError(name + '须为非负数。');
      }
    }
    if (!Number.isInteger(quantity) || quantity < 0 || quantity * HOURS > STOCK) {
      throw new RangeError('储能申报功率须为 0 至 9 之间的整数，单位为兆瓦。');
    }
    if (!Number.isFinite(bid) || bid < 0 || bid > 1000) {
      throw new RangeError('储能最低卖价须在 0 至 1,000 元/兆瓦时之间。');
    }

    const units = [
      ['solar', '光伏', solar, 10],
      ['import', '西部来电', link, 200],
      ['coal', '煤电', coal, 400],
      ['gas', '燃气', gas, 780],
      ['reserve', '应急电源', 100, 1000],
      ['battery', '储能', quantity, bid]
    ].filter(([, , cap]) => cap > 0)
      .map(([id, name, cap, price]) => ({ id, name, cap, price, win: 0, marginal: false }))
      .sort((a, b) => a.price - b.price);

    // 同一报价的电源作为一组。刚好用尽一组时，以这一组的报价定价。
    let remaining = demand, price = 0;
    const tolerance = 8 * Number.EPSILON * demand;
    for (let start = 0; start < units.length && remaining > 0;) {
      let end = start + 1;
      while (end < units.length && units[end].price === units[start].price) end++;
      const group = units.slice(start, end);
      const capacity = group.reduce((s, u) => s + u.cap, 0);
      const take = Math.min(remaining, capacity);
      remaining -= take;
      if (remaining <= tolerance) remaining = 0;
      price = group[0].price;

      // 同价时按申报比例分配，最后一台承接浮点尾差。计费前不对功率取整。
      let allocated = 0;
      for (const u of group) {
        if (take === capacity) u.win = u.cap;
        else if (u === group[group.length - 1]) u.win = take - allocated;
        else u.win = take * u.cap / capacity;
        allocated += u.win;
        u.marginal = remaining === 0;
      }
      start = end;
    }
    if (remaining > 0) throw new RangeError('用电需求超过全部可供功率，含 100 兆瓦应急电源。');

    const marginal = units.filter(u => u.marginal).map(u => u.name).join('、') || '无';
    const win = units.find(u => u.id === 'battery')?.win ?? 0;
    const sold = win * HOURS;
    const grossCents = cents(sold * price), wearCents = cents(sold * WEAR);
    return {
      units: units.filter(u => u.id !== 'reserve' || u.win > 0),
      price, marginal, demand, win, sold, left: STOCK - sold,
      gross: grossCents / 100, wear: wearCents / 100, net: (grossCents - wearCents) / 100
    };
  }
  return { clear };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Auction;
