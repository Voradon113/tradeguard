"use strict";
// Original diagrams. The last candle is the confirmation being checked.
// Coordinates describe BUY examples. Mirror the prices, not the text, for SELL.
const SmcSetups=(()=>{
  const names=["Flip","CHoCH","Continuation"];
  const subtitles=["โซนสลับบทบาท","โครงสร้างเปลี่ยน","ย่อตามเทรนด์"];
  const models=[
    {
      closes:[174,151,137,116,140,169,156,135,113,137,160,151,139,74,58,39,53,46,67,76,68,94,107,86,69,74,55],
      highs:{3:95,8:95}, lows:{22:113},
      zones:[[2,13,95,116,"old"],[13,28,95,116,"new"]],
      levels:[],
      pins:[[3,95,58,"",1],[13,144,181,"Break",1],[23,115,157,"Retest",-1]]
    },
    {
      closes:[47,66,61,90,119,136,114,98,120,141,156,149,173,191,175,146,119,65,53,36,67,91,131,149,174,151,134],
      highs:{7:85},lows:{13:201,24:183},
      zones:[[0,15,168,203,"htf"],[15,28,168,201,"new"]],
      levels:[[7,17,85]],
      pins:[[13,201,226,"", -1],[17,59,28,"CHoCH",-1],[24,183,222,"Retest",-1]]
    },
    {
      closes:[124,160,147,129,158,183,201,176,103,91,100,89,107,124,142,128,106,56,41,32,51,68,94,118,136,106,93],
      highs:{3:119,11:77,9:81},lows:{14:151,24:145},
      zones:[[14,28,127,152,"new"]],
      levels:[[3,8,119],[11,17,77]],
      pins:[[8,98,53,"CHoCH",-1],[17,51,21,"BOS",-1],[24,145,186,"Retest",-1]]
    }
  ];
  function lesson(i,sell){
    const [old,zone,direction,beyond,level,prev,edge,turn]=sell?
      ["Demand","Supply","ลง","ต่ำกว่า","ฐาน","ขึ้น","เหนือขอบบน","แนวต้าน"]:
      ["Supply","Demand","ขึ้น","สูงกว่า","ยอด","ลง","ใต้ขอบล่าง","แนวรับ"];
    const close="แท่งปิด"+beyond, leave="ปิดกลับ"+(sell?"ลงใต้":"ขึ้นเหนือ");
    const invalid="ข้ามถ้าราคาปิด"+edge+"ของโซน "+zone+" หรือไม่มีแท่งยืนยัน";
    return [
      {
        pages:"94–97",caption:old+" เดิมเปลี่ยนเป็น"+turn+" เมื่อราคากลับมาทดสอบ",
        steps:[
          "หาโซน "+old+" ที่เคยหยุดราคาไว้ เทียบกับทิศทางกรอบใหญ่",
          close+"ขอบ"+(sell?"ล่าง":"บน")+"ของโซนเดิม ไส้ที่แทงผ่านอย่างเดียวยังไม่นับ",
          "ราคาย้อนมาแตะโซนจากอีกฝั่ง แล้ว"+leave+"โซน ยืนยันบทบาทใหม่เป็น "+zone
        ],
        note:"Flip คือการสลับหน้าที่ของโซน แถบซ้ายคือโซนเดิม แถบขวาคือบริเวณเดิมหลังเบรก ลองหาหลักฐานเพิ่ม เช่น โซนย่อยที่เพิ่งสร้างขึ้นตอนเบรก",
        invalid
      },
      {
        pages:"98–101",caption:"รอเปลี่ยนโครงสร้าง แล้วกลับมาเทสต์โซนต้นทางของแรง"+(sell?"ขาย":"ซื้อ"),
        steps:[
          "ราคาเดิมเป็นขา"+prev+" แล้วแตะ "+zone+" ในกรอบใหญ่และเริ่มเด้งออก",
          close+level+"ย่อยที่คุมขา"+prev+"เดิม เกิด CHoCH ด้วยแรงส่งชัดเจน",
          "กลับไปทดสอบ "+zone+" ต้นทางของแรงเบรก แล้ว"+leave+"โซนในกรอบย่อย"
        ],
        note:"CHoCH คือการเบรกสวิงสำคัญสวนแนวโน้มเดิม ตรวจด้วยตาว่าแรงส่งผ่านโซนคู่ตรงข้ามหลายชั้นหรือไม่ จุด 2 ใช้สังเกตการเปลี่ยนโครงสร้าง จุด 3 คือจุดที่รอตรวจซ้ำ",
        invalid
      },
      {
        pages:"102–103",caption:"พลาดจังหวะแรก รอเบรกซ้ำในทิศใหม่แล้วค่อยดูตอนย่อ",
        steps:[
          "เห็น CHoCH เปลี่ยนจากขา"+prev+"เป็นขา"+direction+" สอดคล้องกับบริบทกรอบใหญ่",
          "หลังพักตัว "+close+level+"ใหม่อีกครั้ง เกิด BOS ตามทิศ"+direction,
          "ย่อกลับเข้า "+zone+" ที่สร้าง BOS ครั้งนี้ แล้ว"+leave+"โซน"
        ],
        note:"BOS คือการปิดทะลุสวิงตามทิศทางที่กำลังเดินอยู่ แยกจุด 1 ที่เปลี่ยนทิศจากจุด 2 ที่ไปต่อ เลือกโซนต้นทางของรอบหลัง และรอดูการกลับมาแตะครั้งแรก",
        invalid:"ข้ามถ้ายังไม่มี BOS ต่อจาก CHoCH หรือราคาปิด"+edge+"ของโซน "+zone+" ใหม่"
      }
    ][i];
  }
  function diagram(i,sell){
    const m=models[i], x=n=>15+16*n, y=p=>sell?248-p:p;
    const green="#50e3b8",red="#ff7d91",newColor=sell?red:green,oldColor=sell?green:red;
    const old=sell?"Demand":"Supply",fresh=sell?"Supply":"Demand";
    const ink=["#beaaff","#88caff","#ffd18b"];
    const text=(cx,cy,v,c,anchor="middle")=>'<text x="'+cx+'" y="'+y(cy)+'" dominant-baseline="central" text-anchor="'+anchor+'" fill="'+c+'" font-size="15">'+v+'</text>';
    let svg='<svg class="smcChart" viewBox="0 0 472 248" role="img" aria-label="ตัวอย่าง '+names[i]+(sell?" SELL":" BUY")+' ตามเช็กลิสต์ 1 ถึง 3"><title>'+subtitles[i]+'</title>';
    for(let j=1;j<=6;j++)svg+='<path d="M0 '+(j*36)+'H472" stroke="#242738"/>';
    for(const [a,b,top,bottom,key] of m.zones){
      const c=key==="htf"?"#b8a0ff":key==="old"?oldColor:newColor;
      svg+='<rect x="'+x(a)+'" y="'+Math.min(y(top),y(bottom))+'" width="'+(x(b)-x(a))+'" height="'+(bottom-top)+'" fill="'+c+'" fill-opacity=".13" stroke="'+c+'" stroke-opacity=".52" rx="3"/>';
    }
    if(i===0)svg+=text(335,132,fresh,newColor);
    if(i===1)svg+=text(27,186,fresh+" HTF",ink[0],"start")+text(326,185,fresh,newColor);
    if(i===2)svg+=text(314,140,fresh,newColor);
    for(const [a,b,v] of m.levels)svg+='<path d="M'+x(a)+' '+y(v)+'H'+x(b)+'" stroke="#a5cfff" stroke-dasharray="4 3" stroke-width="1.5"/>';
    m.closes.forEach((c,j)=>{
      const o=m.closes[j-1]??c+10,h=m.highs[j]??Math.min(o,c)-5-(j%4),l=m.lows[j]??Math.max(o,c)+5+(j%3);
      const color=y(c)<y(o)?green:red;
      svg+='<path d="M'+x(j)+' '+y(h)+'V'+y(l)+'" stroke="'+color+'" stroke-width="1.6"/><rect x="'+(x(j)-4.8)+'" y="'+Math.min(y(o),y(c))+'" width="9.6" height="'+Math.abs(c-o)+'" rx="1.6" fill="'+color+'"/>';
    });
    m.pins.forEach(([n,tip,pos,label,side],j)=>{
      const c=ink[j],cx=x(n),v=label||(i===0?old:"HTF");
      svg+='<g class="rulePin"><path d="M'+cx+' '+y(tip)+'V'+y(pos)+'" stroke="'+c+'" stroke-width="1.4"/><circle cx="'+cx+'" cy="'+y(pos)+'" r="12.5" fill="'+c+'"/>';
      svg+=text(cx,pos,j+1,"#10121c")+text(cx+18*side,pos,v,c,side>0?"start":"end")+'</g>';
    });
    return svg+"</svg>";
  }
  function stats(trades) {
    if(!trades.length)return "ยังไม่มีบันทึกที่ตรงกับท่า ฝั่ง กรอบเวลา และตัวเลือก Sweep นี้";
    const counts=kind=>trades.filter(t=>t.kind===kind).length;
    const net=trades.reduce((sum,t)=>sum+(t.value??0),0);
    const money=(net<0?"−":net>0?"+":"")+"$"+(Math.abs(net)/100).toLocaleString("en-US",{maximumFractionDigits:2});
    return trades.length+" ไม้ · ชนะ "+counts("win")+" · แพ้ "+counts("loss")+" · เท่าทุน "+counts("flat")+" · "+
      (trades.every(t=>Number.isFinite(t.value))?"สุทธิ "+money+" ต่อพอร์ต":"ยังระบุยอดไม่ครบ");
  }
  return {names,subtitles,lesson,diagram,stats};
})();
