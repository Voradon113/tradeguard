'use strict'
const {frames,checks,glossary}=ReaperLessons
const images=frames.map(f=>'charts/'+f.n+'.jpg')
const params=new URLSearchParams(location.search)
const demo=params.get('demo')==='1'
const embedded=window.parent!==window && params.get('embed')==='1'
document.body.classList.toggle('embedded',embedded)
const $=id=>document.getElementById(id)
if(demo)$('returnToGuard').href='../?demo=1#reaper'
if(embedded)$('returnToGuard').onclick=e=>{
  e.preventDefault()
  window.parent.document.getElementById('reaperDialog').close()
}
const textAt=(id,value)=>{$(id).textContent=value}
const two=n=>String(n).padStart(2,'0')
const press=(id,on)=>$(id).setAttribute('aria-pressed',String(on))
const icons={
 slides:'M3 4h18v16H3z M3 15l5-5 5 5 3-3 5 5 M15 8h1',
 list:'M4 6l2 2 3-4 M12 6h9 M4 13l2 2 3-4 M12 13h9 M4 20h4 M12 20h9',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 flow:'M3 3h7v7H3z M14 14h7v7h-7z M14 6h4v4 M10 18H6v-4',
 gold:'M3 18l2-6h5l2 6H3z M12 18l2-6h5l2 6h-9z M7 10l2-6h6l2 6H7z',
 mask:'M3 4h18v16H3z M12 4v16 M16 4l-4 5 M21 5l-9 10 M21 11l-8 9 M21 17l-3 3',
 target:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 1v5 M12 18v5 M1 12h5 M18 12h5 M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
 expand:'M3 9V3h6 M15 3h6v6 M3 15v6h6 M15 21h6v-6',
 leftright:'M2 12h20 M7 7l-5 5 5 5 M17 7l5 5-5 5',
 layers:'M12 3l10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5',
 question:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M9 9a3 3 0 1 1 5 2q-2 1-2 3 M12 17v.1',
 right:'M9 6l6 6-6 6',left:'M15 6l-6 6 6 6',arrow:'M3 12h17 M14 6l6 6-6 6',
 lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3',
 unlock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0 M12 14v3',
 refresh:'M3 4v6h6 M3 10a9 9 0 1 1 2 8',save:'M4 16v4h16v-4 M12 3v12 M7 10l5 5 5-5',
 calc:'M5 2h14v20H5z M8 6h8v3H8z M8 13h.1 M12 13h.1 M16 13h.1 M8 17h.1 M12 17h.1 M16 17h.1',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 17v-6 M12 7v.2',
 x:'M5 5l14 14 M19 5L5 19',minus:'M5 12h14',plus:'M5 12h14 M12 5v14'
}
function ico(name){return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[name]+'"/></svg>'}
document.querySelectorAll('[data-i]').forEach(el=>el.outerHTML=ico(el.dataset.i))
let current=0, revealed=false, zoomed=false, masked=false, curtain=60
const answers=new Map()
const pop=$('pop'), full=$('full')
let toastTimer
function toast(msg){clearTimeout(toastTimer);textAt('toast',msg);$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,2600)}
function popup(title,html){
  textAt('dialogTitle',title)
  $('dialogBody').innerHTML=html
  if(!pop.open)pop.showModal()
  pop.scrollTop=0
}
pop.querySelector('[data-close]').onclick=()=>pop.close()
pop.addEventListener('click',e=>{
  const r=pop.getBoundingClientRect()
  if(e.target===pop && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom))pop.close()
})
function tab(plan){
  $('toast').hidden=true
  $('study').hidden=plan
  $('plan').hidden=!plan
  press('studyTab',!plan)
  press('planTab',plan)
  window.scrollTo(0,0)
  if(!plan)syncThumbs()
}
$('studyTab').onclick=$('studyBack').onclick=()=>tab(false)
$('planTab').onclick=()=>tab(true)
function progress(n,active){
  return Array.from({length:n},(_,i)=>'<i class="'+(i<active?'on':i===active?'active':'')+'"></i>').join('')
}
function buildRail(){
  $('rail').innerHTML=frames.map((f,i)=>{
    const locked=i>=8&&!revealed
    return '<button class="thumb" data-jump="'+i+'" title="'+(locked?'เปิดผลย้อนหลังภาพ '+f.n:f.title)+'"><span class="tn">'+(locked?ico('lock'):'<img src="'+images[i]+'" alt="">')+'<span class="num">'+two(f.n)+'</span></span><span class="cap">'+(locked?'เปิดผล '+f.n:f.caption)+'</span></button>'
  }).join('')
  $('unlock').innerHTML=ico(revealed?'unlock':'lock')+'<span>'+(revealed?'ซ่อนภาพผลลัพธ์':'เปิดภาพผลลัพธ์')+'</span>'
}
function syncThumbs(){
  const rail=$('rail')
  Array.from(rail.children).forEach((btn,i)=>btn.setAttribute('aria-current',String(i===current)))
  const thumb=rail.children[current]
  if(thumb && rail.scrollWidth>rail.clientWidth)rail.scrollLeft=thumb.offsetLeft-rail.firstElementChild.offsetLeft-(rail.clientWidth-thumb.clientWidth)/2
}
function jump(i){
  if(pop.open)pop.close()
  if($('study').hidden)tab(false)
  show(i)
  if(window.innerWidth<=990)document.querySelector('.screen').scrollIntoView({block:'start'})
}
$('rail').onclick=e=>{const b=e.target.closest('[data-jump]');if(b)jump(+b.dataset.jump)}
$('unlock').onclick=()=>{
  revealed=!revealed
  buildRail()
  if(!revealed&&current>=8)show(7)
  else syncThumbs()
}
function show(i){
  current=Math.min(9,Math.max(0,i))
  const f=frames[current]
  if(current>=8&&!revealed){revealed=true;buildRail()}
  zoomed=false
  if(current>=8)masked=false
  curtain=f.veil
  $('photo').src=images[current]
  $('photo').alt='ภาพ '+f.n+' '+f.title+' '+f.tf
  textAt('tf',f.tf==='M1'?'M1 · 1 นาที':'5s · 5 วินาที')
  textAt('file',f.n+'.jpg  ·  '+(current>=8?'ผลย้อนหลัง':'กราฟย้อนหลัง'))
  textAt('phase',f.phase)
  textAt('current',two(f.n))
  $('progress').innerHTML=progress(10,current)
  for(const [key,v] of Object.entries({heading:f.title,intro:f.lead,focusTitle:f.focus,key:f.key,note:f.hint}))textAt(key,v)
  $('tags').innerHTML=f.terms.map(t=>'<button data-term="'+t+'" title="ดูความหมาย '+t+'">'+t+ico('right')+'</button>').join('')
  $('prev').disabled=current===0
  textAt('nextLabel',current===9?'ฝึกวางแผน':current===7&&!revealed?'เปิดผลภาพ 9':'ภาพถัดไป')
  updateQuiz()
  renderBoard()
  syncThumbs()
  if(full.open)loadFull()
}
function advance(step){
  if(current===9 && step===1 && !full.open){tab(true);return}
  if(current+step<0||current+step>9)return
  if(full.open)show(current+step)
  else jump(current+step)
}
$('prev').onclick=()=>advance(-1)
$('next').onclick=()=>advance(1)
$('summary').onclick=()=>{
  const list=frames.map((f,i)=>{
    const hide=i>=8&&!revealed
    return '<button class="jump" data-jump="'+i+'"><strong>'+two(f.n)+'</strong><span>'+f.title+'<small>'+f.tf+'  ·  '+(hide?'เปิดดูการวัดระยะย้อนหลัง':f.focus)+'</small></span>'+ico(hide?'lock':'right')+'</button>'
  }).join('')
  popup('สรุป Reaper ทั้ง 10 ภาพ','<p>ทั้งชุดเป็นตัวอย่างฝั่งซื้อครั้งเดียว สลับกราฟ 1 นาทีกับ 5 วินาทีเพื่อดูจุดเดียวกันละเอียดขึ้น</p><p><b>จุดที่ต้องแยกกัน</b> คือ Spring แถว 22:18 ซึ่งเกิดก่อนสร้างโซน กับการกวาดฐาน #3 ขณะย่อกลับมาที่ OB และ BB แถว 23:17</p>'+list)
}
function terms(keys){
  popup(keys.length===1?'อ่านคำในภาพ '+(current+1):'คำศัพท์ในกราฟ',keys.map(k=>'<div class="term"><strong>'+k+'</strong><b>'+glossary[k][0]+'</b><p>'+glossary[k][1]+'</p></div>').join(''))
}
$('dictionary').onclick=()=>terms(Object.keys(glossary))
$('tags').onclick=e=>{const t=e.target.closest('[data-term]');if(t)terms([t.dataset.term])}
function updateQuiz(){
  textAt('questionText',frames[current].ask)
  textAt('quizCount','ตอบแล้ว '+answers.size+'/10')
  textAt('quizStatus',answers.has(current)?(answers.get(current)===frames[current].right?'ถูกแล้ว':'ลองอีกครั้ง'):'')
}
function quiz(){
  const f=frames[current], answer=answers.get(current), done=answers.has(current)
  const opts=f.answers.map((a,i)=>'<button data-answer="'+i+'" class="choice '+(answer===i?(i===f.right?'ok':'fail'):'')+'">'+(i?'ข. ':'ก. ')+a+'</button>').join('')
  popup('ทบทวนภาพ '+two(f.n),'<h3>'+f.ask+'</h3>'+opts+'<div id="explain" role="status" '+(done?'':'hidden')+'><b>'+(answer===f.right?'ถูกต้อง':'ลองสังเกตอีกครั้ง')+'</b><p>'+f.why+'</p></div><div class="dialogActions"><button data-back class="outline">กลับไปดูภาพ</button>'+(done?'<button data-forward class="primary">'+$('nextLabel').textContent+ico('arrow')+'</button>':'')+'</div>')
}
$('quiz').onclick=quiz
$('dialogBody').onclick=e=>{
  const btn=e.target.closest('button')
  if(!btn)return
  const d=btn.dataset
  if('jump' in d)jump(+d.jump)
  else if('answer' in d){answers.set(current,+d.answer);updateQuiz();quiz();$('dialogBody').querySelector('[data-answer="'+d.answer+'"]').focus({preventScroll:true})}
  else if('back' in d)pop.close()
  else if('forward' in d){pop.close();advance(1)}
  else if('clear' in d){pop.close();resetPlan()}
}
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
const frameHeight=()=>frames[current].tf==='M1'?1237:1236
function setCurtain(percent){
  curtain=clamp(percent,4,99)
  $('cover').style.left=$('shutter').style.left=curtain+'%'
  $('shutter').setAttribute('aria-valuenow',String(Math.round(curtain)))
}
function renderBoard(){
  const [x,y,w,h]=frames[current].area,H=frameHeight()
  const scale=Math.min(4,2048/(w*1.15),H/(h*1.16))
  const dx=clamp(50-100*scale*(x+w/2)/2048,100-100*scale,0)
  const dy=clamp(50-100*scale*(y+h/2)/H,100-100*scale,0)
  $('photo').style.transform=zoomed?'translate('+dx+'%,'+dy+'%) scale('+scale+')':'none'
  Object.assign($('box').style,{left:100*x/2048+'%',top:100*y/H+'%',width:100*w/2048+'%',height:100*h/H+'%'})
  $('box').hidden=zoomed||masked
  $('shutter').hidden=$('cover').hidden=!masked
  $('expand').disabled=masked
  $('board').style.cursor=masked?'default':'zoom-in'
  press('focus',zoomed);press('blind',masked)
  setCurtain(curtain)
  $('focus').querySelector('span').textContent=zoomed?'ดูภาพเต็ม':'ซูมจุดสำคัญ'
  $('blind').querySelector('span').textContent=masked?'เปิดม่าน':'บังด้านขวา'
  textAt('hintText',masked?'ลากม่านเพื่อดูราคาทีละช่วง':zoomed?'แตะกราฟเพื่อขยายอีก':'กรอบม่วงคือจุดสังเกต · แตะเพื่อขยาย')
}
$('focus').onclick=()=>{zoomed=!zoomed;masked=false;renderBoard()}
$('blind').onclick=()=>{masked=!masked;zoomed=false;renderBoard()}
const shutter=$('shutter')
shutter.onpointerdown=e=>{shutter.setPointerCapture(e.pointerId)}
shutter.onpointermove=e=>{
  if(!shutter.hasPointerCapture(e.pointerId))return
  const r=$('board').getBoundingClientRect()
  setCurtain(100*(e.clientX-r.left)/r.width)
}
shutter.onkeydown=e=>{
  if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();e.stopPropagation();setCurtain(curtain+(e.key==='ArrowRight'?1:-1))}
}

