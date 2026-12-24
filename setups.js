"use strict";
function goldChecklist({change}) {
  const $=id=>document.getElementById(id);
  const types=["W2 / M2","W3 / M3","Order Block","Engulfing","Day Sweep","Break & Retest","FVG"];
  const frames=["M1","M5","M15","M30","H1","H4","D1"];
  const title=(k,s)=>k<2?(s?"M":"W")+(k+2):types[k];
  function label(t) {
    if(!t || !Number.isInteger(t.k) || !types[t.k] || ![0,1].includes(t.s) || !frames.includes(t.tf))return "";
    return title(t.k,t.s)+" · "+(t.s?"SELL":"BUY")+" · "+t.tf;
  }
  function content(k,s) {
    const [a,b,dir,outside,inside,prior,now,level,priorDay]=s?
      ["ยอด","ฐาน","ลง","เหนือ","ใต้","เขียว","แดง","แนวต้าน","High วันก่อน"]:
      ["ฐาน","ยอด","ขึ้น","ใต้","เหนือ","แดง","เขียว","แนวรับ","Low วันก่อน"];
    const close=s?"ต่ำกว่า":"สูงกว่า", invalid="ยกเลิกเมื่อราคาปิด"+outside;
    return [
      ["Sweep แล้วกลับผ่าน Neckline",
       "ระบุ"+a+"แรกและเส้น Neckline ที่"+b+"ตรงกลาง",
       (s?"ยอดสองกวาดเหนือยอดแรก แล้วปิดกลับใต้ระดับเดิม":"ฐานสองกวาดใต้ฐานแรก แล้วปิดกลับเหนือระดับเดิม"),
       "แท่งยืนยันปิด"+close+" Neckline ตามแผน",
       invalid+a+"สอง หรือกวาดแล้วไม่กลับเข้ากรอบ"],
      [s?"ยอดสองต่ำลง · Lower High":"ฐานสองยกสูง · Higher Low",
       "เห็น"+a+"แรกและ"+b+"ที่เป็น Neckline",
       a+"สองอยู่"+inside+a+"แรก โดยไม่กวาดจุดเดิม",
       "แท่งยืนยันปิด"+close+" Neckline",
       invalid+a+"สองก่อนยืนยัน"],
      ["แท่งสวนทางสุดท้าย → เบรกโครงสร้าง (BOS) → ย้อนทดสอบโซน",
       "ระบุแท่ง"+prior+"สุดท้ายก่อนราคาวิ่ง"+dir+"แรง",
       "ราคาปิดทะลุ"+b+"ก่อนหน้า เกิด BOS",
       "ราคาย้อนเข้าโซน OB แล้วปิดออกทาง"+dir+"อีกครั้ง",
       invalid+"ขอบไกลของ OB · ใช้ช่วง High–Low ของแท่งเป็นโซน"],
      ["M15 ขึ้นไป · เทียบราคาเปิด–ปิด ไม่รวมไส้เทียน",
       "ราคาอยู่ใกล้"+level+"ที่กำหนดไว้ก่อน",
       "เนื้อแท่ง"+now+"คลุมเนื้อแท่ง"+prior+"ก่อนหน้าทั้งหมด",
       "แท่งยืนยันปิดแล้วบนกรอบเวลา M15 ขึ้นไป",
       invalid+(s?"จุดสูงสุด":"จุดต่ำสุด")+"ของคู่แท่ง หรือกลืนแค่ไส้"],
      [priorDay+" → กวาดระดับ → ปิดกลับเข้ากรอบ",
       "ขีดเส้น "+priorDay+" จากวันเต็มตามเวลาแพลตฟอร์ม",
       "ไส้เทียนกวาด"+outside+"เส้น แล้วแท่งปิดกลับเข้ากรอบเดิม",
       "มีแท่งถัดไปปิด"+close+(s?" Low":" High")+" ของแท่งกวาด",
       invalid+"ปลายไส้ที่กวาด หรือราคายืนอยู่นอกกรอบ"],
      ["ทะลุระดับเดิม → ย้อนทดสอบ → ยืนได้",
       "ระบุ"+(s?"แนวรับ":"แนวต้าน")+"ที่ราคาเคยทดสอบ",
       "แท่งเบรกปิด"+close+"ระดับเดิม ไม่ใช่แค่ไส้ทะลุ",
       "ราคาย้อนแตะแล้วปิดฝั่ง"+(s?"ล่าง":"บน")+"ของเส้นเดิม",
       "ยกเลิกเมื่อราคากลับไปปิดในกรอบเดิม"],
      ["Fair Value Gap · ช่องว่างระหว่างไส้แท่ง 1 และ 3",
       "เห็นสามแท่งติดกัน แท่งกลางเคลื่อน"+dir+"ชัดเจน",
       s?"High แท่ง 3 ต่ำกว่า Low แท่ง 1":"Low แท่ง 3 สูงกว่า High แท่ง 1",
       "ราคาย้อนแตะช่องว่างแล้วปิดออกทาง"+dir,
       invalid+"ขอบไกลของช่องว่าง หรือไส้แท่ง 1 และ 3 ซ้อนกัน"]
    ][k];
  }
  // Screen coordinates for bullish examples. Reflect all OHLC values for sells.
  function example(k,s) {
    const sets=[
      [58,83,111,144,133,102,82,99,120,151,158,123,95,70,47,30],
      [58,91,133,171,140,109,82,99,117,133,141,116,92,70,47,30],
      [113,91,80,103,127,145,167,127,84,54,76,107,139,114,79,51],
      [44,60,85,73,92,118,99,130,144,164,117,98,106,76,60,45],
      [63,79,101,118,103,114,137,128,139,119,87,101,73,54,60,36],
      [152,127,108,128,141,117,108,126,105,65,57,78,96,71,50,34],
      [165,148,165,148,132,145,129,72,53,42,63,89,104,80,68,45]
    ];
    const data=sets[k], y=v=>s?214-v:v, x=i=>18+22*i;
    const mint="#52e1bc", red="#ff758a", gold="#f5c874", violet="#b79bff", shade=s?red:mint;
    let back="",body="",front="";
    const line=(i,j,v,name,c=gold)=>{
      back+='<path d="M'+x(i)+' '+y(v)+'H'+x(j)+'" stroke="'+c+'" stroke-dasharray="4 4"/>';
      if(name)front+='<text x="341" y="'+(y(v)+4)+'" fill="'+c+'">'+name+'</text>';
    };
    const zone=(i,a,b,name,c)=>{
      back+='<rect x="'+(x(i)-10)+'" y="'+Math.min(y(a),y(b))+'" width="'+(346-x(i))+'" height="'+Math.abs(a-b)+'" fill="'+c+'" fill-opacity=".13" stroke="'+c+'" stroke-opacity=".55" rx="3"/>';
      front+='<text x="341" y="'+(y((a+b)/2)+4)+'" fill="'+c+'">'+name+'</text>';
    };
    const tag=(i,v,str,below=true)=>{
      const q=y(v),sign=(below?1:-1)*(s?-1:1);
      front+='<circle cx="'+x(i)+'" cy="'+q+'" r="3.5" fill="'+gold+'"/><text x="'+x(i)+'" y="'+(q+sign*16+4)+'" text-anchor="middle" fill="'+gold+'">'+str+'</text>';
    };
    for(let a=27;a<214;a+=40)back+='<path d="M5 '+a+'H438" stroke="#272938"/>';
    let bars=data.slice(1).map((c,i)=>{
      const o=k===3&&i===9?168:data[i];
      return {o,c,h:Math.min(o,c)-[6,8,5][i%3],l:Math.max(o,c)+[7,4,6][i%3]};
    });
    if(k<2){
      bars[2].l=k?180:150;bars[3].l=k?175:147;
      bars[5].h=72;bars[6].h=78;bars[9].l=k?148:177;bars[10].l=k?145:164;
      if(!k){bars[8].c=143;bars[9].o=143;bars[9].c=138;bars[10].o=138;bars[8].l=149;}
      line(5,14.5,72,"Neckline",violet);line(2,14.5,bars[2].l,s?"High 1":"Low 1");
      tag(2,bars[2].l,"1");tag(9,bars[9].l,k?(s?"2 · LH":"2 · HL"):"2 · Sweep");
      front+='<path d="M'+x(2)+' '+bars[2].l+' L'+x(5)+' 72 L'+x(9)+' '+bars[9].l+' L'+x(14)+' 30" '+(s?'transform="translate(0 214) scale(1 -1)"':'')+' fill="none" stroke="#fff" stroke-opacity=".52" stroke-dasharray="3 4"/>';
    } else if(k===2){
      zone(5,bars[5].h,bars[5].l,"OB",shade);
      line(1,14.5,72,"BOS",violet);bars[1].h=72;bars[11].l=153;tag(11,153,"Retest");
    } else if(k===3){
      zone(8,144,164,"Body 1",gold);tag(9,175,"Engulf");bars[9].l=175;
      back+='<rect x="'+(x(8)-11)+'" y="'+Math.min(y(100),y(181))+'" width="44" height="81" rx="6" fill="none" stroke="'+shade+'"/>';
      line(1,14.5,173,s?"Resistance":"Support",violet);
    } else if(k===4){
      line(0,14.5,149,s?"PDH":"PDL");bars[8].l=177;tag(8,177,"Sweep");line(8,14.5,bars[8].h,"Confirm",violet);
    } else if(k===5){
      bars[2].h=bars[5].h=100;bars[11].l=103;
      line(1,14.5,100,"Retest");tag(8,bars[8].h,"Break",false);tag(11,103,"Hold");
    } else {
      zone(5,bars[7].l,bars[5].h,"FVG",violet);
      tag(5,bars[5].l,"1");tag(6,bars[6].l,"2");tag(7,bars[7].h,"3",false);tag(11,bars[11].l,"Retest");
    }
    bars.forEach(({o,c,h,l},i)=>{
      const color=y(c)<y(o)?mint:red;
      body+='<path d="M'+x(i)+' '+y(h)+'V'+y(l)+'" stroke="'+color+'" stroke-width="1.6"/><rect x="'+(x(i)-6)+'" y="'+Math.min(y(o),y(c))+'" width="12" height="'+Math.abs(c-o)+'" fill="'+color+'" rx="1.6"/>';
    });
    return '<svg viewBox="0 0 438 214" role="img" aria-label="'+title(k,s)+' '+(s?"Sell":"Buy")+'">'+back+body+front+'</svg>';
  }
  let k=0,s=0,day,days,stopped,priorCount,priorSetup;
  const tf=$("goldTF"), body=$("goldBody"), buttons=[];
  const draft=()=>({k,s,tf:tf.value});
  const press=(el,on)=>el.setAttribute("aria-pressed",String(on));
  function progress(){
    const checked=$("goldSteps").querySelectorAll(":checked").length;
    $("goldCount").textContent=checked+" / 4";
    $("useSetup").disabled=stopped||checked!==4;
    $("useSetup").textContent=stopped?"จบวันแล้ว · ดูภาพได้":label(day.setup)===label(draft())?"ยืนยันแล้ว ✓":"ยืนยันสำหรับไม้นี้";
    $("clearSetup").hidden=stopped||!label(day.setup);
  }
  function display(){
    const info=content(k,s);
    for(const opt of tf.options)opt.disabled=k===3&&frames.indexOf(opt.value)<2;
    if(k===3&&frames.indexOf(tf.value)<2)tf.value="M15";
    buttons.forEach((btn,i)=>press(btn,i===k));
    press($("sideBuy"),!s);press($("sideSell"),!!s);
    $("setupName").textContent=label(draft());
    $("setupName").style.color=s?"var(--red)":"var(--green)";
    $("goldExample").innerHTML=example(k,s);
    $("goldCaption").textContent=info[0];
    $("goldInvalid").textContent=info[4];
    const seen=Object.values(days).flatMap(d=>d.trades).filter(t=>label(t.setup)===label(draft()));
    $("goldStats").textContent="เคยบันทึกท่านี้ในกรอบเวลานี้ "+seen.length+" ไม้";
    const plan=day.plan, cap=RiskPlan.firmOf(plan)==="ftmo"?RiskPlan.goldLots(plan)+" lot":plan.contracts+" MGC";
    const steps=[...info.slice(1,4),"กำหนด SL แล้ว เสี่ยงไม่เกิน $"+plan.risk+" · ไม่เกิน "+cap+" · R:R อย่างน้อย 1:"+plan.rr];
    $("goldSteps").replaceChildren();
    steps.forEach(text=>{
      const row=document.createElement("label"), box=document.createElement("input");
      box.type="checkbox";box.disabled=stopped;box.checked=label(draft())===label(day.setup);
      box.onchange=()=>{
        if(!box.checked && label(draft())===label(day.setup)){
          const keep=[...$("goldSteps").querySelectorAll("input")].map(n=>n.checked);
          if(change(null))$("goldSteps").querySelectorAll("input").forEach((n,i)=>n.checked=keep[i]);
          else display();
        }
        progress();
      };
      row.append(box,document.createTextNode(text));$("goldSteps").append(row);
    });
    progress();
  }
  function expand(on) {
    body.hidden=!on;
    $("openGold").setAttribute("aria-expanded",String(on));
    $("openGold").textContent=on?"ย่อภาพ ▴":"ดูทุกท่า ▾";
    if(on)display();
  }
  types.forEach((name,i)=>{
    const b=document.createElement("button");b.textContent=name;b.onclick=()=>{if(k!==i){k=i;display();}};
    buttons.push(b);$("goldTypes").append(b);
  });
  $("openGold").onclick=()=>expand(body.hidden);
  $("quickBuy").onclick=()=>{k=0;s=0;expand(true);};
  $("quickSell").onclick=()=>{k=0;s=1;expand(true);};
  $("sideBuy").onclick=()=>{if(s){s=0;display();}};
  $("sideSell").onclick=()=>{if(!s){s=1;display();}};
  tf.onchange=display;
  $("clearSetup").onclick=()=>{if(change(null))display();};
  $("useSetup").onclick=()=>{
    if(!stopped && $("goldSteps").querySelectorAll(":checked").length===4 && change(draft()))expand(false);
  };
  function update(entry,all,done){
    const changed=day!==entry || stopped!==done || priorCount!==entry.trades.length || priorSetup!==label(entry.setup);
    day=entry;days=all;stopped=done;priorCount=entry.trades.length;priorSetup=label(entry.setup);
    const selected=label(day.setup);
    $("setupSummary").textContent=done?"จบวันแล้ว · เปิดดูภาพทบทวนได้":selected?"✓ ไม้ถัดไป  "+selected:"เลือกท่าก่อนเข้าไม้ · มีภาพทั้ง BUY และ SELL";
    if(changed && selected){k=entry.setup.k;s=entry.setup.s;tf.value=entry.setup.tf;}
    if(changed && !body.hidden)display();
  }
  return {update,label};
}
