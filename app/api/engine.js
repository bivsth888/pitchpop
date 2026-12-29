import {decks} from "./cards.js"
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
function roomCode(){
 return Array.from(crypto.getRandomValues(new Uint8Array(4)),v=>alphabet[v%alphabet.length]).join('')
}
function roles(s,key){
 const coop=s.mode==='coop'
 const team=s.mode==='solo'?s.players.findIndex(p=>p.name===s.aimName):coop?0:s.aimName!=null?s.players.find(p=>p.name===s.aimName)?.team:(s.round-1)%2
 const giver=s.players.find(p=>p.name===s.giver)
 const guesses=p=>p!==giver&&(s.aimName!=null?p.name===s.aimName:coop||p.team===team)
 const local=s.players.filter(p=>p.key===key)
 return {giver,team,coop,guesses,setter:giver?.key===key,
  guesser:local.some(guesses),predictor:s.mode==='teams'&&local.some(p=>p.team!==team),
  shared:local.length>1}
}
function fresh(s){
 const coop=s.mode==='coop'
 const turn=s.round-1, index=coop?turn:Math.floor(turn/2)
 const eligible=s.players.filter(p=>coop||p.team===turn%2)
 let giver=eligible[index%eligible.length]
 delete s.aimName
 if(s.mode==='duel'){
  const opponents=s.players.filter(p=>p.team!==giver.team)
  s.aimName=opponents[index%opponents.length].name
 }else if(s.mode==='solo'){
  // One circuit in each direction, so every ordered pairing plays once.
  giver=s.players[turn%3]
  s.aimName=s.players[(turn+(turn<3?1:2))%3].name
 }
 for(const p of s.players)delete p.pass
 Object.assign(s,{giver:giver.name,phase:'draw',target:null,guess:0,card:null,clue:'',points:0,pack:null,side:0,bonus:0,prediction:null})
}
function lobby(s){
 Object.assign(s,{phase:'lobby',score:[0,0],round:1,mode:null,giver:null,card:null,target:null,guess:0})
 delete s.aimName
 delete s.scale
}
function reveal(s,team,direction=null){
 const offset=upperTarget(s.target)-s.guess
 s.points=award(Math.abs(offset))
 s.prediction=direction
 s.bonus=Number(!!direction&&s.points!==4&&direction===(offset<0?'left':'right'))
 s.score[team]+=s.points
 if(s.bonus)s.score[1-team]+=s.bonus
 s.phase='result'
}
// The dial runs from -90 (left) through 0 (up) to +90 (right).
// Map the spin to one visible target. The two ends of the dial are distinct.
export function upperTarget(angle){return angle>90?angle-180:angle< -90?angle+180:angle}
export function targetDistance(angle,guess){
 return Math.abs(upperTarget(angle)-guess)
}
export function award(delta){return delta<=5?4:delta<=15?3:delta<=25?2:0}
export async function play(db,b){
 const {op,key}=b
 if(!/^[a-f0-9-]{36}$/.test(key))throw 'Invalid player'
 let code=String(b.code||'').trim().toUpperCase(),now=Date.now()
 if(op==='create'){
  await db.prepare('DELETE FROM rooms WHERE updated<?').bind(now-86400000).run()
  const data=JSON.stringify({players:[],phase:'lobby',signals:[],score:[0,0],round:1,used:[]})
  for(let attempt=0;attempt<12;attempt++){
   code=roomCode()
   const insert=await db.prepare('INSERT OR IGNORE INTO rooms VALUES(?,?,0,?)').bind(code,data,now).run()
   if(insert.meta.changes)break
   if(attempt===11)throw 'Could not reserve a room code. Try again.'
  }
 }else if(!/^[A-Z2-9]{4}(?:[A-Z2-9]{2})?$/.test(code))throw 'Room not found. Check the code.'
 for(let retry=0;retry<10;retry++){
 const row=await db.prepare('SELECT * FROM rooms WHERE code=?').bind(code).first()
 if(!row||row.updated<now-86400000)throw 'Room not found. Check the code.'
 const s=JSON.parse(row.data),old=s.players.length
 if(s.phase!=='lobby'&&!s.mode)lobby(s)
 s.players=s.players.filter(p=>now-p.seen<90000||p.key===key)
 let me=s.players.find(p=>p.key===key)
 const count=t=>s.players.filter(p=>p.team===t).length
 let write=op!=='sync'||old!==s.players.length||!me||now-me.seen>15000
 if(!me){
 if(!['join','create'].includes(op))throw 'Session ended'
 if(s.phase!=='lobby')throw 'Game in progress. Wait for the lobby.'
 if(s.players.length>=10)throw 'Room is full.'
 const name=String(b.name||'').trim().slice(0,18)
 if(!name||s.players.some(p=>p.name.toLowerCase()===name.toLowerCase()))throw 'Choose a unique nickname.'
 me={name,key,id:crypto.randomUUID(),team:count(0)<=count(1)?0:1,mic:false}
 s.players.push(me)
 }
 if(write)for(const p of s.players)if(p.key===key)p.seen=now
 if(op==='resume'){me.id=crypto.randomUUID();me.mic=false;delete me.pass}
 const host=s.players[0]===me
 if(op==='leave')s.players=s.players.filter(p=>p.key!==key)
 if(s.phase!=='lobby'){
  if((s.aimName!=null&&s.players.length!==s.matchSize)||s.players.length<2||(s.mode==='teams'&&Math.min(count(0),count(1))<2))lobby(s)
  else if(!s.players.some(p=>p.name===s.giver)&&s.phase!=='result')fresh(s)
 }
 if(['addSeat','removeSeat','switch'].includes(op)){
 if(s.phase!=='lobby')throw 'Players can change teams in the lobby.'
 const seat=b.seat?s.players.find(p=>p.key===key&&p.id===b.seat):me
 if(!seat)throw 'That player is on another device.'
 if(op==='addSeat'){
 const name=String(b.name||'').trim().slice(0,18)
 if(!name||s.players.some(p=>p.name.toLowerCase()===name.toLowerCase()))throw 'Choose a unique nickname.'
 if(![0,1].includes(b.team)||count(b.team)>=5)throw 'That team is full.'
 s.players.push({name,team:b.team,key,id:crypto.randomUUID(),guest:true,seen:now})
 }else if(op==='removeSeat'){
 if(!seat.guest)throw 'Use Leave room to remove this device.'
 s.players=s.players.filter(p=>p!==seat)
 }else{
 if(count(1-seat.team)>=5)throw 'That team is full.'
 seat.team=1-seat.team
 }
 }
 if(s.phase==='lobby'){
  if(s.players.length!==3)s.solo=false
  if(s.players.length===2&&s.players[0].team===s.players[1].team)s.players[1].team=1-s.players[0].team
  if(host&&s.players.length===3&&op==='format')s.solo=b.solo===true
 }
 if(host&&op==='start'&&s.phase==='lobby'){
  const n=s.players.length
  if(n<2)throw 'Add at least two players.'
  if(n>=4&&Math.min(count(0),count(1))<2)throw 'Each team needs at least two players.'
  if(n===3&&!s.solo&&!Math.min(count(0),count(1)))throw 'Put one player on the other team.'
  s.mode=s.solo?'solo':n<=3?'duel':'teams'
  s.matchSize=n
  if(s.solo)s.score=[0,0,0]
  s.rounds=s.solo?6:Math.max(count(0),count(1))===5?10:8
  fresh(s)
 }
 if(host&&op==='reset')lobby(s)
 function visiblePhase(){
  if(['lobby','result','predict'].includes(s.phase))return s.phase
  const r=roles(s,key)
  if(s.phase==='guess')return r.setter&&r.guesser&&me.pass!=='guess'?'pass':'guess'
  if(!r.setter)return 'waiting'
  if(r.shared&&!me.pass)return 'handoff'
  if(r.shared&&s.phase==='peek'&&me.pass!=='peek')return 'shield'
  return s.phase
 }
 const {setter,guesser,predictor,team,shared:mixed}=roles(s,key)
 if(op==='mic')me.mic=!!b.on
 if(op==='signal'&&s.players.some(p=>!p.guest&&p.id===b.to)&&JSON.stringify(b.msg).length<6000){
 s.signals=s.signals.filter(m=>now-m.time<25000).slice(-75)
 s.signals.push({from:me.id,to:b.to,msg:b.msg,time:now,id:crypto.randomUUID()})
 }
 if(op==='draw'&&b.pack===undefined)throw 'This tab is running an older game. Refresh to choose a deck.'
 if(op==='draw'&&![0,1].includes(b.pack))throw 'Select Everyday or Wild ideas to draw a card.'
 if(b.round===s.round&&b.phase===visiblePhase()){
 if(op==='ready'&&mixed){
 if(b.phase==='handoff')me.pass='clue'
 if(b.phase==='shield')me.pass='peek'
 if(b.phase==='pass')me.pass='guess'
 }
 if(b.phase===s.phase){
 if(setter&&op==='draw'&&s.phase==='draw'&&[0,1].includes(b.pack)){
 const deck=decks[b.pack]
 const used=new Set(s.used)
 let options=deck.map((_,i)=>i).filter(i=>i%2===0&&!used.has(deck[i]))
 if(!options.length){s.used=s.used.filter(c=>!deck.includes(c));options=deck.map((_,i)=>i).filter(i=>i%2===0&&deck[i]!==s.last)}
 s.card=options[Math.floor(Math.random()*options.length)]
 s.pack=b.pack;s.side=Math.random()<.5?0:1
 s.last=deck[s.card];s.used.push(s.last);s.phase='spin'
 }
 if(setter&&s.phase==='spin'&&op==='flip')s.side=1-s.side
 if(setter&&s.phase==='spin'&&op==='spin'){
 for(const player of s.players)if(player.pass==='peek')player.pass='clue'
 s.target=Math.floor(Math.random()*360)-180
 s.phase='covered';s.ready=now+2000
 }
 if(setter&&op==='open'&&s.phase==='covered'&&now>=s.ready){s.phase='peek';if(mixed)me.pass='peek'}
 if(setter&&op==='close'&&s.phase==='peek'){
 s.phase='clue'
 }
 if(setter&&op==='share'&&s.phase==='clue'){
 s.clue=String(b.clue||'').trim().slice(0,90)
 if(!s.clue&&!me.mic&&s.players.some(p=>p.key!==key))throw 'Type an example or turn on your mic.'
 s.phase='guess'
 }
 if(guesser&&s.phase==='guess'&&['slide','lock'].includes(op)&&Number.isInteger(b.value)&&Math.abs(b.value)<=90){
 s.guess=b.value
 if(op==='lock'){
  if(s.mode!=='teams')reveal(s,team)
  else s.phase='predict'
 }
 }
 if(op==='predict'&&predictor&&s.phase==='predict'&&['left','right'].includes(b.direction))reveal(s,team,b.direction)
 if(op==='next'&&s.phase==='result'&&s.round<s.rounds){s.round++;fresh(s)}
 }
 }
 if(write&&!(await db.prepare('UPDATE rooms SET data=?,rev=rev+1,updated=? WHERE code=? AND rev=?').bind(JSON.stringify(s),now,code,row.rev).run()).meta.changes)continue
 const phase=visiblePhase(),revealed=phase==='result',shared=revealed||phase==='guess'||phase==='predict'
 const r=roles(s,key)
 const mode=s.mode||(s.players.length===3&&s.solo?'solo':s.players.length<=3?'duel':'teams')
 const players=s.players.map(({key:device,seen,pass,...p},i)=>({...p,team:mode==='solo'?i:p.team,local:device===key,
  ...(phase==='guess'?{canAim:s.players.some(q=>q.key===device&&r.guesses(q))}:{})}))
 return {code,id:me.id,rev:row.rev+Number(write),mixed,players,mode,rounds:s.rounds,
 giver:s.giver,aimName:s.aimName,activeTeam:r.team,canAim:phase==='guess'&&r.guesser,canPredict:phase==='predict'&&r.predictor,
 signals:s.signals.filter(m=>m.to===me.id&&now-m.time<25000),phase,round:s.round,score:s.score,
 ...(phase==='covered'?{remaining:Math.max(0,s.ready-now)}:{}),
 ...(phase!=='lobby'&&s.card!=null?{scale:decks[s.pack][s.card+s.side],pack:s.pack,side:s.side}:{}),
 // A shared screen can change hands at any point after the lid closes.
 ...(r.setter&&!r.shared&&['clue','guess','predict'].includes(phase)?{marker:upperTarget(s.target)}:{}),
 ...(phase==='peek'||revealed?{target:upperTarget(s.target)}:{}),...(shared?{clue:s.clue}:{}),
 ...(revealed?{points:s.points,bonus:s.bonus,prediction:s.prediction}:{}),...(shared?{guess:s.guess}:{})}
 }
 throw 'Room busy. Try again.'
}
