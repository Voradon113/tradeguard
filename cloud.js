"use strict";
function startCloud(localKey, apply) {
  const $ = id=>document.getElementById(id);
  const dialog = $("accountDialog"), form = $("loginForm"), message = $("accountMsg");
  const url = "https://oqknksxxwicfjuotimsd.supabase.co";
  const key = "sb_publishable_KX42QioTj4cPf9_ITLRHvw_8hshxkLc";
  let db, user, rev = 0, pending, busy = false, ready = false, stalled = false;
  let backupKey, conflict = false;
  function status(text, mode="") {
    $("syncStatus").textContent = text;
    $("syncStatus").dataset.mode = mode;
  }
  function valid(data) {
    return data && data.days && typeof data.days==="object" && !Array.isArray(data.days) &&
      (!data.plan || !RiskPlan.validate(data.plan)) && Object.entries(data.days).every(([date,d])=>
        /^\d{4}-\d{2}-\d{2}$/.test(date) && d?.plan && !RiskPlan.validate(d.plan) &&
        Array.isArray(d.checks) && d.checks.length===5 && d.checks.every(x=>typeof x==="boolean") &&
        Array.isArray(d.trades) && d.trades.every(t=>["win","flat","loss"].includes(t?.kind) &&
          (t.value===null || Number.isSafeInteger(t.value)) && typeof t.note==="string"));
  }
  function canonical(value) {
    return JSON.stringify(value, (_,v)=> v && typeof v==="object" && !Array.isArray(v)
      ? Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])) : v);
  }
  function read(k) {
    try {return JSON.parse(localStorage.getItem(k));} catch {return null;}
  }
  function controls() {
    $("importLocal").disabled = busy || stalled;
    $("importLocal").hidden = !ready || !!rev || !!pending || !valid(read(localKey));
    $("backupCloud").hidden = !read(backupKey) && !pending;
    $("logoutCloud").disabled = !!pending || busy;
    $("refreshCloud").disabled = busy;
  }
  function write(payload) {
    pending = payload;
    status("กำลังบันทึก…");
    controls();
    flush();
  }
  function backup() {
    try {localStorage.setItem(backupKey, JSON.stringify(pending));return true;}
    catch {return false;}
  }
  async function flush() {
    if (!user || busy || document.hidden && !pending && ready) return;
    busy = true;
    controls();
    try {
      const table = () => db.from("tradeguard_state");
      if (!pending) {
        const {data,error} = await table().select("revision").eq("user_id",user.id).maybeSingle();
        if (error) throw error;
        if (!pending && (!ready || rev !== (data?.revision || 0) || stalled)) {
          const row = data ? await table().select("payload,revision").eq("user_id",user.id).single() : {data:null};
          if (row.error || row.data && !valid(row.data.payload)) throw Error("Invalid sync response");
          if (!pending) {
            rev = row.data?.revision || 0;
            ready = true;
            apply(row.data?.payload || {days:{}},false);
          }
        }
      }
      while (pending) {
        const payload = pending;
        const request = rev ? table().update({payload,revision:rev+1}).eq("user_id",user.id).eq("revision",rev)
                            : table().insert({payload});
        const {data,error} = await request.select("revision").maybeSingle();
        if (error && error.code!=="23505") throw error;
        if (!data) {
          const row = await table().select("payload,revision").eq("user_id",user.id).single();
          if (row.error || !valid(row.data.payload)) throw Error("Conflict");
          if (canonical(row.data.payload) === canonical(payload)) {
            rev = row.data.revision;
            if (pending === payload) pending = null;
            continue;
          }
          {
            if (!backup()) throw Error("Backup unavailable");
            rev = row.data.revision;
            conflict = true;
            message.textContent = "อีกเครื่องบันทึกก่อน หน้านี้แสดงข้อมูลบนคลาวด์แล้ว โปรดตรวจสำเนาที่เก็บในเครื่องและบันทึกรายการที่ขาดอีกครั้ง";
            apply(row.data.payload,false);
            if (!dialog.open) dialog.showModal();
          }
          pending = null;
        } else {
          rev = data.revision;
          if (pending === payload) pending = null;
        }
      }
      stalled = false;
      apply(undefined,false);
      status(conflict ? "มีรายการซ้ำซ้อน • ตรวจสำเนาในบัญชี" : "ซิงก์แล้ว • " + new Date().toLocaleTimeString("th-TH"),conflict?"warn":"ok");
    } catch {
      stalled = true;
      if (pending) backup();
      apply(undefined,true);
      status(pending ? "ยังส่งไม่สำเร็จ • อย่าปิดหน้านี้ กำลังลองใหม่" : "ยังซิงก์ไม่ได้ • พักการแก้ไข กำลังลองใหม่","warn");
    } finally { busy = false; controls(); }
  }
  $("accountBtn").onclick = () => {
    if (user) controls();
    dialog.showModal();
  };
  dialog.addEventListener("close",()=>form.reset());
  $("refreshCloud").onclick = () => {dialog.close();flush();};
  $("backupCloud").onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(pending||read(backupKey))],{type:"application/json"}));
    a.download = "TradeGuard-unsynced.json";
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),3000);
    conflict=false;
  };
  $("importLocal").onclick = () => {
    const data=read(localKey);
    if (busy || stalled || !ready || rev || pending || !valid(data)) return;
    if (!confirm("นำแผนและประวัติ "+Object.keys(data.days).length+" วันไปยัง "+user.email+" บน Supabase โดยเก็บต้นฉบับไว้ในเครื่อง?")) return;
    dialog.close();
    apply(data,false);
    write(data);
  };
  $("logoutCloud").onclick = async () => {
    if (pending || busy) return;
    const {error}=await db.auth.signOut({scope:"local"});
    if (error) message.textContent="ออกจากระบบไม่สำเร็จ ลองอีกครั้ง";
    else location.reload();
  };
  form.onsubmit = async e=>{
    e.preventDefault();
    const signup=e.submitter?.value==="signup";
    const credentials={email:form.elements.email.value.trim(),password:form.elements.password.value};
    message.textContent="กำลังเชื่อมต่อ…";
    const buttons=[...form.querySelectorAll("button")];
    buttons.forEach(b=>b.disabled=true);
    try {
      const {data,error}=signup ? await db.auth.signUp({
        ...credentials, options:{emailRedirectTo:"https://voradon113.github.io/tradeguard/index.html"}
      }) : await db.auth.signInWithPassword(credentials);
      if (error) {
        message.textContent = error.status===429 ? "ขอหลายครั้งเกินไป กรุณารอสักครู่" :
          error.code==="email_not_confirmed" ? "กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ" :
          signup ? "สมัครไม่ได้ ตรวจอีเมลและรหัสผ่าน หรือลองเข้าสู่ระบบ" : "เข้าสู่ระบบไม่ได้ ตรวจอีเมล รหัสผ่าน และอินเทอร์เน็ต";
      } else if (!data.session) message.textContent="เปิดอีเมลเพื่อยืนยันบัญชี แล้วกลับมาเข้าสู่ระบบ หากเคยสมัครแล้วให้ใช้รหัสเดิม";
      else location.reload();
    } finally {buttons.forEach(b=>b.disabled=false);}
  };
  async function init() {
    apply(undefined,true);
    const linkError = new URLSearchParams(location.hash.slice(1)).get("error_code");
    db=window.supabase.createClient(url,key);
    const {data,error}=await db.auth.getSession();
    if(error) throw error;
    user=data.session?.user;
    $("accountBtn").disabled=false;
    db.auth.onAuthStateChange((event,session)=>{
      if(event!=="INITIAL_SESSION" && session?.user?.id!==user?.id) {
        if(pending) backup();
        apply(undefined,true);
        location.reload();
      }
    });
    if(!user) {
      apply(null,false);
      status("เก็บในเครื่องนี้เท่านั้น");
      $("accountBtn").textContent="เข้าสู่ระบบเพื่อซิงก์";
      if (linkError) {
        message.textContent=linkError==="otp_expired" ? "ลิงก์หมดอายุหรือถูกใช้แล้ว หากยืนยันอีเมลแล้ว ให้เข้าสู่ระบบด้วยรหัสเดิม" : "ยืนยันอีเมลไม่ได้ กรุณาตรวจลิงก์ล่าสุดในอีเมล";
        history.replaceState(null,"",location.pathname);
        dialog.showModal();
      }
      return;
    }
    backupKey="tradeguard:backup:"+user.id;
    $("accountHelp").textContent=user.email+"\nใช้บัญชีนี้บนทุกอุปกรณ์ ระบบตรวจข้อมูลใหม่ทุก 10 วินาที";
    if(read(backupKey)) message.textContent="พบสำเนาที่เคยส่งไม่สำเร็จในเครื่องนี้";
    form.hidden=true;
    $("member").hidden=false;
    status("กำลังโหลดข้อมูลบัญชี…");
    await flush();
    window.addEventListener("beforeunload",e=>{if(pending){e.preventDefault();e.returnValue="";}});
    window.addEventListener("online",flush);
    document.addEventListener("visibilitychange",flush);
    setInterval(flush,10000);
  }
  init().catch(()=>status("เปิดระบบซิงก์ไม่ได้ • กรุณาโหลดหน้าใหม่","warn"));
  return {write};
}

