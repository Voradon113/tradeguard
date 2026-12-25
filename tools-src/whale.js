import {resolveConfig} from "./vendor/whale-options/packages/core/src/config.ts";
import {computeScore} from "./vendor/whale-options/packages/core/src/score/score.ts";
const cfg=resolveConfig().score;
export function score(event) {
  return computeScore(cfg,{
    kind:event.kind,side:event.side,dte:event.dte,otmPct:event.otm/100,
    premium:event.premium,dayVolume:event.volume,avgDailyVolume:event.average||null,
    oi:event.oi||null,coverageDays:event.days,premiumPercentile:event.percentile/100,
    premiumSamples:event.samples,repetitionContract:event.repeats,repetitionUnderlying:0,
    throughQuote:event.through,iso:event.iso
  });
}
