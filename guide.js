'use strict';

// 轻松模式只整理界面。申报、容量校验、出清和结算沿用交易台的实现。
const DayGuide = (() => {
  const expanded = new WeakMap();
  const slot = i => btn('slot', times[i], 'dg-time', 'data-id="' + i + '"');

  // 申报前只读玩家看到的电价曲线、情报和计划，不使用出清或实时数据。
  function coachPlan() {
    if (tab !== 'price') return;
    const p = myCurve();
    const tip = document.querySelector('#game .coach p');
    if (m.err) {
      tip.innerHTML = slot(m.err.i) + ' ' + m.err.err + '。点时间，调整这笔计划的电量。';
      return;
    }
    if (!m.count) {
      if (s.l === 1 && s.i === 1) {
        tip.textContent = '凌晨风电稳定。选择这个时段充电，可以避开中午光伏减少的风险。';
      } else if (s.l === 1 && s.i === 4) {
        tip.innerHTML = '云层可能让午间电价高于预期。可以按原计划试一笔，也可以选风电稳定的 ' + slot(1) + ' 充电。';
      } else if (s.l === 8 && s.i === 1) {
        tip.innerHTML = '今天有两次高峰。先在凌晨充电，试着选 ' + slot(3) + ' 卖出，再考虑中午充第二次。';
      } else {
        const low = p.indexOf(Math.min(...p.slice(0, -1)));
        const reminder = contractCount() ? '合约已签，电池仍需买电才能放电。' : '';
        tip.innerHTML = reminder + (s.i === low
          ? '先在低价时段充电。选好「充电买入」，点「加入计划」就能用预填的电量和报价。'
          : '试试选 ' + slot(low) + ' 充电，预测价为 ' + n(p[low]) + ' 元/兆瓦时。');
      }
      return;
    }
    if (m.soc >= .1) {
      const last = s.orders.reduce((at, o, i) => o ? i : at, -1);
      if (last === 7) {
        tip.textContent = '日终余电没有收益。可以减少买入量，或把部分电量安排在更早的时段卖出。';
        return;
      }
      const later = p.slice(last + 1);
      const peak = last + 1 + later.indexOf(Math.max(...later));
      const suggest = s.l === 8 && last === 1 && !s.forecast ? 3 : peak;
      const why = m.buy === 30 && m.sell === 0
        ? '买入 30 兆瓦时，扣除充电损耗后最多能卖出 27 兆瓦时。'
        : '计划还剩 ' + n(m.soc) + ' 兆瓦时。';
      tip.innerHTML = why + (s.i === suggest
        ? '现在选「放电卖出」，点「加入计划」。'
        : '试试在 ' + slot(suggest) + ' 放电卖出。');
    } else {
      tip.innerHTML = s.l === 8 && s.orders[3]?.q > 0 && !s.orders[4]
        ? '第一轮已配对。可以选 ' + slot(4) + ' 再充一次，也可以直接提交。'
        : '买卖已配对。点「提交日前申报」，看看市场愿意按什么价格成交。';
    }
  }

  function simplifyTicket(keepOpen = false) {
    const panel = $('ticket');
    const fields = panel.querySelectorAll(':scope > .field');
    if (!fields.length) return;
    const buy = draft.dir < 0;
    const manual = document.createElement('details');
    manual.className = 'dg-manual';
    manual.innerHTML = '<summary>手动调整电量和报价</summary>';
    fields[0].before(manual);
    manual.append(...fields);
    const preview = document.createElement('div');
    preview.className = 'dg-preview';
    manual.before(preview);
    function sync() {
      preview.hidden = manual.open;
      if (manual.open) return;
      const priceLabel = buy ? '最高买价' : '最低卖价';
      const color = buy ? 'teal' : 'gold';
      const quote = Number.isFinite(draft.bid) ? n(draft.bid) : '待填写';
      const qty = Number.isFinite(draft.q) ? n(draft.q) : '待填写';
      preview.innerHTML =
        row('本段预测价', n(userPx(s.i)) + ' 元/兆瓦时') +
        row(buy ? '计划买入' : '计划卖出', qty + ' 兆瓦时', color) +
        row(priceLabel + ' ' + btn('limits', '?', 'help', 'aria-label="查看限价说明"'), quote + ' 元/兆瓦时', color) +
        '<p class="note">' + (buy ? '市场价低于或等于买价才有机会买到。' : '市场价高于或等于卖价才有机会卖出。') + '</p>';
    }
    manual.open = keepOpen || ($('add').disabled && draft.limit > 0);
    sync();
    manual.addEventListener('toggle', () => {
      if (!manual.isConnected) return;
      sync();
      chart();
    });
  }

  function simplifyJournal() {
    const r = result.rows[s.i];
    const ready = canSeeReal(s.i);
    const tip = document.querySelector('#game .coach p');
    if (s.phase === 1 && r.q && r.win === r.q && !r.cq) {
      tip.textContent = '你的限价为 ' + n(r.bid) + ' 元/兆瓦时，实际按日前价 ' + n(r.price) + ' 元/兆瓦时成交。进入实时运行，看看电站能否按计划执行。';
    } else if (s.phase === 2 && s.progress === 7) {
      tip.textContent = '全天运行结束。点「查看结算单」，核对买电支出、卖电收入和设备费用。';
    } else if (s.phase === 3) {
      const missed = result.rows.find(x => x.q && !x.pass);
      const changed = result.rows.find(x => x.delta);
      if (missed) {
        tip.innerHTML = slot(missed.i) + ' ' + missed.why + '。重玩时试着' + (missed.q < 0 ? '提高最高买价或换个时段买电。' : '降低最低卖价。');
      } else if (changed) {
        tip.innerHTML = slot(changed.i) + ' ' + changed.event + '。' + '实际量与中标量相差 ' + n(Math.abs(changed.delta)) + ' 兆瓦时，点时间核对这笔电费。';
      } else if (!contractCount()) {
        tip.textContent = '今天实际电量与中标电量相同。偏差电量为 0 兆瓦时，所以即使实时价有变化，实时偏差电费也为 0 元。';
      }
    }
    // 无合约时，逐笔卡只展示实际用到的费用。完整三项公式保留在下方。
    if (!r.cq) {
      const ledger = $('ticket').querySelector(':scope > div > .line')?.parentElement;
      if (ledger) {
        ledger.innerHTML = row('日前电费', money(r.da), cls(r.da)) + (ready
          ? row('实时偏差电费', money(r.rt), cls(r.rt)) + row('放电磨损', money(-r.cost)) +
            '<div class="line">' + row('本段净收益', money(r.cash), cls(r.cash)) + '</div>'
          : '');
        if (!ready) $('ticket').querySelector('.note').textContent =
          r.win ? pm(r.win) + ' 兆瓦时 × ' + n(r.price) + ' 元/兆瓦时 ＝ ' + n(r.da) + ' 元。' : '本段中标电量为 0 兆瓦时，日前电费为 0 元。';
      }
    }
  }

  function foldMath() {
    const math = document.querySelector('#extended > .statement');
    if (!math) return;
    const box = document.createElement('details');
    const gameDay = s;
    box.className = 'dg-math';
    box.innerHTML = '<summary>' + period(s.i) + '　查看分项公式与计算过程</summary>';
    math.before(box);
    box.append(math);
    box.open = !!expanded.get(gameDay);
    box.addEventListener('toggle', () => {
      if (box.isConnected) expanded.set(gameDay, box.open);
    });
  }

  function draw() {
    if (s.phase === 0) {
      simplifyTicket();
      coachPlan();
    } else {
      simplifyJournal();
      foldMath();
    }
  }

  function action(name) {
    if (!document.body.classList.contains('easyDay')) return false;
    if (name === 'report' || name === 'forecastRead') queueMicrotask(foldMath);
    if (s.phase !== 0 || (name !== 'buy' && name !== 'sell')) return false;
    const dir = name === 'buy' ? -1 : 1;
    if (draft.dir !== dir) {
      const open = $('ticket').querySelector('.dg-manual')?.open;
      initDraft(dir);
      ticket();
      simplifyTicket(open);
      chart();
    }
    return true;
  }

  return {render:draw, action};
})();
