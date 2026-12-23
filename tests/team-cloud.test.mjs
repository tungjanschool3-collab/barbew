import test from 'node:test'
import assert from 'node:assert/strict'
import {createDealer,makeBank} from '../public/team-game/model.mjs'
import {line,summary} from '../public/team-game/stats.mjs'
import {teamStore} from '../server/team-store.js'
test('restore rotation and deck',()=>{
 const pool=makeBank().filter(q=>q.mode==='integer')
 const deal=createDealer(pool,4,()=>.3)
 deal()
 const resume=createDealer(pool,4,()=>.3,JSON.parse(JSON.stringify(deal.state())))
 for(let i=0;i<30;i++)assert.deepEqual(deal(),resume())
})
test('same name in two rooms, unanswered, timed out and weak stage',()=>{
 const games=['A','B','A'].map((room,id)=>({room,id,teams:[{members:['Kai','Bee'],history:[{seat:0,stage:0,ok:true},{seat:0,stage:2,ok:false,status:'หมดเวลา'}]}]}))
 const {students,rooms,answers}=summary(games)
 assert.equal(students.length,4);assert.equal(answers.length,6)
 assert.deepEqual(line(rooms[0]).slice(2),[2,2,4,'2/2','–','0/2','บาร์และคำตอบ'])
 assert.equal(line(students[1]).at(-1),'ยังไม่มีข้อมูล')
})
test('student cannot modify teacher bank or rooms and stale sessions cannot overwrite',async()=>{
 let stored
 const call=async(op,a)=>op==='me'?{login:'qa',staff:false}:op==='read'?stored:(stored={...a,ver:1})
 const req=arg=>teamStore(call,arg,status=>status,{json:x=>x})
 for(const slot of ['rooms','bank'])assert.equal(await req({slot,data:[],rev:0}),403)
 assert.equal((await req({slot:'active',data:{level:1},rev:0})).rev,1)
 assert.equal(await req({slot:'active',data:{level:2},rev:0}),409)
 assert.equal((await req({slot:'active'})).data.level,1)
})
test('recover a committed answer whose acknowledgement was lost without accepting another device',async()=>{
 let stored
 const call=async(op,a)=>op==='me'?{login:'qa',staff:false}:op==='read'?stored:(stored={...a,ver:a.ver+1})
 const save=(writeId,pendingIds=[])=>teamStore(call,{slot:'active',data:{writeId},rev:0,writeId,pendingIds},status=>status,{json:x=>x})
 const a='a'.repeat(36),b='b'.repeat(36),c='c'.repeat(36)
 assert.equal((await save(a)).rev,1)
 assert.equal((await save(b,[a])).rev,2)
 assert.equal(await save(c,[a]),409)
})
test('saved team configurations are private per member and do not replace progress',async()=>{
 const docs=new Map()
 const request=(login,slot,data)=>teamStore(async(op,arg)=>{
   if(op==='me')return {login,staff:false}
   if(op==='read')return docs.get(arg.id)
   docs.set(arg.id,{...arg,ver:1})
   return {ver:1}
 },{slot,data,rev:0},s=>s,{json:x=>x})
 const teams=[{label:'ป.6',room:'6',teams:[{name:'ฟ้า',hat:1},{name:'ทอง',hat:2}]}]
 await request('first','active',{round:3})
 assert.equal((await request('first','lineups',teams)).rev,1)
 assert.deepEqual((await request('first','lineups')).data,teams)
 assert.equal((await request('second','lineups')).data,null)
 assert.equal((await request('first','active')).data.round,3)
})
