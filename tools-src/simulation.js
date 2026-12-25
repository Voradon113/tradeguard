import {simulateStep, Rng, pathSeed, resolveMaxLoss, ParametricSource, wilson95, quantileSorted} from "@luxalgo/prop-firm-sim-core";

// Personal limits end the session only. The separate drawdown rule can fail the evaluation.
export function simulatePlan(p, paths=10000) {
  const {size,dd,risk,rr,win,days,target,trades,limit,goal,stop,mode,consistency}=p;
  if(![size,dd,risk,rr,days,target,trades,limit,goal].every(n=>Number.isFinite(n)&&n>0)
    || !(win>=0&&win<=100) || dd>=size || risk>limit || risk>dd || trades>25 || days>260 ||
    !(consistency>=0&&consistency<=100)) throw Error("Invalid plan");
  const max=resolveMaxLoss({amount:dd,mode:mode==="fixed"?"static-initial":"trailing-realized-eod",
    locksAtInitial:mode==="locked",lockOffsetAmount:0},size);
  const step={targetBalance:size+target,minTradingDays:1,maxDays:days,
    consistencyFraction:consistency?consistency/100:null,rules:{max,daily:null}};
  const profile=new ParametricSource({kind:"parametric",winRate:win/100,avgWinR:rr,
    avgLossR:1,winStdR:0,lossStdR:0,tradesPerDay:trades,tradesPerDayModel:"fixed"});
  const daily=[];
  let index=0;
  const source={
    nextDayTradeCount(rng){
      daily.length=0;
      index=0;
      let pnl=0;
      for(let i=0;i<trades;i++){
        if(pnl-risk < -limit-1e-7 || pnl>=goal-1e-7)break;
        const r=profile.nextTradeR(rng);
        daily.push(r);
        pnl+=risk*r;
        if(r<0&&stop)break;
      }
      return daily.length;
    },
    nextTradeR(){return daily[index++];}
  };
  const passDays=[],passed=Array(days+1).fill(0),failed=Array(days+1).fill(0);
  let fail=0;
  for(let i=0;i<paths;i++){
    const result=simulateStep(step,source,{mode:"fixed-amount",value:risk},new Rng(pathSeed(7219,i)),size,days,{peak:size,maxDrawdown:0});
    if(result.passed){passDays.push(result.daysUsed);passed[result.daysUsed]++;}
    else if(result.failReason==="max-loss"){fail++;failed[result.daysUsed]++;}
  }
  for(let i=1;i<=days;i++){passed[i]+=passed[i-1];failed[i]+=failed[i-1];}
  const pass=passDays.length;
  return {paths,pass,fail,open:paths-pass-fail,passed,failed,range:wilson95(pass,paths),
    median:pass?quantileSorted(passDays.sort((a,b)=>a-b),.5):null};
}
if(typeof self!=="undefined")self.onmessage=({data})=>{
  try{self.postMessage(simulatePlan(data))}catch{self.postMessage({error:true})}
};
