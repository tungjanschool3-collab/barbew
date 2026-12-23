import './bar-solution.css'

export function model({a,b,op,result,mode,remainder=0}, shown) {
  const unknown = shown ? result : '?'
  if (op === '+') return {parts:[a,b], labels:[a,b], hint:'นำสองส่วนมาต่อกันเพื่อหาผลรวม'}
  if (op === '−') return {parts:[b,result], labels:[b,unknown], total:a, hint:'นำ '+b+' ออกจาก '+a+' แล้วหาส่วนที่เหลือ'}
  const multiply = op === '×'
  const count = multiply ? (mode==='left'?a:b) : mode==='count'?result:b
  const each = multiply ? (mode==='left'?b:a) : mode==='count'?b:unknown
  const hint = multiply ? 'ส่วนละ '+each+' รวม '+count+' ส่วน' :
    mode==='count' ? 'แบ่ง '+a+' เป็นส่วนละ '+b+' ได้กี่ส่วนเต็ม' : 'แบ่ง '+a+' เท่า ๆ กัน '+b+' ส่วน แต่ละส่วนเท่าไร'
  const total = multiply ? null : a
  // Use a scale for dense groups and show any fractional last part at its actual width.
  const fraction = Math.round(count%1*100)/100
  const parts = Array(Math.min(24,Math.floor(count))).fill(1)
  if (count>=25) parts.splice(0,parts.length,Math.floor(count))
  if (fraction) parts.push(fraction)
  if (remainder) parts.push(remainder/b)
  const labels = parts.map((part,i)=>{
    if (remainder && i===parts.length-1) return shown ? remainder : '?'
    if (part<1) return part+' ส่วน'
    return parts.length<=6 && part===1 ? each : ''
  })
  return {parts,labels,hint,total,ticks:count>=25 ? Math.floor(count):0}
}

export function weightLesson(person, value) {
  const grams = Math.round(value*1000)
  if(person===2) return [{title:'น้ำหนักข้าวสาร',a:value,op:'×',b:3,result:grams*3/1000,unit:'กิโลกรัม'}]
  return [{title:'จำนวนถุงเต็ม',a:value,op:'÷',b:0.5,result:Math.floor(grams/500),
    unit:'ถุง',mode:'count',remainder:(grams%500)/1000}]
}

export function setupSolution(panel, key) {
  panel.ontoggle = null
  panel.querySelector('.bar-demo')?.remove()
  if (!key) return
  const summary = panel.querySelector('summary')
  const demo = document.createElement('section')
  demo.className = 'bar-demo'
  demo.innerHTML = `<div class="bar-stage" aria-live="polite" aria-atomic="true"></div>
    <footer><button type="button">ย้อนกลับ</button><button type="button"></button></footer>`
  panel.append(demo)
  const stage = demo.querySelector('.bar-stage')
  const [back,next] = demo.querySelectorAll('button')
  let position = 0
  let steps = key.lesson
  function draw() {
    demo.querySelector('footer').hidden = !steps
    if (!steps) {
      stage.textContent = 'กรอกน้ำหนักมากกว่า 0 ไม่เกิน 1,000 กิโลกรัม ทศนิยมไม่เกิน 3 ตำแหน่ง'
      return
    }
    const index = Math.floor(position/2)
    const shown = position%2===1
    const step = steps[index]
    const {title,a,b,op,result,unit,remainder} = step
    const {parts,labels,hint,total,ticks} = model(step,shown)
    const answer = result+' '+unit+(remainder===undefined?'':' เหลือ '+remainder+' กิโลกรัม')
    const equation = a+' '+op+' '+b+(remainder?' ได้เต็ม ':' = ')+answer
    stage.innerHTML = `<strong></strong><div class="bar-hint"></div>
      ${total!=null?'<div class="bar-total"></div>':''}
      <div class="bar-parts" aria-hidden="true"></div>
      <div class="bar-goal"></div><b class="bar-result"></b>`
    stage.querySelector('strong').textContent = 'ขั้นที่ '+(index+1)+'/'+steps.length+' · '+title
    stage.querySelector('.bar-hint').textContent = hint
    if(total!=null) stage.querySelector('.bar-total').textContent = total
    const strip = stage.querySelector('.bar-parts')
    parts.forEach((n,i)=>{
      const cell = document.createElement('span')
      cell.style.flex = n+' 1 0'
      cell.style.animationDelay = i*Math.min(150,900/parts.length)+'ms'
      if(ticks && !i) cell.style.setProperty('--ticks',ticks)
      cell.textContent = labels[i]
      strip.append(cell)
    })
    stage.querySelector('.bar-goal').textContent = title+' = '+(shown?answer:'?')
    stage.querySelector('.bar-result').textContent = shown ? equation : ''
    // Never squeeze long numbers across a narrow boundary.
    for (const cell of strip.children) {
      if(cell.scrollWidth>cell.clientWidth) cell.textContent=''
    }
    back.disabled = position===0
    next.textContent = !shown?'แสดงวิธีคิด':index===steps.length-1?'เริ่มใหม่':'ขั้นถัดไป →'
  }
  if (key.weight) {
    const label = document.createElement('label')
    label.textContent = 'น้ำหนักตัวแทนคนที่ '+key.weight+' (กก.) '
    const input = document.createElement('input')
    input.type='number'
    input.inputMode='decimal'
    input.min='0.001'
    input.max='1000'
    input.step='0.001'
    input.autocomplete='off'
    input.oninput=()=>{
      position=0
      steps=input.value && input.validity.valid ? weightLesson(key.weight,input.valueAsNumber):null
      draw()
    }
    label.append(input)
    demo.prepend(label)
  }
  back.onclick=()=>{position=Math.max(0,position-1);draw()}
  next.onclick=()=>{position=(position+1)%(steps.length*2);draw()}
  panel.ontoggle=()=>{
    summary.textContent=panel.open?'ซ่อนเฉลยบาร์โมเดล':'แสดงเฉลยบาร์โมเดลทีละขั้น'
    if(panel.open)draw()
  }
  panel.ontoggle()
}