const viewport=$('viewport'),zoomImage=$('zoomImage')
let z=1,ox=0,oy=0,bw=0,bh=0,grab=null
function drawZoom(){
  const width=viewport.clientWidth,height=viewport.clientHeight
  ox=bw*z<width?(width-bw*z)/2:clamp(ox,width-bw*z,0)
  oy=bh*z<height?(height-bh*z)/2:clamp(oy,height-bh*z,0)
  zoomImage.style.transform='translate('+ox+'px,'+oy+'px) scale('+z+')'
  textAt('zoomHome',Math.round(z*100)+'%')
  $('zoomOut').disabled=z<=1
  $('zoomIn').disabled=z>=10
}
function zoomFit(zone){
  const width=viewport.clientWidth,height=viewport.clientHeight,H=frameHeight()
  const [x,y,w,h]=frames[current].area
  const fit=Math.min(width/2048,height/H)
  bw=2048*fit
  bh=H*fit
  zoomImage.style.width=bw+'px'
  zoomImage.style.height=bh+'px'
  z=zone?clamp(.87*Math.min(width/(w*fit),height/(h*fit)),1,10):1
  ox=zone?width/2-(x+w/2)*fit*z:0
  oy=zone?height/2-(y+h/2)*fit*z:0
  drawZoom()
}
function zoomBy(k,px=viewport.clientWidth/2,py=viewport.clientHeight/2){
  const next=clamp(z*k,1,10)
  ox=px-(px-ox)*next/z
  oy=py-(py-oy)*next/z
  z=next;drawZoom()
}
function loadFull(){
  zoomImage.src=images[current]
  zoomImage.alt=$('photo').alt
  textAt('viewTitle',two(current+1)+' / 10  ·  '+frames[current].tf+'  '+frames[current].caption)
  $('viewPrev').disabled=current===0
  $('viewNext').disabled=current===9
  $('viewNext').innerHTML=(current===7&&!revealed?'เปิดผล 9':'ถัดไป')+ico('right')
  zoomFit(zoomed)
}
$('expand').onclick=$('board').onclick=()=>{
  if(masked)return
  full.showModal()
  loadFull()
}
$('closeFull').onclick=()=>full.close()
$('zoomIn').onclick=()=>zoomBy(1.5)
$('zoomOut').onclick=()=>zoomBy(1/1.5)
$('zoomHome').onclick=()=>zoomFit(false)
$('zoomZone').onclick=()=>zoomFit(true)
$('viewNext').onclick=()=>advance(1)
$('viewPrev').onclick=()=>advance(-1)
viewport.addEventListener('wheel',e=>{
  e.preventDefault()
  const rect=viewport.getBoundingClientRect()
  zoomBy(e.deltaY<0?1.18:1/1.18,e.clientX-rect.left,e.clientY-rect.top)
},{passive:false})
viewport.onpointerdown=e=>{if(!e.isPrimary)return;grab=[e.clientX-ox,e.clientY-oy];viewport.setPointerCapture(e.pointerId)}
viewport.onpointermove=e=>{if(grab&&viewport.hasPointerCapture(e.pointerId)){ox=e.clientX-grab[0];oy=e.clientY-grab[1];drawZoom()}}
viewport.onlostpointercapture=()=>grab=null
window.addEventListener('resize',()=>{if(full.open)zoomFit(false)})
window.addEventListener('keydown',e=>{
  if(pop.open||$('study').hidden||e.altKey||e.metaKey||e.ctrlKey||e.target.matches('input,textarea,select,[contenteditable]'))return
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();advance(e.key==='ArrowRight'?1:-1)}
})
$('sources').onclick=()=>popup('ที่มาและข้อจำกัด',
  '<h3>กราฟทองคำ XAUUSD จาก OANDA</h3><p>เรียงภาพ 1.jpg ถึง 10.jpg ตามชื่อไฟล์ กราฟ TradingView โดย Saulg_oodman มีลายน้ำ @nawachai_1 เวลาที่อ้างถึงอ่านจากแกนเวลาในภาพ (UTC+7)</p>'+
  '<p>คำว่า Reaper และ Breakblock 888 ใช้ตามผู้วาด กรอบเส้นประม่วงเป็นจุดสังเกตที่เพิ่มไว้บนหน้าอ่านภาพ ข้อมูลนี้ไม่ตรวจจับสัญญาณหรือส่งคำสั่งซื้อขาย</p>'+
  '<h3>ฝึกโดยบังด้านขวา</h3><p>ม่านบังเฉพาะกราฟหลัก ป้ายคำอธิบายและภาพย่อบางภาพอาจบอกสิ่งที่เกิดขึ้นภายหลัง ภาพ 9–10 วัดสองระยะจากจุดเดียวกัน ไม่มีประวัติการส่งคำสั่งให้ตรวจสอบ</p>'+
  '<h3>อ่านเพิ่มเติม</h3><p>ดูนิยาม Spring ใน <a href="https://www.wyckoffanalytics.com/wyckoff-method/" target="_blank" rel="noopener noreferrer">Wyckoff Analytics</a> และหลักวัดระยะใน <a href="https://www.tradingview.com/support/solutions/43000475660-how-to-use-long-and-short-position-drawing-tools/" target="_blank" rel="noopener noreferrer">TradingView</a> แหล่งเหล่านี้ใช้ประกอบคำอธิบายทั่วไป ผลย้อนหลังของตัวอย่างเดียวไม่บอกอัตราชนะหรือผลในอนาคต</p>')
