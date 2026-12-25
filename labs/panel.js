"use strict";
// Small launcher. Data engines and public data are fetched only for the selected tool.
window.tradeTools = (() => {
  const items = [
    ["sim","Prop Firm Sim","จำลองสอบ","prop-firm-sim","M3 19V5m0 14h18M5 16l4-6 4 3 7-9M15 4h5v5"],
    ["chart","Vela","กราฟราคา","Vela","M5 3v4m0 9v5M12 2v3m0 6v5m7-8v4m0 6v4M3 7h4v9H3zM10 5h4v6h-4zM17 12h4v6h-4z"],
    ["broker","Broker SDK","ประวัติพอร์ต","broker-sdk","M3 9h18L12 3 3 9Zm2 3v6m5-6v6m4-6v6m5-6v6M2 21h20"],
    ["whale","Whale Options","ให้คะแนนออปชัน","whale-options","M2 7q3-3 7 0t7 0q3-3 6-1M2 12q3-3 7 0t7 0q3-3 6-1M2 17q3-3 7 0t7 0q3-3 6-1"],
    ["market","Market Trackers","ข้อมูลตลาด","market-trackers","M3 5h14v16H5a2 2 0 0 1-2-2V5Zm14 4h4v10a2 2 0 0 1-4 0M7 9h6m-6 4h6m-6 4h4"],
    ["relay","Trade Relay","ทดสอบสัญญาณ","trade-relay","M3 18v-3a3 3 0 0 1 3-3h12m-4-4 4 4-4 4M3 6v1m18 11v1"]
  ];
  const start=document.getElementById("labStart");
  const buttons=items.map(([key,name,label,,path])=>`<button type="button" data-lab="${key}" aria-label="${name} · ${label}">
    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg><span>${name}</span></button>`).join("");
  start.innerHTML='<b>เครื่องมือ</b><div class="lab-tabs">'+buttons+'</div>';
  start.querySelectorAll("button").forEach(b=>b.setAttribute("aria-haspopup","dialog"));
  const modal=document.createElement("dialog");
  modal.id="tgLab";
  modal.setAttribute("aria-labelledby","labsName");
  modal.innerHTML=`<div class="lab-header">
    <div class="lab-head"><div><img src="assets/mark.svg" width="24" height="27" alt=""><b id="labsName">TradeGuard</b>
      <span class="lab-account"></span></div>
      <button class="lab-close" type="button" aria-label="ปิดเครื่องมือ" autofocus><svg class="icon"><use href="#close"/></svg></button>
    </div>
    <nav aria-label="เลือกเครื่องมือ" class="lab-tabs">${buttons}</nav>
  </div>
  <div class="lab-body"></div>
  <div class="lab-foot"><a class="lab-source" target="_blank" rel="noopener noreferrer"></a>
     <a href="labs/licenses.txt" target="_blank" rel="noopener noreferrer">เครดิตและใบอนุญาต ↗</a></div>`;
  document.body.append(modal);
  const body=modal.querySelector(".lab-body");
  const $=selector=>body.querySelector(selector);
  const number=(v,d=2)=>Number(v).toLocaleString("en-US",{maximumFractionDigits:d});
  const money=v=>(v<0?"−":"")+"$"+number(Math.abs(v));
  const pct=v=>number(v*100,1)+"%";
  const set=(selector,value)=>{$(selector).textContent=value;};
  const input=(id,label,value,min=0,max=9999999,step="any")=>
    `<label>${label}<input type="number" name="${id}" value="${Number(value)}" min="${min}" max="${max}" step="${step}" required inputmode="${step===1?"numeric":"decimal"}"></label>`;
  const select=(id,label,options,selected)=>
    `<label>${label}<select name="${id}">${Object.entries(options).map(([v,t])=>`<option value="${v}" ${v===selected?"selected":""}>${t}</option>`).join("")}</select></label>`;
  const check=(name,title,defaultState=false)=>`<label class="lab-check"><input name="${name}" type="checkbox" ${defaultState?"checked":""}>${title}</label>`;
  const values=form=>Object.fromEntries([...form.elements].filter(el=>el.name).map(el=>
    [el.name,el.type==="number"?el.valueAsNumber:el.type==="checkbox"?el.checked:el.value]));
  const button=(text,cls="")=>`<button type="submit" class="lab-go ${cls}">${text}</button>`;
  const title=(text,sub,badge)=>`<div class="lab-title"><h2>${text}</h2><small>${badge}</small></div><p class="lab-muted">${sub}</p>`;
  const stats=rows=>`<div class="lab-stats">${rows.map(([label,value,color])=>`<div><span>${label}</span><strong class="${color||""}">${value}</strong></div>`).join("")}</div>`;
  const notice=(text,cls="lab-muted")=>`<p class="${cls}" role="status">${text}</p>`;
  const dates=ms=>new Date(ms).toLocaleString("th-TH",{day:"numeric",month:"short",year:"2-digit",hour:"2-digit",minute:"2-digit",timeZone:"Asia/Bangkok"});
  const fileText=async(file)=>{
    if(!file || file.size>5*1024*1024)throw Error("เลือกไฟล์ขนาดไม่เกิน 5 MB");
    return (await file.text()).replace(/^\uFEFF/,"").trim();
  };
  let plan,cleanup=()=>{},serial=0,paused=true;
  const destroy=()=>{serial++;cleanup();cleanup=()=>{};body.replaceChildren();};
  const renderers={sim:simulation,chart,broker,whale,market,relay};
  function activate(key) {
    if(!plan||paused)return;
    const [,name,,repo]=items.find(i=>i[0]===key);
    destroy();
    const seq=serial,alive=()=>seq===serial&&modal.open;
    const source=modal.querySelector(".lab-source");
    source.href="https://github.com/LuxAlgo/"+repo;
    source.textContent="LuxAlgo / "+name+" ↗";
    modal.querySelector(".lab-account").textContent=(plan.demo?"ทดลอง · ":"")+plan.label;
    for (const b of modal.querySelectorAll("[data-lab]"))b.setAttribute("aria-pressed",String(b.dataset.lab===key));
    if(!modal.open)modal.showModal();
    modal.scrollTop=0;
    modal.querySelector('[aria-pressed="true"]').scrollIntoView({block:"nearest",inline:"center"});
    Promise.resolve(renderers[key](plan,alive)).catch(()=>{
      if(alive())body.innerHTML=notice("โหลดเครื่องมือไม่สำเร็จ กรุณาตรวจการเชื่อมต่อแล้วเลือกเมนูอีกครั้ง","lab-warning");
    });
  }
  const handle=e=>{const b=e.target.closest("[data-lab]");if(b)activate(b.dataset.lab)};
  start.addEventListener("click",handle);
  modal.addEventListener("click",handle);
  modal.querySelector(".lab-close").onclick=()=>modal.close();
  modal.addEventListener("close",()=>{if(!modal.open)destroy()});
  function pause(locked) {
    paused=locked;
    start.inert=locked;
    if(locked&&modal.open)modal.close();
  }
  function update(p) {
    if(modal.open&&JSON.stringify(plan)!==JSON.stringify(p))modal.close();
    plan=p;pause(p.blocked);start.hidden=false;
  }

  function simulation(p,alive){
    body.innerHTML=title("จำลองการสอบพอร์ต","เริ่มจากแผนต่อพอร์ต ลองเปลี่ยนความเสี่ยงเพื่อดูผลจาก 10,000 เส้นทาง","Monte Carlo")+
      `<div class="lab-columns"><form class="lab-inputs">
      ${input("win","อัตราชนะสมมติ (%)",40,0,100)}
      ${input("rr","กำไรเมื่อชนะ (R)",p.rr,.01,100)}
      ${input("risk","เสี่ยงต่อไม้ ($)",p.risk,.01,p.limit)}
      ${input("trades","สูงสุดต่อวัน (ไม้)",Math.min(p.trades,25),1,25,1)}
      ${input("target","เป้ากำไรทั้งรอบ ($)",p.size*.08,.01)}
      ${input("days","ระยะจำลอง (วัน)",60,1,260,1)}
      ${select("mode","รูปแบบ DD",{fixed:"Static",moving:"Trailing EOD",locked:"EOD ล็อกที่ทุน"},p.eod?"locked":"fixed")}
      ${input("consistency","วันดีที่สุด (%) · 0 ปิด",0,0,100)}
      ${check("stop","หยุดเมื่อขาดทุนไม้แรกของวัน",true)}
      <div class="lab-wide">${button("เริ่มจำลอง 10,000 รอบ")}</div></form>
      <div class="lab-result" role="status"></div></div>
      <p class="lab-note">ทุน ${money(p.size)} · DD ${money(p.dd)} · งดไม้ที่เสี่ยงเกินเพดานขาดทุน ${money(p.limit)}/วัน · พักหลังปิดไม้ที่ทำให้กำไรถึง ${money(p.goal)}/วัน</p>
      <p class="lab-note">แบบจำลองหนึ่งด่าน วัดตอนปิดไม้ แพ้ −1R ชนะตาม R ที่กรอก สุ่มอิสระด้วยชุดตัวเลขเดิม เริ่มจากสมมติฐานเป้า 8% ไม่รวมค่าธรรมเนียม สลิปเพจ หรือกฎอื่นของบริษัท ผลจริงอาจต่างออกไป</p>`;
    let worker;
    const form=$("form"), result=$(".lab-result");
    const cancel=()=>{worker?.terminate();worker=null;};
    cleanup=cancel;
    form.oninput=()=>{cancel();result.innerHTML=notice("ค่าเปลี่ยนแล้ว กดเริ่มจำลองเพื่อดูผลใหม่")};
    form.onsubmit=e=>{
      e.preventDefault();cancel();
      const opts={...values(form),size:p.size,dd:p.dd,goal:p.goal,limit:p.limit};
      const fail=()=>{cancel();result.innerHTML=notice("คำนวณไม่ได้ ตรวจค่า DD และความเสี่ยง แล้วลองใหม่","lab-warning")};
      result.innerHTML=notice("กำลังจำลอง 10,000 รอบ…");
      try{
        worker=new Worker(new URL("labs/simulation.js?v=1",location.href),{type:"module"});
        worker.onerror=fail;
        worker.onmessage=({data:r})=>{
          if(!alive())return;
          if(r.error)return fail();
          cancel();
          const n=r.paths;
          const path=data=>data.map((v,i)=>(i?"L":"M")+(i*500/opts.days).toFixed(2)+" "+(136-130*v/n).toFixed(2)).join(" ");
          const dayText=r.median==null?"—":number(r.median)+" วัน";
          result.innerHTML=`<p class="lab-muted">ผ่านภายใน ${opts.days} วันเทรด</p>
            <div class="lab-big green">${pct(r.pass/n)}</div>
            <div class="lab-muted">ค่ากลางของเวลาที่ใช้เมื่อสอบผ่าน <b>${dayText}</b></div>
            <svg class="lab-graph" viewBox="0 0 500 145" preserveAspectRatio="none" role="img" aria-label="สัดส่วนสะสมของรอบที่ผ่านและชน DD">
              <path d="M0 6h500M0 38h500M0 71h500M0 103h500M0 136h500" stroke="#343544" stroke-dasharray="4 5"/>
              <path d="${path(r.passed)}" stroke="#51dfb5"/><path d="${path(r.failed)}" stroke="#ff7684"/>
            </svg>
            <div class="lab-axis"><span>เริ่ม</span><span>ผลสะสม</span><span>วันที่ ${opts.days}</span></div>
            ${stats([["ผ่าน",pct(r.pass/n),"green"],["ชน DD",pct(r.fail/n),"red"],["ยังไม่จบ",pct(r.open/n),"violet"]])}
            <p class="lab-note">ผ่าน ${number(r.pass)} จาก 10,000 รอบ · ช่วงความเชื่อมั่น 95% ของค่าจำลอง ${pct(r.range.low)} – ${pct(r.range.high)}</p>`;
        };
        worker.postMessage(opts);
      }catch{fail()}
    };
    form.requestSubmit();
  }

  async function chart(p,alive) {
    body.innerHTML=title("กราฟราคา","เปิดกราฟแท่งเทียนจาก Binance หรือใช้ไฟล์ OHLCV ของคุณเอง","Vela™");
    if(p.stopped){
      body.insertAdjacentHTML("beforeend",notice("จบวันเทรดแล้ว กราฟจะเปิดได้ในรอบถัดไป","lab-warning"));return;
    }
    body.insertAdjacentHTML("beforeend",`
      <div class="lab-controls">
        ${select("pair","สินทรัพย์",{PAXGUSDT:"PAXG / USDT",BTCUSDT:"BTC / USDT",ETHUSDT:"ETH / USDT"},"PAXGUSDT")}
        ${select("tf","กรอบเวลา",{"5m":"5 นาที","15m":"15 นาที","1h":"1 ชั่วโมง","4h":"4 ชั่วโมง","1d":"1 วัน"},"1h")}
        <button type="button" class="lab-quiet" id="labRefresh">โหลดราคาใหม่</button>
        <button type="button" class="lab-go" id="labOpenBars">นำเข้า CSV</button>
        <input type="file" accept=".csv,text/csv" hidden id="labFile">
      </div>
      <div class="lab-inline"><p id="barsInfo" class="lab-muted" role="status"></p><a target="_blank" rel="noopener noreferrer" href="https://velacharts.dev/">Vela™ ↗</a></div>
      <div id="labChart"></div>
      <p class="lab-note">PAXG เป็นโทเคนคนละตลาดกับ XAUUSD และ MGC · ราคา ณ เวลาโหลด กดโหลดราคาใหม่เพื่ออัปเดต · เวลาเปิดแท่งล่าสุดแสดงเป็นเวลาไทย</p>
      <details class="lab-info"><summary>วิธีนำเข้ากราฟจากไฟล์</summary>
      <p>เลือกกรอบเวลาให้ตรงกับข้อมูลก่อนนำเข้า ใช้หัวตาราง time,open,high,low,close,volume โดย time เป็น ISO 8601 หรือ Unix วินาที / มิลลิวินาที อย่างน้อย 2 แท่ง เรียงเวลาอัตโนมัติ · ไฟล์อยู่ในแท็บนี้เท่านั้น</p></details>`);
    const root=$("#labChart"),pair=$('[name="pair"]'),tf=$('[name="tf"]');
    let instance, controller, revision=0;
    const dispose=()=>{controller?.abort();instance?.destroy();instance=null;root.replaceChildren()};
    cleanup=()=>{revision++;dispose()};
    const lib=import("./vela.js?v=1");
    function parseCsv(text){
      const lines=text.split(/\r?\n/).filter(l=>l.trim()).map(l=>l.split(",").map(s=>s.trim().replace(/^"|"$/g,"")));
      const header=lines.shift().map(v=>v.toLowerCase());
      const columns=["time","open","high","low","close","volume"].map(t=>header.indexOf(t));
      if(columns.slice(0,5).includes(-1))throw Error("headers");
      return lines.map(row=>{
        const [t,...data]=columns.map(i=>row[i]);
        const time=/^\d+(\.\d+)?$/.test(t)?(+t<1e12?+t*1000:+t):Date.parse(t);
        const [open,high,low,close,volume]=data.map(v=>v?Number(v):NaN);
        return {time,open,high,low,close,volume:columns[5]===-1?0:volume};
      });
    }
    async function draw(file){
      const current=++revision;
      const valid=()=>current===revision&&alive();
      dispose();
      controller=new AbortController();
      const {signal}=controller;
      const timer=setTimeout(()=>controller?.abort(),12000);
      set("#barsInfo","กำลังโหลดกราฟ…");
      root.hidden=false;
      try{
        const {Vela}=await lib;
        if(!valid())return;
        let bars;
        if(file)bars=parseCsv(await fileText(file));
        else{
          const r=await fetch("https://api.binance.com/api/v3/klines?symbol="+pair.value+"&interval="+tf.value+"&limit=400",
            {signal,credentials:"omit",referrerPolicy:"no-referrer"});
          if(!r.ok)throw Error("market");
          bars=(await r.json()).map(([time,o,h,l,c,v])=>({time,open:+o,high:+h,low:+l,close:+c,volume:+v}));
        }
        if(!valid())return;
        bars.sort((a,b)=>a.time-b.time);
        if(bars.length<2||bars.length>30000||bars.some(({time,open,high,low,close,volume},i)=>
          ![time,open,high,low,close,volume].every(Number.isFinite)||Math.abs(time)>8640000000000000||volume<0||
          (i&&time<=bars[i-1].time)||low>Math.min(open,close)||high<Math.max(open,close)))throw Error("bad bars");
        instance=new Vela(root,{data:bars,timeframe:tf.value,theme:"dark",drawings:true});
        await instance.ready();
        if(!valid())return;
        const last=bars[bars.length-1];
        set("#barsInfo",(file?"ไฟล์ "+file.name:pair.value+" · Binance")+" · "+number(bars.length)+" แท่ง · "+dates(last.time)+" · ปิด "+number(last.close,6));
      }catch{
        if(!valid())return;
        dispose();root.hidden=true;
        set("#barsInfo",file?"อ่านไฟล์ไม่ได้ ตรวจหัวตาราง ราคาและเวลา 2–30,000 แท่ง ห้ามซ้ำ":"โหลดกราฟไม่สำเร็จ ลองโหลดใหม่หรือเลือกไฟล์ CSV");
      }finally{clearTimeout(timer)}
    }
    $("#labRefresh").onclick=()=>draw();
    pair.onchange=tf.onchange=()=>draw();
    $("#labOpenBars").onclick=()=>$("#labFile").click();
    $("#labFile").onchange=e=>{const f=e.target.files[0];if(f)draw(f);e.target.value=""};
    draw();
  }

  async function broker(p,alive){
    body.innerHTML=notice("กำลังโหลด Broker SDK…","lab-empty");
    const SDK=await import("./broker.js?v=1");
    if(!alive())return;
    body.innerHTML=title("วิเคราะห์ประวัติพอร์ต","นำเข้าไฟล์รายการจับคู่คำสั่งซื้อขาย ประมวลผลในแท็บนี้ ไม่มีการอัปโหลดหรือบันทึกเข้าบัญชี","Broker SDK")+`
      <div class="lab-controls">
        <button class="lab-go" id="filePick">เลือก CSV / JSON</button><input type="file" id="labFile" accept=".csv,.json" hidden>
        <button class="lab-quiet" id="brokerExample">ดูตัวอย่าง</button>
        <button class="lab-quiet" id="brokerClear">ล้าง</button>
        ${input("multiplier","ตัวคูณราคาต่อหน่วย",1,.0001,1000000)}
        <label hidden id="pickAccount">บัญชี<select id="accountIndex"></select></label>
      </div>
      <p id="fileName" class="lab-muted"></p>
      <div id="statement" role="status"></div>
      <details class="lab-info"><summary>รูปแบบไฟล์และการใช้กับ TopstepX</summary>
        <p>ใช้ไฟล์คำสั่งที่จับคู่แล้ว (fills) ของพอร์ตเดียว เริ่มจากไม่มีสถานะ ควรแยกสัญญาที่ใช้ตัวคูณต่างกัน ใส่ตัวคูณตามสเปกสัญญาจริงก่อนอ่าน P&amp;L ระบบคิด FIFO ก่อนค่าธรรมเนียม ผลอาจต่างจากโบรกเกอร์หากรายการไม่ครบ</p>
        <pre>symbol,side,quantity,price,date
MGC,buy,2,3010,2026-01-12T14:30:00Z
MGC,sell,2,3015,2026-01-12T15:00:00Z</pre>
        <p>ใช้ CSV แบบแยก Buy / Sell ตามตัวอย่าง หรือ JSON จาก Broker SDK ที่มี accounts[].trades · <a href="https://github.com/Voradon113/tradeguard/blob/main/tools-src/README.md" target="_blank" rel="noopener noreferrer">วิธีส่งออก TopstepX ในเครื่อง ↗</a></p>
      </details>`;
    const result=$("#statement"),mult=$('[name="multiplier"]'),choose=$("#accountIndex");
    let accounts=[],revision=0;
    function reset(){
      revision++;accounts=[];choose.replaceChildren();$("#pickAccount").hidden=true;
      set("#fileName","");result.innerHTML=notice("เลือกไฟล์รายการซื้อขาย หรือเปิดตัวอย่างเพื่อทดลองคำนวณ","lab-empty");
    }
    function draw(){
      if(!accounts.length)return;
      if(!mult.checkValidity()){result.innerHTML=notice("ใส่ตัวคูณราคาที่มากกว่า 0","lab-warning");return}
      try{
        const s=SDK.report(accounts[Number(choose.value)],mult.valueAsNumber);
        result.innerHTML=stats([["รายการจับคู่",number(s.count)],["คู่ที่ปิด (FIFO)",number(s.closed)],
          ["อัตราชนะ",s.win===null?"—":pct(s.win)],["P&L ก่อนค่าธรรมเนียม",money(s.gross),s.gross<0?"red":"green"]])+`
          <p id="brokerStatus" class="lab-note"></p><div class="lab-scroll"><table><thead>
            <tr><th>เวลาไทย</th><th>สัญลักษณ์</th><th>ฝั่ง</th><th>จำนวน</th><th>ราคา</th></tr></thead><tbody></tbody></table></div>
          <p class="lab-note">แสดงไม่เกิน 50 รายการล่าสุด · ตัวคูณมีผลกับ P&amp;L เท่านั้น โปรดตรวจตัวคูณกับโบรกเกอร์</p>`;
        set("#brokerStatus",(s.skippedRows?"ข้าม "+s.skippedRows+" แถว · ":"")+
          (!s.dated?"เวลาไม่ครบ ใช้ลำดับในไฟล์ · ":"")+(s.open.length?"ยอดคงเหลือตามไฟล์ "+s.open.map(f=>f.symbol+" "+number(f.quantity)).join(" / "):"ไม่มีสถานะค้างตามไฟล์")+
          (s.symbols.length>1?" · ทุกสัญลักษณ์ใช้ตัวคูณเดียวกัน":""));
        if(s.skippedRows||s.open.length||!s.dated)$("#brokerStatus").className="lab-warning";
        for(const row of s.rows){
          const tr=$("tbody").insertRow();
          for(const v of [row.executedAt?dates(row.executedAt):"—",row.symbol,row.side.toUpperCase(),number(row.quantity,8),number(row.price,8)])tr.insertCell().textContent=v;
          tr.cells[2].className=row.side==="buy"?"green":"red";
        }
      }catch(err){result.textContent=err.message}
    }
    async function load(file) {
      reset();
      const now=revision;
      try{
        const text=file?await fileText(file):"symbol,side,quantity,price,date\nDEMO,buy,2,3000,2026-02-02T13:00Z\nDEMO,sell,2,3012,2026-02-02T13:30Z\nDEMO,sell,1,3014,2026-02-02T14:00Z\nDEMO,buy,1,3017,2026-02-02T14:30Z";
        if(!alive()||revision!==now)return;
        accounts=SDK.loadStatement(text);
        if(!accounts.length)throw Error();
        accounts.forEach((a,i)=>choose.add(new Option(a.name,i)));
        $("#pickAccount").hidden=accounts.length===1;
        set("#fileName",file?file.name:"ข้อมูลตัวอย่าง · ใช้สาธิตเท่านั้น");
        draw();
      }catch{if(alive()&&revision===now)result.innerHTML=notice("อ่านไฟล์ไม่ได้ ใช้ CSV หรือ JSON ตามตัวอย่าง ขนาดไม่เกิน 5 MB","lab-warning")}
    }
    $("#filePick").onclick=()=>$("#labFile").click();
    $("#labFile").onchange=e=>{const file=e.target.files[0];if(file)load(file);e.target.value=""};
    $("#brokerExample").onclick=()=>load();
    $("#brokerClear").onclick=reset;
    mult.oninput=choose.onchange=draw;
    reset();
  }

  async function whale(p,alive){
    body.innerHTML=notice("กำลังโหลด Whale Options…","lab-empty");
    const {score}=await import("./whale.js?v=1");
    if(!alive())return;
    body.innerHTML=title("วิเคราะห์ออปชัน","ประเมินความผิดปกติของรายการที่กรอกด้วยเกณฑ์ Whale Options · เริ่มด้วยข้อมูลตัวอย่าง","Whale Options")+`
      <div class="lab-columns"><form class="lab-inputs">
        ${select("kind","รูปแบบ",{sweep:"Sweep",block:"Block",split:"Split",print:"Print"},"sweep")}
        ${select("side","ฝั่งผู้เริ่มรายการ",{buy:"Buy",sell:"Sell",mid:"Mid",unknown:"ไม่ทราบ"},"buy")}
        ${input("volume","Volume วันนี้",4500,0,1e10,1)}
        ${input("average","Volume เฉลี่ย 20 วัน",800,0,1e10)}
        ${input("oi","Open Interest",2800,0,1e10,1)}
        ${input("repeats","จำนวนซ้ำฝั่งเดิม",2,0,1e8,1)}
        ${input("dte","วันก่อนหมดอายุ",7,0,5000)}
        ${input("otm","ระยะ OTM (%)",4,0,1000)}
        <details class="lab-info lab-wide"><summary>พรีเมียมและข้อมูลเทียบย้อนหลัง</summary>
          <div class="lab-inputs">
          ${input("premium","Premium ($)",45000,0,1e12)}${input("percentile","เปอร์เซ็นไทล์",92,0,100)}
          ${input("days","วันข้อมูลย้อนหลัง",20,0,10000,1)}${input("samples","จำนวนตัวอย่าง",400,0,1e9,1)}
          ${check("through","ราคาทะลุกรอบ Bid / Ask")}${check("iso","มีเงื่อนไข ISO")}</div>
        </details>
        <div class="lab-wide">${button("คำนวณคะแนน")}</div>
      </form><div class="lab-result" role="status"></div></div>
      <p class="lab-note">กรอก 0 ที่ค่าเฉลี่ยหรือ OI เมื่อไม่ทราบ · ข้อมูลพรีเมียมต้องมีอย่างน้อย 50 ตัวอย่าง ระบบปรับน้ำหนักเมื่อข้อมูลขาด คะแนนบอกความผิดปกติของรายการ ไม่ได้ทำนายทิศทางราคา</p>`;
    const form=$("form"),out=$(".lab-result");
    const names={volumeVsBaseline:"ปริมาณเทียบค่าเฉลี่ย",premiumVsBaseline:"ขนาดพรีเมียม",volOi:"Volume / OI",aggression:"ความรุนแรงในการซื้อขาย",urgency:"ความเร่งด่วน",repetition:"ความถี่ซ้ำ"};
    let demo=true;
    form.oninput=()=>{demo=false;out.innerHTML=notice("กดคำนวณเพื่อปรับคะแนนตามค่าที่แก้ไข")};
    form.onsubmit=e=>{
      e.preventDefault();
      const s=score(values(form));
      out.innerHTML=`<p class="lab-muted">${demo?"ตัวอย่าง · ":"ค่าที่กรอก · "}Whale Score</p>
        <div class="lab-big violet">${number(s.total,1)}<small> / 100</small></div>
        ${Object.entries(s.components).map(([key,c])=>`<div class="lab-score"><div>${names[key]}<b>${c.weighted===null?"ข้อมูลไม่พอ":"+"+number(c.weighted)}</b></div>
        <progress value="${c.value||0}" max="1"></progress></div>`).join("")}
        <p class="lab-note">${s.coldStart?"ข้อมูลย้อนหลังน้อยกว่า 5 วัน · ":""}แท่งแสดงระดับแต่ละปัจจัย ตัวเลขคือคะแนนถ่วงน้ำหนัก</p>`;
    };
    form.requestSubmit();
  }

  async function market(p,alive){
    body.innerHTML=title("ติดตามข้อมูลตลาดสหรัฐฯ","ดูวันที่ในรายงานก่อนใช้งาน ชุดข้อมูลสาธารณะอาจล่าช้า เปิดเอกสารต้นทางได้จากแต่ละรายการ","Market Trackers")+`
      <div class="lab-controls">
      ${select("feed","ชุดข้อมูล",{"fed/communications":"ธนาคารกลางสหรัฐฯ","congress/trades":"ธุรกรรมสมาชิกสภา","insider/transactions":"รายการบุคคลภายใน"},"fed/communications")}
      <label>ค้นหา<input type="search" placeholder="เช่น FOMC หรือชื่อหุ้น" maxlength="90"></label>
      <button class="lab-quiet" id="getFeed">รีเฟรช</button></div>
      <p id="feedDate" role="status" class="lab-note"></p>
      <div id="feedList"></div><button class="lab-quiet" id="moreFeed" hidden>ดูเพิ่ม</button>`;
    const feed=$("select"),search=$("input"),out=$("#feedList"),more=$("#moreFeed");
    let rows=[],controller,count=12;
    cleanup=()=>controller?.abort();
    function render(){
      const filter=search.value.toLowerCase().trim();
      const list=rows.filter(r=>r.text.toLowerCase().includes(filter));
      out.replaceChildren();
      if(!list.length)out.innerHTML=notice("ไม่พบรายการในชุดข้อมูลนี้","lab-empty");
      for(const row of list.slice(0,count)){
        const card=document.createElement("a");
        card.className="lab-news";
        const time=document.createElement("time"),heading=document.createElement("span"),arrow=document.createElement("b");
        time.textContent=row.date;heading.textContent=row.text;
        try{
          const url=new URL(row.url);
          if(url.protocol==="https:"&&/(^|\.)(federalreserve\.gov|senate\.gov|house\.gov|sec\.gov)$/i.test(url.hostname)){
            card.href=url.href;card.target="_blank";card.rel="noopener noreferrer";arrow.textContent="↗";
          }
        }catch{}
        card.append(time,heading,arrow);out.append(card);
      }
      more.hidden=list.length<=count;
    }
    async function refresh(){
      controller?.abort();
      const task=controller=new AbortController(),key=feed.value;
      const valid=()=>alive()&&controller===task;
      const timer=setTimeout(()=>task.abort(),15000);
      count=12;rows=[];out.replaceChildren();more.hidden=true;search.value="";search.disabled=true;
      set("#feedDate","กำลังอ่านไฟล์สาธารณะของ LuxAlgo…");
      try{
        const res=await fetch("https://raw.githubusercontent.com/LuxAlgo/market-trackers-data/main/"+key+"/latest.json",
          {signal:task.signal,credentials:"omit",referrerPolicy:"no-referrer",cache:"no-cache"});
        if(!res.ok)throw Error();
        const data=await res.json();
        if(!valid())return;
        rows=data.map(r=>{
          const date=String(r.filedAt||r.date||"").slice(0,10);
          let text=r.title;
          if(key.startsWith("congress/"))text=[r.member?.name,r.side,r.ticker||r.assetDescription,r.amountRange?.text].filter(Boolean).join(" · ");
          if(key.startsWith("insider/"))text=[r.ticker||r.issuerName,r.insider?.name,r.code,r.shares!=null?number(r.shares)+" หุ้น":""].filter(Boolean).join(" · ");
          return {date,text:String(text||""),url:r.url||r.provenance?.sourceUrl};
        }).filter(r=>r.text&&/^\d{4}-\d\d-\d\d$/.test(r.date)&&Date.parse(r.date)<=Date.now()).sort((a,b)=>b.date.localeCompare(a.date));
        if(!rows.length)throw Error();
        const age=Math.floor((Date.now()-Date.parse(rows[0].date))/86400000);
        $("#feedDate").className=age>7?"lab-warning":"lab-note";
        set("#feedDate","วันที่เอกสารล่าสุดในไฟล์ "+rows[0].date+" · "+number(rows.length)+" รายการ"+(age>7?" · ข้อมูลย้อนหลัง "+age+" วัน":""));
        search.disabled=false;
        render();
      }catch{
        if(valid())set("#feedDate","ชุดข้อมูลนี้ยังไม่พร้อม เปลี่ยนชุดข้อมูลหรือลองรีเฟรชอีกครั้ง");
      }finally{clearTimeout(timer)}
    }
    feed.onchange=$("#getFeed").onclick=refresh;
    search.oninput=()=>{count=12;render()};
    more.onclick=()=>{count+=20;render()};
    refresh();
  }

  async function relay(p,alive){
    body.innerHTML=notice("กำลังโหลด Trade Relay…","lab-empty");
    const {checkSignal}=await import("./relay.js?v=1");
    if(!alive())return;
    body.innerHTML=title("ตรวจสัญญาณก่อนส่ง","ลองวางข้อความแจ้งเตือนหรือ JSON ทดสอบกับข้อจำกัดในแผน ไม่มีการส่งคำสั่งหรือติดต่อโบรกเกอร์","Trade Relay · จำลอง")+`
      <div class="lab-columns"><form class="lab-inputs">
        <label class="lab-wide">ข้อความสัญญาณ<textarea name="raw" required maxlength="4000" rows="3" spellcheck="false">BUY 1 MGC</textarea></label>
        <div class="lab-examples lab-wide"><button type="button">BUY 1 MGC</button><button type="button">SELL ${p.contracts+1} MGC</button><button type="button">ตัวอย่าง JSON</button></div>
        <label>สัญลักษณ์ที่อนุญาต<input name="symbol" value="MGC" required maxlength="28" pattern="[a-zA-Z0-9.]+"></label>
        ${input("position","สถานะเดิม (+/−)",0,-100000,100000,1)}
        ${input("orders","จำนวนไม้ที่ใช้แล้ว",p.orders,0,100000,1)}
        ${input("pnl","ยอดวันนี้ ($)",p.pnl||0,-1e9,1e9)}
        ${check("duplicate","จำลองสัญญาณซ้ำใน 60 วินาที")}
        <div class="lab-wide">${button("ทดสอบสัญญาณ")}</div>
      </form><div class="lab-result" role="status"></div></div>
      <p class="lab-note">จำกัดสถานะ ${number(p.contracts)} สัญญา · ไม่เกิน ${number(p.trades)} ไม้ · หยุดที่ −${money(p.limit)}/วัน · ทดสอบเฉพาะ BUY / SELL ระบุจำนวนเต็ม ไม่ตรวจระยะ SL ราคาเติมคำสั่ง หรือยอดค้างจากโบรกเกอร์</p>`;
    const form=$("form"), out=$(".lab-result");
    if(p.pnl===null)form.elements.pnl.value="";
    const ruleNames={killSwitch:"สถานะหยุดวันนี้",paused:"สถานะการทดสอบ",symbolAllowlist:"สัญลักษณ์ที่อนุญาต",tradingHours:"ช่วงเวลา",
      duplicateSignal:"สัญญาณซ้ำ",cooldown:"ช่วงพัก",maxOrdersPerDay:"จำนวนไม้",maxDailyLoss:"ขาดทุนต่อวัน",maxPositionSize:"ขนาดสถานะ"};
    const stale=()=>{out.innerHTML=notice("กดทดสอบสัญญาณเพื่อตรวจค่าที่แก้ไข")};
    form.oninput=stale;
    $(".lab-examples").onclick=e=>{
      if(e.target.tagName!=="BUTTON")return;
      form.elements.raw.value=e.target.textContent.includes("JSON")?'{"symbol":"MGC","action":"buy","quantity":1}':e.target.textContent;
      form.requestSubmit();
    };
    form.onsubmit=e=>{
      e.preventDefault();
      const v=values(form);
      try{
        const r=checkSignal(v.raw,{...p,...v});
        out.innerHTML=`<p class="lab-muted">ผลตรวจจำลอง · ไม่ส่งออเดอร์</p>
          <h3 class="${r.allowed?"green":"red"}">${r.allowed?"ผ่านกฎที่ทดสอบ":"ถูกระงับ"}</h3><p id="signalName"></p>
          ${r.decisions.filter(d=>!["tradingHours","paused","cooldown"].includes(d.rule)).map(d=>`<div class="lab-rule"><span>${ruleNames[d.rule]}</span>
            <b class="${d.outcome==="pass"?"green":"red"}">${d.outcome==="pass"?"ผ่าน":"ไม่ผ่าน"}</b></div>`).join("")}
          <p class="lab-note">${p.stopped?"TradeGuard จบวันแล้ว":!p.ready?"เช็กลิสต์ยังไม่ครบ ผลนี้ใช้ทดสอบกฎเท่านั้น":"ใช้ค่าที่กรอกในหน้าจำลอง"} · ไม่มีการแก้ไขข้อมูลเทรด</p>`;
        set("#signalName",r.intent.side.toUpperCase()+" "+r.intent.quantity+" "+r.intent.symbol+" · "+r.parser);
      }catch{out.innerHTML=notice("อ่านสัญญาณไม่ได้ ใช้ BUY 1 MGC หรือเลือกตัวอย่าง JSON","lab-warning")}
    };
    if(p.pnl===null)stale();else form.requestSubmit();
  }
  return {update,pause};
})();
