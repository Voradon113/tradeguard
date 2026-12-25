import {parsePayload} from "./vendor/trade-relay/src/parsers/index.ts";
import {evaluateRisk} from "./vendor/trade-relay/src/risk.ts";

export function checkSignal(raw,p) {
  const {signal,parser}=parsePayload(raw.trim());
  if(!["buy","sell"].includes(signal.action)||!signal.symbol||signal.sizing?.mode!=="quantity"||
    !Number.isSafeInteger(signal.sizing.value)||signal.sizing.value<=0) throw Error("Unsupported alert");
  if(parser==="text"&&!/^(buy|sell)\s+\d+\s+[A-Za-z0-9:@./!_-]+$/i.test(raw.trim()))throw Error("Unsupported text");
  const intent={symbol:signal.symbol.replace(/^\//,""),side:signal.action,quantity:signal.sizing.value,reduceOnly:false};
  const risk={maxDailyLoss:p.limit,maxOrdersPerDay:p.trades,symbolAllowlist:[p.symbol],
    maxPositionSize:{quantity:p.contracts},dedupeWindowSec:60,cooldownSec:0};
  const now=new Date();
  const verdict=evaluateRisk({intent,risk,now,killSwitchOn:p.stopped,paused:false,currentPosition:p.position,
    ordersToday:p.orders,dayPnl:p.pnl,duplicateSeenAt:p.duplicate?now.toISOString():undefined});
  return {intent,parser,...verdict};
}
