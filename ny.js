"use strict";
// Local schedule only. Keep the Chicago journal rollover in RiskPlan unchanged.
const NyDesk=(()=>{
  const $=id=>document.getElementById(id);
  const ny=new Intl.DateTimeFormat("en-GB",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
  const thai=new Intl.DateTimeFormat("th-TH",{timeZone:"Asia/Bangkok",weekday:"short",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
  const parts=date=>Object.fromEntries(ny.formatToParts(date).map(p=>[p.type,+p.value]));
  function slot(now){
    const a=parts(now);
    for(let i=0;i<=10;i++){
      const d=new Date(Date.UTC(a.year,a.month-1,a.day+i,12));
      const w=d.getUTCDay(),m=d.getUTCMonth()+1,n=d.getUTCDate();
      if(w!==2&&w!==4)continue;
      if((m===1&&n===1)||(m===6&&n===19)||(m===7&&n===4)||(m===11&&w===4&&n>=22&&n<=28)||(m===12&&n===25))continue;
      const offset=12-parts(d).hour;
      const early=(m===7&&n===3)||(m===12&&n===24);
      const start=+d+((9.5+offset)-12)*36e5;
      const end=start+(early?3.5:6.5)*36e5;
      if(+now<end)return {start,end,active:+now>=start,early};
    }
  }
  let mode="MNQ",locked=true,stopped=false,cfd=false,change=()=>{},journalKey="";
  const demo=new URLSearchParams(location.search).get("demo")==="1";
  const pref=()=>demo?sessionStorage:localStorage;
  try{const v=pref().getItem("tg:contract");if(["NQ","MNQ","MGC"].includes(v))mode=v}catch{}
  const mnq=()=>!cfd&&mode!=="MGC";
  const root=()=>cfd?"XAUUSD":mode,peer=()=>mode==="NQ"?"ES":"MES";
  const month=$("nqMonth"), now=parts(new Date());
  for(let i=-1;i<=5;i++){
    const q=Math.floor((now.month-1)/3)+i,y=now.year+Math.floor(q/4),k=(q+4)%4;
    month.add(new Option(["มี.ค.","มิ.ย.","ก.ย.","ธ.ค."][k]+" "+y,"HMUZ"[k]+y));
  }
  const suffix=()=>mnq()?month.value:"";
  const symbol=()=>root()+suffix();
  month.onchange=()=>{
    if(!LondonSweep.switchTo(symbol())){month.value=month.dataset.prev||"";return}
    month.dataset.prev=month.value;stop();change();
  };
  $("nqSize").onclick=()=>{$("sizing").open=true;$("sizing").scrollIntoView({block:"center"});$("entryCalc").focus({preventScroll:true})};
  function clock(){
    const now=new Date(),s=slot(now);
    const on=s.active&&!stopped&&!locked;
    $("nyState").textContent=stopped?"จบวันแล้ว":locked?"รอเปิดบัญชี":on?"อยู่ในช่วงตามแผน":"นอกเวลา · ทบทวนเท่านั้น";
    $("nyState").classList.toggle("green",on);
    $("nyNext").textContent=(s.active?"รอบนี้ ":"รอบถัดไป ")+thai.format(s.start)+" – "+thai.format(s.end)+" น. ไทย";
    $("nyClock").textContent=ny.format(now)+" NY";
    $("nySound").disabled=!on;
    if(!on)$("nySound").checked=false;
    return on;
  }
  function update(plan,done,key){
    stopped=done;
    cfd=RiskPlan.firmOf(plan)==="ftmo";
    $("nyDesk").hidden=cfd;
    $("nyMode").value=mode;
    $("nyWork").hidden=!mnq();
    if(mnq()){
      LondonSweep.switchTo(symbol());
      document.querySelectorAll("[data-nq]").forEach(n=>n.textContent=mode);
      document.querySelectorAll("[data-es]").forEach(n=>n.textContent=peer());
      for(const [id,ticker] of [["nqLink",root()],["esLink",peer()]]){
        const code=ticker+(suffix()||"1!");
        $(id).textContent=code;
        $(id).href="https://www.tradingview.com/chart/?symbol="+encodeURIComponent("CME_MINI:"+code)+"&interval="+$("nyTf").value;
      }
      $("nqSpec").textContent=symbol()+"  ·  "+(mode==="NQ"?"$20 / จุด   ·   $5 / tick":"$2 / จุด   ·   $0.50 / tick");
      $("nqPair").textContent="SMT  "+symbol()+" × "+peer()+suffix()+" · 1 tick = 0.25 จุด · ตรวจเดือนกับ TopstepX";
    }


    $("contractTitle").textContent="Max Contracts (/"+mode+")";
    if(journalKey!==key||done||!mnq()){stop();journalKey=key}
    clock();
  }
  $("nyMode").onchange=()=>{
    if($("marketCharts").childElementCount&&!confirm("สลับตลาดจะล้างกราฟและรูปวาดในแผงกราฟ ดำเนินการต่อไหม?")){$("nyMode").value=mode;return}
    const next=$("nyMode").value;
    if(next!=="MGC"&&!LondonSweep.switchTo(next+month.value)){$("nyMode").value=mode;return}
    stop();mode=next;
    try{pref().setItem("tg:contract",mode)}catch{}
    change();
  };
  setInterval(clock,15000);

  // Compare only the latest bar to a pair of aligned previous extremes.
  function compare(a,b,tf,low){
    const span=tf==="1"?30:16,age=tf==="1"?6:4;
    function read(candles){
      const list=candles.slice(-span-1);
      if(list.length<span+1)return null;
      const points=list.map(c=>low?c.bottom:-c.top);
      const old=Math.max(...points.slice(0,-1));
      const pos=points.slice(0,-1).lastIndexOf(old);
      const height=list.slice(-15,-1).reduce((n,c)=>n+c.bottom-c.top,0)/14;
      const pull=old-Math.min(...list.slice(pos+1,-1).map(c=>low?c.top:-c.bottom));
      if(span-pos<age||pull<height*1.5)return null;
      return {pos,delta:points.at(-1)-old,price:low?old:-old};
    }
    const x=read(a),y=read(b);
    if(!x||!y||Math.abs(x.pos-y.pos)>2)return null;
    const lead=x.delta>=2&&y.delta<=0?root():y.delta>=2&&x.delta<=0?peer():null;
    return lead?{lead,low,x,y}:null;
  }
  // Segment the candle silhouettes in a clean chart crop. No screen data is saved.
  function candles(image){
    const {width:w,height:h,data:d}=image;
    const bg=[0,0,0],sample=[];
    for(let k=0;k<3;k++){
      sample.length=0;
      for(let i=k;i<d.length;i+=4*197)sample.push(d[i]);
      sample.sort((a,b)=>a-b);bg[k]=sample[sample.length>>1];
    }
    const out=[];let run=null;
    for(let x=0;x<=w;x++){
      let top=h,bottom=-1;
      for(let y=0;y<h&&x<w;y++){
        const i=(y*w+x)*4;
        if(Math.max(Math.abs(d[i]-bg[0]),Math.abs(d[i+1]-bg[1]),Math.abs(d[i+2]-bg[2]))>68){
          top=Math.min(top,y);bottom=y;
        }
      }
      if(bottom>=0){
        if(!run)run={left:x,top,bottom};
        run.top=Math.min(run.top,top);run.bottom=Math.max(run.bottom,bottom);
      }else if(run){
        if(run.bottom-run.top<h*.94)out.push({...run,right:x-1,mid:(run.left+x-1)/2});
        run=null;
      }
    }
    return out;
  }
  function clean(a,n,w,h){
    const v=a.slice(-n);
    if(v.length<n||v.some(c=>c.top<1||c.bottom>=h-1||c.left===0||c.right>=w-1))return false;
    const spacing=(v.at(-1).mid-v[0].mid)/(n-1);
    return spacing>=4&&v.every((c,i)=>Math.abs(c.mid-v[0].mid-spacing*i)<Math.max(1.8,spacing*.22));
  }
  const canvas=$("nyFrame"),ctx=canvas.getContext("2d",{willReadFrequently:true});
  const video=document.createElement("video");
  video.muted=true;video.playsInline=true;
  let stream,timer,regions=[],origin,last="",beep,seen=0,candidate="",busy=false;
  const say=s=>$("nySignal").textContent=s;
  function reset(){
    regions=[];origin=null;last=candidate="";seen=0;
    say("ลากกรอบรอบแท่ง "+root()+" ก่อน แล้วลากรอบ "+peer());
  }
  function stop(){
    clearInterval(timer);
    if(stream)stream.getTracks().forEach(t=>t.stop());
    stream=null;video.srcObject=null;canvas.hidden=true;
    canvas.width=1;canvas.height=1;
    $("nyEnd").hidden=$("nyReset").hidden=true;
    $("nyStart").hidden=false;
    $("nySound").checked=false;
    reset();say("ยังไม่แชร์ภาพ · ไม่มีการเชื่อมบัญชีหรือส่งคำสั่ง");
  }
  function point(e){
    const r=canvas.getBoundingClientRect();
    return [Math.max(0,Math.min(canvas.width,Math.round((e.clientX-r.left)*canvas.width/r.width))),Math.max(0,Math.min(canvas.height,Math.round((e.clientY-r.top)*canvas.height/r.height)))];
  }
  canvas.onpointerdown=e=>{if(regions.length<2){canvas.setPointerCapture(e.pointerId);origin=point(e)}};
  canvas.onpointermove=e=>{
    if(!origin)return;
    const [x,y]=point(e);draw();ctx.strokeStyle="#f9bf54";ctx.strokeRect(...origin,x-origin[0],y-origin[1]);
  };
  canvas.onpointercancel=()=>origin=null;
  canvas.onpointerup=e=>{
    if(!origin)return;
    const [x,y]=point(e),[u,v]=origin;origin=null;
    if(Math.abs(u-x)<100||Math.abs(v-y)<70)return say("กรอบเล็กไป ลากใหม่ให้เห็นทั้งยอดกับฐาน");
    regions.push([Math.min(u,x),Math.min(v,y),Math.abs(u-x),Math.abs(v-y)]);
    if(regions.length===1)say("ต่อไปลากกรอบ "+peer()+" ให้จบที่แท่งเดียวกับ "+root());
    draw();
  };
  function draw(){
    if(!stream||video.readyState<2)return;
    if(canvas.width!==video.videoWidth||canvas.height!==video.videoHeight){
      canvas.width=video.videoWidth;canvas.height=video.videoHeight;reset();
    }
    ctx.drawImage(video,0,0);
    const bars=regions.map(r=>candles(ctx.getImageData(...r)));
    ctx.lineWidth=Math.max(2,canvas.width/850);
    ctx.font="bold "+Math.max(16,canvas.width/80)+"px sans-serif";
    regions.forEach((r,i)=>{
      ctx.strokeStyle=ctx.fillStyle=i?"#f5c05b":"#59edc9";ctx.strokeRect(...r);
      ctx.fillText((i?peer():root())+" "+bars[i].length,r[0]+5,r[1]+26);
    });
    if(bars.length!==2)return;
    const tf=$("nyTf").value,n=tf==="1"?31:17;
    if(!bars.every((b,i)=>clean(b,n,regions[i][2],regions[i][3]))){
      say("อ่านแท่งไม่ได้ชัด · ให้มีอย่างน้อย "+n+" แท่ง เว้นขอบรอบแท่ง ปิดเส้นและซูมให้แท่งแยกกัน");
      seen=0;candidate="";return;
    }
    const hits=[compare(...bars,tf,true),compare(...bars,tf,false)].filter(Boolean);
    const signal=hits.map(h=>h.lead+" กวาด "+(h.low?"Low":"High")).join(" / ");
    for(const h of hits)regions.forEach(([x,y,w],i)=>{
      const ref=i?h.y:h.x;
      ctx.strokeStyle=h.low?"#58edc3":"#ff627f";ctx.beginPath();
      ctx.moveTo(x+bars[i].at(ref.pos-n).mid,y+ref.price);ctx.lineTo(x+w,y+ref.price);ctx.stroke();
    });
    seen=candidate===signal?seen+1:1;candidate=signal;
    if(seen<2)return;
    say(signal?"SMT? · "+signal+" · ตรวจเวลาและราคาจริงอีกครั้ง":"M"+tf+" · ยังไม่พบการกวาดด้านเดียว");
    if(signal&&signal!==last&&$("nySound").checked&&clock()&&beep){
      const o=beep.createOscillator(),v=beep.createGain();
      o.frequency.value=720;v.gain.value=.06;o.connect(v);v.connect(beep.destination);
      o.start();o.stop(beep.currentTime+.18);
    }
    last=signal;
  }
  $("nySound").onchange=()=>{if($("nySound").checked){beep??=new AudioContext();beep.resume()}};
  $("nyReset").onclick=reset;$("nyEnd").onclick=stop;
  $("nyTf").onchange=()=>{if(stream)reset();for(const id of ["nqLink","esLink"])$(id).href=$(id).href.replace(/interval=\d+/,"interval="+$("nyTf").value)};
  $("nyStart").onclick=async()=>{
    if(busy||locked||stopped||!mnq())return;
    if(!navigator.mediaDevices?.getDisplayMedia)return say("ใช้ Chrome หรือ Edge บนคอมพิวเตอร์เพื่อแชร์แท็บ");
    busy=true;
    try{
      const picked=await navigator.mediaDevices.getDisplayMedia({video:true,audio:false,selfBrowserSurface:"exclude",monitorTypeSurfaces:"exclude"});
      if(stopped||locked||!mnq()||picked.getVideoTracks()[0].getSettings().displaySurface!=="browser"){
        picked.getTracks().forEach(t=>t.stop());say("เลือกแชร์เฉพาะแท็บกราฟเท่านั้น");return;
      }
      stream=picked;stream.getVideoTracks()[0].onended=stop;
      video.srcObject=stream;await video.play();
      if(!stream)return;
      $("nyStart").hidden=true;$("nyEnd").hidden=$("nyReset").hidden=canvas.hidden=false;
      reset();draw();timer=setInterval(()=>{if(!origin)draw()},750);
    }catch{stop();say("ยังไม่ได้แชร์ภาพ · เลือกแท็บกราฟบนคอมพิวเตอร์เมื่อต้องการ")}
    finally{busy=false}
  };
  addEventListener("pagehide",stop);
  return {root,peer,symbol,suffix,slot,compare,candles,clean,mnq,update,bind:fn=>change=fn,pause:on=>{locked=on;if(on)stop();clock()}};
})();
