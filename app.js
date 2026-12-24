"use strict";

(() => {
  const $ = id => document.getElementById(id);
  const R = RiskPlan;
  const checks = [...document.querySelectorAll("#checks input")];
  const planForm = $("planForm"), tradeForm = $("tradeForm");
  const fields = planForm.elements;
  const amount = tradeForm.elements.amount;
  const params=new URLSearchParams(location.search);
  const demo=params.get("demo")==="1";
  const storageKey = demo ? "tradeguard:demo:v1" : "tradeguard:topstep:v1";
  const storage = () => demo ? sessionStorage : localStorage;
  const money = (num, fixed=false) => "$" + num.toLocaleString("en-US", {minimumFractionDigits:fixed ? 2 : 0, maximumFractionDigits:2});
  const signed = n => (n < 0 ? "−" : n > 0 ? "+" : "") + money(Math.abs(n) / 100, true);
  const number = n => n.toLocaleString("en-US", {maximumFractionDigits:2});
  const formatDay = key => new Date(key + "T12:00:00Z").toLocaleDateString("th-TH", {
    timeZone:"UTC",weekday:"short",day:"numeric",month:"short",year:"numeric"
  });
  const set = (id,text) => { $(id).textContent = text; };
  let store = {days:{}}, day, session, storageOK = true, previous = null, timer, kind;
  function notify(text) {
    clearTimeout(timer);
    set("toast",text);
    $("toast").hidden = false;
    timer = setTimeout(() => $("toast").hidden = true, 3400);
  }
  function warnStorage() {
    storageOK = false;
    $("storageWarning").hidden = false;
    set("storageWarning","เบราว์เซอร์บันทึกข้อมูลไม่ได้ สถานะอาจหายเมื่อปิดหรือรีเฟรชหน้า โปรดตรวจสถานะในแพลตฟอร์ม ก่อนเทรด");
  }
  let online = false, blocked = true;
  function load() {
    if (online || blocked) return;
    if (!storageOK) return;
    try {
      const raw = storage().getItem(storageKey);
      if (raw === previous) return;
      const data = JSON.parse(raw);
      if (!data?.days || Object.values(data.days).some(d => R.validate(d.plan) || d.checks.length !== 5 || !Array.isArray(d.trades))) {
        warnStorage();
        return;
      }
      store = data;
      previous = raw;
    } catch { warnStorage(); }
  }
  function save() {
    store.days[session.key] = day;
    store.plan = day.plan;
    if (online) {
      cloud.write(structuredClone(store));
    } else if (storageOK) {
      try {
        previous = JSON.stringify(store);
        storage().setItem(storageKey,previous);
      } catch { warnStorage(); }
    }
    render();
  }
  function sync() {
    if (blocked) return false;
    const current = R.session(), prior = previous;
    load();
    const change = session && session.key !== current.key;
    if (!session || change || previous !== prior) {
      session = current;
      day = store.days[session.key] || R.newDay(store.plan);
      document.querySelectorAll("dialog[open]").forEach(d => d.close());
      render();
      if (change) notify("เริ่มวันเทรดใหม่ เช็กค่าบนแพลตฟอร์ม อีกครั้ง");
      else if (prior !== null) notify("อัปเดตข้อมูลจากอีกแท็บแล้ว");
      return false;
    }
    return true;
  }
  const quotes = [
    ["รอให้เป็น", "เทรดตามแผน"],
    ["ไม่ครบเงื่อนไข", "ก็ไม่เข้า"],
    ["พลาดจังหวะ", "ยังดีกว่าฝืน"],
    ["วางจุดออก", "ก่อนกดเข้า"],
    ["กราฟวิ่งได้", "เราไม่ต้องไล่"],
    ["กำไรเมื่อกี้", "ไม่เปลี่ยนกฎ"],
    ["ยอมตัดขาดทุน", "ไม่ขยับ SL"],
    ["ไม่มีจังหวะ", "ก็พักได้"],
    ["ใจอยากเอาคืน", "ให้ลุกจากจอ"],
    ["ครบตามแผน", "ก็ปิดกราฟ"],
    ["วัดวินัย", "ที่การทำตามแผน"]
  ];
  let quoteDay, quoteIndex;
  $("nextQuote").onclick = () => {
    quoteIndex = (quoteIndex + 1) % quotes.length;
    render();
  };

  const daily=dailyPlan(value=>{
    if(!sync() || ["lost","done"].includes(R.phase(day))) return false;
    day.analysis=value;
    save();
    return true;
  });
  const gold=goldChecklist({
    change:setup=>{
      if(!sync() || ["lost","done"].includes(R.phase(day))) return false;
      day.setup=setup;
      save();
      notify(setup?"บันทึกท่าสำหรับไม้ถัดไปแล้ว":"ยกเลิกท่าที่เลือกแล้ว");
      return true;
    }
  });
  function render() {
    const p = day.plan, s = R.summarize(day), phase = R.phase(day);
    const stopped = phase === "lost" || phase === "done";
    const ready = phase === "ready", lost = phase === "lost";
    const profit = money(R.takeProfit(p));
    const count = day.checks.filter(Boolean).length;
    document.body.dataset.state = phase;
    marketPanel.update(ready,stopped,demo,session.key);
    daily.update(day,store.days,phase,blocked);
    if (!demo) $("demoLink").href="?demo=1&firm="+R.firmOf(p)+"&size="+R.sizeOf(p);
    $("date").dateTime = session.key;
    set("date",formatDay(session.key));
    $("date").title = "วันเทรดตามรอบ 17:00 น. ชิคาโก";
    set("nextSession","เช็กใหม่ " + session.next.toLocaleString("th-TH", {
      timeZone:"Asia/Bangkok",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",hourCycle:"h23"
    }) + " น. เวลาไทย");
    set("status",(demo?"ทดลอง · ":"")+(lost ? "หยุดเทรดแล้ว" : stopped ? "จบวันแล้ว" : ready ? "เช็กครบแล้ว" : "รอเช็กก่อนเทรด"));
    if (quoteDay !== session.key) {
      quoteDay = session.key;
      quoteIndex = (Date.parse(quoteDay) / 86400000) % quotes.length;
    }
    const [lead, end] = lost ? ["ยอมรับผล", "ไม่แก้มือ"] :
      stopped ? ["ครบตามแผน", "พอวันนี้"] : quotes[quoteIndex];
    set("ruleLead",lead);
    set("ruleEnd",end);
    $("nextQuote").hidden = stopped;
    set("reminder",stopped
      ? day.platformLock ? "วันนี้พอแค่นี้ ปิดกราฟแล้วพัก เจอกันวันเทรดถัดไป" : "ไม่มีไม้ถัดไปวันนี้ กด Lock Trading ใน TopstepX ให้ครบทุกพอร์ต"
      : ready ? "รอเฉพาะจังหวะตามแผน ห้ามขยาย SL ห้ามเทรดแก้มือ"
      : "ตั้งค่าความเสี่ยงก่อนเปิดกราฟทุกวัน\nห้ามขยาย SL ห้ามเทรดแก้มือ");
    for (const [id,value] of Object.entries({limitValue:money(p.limit), slValue:money(p.risk), tpValue:profit, rrValue:"1:" + number(p.rr)})) {
      set(id,value);
      $(id).classList.toggle("long",value.length>6);
    }
    platform(p);
    if (demo) {
      set("planNote","โหมดทดลอง · ไม่ต้องเปลี่ยนค่าบนแพลตฟอร์มจริง");
      if(stopped){
        set("reminder","จบรอบทดลองแล้ว กดรีเซ็ตผลทดลองด้านบนเพื่อเริ่มใหม่");
        document.querySelector("#stopped p").textContent="รอบนี้เป็นการจำลองเท่านั้น ไม่ต้องล็อกบัญชีจริง";
        set("lockCaption","จำลองการหยุดเทรดแล้ว");
      }
    }
    set("sizeName",R.label(p));
    set("ddValue",(R.firmOf(p)==="combine" ? "DD เริ่มต้น " : "จาก DD ") + money(p.dd));
    set("pdll",money(p.limit));
    set("pdpt",money(p.goal));
    set("maxTrades",(day.guard?1:p.trades)+" ครั้ง");
    $("arm").hidden=stopped || !!day.guard || day.trades.length>0;
    $("endDay").hidden=stopped;
    $("discipline").hidden=stopped && !day.guard;
    $("guardNote").hidden=!day.guard;
    set("guardNote",day.guard ? "ล็อก 1 ไม้ · "+day.guard.signal+"\nยกเลิกเมื่อ "+day.guard.cancelAt : "");
    if(day.guard){
      set("pdpt","หยุดหลังไม้แรก");
      document.querySelectorAll("#checks .item b")[1].textContent="กติกาจบวัน";
      document.querySelectorAll("#checks .item small")[1].textContent="ชนะ เท่าทุน หรือแพ้ ก็ไม่เปิดไม้ใหม่";
    }
    set("maxContracts",R.firmOf(p)==="ftmo"?R.goldLots(p)+" lot":p.contracts+" MGC");
    set("brRisk","SL " + money(p.risk));
    set("brProfit","TP " + profit);
    set("copies",p.accounts+" พอร์ต");
    set("checkedCount",count + " / 5");
    $("progressBar").style.width = count * 20 + "%";
    checks.forEach((box,i) => {
      box.checked = day.checks[i];
      box.disabled = phase !== "waiting";
    });
    gold.update(day,store.days,stopped);
    drawPerformance(store.days,session.key,p);
    set("wins",s.win);
    set("flat",s.flat);
    set("losses",s.loss);
    set("pnl",s.missing ? "ยังไม่ระบุยอด" : signed(s.net));
    $("pnl").className = s.missing ? "pending" : s.net < 0 ? "red" : s.net > 0 ? "green" : "";
    $("recordButtons").hidden = stopped;
    $("stopped").hidden = !stopped;
    $("winButton").disabled = $("flatButton").disabled = !ready;
    $("lossButton").disabled = stopped;
    $("platformLock").checked = day.platformLock;
    $("addLoss").hidden = !s.missing;
    set("stopTitle",lost ? "บันทึกผลขาดทุนแล้ว • จบการเทรดวันนี้" : s.net >= R.cents(p.goal) ? "ถึงเป้ากำไรวันนี้แล้ว" : "ครบจำนวนไม้ตามแผนแล้ว");
    if(day.ended) set("stopTitle","เลือกจบวันแล้ว");
    else if(day.guard && stopped && !lost) set("stopTitle","ครบ 1 ไม้ตามแผนฝึกวินัย");
    set("actionHint",day.guard ? "จำกัดเฉพาะในเว็บ • ตั้งค่าบนแพลตฟอร์มจริงด้วย" : ready ? "แพ้ครั้งแรกให้หยุดทันที แม้ยังขาดทุนไม่ถึง " + money(p.limit) : "เช็กให้ครบ 5 ข้อก่อนเทรด • แพ้แล้วกดหยุดได้ทันที");
  }

  checks.forEach((box,i) => box.addEventListener("change",() => {
    if (!sync() || R.phase(day) !== "waiting") return render();
    if (i === 4 && !day.checks.slice(0,4).every(Boolean)) {
      box.checked = false;
      notify("เช็ก 4 ข้อแรกให้ครบก่อนยืนยันแผน");
      return;
    }
    day.checks[i] = box.checked;
    save();
    if (i === 4) notify("เช็กครบแล้ว ล็อกแผนวันนี้จนถึงวันเทรดถัดไป");
  }));

  $("arm").onclick=()=>{
    if(!sync() || day.guard || day.trades.length || !["waiting","ready"].includes(R.phase(day))) return;
    const p=day.plan;
    set("guardSummary",R.label(p)+" · SL "+money(p.risk)+" · TP "+money(R.takeProfit(p))+" · สูงสุด "+
      (R.firmOf(p)==="ftmo"?R.goldLots(p)+" lot XAUUSD":p.contracts+" MGC"));
    $("guardForm").reset();
    $("guardDialog").showModal();
  };
  $("guardForm").onsubmit=e=>{
    e.preventDefault();
    if(!sync() || !$("guardDialog").open || day.guard || day.trades.length || day.ended)return;
    const {signal,cancelAt}=e.target.elements;
    if(!signal.value.trim() || !cancelAt.value.trim())return (!signal.value.trim()?signal:cancelAt).focus();
    day.guard={signal:signal.value.trim(),cancelAt:cancelAt.value.trim()};
    day.checks.fill(false);
    $("guardDialog").close();
    save();
  };
  $("endDay").onclick=()=>{if(sync())$("endDialog").showModal();};
  $("confirmEnd").onclick=()=>{
    if(!sync() || !$("endDialog").open || !["waiting","ready"].includes(R.phase(day)))return;
    day.ended=true;
    $("endDialog").close();
    save();
  };
  const initialLabels = [...document.querySelectorAll("#checks .item")].map(n=>n.innerHTML);
  const path = document.querySelector(".path"), stopInfo=document.querySelector("#stopped p");
  const originalPath=path.innerHTML, originalStop=stopInfo.innerHTML;
  function platform(p) {
    const firm=R.firmOf(p), top=firm==="topstep" || firm==="combine", cfd=firm==="ftmo";
    const def=R.firms[firm];
    const rows=[
      ["เพดานขาดทุนส่วนตัว",cfd?"เช็กผลสุทธิรวมสถานะเปิดและค่าใช้จ่าย":"ตรวจระยะห่างจากเส้นขาดทุน EOD ล่าสุด"],
      ["เป้ากำไรส่วนตัว","ถึงเป้าแล้วหยุดตามแผนของวันนี้"],
      cfd?["XAUUSD · ล็อตสูงสุดต่อไม้","ลดล็อตหากความเสี่ยงเกิน SL ที่ตั้งไว้"]:["จำนวนไม้ / สัญญา","ตรวจเพดาน MGC ตามขั้นของบัญชีจริง"],
      ["Stop Loss / Take Profit","ตรวจความเสี่ยงรวมของสถานะก่อนส่งคำสั่ง"],
      ["ยืนยันแผนวันนี้","ตรวจค่าบนแพลตฟอร์มทุกพอร์ตก่อนเริ่ม"]
    ];
    document.querySelectorAll("#checks .item").forEach((n,i)=>{
      if(top) n.innerHTML=initialLabels[i];
      else {n.querySelector("b").textContent=rows[i][0];n.querySelector("small").textContent=rows[i][1];}
    });
    if(top){path.innerHTML=originalPath;stopInfo.innerHTML=originalStop;}
    else {
      path.textContent=def.name+(cfd?" · วันบัญชีเริ่ม 00:00 ปราก":" · DD เลื่อนตามยอดสิ้นวัน");
      stopInfo.textContent="ตรวจสถานะและคำสั่งค้างบนแพลตฟอร์ม ยืนยันว่าหยุดเทรดครบทุกพอร์ต";
    }
    if(firm==="combine") {
      path.textContent="TopstepX · Trading Combine · EOD";
      document.querySelector("#checks .item small").textContent="เช็กระยะถึง MLL ล่าสุดก่อนตั้งเพดานส่วนตัว";
    }
    set("lockCaption",top?"ล็อกใน TopstepX แล้ว":"หยุดเทรดครบทุกพอร์ตแล้ว");
    set("planNote",top?"แผนส่วนตัวต่อพอร์ต ต้องตั้งค่าและล็อกใน TopstepX เอง":
      "บันทึกส่วนตัวตามรอบ 17:00 ชิคาโก • ตรวจรอบและกฎจริงบนแพลตฟอร์ม");
    if(!top && ["lost","done"].includes(R.phase(day)) && !day.platformLock)
      set("reminder","จบการเทรดวันนี้ ตรวจสถานะค้างให้ครบทุกพอร์ต");
  }
  let draftSize;
  const firmSelect=$("firm");
  for (const [id,f] of Object.entries(R.firms)) element(firmSelect,"option",f.name).value=id;
  firmSelect.onchange=()=>{
    const choices=R.sizes(firmSelect.value);
    chooseSize(choices.includes(draftSize)?draftSize:choices[0],true);
  };
  function showPlan(p) {
    draftSize = R.sizeOf(p);
    const firm=R.firmOf(p), def=R.firms[firm];
    firmSelect.value=firm;
    fields.contracts.closest("label").hidden=firm==="ftmo";
    $("goldField").hidden=firm!=="ftmo";
    set("goldLimit",R.goldLots(p)+" lot");
    set("sizeHint",firm==="combine"?"MLL เลื่อนขึ้นตามยอดสิ้นวัน ตรวจเส้นจริงใน TopstepX ระหว่างวัน":firm==="ftmo"?"XAUUSD · สูงสุด "+R.goldLots(p)+" lot ต่อไม้ · ลดได้ตามระยะ SL":
      (firm==="topstep"?"DD คงที่":"DD เริ่มต้นแบบเลื่อนสิ้นวัน")+" · ปัด MGC ลง");
    $("rulesLink").href=def.url;
    $("sizes").replaceChildren();
    for (const size of R.sizes(firm)) {
      const b=element($("sizes"),"button",size+"K");
      b.type="button"; b.value=size;
      b.onclick=()=>{if(draftSize!==size) chooseSize(size);};
    }
    for (const button of $("sizes").children)
      button.setAttribute("aria-pressed",Number(button.value)===draftSize);
    R.keys.forEach(k => { fields[k].value = p[k]; });
    refreshPlan();
    set("savePlan","บันทึกแผน "+draftSize+"K");
  }
  function chooseSize(size,changed=false) {
    const firm=firmSelect.value;
    if ((fields.disabled || changed) && firm===R.firmOf(day.plan) && size===R.sizeOf(day.plan)) return showPlan(day.plan);
    const accounts = fields.accounts.valueAsNumber;
    showPlan(R.preset(size,changed ? (firm===R.firmOf(day.plan)?day.plan.accounts:1) : (Number.isInteger(accounts) && accounts>0 ? accounts : 1),firm));
  }
  $("resetPreset").onclick=()=>chooseSize(draftSize);
  $("sizePicker").onclick = $("editPlan").onclick = () => {
    if (!sync()) return;
    const locked = !!day.guard || R.phase(day) !== "waiting";
    showPlan(day.plan);
    $("resetPreset").hidden=locked;
    $("fields").disabled = locked;
    $("savePlan").hidden = locked;
    set("settingsTitle",locked ? "แผนวันนี้" : "ตั้งค่าแผน");
    set("settingsHelp",locked ? "วันนี้ล็อกที่ "+R.label(day.plan)+" ดูตัวอย่างขนาดอื่นได้ เปลี่ยนได้วันเทรดถัดไป" :
      "เลือกขนาดเพื่อคำนวณใหม่ ปรับตัวเลขได้ก่อนบันทึก เมื่อเปลี่ยนแผนต้องเช็กใหม่ 5 ข้อ");
    refreshPlan();
    $("settingsDialog").showModal();
    $("settingsDialog").scrollTop=0;
  };
  function readPlan() {
    return {firm:firmSelect.value,sizeK:draftSize,...Object.fromEntries(R.keys.map(k => [k,fields[k].valueAsNumber]))};
  }
  function refreshPlan() {
    const p = readPlan();
    $("planError").hidden = true;
    R.keys.forEach(k => fields[k].removeAttribute("aria-invalid"));
    set("tpPreview",p.risk>0 && p.rr>=2 ? money(R.takeProfit(p))+" (1:"+ number(p.rr)+")" : "ขั้นต่ำ 1:2");
  }
  planForm.oninput = refreshPlan;
  planForm.onsubmit = e => {
    e.preventDefault();
    if (!sync() || day.guard || R.phase(day) !== "waiting") return;
    const p = readPlan(), error = R.validate(p);
    if (error) {
      const [k,message] = error;
      set("planError",message);
      $("planError").hidden = false;
      fields[k].setAttribute("aria-invalid","true");
      fields[k].focus();
      return;
    }
    if (p.firm!==R.firmOf(day.plan) || draftSize!==R.sizeOf(day.plan) || R.keys.some(k => p[k] !== day.plan[k])) {
      const priorAnalysis=day.analysis;
      day = R.newDay(p);
      if(priorAnalysis)day.analysis={...priorAnalysis,flags:[]};
      save();
      notify(demo?"บันทึกแผนทดลองแล้ว":"บันทึกแผนแล้ว ตรวจค่าบนแพลตฟอร์มก่อนเทรด");
    }
    $("settingsDialog").close();
  };

  const trades = {
    win:["บันทึกไม้ชนะ","ใส่กำไรสุทธิต่อพอร์ตหลังหักค่าธรรมเนียม","กำไรสุทธิ ($)","บันทึกกำไร"],
    flat:["บันทึกไม้เท่าทุน","ยืนยันผลสุทธิ $0.00 หลังหักค่าธรรมเนียม หากติดลบให้บันทึกว่าแพ้","","ยืนยันเท่าทุน"],
    loss:["ยืนยันหยุดเทรดวันนี้","เมื่อยืนยันจะบันทึกไม้เพิ่มไม่ได้จนถึงวันเทรดถัดไป ต้องหยุดเทรดบนแพลตฟอร์มเองด้วย","ขาดทุนสุทธิต่อพอร์ต ($) ระบุภายหลังได้","ยืนยันว่าแพ้และหยุดวันนี้"],
    fill:["ระบุยอดขาดทุนจริง","บันทึกยอดสุทธิหลังหักค่าธรรมเนียม สถานะหยุดเทรดจะคงเดิม","ยอดขาดทุน ($)","บันทึกยอดขาดทุน"]
  };
  function openTrade(type) {
    if (!sync()) return;
    kind = type;
    const tradeReview=daily.snapshot();
    set("setupTrade",type==="fill"?"":[gold.label(day.setup),daily.description(tradeReview)].filter(Boolean).join(" · ")||"ไม่ได้ระบุท่า · บันทึกผลตามจริงได้");
    tradeForm.reset();
    $("tradeError").hidden = true;
    ["tradeTitle","tradeHelp","inputTitle","saveTrade"].forEach((id,i) => set(id,trades[kind][i]));
    $("amountLabel").hidden = kind === "flat";
    $("noteLabel").hidden = kind === "fill";
    $("saveTrade").className = "action " + (kind === "loss" ? "danger" : "primary");
    amount.min = kind === "win" ? "0.01" : "-99999999";
    if(demo && type==="loss") set("tradeHelp","จำลองการหยุดเทรด รีเซ็ตผลทดลองได้โดยไม่กระทบบัญชีจริง");
    $("tradeDialog").showModal();
    if (kind === "win" || kind === "fill") amount.focus();
  }
  $("lossButton").onclick = () => openTrade("loss");
  $("winButton").onclick = () => openTrade("win");
  $("flatButton").onclick = () => openTrade("flat");
  $("addLoss").onclick = () => openTrade("fill");
  $("platformLock").onchange = () => {
    if (!sync()) return;
    day.platformLock = $("platformLock").checked;
    save();
  };
  tradeForm.onsubmit = e => {
    e.preventDefault();
    if (!sync() || !$("tradeDialog").open) return;
    const phase = R.phase(day);
    const fill = kind === "fill";
    if (fill ? phase!=="lost" : phase!=="ready" && !(kind==="loss" && phase==="waiting")) return;
    let value = 0;
    if (kind !== "flat") {
      if (kind === "loss" && !amount.value && !amount.validity.badInput) value = null;
      else {
        const raw = amount.valueAsNumber;
        if (!Number.isFinite(raw) || !raw || !amount.validity.valid || Math.abs(raw)>99999999) {
          $("tradeError").hidden = false;
          set("tradeError",kind==="win" ? "กรอกกำไรมากกว่า 0 ทศนิยมไม่เกิน 2 ตำแหน่ง" : "ระบุยอดขาดทุนที่ไม่ใช่ 0 ทศนิยมไม่เกิน 2 ตำแหน่ง");
          amount.focus();
          return;
        }
        value = R.cents(kind==="win" ? raw : -Math.abs(raw));
      }
    }
    if (fill) {
      const loss = day.trades.find(t => t.kind==="loss" && t.value===null);
      if (!loss) return;
      loss.value = value;
    } else {
      day.trades.push({kind,value,review:daily.snapshot(),setup:day.setup||null,note:tradeForm.elements.note.value.trim(),time:new Date().toISOString()});
      day.setup=null;
      if(day.analysis)day.analysis.flags=[];
    }
    $("tradeDialog").close();
    save();
    if (R.phase(day)==="lost" || R.phase(day)==="done") {
      window.scrollTo({top:0,behavior:"instant"});
    } else notify("บันทึกผลเทรดแล้ว");
  };

  const labels = {win:"ชนะ",flat:"เท่าทุน",loss:"แพ้"};
  const sessions = () => Object.keys(store.days).sort().reverse().filter(k => store.days[k].trades.length);
  function element(parent,tag,text,cls="") {
    const n = document.createElement(tag);
    n.textContent = text;
    n.className = cls;
    parent.append(n);
    return n;
  }
  $("historyButton").onclick = () => {
    sync();
    const dates = sessions(), log = $("historyList");
    log.replaceChildren();
    const all = dates.flatMap(k=>store.days[k].trades);
    const s = R.summarize({trades:all});
    $("exportButton").hidden = !all.length;
    set("historySummary",all.length ?
      all.length + " ไม้  ·  ชนะ " + number(s.win/all.length*100) + "%  ·  " + (s.missing ? "ยังระบุยอดไม่ครบ" : "สุทธิ " + signed(s.net)) :
      "ยังไม่มีผลเทรด เมื่อบันทึกไม้แรก ประวัติจะแสดงที่นี่");
    for (const k of dates) {
      const entry = store.days[k];
      element(log,"h3",formatDay(k)+" · "+R.label(entry.plan));
      if(entry.guard) element(log,"div","แผน 1 ไม้ · "+entry.guard.signal+" · ยกเลิกเมื่อ "+entry.guard.cancelAt,"history-time");
      for (const t of [...entry.trades].reverse()) {
        const item = element(log,"div","","history-item");
        const detail = element(item,"div",labels[t.kind]);
        element(detail,"span",new Date(t.time).toLocaleTimeString("th-TH",{hour:"2-digit",minute:"2-digit",timeZone:"Asia/Bangkok"})+" น. ไทย","history-time");
        if(t.review)element(detail,"small",daily.description(t.review),"history-time");
        if (gold.label(t.setup)) element(detail,"small",gold.label(t.setup),"setupTag");
        if (t.note) element(detail,"small",t.note);
        element(item,"b",t.value===null ? "ไม่ระบุยอด" : signed(t.value),t.kind==="win" ? "green" : t.kind==="loss" ? "red" : "");
      }
    }
    $("historyDialog").showModal();
  };
  $("exportButton").onclick = () => {
    const rows = [["Trading day","Timestamp UTC","Result","Net USD","SL","TP","RR","PDLL","DD","Accounts","Note","Portfolio USD","Program","Setup","Daily review","SMT","Divergence","FIX","1 SD","Price","GAX","Flip","Max Pain","Call Wall","Put Wall","News","H4"]];
    for (const k of sessions().reverse()) {
      const {trades,plan:p} = store.days[k];
      for (const t of trades) {
        const note = /^[=+@\-\t\r]/.test(t.note) ? "'"+t.note : t.note;
        rows.push([k,t.time,t.kind,t.value===null ? "" : t.value/100,p.risk,R.takeProfit(p),p.rr,p.limit,p.dd,p.accounts,note,R.sizeOf(p)*1000,R.firms[R.firmOf(p)].name,gold.label(t.setup),...daily.csv(t.review)]);
      }
    }
    const csv = rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\ufeff",csv],{type:"text/csv;charset=utf-8"}));
    const link = document.createElement("a");
    link.href = url;
    link.download = (demo?"TradeGuard-DEMO-":"TradeGuard-")+session.key+".csv";
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
  };

  document.querySelectorAll(".close").forEach(b => b.onclick = () => b.closest("dialog").close());
  window.addEventListener("storage",sync);
  window.addEventListener("pageshow",sync);
  document.addEventListener("visibilitychange",sync);
  setInterval(sync,15000);
  if (demo) {
    document.body.classList.add("demo");
    document.title="ทดลอง • TradeGuard";
    $("accountBtn").hidden=$("demoLink").hidden=true;
    $("resetDemo").hidden=$("exitDemo").hidden=$("demoInfo").hidden=false;
    set("syncStatus","โหมดทดลอง");
    const firm=R.firmOf({firm:params.get("firm")});
    const size=R.sizeOf({firm,sizeK:Number(params.get("size"))});
    store.plan=R.preset(size,firm==="topstep"?5:1,firm);
    blocked=false;
    sync();
    $("resetDemo").onclick=()=>{
      if(!confirm("ล้างประวัติทดลองทั้งหมด เช็กลิสต์ และการล็อกในแท็บนี้ โดยคงแผนทดลองไว้? ข้อมูลจริงจะไม่เปลี่ยน"))return;
      const plan=day.plan;
      store={days:{},plan};
      session=R.session();
      day=R.newDay(plan);
      save();
      notify("รีเซ็ตแล้ว เริ่มทดลองรอบใหม่ได้เลย");
    };
    return;
  }
  const cloud = startCloud(storageKey, (data, locked) => {
    blocked = locked;
    marketPanel.pause(locked);
    for (const id of ["editPlan","sizePicker","daily","gold","checks","discipline","recordButtons","stopped","historyButton"]) $(id).inert = locked;
    if (data !== undefined) {
      online = data !== null;
      store = data || {days:{}};
      session = previous = null;
      sync();
    } else if (locked) {
      document.querySelectorAll("dialog[open]:not(#accountDialog)").forEach(d=>d.close());
    }
  });
})();
