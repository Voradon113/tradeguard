"use strict";
function goldChecklist({change}) {
  const $=id=>document.getElementById(id);
  const types=["W2 / M2","W3 / M3","Order Block","Engulfing","Day Sweep","Break & Retest","FVG","Classic Divergence","Hidden Divergence","SMT · Gold / Silver"];
  // Existing journal records use stable numeric IDs, independent of the menu layout.
  const smcStart=types.length,reaperId=13,topicBar=$("goldTopics");
  const smcReady=typeof SmcSetups!=="undefined";
  if(smcReady)types.push(...SmcSetups.names.map(n=>"SMC "+n));
  else $("quickSmc").hidden=topicBar.querySelector('[data-topic="smc"]').hidden=true;
  const reaperReady=typeof ReaperLessons!=="undefined";
  if(!reaperReady)$("quickReaper").hidden=topicBar.querySelector('[data-topic="reaper"]').hidden=true;
  const topicOf=id=>id===reaperId?"reaper":id>=smcStart?"smc":id>=7?"compare":"price";
  const frames=["M1","M5","M15","M30","H1","H4","D1"];
  const title=(k,s)=>k<2?(s?"M":"W")+(k+2):types[k];
  function label(t) {
    if(t?.k===reaperId && t.s===0 && t.tf==="M1")return "Reaper · BUY · M1 → 5s";
    if(!t || !Number.isInteger(t.k) || !types[t.k] || ![0,1].includes(t.s) || !frames.includes(t.tf))return "";
    const name=t.k===9?"SMT · "+(t.nq?(t.silver?"ES":"NQ"):t.micro?(t.silver?"MES":"MNQ"):(t.silver?"XAG":"XAU"))+" Sweep":title(t.k,t.s);
    return name+" · "+(t.s?"SELL":"BUY")+" · "+t.tf+(t.k===0&&t.five?" · 1–5":"")+(t.k>=smcStart&&t.sweep?" · Sweep":"");
  }
  function divergence(k,s,reverse) {
    const smt=k===9, hidden=k===8;
    const extended=s?"ยอดสูงขึ้น (HH)":"ฐานต่ำลง (LL)";
    const contained=s?"ยอดต่ำลง (LH)":"ฐานสูงขึ้น (HL)";
    const level=s?"High":"Low";
    const confirm=s?"ปิดต่ำกว่าฐานย่อย":"ปิดสูงกว่ายอดย่อย";
    if(smt && NyDesk.mnq())return [ "SMT · "+NyDesk.root()+" กับ "+NyDesk.peer()+" เทียบ "+level+" ในกรอบเวลาเดียวกัน","ตรวจเดือนสัญญาและเวลาแท่งของทั้งสองกราฟให้ตรงกัน",(reverse?NyDesk.peer():NyDesk.root())+" กวาด "+level+" เดิม แต่อีกตลาดยังไม่กวาด",NyDesk.root()+" "+confirm+" หลังเกิดความต่าง","ยกเลิกเมื่อทั้งคู่กวาดระดับเดิมหรือข้อมูลไม่ตรงเวลา"];
    if(smt) return [
      "SMT · XAUUSD กับ XAGUSD เทียบ "+level+" ของแต่ละคู่ในช่วงเวลาเดียวกัน",
      "ใช้กรอบเวลาเดียวกัน แท่งปิดตรงกัน และแหล่งราคาเดียวกันทั้งสองกราฟ",
      (reverse?"เงิน":"ทอง")+" กวาด "+level+" เดิม แต่"+(reverse?"ทอง":"เงิน")+"ไม่กวาด "+level+" ของตัวเอง",
      "ทอง"+confirm+" หลังเกิดความต่าง ตามแผนยืนยัน",
      "ตัดตัวอย่างนี้ออกหากทั้งคู่กวาดระดับเดิม หรือข้อมูลคนละเวลา"
    ];
    const asset=NyDesk.mnq()?NyDesk.root():"ทอง";
    return [
      (hidden?"Hidden · ดูการพักตัวตามแนวโน้ม":"Classic · ดูโอกาสกลับตัว")+" เทียบราคา "+asset+" กับ RSI ที่จุด 1 และ 2",
      (hidden?(s?"แนวโน้มลง · ":"แนวโน้มขึ้น · "):"หลังราคา"+(s?"ขึ้น":"ลง")+" · ")+asset+" ทำ"+(hidden?contained:extended),
      "RSI ทำ"+(hidden?extended:contained)+" ที่เวลาเดียวกับสองจุดบนราคา",
      "รอแท่ง "+asset+" "+confirm+" ตามแผน ไม่ใช้ RSI อย่างเดียว",
      "ข้ามหากจุดเทียบคนละรอบสวิง แท่งยังไม่ปิด หรือไม่มีการยืนยันจากราคา"
    ];
  }
  function compareChart(k,s,reverse) {
    const smt=k===9, firstBreak=k===7 || (smt&&!reverse);
    const x=i=>20+22*i;
    const panel=(offset,breaks,name,color,osc)=>{
      const a=breaks?86:109, b=breaks?109:86;
      const values=[32,42,54,49,a-20,a,a-18,54,44,51,65,59,b-18,b,b-24,54,30,21];
      const y=v=>offset+27+(s?128-v:v);
      const code=breaks?(s?"HH":"LL"):(s?"LH":"HL");
      let g='<text x="12" y="'+(offset+19)+'" fill="'+color+'" font-size="16">'+name+'</text>';
      for(const v of [36,64,92])g+='<path d="M12 '+y(v)+'H426" stroke="#292c3b"/>';
      if(osc) {
        g+='<polyline fill="none" stroke="'+color+'" stroke-width="2.8" stroke-linejoin="round" points="'+values.map((v,i)=>x(i)+','+y(v)).join(' ')+'"/>';
      } else {
        for(let i=1;i<values.length;i++){
          const v=values[i],o=values[i-1], c=y(v)<y(o)?"#52e1bc":"#ff758a";
          const low=i===5||i===13?v+10:Math.max(o,v)+4;
          g+='<path d="M'+x(i)+' '+y(Math.min(o,v)-5)+'V'+y(low)+'" stroke="'+c+'" stroke-width="1.6"/><rect x="'+(x(i)-6)+'" y="'+Math.min(y(o),y(v))+'" width="12" height="'+Math.abs(o-v)+'" fill="'+c+'" rx="1.5"/>';
        }
      }
      const v1=y(a+(osc?0:10)),v2=y(b+(osc?0:10));
      g+='<path d="M'+x(5)+' '+v1+'H352" stroke="'+color+'" opacity=".52" stroke-dasharray="5 5"/><path d="M'+x(5)+' '+v1+'L'+x(13)+' '+v2+'" stroke="'+color+'" stroke-width="2.4"/>';
      for(const [i,v] of [[5,v1],[13,v2]])g+='<circle cx="'+x(i)+'" cy="'+v+'" r="4.5" fill="'+color+'" stroke="#101119" stroke-width="1.5"/>';
      g+='<text x="364" y="'+(v2+5)+'" fill="'+color+'" font-size="16">'+code+'</text>';
      return g;
    };
    let grid='<path d="M10 175H428" stroke="#424457"/>';
    for(const i of [5,13])grid+='<path d="M'+x(i)+' 27V333" stroke="#62667e" stroke-dasharray="3 5"/><text text-anchor="middle" x="'+x(i)+'" y="19" fill="#e5e5f2">'+(i===5?"1":"2")+'</text>';
    return '<svg viewBox="0 0 438 344" role="img" aria-label="'+divergence(k,s,reverse).slice(0,3).join(' · ')+'">'+grid+panel(0,firstBreak,NyDesk.mnq()?NyDesk.root():"XAUUSD","#f7c776",false)+panel(177,!firstBreak,smt?(NyDesk.mnq()?NyDesk.peer():"XAGUSD"):"RSI",smt?"#b6d9ff":"#c9a4ff",!smt)+'</svg>';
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
  function fiveChart(sell){
    const y=v=>sell?v:320-v, x=i=>12+14*i;
    const points=[201,172,138,108,74,90,116,130,120,144,129,102,110,78,68,98,126,176,197,215,191,168,158,183,215,262,299];
    const accents=["#bbabff","#85ccff","#ffcd7b","#85ccff","#ffcd7b"];
    const pins=[[4,64,-24],[9,150,24],[14,38,-22],[19,224,23],[22,147,-24]];
    const direction=sell?"SELL":"BUY", ink=sell?"#ff8795":"#57e4bc";
    let svg='<svg viewBox="0 0 460 320" role="img" aria-label="'+(sell?"M2 SELL":"W2 BUY")+' กฎ 1 ถึง 5 ลำดับตามเช็กลิสต์"><title>1 Swing · 2 Neckline · 3 Sweep · 4 Break · 5 Retest</title>';
    for(let i=0;i<8;i++)svg+='<path d="M0 '+(20+40*i)+'h460" stroke="#242637"/>';
    function text(x,v,t,color,anchor="middle"){
      svg+='<text x="'+x+'" y="'+y(v)+'" text-anchor="'+anchor+'" dominant-baseline="central" fill="'+color+'" style="font-size:16px;font-weight:650">'+t+'</text>';
    }
    function level(i,v,to,color){
      svg+='<path d="M'+x(i)+' '+y(v)+'H'+to+'" stroke="'+color+'" stroke-width="1.5" stroke-dasharray="5 4"/>';
    }
    level(4,64,225,accents[2]);level(9,150,457,accents[1]);
    level(24,126,457,"#ff8998");level(24,297,457,"#55dfbc");
    svg+='<rect x="334" y="'+Math.min(y(126),y(183))+'" width="96" height="57" fill="#fa6079" opacity=".09"/><rect x="334" y="'+Math.min(y(183),y(297))+'" width="96" height="114" fill="#48daba" opacity=".09"/>';
    points.forEach((c,i)=>{
      const o=points[i-1]??219,hi=({4:64,14:38,22:147})[i]??Math.min(o,c)-4,lo=({9:150,19:224})[i]??Math.max(o,c)+5;
      const color=y(c)<y(o)?"#40d6b1":"#fb7185";
      svg+='<path d="M'+x(i)+' '+y(hi)+'V'+y(lo)+'" stroke="'+color+'" stroke-width="1.6"/><rect x="'+(x(i)-4.5)+'" y="'+Math.min(y(o),y(c))+'" width="9" height="'+Math.abs(o-c)+'" rx="1.5" fill="'+color+'"/>';
    });
    text(249,39,"Sweep",accents[2]);text(402,165,"Neckline",accents[1]);
    text(218,205,"Break",accents[1]);text(321,94,"Retest",accents[4]);
    text(412,109,"SL", "#ff8998");text(407,184,direction,ink);text(413,280,"TP","#55dfbc");
    pins.forEach(([i,v,d],j)=>{
      svg+='<g class="rulePin"><path d="M'+x(i)+' '+y(v)+'V'+y(v+d)+'" stroke="'+accents[j]+'"/><circle cx="'+x(i)+'" cy="'+y(v+d)+'" r="13" fill="'+accents[j]+'"/>';
      text(x(i),v+d,j+1,"#12131e");svg+='</g>';
    });
    return svg+'</svg>';
  }
  const fiveSteps=sell=>sell?[
    "หา High แรก แล้วขีดเส้นที่ยอด",
    "ใช้ Low ระหว่างสองยอดเป็น Neckline",
    "ยอดที่สองกวาด High ข้อ 1 แล้วปิดกลับลงมา",
    "แท่งปิดต่ำกว่า Neckline ไม่ใช่แค่ไส้หลุด",
    "ราคาย้อนทดสอบแนวรับเดิมเป็นแนวต้าน แล้วปิดกลับลง"
  ]:[
    "หา Low แรก แล้วขีดเส้นที่ฐาน",
    "ใช้ High ระหว่างสองฐานเป็น Neckline",
    "ฐานที่สองกวาด Low ข้อ 1 แล้วปิดกลับขึ้นมา",
    "แท่งปิดเหนือ Neckline ไม่ใช่แค่ไส้ทะลุ",
    "ราคาย้อนทดสอบแนวต้านเดิมเป็นแนวรับ แล้วปิดกลับขึ้น"
  ];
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
  const silver=$("smtLead");
  const sweep=$("smcSweep"),isSmc=()=>topicOf(k)==="smc";
  const draft=()=>k===reaperId?{k,s:0,tf:"M1"}:({k,s,tf:tf.value,...(k===0?{five:true}:{}),...(k===9?{silver:silver.value==="XAG",micro:NyDesk.mnq(),nq:NyDesk.root()==="NQ"}:{}),...(isSmc()?{sweep:sweep.checked}:{})});
  const viewer=$("reaperLesson"), lesson=$("reaperDialog");
  let slide=0;
  function showSlide(index){
    const {frames}=ReaperLessons;
    slide=Math.min(frames.length-1,Math.max(0,index));
    const f=frames[slide];
    $("reaperThumb").src="reaper/charts/"+f.n+".jpg";
    $("reaperThumb").alt=f.title;
    $("reaperFrame").textContent=f.n+" / "+frames.length+"  ·  "+f.tf+"  ·  "+f.caption;
    $("reaperPrev").disabled=slide===0;
    $("reaperNext").disabled=slide===frames.length-1;
    $("reaperNext").title=slide===7?"เปิดผลย้อนหลังภาพ 9":"ภาพถัดไป";
  }
  function openLesson(index,plan=false){
    showSlide(index);
    lesson.showModal();
    // Read these values at script startup. Waiting for every thumbnail to load
    // would reset a slide or close a quiz the user has already opened.
    viewer.dataset.slide=String(slide);
    viewer.dataset.plan=String(plan);
    if(!viewer.hasAttribute("src")){
      const demo=new URLSearchParams(location.search).get("demo")==="1";
      viewer.src="reaper/index.html?embed=1&v=2"+(demo?"&demo=1":"");
    }else viewer.contentWindow.ReaperStudy?.open(slide,plan);
  }
  $("reaperPrev").onclick=()=>showSlide(slide-1);
  $("reaperNext").onclick=()=>showSlide(slide+1);
  $("openReaperStudy").onclick=$("reaperChart").onclick=()=>openLesson(slide);
  $("openReaperCalc").onclick=()=>openLesson(slide,true);
  $("closeReaper").onclick=()=>lesson.close();
  lesson.onclose=()=>{
    const index=viewer.contentWindow.ReaperStudy?.index();
    if(Number.isInteger(index))showSlide(index);
  };
  silver.onchange=display;
  function stats(){
    const current=label(draft());
    const seen=Object.values(days).flatMap(d=>d.trades).filter(t=>label(t.setup)===current&&t.instrument===NyDesk.root());
    let summary="เคยบันทึกท่านี้ในกรอบเวลานี้ "+seen.length+" ไม้";
    if(k===reaperId&&!seen.length)summary="ยังไม่มีบันทึกท่า Reaper · กดเลขภาพเพื่อดูตัวอย่าง";
    else if((isSmc()||k===reaperId)&&smcReady)summary=SmcSetups.stats(seen);
    $("goldStats").textContent=summary;
  }
  sweep.onchange=()=>{
    $("setupName").textContent=label(draft());
    stats();
    progress();
  };
  const press=(el,on)=>el.setAttribute("aria-pressed",String(on));
  function progress(){
    const checked=$("goldSteps").querySelectorAll(":checked").length;
    const boxes=$("goldSteps").querySelectorAll("input");
    $("goldExample").querySelectorAll(".rulePin").forEach((pin,i)=>pin.classList.toggle("seen",boxes[i].checked));
    $("goldCount").textContent=k===0?(checked-Number(boxes[5].checked))+" / 5"+(boxes[5].checked?" · SL ✓":""):checked+" / "+boxes.length;
    $("useSetup").disabled=stopped||checked!==boxes.length;
    $("useSetup").textContent=stopped?"จบวันแล้ว · ดูภาพได้":label(day.setup)===label(draft())?"ยืนยันแล้ว ✓":"ยืนยันสำหรับไม้นี้";
    $("clearSetup").hidden=stopped||!label(day.setup);
  }
  function display(){
    const topic=topicOf(k),reaper=k===reaperId;
    for(const btn of topicBar.children)press(btn,btn.dataset.topic===topic);
    $("goldTypes").hidden=topic!=="price";
    $("compareTypes").hidden=topic!=="compare";
    $("smcTypes").hidden=topic!=="smc";
    $("reaperGuide").hidden=!reaper;
    for(const id of ["goldControls","goldExample","goldCaption","goldDisclaimer"])$(id).hidden=reaper;
    press($("quickReaper"),reaper&&!body.hidden);
    $("smtControl").hidden=k!==9;
    const smc=isSmc()?SmcSetups.lesson(k-smcStart,s):null;
    $("smcGuide").hidden=$("smcSweepRow").hidden=!smc;
    press($("quickSmc"),!!smc&&!body.hidden);
    if(smc){
      sweep.disabled=stopped;
      const saved=day.setup;
      sweep.checked=!!(saved?.k===k && saved.s===s && saved.tf===tf.value && saved.sweep);
      $("smcSweepText").textContent=s?"ราคาแทงเหนือยอดเดิมแล้วปิดกลับลงมา":"ราคาแทงใต้ฐานเดิมแล้วปิดกลับขึ้นมา";
      $("smcNote").textContent=smc.note;
      $("smcCredit").textContent="แนวคิดจาก SMC Flipping Market · Aomsin Investor หน้า "+smc.pages;
    }
    const info=smc||reaper?null:k>=7?divergence(k,s,draft().silver):content(k,s);
    for(const opt of tf.options)opt.disabled=k===3&&frames.indexOf(opt.value)<2;
    if(k===3&&frames.indexOf(tf.value)<2)tf.value="M15";
    buttons.forEach((btn,i)=>press(btn,i===k));
    press($("sideBuy"),!s);press($("sideSell"),!!s);
    $("setupName").textContent=label(draft());
    $("setupName").style.color=s&&!reaper?"var(--red)":"var(--green)";
    if(reaper){
      $("goldExample").replaceChildren();
      showSlide(slide);
      $("goldInvalid").textContent="แยก Spring แรกกับการย่อกลับมาเทสต์โซน ถ้ายังไม่กลับมาหรือหลุดจุดยกเลิกแผน ให้ข้ามไม้";
    }else{
      $("goldExample").innerHTML=smc?SmcSetups.diagram(k-smcStart,s):k===0?fiveChart(s):k>=7?compareChart(k,s,draft().silver):example(k,s);
      $("goldCaption").textContent=smc?smc.caption:k===0?"กฎของฉัน 1–5 · รอแท่งปิดยืนยันที่จุด 5 ก่อนพิจารณา "+(s?"Sell":"Buy")+" · ตัวอย่าง SL "+(s?"เหนือยอดย่อย":"ใต้ฐานย่อย")+" ที่จุด 5 · TP 2R":info[0];
      $("goldInvalid").textContent=smc?smc.invalid:k===0?"ถ้าไม่มี Retest ให้ข้ามไม้ · เลือก SL จากโครงสร้างก่อนคำนวณขนาดไม้":info[4];
    }
    stats();
    const plan=day.plan, cap=RiskPlan.firmOf(plan)==="ftmo"?RiskPlan.goldLots(plan)+" lot":plan.contracts+" "+NyDesk.root();
    const pattern=reaper?ReaperLessons.checks.map(row=>row[1]):smc?[...smc.steps,"เช็กข่าวและสเปรดแล้ว ระบุเป้าที่โซนฝั่งตรงข้ามที่ยังไม่ถูกทดสอบ"]:k===0?fiveSteps(s):info.slice(1,4);
    const steps=[...pattern,"กำหนด SL แล้ว เสี่ยงไม่เกิน $"+plan.risk+" · ไม่เกิน "+cap+" · R:R อย่างน้อย 1:"+plan.rr];
    $("goldSteps").replaceChildren();
    steps.forEach((text,i)=>{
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
      row.append(box);
      if(k===0||(smc&&i<3)){const badge=document.createElement("b");badge.className="ruleNo";badge.textContent=i===5?"SL":i+1;row.append(badge);}
      row.append(document.createTextNode(text));
      if(reaper && i<pattern.length){
        const frame=ReaperLessons.checks[i][0],line=document.createElement("div"),link=document.createElement("button");
        line.className="reaperCheck";
        link.textContent="ภาพ "+frame;
        link.setAttribute("aria-haspopup","dialog");
        link.onclick=()=>openLesson(frame-1);
        line.append(row,link);$("goldSteps").append(line);
      }else $("goldSteps").append(row);
    });
    progress();
  }
  function expand(on) {
    body.hidden=!on;
    press($("quickSmc"),on&&isSmc());
    press($("quickReaper"),on&&k===reaperId);
    $("openGold").setAttribute("aria-expanded",String(on));
    $("openGold").textContent=on?"ย่อภาพ ▴":"ดูทุกท่า ▾";
    if(on)display();
  }
  types.forEach((name,i)=>{
    const b=document.createElement("button");b.textContent=name;b.onclick=()=>{if(k!==i){k=i;display();}};
    buttons.push(b);
    if(i>=smcStart){
      const desc=document.createElement("small");
      b.textContent=SmcSetups.names[i-smcStart];desc.textContent=SmcSetups.subtitles[i-smcStart];
      b.append(desc);$("smcTypes").append(b);
    }else $(i>=7?"compareTypes":"goldTypes").append(b);
  });
  const first={price:0,compare:7,smc:smcStart,reaper:reaperId};
  for(const btn of topicBar.children)btn.onclick=()=>{
    const topic=btn.dataset.topic;
    if(topic!==topicOf(k)){k=first[topic];display();}
  };
  $("openGold").onclick=()=>expand(body.hidden);
  $("quickBuy").onclick=()=>{k=0;s=0;expand(true);};
  $("quickSell").onclick=()=>{k=0;s=1;expand(true);};
  function openTopic(topic){
    if(!day || (topic==="smc"&&!smcReady) || (topic==="reaper"&&!reaperReady))return;
    if(topicOf(k)!==topic){k=first[topic];expand(true);}
    else if(body.hidden)expand(true);
    requestAnimationFrame(()=>$("gold").scrollIntoView({block:"start"}));
  }
  $("quickSmc").onclick=()=>openTopic("smc");
  $("quickReaper").onclick=()=>openTopic("reaper");
  function openHash(){
    const hash=location.hash.slice(1);
    if(hash==="smc"||hash==="reaper")openTopic(hash);
  }
  window.addEventListener("hashchange",openHash);
  $("sideBuy").onclick=()=>{if(s){s=0;display();}};
  $("sideSell").onclick=()=>{if(!s){s=1;display();}};
  tf.onchange=display;
  $("clearSetup").onclick=()=>{if(change(null))display();};
  $("useSetup").onclick=()=>{
    const boxes=$("goldSteps").querySelectorAll("input");
    if(!stopped && boxes.length && [...boxes].every(b=>b.checked) && change(draft()))expand(false);
  };
  $("nyStudy").onclick=()=>{
    k=9;tf.value="M"+$("nyTf").value;expand(true);
    $("gold").scrollIntoView({block:"start"});
  };
  let lastMode;
  function update(entry,all,done){
    const modeChanged=lastMode!==NyDesk.root();
    lastMode=NyDesk.root();
    buttons[9].textContent=NyDesk.mnq()?"SMT · "+lastMode+" / "+NyDesk.peer():"SMT · Gold / Silver";
    silver.options[0].textContent=NyDesk.mnq()?lastMode+" · Nasdaq":"ทอง · XAUUSD";
    silver.options[1].textContent=NyDesk.mnq()?NyDesk.peer()+" · S&P 500":"เงิน · XAGUSD";
    const initial=!day;
    const changed=modeChanged||day!==entry || stopped!==done || priorCount!==entry.trades.length || priorSetup!==label(entry.setup);
    day=entry;days=all;stopped=done;priorCount=entry.trades.length;priorSetup=label(entry.setup);
    const selected=label(activeSetup(day.setup));
    const summary=(2+Number(smcReady)+Number(reaperReady))+" หมวด · "+(types.length+Number(reaperReady))+" ท่า พร้อมภาพและเช็กลิสต์";
    $("setupSummary").textContent=done?"จบวันแล้ว · เปิดดูภาพทบทวนได้":selected?"✓ ไม้ถัดไป  "+selected:summary;
    if(changed && selected && (entry.setup.k!==reaperId||reaperReady)){k=entry.setup.k;s=entry.setup.s;tf.value=entry.setup.tf;silver.value=entry.setup.silver?"XAG":"XAU";}
    if(changed && !body.hidden)display();
    if(initial)openHash();
  }
  function activeSetup(t){
    if(t?.k!==9)return t;
    return !!t.micro===NyDesk.mnq()&&!!t.nq===(NyDesk.root()==="NQ")?t:null;
  }
  return {update,label,activeSetup};
}
