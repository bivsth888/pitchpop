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
let cards=new Set()
for(let match=0;match<4;match++){
await go(0,'start')
for(round=1;round<=8;round++){
 const a=(round-1)%2,b=1-a
 async function hidden(card){
  for(const i of [b,b+2,b+4,b+6,b+8]){
   const h=await go(i)
   assert.equal(h.phase,'waiting')
   for(const k of ['scale','pack','side'])assert.equal(h[k],card?.[k])
   for(const k of ['target','remaining','guess','points','clue'])assert(!(k in h))
  }
 }
 await hidden()
 const pack=match%2
 await assert.rejects(go(a,'draw','draw'),/Refresh/)
 await assert.rejects(go(a,'draw','draw',{pack:55}),/Select/)
 const face=await go(a,'draw','draw',{pack});await hidden(face)
 assert.equal(face.phase,'spin')
 assert.equal(face.pack,pack)
 assert.equal(face.scale.split('|').length,2)
 assert.equal((await go(a,'draw','draw',{pack})).scale,face.scale)
 assert.equal((await go(a+2)).scale,face.scale)
 const flip=await go(a,'flip','spin');assert.notEqual(face.scale,flip.scale)
 await hidden(flip)
 cards.add(face.scale);cards.add(flip.scale)
 const covered=await spinAt(a,[-91,91,110,-110,179,-180,95,-94][round-1]);assert.equal(covered.target,undefined);await hidden(flip)
 assert.equal((await go(a,'open','covered')).phase,'covered')
 now+=2050
 const peek=await go(a,'open','covered');await hidden(flip)
 const expected=[89,-89,-70,70,-1,0,-85,86][round-1]
 assert.equal(peek.target,expected)
 assert.equal((await go(a,'respin','peek')).target,expected)
 const closed=await go(a,'close','peek');assert.equal(closed.target,undefined);await hidden(flip)
 await go(a,'share','clue',{clue:'ice'})
 const g=await go(b);assert.equal(g.target,undefined);assert.equal(g.clue,'ice')
 assert.equal((await go(a,'lock','guess',{value:0})).phase,'guess')
 for(const angle of [-90,-35,0,42,90]){
  assert.equal((await go(b,'slide','guess',{value:angle})).guess,angle)
  const viewer=await go(a)
  assert.equal(viewer.guess,angle)
  assert(!('target' in viewer||'points' in viewer))
  assert.equal((await go(a,'slide','guess',{value:angle===0?5:0})).guess,angle)
 }
 for(const angle of [-91,91])assert.equal((await go(b,"lock","guess",{value:angle})).phase,"guess")
 const result=await go(b,'lock','guess',{value:peek.target})
 assert.equal(result.points,4)
 await go(a,'next','result')
}
assert.deepEqual((await go(0)).score,[16,16])
await go(0,'reset')
}
assert.equal(cards.size,64)
console.log('32 spins, 64 faces, privacy, lid delay, scoring and turn checks passed')
round=1
code=(await go(0,'create')).code
const add=(i,name,team)=>go(i,'addSeat','lobby',{name,team})
await add(0,'Alex',1)
await add(0,'Lee',0)
const joined=await go(1,'join')
assert.equal(joined.players.length,4)
assert.equal(joined.players.filter(p=>p.local).length,1)
assert.equal(joined.players[3].team,1)
await assert.rejects(go(1,'switch','lobby',{seat:joined.players[1].id}))
await assert.rejects(add(0,'Lee',1))
assert.equal((await go(0,'start')).phase,'handoff')
await assert.rejects(add(0,'Z',1))
const gated=await go(0,'draw','draw',{pack:0})
assert.equal(gated.phase,'handoff')
assert.equal(gated.scale,undefined)
await go(0,'ready','handoff')
await go(0,'draw','draw',{pack:1})
await spinAt(0,-90)
now+=2500
const first=await go(0,'open','covered')
assert.equal(first.target,-90)
assert.equal((await go(1)).target,undefined)
await go(0,'close','peek')
const pass=await go(0,'share','clue',{clue:'Sample'})
assert.equal(pass.phase,'pass')
assert.equal(pass.scale,first.scale)
assert.equal(pass.target,undefined)
assert.equal(pass.guess,undefined)
assert.equal((await go(1)).phase,'guess')
await go(0,'ready','pass')
await go(1,'slide','guess',{value:12})
assert.equal((await go(0)).guess,12)
assert.deepEqual((await go(0,'lock','guess',{value:90})).score,[0,0])
await go(0,'next','result')
round++
await go(0,'ready','handoff')
await go(1,'draw','draw',{pack:1})
await spinAt(1,120)
now+=2500
const next=await go(1,'open','covered')
assert.equal(next.target,-60)
const protectedView=await go(0)
assert.equal(protectedView.phase,'shield')
assert.equal(protectedView.scale,next.scale)
assert.equal(protectedView.target,undefined)
assert.equal((await go(0,'ready','shield')).target,next.target)
assert.equal((await go(0,'resume')).phase,'handoff')
await go(1,'close','peek')
await go(1,'share','clue',{clue:'Test'})
await go(0,'ready','pass')
assert.deepEqual((await go(0,'lock','guess',{value:next.target})).score,[4,0])
await go(1,'leave')
await go(0,'reset')
const only=await go(0,'start')
assert.equal(only.phase,'handoff')
assert.equal(only.players.length,3)
await go(0,'reset')
await go(0,'removeSeat','lobby',{seat:only.players[2].id})
assert.equal((await go(0,'start')).phase,'handoff')
console.log('Shared device seats, permissions, remote lid, refresh and alternating team scores passed')
await go(0,'reset')
await go(1,'join')
await go(2,'join')
await go(0,'start')
await go(0,'ready','handoff')
await go(0,'draw','draw',{pack:1})
assert.equal((await go(0,'reset')).phase,'lobby')
assert.equal((await go(1)).players.length,4)
await go(0,'start')
await go(0,'leave')
const remaining=await go(1)
assert.equal(remaining.players.length,2)
assert.equal(remaining.players[0].id,remaining.id)
assert.equal((await go(1,'reset')).phase,'lobby')
await assert.rejects(go(0,'sync'),/Session ended/)
console.log('Host reset, shared leave and host transfer passed')
