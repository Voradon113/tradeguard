"use strict";

const RiskPlan = (() => {
  const defaults = {dd:4000, limit:400, risk:200, rr:2, goal:1200, trades:3, contracts:5, accounts:5};
  const keys = Object.keys(defaults);
  const sizes = [25,50,100,150];
  const sizeOf = plan => sizes.includes(plan.sizeK) ? plan.sizeK : 100;
  function preset(sizeK, accounts=defaults.accounts) {
    if (!sizes.includes(sizeK)) throw new RangeError("Invalid portfolio size");
    const ratio = sizeK / 100;
    return {...defaults,sizeK,accounts,dd:defaults.dd*ratio,limit:defaults.limit*ratio,
      risk:defaults.risk*ratio,goal:defaults.goal*ratio,contracts:Math.floor(defaults.contracts*ratio)};
  }
  const cents = dollars => Math.round(dollars * 100);
  const takeProfit = p => Math.ceil(cents(p.risk) * cents(p.rr) / 100) / 100;

  function validate(plan) {
    for (const field of keys) {
      const v = plan[field];
      const whole = ["trades","contracts","accounts"].includes(field);
      if (!Number.isFinite(v) || v <= 0 || v > 99999999 || (whole ? !Number.isInteger(v) : cents(v) / 100 !== v)) {
        return [field, whole ? "กรอกจำนวนเต็มบวก" : "กรอกค่ามากกว่า 0 และทศนิยมไม่เกิน 2 ตำแหน่ง"];
      }
    }
    if (plan.limit >= plan.dd) return ["limit", "เพดานขาดทุนต่อวันต้องต่ำกว่า DD ของพอร์ต"];
    if (plan.risk > plan.limit) return ["risk", "SL ต่อไม้ต้องไม่เกินเพดานขาดทุนต่อวัน"];
    if (plan.rr < 2) return ["rr", "ตั้งเป้าอย่างน้อย 1:2 โดยใส่ค่า 2 ขึ้นไป"];
    if (takeProfit(plan) > 99999999) return ["rr", "เป้า TP สูงเกินช่วงที่รองรับ"];
    return null;
  }

  // Session labels use the closing date. Use Chicago wall time, including DST.
  const central = new Intl.DateTimeFormat("en-US", {
    timeZone:"America/Chicago", year:"numeric", month:"2-digit", day:"2-digit",
    hour:"2-digit", minute:"2-digit", hourCycle:"h23"
  });
  const day = 86400000;
  function wallTime(date) {
    const part = Object.fromEntries(central.formatToParts(date).map(p => [p.type, Number(p.value)]));
    return Date.UTC(part.year,part.month-1,part.day,part.hour,part.minute);
  }
  function session(date = new Date()) {
    const local = wallTime(date);
    const start = Math.floor((local - 17 * 3600000) / day) * day;
    const weekday = new Date(start).getUTCDay();
    const tradingDate = start + (weekday === 6 ? -1 : weekday === 5 ? 0 : 1) * day;
    const nextLocal = tradingDate + (new Date(tradingDate).getUTCDay() === 5 ? 2*day : 0) + 17*3600000;
    const nextGuess = nextLocal + 6*3600000;
    return {
      key: new Date(tradingDate).toISOString().slice(0,10),
      next: new Date(nextGuess + nextLocal - wallTime(nextGuess))
    };
  }

  function summarize(entry) {
    const total = {win:0, flat:0, loss:0, net:0, missing:false};
    for (const t of entry.trades) {
      total[t.kind]++;
      if (t.value === null) total.missing = true;
      else total.net += t.value;
    }
    return total;
  }
  function phase(entry) {
    const s = summarize(entry);
    if (s.loss) return "lost";
    if (s.net >= cents(entry.plan.goal) || entry.trades.length >= entry.plan.trades) return "done";
    return entry.checks.every(Boolean) ? "ready" : "waiting";
  }
  function newDay(plan = defaults) {
    return {plan:{...plan}, checks:Array(5).fill(false), trades:[], platformLock:false};
  }
  return {sizes, sizeOf, preset, keys, cents, takeProfit, validate, session, summarize, phase, newDay};
})();
