import {DatabaseSync} from 'node:sqlite'
import {play,award,upperTarget,targetDistance} from '../app/api/engine.js'
import assert from 'node:assert/strict'
const d=new DatabaseSync(':memory:')
d.exec('create table rooms(code text primary key,data text,rev integer,updated integer)')
const db={prepare:q=>({bind:(...a)=>({first:()=>d.prepare(q).get(...a),run:()=>({meta:d.prepare(q).run(...a)})})}),batch:b=>b.map(v=>v.run())}
let code,now=Date.now(),round=1
Date.now=()=>now
const keys=Array.from({length:11},()=>crypto.randomUUID()),go=(i,op='sync',phase,x={})=>play(db,{op,key:keys[i],code,name:'p'+i,phase,round,...x})
code=(await go(0,'create')).code
 assert.match(code,/^[A-HJ-NP-Z2-9]{4}$/)
for(let i=1;i<10;i++)await go(i,'join')
await assert.rejects(go(10,'join'))
await assert.rejects(go(0,'switch'))
assert.deepEqual([0,5,6,15,16,25,26].map(award),[4,4,3,3,2,2,0])
for(const edge of [-90,90]){
 assert.equal(award(targetDistance(edge,edge)),4)
 assert.equal(award(targetDistance(edge,-edge)),0)
 assert.equal(award(targetDistance(edge,-edge*.9)),0)
}
for(let a=-180;a<180;a++){
 const top=upperTarget(a)
 assert(Math.abs(top)<=90)
 for(let g=-90;g<=90;g++){
 const distance=Math.abs(top-g)
 assert.equal(targetDistance(a,g),distance)
 assert.equal(targetDistance(top,g),distance)
 }
}
console.log('All 360 wheel positions and 181 dial positions passed')
async function spinAt(player,angle){
 const original=Math.random
 try{
 Math.random=()=>(angle+180.5)/360
 return await go(player,'spin','spin',{value:100})
 }finally{Math.random=original}
}
async function setup(n){
 round=1
 code=(await go(0,'create')).code
 assert.match(code,/^[A-HJ-NP-Z2-9]{4}$/)
 for(let i=1;i<n;i++)await go(i,'join')
}
for(const size of [2,3,-3,4,5,6,7,8,9,10]){
 const n=Math.abs(size),solo=size<0
 await setup(n)
 const ids=Array.from({length:n},(_,i)=>i)
 const small=n<=3,rounds=solo?6:n>=9?10:8
 if(solo){
  assert.equal((await go(1,'format','lobby',{solo:true})).mode,'duel')
  assert.equal((await go(0,'format','lobby',{solo:true})).mode,'solo')
 }
 const start=await go(0,'start')
 assert.equal(start.mode,solo?'solo':small?'duel':'teams')
 assert.equal(start.rounds,rounds)
 const scores=solo?[0,0,0]:[0,0],givers=new Set()
 for(round=1;round<=rounds;round++){
  const t=solo?[1,2,0,2,0,1][round-1]:small?round%2:(round-1)%2
  const active=ids.filter(i=>i%2===t)
  const giver=solo?(round-1)%3:small?(n===2?(round-1)%2:[0,1,2,1][(round-1)%4]):active[Math.floor((round-1)/2)%active.length]
  const aim=solo?t:small?(n===2?t:[1,0,1,2][(round-1)%4]):active.find(i=>i!==giver),other=1-t
  const initial=await go(giver)
  assert.equal(initial.giver,'p'+giver)
  assert.equal(initial.phase,'draw')
  assert.equal(initial.activeTeam,t)
  if(small)assert.equal(initial.aimName,'p'+aim)
  givers.add(giver)
  assert.equal((await go(aim,'draw','draw',{pack:0})).phase,'waiting')
  await assert.rejects(go(giver,'draw','draw',{pack:9}),/Select/)
  const card=await go(giver,'draw','draw',{pack:round%2})
  assert.equal((await go(aim)).scale,card.scale)
  const flip=await go(giver,'flip','spin')
  assert.notEqual(card.scale,flip.scale)
  const covered=await spinAt(giver,round%2?0:180-10)
  assert.equal(covered.target,undefined)
  assert.equal((await go(giver,'open','covered')).phase,'covered')
  now+=2100
  const peek=await go(giver,'open','covered')
  assert.equal(peek.target,round%2?0:-10)
  for(const i of ids.filter(i=>i!==giver)){
   const h=await go(i,'open','covered')
   assert.equal(h.phase,'waiting')
   assert.equal(h.scale,flip.scale)
   for(const k of ['target','guess','remaining','points','clue','marker'])assert(!(k in h))
  }
  const closed=await go(giver,'close','peek')
  assert(!('marker' in closed || 'target' in closed))
  await go(giver,'share','clue',{clue:'Ocean'})
  for(const i of ids){
   const h=await go(i)
   assert.equal(h.clue,'Ocean')
   assert(!('marker' in h || 'target' in h))
   assert.equal(h.canAim,small?i===aim:i!==giver&&active.includes(i))
   assert.equal(h.target,undefined)
   if(!h.canAim)assert.equal((await go(i,'lock','guess',{value:10})).phase,'guess')
  }
  for(const value of [-90,15,90]){
   await go(aim,'slide','guess',{value})
   assert.equal((await go(giver)).guess,value)
   if(!small)assert.equal((await go(other)).guess,value)
  }
  for(const value of [-91,91])assert.equal((await go(aim,'lock','guess',{value})).phase,'guess')
  const delta=[3,-10,18,-35][(round-1)%4],value=peek.target+delta
  let result=await go(aim,'lock','guess',{value})
  const points=award(Math.abs(delta))
  let bonus=0
  if(!small){
   assert.equal(result.phase,'predict')
   assert.deepEqual(result.score,scores)
   for(const i of ids){
    const h=await go(i)
    assert.equal(h.canPredict,i%2!==t)
    assert.equal(h.guess,value)
    assert(!('marker' in h || 'target' in h))
    for(const k of ['points','target','bonus','prediction'])assert(!(k in h))
   }
   assert.equal((await go(aim,'slide','guess',{value:0})).guess,value)
   assert.equal((await go(giver,'predict','predict',{direction:'left'})).phase,'predict')
   assert.equal((await go(other,'predict','predict',{direction:'up'})).phase,'predict')
   const direction=round%4===0?'left':delta>0?'left':'right'
   bonus=[0,1,1,0][(round-1)%4]
   result=await go(other,'predict','predict',{direction})
   assert.equal(result.prediction,direction)
   assert.deepEqual((await go(other,'predict','predict',{direction})).score,result.score)
  }
  scores[t]+=points;if(bonus)scores[1-t]+=bonus
  assert.equal(result.phase,'result')
  assert.equal(result.marker,undefined)
  assert.equal(result.points,points)
  assert.equal(result.bonus,bonus)
  assert.deepEqual(result.score,scores)
  assert.equal(result.target,peek.target)
  const next=await go(0,'next','result')
  if(round===rounds)assert.equal(next.phase,'result')
 }
 assert.equal(givers.size,n)
 assert.equal((await go(0,'reset')).phase,'lobby')
}
console.log('2–10 players: complete matches, role rotation, privacy, live dial and bonus scoring passed')
await setup(4)
await go(2,'switch')
await assert.rejects(go(0,'start'),/at least two/)
await setup(1)
const add=(name,team)=>go(0,'addSeat','lobby',{name,team})
await add('Alex',0)
await add('Lee',0)
await go(1,'join')
assert.equal((await go(0,'start')).phase,'handoff')
assert.equal((await go(0,'draw','draw',{pack:0})).scale,undefined)
await go(0,'ready','handoff')
await go(0,'draw','draw',{pack:0})
await spinAt(0,90)
now+=2500
assert.equal((await go(0,'open','covered')).target,90)
const shield=await go(0,'resume')
assert.equal(shield.phase,'handoff')
assert.equal(shield.target,undefined)
assert.equal((await go(0,'ready','handoff')).phase,'shield')
assert.equal((await go(0,'ready','shield')).target,90)
assert.equal((await go(0,'close','peek')).marker,undefined)
const pass=await go(0,'share','clue',{clue:'Ice'})
assert.equal(pass.phase,'pass')
assert.equal(pass.marker,undefined)
assert(!pass.canAim)
assert.equal((await go(0,'ready','pass')).canAim,true)
assert.equal((await go(0)).marker,undefined)
await go(0,'lock','guess',{value:80})
assert.deepEqual((await go(1,'predict','predict',{direction:'right'})).score,[3,1])
await go(0,'next','result')
round++
assert.equal((await go(0)).giver,'Alex')
await go(0,'leave')
const remaining=await go(1)
assert.equal(remaining.phase,'lobby')
assert.equal(remaining.players[0].id,remaining.id)
await assert.rejects(go(0,'sync'),/Session ended/)
console.log('Shared screen privacy, guest clue giver, roster limits and host transfer passed')
await setup(1)
await add('Jo',0)
assert.equal((await go(0,'start')).phase,'handoff')
await go(0,'ready','handoff')
await go(0,'draw','draw',{pack:1})
await spinAt(0,10)
now+=2100
await go(0,'open','covered')
assert.equal((await go(0,'close','peek')).marker,undefined)
assert.equal((await go(0,'share','clue',{clue:''})).phase,'pass')
await go(0,'ready','pass')
assert.deepEqual((await go(0,'lock','guess',{value:10})).score,[0,4])
assert.equal((await go(0,'next','result')).giver,'Jo')
console.log('Single-device duel and spoken clue passed')
const oldCode=code
const originalRandom=crypto.getRandomValues
const indices=Array.from(code,c=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'.indexOf(c))
let draws=0
try{
 crypto.getRandomValues=buf=>{buf.set(indices);if(draws++)buf[0]=(buf[0]+draws)%32;return buf}
 const created=await go(0,'create')
 assert.notEqual(created.code,oldCode)
 assert(draws>=2)
}finally{crypto.getRandomValues=originalRandom}
assert.equal((await go(0)).round,2)
d.prepare('UPDATE rooms SET code=? WHERE code=?').run('ABC234',oldCode)
code='abc234'
assert.equal((await go(0)).code,'ABC234')
console.log('Hidden target, four-character codes, collision retries and existing links passed')