$('tickInfo').onclick=()=>popup('คำนวณความเสี่ยงเป็นเงิน',
  '<h3>ใช้สเปกของสัญลักษณ์ในบัญชีที่ใช้งาน</h3><p>ใน MT5 ให้เปิด Market Watch คลิกขวาที่สัญลักษณ์ทองคำ แล้วเลือก Specification ดู Tick size กับ Tick value ต่อ 1 ล็อต หากค่า Tick มีหน่วยอื่นต้องแปลงเป็น USD ก่อน</p>'+
  '<p><b>จำนวน Tick</b> = ระยะราคาจากจุดเข้า ÷ ขนาด Tick<br><b>จำนวนเงิน</b> = จำนวน Tick × มูลค่า Tick × ล็อต</p>'+
  '<p>กรอกต้นทุนรวมสำหรับการเปิดและปิดทั้งไม้เพียงครั้งเดียว รวมเฉพาะรายการที่ยังไม่ได้สะท้อนในราคา หากเว้นว่างใช้ 0 USD ระบบบวกต้นทุนเข้าขาดทุนและหักจากกำไร</p>'+
  '<p>ใช้ได้เมื่อมูลค่า Tick คงที่เท่ากันทั้งสองฝั่ง ถ้าสเปกต่างกัน ให้เทียบกับระบบของโบรกเกอร์ ตรวจ <a href="https://www.mql5.com/en/docs/trading/ordercalcprofit" target="_blank" rel="noopener noreferrer">หลักคำนวณของ MetaTrader 5</a> ผลจริงขึ้นกับราคาเปิดปิดและต้นทุนที่เกิดขึ้น</p>')
