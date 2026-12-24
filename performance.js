"use strict";
const drawPerformance = (() => {
  const $=id=>document.getElementById(id), plot=$("plot"), slider=$("scrub"), tip=$("hoverCard");
  const money=n=>(n<0?"−":n>0?"+":"")+"$"+(Math.abs(n)/100).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
  const axis=n=>(n<0?"−":"")+"$"+(Math.abs(n)/100).toLocaleString("en-US",{notation:"compact",maximumFractionDigits:2});
  const date=(d,full=false)=>new Date(d+"T12:00Z").toLocaleDateString("th-TH",{day:"numeric",month:"short",year:full?"numeric":undefined,timeZone:"UTC"});
  let range=30, source, points=[], width=0, pos, y, gap;
  function value(id,n) {
    $(id).textContent=n==null?"—":money(n);
    $(id).className=n>0?"green":n<0?"red":"";
  }
  function update(days,today,plan) {
    source=[days,today,plan];
    const start=Date.parse(today)-(range-1)*86400000;
    let total=0, wins=0, count=0, skipped=0, best=null;
    points=[];
    for(const key of Object.keys(days).sort()) {
      const d=days[key];
      if(!d.trades.length || key>today || (range && Date.parse(key)<start)) continue;
      const s=RiskPlan.summarize(d);
      if(s.missing){skipped++;continue;}
      count+=d.trades.length; wins+=s.win; total+=s.net;
      best=best===null?s.net:Math.max(best,s.net);
      points.push({key,total,net:s.net,name:RiskPlan.label(d.plan)});
    }
    value("curveNet",count?total:null);
    value("curveBest",best);
    $("curveRate").textContent=count?Number((wins/count*100).toFixed(1))+"%":"—";
    $("curveCount").textContent=count.toLocaleString("en-US");
    $("chartLegend").hidden=plot.hidden=!count;
    $("noData").hidden=!!count;
    $("curveFoot").textContent=(skipped?"ไม่รวม "+skipped+" วันที่ยังระบุยอดไม่ครบ · ":"")+
      "รวมทุกแผนต่อพอร์ต · เริ่มสะสมจาก $0 ในช่วงที่เลือก"+(count?" · แสดงเฉพาะวันที่มีรายการ":"");
    if(!count) {
      $("noDataText").textContent="ยังไม่มีผลเทรดครบในช่วงนี้ · ตัวอย่างจากแผน "+RiskPlan.label(plan);
      const tp=RiskPlan.takeProfit(plan), max=Math.max(plan.risk,tp);
      $("guideBars").innerHTML=[["SL",plan.risk,"red"],["TP",tp,"green"]].map(([label,n,c])=>
        '<div class="'+c+'"><b>'+label+'</b><div><i style="width:'+n/max*100+'%"></i></div><strong>'+axis(n*100)+'</strong></div>').join("");
      return;
    }
    paint();
  }
  function paint() {
    if(!points.length || !plot.clientWidth)return;
    width=plot.clientWidth;
    const left=width<460?54:76, right=width-14, top=16, bottom=171, base=232;
    let min=0,max=0,peak=1;
    for(const p of points){min=Math.min(min,p.total);max=Math.max(max,p.total);peak=Math.max(peak,Math.abs(p.net));}
    if(max===min){max=100;min=-100;}
    gap=(right-left)/points.length;
    pos=i=>left+gap*(i+1);
    y=n=>top+(max-n)/(max-min)*(bottom-top);
    const zero=y(0), last=points.at(-1), color=last.total<0?"#ff7488":"#50e2bf";
    $("chartLegend").style.setProperty("--series",color);
    let svg='<defs><linearGradient id="wash" x1="0" y1="0" x2="0" y2="1"><stop stop-color="'+color+'" stop-opacity=".25"/><stop offset="1" stop-color="'+color+'" stop-opacity=".01"/></linearGradient></defs>';
    for(let i=0;i<=4;i++){
      const n=max-(max-min)*i/4,h=y(n);
      svg+='<path stroke="#30323f" stroke-dasharray="3 5" d="M'+left+' '+h+'H'+right+'"/><text x="'+(left-9)+'" y="'+(h+4)+'" text-anchor="end">'+axis(n)+'</text>';
    }
    const line="M"+left+" "+zero+points.map((p,i)=>"L"+pos(i)+" "+y(p.total)).join("");
    svg+='<path d="'+line+'V'+bottom+'H'+left+'Z" fill="url(#wash)"/><path d="M'+left+' '+zero+'H'+right+'M'+left+' '+base+'H'+right+'" stroke="#81859b" opacity=".55"/><path d="'+line+'" fill="none" stroke="'+color+'" stroke-width="2.6" stroke-linejoin="round"/>';
    const bw=Math.min(22,gap*.55), step=Math.max(1,Math.ceil(67/gap));
    points.forEach((p,i)=>{
      const x=pos(i), h=Math.max(1,Math.abs(p.net)/peak*38);
      svg+='<rect rx="'+Math.min(3,bw/3,h/2)+'" x="'+(x-bw/2)+'" y="'+(p.net>=0?base-h:base)+'" width="'+bw+'" height="'+h+'" fill="'+(p.net<0?"#ff7286":p.net>0?"#4ed5b5":"#868a9f")+'"/>';
      if((points.length-1-i)%step===0) svg+='<text x="'+x+'" y="292" text-anchor="'+(i===points.length-1?"end":"middle")+'">'+date(p.key)+'</text>';
    });
    svg+='<text x="'+(left-9)+'" y="236" text-anchor="end">รายวัน</text><circle cx="'+right+'" cy="'+y(last.total)+'" r="8" fill="'+color+'" opacity=".2"/><circle cx="'+right+'" cy="'+y(last.total)+'" r="4" fill="'+color+'"/><g id="cursor" visibility="hidden"><path d="M0 6V273" stroke="#bda6ff" stroke-dasharray="4 4"/><circle id="cursorDot" r="5" fill="#ba9eff" stroke="#fff" stroke-width="2"/></g>';
    $("curve").innerHTML=svg;
    slider.max=points.length-1;
    slider.value=slider.max;
    slider.style.left=left+"px";slider.style.width=(right-left)+"px";
    tip.hidden=true;
    slider.setAttribute("aria-valuetext",date(last.key,true)+" "+money(last.total));
  }
  function inspect(i) {
    if(!points.length)return;
    i=Math.min(points.length-1,Math.max(0,i));
    const p=points[i],x=pos(i);
    slider.value=i;
    $("cursor").setAttribute("visibility","visible");
    $("cursor").setAttribute("transform","translate("+x+" 0)");
    $("cursorDot").setAttribute("cy",y(p.total));
    tip.textContent=date(p.key,true)+" · "+p.name+"\nรายวัน   "+money(p.net)+"\nสะสม   "+money(p.total);
    slider.setAttribute("aria-valuetext",tip.textContent);
    tip.hidden=false;
    tip.style.left=Math.max(0,Math.min(width-tip.offsetWidth,x>width/2?x-tip.offsetWidth-12:x+12))+"px";
  }
  slider.oninput=()=>inspect(+slider.value);
  plot.onpointermove=plot.onpointerdown=e=>inspect(Math.round((e.clientX-plot.getBoundingClientRect().left-pos(0))/gap));
  plot.onpointerleave=slider.onblur=e=>{
    if(e.pointerType==="touch")return;
    tip.hidden=true;
    $("cursor")?.setAttribute("visibility","hidden");
  };
  for(const btn of $("ranges").children)btn.onclick=()=>{
    range=+btn.value;
    for(const other of $("ranges").children)other.setAttribute("aria-pressed",other===btn);
    if(source)update(...source);
  };
  new ResizeObserver(()=>{if(width!==plot.clientWidth)paint();}).observe(plot);
  return update;
})();
