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
import {decks} from '../app/api/cards.js'
await go(1,'join')
const faces=new Set()
for(const pack of [0,1]){
 assert.equal(decks[pack].length,600)
 let last=[]
 for(let n=0;n<=300;n++){
  await go(0,'start')
  const a=await go(0,'draw','draw',{pack})
  const b=await go(0,'flip','spin')
  assert.equal(a.side,1-b.side)
  assert.equal((await go(1)).scale,undefined)
  for(const face of [a.scale,b.scale]){
   assert(!last.includes(face))
   const ends=face.toLowerCase().split('|').sort()
   assert.equal(ends.length,2)
   assert.notEqual(ends[0],ends[1])
   assert(ends.every(t=>t.length&&t===t.trim()&&t.length<=23))
   const key=ends.join('|')
   assert.equal(faces.has(key),n===300,face)
   faces.add(key)
  }
  last=[a.scale,b.scale]
  await go(0,'reset')
 }
}
assert.equal(faces.size,1200)
console.log('600 distinct cards, 1,200 unique faces, both deck cycles, resets and privacy passed')
