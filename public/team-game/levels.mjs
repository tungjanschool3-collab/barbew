import {calculate,fmt} from './model.mjs?v=decimal38'

// The operation filter describes the last calculation. Each preceding result
// supplies the left operand of the following calculation.
export function levelBank(depth){
 const bank=[]
 for(const mode of ['integer','decimal'])for(const op of ['add','sub','mul','div'])for(let i=0;i<20;i++){
  const d=mode==='decimal',three=depth===3,j=i%5,k=Math.floor(i/5)
  const name=['ปอนด์','ใบบัว','มะลิ','ต้นกล้า','นัท'][j]
  const item=['น้ำตาล','ข้าวสาร','ส้ม','แป้ง','ถั่ว'][j]
  const steps=[],givens=[],goals=[]
  const step=(op,a,b,unit,goal)=>{
   steps.push({op,a,b,unit,goal,mode})
   goals.push(goal)
   return calculate(op,a,b)
  }
  let problem,ask
  if(op==='add'||op==='sub'){
   const a=10+i+(d ? 0.5 : 0),b=4+j+(d ? 0.2 : 0),c=2+k+(d ? 0.1 : 0),last=3+k+(d ? 0.4 : 0)
   const add=op==='add'
   const act=add?'ซื้อเชือกเพิ่ม':'ตัดเชือกไปใช้'
   givens.push(name+'มีเชือก '+fmt(a)+' เมตร',name+'ได้รับเชือกเพิ่ม '+fmt(b)+' เมตร')
   let v=step('add',a,b,'เมตร','ความยาวเชือกหลังได้รับเพิ่มครั้งแรก')
   if(three){
    givens.push(name+'แบ่งเชือกให้เพื่อน '+fmt(c)+' เมตร')
    v=step('sub',v,c,'เมตร','ความยาวเชือกหลังแบ่งให้เพื่อน')
   }
   givens.push(name+(add?'ซื้อเชือกเพิ่ม ':'ตัดเชือกไปใช้ ')+fmt(last)+' เมตร')
   problem=givens[0]+' ได้รับเชือกเพิ่ม '+fmt(b)+' เมตร '+(three?'แบ่งเชือกให้เพื่อน '+fmt(c)+' เมตร ':'')+'จากนั้น'+act+' '+fmt(last)+' เมตร ตอนนี้'+name+'มีเชือกยาวรวมกี่เมตร'
   ask='ความยาวเชือกของ'+name+'ในตอนท้าย'
   goals.push('ความยาวเชือกเดิมของ'+name,'ความยาวเชือกที่ได้รับเพิ่ม',add?'ความยาวเชือกที่ซื้อเพิ่ม':'ความยาวเชือกที่ตัดไปใช้','ความยาวเชือกที่เปลี่ยนไปจากเดิม','ครึ่งหนึ่งของความยาวเชือกเดิม','สองเท่าของความยาวเชือกที่ได้รับครั้งแรก')
   step(op,v,last,'เมตร',ask)
   steps[0].why='นำความยาวเชือกเดิมบวกกับความยาวที่ได้รับเพิ่ม'
   if(three)steps[1].why='ลบความยาวเชือกที่แบ่งให้เพื่อนออก'
   steps.at(-1).why=add?'บวกความยาวเชือกที่ซื้อเพิ่ม':'ลบความยาวเชือกที่ตัดไปใช้'
  }else if(op==='mul'){
   const price=6+j+(d ? 0.5 : 0),cut=2+(d ? 0.2 : 0),fee=1+(d ? 0.1 : 0),bags=2+k
   givens.push(item+'ราคาเดิมถุงละ '+fmt(price)+' บาท','ร้านลดราคา'+item+'ถุงละ '+fmt(cut)+' บาท')
   let v=step('sub',price,cut,'บาทต่อถุง','ราคาต่อถุงหลังลด')
   if(three){
    givens.push('ร้านคิดค่าห่อ'+item+'ถุงละ '+fmt(fee)+' บาท')
    v=step('add',v,fee,'บาทต่อถุง','ราคาต่อถุงรวมค่าห่อ')
   }
   givens.push(name+'ซื้อ'+item+' '+bags+' ถุง')
   problem='ร้านขาย'+item+'ถุงละ '+fmt(price)+' บาท วันนี้ร้านลดราคาถุงละ '+fmt(cut)+' บาท '+(three?'และคิดค่าห่อเพิ่มถุงละ '+fmt(fee)+' บาท ':'')+givens.at(-1)+' '+name+'ต้องจ่ายเงินทั้งหมดกี่บาท'
   ask='เงินทั้งหมดที่'+name+'ต้องจ่าย'
   goals.push('ราคาเดิมต่อถุง','ส่วนลดต่อถุง','จำนวนถุงที่ซื้อ','ส่วนลดรวมทุกถุง','ราคารวมก่อนลด','ราคาก่อนลดของสินค้า 2 ถุง')
   step(op,v,bags,'บาท',ask)
   steps[0].why='ลบส่วนลดออกจากราคาเดิมของหนึ่งถุง'
   if(three)steps[1].why='บวกค่าห่อสำหรับหนึ่งถุงเข้ากับราคาหลังลด'
   steps.at(-1).why='คูณราคาสุทธิต่อถุงด้วยจำนวน '+bags+' ถุง'
  }else{
   const weight=d?[1.5,2.5,3.5,1.2,2.2][j]:2+j,bags=3+k
   const sold=3+j+(d ? 0.5 : 0),extra=2+(d ? 0.2 : 0)
   const start=calculate('sub',calculate('add',calculate('mul',weight,bags),sold),three?extra : 0)
   let v=start
   givens.push('ร้านมี'+item+' '+fmt(start)+' กิโลกรัม')
   if(three){
    givens.push('ร้านรับ'+item+'เพิ่ม '+fmt(extra)+' กิโลกรัม')
    v=step('add',start,extra,'กิโลกรัม','น้ำหนักหลังรับเพิ่ม')
   }
   givens.push('ร้านขาย'+item+'ไป '+fmt(sold)+' กิโลกรัม','ร้านแบ่ง'+item+'ที่เหลือใส่ถุง ถุงละ '+fmt(weight)+' กิโลกรัม')
   v=step('sub',v,sold,'กิโลกรัม','น้ำหนักที่เหลือหลังขาย')
   problem=givens[0]+' '+(three?'รับ'+item+'เพิ่ม '+fmt(extra)+' กิโลกรัม ':'')+'ขายไป '+fmt(sold)+' กิโลกรัม แล้วแบ่ง'+item+'ที่เหลือใส่ถุงให้หมด ถุงละ '+fmt(weight)+' กิโลกรัม จะแบ่งได้กี่ถุง'
   ask='จำนวนถุง'+item+'ที่แบ่งได้'
   goals.push('น้ำหนักเดิมของ'+item,'น้ำหนัก'+item+'ที่ขายไป','น้ำหนัก'+item+'ต่อถุง','น้ำหนักรวมสองถุง','น้ำหนักครึ่งถุง','น้ำหนักของสินค้าหนึ่งถุงครึ่ง')
   step(op,v,weight,'ถุง',ask)
   if(three)steps[0].why='บวกน้ำหนักที่รับเพิ่มเข้ากับน้ำหนักเดิม'
   steps.at(-2).why='ลบน้ำหนักที่ขายไปจากน้ำหนักที่มีอยู่'
   steps.at(-1).why='นำน้ำหนักที่เหลือหารด้วยน้ำหนักถุงละ '+fmt(weight)+' กิโลกรัม'
  }
  bank.push({...steps.at(-1),id:[depth,mode,op,i].join('-'),problem,ask,givens,steps,goals:goals.filter(t=>t!==ask)})
 }
 return bank
}
