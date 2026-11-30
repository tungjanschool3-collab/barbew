// Experimental semantic similarity: model runs locally in the browser.
let loading;
async function model(progress){
 if(!loading)loading=(async()=>{const {pipeline,env}=await import(/* @vite-ignore */ 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/+esm');env.allowLocalModels=false;return pipeline('feature-extraction','Xenova/paraphrase-multilingual-MiniLM-L12-v2',{device:'wasm',dtype:'q8',progress_callback:progress})})().catch(e=>{loading=null;throw e});
 return loading;
}
export function cosine(a,b){let dot=0,aa=0,bb=0;for(let i=0;i<a.length;i++){dot+=a[i]*b[i];aa+=a[i]*a[i];bb+=b[i]*b[i]}return aa&&bb?dot/Math.sqrt(aa*bb):0}
export async function analyzeMeaning(text,kind,progress){
 const refs=kind==='goal'?['หาจำนวนเงินที่บีมต้องจ่ายทั้งหมด','คำนวณยอดชำระหลังพิจารณาส่วนลด']:['ปัดราคาสินค้าให้คำนวณง่ายแล้วเปรียบเทียบกับคำตอบจริง','อธิบายวิธีประมาณค่าและความแตกต่างจากผลคำนวณ'];
 const pipe=await model(progress);const vectors=(await pipe([String(text).slice(0,600),...refs],{pooling:'mean',normalize:true})).tolist();
 const similarity=Math.max(...vectors.slice(1).map(v=>cosine(vectors[0],v)));
 return similarity>=.65?'ข้อความมีแนวคิดใกล้กับตัวอย่าง ลองตรวจความครบถ้วนและตัวเลขอีกครั้ง':'ลองอธิบายให้ชัดขึ้นว่า '+(kind==='goal'?'ต้องหาจำนวนเงินอะไร':'ประมาณอย่างไรและเปรียบเทียบกับคำตอบจริงอย่างไร');
}
export function mountSemantic(root,readText,kind){
 const box=document.createElement('div');box.className='semantic-assist';const note=document.createElement('p');note.textContent='AI ทดลอง (ไม่ให้คะแนน): ดาวน์โหลดโมเดลจากอินเทอร์เน็ตเมื่อเลือกใช้ครั้งแรก อาจใช้ข้อมูลและหน่วยความจำมาก คำตอบประมวลผลบนเครื่อง ห้ามใส่ชื่อจริงหรือข้อมูลส่วนตัว';const button=document.createElement('button');button.type='button';button.textContent='ทดลองให้ AI ช่วยอ่านคำตอบ';const result=document.createElement('p');result.setAttribute('role','status');box.append(note,button,result);root.append(box);
 button.onclick=async()=>{const text=String(readText()||'').trim();if(!text){result.textContent='เขียนคำตอบก่อนนะ';return}button.disabled=true;result.textContent='กำลังโหลดโมเดลหรือวิเคราะห์บนเครื่อง...';try{const hint=await analyzeMeaning(text,kind,p=>{if(p.status==='progress'&&Number.isFinite(p.progress))result.textContent='กำลังดาวน์โหลดโมเดล '+Math.round(p.progress)+'%'});result.textContent=hint+' (AI ทดลอง อาจคลาดเคลื่อน ให้ครูตรวจสอบ)'}catch{result.textContent='อุปกรณ์นี้ยังเปิด AI ไม่สำเร็จ ใช้ปุ่มคำใบ้ตามปกติได้'}finally{button.disabled=false}};
}
