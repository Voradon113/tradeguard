"use strict";
const marketPanel=(()=>{
  const el=id=>document.getElementById(id);
  const toggle=el("toggleMarket"),body=el("marketBody"),charts=el("marketCharts");
  let symbol="both", period="15", dayKey, enabled=false, paused=false;
  let micro=null;
  const note=el("marketNote").textContent;
  function setMode(on){
    if(on===micro)return;
    close();micro=on;symbol="both";period=on?"1":"15";
    const names=on?[NyDesk.root(),NyDesk.peer()]:["ทอง","เงิน"];
    for(const [i,btn] of [...el("markets").children].entries()){
      if(i<2){btn.value=on?names[i]+"1!":["XAUUSD","XAGUSD"][i];btn.textContent=names[i]}
      btn.setAttribute("aria-pressed",String(i===2));
    }
    for(const btn of el("periods").children)btn.setAttribute("aria-pressed",String(btn.value===period));
    el("marketPair").textContent=on?names.join(" / ")+" · CME · สัญญาต่อเนื่อง":"ทอง / เงิน · CFD";
    el("marketNote").textContent=on?"กราฟ TradingView อาจล่าช้า ตรวจราคาสดที่ TopstepX · เครื่องมืออ่านภาพใช้เฉพาะแท็บที่คุณเลือก":note;
  }
  function collapse(){
    body.hidden=true;
    toggle.textContent="เปิดกราฟ";
    toggle.setAttribute("aria-expanded","false");
  }
  function close(){
    collapse();
    charts.replaceChildren();
  }
  function widget(pair){
    // Keep third-party charts in their own origin, separate from TradeGuard sign-in.
    const box=document.createElement("div"), frame=document.createElement("iframe");
    const head=document.createElement("div"), name=document.createElement("strong"), link=document.createElement("a");
    const ticker=(micro?"CME_MINI:":"OANDA:")+pair;
    name.textContent=micro?pair:pair==="XAUUSD"?"XAUUSD · ทอง":"XAGUSD · เงิน";
    link.href="https://www.tradingview.com/chart/?symbol="+encodeURIComponent(ticker)+"&interval="+period;
    link.textContent="TradingView ↗";
    link.target="_blank";link.rel="noopener noreferrer nofollow";
    head.append(name,link);
    const config={autosize:true,width:"100%",height:"100%",symbol:ticker,interval:period,
      timezone:"Asia/Bangkok",theme:"dark",style:"1",backgroundColor:"rgba(16,17,25,1)",
      hide_top_toolbar:false,hide_side_toolbar:false,allow_symbol_change:false,
      hide_volume:true,save_image:false,studies:micro?[]:["RSI@tv-basicstudies"],
      support_host:"https://www.tradingview.com",utm_source:location.hostname,
      utm_medium:"widget",utm_campaign:"advanced-chart"};
    frame.title=pair+" "+period+(micro?"":" RSI 14");
    frame.referrerPolicy="origin";
    frame.src="https://www.tradingview-widget.com/embed-widget/advanced-chart/?locale=en#"+encodeURIComponent(JSON.stringify(config));
    box.dataset.pair=pair;
    box.append(head,frame);
    return box;
  }
  function draw(){
    if(!enabled || paused)return;
    body.hidden=false;
    toggle.setAttribute("aria-expanded","true");
    toggle.textContent="พับกราฟ";
    const pairs=symbol==="both"?(micro?[NyDesk.root()+"1!",NyDesk.peer()+"1!"]:["XAUUSD","XAGUSD"]):[symbol];
    charts.classList.toggle("dual",pairs.length===2);
    if(charts.dataset.period!==period){
      charts.replaceChildren();
      charts.dataset.period=period;
    }
    for(const pair of pairs)if(!charts.querySelector('[data-pair="'+pair+'"]'))charts.append(widget(pair));
    for(const pane of charts.children)pane.hidden=!pairs.includes(pane.dataset.pair);
  }
  el("drawMode").onclick=()=>{
    const wide=charts.classList.toggle("drawing");
    el("drawMode").setAttribute("aria-pressed",String(wide));
    el("drawMode").textContent=wide?"ย่อพื้นที่วาด":"ขยายพื้นที่วาด";
  };
  toggle.onclick=()=>body.hidden?draw():collapse();
  for(const group of [el("markets"),el("periods")]){
    for(const btn of group.children)btn.onclick=()=>{
      if(btn.getAttribute("aria-pressed")==="true")return;
      if(group.id==="periods" && charts.childElementCount && !confirm("เปลี่ยนช่วงเวลาร่วมจะล้างเส้นและกรอบทั้งสองกราฟ หากต้องการเก็บรูปวาด ให้ยกเลิกแล้วเปลี่ยนเวลาด้วยปุ่มในกราฟแทน ต้องการเปลี่ยนต่อไหม?"))return;
      for(const other of group.children)other.setAttribute("aria-pressed",String(other===btn));
      if(group.id==="markets")symbol=btn.value;else period=btn.value;
      draw();
    };
  }
  function update(ready,stopped,demo,key){
    setMode(NyDesk.mnq()?NyDesk.root():false);enabled=!stopped;
    if(!enabled || key!==dayKey || paused)close();
    dayKey=key;
    toggle.disabled=!enabled||paused;
    el("marketStatus").textContent=stopped?"จบวันแล้ว · ปิดกราฟจนถึงรอบถัดไป":
      micro?"TradingView · อาจล่าช้า · เทียบข้อมูลสดใน TopstepX":!ready&&!demo?"เปิดดูกราฟได้เลย · เช็กความเสี่ยง 5 ข้อก่อนเทรด":
      "TradingView · OANDA · RSI 14 · เวลาไทย"+(demo?" · ราคาอ้างอิงในโหมดทดลอง":"");
  }
  function pause(on){
    paused=on;
    if(on)close();
    toggle.disabled=on||!enabled;
  }
  return {update,pause};
})();
