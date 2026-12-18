export const stages=['ข้อมูลที่ให้','สิ่งที่ถาม','บาร์และคำตอบ']
export function summary(games){
  const students=new Map(),rooms=new Map(),answers=[]
  function tally(group,key,room,name,entries){
    if(!group.has(key))group.set(key,{room,name,wins:[0,0,0],tries:[0,0,0],games:new Set()})
    const r=group.get(key)
    for(const {stage,ok,id} of entries){
      r.tries[stage]++
      if(ok)r.wins[stage]++
      r.games.add(id)
    }
  }
  for(const game of games)for(const team of game.teams){
    const entries=team.history.map(h=>({...h,id:game.id}))
    tally(rooms,game.room,game.room,'ทั้งห้อง',entries)
    team.members.forEach((name,i)=>tally(students,JSON.stringify([game.room,name]),game.room,name,entries.filter(h=>h.seat===i)))
    for(const h of entries)answers.push([game.date,game.room,team.name,team.members[h.seat]||'ทั้งทีม',h.round,stages[h.stage],h.problem,h.picked,h.answer,h.status])
  }
  return {rooms:[...rooms.values()],students:[...students.values()],answers}
}
export function line(r){
  const sum=a=>a.reduce((x,y)=>x+y,0)
  const scores=r.tries.map((n,i)=>n?r.wins[i]/n:Infinity)
  const min=Math.min(...scores)
  const weak=!Number.isFinite(min)?'ยังไม่มีข้อมูล':min===1?'ถูกครบที่ตอบ':stages.filter((_,i)=>scores[i]===min).join(', ')
  return [r.room,r.name,r.games.size,sum(r.wins),sum(r.tries),...r.tries.map((n,i)=>n?r.wins[i]+'/'+n:'–'),weak]
}
export const headers=['ห้อง','ผู้ตอบ','เกมที่ตอบ','ถูก','จำนวนตา',...stages,'ควรฝึกเพิ่ม']
