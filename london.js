"use strict";
const LondonSweep=(()=>{
  const el=id=>document.getElementById(id);
  const demo=new URLSearchParams(location.search).get("demo")==="1";
  const storage=()=>demo?sessionStorage:localStorage;
  let key="tradeguard:london:v1",instrument="MNQ";
  const clock=new Intl.DateTimeFormat("en-GB",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
  const parts=d=>Object.fromEntries(clock.formatToParts(d).map(p=>[p.type,p.value]));
  const dateKey=p=>p.year+"-"+p.month+"-"+p.day;
  const mins=p=>Number(p.hour)*60+Number(p.minute);
  const hhmm=m=>String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0");
  const weekday=d=>new Date(d+"T12:00:00Z").getUTCDay();
  const validPrice=v=>Number.isFinite(v)&&v>0&&v<=1e7&&Number.isInteger(v*4);
  const validBar=b=>[b.h,b.l,b.c].every(validPrice)&&b.h>=b.c&&b.c>=b.l;
  const price=x=>x.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
  // Strict break, strict close inside. Keep first excursion and first re-entry separate.
  function analyze(day){
    const result={};
    for(const side of ["high","low"]){
      const hi=side==="high",level=day[side],factor=hi?1:-1;
      let touch=null,breach=null,sweep=null,peak=0;
      for(const b of day.bars){
        const delta=factor*((hi?b.h:b.l)-level);
        if(delta===0)touch??=b.t;
        if(delta>0){breach??=b.t;peak=Math.max(peak,delta)}
        if(breach!==null&&b.c<day.high&&b.c>day.low)sweep??=b.t;
      }
      result[side]={touch,breach,sweep,peak};
    }
    for(const field of ["breach","sweep"]){
      const x=result.high[field],y=result.low[field];
      result[field]=x===y?(x===null?"none":"both"):y===null||(x!==null&&x<y)?"high":"low";
    }
    return result;
  }
  function parseCSV(raw,step,start){
    const lines=raw.replace(/^\uFEFF/,"").trim().split(/\r?\n/);
    const split=l=>l.split(",").map(s=>s.trim().replace(/^"|"$/g,""));
    const cols=split(lines.shift()).map(x=>x.toLowerCase());
    const ids=["time","high","low","close"].map(k=>cols.indexOf(k));
    if(ids.includes(-1))throw Error("ต้องมีคอลัมน์ time,high,low,close");
    const groups=new Map();
    for(const line of lines){
      if(!line.trim())continue;
      const row=split(line),[ts,h,l,c]=ids.map(i=>row[i]);
      const stamp=/^\d{10}(\d{3})?$/.test(ts)?Number(ts)*(ts.length===10?1000:1):/(Z|[+-]\d\d:?\d\d)$/i.test(ts)?Date.parse(ts):NaN;
      if(!Number.isFinite(stamp)||stamp%60000)throw Error("เวลาเปิดแท่งต้องเป็น Unix หรือ ISO 8601 พร้อมเขตเวลา");
      const p=parts(new Date(stamp)),d=dateKey(p),t=mins(p);
      if(![2,4].includes(weekday(d))||t<120||t>=960)continue;
      if(t%step)throw Error("ช่วงแท่งในไฟล์ไม่ตรงกับ M"+step);
      if(!groups.has(d))groups.set(d,new Map());
      const b={t,h:Number(h),l:Number(l),c:Number(c)};
      if(!validBar(b)||groups.get(d).has(t))throw Error("พบราคาที่ไม่ตรง tick หรือเวลาซ้ำใน "+d);
      groups.get(d).set(t,b);
    }
    const complete=[],partial=[];
    for(const [date,map] of groups){
      const bars=[...map.values()].sort((a,b)=>a.t-b.t);
      const london=bars.filter(b=>b.t<300),ny=bars.filter(b=>b.t>=start);
      if(london.length!==180/step||ny.length!==(960-start)/step){partial.push(date);continue}
      const high=Math.max(...london.map(b=>b.h)),low=Math.min(...london.map(b=>b.l));
      if(high<=low){partial.push(date);continue}
      const before=bars.filter(b=>b.t>=300&&b.t<start);
      complete.push({date,high,low,step,start,bars:ny,pre:before.length===(start-300)/step?[before.some(b=>b.h>high),before.some(b=>b.l<low)]:null});
    }
    return {complete,partial};
  }
  const root=el("london");
  root.innerHTML=`<summary>NY × London <span>ดูว่า High หรือ Low ถูกกวาดก่อน</span></summary>
  <div class="ldTop"><div><b>London 02:00–05:00 ET</b><p id="ldTime"></p></div>
  <div class="ldTabs"><button id="ldManual" aria-pressed="true">ตรวจแท่ง</button><button id="ldBT" aria-pressed="false">ทดสอบ CSV</button></div></div>
  <div class="ldGrid">
    <label>กรอบเวลา<select id="ldTF"><option value="1">M1</option><option value="5" selected>M5</option></select></label>
    <label>เริ่มนับ NY (ET)<select id="ldStart"><option value="570">09:30</option><option value="510">08:30</option></select></label>
    <label id="ldDateLabel">วันที่นิวยอร์ก<input id="ldDate" type="date"></label>
  </div>
  <div id="ldForm">
    <p>ใช้แท่งที่ปิดแล้วจาก <span data-nq>MNQ</span> สัญญาเดียวกัน · กรอกตามเวลาเปิดแท่ง ET ก่อน 16:00 น.</p>
    <div class="ldGrid"><label>London High<input id="ldH" placeholder="High สูงสุด" type="number" step="0.25"></label><label>London Low<input id="ldL" placeholder="Low ต่ำสุด" type="number" step="0.25"></label></div>
    <div class="ldGrid"><label>เวลา ET<input type="time" id="ldT" value="09:30"></label><label>NY High<input id="ldBH" type="number" step="0.25"></label><label>NY Low<input id="ldBL" type="number" step="0.25"></label><label>NY Close<input id="ldBC" type="number" step="0.25"></label></div>
    <div class="nyRow"><button id="ldAdd">เพิ่มแท่ง / ตรวจผล</button><button id="ldUndo">ลบแท่งล่าสุด</button><button id="ldExample">ลองตัวอย่าง</button><button id="ldClear">เริ่มใหม่</button><button id="ldSave">บันทึกวัน</button></div>
    <p id="ldWarn" role="status"></p>
    <div id="ldVerdict"></div><div id="ldVisual"></div><div id="ldSides"></div>
    <p id="ldNote"></p>
    <details><summary>ประวัติที่บันทึกในเบราว์เซอร์นี้</summary><div id="ldHistory"></div></details>
  </div>
  <div hidden id="ldCsv">
    <p>เลือก CSV แท่ง <span data-nq>MNQ</span> ทั้งวัน มีคอลัมน์ time, high, low, close เวลาเปิดแท่งแบบ Unix หรือ ISO พร้อมเขตเวลา เช่น 2027-01-05T09:30:00-05:00 เลือก M1/M5 ให้ตรงกับไฟล์</p>
    <input id="ldFile" type="file" accept=".csv,text/csv" aria-label="ไฟล์ CSV"><div id="ldStats" role="status"></div>
    <p>คำนวณในเครื่องเฉพาะ อ. และ พฤ. ข้ามวันที่แท่ง London หรือ NY ไม่ครบ รวมวันปิดเร็ว · เปอร์เซ็นต์เป็นความถี่ในตัวอย่าง ไม่ใช่อัตราชนะ</p>
  </div>
  <details><summary>ดูอัตโนมัติบน TradingView · Pine v6</summary>
    <p>เปิด <span data-nq>MNQ</span> M1 หรือ M5 พร้อมข้อมูลนอกเวลาตลาดให้ครบ London วางสคริปต์ใน Pine Editor แล้วเลือก Add to chart ตั้ง Alert สำหรับ London sweep ได้ ข้อมูลที่หน่วงยังคงหน่วงตามต้นทาง ใช้ใน TopstepX โดยตรงไม่ได้</p>
    <button id="ldCopy">คัดลอก Pine Script</button> <a href="london.pine" download>ดาวน์โหลดไฟล์</a>
    <textarea id="ldCode" aria-label="โค้ด Pine" readonly hidden></textarea>
  </details>
  <details><summary>วิธีอ่านและตั้งเตือนบน TopstepX</summary>
    <p>1. หลัง 05:00 ET ทำเครื่องหมายไส้เทียนสูงสุดและต่ำสุดของช่วง London ตามแผนนี้ ตั้ง Create Alert สองระดับใน TopstepX ตรวจด้วยว่าระหว่าง 05:00 ถึงเริ่ม NY เคยผ่านระดับนั้นแล้วหรือยัง</p>
    <p>2. แตะพอดียังไม่นับ ทะลุอย่างน้อย 0.25 จุดแล้วปิดกลับภายในกรอบจึงนับ Sweep จะปิดกลับแท่งเดิมหรือแท่งถัดไปก็ได้ ถ้าทะลุสองด้านในแท่งเดียว ลำดับภายในแท่งไม่ชัด ให้ดู M1 เพิ่ม</p>
    <p>3. แยกทดสอบว่าหลัง Sweep เกิดการเปลี่ยนโครงสร้าง (MSS) หรือมี SMT กับ <span data-es>MES</span> หรือไม่ การกวาดด้านหนึ่งไม่ยืนยันว่าราคาจะไปถึงอีกด้าน</p>
    <p>ส่วนนี้ใช้ราคาที่ป้อนหรือ CSV แยกจากตัวอ่านภาพและสมุดเทรด ไม่ส่งคำสั่งและไม่รับราคาสดอัตโนมัติ</p>
  </details>`;
  const field=id=>el("ld"+id),val=id=>field(id).valueAsNumber;
  let bars=[],example=false,run=0;
  const names={none:"ยังไม่มี",both:"ทั้งคู่ในแท่งเดียว",high:"High",low:"Low"};
  const step=()=>Number(field("TF").value),start=()=>Number(field("Start").value);
  const base=()=>({date:field("Date").value,high:val("H"),low:val("L"),step:step(),start:start(),bars});
  const valid=d=>d.date&&validPrice(d.high)&&validPrice(d.low)&&d.high>d.low;
  function zone(){
    const d=field("Date").value;
    if(!d)return;
    const offset=12-Number(parts(new Date(d+"T12:00:00Z")).hour);
    const local=t=>hhmm((t+(7+offset)*60)%1440);
    field("Time").textContent="ไทย "+local(120)+"–"+local(300)+" · NY "+local(start())+"–"+local(960)+" วันถัดไป"+([2,4].includes(weekday(d))?"":" · นอกวันตามแผน");
  }
  const at=t=>t===null?"—":hhmm(t);
  function render(){
    const d=base(),r=analyze(d);
    field("Undo").disabled=!bars.length;
    field("Save").disabled=!valid(d)||!bars.length||example;
    field("Visual").replaceChildren();field("Sides").replaceChildren();
    field("Verdict").textContent=(example?"ตัวอย่างจำลอง · ":"")+(bars.length?"ทะลุก่อน "+names[r.breach]+"  /  ปิดกลับก่อน "+names[r.sweep]:"รอแท่ง NY · ไม่ได้เชื่อมราคาสด");
    field("Note").textContent="";
    if(!valid(d)||!bars.length)return;
    const incomplete=bars.some((b,i)=>b.t!==d.start+i*d.step);
    field("Note").textContent=(incomplete?"ข้อมูลมีช่วงขาด · ระบุลำดับได้เฉพาะแท่งที่กรอก":"ถึงแท่ง "+at(bars.at(-1).t)+" ET")+" · "+bars.length+" แท่ง"+(r.breach==="both"?" · ไม่ทราบลำดับภายในแท่ง":"");
    for(const k of ["high","low"]){
      const a=r[k],node=document.createElement("div");
      node.className=k;
      const heading=document.createElement("b");
      heading.textContent="London "+(k==="high"?"High":"Low")+" · "+price(d[k]);
      const result=document.createElement("p");
      result.textContent=a.breach===null?(a.touch===null?"ยังไม่แตะ":"แตะ "+at(a.touch)):"ทะลุ "+at(a.breach)+" · "+(a.sweep===null?"ยังไม่ปิดกลับ":"Sweep "+at(a.sweep))+" · เกินสูงสุด "+a.peak+" จุด";
      node.append(heading,result);field("Sides").append(node);
    }
    const top=Math.max(d.high,...bars.map(b=>b.h)),bottom=Math.min(d.low,...bars.map(b=>b.l));
    const y=p=>18+112*(top-p)/(top-bottom),x=i=>30+500*(i+.5)/bars.length;
    const band=(k,c)=>'<path d="M12 '+y(d[k])+'H545" stroke="'+c+'" stroke-dasharray="5 4"/><text x="550" y="'+(y(d[k])+4)+'" fill="'+c+'">'+k.toUpperCase()+'</text>';
    const mark=(b,i)=>'<path stroke="#9b9aba" stroke-width="2" d="M'+x(i)+' '+y(b.h)+'V'+y(b.l)+'"/><circle cx="'+x(i)+'" cy="'+y(b.c)+'" r="3" fill="#e7e4fc"><title>'+at(b.t)+' ET · '+price(b.c)+'</title></circle>';
    field("Visual").innerHTML='<svg viewBox="0 0 605 152" role="img" aria-label="ช่วงสูงต่ำและจุดปิดของแท่งตามลำดับที่กรอก">'+band("high","#ff8994")+band("low","#54e7ba")+bars.map(mark).join("")+'</svg>';
  }
  function clear(){
    remember();bars=[];example=false;field("Warn").textContent="";
    for(const id of ["BH","BL","BC"])field(id).value="";
    field("T").value=hhmm(start());zone();render();
  }
  field("Date").value=dateKey(parts(new Date()));
  function warn(s){field("Warn").textContent=s}
  field("Add").onclick=()=>{
    if(example)return warn("กดเริ่มใหม่ก่อนกรอกข้อมูลจริง");
    const d=base(),[h,m]=field("T").value.split(":").map(Number);
    const b={t:h*60+m,h:val("BH"),l:val("BL"),c:val("BC")};
    if(!valid(d))return warn("ตรวจวันที่และกรอบ London ให้ High สูงกว่า Low ราคาต้องตรงขั้น 0.25");
    if(!validBar(b))return warn("ตรวจราคาทีละ 0.25 และให้ Close อยู่ระหว่าง Low กับ High");
    if(!Number.isInteger(b.t)||b.t<start()||b.t>=960||b.t%step()||b.t<=bars.at(-1)?.t)return warn("ใช้เวลาเปิดแท่งถัดไปในช่วง NY ที่ตรงกับกรอบเวลา");
    bars.push(b);warn("");render();
    field("T").value=hhmm(b.t+step());
    for(const id of ["BH","BL","BC"])field(id).value="";
  };
  field("Clear").onclick=()=>{
    if(!example&&bars.length&&!confirm("ล้างแท่งที่กำลังตรวจ? บันทึกเดิมยังอยู่"))return;
    field("H").value=field("L").value="";clear();
  };
  field("Undo").onclick=()=>{
    const b=bars.pop();if(!b)return;
    field("T").value=at(b.t);field("BH").value=b.h;field("BL").value=b.l;field("BC").value=b.c;
    if(!bars.length&&example){field("H").value=field("L").value="";clear()}
    warn("");render();
  };
  field("Example").onclick=()=>{
    if(bars.length&&!confirm("แทนแท่งที่กรอกด้วยตัวอย่าง?"))return;
    clear();example=true;field("H").value=20050;field("L").value=20000;
    bars=[[20029,20003,20009],[20011,19994,19998],[20020,19997,20012],[20046,20010,20042]].map(([h,l,c],i)=>({h,l,c,t:start()+step()*i}));
    field("T").value=at(start()+4*step());render();
  };
  function saved(){try{return JSON.parse(storage().getItem(key)||"{}")}catch{return {}}}
  function history(){
    const list=field("History");list.replaceChildren();
    for(const [id,d] of Object.entries(saved()).sort().reverse()){
      const row=document.createElement("div");row.className="nyRow";
      const open=document.createElement("button"),remove=document.createElement("button");
      open.textContent=d.date+" · M"+d.step+" · "+at(d.start)+" · "+names[analyze(d).sweep];
      open.onclick=()=>{
        if(bars.length&&!confirm("เปิดข้อมูลที่บันทึกแทนแท่งปัจจุบัน?"))return;
        field("Date").value=d.date;field("Start").value=d.start;field("TF").value=d.step;clear();
        field("H").value=d.high;field("L").value=d.low;bars=d.bars;field("T").value=at(bars.at(-1).t+d.step);render();
      };
      remove.textContent="ลบ";remove.onclick=()=>{if(confirm("ลบบันทึกนี้?")){const data=saved();delete data[id];storage().setItem(key,JSON.stringify(data));history()}};
      row.append(open,remove);list.append(row);
    }
    if(!list.children.length)list.textContent="ยังไม่มีบันทึก";
  }
  field("Save").onclick=()=>{
    const d=base(),data=saved(),id=[d.date,d.step,d.start].join("/");
    if(!valid(d)||!bars.length||example)return;
    if(data[id]&&!confirm("บันทึกทับวันและช่วงเวลาเดิม?"))return;
    data[id]=d;
    try{storage().setItem(key,JSON.stringify(data));history();warn(demo?"บันทึกในแท็บทดลองแล้ว":"บันทึกในเบราว์เซอร์นี้แล้ว")}catch{warn("บันทึกไม่ได้ ตรวจพื้นที่จัดเก็บ")}
  };
  for(const id of ["H","L"])field(id).oninput=render;
  const prior={};
  function remember(){for(const id of ["TF","Start","Date"])prior[id]=field(id).value}
  for(const id of ["TF","Start","Date"])field(id).onchange=()=>{
    if(bars.length&&!example&&!confirm("เปลี่ยนวันหรือช่วงเวลาจะล้างแท่งที่กรอก ต้องการดำเนินการต่อไหม?")){field(id).value=prior[id];return}
    remember();
    field("Stats").replaceChildren();field("File").value="";run++;
    clear();field("H").value=field("L").value="";
  };
  function tab(csv){
    field("Time").hidden=csv;
    field("Csv").hidden=!csv;field("Form").hidden=field("DateLabel").hidden=csv;
    field("Manual").setAttribute("aria-pressed",String(!csv));field("BT").setAttribute("aria-pressed",String(csv));
  }
  field("Manual").onclick=()=>tab(false);field("BT").onclick=()=>tab(true);
  field("File").onchange=async()=>{
    const file=field("File").files[0],seq=++run,stats=field("Stats");
    stats.replaceChildren();if(!file)return;
    try{
      if(file.size>15000000)throw Error("ใช้ไฟล์ไม่เกิน 15 MB");
      stats.textContent="กำลังตรวจแท่ง…";
      const raw=await file.text();if(seq!==run)return;
      const {complete,partial}=parseCSV(raw,step(),start());
      const rows=complete.map(d=>({...d,result:analyze(d)})).sort((a,b)=>b.date.localeCompare(a.date));
      stats.textContent="ครบ "+rows.length+" วัน · ข้าม "+partial.length+" วัน";
      if(!rows.length)return;
      for(const [code,title] of [[2,"อังคาร"],[4,"พฤหัสฯ"]]){
        const group=rows.filter(d=>weekday(d.date)===code);if(!group.length)continue;
        const line=document.createElement("p");
        line.textContent=title+" "+group.length+" วัน · "+Object.keys(names).map(k=>{
          const n=group.filter(d=>d.result.sweep===k).length;
          return (k==="none"?"ไม่กวาด":names[k])+" "+n+" ("+(100*n/group.length).toFixed(0)+"%)";
        }).join(" · ");stats.append(line);
      }
      const table=document.createElement("table");
      table.innerHTML="<tr><th>วัน NY</th><th>โดนก่อน NY</th><th>ทะลุก่อน</th><th>ปิดกลับก่อน</th><th>High Sweep</th><th>Low Sweep</th></tr>";
      for(const d of rows){
        const tr=table.insertRow(),r=d.result;
        for(const val of [d.date,d.pre?["—","High","Low","ทั้งคู่"][+d.pre[0]+2*d.pre[1]]:"ข้อมูลขาด",names[r.breach],names[r.sweep],at(r.high.sweep),at(r.low.sweep)])tr.insertCell().textContent=val;
      }
      stats.append(table);
    }catch(e){stats.textContent=e.message}
  };
  field("Copy").onclick=async()=>{
    const button=field("Copy"),code=field("Code");
    try{
      const r=await fetch("london.pine");
      if(!r.ok)throw Error();
      code.value=await r.text();
      if(!code.value.startsWith("//@version=6"))throw Error();
    }catch{button.textContent="ใช้ลิงก์ดาวน์โหลดไฟล์";return}
    try{await navigator.clipboard.writeText(code.value);button.textContent="คัดลอกแล้ว"}
    catch{code.hidden=false;code.select();button.textContent="กด Ctrl+C"}
  };
  clear();history();
  function switchTo(next){
    if(next===instrument)return true;
    if(bars.length&&!example&&!confirm("สลับสัญญาจะล้างแท่ง London ที่กรอกไว้ในหน้าปัจจุบัน ดำเนินการต่อไหม?"))return false;
    instrument=next;key="tradeguard:london:v1"+(next==="MNQ"?"":":"+next);
    run++;field("File").value="";field("Stats").replaceChildren();field("H").value=field("L").value="";
    clear();history();return true;
  }
  return {analyze,parseCSV,switchTo};
})();
