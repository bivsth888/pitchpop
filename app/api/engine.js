import {decks} from "./cards.js"
const pick=a=>a[Math.floor(Math.random()*a.length)]
function fresh(s){for(const p of s.players)delete p.pass;Object.assign(s,{phase:'draw',target:null,guess:0,card:null,clue:'',points:0,pack:null,side:0})}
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
 let code=b.code,now=Date.now()
 if(op==='create'){
 code=Array.from({length:6},()=>pick('ABCDEFGHJKLMNPQRSTUVWXYZ23456789')).join('')
 await db.batch([db.prepare('DELETE FROM rooms WHERE updated<?').bind(now-86400000),db.prepare('INSERT INTO rooms VALUES(?,?,0,?)').bind(code,JSON.stringify({players:[],phase:'lobby',signals:[],score:[0,0],round:1,used:[]}),now)])
 }
 for(let retry=0;retry<10;retry++){
 const row=await db.prepare('SELECT * FROM rooms WHERE code=?').bind(code).first()
 if(!row||row.updated<now-86400000)throw 'Room not found. Check the code.'
 const s=JSON.parse(row.data),old=s.players.length
 if(s.phase==="set"||s.scale){fresh(s);delete s.scale;s.phase="lobby";s.score=[0,0];s.round=1}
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
 if(s.phase!=='lobby'&&(!count(0)||!count(1))){s.phase='lobby';s.score=[0,0];s.round=1;delete s.card;delete s.scale;delete s.target;delete s.guess}
 const team=(s.round-1)%2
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
 const local=s.players.filter(p=>p.key===key)
 const mixed=local.some(p=>p.team!==me.team)
 const setter=mixed||team===me.team,guesser=mixed||team!==me.team
 function visiblePhase(){
 if(s.phase==='lobby'||s.phase==='result')return s.phase
 if(s.phase==='guess')return mixed&&me.pass!=='guess'?'pass':s.phase
 if(!setter)return 'waiting'
 if(mixed&&!me.pass)return 'handoff'
 if(mixed&&s.phase==='peek'&&me.pass!=='peek')return 'shield'
 return s.phase
 }
 if(host&&op==='start'&&s.phase==='lobby'&&count(0)&&count(1))fresh(s)
 if(host&&op==='reset'){s.phase='lobby';s.round=1;s.score=[0,0];delete s.card;delete s.scale;delete s.guess;delete s.target}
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
 if(!s.clue&&!me.mic)throw 'Type an example or turn on your mic.'
 s.phase='guess'
 }
 if(guesser&&s.phase==='guess'&&['slide','lock'].includes(op)&&Number.isInteger(b.value)&&Math.abs(b.value)<=90){
 s.guess=b.value
 if(op==='lock'){s.phase='result';s.points=award(targetDistance(s.target,s.guess));s.score[1-team]+=s.points}
 }
 if(op==='next'&&s.phase==='result'&&s.round<8){s.round++;fresh(s)}
 }
 }
 if(write&&!(await db.prepare('UPDATE rooms SET data=?,rev=rev+1,updated=? WHERE code=? AND rev=?').bind(JSON.stringify(s),now,code,row.rev).run()).meta.changes)continue
 const phase=visiblePhase(),revealed=phase==='result',shared=revealed||phase==='guess'
 return {code,id:me.id,rev:row.rev+Number(write),mixed,players:s.players.map(({key:device,seen,pass,...p})=>({...p,local:device===key,...(phase==='guess'?{canAim:s.players.some(q=>q.key===device&&q.team===s.round%2)}:{})})),signals:s.signals.filter(m=>m.to===me.id&&now-m.time<25000),phase,round:s.round,score:s.score,
 ...(phase==='covered'?{remaining:Math.max(0,s.ready-now)}:{}),
 ...(!['waiting','lobby','handoff','shield','pass'].includes(phase)&&s.card!=null?{scale:decks[s.pack][s.card+s.side],pack:s.pack,side:s.side}:{}),
 ...(phase==='peek'||revealed?{target:upperTarget(s.target)}:{}),...(shared?{clue:s.clue}:{}),
 ...(revealed?{points:s.points}:{}),...(shared?{guess:s.guess}:{})}
 }
 throw 'Room busy. Try again.'
}
