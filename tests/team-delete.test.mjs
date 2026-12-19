import test from 'node:test'
import assert from 'node:assert/strict'
import {teamStore} from '../server/team-store.js'
const slot='match-'+crypto.randomUUID()
const arg={action:'deleteMatch',slot,rev:1,idTime:123}
function run(staff,body=arg,login='teacher',result=true){
 const calls=[]
 const call=async(op,p)=>{if(op==='me')return {login,staff};calls.push({op,p});return result}
 return teamStore(call,body,status=>({status,calls}),{json:data=>({data,calls})})
}
test('students cannot delete',async()=>assert.deepEqual(await run(false),{status:403,calls:[]}))
test('reject non-matches, writes and missing versions',async()=>{
 for(const patch of [{slot:'rooms'},{slot:'active'},{slot:'list'},{slot:'bank'},{rev:0},{idTime:null},{data:{}},{action:'deleteAll'}])
 assert.deepEqual(await run(true,{...arg,...patch}),{status:400,calls:[]})
})
test('bound to session and exact revision',async()=>{
 const a=await run(true,{...arg,login:'other'}),b=await run(true,arg,'other')
 assert.notEqual(a.calls[0].p.id,b.calls[0].p.id)
 assert.deepEqual(a.calls,[{op:'teamDelete',p:{id:a.calls[0].p.id,match:slot.slice(6),ver:1,idTime:123}}])
 assert.equal(a.data.deleted,true)
 assert.equal((await run(true,arg,'teacher',false)).status,409)
})