const fieldIds=['entry','sl','tp','lots','tick','value','fee']
const storageKey=demo?'tradeguard:reaper:practice:demo:v1':'tradeguard:reaper:practice:v1'
const storage=()=>demo?sessionStorage:localStorage
let sample=0
$('checklist').innerHTML=checks.map(([n,title,msg],i)=>'<div class="checkrow"><label><input type="checkbox" id="check'+i+'"><span><b>'+title+'</b><small>'+msg+'</small></span></label><button data-jump="'+(n-1)+'">ภาพ '+two(n)+'</button></div>').join('')
$('checklist').onclick=e=>{
  const b=e.target.closest('[data-jump]')
  if(b)jump(+b.dataset.jump)
}
const checked=()=>checks.map((_,i)=>$('check'+i).checked)
function updateChecks(){
  const state=checked(), count=state.filter(Boolean).length
  textAt('done',count+' / '+checks.length)
  textAt('count',count+'/'+checks.length)
  $('checkProgress').innerHTML=state.map(on=>'<i class="'+(on?'on':'')+'"></i>').join('')
  $('checkNote').classList.toggle('complete',count===checks.length)
  textAt('checkNote',count===checks.length?'เช็กครบ 6 ข้อแล้ว ทบทวนจุดยกเลิกแผนและวงเงินเสี่ยงอีกครั้ง':'ยังขาด '+(checks.length-count)+' ข้อ  ·  ตรวจต่อที่ภาพ '+two(checks[state.indexOf(false)][0]))
}
function savePlan(){
  const data={values:fieldIds.map(id=>$(id).value),checked:checked(),journal:$('journal').value,sample}
  try{storage().setItem(storageKey,JSON.stringify(data));textAt('saved',demo?'แบบฝึกเก็บเฉพาะแท็บทดลองนี้':'บันทึกแบบฝึกในเบราว์เซอร์นี้เท่านั้น · กดบันทึกแผนเพื่อเก็บไฟล์ข้อความ')}
  catch{ textAt('saved','เบราว์เซอร์ไม่ให้บันทึกอัตโนมัติ กดบันทึกแผนเพื่อเก็บไฟล์ข้อความ') }
}
function readPlan(){
  try{
    const data=JSON.parse(storage().getItem(storageKey)||'null')
    if(!data)return
    fieldIds.forEach((id,i)=>{if(typeof data.values?.[i]==='string')$(id).value=data.values[i]})
    checks.forEach((_,i)=>$('check'+i).checked=data.checked?.[i]===true)
    $('journal').value=typeof data.journal==='string'?data.journal:''
    sample=[9,10].includes(data.sample)?data.sample:0
  }catch{}
}
function resetPlan(){
  for(const id of [...fieldIds,'journal'])$(id).value=''
  checks.forEach((_,i)=>$('check'+i).checked=false)
  sample=0;updateChecks();calculate();savePlan();toast('เริ่มเช็กแผนใหม่แล้ว')
}
$('clearPlan').onclick=()=>popup('เริ่มแผนใหม่','<p>ล้างรายการที่ติ๊ก ราคา สเปกสัญญา และบันทึกในหน้าเช็กแผนนี้ ไฟล์ที่เคยบันทึกแยกไว้ยังคงอยู่</p><div class="dialogActions"><button data-back class="outline">ยกเลิก</button><button data-clear class="primary">ล้างแผนนี้</button></div>')
$('checklist').onchange=()=>{updateChecks();savePlan()}
$('journal').oninput=savePlan
function numberOf(id){
  const s=$(id).value.trim()
  if(!s)return id==='fee'?0:null
  if(!/^(?:(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d*)?|\.\d+)$/.test(s))return NaN
  const n=Number(s.replaceAll(',',''))
  return Number.isFinite(n)&&n<=1e12&&n>=(id==='fee'?0:1e-10)?n:NaN
}
const fmt=(n,dp=2,max=dp)=>n.toLocaleString('en-US',{minimumFractionDigits:dp,maximumFractionDigits:max})
const usd=n=>(n<0?'−':'')+'$'+fmt(Math.abs(n))
function hint(id,msg,bad=false){textAt(id,msg);$(id).classList.toggle('error',bad)}
function calculate(){
  const vals=fieldIds.map(numberOf)
  const [entry,sl,tp,lots,tick,value,fee]=vals
  $('sourceStatus').hidden=!sample
  textAt('sourceStatus',sample?'อ้างอิงภาพ '+sample+' · วัดย้อนหลังจากกราฟเดียวกัน':'')
  document.querySelectorAll('[data-prices]').forEach(b=>b.classList.toggle('selected',sample!==0&&+b.dataset.prices===sample))
  fieldIds.forEach((id,i)=>$(id).setAttribute('aria-invalid',String(Number.isNaN(vals[i]))))
  for(const id of ['riskDist','gainDist','ratio','loss','profit'])textAt(id,'—')
  $('profit').classList.remove('negative')
  const hasRisk=entry>0&&sl>0&&sl<entry,hasGain=tp>0&&entry>0&&tp>entry
  const risk=entry-sl,gain=tp-entry
  if(hasRisk)textAt('riskDist',fmt(risk,3,10))
  if(hasGain)textAt('gainDist',fmt(gain,3,10))
  const badSL=entry>0&&sl>0&&sl>=entry,badTP=entry>0&&tp>0&&tp<=entry
  if(badSL)$('sl').setAttribute('aria-invalid','true')
  if(badTP)$('tp').setAttribute('aria-invalid','true')
  if(vals.slice(0,3).some(Number.isNaN))hint('riskMsg','กรอกราคาเป็นเลขบวก เช่น 3575.825',true)
  else if(badSL)hint('riskMsg','สำหรับ BUY ราคา SL ต้องต่ำกว่าราคาเข้า',true)
  else if(badTP)hint('riskMsg','สำหรับ BUY ราคา TP ต้องสูงกว่าราคาเข้า',true)
  else if(!hasRisk)hint('riskMsg','กรอกราคาเข้าและ SL เพื่อหาระยะเสี่ยง หรือเลือกตัวอย่างจากภาพ')
  else if(!hasGain)hint('riskMsg','เพิ่ม TP เพื่อเทียบสัดส่วนผลตอบแทนต่อความเสี่ยง')
  else{
    const rr=gain/risk
    textAt('ratio','1 : '+fmt(rr))
    hint('riskMsg',(rr+1e-9>=2?'ระยะถึง TP อย่างน้อย 2 เท่าของระยะเสี่ยง':'ระยะถึง TP ต่ำกว่า 2 เท่าของระยะเสี่ยง')+' · ยังไม่หักต้นทุน')
  }
  if(vals.slice(3).some(Number.isNaN)){hint('moneyMsg','กรอกล็อตและค่า Tick มากกว่า 0 ต้นทุนเป็น 0 ได้',true);return}
  if(!hasRisk||!lots||!tick||!value){hint('moneyMsg','ต้องมีราคาเข้า SL จำนวนล็อต ขนาด Tick และมูลค่า Tick ของโบรกเกอร์ เว้นต้นทุนว่างจะถือว่าเป็นศูนย์');return}
  const loss=risk/tick*value*lots+fee
  const net=hasGain?gain/tick*value*lots-fee:null
  textAt('loss',usd(-loss))
  if(hasGain){
    textAt('profit',usd(net))
    $('profit').classList.toggle('negative',net<0)
  }
  const partial=[risk,...(hasGain?[gain]:[])].some(d=>Math.abs(d/tick-Math.round(d/tick))>1e-6)
  hint('moneyMsg',(partial?'ระยะราคาไม่ลงตัวกับ Tick ตรวจสเปกอีกครั้ง · ':'')+(hasGain?'ผลสุทธิที่ TP เทียบยอดเสี่ยง '+fmt(net/loss)+' เท่า · ':'')+'รวมต้นทุน '+usd(fee)+' แล้ว ยอดประมาณขึ้นกับราคาปิดจริง',partial)
}
document.querySelectorAll('[data-prices]').forEach(btn=>btn.onclick=()=>{
  sample=+btn.dataset.prices
  $('entry').value=sample?'3575.825':''
  $('sl').value=sample?'3575.410':''
  $('tp').value=sample===9?'3584.059':sample===10?'3661.439':''
  calculate();savePlan()
})
fieldIds.forEach((id,i)=>$(id).oninput=()=>{if(i<3)sample=0;calculate();savePlan()})
$('export').onclick=()=>{
  const now=new Date()
  const state=checked()
  const lines=['Reaper | XAUUSD | BUY',now.toLocaleString('th-TH'),sample?'ตัวอย่างย้อนหลังภาพ '+sample:'แผนที่กรอกเอง','',
    ...checks.map(([n,title],i)=>(state[i]?'[x] ':'[ ] ')+title+' (ภาพ '+n+')'),'',
    ...fieldIds.map(id=>$(id).parentElement.textContent+'  '+($(id).value.trim()||(id==='fee'?'0':'—'))),
    ...['riskDist','gainDist','ratio','riskMsg','loss','profit','moneyMsg'].map(id=>$(id).parentElement.querySelector('small')?$(id).parentElement.querySelector('small').textContent+'  '+$(id).textContent:$(id).textContent),
    '','บันทึกและจุดที่ยกเลิกแผน',$('journal').value,'','ข้อมูลประมาณจากค่าที่กรอก ไม่มีการส่งคำสั่งซื้อขาย']
  const url=URL.createObjectURL(new Blob(['\uFEFF'+lines.join('\r\n')],{type:'text/plain;charset=utf-8'}))
  const link=document.createElement('a')
  link.href=url;link.download='Reaper-Plan-'+now.getFullYear()+'-'+two(now.getMonth()+1)+'-'+two(now.getDate())+'-'+two(now.getHours())+two(now.getMinutes())+'.txt'
  document.body.append(link);link.click();link.remove()
  setTimeout(()=>URL.revokeObjectURL(url),60000)
}
readPlan()
updateChecks()
calculate()
savePlan()
buildRail()
if(embedded){
  window.ReaperStudy={
    open(i,plan){
      if(full.open)full.close()
      if(pop.open)pop.close()
      show(i)
      tab(plan)
      if(plan&&innerWidth<=990)document.querySelector('.calc').scrollIntoView({block:'start'})
      window.focus()
    },
    index:()=>current
  }
  const initial=window.frameElement?.dataset
  window.ReaperStudy.open(Number(initial?.slide)||0,initial?.plan==='true')
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!pop.open&&!full.open){
      e.preventDefault()
      $('returnToGuard').click()
    }
  })
}else show(0)
