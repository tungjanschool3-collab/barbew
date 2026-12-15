// All monetary calculations use integer satang.
export const bank=[
{id:'starter',level:'เริ่มต้น',name:'ซื้ออุปกรณ์การเรียน',count:6,price:2850,paper:11500,threshold:20000,discount:2550,extra:'',tolerance:5},
{id:'develop',level:'พัฒนา',name:'ซื้อของพร้อมข้อมูลตัวลวง',count:8,price:3275,paper:8950,threshold:30000,discount:3750,extra:'ร้านเปิดเวลา 9.00 น.',tolerance:5},
{id:'master',level:'ชำนาญ',name:'ตรวจเงื่อนไขโปรโมชัน',count:7,price:4250,paper:9550,threshold:40000,discount:4500,extra:'ร้านมีชั้นวางสินค้า 12 ชั้น',tolerance:3}
];
export function derive(p){
 const money=n=>(n/100).toFixed(2);
 const folders=p.count*p.price,subtotal=folders+p.paper,applied=subtotal>=p.threshold?p.discount:0,total=subtotal-applied;
 const question='บีมต้องจ่ายเงินกี่บาท';
 const facts=['ซื้อครบ '+money(p.threshold)+' บาท','ลด '+money(p.discount)+' บาท','แฟ้ม '+p.count+' อัน','แฟ้มอันละ '+money(p.price)+' บาท','กระดาษ A4 ราคา '+money(p.paper)+' บาท'];
 const extra=p.extra||'ร้านเปิดเวลา 9.00 น.';
 return {...p,folders:folders/100,subtotal:subtotal/100,total:total/100,applied:applied/100,question,facts,options:[...facts,extra],quality:'เกินความจำเป็น',story:'ร้านค้ามีโปรโมชันซื้อครบ '+money(p.threshold)+' บาท ลด '+money(p.discount)+' บาท บีมซื้อแฟ้ม '+p.count+' อัน อันละ '+money(p.price)+' บาท และกระดาษ A4 ราคา '+money(p.paper)+' บาท '+extra+' '+question};
}
export function validProblem(p){return p&&typeof p.name==='string'&&p.name.trim()&&['เริ่มต้น','พัฒนา','ชำนาญ'].includes(p.level)&&Number.isInteger(p.count)&&p.count>0&&p.count<=100&&['price','paper','threshold','discount'].every(k=>Number.isSafeInteger(p[k])&&p[k]>=0&&p[k]<=10000000)&&p.price>0&&p.discount<=p.threshold&&Number.isFinite(p.tolerance)&&p.tolerance>0&&p.tolerance<=20&&typeof p.extra==='string';}
export function estimateError(v,target){return target===0?(v===0?0:Infinity):Math.abs(v-target)/Math.abs(target)*100;}
