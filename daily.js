"use strict";
function dailyPlan(commit) {
  const $=id=>document.getElementById(id), form=$("dailyForm"), f=form.elements;
  const slots=["01:30 1DTE","06:00 Open","08:00","14:00","19:00","LIVE",...Array.from({length:24},(_,i)=>String(i).padStart(2,"0")+":00").filter(t=>!["06:00","08:00","14:00","19:00"].includes(t))];
  for(const t of slots)f.slot.add(new Option(t,t));
  const names={A:"W2 Buy",B:"M2 Sell",C:"ตามเทรนด์"};
  const nums=["fix","sd","price","flip","pain","call","put"], opts=["regime","news","bias"];
  const fmt=v=>v.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
  const rows={
    A:["ราคาใกล้โซนสำคัญของ MTRADERS ที่ระบุไว้","ทองกวาด Low แล้วกลับเข้ากรอบแบบ W2","SMT · เงินไม่ทำ Low ใหม่ตามทอง","RSI · Classic Bullish Divergence","M15 ปิด Bullish Engulfing หรือยืนยันโครงสร้างขึ้น"],
    B:["ราคาใกล้โซนสำคัญด้านบนที่ระบุไว้","ทองกวาด High แล้วกลับเข้ากรอบแบบ M2","SMT · เงินไม่ทำ High ใหม่ตามทอง","RSI · Classic Bearish Divergence","M15 ปิด Bearish Engulfing หรือยืนยันโครงสร้างลง"],
    C:["H1 และ H4 มีแนวโน้มชัดเจนตรงกัน","ราคาเบรกโครงสร้างตามแนวโน้ม (BOS)","ราคาย้อนทดสอบ Order Block หรือ FVG","RSI · Hidden Divergence ตามแนวโน้ม","M15 ปิดยืนยันการไปต่อในทิศทางเดิม"]
  };
  let entry,phase,context,dirty=false,active="",drafts={},locked=false;
  const slotKey=()=>f.market.value+"|"+f.slot.value;
  function read(){
    const data={market:f.market.value,slot:f.slot.value};
    for(const n of nums)data[n]=Number.isFinite(f[n].valueAsNumber)?f[n].valueAsNumber:null;
    for(const n of opts)data[n]=f[n].value;
    return data;
  }
  function restore(){
    const data=drafts[slotKey()]||context.profiles[slotKey()]||{};
    for(const n of [...nums,...opts])f[n].value=data[n]??"";
    dirty=!!drafts[slotKey()]||slotKey()!==context.current;
    active=slotKey();
    preview();
  }
  function preview(){
    const p=read(), live=p.slot==="LIVE";
    const market=p.market==="spot"?"XAUUSD SPOT":"GOLD FUTURES";
    $("refName").textContent=live?"① ราคาอ้างอิง LIVE":"① ราคาอ้างอิง (FIX)";
    $("fixHelp").textContent=live?"ดูการ์ดราคาอ้างอิง (LIVE)":"ดูตัวเลขท้ายการ์ดราคาอ้างอิง FIX";
    $("priceHelp").textContent="เลขข้าง "+market+" ด้านบน";
    $("sourceTip").textContent="เปิด "+market+" แล้วเลือก "+p.slot+(live?" · อ่านทั้ง 3 ค่าพร้อมกัน":" · ใช้ค่าบนการ์ด FIX กับ 1 SD Move ของเวลาเดียวกัน");
    for(const n of ["fix","sd","price"])f[n].placeholder=!live && p.slot==="01:30 1DTE" && p.market==="spot"?"เช่น "+({fix:"3604.6",sd:"38.3",price:"3646.61"})[n]:"ใส่ตัวเลข";
    const out=$("sdPreview");
    out.replaceChildren();
    if(!(p.fix>0 && p.sd>0)){
      out.textContent="กรอกจุดอ้างอิงและ 1 SD เพื่อดูระดับ ±1 ถึง ±3 SD";
      return;
    }
    const z=(p.price-p.fix)/p.sd;
    const title=document.createElement("strong");
    title.textContent=p.price>0?"ราคา "+fmt(p.price)+" · "+(z>0?"+":"")+fmt(z)+" SD":"กรอบ ±1 SD  "+fmt(p.fix-p.sd)+" – "+fmt(p.fix+p.sd);
    out.append(title);
    const ladder=document.createElement("div");ladder.className="sdLadder";
    for(let i=-3;i<=3;i++){
      const item=document.createElement("div"),v=document.createElement("b");
      item.textContent=i===0?(live?"LIVE":"FIX"):(i>0?"+":"")+i+" SD";
      v.textContent=fmt(p.fix+i*p.sd);
      item.append(v);
      if(i===0)item.className="base";
      ladder.append(item);
    }
    out.append(ladder);
    if(p.price>0){
      const track=document.createElement("div");track.className="sdTrack";
      track.style.setProperty("--pos",Math.max(0,Math.min(100,(z+3)*100/6))+"%");
      out.append(track);
      const levels=[["Flip",p.flip],["Max Pain",p.pain],["Call Wall",p.call],["Put Wall",p.put]].filter(a=>a[1]>0);
      for(let i=-3;i<=3;i++)levels.push([i===0?(live?"LIVE":"FIX"):(i>0?"+":"")+i+" SD",p.fix+i*p.sd]);
      levels.sort((a,b)=>Math.abs(a[1]-p.price)-Math.abs(b[1]-p.price));
      const [name,v]=levels[0];
      const note=document.createElement("small");
      note.textContent=(Math.abs(z)>3?"ราคาอยู่นอก ±3 SD · ":"")+"ใกล้ "+name+" ที่ "+fmt(v)+" · ห่าง "+fmt(Math.abs(p.price-v))+" จุด";
      out.append(note);
    }
  }
  function nextInput(){
    for(const [key,label] of [["fix","กรอกราคาอ้างอิงช่อง ①"],["sd","ใส่ 1 SD Move ช่อง ②"],["price","ใส่ราคาล่าสุดช่อง ③"],["news","เลือกสถานะข่าวแรงวันนี้"],["bias","เลือกทิศทางกราฟ 4 ชั่วโมง"]]){
      if(!f[key].validity.valid)return label;
    }
    return "";
  }
  function evaluate(){
    const p=context.profiles[context.current],pick=context.pick,flags=context.flags;
    const n=dirty?0:flags.filter(Boolean).length, pct=Math.round(n/6*100), issues=[];
    if(locked)issues.push("จบวันแล้ว");
    if(dirty)issues.push(nextInput()||"กดบันทึกเพื่อเริ่มเช็กท่า");
    if(!p&&!dirty)issues.push("กรอกราคาและกรอบ SD");
    if(p&&!dirty){
      if(!(p.time>0 && Date.now()-p.time<900000 && Date.now()>=p.time))issues.push("ตรวจราคาใหม่ ข้อมูลเกิน 15 นาที");
      if(!["none","clear"].includes(p.news))issues.push("ยังไม่พ้นช่วงเสี่ยงข่าวแดง");
      if(pick==="C" && !["Buy","Sell"].includes(p.bias))issues.push("H4 ยังไม่ชัดเจน");
      if((pick==="A" && p.bias==="Sell")||(pick==="B" && p.bias==="Buy"))issues.push("ท่าสวน Bias H4");
      const direction=pick==="C"?p.bias:pick==="A"?"Buy":"Sell";
      if(entry.setup && (entry.setup.s===1?"Sell":"Buy")!==direction)issues.push("ฝั่งต่างจากท่าที่เลือกด้านล่าง");
    }
    if(phase==="waiting")issues.push("เช็กความเสี่ยงให้ครบ 5 ข้อ");
    if(n<6&&!dirty)issues.push("เหลืออีก "+(6-n)+" ข้อในชุด "+pick);
    return {p,pick,flags:[...flags],pct,n,issues,ok:!issues.length};
  }
  function summary(){
    if(!entry)return;
    const {p,pick,pct,n,issues,ok}=evaluate();
    $("dailyPercent").textContent=pct+"%";
    $("daily").style.setProperty("--arc",pct+"%");
    $("daily").dataset.ok=String(ok);
    $("dailyBrief").textContent=pick+" · "+names[pick]+" · เงื่อนไข "+n+"/6"+(p&&!dirty?" · "+p.slot+" · "+fmt((p.price-p.fix)/p.sd)+" SD":"");
    $("dailyCount").textContent=n+" / 6";
    $("dailyState").textContent=locked?"หยุดวันนี้":ok?"ครบตามแผน":"รอก่อน";
    const stamp=p?new Date(p.time).toLocaleTimeString("th-TH",{timeZone:"Asia/Bangkok",hour:"2-digit",minute:"2-digit"}):"";
    $("dailyReason").textContent=(locked?"หยุดวันนี้ · ไม่เปิดไม้เพิ่ม":ok?"ครบตามแผน · ตรวจราคาจริงและขนาดไม้ก่อนส่งคำสั่ง":"อยู่เฉย ๆ ก่อน · "+issues.join(" · "))+
      (p&&!dirty?"\nยืนยัน "+stamp+" น. ไทย · "+p.bias+" H4"+(p.regime?" · "+(p.regime==="positive"?"+":"−")+"GAX":""):"")+
      (n<6&&!locked&&!dirty?"\nรอตรวจ  "+steps()[context.flags.findIndex(v=>!v)]:"");
    const next=nextInput();
    $("dailyHint").textContent=locked?"จบวันแล้ว":next?"ขั้นต่อไป · "+next:dirty?"ตรวจตัวเลขแล้วกดบันทึกด้านล่าง": "บันทึกแล้ว · หากเปลี่ยนราคาและบันทึกใหม่ ต้องเช็กท่าอีกครั้ง";
    $("dailySave").hidden=locked;
    $("dailySave").textContent=context.profiles[slotKey()]?"ยืนยันข้อมูลล่าสุด · เช็กท่าใหม่":"บันทึกแล้วไปเลือกท่า →";
    if(dirty&&!locked)$("dailyReason").textContent="ยังติ๊กไม่ได้ · "+(next||"กดบันทึกก่อน");
    $("dailyChecks").querySelectorAll("input").forEach((box,i)=>{
      box.disabled=dirty||locked||!p;
      box.checked=!dirty&&context.flags[i];
    });
  }
  function steps(){
    return [...rows[context.pick],"SL ไม่เกิน $"+entry.plan.risk+" และ R:R อย่างน้อย 1:"+entry.plan.rr];
  }
  function setChecks(){
    for(const b of $("dailyPicks").children){
      b.disabled=locked;b.setAttribute("aria-pressed",String(context.pick===b.value));
    }
    $("dailyChecks").replaceChildren();
    steps().forEach((text,i)=>{
      const row=document.createElement("label"),box=document.createElement("input");
      box.type="checkbox";box.checked=context.flags[i];
      box.onchange=()=>{
        const flags=[...context.flags];flags[i]=box.checked;
        if(!commit({...context,flags}))box.checked=!box.checked;
      };
      row.append(box,document.createTextNode(text));$("dailyChecks").append(row);
    });
    summary();
  }
  function stats(days) {
    const samples=Object.values(days).flatMap(d=>d.trades).filter(t=>t.review?.n>0);
    const groups=[...Object.keys(names).map(k=>[k+" "+names[k],r=>r.pick===k]),["มี SMT",r=>r.pick!=="C"&&r.flags[2]],["มี Divergence",r=>r.flags[3]],["มีทั้งคู่",r=>r.pick!=="C"&&r.flags[2]&&r.flags[3]]];
    $("dailyStats").replaceChildren();
    for(const [name,test] of groups){
      const group=samples.filter(t=>test(t.review)),wins=group.filter(t=>t.kind==="win").length;
      const line=document.createElement("div"),v=document.createElement("b");
      v.textContent=group.length?"ชนะ "+wins+"/"+group.length+" ไม้":"—";
      line.append(document.createTextNode(name),v);$("dailyStats").append(line);
    }
  }
  function update(day,days,state) {
    const reset=entry!==day;
    entry=day;phase=state;locked=["done","lost"].includes(state);
    const a=entry.analysis||{};
    context={profiles:a.profiles||{},current:a.current||"",pick:Object.hasOwn(rows,a.pick)?a.pick:"A",
      flags:Array.from({length:6},(_,i)=>a.flags?.[i]===true)};
    if(reset){
      drafts={};
      const p=context.profiles[context.current];
      f.market.value=p?.market||"spot";
      f.slot.value=p?.slot||slots[0];
      restore();
    }
    $("dailyInputs").disabled=locked;
    setChecks();stats(days);
  }
  form.addEventListener("invalid",e=>{if($("dailyExtra").contains(e.target))$("dailyExtra").open=true;},true);
  form.oninput=e=>{
    if(e.target===f.market||e.target===f.slot)return;
    dirty=true;drafts[active]=read();preview();summary();
  };
  f.market.onchange=f.slot.onchange=()=>{restore();summary();};
  form.onsubmit=e=>{
    e.preventDefault();
    const data=read();
    if(locked)return;
    if(data.call && data.put && data.call<=data.put){
      $("dailyExtra").open=true; $("dailyHint").textContent="ตรวจ Call Wall ให้สูงกว่า Put Wall";return;
    }
    const key=slotKey();
    if(commit({...context,profiles:{...context.profiles,[key]:{...data,time:Date.now()}},current:key,flags:[]})){
      delete drafts[key];restore();summary();
      if(matchMedia("(max-width:1000px)").matches)$("setupHeading").focus();
    }
  };
  for(const b of $("dailyPicks").children)b.onclick=()=>{
    if(!locked && b.value!==context.pick)commit({...context,pick:b.value,flags:[]});
  };
  $("dailyToggle").onclick=()=>{
    $("dailyBody").hidden=!$("dailyBody").hidden;
    $("dailyToggle").setAttribute("aria-expanded",String(!$("dailyBody").hidden));
    summary();
  };
  const params=new URLSearchParams(location.search);
  if(params.get("demo")==="1" && params.get("example")==="sd"){
    setTimeout(()=>{
      if(!entry || locked || context.current || Object.keys(drafts).length)return;
      f.market.value="spot";f.slot.value=slots[0];restore();
      f.fix.value="3604.6";f.sd.value="38.3";f.price.value="3646.61";
      f.price.dispatchEvent(new Event("input",{bubbles:true}));
      const tip=document.createElement("p");
      tip.className="sourceTip";
      tip.textContent="ตัวอย่างจากภาพเก่า · ลองเลือกข่าวและทิศทาง H4 ด้านล่างเพื่อฝึกบันทึก";
      form.before(tip);
      if($("dailyBody").hidden)$("dailyToggle").click();
      $("daily").scrollIntoView({block:"start"});
    },0);
  }
  setInterval(summary,15000);
  function snapshot(){
    const r=evaluate();
    return !r.p || dirty?null:{...r,time:Date.now()};
  }
  const description=r=>r?"ชุด "+r.pick+" · "+r.pct+"% · "+(r.ok?"ครบตามแผน":"ยังไม่ครบ")+" · "+r.p.market+" "+r.p.slot+" · "+fmt((r.p.price-r.p.fix)/r.p.sd)+" SD":"";
  function csv(r){
    if(!r)return Array(13).fill("");
    const p=r.p;
    return [description(r),r.pick==="C"?"":r.flags[2],r.flags[3],p.fix,p.sd,p.price,p.regime,p.flip,p.pain,p.call,p.put,p.news,p.bias];
  }
  return {update,snapshot,description,csv};
}
