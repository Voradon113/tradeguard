import {parseStatementCsv,positionsFromTrades} from "@luxalgo/broker-sdk/csv";
import {computeTradeStats} from "@luxalgo/broker-sdk/stats";

// Split reversals into a close and a fresh open so the SDK matches short lots as well.
function withPositionSides(trades) {
  const balance=new Map(),result=[];
  for (const fill of trades) {
    const open=balance.get(fill.symbol)||0, change=fill.side==="buy"?fill.quantity:-fill.quantity;
    const close=open*change<0?Math.min(Math.abs(open),fill.quantity):0;
    if(close) result.push({...fill,positionSide:open>0?"long":"short",quantity:close});
    if(fill.quantity>close) result.push({...fill,positionSide:change>0?"long":"short",quantity:fill.quantity-close});
    balance.set(fill.symbol,open+change);
  }
  return result;
}
export function loadStatement(text) {
  if(/^\s*\{/.test(text)){
    const input=JSON.parse(text);
    if(!Array.isArray(input.accounts)||input.accounts.length>100)throw Error("รูปแบบไฟล์บัญชีไม่ถูกต้อง");
    return input.accounts.map((a,i)=>({name:"พอร์ต "+(i+1),trades:a.trades,skippedRows:0}));
  }
  const parsed=parseStatementCsv(text);
  return [{name:"CSV",trades:parsed.trades,skippedRows:parsed.skippedRows}];
}
export function report(account, multiplier) {
  const {trades,skippedRows}=account;
  if(!Array.isArray(trades)||!trades.length) throw Error("ไม่พบรายการซื้อขาย ตรวจหัวตารางตามตัวอย่าง CSV");
  if(trades.length>25000)throw Error("เลือกไฟล์ไม่เกิน 25,000 รายการ");
  for(const f of trades){
    if(typeof f.symbol!=="string" || !/^[A-Z0-9.:_/@!+-]{1,60}$/.test(f.symbol) ||
      !["buy","sell"].includes(f.side)||![f.quantity,f.price].every(v=>Number.isFinite(v)&&v>0&&v<1e12) ||
      (f.executedAt!=null&&!Number.isFinite(Date.parse(f.executedAt))) ||
      (f.fee!=null&&!(Number.isFinite(f.fee)&&f.fee>=0)))throw Error("พบรายการที่อ่านไม่ได้ โปรดตรวจข้อมูลในไฟล์");
  }
  const symbols=[...new Set(trades.map(t=>t.symbol))];
  if(symbols.length>200)throw Error("กรองเหลือไม่เกิน 200 สัญลักษณ์");
  const dated=trades.every(t=>!!t.executedAt);
  const sorted=dated?trades.map(t=>({...t,executedAt:new Date(t.executedAt).toISOString()})).sort((a,b)=>a.executedAt.localeCompare(b.executedAt)):
    trades.map(t=>({...t,executedAt:undefined}));
  const stats=computeTradeStats(withPositionSides(sorted));
  const open=positionsFromTrades(sorted);
  return {count:trades.length,closed:stats.closedTrades,win:stats.winRate,
    gross:stats.realizedPnl*multiplier,open,dated,skippedRows,symbols,rows:sorted.slice(-50).reverse()};
}
