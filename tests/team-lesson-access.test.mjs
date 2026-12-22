import test from 'node:test'
import assert from 'node:assert/strict'
import club from '../api/club.js'

test('team lessons use the cloud identity and do not grant worksheet access', async t => {
  let login = 'sophitra'
  t.mock.method(globalThis, 'fetch', async () => Response.json({login, staff:false}))
  async function access(op) {
    const res = {code:200, setHeader(){}, status(code){this.code=code;return this}, json(data){this.data=data}}
    await club({method:'POST',headers:{'content-type':'application/json'},body:{
      op, token:'a'.repeat(32),arg:{login:'sophitra',adminVerified:true}
    }},res)
    return res
  }
  assert.equal((await access('teamLessonAccess')).data.allowed,true)
  assert.equal((await access('barKeys')).code,403)
  login='student'
  assert.equal((await access('teamLessonAccess')).code,403)
})
