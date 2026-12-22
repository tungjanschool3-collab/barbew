import './bar-solution.css'

const lessons = {
  sugar: [
    ['หาน้ำหนักน้ำตาลในถุงใหญ่ 3 ถุง', 'ถุงละ 2.4 กก.', [2.4, 2.4, 2.4], 'น้ำหนักรวม', '7.2 กก.'],
    ['รวมน้ำตาลที่มีอยู่เดิม', 'ถุงใหญ่รวม 7.2 กก. และของเดิม 1.8 กก.', [7.2, 1.8], 'น้ำหนักทั้งหมด', '9 กก.'],
    ['แบ่งน้ำตาลใส่ถุงเล็ก', '9 กก. แบ่งถุงละ 0.5 กก.', Array(18).fill(0.5), 'จำนวนถุงเล็ก', '18 ถุง']
  ],
  ribbon: [
    ['รวมริบบิ้นเดิมกับที่ซื้อเพิ่ม', 'เดิม 3.75 ม. ซื้อเพิ่ม 2.45 ม.', [3.75, 2.45], 'ความยาวรวม', '6.2 ม.'],
    ['หาความยาวริบบิ้นที่เหลือ', 'ยาว 6.2 ม. ใช้ผูกกล่อง 2.6 ม.', [2.6, 3.6], 'ริบบิ้นที่เหลือ', '3.6 ม.'],
    ['ตัดริบบิ้นเป็นเส้นเท่า ๆ กัน', '3.6 ม. ตัดเส้นละ 0.45 ม.', Array(8).fill(0.45), 'จำนวนเส้น', '8 เส้น']
  ]
}

export function setupSolution(panel, item) {
  const summary = panel.querySelector('summary')
  const list = panel.querySelector('ol')
  panel.querySelector('.bar-demo')?.remove()
  panel.ontoggle = null
  list.hidden = !!item?.model
  summary.textContent = 'ดูเฉลย 3 ขั้นตอน'
  if (!item?.model) return

  const steps = lessons[item.model]
  const demo = document.createElement('section')
  demo.className = 'bar-demo'
  demo.innerHTML = `<div aria-live="polite" aria-atomic="true"></div>
    <footer><button type="button">ย้อนกลับ</button><button type="button"></button></footer>`
  panel.append(demo)
  const [back, next] = demo.querySelectorAll('button')
  let position = 0
  function draw() {
    const index = Math.floor(position / 2)
    const shown = position % 2 === 1
    const [title, hint, parts, goal, answer] = steps[index]
    const subtract = item.model === 'ribbon' && index === 1
    const pieces = parts.map((n,i) => {
      const label = index === 2 ? '' : subtract && i === 1 && !shown ? '?' : n
      return `<span style="flex:${n} 1 0;animation-delay:${i * (index === 2 ? 42 : 140)}ms">${label}</span>`
    })
    demo.firstElementChild.innerHTML = `
      <strong>ขั้นที่ ${index+1}/3 · ${title}</strong>
      <div>${hint}</div>
      ${subtract ? '<div class="bar-total">6.2 ม.</div>' : ''}
      <div class="bar-parts" aria-hidden="true">${pieces.join('')}</div>
      <div class="bar-goal">${goal} = ${shown ? answer : '?'}</div>
      ${shown ? '<b class="bar-result"></b>' : ''}`
    if (shown) demo.querySelector('.bar-result').textContent = item.steps[index]
    back.disabled = position === 0
    next.textContent = !shown ? 'แสดงวิธีคิด' : index === 2 ? 'เริ่มใหม่' : 'ขั้นถัดไป →'
  }
  back.onclick = () => { position = Math.max(0, position-1); draw() }
  next.onclick = () => { position = (position+1) % (steps.length*2); draw() }
  panel.ontoggle = () => {
    summary.textContent = panel.open ? 'ซ่อนเฉลยบาร์โมเดล' : 'แสดงเฉลยบาร์โมเดลทีละขั้น'
    if (panel.open) draw()
  }
  panel.ontoggle()
}
