import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
const script=readFileSync(new URL('../docs/pitchpop-v21.js',import.meta.url),'utf8')
const effects=script.slice(script.indexOf('let effectsOn'),script.indexOf('game.innerHTML='))
const machine=script.slice(script.indexOf('function machine('),script.indexOf('let angle=0'))
const storage=new Map()
function session(){
 const handlers={},notes=[]
 const parameter={setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){}}
 class AudioContext {
  currentTime=0
  state='running'
  createOscillator(){return {frequency:parameter,connect:amp=>amp,disconnect(){this.off=true},start(t){this.time=t;notes.push(this)},stop(){}}}
  createGain(){return {gain:parameter,connect(){}}}
 }
 const ctx={window:{AudioContext},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},toast(){},document:{documentElement:{dataset:{}},addEventListener:(k,f)=>handlers[k]=f,querySelectorAll:()=>[]}}
 runInNewContext(effects+machine,ctx)
 return {notes,ctx,click:(speaker=false)=>handlers.click({target:{closest:()=>({classList:{contains:()=>speaker}})}})}
}
const a=session()
a.click()
assert.equal(a.notes.length,2)
a.ctx.wheelSpin(2000)
assert(a.notes.every(n=>n.type==='square'))
const ticks=a.notes.slice(2,-3).filter((_,i)=>i%6!==5)
assert.equal(ticks.length,30)
assert(ticks.at(-1).time-ticks.at(-2).time>ticks[1].time-ticks[0].time)
assert.equal(a.notes.at(-3).time,2)
a.click(true)
assert(a.notes.every(n=>n.off))
const b=session()
b.click()
b.ctx.wheelSpin(2000)
assert.equal(b.notes.length,0)
b.click(true)
assert.equal(b.notes.length,2)
for(let t=-90;t<=90;t++){
 for(const phase of ['peek','result']){
 const svg=b.ctx.machine(phase,t,phase==='result'?t:undefined,false)
 assert.equal(svg.match(/A154 154/g).length,5)
 assert.equal(svg.match(/>4<\/text>/g).length,1)
 }
}
assert(!b.ctx.machine('covered',undefined,undefined,false).includes('A154 154'))
console.log('Button, spin timing, immediate mute, stored preference, unmute and single target tests passed')
for(const points of [0,2,3,4]){
 const result={phase:'result',points}
 assert.equal(b.ctx.newResult('guess',result),true)
 assert.equal(b.ctx.newResult('result',result),false)
 assert.equal(b.ctx.newResult(undefined,result),false)
}
const sounds=runInNewContext('Object.values(cues).map(x=>JSON.stringify(x))',b.ctx)
assert.equal(new Set(sounds).size,sounds.length)
let animated=0,children=[]
const fake=()=>({style:{},append(el){children.push(el)},setAttribute(){},animate(){animated++},getBoundingClientRect(){return {left:10,top:10,width:100,height:60}}})
Object.assign(b.ctx,{view:{querySelectorAll:()=>[fake(),fake()],querySelector:fake},innerWidth:375,setTimeout(){}})
Object.assign(b.ctx.document,{createElement:fake,body:fake()})
b.ctx.window.matchMedia=()=>({matches:false})
for(const [points,count,label] of [[0,1,'MISS · 0'],[2,12,'NICE +2'],[3,20,'GREAT +3'],[4,40,'★ PERFECT +4 ★']]){
 animated=0;children=[]
 b.ctx.showScore(1,points)
 assert.equal(animated,count)
 assert.equal(children[1].textContent,label)
}
b.click(true)
const before=b.notes.length
b.ctx.window.matchMedia=()=>({matches:true})
for(const points of [0,2,3,4])b.ctx.showScore(0,points)
b.ctx.playCue('lock')
assert.equal(animated,40)
assert.equal(before,b.notes.length)
console.log('All score animations, reduced motion and mute passed')
storage.clear()
for(let index=0;index<4;index++){
 const {ctx}=session()
 const select=(choice,i)=>ctx.chooseStyle({dataset:{choice,index:String(i)},parentElement:{children:[]}})
 select('sound',index)
 select('skin',3-index)
 const saved=session()
 assert.equal(saved.ctx.document.documentElement.dataset.skin,3-index)
 saved.click()
 assert.equal(saved.notes[0].type,['square','sine','triangle','sine'][index])
 saved.ctx.wheelSpin(2000)
 assert(saved.notes.every(n=>n.type===saved.notes[0].type))
 saved.click(true)
 assert(saved.notes.every(n=>n.off))
 saved.click(true)
}
console.log('All four sound packs and independent theme persistence passed')
const meter=script.slice(script.indexOf('let angle=0'),script.indexOf('function turn('))
const needle={style:{}},slider={setAttribute(){}}
const live={room:{round:1,phase:'guess',players:[{id:'sky',canAim:true}]},peers:{sky:{}},drag:false,window:{matchMedia:()=>({matches:false})},$:id=>id==='pointer'?needle:null}
runInNewContext(meter,live)
const wire={label:'dial',readyState:'open',bufferedAmount:0,send:data=>wire.onmessage({data})}
live.peers.sky.dial=wire
live.watchDial('sky',wire)
const posted=[]
const aim={...live,peers:{coral:{dial:wire}},drag:true,slide:null,clearTimeout,setTimeout,$:id=>id==='pointer'?{style:{}}:slider,act:async(op,p)=>posted.push([op,p.value])}
runInNewContext(meter,aim)
aim.setAngle(-53)
aim.queueAim()
assert.equal(needle.style.transform,'rotate(-53deg)')
assert.deepEqual(posted,[['slide',-53]])
wire.send('{"round":2,"value":12}')
wire.send('{"round":1,"value":99}')
assert.equal(needle.style.transform,'rotate(-53deg)')
aim.setAngle(32)
aim.commitAim()
await new Promise(resolve=>setImmediate(resolve))
assert.equal(needle.style.transform,'rotate(32deg)')
assert.deepEqual(posted.at(-1),['slide',32])
live.room.phase='result'
wire.send('{"round":1,"value":45}')
assert.equal(needle.style.transform,'rotate(32deg)')
const observer=b.ctx.machine('guess',undefined,32,false)
assert(!observer.includes('id="touch"')&&!observer.includes('A154 154'))
assert(observer.includes('transform="rotate(32)"'))
console.log('Live preview before release, final position, stale messages, read-only viewer and hidden target passed')
const waitingUI=script.slice(script.indexOf('function cardPrompt('),script.indexOf('let track,peers'))
const waiting={room:{},packs:['Everyday','Wild ideas'],esc:s=>s}
runInNewContext(waitingUI,waiting)
assert.match(waiting.turn('waiting'),/Choosing a card/)
for(const side of [0,1]){
 waiting.room={pack:1,side,scale:'Night owl|Early bird'}
 const html=waiting.turn('waiting')
 assert(html.includes('Night owl')&&html.includes('Early bird')&&html.includes(side?'Side B':'Side A'))
 assert(!/<svg|<button|id="pointer"|id="touch"/.test(html))
}
console.log('Waiting team sees the current card without wheel or controls')
const roleView=script.slice(script.indexOf('function besideGiver('),script.indexOf('function render('))
Object.assign(waiting,{teams:['Coral','Sky'],machine:b.ctx.machine})
runInNewContext(roleView,waiting)
const ui=waiting.room={players:[{name:'Alex',team:0},{name:'Jo',team:0},{name:'Sam',team:1},{name:'Kim',team:1}],mode:'teams',activeTeam:0,giver:'Alex',round:1,rounds:8,phase:'guess',scale:'Wet|Dry',pack:0,guess:20,clue:'Ice',score:[0,0]}
assert.match(waiting.roundTitle(),/Coral/)
assert(!waiting.turn('guess').includes('id="touch"'))
ui.canAim=true
assert(waiting.turn('guess').includes('id="touch"'))
ui.phase='predict'
assert(!waiting.turn('predict').includes('predictions'))
ui.canPredict=true
const prediction=waiting.turn('predict')
assert(prediction.includes('← Left')&&prediction.includes('Right →'))
assert(!prediction.includes('id="touch"')&&!prediction.includes('A154 154'))
Object.assign(ui,{phase:'result',prediction:'left',bonus:1,points:2,target:0,score:[2,1]})
const result=waiting.turn('result',true,label=>label)
assert(result.includes('Coral +2')&&result.includes('Sky chose left · +1 bonus'))
Object.assign(ui,{mode:'coop',round:8,score:[21,0]})
assert.match(waiting.turn('result',true,label=>label),/Together · 21 \/ 32/)
assert(!waiting.scoreboard().includes('Sky'))
console.log('Role-specific controls, bonus result and shared score passed')
for(const marker of [-90,0,90]){
 for(const phase of ['clue','guess','predict']){
  const svg=b.ctx.machine(phase,undefined,20,false,marker)
  assert(!svg.includes('class="privateTarget"')&&!svg.includes('A154 154'))
  assert(!b.ctx.machine(phase,undefined,20,false).includes('privateTarget'))
 }
 assert(!b.ctx.machine('guess',undefined,20,true,marker).includes('privateTarget'))
 assert(!b.ctx.machine('result',marker,20,false,marker).includes('privateTarget'))
}
const events=runInNewContext(script.slice(script.indexOf('function roomEvents('),script.indexOf('let noticeTimer'))+';roomEvents')
const lobby={code:'AB23',phase:'lobby',players:[{name:'Sam'}]}
const joined={...lobby,players:[...lobby.players,{name:'Kai',local:true},{name:'Jo'},{name:'Ali'}]}
assert.equal(events(null,joined).length,0)
assert.equal(events(lobby,joined).length,3)
assert.equal(events(joined,{...joined,players:joined.players.map(p=>({...p,id:'new'}))}).length,0)
const turn={...joined,phase:'draw',mode:'teams',round:1,giver:'Kai'}
assert.match(events(joined,turn)[0],/Kai, it’s your turn/)
assert.equal(events(turn,turn).length,0)
assert.match(events(turn,{...turn,phase:'waiting',round:2,giver:'Sam'})[0],/Sam gives/)
assert.equal(events(joined,{...turn,mode:'coop'}).length,0)
console.log('Closed lid privacy and room notices passed')
waiting.teams=['Coral','Sky','Mint']
Object.assign(ui,{mode:'solo',players:[{name:'A',team:0},{name:'B',team:1},{name:'C',team:2}],giver:'A',aimName:'C',activeTeam:2,score:[2,3,4],rounds:6,round:6})
assert.match(waiting.scoreboard(),/Mint · 4 pts/)
assert.match(waiting.turn('result',true,label=>label),/Mint wins!/)
ui.phase='guess'
assert.match(waiting.roundTitle(),/A gives · C guesses/)
assert.equal(waiting.guessNames(),'C')
ui.mode='duel'
ui.players[2].team=0
ui.giver='B'
ui.activeTeam=0
assert.equal(waiting.guessNames(),'C')
console.log('Solo scores and named opposing guesser passed')
