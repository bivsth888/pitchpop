const $=id=>document.getElementById(id),game=$('game')
const icons={help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2l-2 2v1M12 17h.01',dice:'M4 3h16q1 0 1 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 1-2M8 8h.3M16 8h.3M12 12h.3M8 16h.3M16 16h.3',arrow:'M3 12h17m-7-7 7 7-7 7',users:'M15 21v-2q0-5-6-5t-7 5v2M9 11a4 4 0 1 1 0-8 4 4 0 1 1 0 8M16 4q7 3 0 7M18 15q4 1 4 6',mic:'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 10a7 7 0 0 0 14 0M12 18v4',plus:'M12 4v16M4 12h16',join:'M14 3h7v18h-7M2 12h13M10 7l5 5-5 5'}
const icon=k=>'<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'
function mascot(blue){
return `<svg aria-hidden="true" class="art ${blue?'right':'left'}" viewBox="0 0 280 300"><g transform="${blue?'translate(280 0) scale(-1 1)':''}" stroke="#201d32" stroke-linecap="round" stroke-linejoin="round" stroke-width="4" fill="#201d32">
<ellipse cx="135" cy="278" rx="87" ry="6" opacity=".13" stroke="none"/>
<path d="M116 169Q120 219 78 249M158 168Q146 210 194 242M65 123Q16 140 43 179M183 133Q229 171 247 113" stroke-width="10" fill="none"/>
<g fill="white"><path d="M39 164c-27 12-4 44 9 39q9 1 8-8c13 1 15-10 5-17l-10-11zM233 120c-9-9-16-22-7-24q4-1 9 7c-4-23 8-29 10-7 5-22 17-17 11 3 13-15 20-3 7 12l-10 14z"/>
<path d="M58 239q14-9 28 6l10 7c25-4 31 20 21 20H57q-9-9 1-33ZM172 246l20-14q9-3 16 7 28-7 30 11l-52 24q-10-4-14-28Z"/>
<path d="M56 266h64m63 2 53-24M89 249l-5 7m14-3-4 5m110-17 5 5"/></g>
<g transform="rotate(${blue?10:-11} 132 130)">
${blue?'<rect x="48" y="45" width="169" height="158" rx="60" fill="#62c9fa"/>':'<path fill="#ff705d" d="M125 18Q135 6 143 27L158 62 196 45Q212 39 207 58L195 96 232 107Q251 114 234 125L200 145 222 181Q230 197 210 193L167 184 157 225Q152 239 139 226L114 192 78 216Q62 226 65 205L69 166 30 162Q9 158 28 143L56 117 28 84Q20 67 40 71L84 80 87 39Q89 22 103 35L117 51Z"/>'}
<ellipse cx="126" cy="108" rx="6" ry="16"/>${blue?'<path d="M160 108q12-16 22 0" fill="none" stroke-width="7"/>':'<ellipse cx="171" cy="108" rx="6" ry="16"/>'}
<path d="M120 135Q148 143 177 131C166 176 130 174 120 135Z"/><path d="M136 156q10-13 26-3-10 15-26 3" fill="#ff9987" stroke="none"/>
<path d="M99 126l-4 7m14-6-4 7m86-10-4 7m13-6-4 7" stroke-width="3"/></g>
<path d="M32 8Q33 30 53 31Q33 32 32 54Q29 32 10 31Q30 30 32 8Z" fill="#ffcd45"/><path d="M207 25l11-16m1 29 18-7M23 210l-13 8m24 3-5 15" fill="none" stroke-width="5"/></g></svg>`
}
// Soft synth effects use the device's audio output, separate from WebRTC.
let effectsOn=localStorage.getItem('pitchEffects')!=='off'
let audioCtx
const voices=new Set()
const packsFX=['8-bit Arcade','Dreamy Pop','Wood Blocks','Crystal Bells']
const skins=['Classic','Neon Night','Mint Lagoon','Peach Sunset']
function savedIndex(key){
 const value=Number(localStorage.getItem(key))
 return [0,1,2,3].includes(value)?value:0
}
let soundPack=savedIndex('pitchSound'),skin=savedIndex('pitchSkin')
function settingsButton(){
 return `<button type="button" class="prefs" title="Sound & theme" aria-label="Sound and theme" onclick="$('customize').showModal()"><svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"><path d="M3 7h4m5 0h9M3 17h9m5 0h4"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/></svg></button>`
}
function settingsPanel(){
 const choices=(values,kind,current)=>values.map((name,i)=>`<button data-choice="${kind}" data-index="${i}" aria-pressed="${current===i}">${kind==='skin'?'<i class="palette p'+i+'"></i>':''}${name}</button>`).join('')
 return `<dialog id="customize" aria-labelledby="customTitle"><div class="line"><h2 id="customTitle">Sound & theme</h2>${speaker()}</div>
 <h3>Sound effects</h3><div class="choices">${choices(packsFX,'sound',soundPack)}</div>
 <p id="listen">${effectsOn?'Tap a sound to preview it.':'Sound is off. Tap the speaker to listen.'}</p>
 <h3>Theme</h3><div class="choices">${choices(skins,'skin',skin)}</div>
 <button class="primary" onclick="$('customize').close()">Done</button></dialog>`
}
function chooseStyle(button){
 const audio=button.dataset.choice==='sound',i=Number(button.dataset.index)
 if(audio){silence();soundPack=i}
 else{skin=i;document.documentElement.dataset.skin=i}
 try{localStorage.setItem(audio?'pitchSound':'pitchSkin',String(i))}catch{}
 for(const item of button.parentElement.children)item.setAttribute('aria-pressed',String(item===button))
}
function speaker(){
 const state=effectsOn?'on':'off'
 return `<button class="speaker" type="button" title="Sound effects ${state}" aria-label="Sound effects" aria-pressed="${effectsOn}"><svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="M3 9H7L12 5V19L7 15H3Z" fill="currentColor"/><path d="${effectsOn?'M16 9Q19 12 16 15M19 5Q25 12 19 19':'M16 9L22 15M22 9L16 15'}"/></svg></button>`
}
function unlockSound(){
 if(!effectsOn)return
 try{
 const AudioEngine=window.AudioContext||window.webkitAudioContext
 if(!AudioEngine)return
 audioCtx??=new AudioEngine()
 if(audioCtx.state!=='running')audioCtx.resume().catch(()=>{})
 }catch{}
}
function silence(){
 for(const osc of voices){osc.disconnect();osc.stop()}
 voices.clear()
}
function pulse(start,end,duration,delay=0,volume=.058,attack=.009){
 if(!effectsOn||!audioCtx)return
 // Shape all events, including the wheel and +4 burst, for the selected pack.
 if(soundPack===0){
   start*=1.24;end*=1.24;duration*=.48;volume*=.47;attack=.002
 }else if(soundPack===2){
   start*=.64;end=start*.83;duration=Math.min(.132,duration*.54);attack=.0025;volume*=1.28
 }else if(soundPack===3){
   start=end*1.48;end=start*.998;duration*=1.85;volume*=.61;attack=.004
 }
 const t=audioCtx.currentTime+delay
 const osc=audioCtx.createOscillator(),amp=audioCtx.createGain()
 osc.type=['square','sine','triangle','sine'][soundPack]
 osc.frequency.setValueAtTime(start,t)
 osc.frequency.exponentialRampToValueAtTime(end,t+Math.min(duration*.34,.065))
 amp.gain.setValueAtTime(0,t)
 amp.gain.linearRampToValueAtTime(volume,t+attack)
 amp.gain.exponentialRampToValueAtTime(volume*.27,t+duration*.37)
 amp.gain.exponentialRampToValueAtTime(.0001,t+duration)
 osc.connect(amp).connect(audioCtx.destination)
 voices.add(osc)
 osc.onended=()=>{voices.delete(osc);osc.disconnect();amp.disconnect()}
 osc.start(t);osc.stop(t+duration+.002)
}
function wheelSpin(ms){
 if(!effectsOn||!audioCtx||ms<50)return
 // Sample the same easing curve as the wheel at equally spaced notches.
 const bez=(t,a,b)=>3*(1-t)**2*t*a+3*(1-t)*t*t*b+t**3
 for(let i=0;i<30;i++){
 let lo=0,hi=1
 for(let j=0;j<14;j++){
 const mid=(lo+hi)/2
 if(bez(mid,.62,1)<i/30)lo=mid
 else hi=mid
 }
 const delay=2*bez(hi,.12,.19)-(2-ms/1000)
 if(delay<0)continue
 // Light droplets gradually open into longer, softer glints.
 const progress=i/29
 const pitch=730-310*progress+(i%3)*38
 pulse(pitch*.87,pitch,.065+.105*progress,delay,.015+.017*progress,.005)
 if(i%5===4)pulse(pitch*2,pitch*2.01,.24,delay+.008,.009,.021)
 }
 const stop=ms/1000
 pulse(445,294,.32,stop,.073)
 pulse(570,590,.48,stop+.028,.025,.035)
 pulse(884,881,.58,stop+.044,.012,.055)
}
// Resting pitch, initial pitch ratio, decay, shimmer level, optional second pop.
const cues={
 tap:[530,.78,.21,.22],draw:[494,.61,.32,.35,1.33],
 wild:[587,.68,.36,.4,1.5],flip:[554,1.29,.18,.24,.75],
 spin:[370,.53,.39,.32],open:[659,.64,.42,.36,1.5],
 close:[330,1.45,.26,.16],lock:[262,1.2,.29,.4,2],
 share:[622,.72,.34,.28,1.33],next:[523,.74,.3,.32,1.5],
 start:[392,.63,.44,.44,2],ready:[587,.86,.24,.32],
 reset:[349,1.24,.32,.21,.75],leave:[311,1.34,.28,.15],
 proceed:[247,1.37,.35,.19],keepPlaying:[440,.8,.25,.27],
 switch:[466,1.26,.22,.26,1.33],add:[554,.73,.26,.28,1.5],
 removeSeat:[370,1.2,.2,.21],mic:[493,.76,.22,.19],
 mute:[392,1.23,.2,.14],copy:[698,.92,.2,.23,.75],
 help:[659,.85,.34,.3],dismiss:[415,1.15,.22,.17],
 view:[622,.79,.29,.27],hide:[466,1.18,.2,.15],
 create:[440,.73,.23,.28],join:[554,.84,.25,.25],
 go:[392,.72,.34,.38,1.5],dice:[740,.76,.2,.24,.67]
}
function playCue(key){
 const [hz,bend,length,shine,second]=cues[key]||cues.tap
 if(soundPack===0){
   pulse(hz*.85,hz*bend,length*.7)
   pulse(hz*(second||1.5),hz*1.45,length*.61,.045,.039)
   return
 }
 if(soundPack===2){
   pulse(hz*1.14,hz,length,0,.081)
   pulse(hz*2.62,hz*2,.085,.001,shine*.08)
   if(second)pulse(hz*second,hz,length,.067,.044)
   return
 }
 if(soundPack===3){
   pulse(hz,hz,length)
   pulse(hz,hz*2.41,length*.53,.001,.063*shine)
   pulse(hz,hz*1.006,length*.91,.006,.018)
   if(second)pulse(hz,hz*second,length,.106,.029)
   return
 }
 pulse(hz*bend,hz,length)
 // Delayed overtone gives the pop a soft halo without repeating the click.
 pulse(hz*1.97,hz*2.008,length*1.55,.009,.058*shine,.027)
 if(second)pulse(hz*second*.92,hz*second,length*.94,.079,.033,.012)
}
function newResult(previous,r){
 return !!previous&&previous!=='result'&&r.phase==='result'&&[0,2,3,4].includes(r.points)
}
function showScore(team,points){
 const score=view.querySelectorAll('.team')[team],wheel=view.querySelector('.dialSpace')
 if(!score||!wheel)return
 const color=team===2?'#96edc1':team?'#9ae4ff':'#ffab99'
 if(points===4){
 // A warm, slowly detuning bloom with a few scattered high sparkles.
 pulse(215,330,.78,0,.056,.024)
 pulse(455,495,.92,.035,.038,.052)
 pulse(645,662,1.05,.069,.029,.07)
 pulse(663,658,.89,.082,.021,.095)
 for(const [delay,hz] of [[.12,990],[.21,1320],[.34,988],[.4,1650]])
 pulse(hz*.95,hz,.45,delay,.014,.018)
 }else if(points===3){
 for(const [i,hz] of [460,690,920].entries())pulse(hz*.86,hz,.39,i*.086,.042)
 }else if(points===2){
 pulse(340,520,.24)
 pulse(490,735,.3,.105,.04)
 }else{
 pulse(355,250,.25,0,.036)
 pulse(250,155,.38,.135,.034)
 }
 const layer=document.createElement('div')
 layer.className='scoreBurst'
 layer.setAttribute('aria-hidden','true')
 document.body.append(layer)
 const badge=document.createElement('b')
 badge.textContent={0:'MISS · 0',2:'NICE +2',3:'GREAT +3',4:'★ PERFECT +4 ★'}[points]
 badge.style.background={0:'#ded9ef',2:'#87edda',3:'#ffda69',4:color}[points]
 layer.append(badge)
 const w=wheel.getBoundingClientRect(),s=score.getBoundingClientRect()
 const x=w.left+w.width/2,y=w.top+w.height*.56
 badge.style.left=x+'px';badge.style.top=y+'px'
 setTimeout(()=>layer.remove(),1650)
 if(window.matchMedia('(prefers-reduced-motion: reduce)').matches||!badge.animate)return
 const at='translate(-50%,-50%) '
 if(points===0){
 badge.animate([
 {transform:at+'scale(.6)',opacity:0},
 {transform:at+'translateX(-9px) rotate(-6deg)',opacity:1,offset:.14},
 {transform:at+'translateX(8px) rotate(5deg)',offset:.23},
 {transform:at+'translateX(-4px) rotate(-3deg)',offset:.31},
 {transform:at+'rotate(0deg)',offset:.4},
 {transform:at+'rotate(0deg)',opacity:1,offset:.72},
 {transform:at+'translateY(58px) rotate(12deg)',opacity:0}
 ],{duration:1230,fill:'forwards',easing:'ease-out'})
 return
 }
 badge.animate([
 {transform:at+'scale(.2) rotate(-14deg)',opacity:0},
 {transform:at+'scale(1.14) rotate(4deg)',opacity:1,offset:.2},
 {transform:at+'scale(1) rotate(-4deg)',offset:.32},
 {transform:at+'scale(1) rotate(-4deg)',offset:.66,opacity:1},
 {transform:at+'translate('+(s.left+s.width/2-x)+'px,'+(s.top+s.height/2-y)+'px) scale(.25)',opacity:0}
 ],{duration:1260,fill:'forwards',easing:'ease-in-out'})
 score.animate([{transform:'scale(1)'},{transform:'scale(1.05)',background:points===2?'#87edda':'#ffe16c'},{transform:'scale(1)'}],{delay:1090,duration:420})
 if(points<4){
 const count=points===2?10:18
 for(let i=0;i<count;i++){
 const piece=document.createElement('i')
 piece.className=points===2?'bubble':'spark'
 const a=i*2*Math.PI/count, radius=Math.min(135,innerWidth*.34)*(i%2 ? .75 : 1)
 const dx=Math.cos(a)*radius,dy=Math.sin(a)*radius*.65
 piece.style.left=x+'px';piece.style.top=y+'px'
 layer.append(piece)
 const move=(x,y)=>'translate('+x+'px,'+y+'px) '
 piece.animate([
 {transform:'scale(0)',opacity:0},
 {transform:move(dx,dy)+'scale(1.1) rotate(60deg)',opacity:1,offset:.44},
 {transform:move(dx*1.18,dy+(points===2?-70:34))+'scale(.3) rotate(195deg)',opacity:0}
 ],{duration:880+i%4*65,delay:i%3*50,fill:'both',easing:'ease-out'})
 }
 return
 }
 for(let i=0;i<38;i++){
 const bit=document.createElement('i')
 bit.style.background=[color,'#ffd04b','#45d7af','#ff735d','#a799ff'][i%5]
 bit.style.left=x+'px';bit.style.top=y+'px'
 layer.append(bit)
 const dx=(Math.random()-.5)*Math.min(innerWidth*1.45,900),h=60+Math.random()*Math.min(230,y*.8)
 bit.animate([{transform:'scale(.3)',opacity:1},
 {transform:'translate('+dx*.65+'px,-'+h+'px) rotate(260deg)',offset:.42,opacity:1,easing:'ease-in'},
 {transform:'translate('+dx+'px,180px) rotate(670deg)',opacity:0}],
 {duration:950+Math.random()*500,fill:'forwards'})
 }
}
document.addEventListener('pointerdown',unlockSound,{passive:true})
document.addEventListener('click',event=>{
 const button=event.target.closest('button')
 if(!button||button.disabled)return
 if(button.dataset?.choice)chooseStyle(button)
 if(button.classList.contains('speaker')){
 effectsOn=!effectsOn
 try{localStorage.setItem('pitchEffects',effectsOn?'on':'off')}catch{}
 if(!effectsOn)silence()
 document.querySelectorAll('.speaker').forEach(el=>el.outerHTML=speaker())
 const hint=document.getElementById?.('listen')
 if(hint)hint.textContent=effectsOn?'Tap a sound to preview it.':'Sound is off. Tap the speaker to listen.'
 toast(effectsOn?'Sound effects on':'Sound effects off')
 }
 if(!effectsOn)return
 unlockSound()
 if(button.dataset?.choice==='sound'){playCue('draw');return}
 playCue(button.dataset?.cue||button.dataset?.roomAction||button.id)
},true)

document.documentElement.dataset.skin=skin
game.innerHTML=`${settingsPanel()}<header><div class="logo"><span class="mark"><i></i><i></i><i></i></span>Pitchpop</div>${speaker()}${settingsButton()}<button aria-label="How to play" data-cue="help" onclick="$('rules').showModal()">${icon('help')} How to play</button></header><section id="view"></section><dialog id="rules"><h2>How to play</h2><p><b>2 players</b> · Take turns giving clues to your opponent. Only the guesser scores.</p><p><b>3 players</b> · In 2 vs 1, clues always cross teams. The pair take turns giving and guessing. In 1 vs 1 vs 1, each player gives a clue to each opponent once. The third player watches.</p><p><b>4–10 players</b> · Make two teams with at least two players each. Coral and Sky alternate turns. Each team rotates its clue giver.</p><p><b>Give a clue</b> · Everyone sees the card. Only the named player spins and peeks at the 4. On a shared screen, everyone else turns away. Close the lid and give an example by voice or text. On a solo device the clue giver keeps a private gold 4 until reveal.</p><p><b>Guess</b> · The clue giver stays quiet while the named guesser or guessing team locks the needle. Everyone sees it move live.</p><p><b>Predict</b> · With 4–10 players the opponents choose left or right of the locked needle. A correct prediction earns 1 point unless the guess scored 4.</p><p><b>Reveal</b> · Score 4, 3, 2 or 0. The highest score wins.</p><button data-cue="dismiss" class="primary" onclick="$('rules').close()">Got it</button></dialog><dialog id="drawn" aria-label="Drawn card"></dialog><div id="roomNotice" role="status" aria-live="polite" aria-atomic="true"></div><div id="toast" role="status"></div>`
let room,key=sessionStorage.pitchKey||=crypto.randomUUID(),code=sessionStorage.pitchRoom||'',invite=location.hash.slice(1).toUpperCase(),timer,drag=false,slide
const view=$('view'),teams=['Coral','Sky','Mint'],esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function toast(s){$('toast').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',4000)}
function roomEvents(before,after){
 const messages=[]
 if(before?.code===after.code){
  const existing=new Set(before.players.map(p=>p.name))
  for(const person of after.players)if(!existing.has(person.name))messages.push(person.name+' joined the room.')
 }
 if(after.mode!=='coop'&&after.giver&& !['lobby','result','guess','pass','predict'].includes(after.phase)&&
    (before?.round!==after.round||before?.giver!==after.giver||before?.phase==='lobby')){
  const mine=after.players.some(p=>p.local&&p.name===after.giver)
  messages.push(mine?after.giver+', it’s your turn to give the clue!':after.giver+' gives the next clue.')
 }
 return messages
}
let noticeTimer
function announceRoom(before,after){
 const messages=roomEvents(before,after)
 const panel=$('roomNotice')
 if(!messages.length&&before?.phase===after.phase)return
 clearTimeout(noticeTimer)
 panel.textContent=messages.join(' ')
 if(messages.length)noticeTimer=setTimeout(()=>panel.textContent='',3500)
}
function home(join=false){
 clearTimeout(noticeTimer)
 $('roomNotice').textContent=''
let name=$('nick')?.value||localStorage.pitchName||''
view.className='home'
view.innerHTML=`<h1>Pitchpop</h1><p class="tag">One hidden target. Guess together.</p><div class="stage">${mascot(false)+mascot(true)}<form class="panel" id="enter"><div class="tabs"><button data-cue="create" type="button" class="${join?'':'on'}" onclick="home()">${icon('plus')} Create room</button><button data-cue="join" type="button" class="${join?'on':''}" onclick="home(true)">${icon('join')} Join room</button></div><label for="nick">Your nickname</label><div class="field"><input required id="nick" maxlength="18" placeholder="Enter a nickname" value="${esc(name)}"><button data-cue="dice" type="button" aria-label="Random nickname" onclick="randomName()">${icon('dice')}</button></div>${join?'<label for="code">Room code</label><input required id="code" maxlength="'+(/^[A-Z2-9]{6}$/.test(invite)?6:4)+'" minlength="4" pattern="[a-zA-Z2-9]{4}([a-zA-Z2-9]{2})?" autocapitalize="characters" autocomplete="off" placeholder="4-character code" style="text-transform:uppercase" value="'+esc(invite)+'">':''}<button class="primary" id="go">${join?'Join':'Create'} room ${icon('arrow')}</button></form></div><footer><span>${icon('users')} 2–10 players</span>•<span>${icon('mic')} Voice chat</span></footer>`
$('enter').onsubmit=async e=>{e.preventDefault();$('go').disabled=true;code=$('code')?.value.trim().toUpperCase()||'';localStorage.pitchName=$('nick').value.trim();await act(join?'join':'create',{name:localStorage.pitchName});if($('go'))$('go').disabled=false}
}
function randomName(){const pick=s=>s.split(' ')[Math.floor(Math.random()*8)];$('nick').value=pick('Disco Cosmic Turbo Sunny Lucky Fuzzy Neon Spicy')+' '+pick('Kiwi Panda Bean Pickle Taco Moose Mango Gecko')}
let last='',epoch=0
const drawn=$('drawn')
function closeCard(){
 if(drawn.open)drawn.close()
 drawn.innerHTML=''
}
function drawCard(pack){
 if(room?.phase!=='draw'||drawn.open)return
 drawn.innerHTML='<h2 role="status">Drawing a card…</h2>'
 drawn.showModal()
 act('draw',{pack})
}
function showCard(){
 const {pack,side,scale}=room
 const [left,right]=scale.split('|')
 drawn.innerHTML=`<div class="line"><small>${packs[pack]} · Side ${side?'B':'A'}</small><button data-cue="hide" type="button" aria-label="Close card" onclick="closeCard()">×</button></div>
 <div class="pair"><b>${esc(left)}</b><span>↔</span><b>${esc(right)}</b></div>
 <button data-cue="flip" type="button" onclick="act('flip')">Flip card ↻</button>
 <button data-cue="spin" class="primary" type="button" onclick="closeCard();act('spin')">Spin wheel ${icon('arrow')}</button>`
 if(!drawn.open)drawn.showModal()
}

async function act(op,extra={}){
 const e=epoch
 try{
 const r=await (await fetch('https://pitchpop-play-88.bivsth88780781.chatgpt.site/api',{signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(12000):undefined,method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({op,key,code,phase:room?.phase,round:room?.round,...extra})})).json()
 if(e!==epoch)return
 if(op==='leave'&&(!r.error||/Session|not found/.test(r.error))){exitRoom();return}
 if(r.error){if(op==='draw'||op==='flip')closeCard();if(['sync','resume'].includes(op)&&/Session|not found/.test(r.error))exitRoom();toast(r.error);return}
 if(op==='draw'&&r.phase==='draw'&&(!room||room.rev<=r.rev)){closeCard();toast('No card drawn. Try choosing a deck again.')}
 if(room&&room.rev>r.rev)return
 if(op==='addSeat'&&$('seatName')){$('seatName').value='';$('seatTeam').value=String(1-extra.team)}
 const previous=room?.phase
 announceRoom(room,r)
 code=sessionStorage.pitchRoom=r.code;room=r
 if(previous!==r.phase){
 clearBurst()
 resetMeter()
 drag=false
 if(r.phase==='covered')wheelSpin(r.remaining)
 if(previous==='covered'&&r.phase!=='peek')silence()
 }
 const sig=JSON.stringify({...room,rev:0,signals:[],remaining:0,guess:r.phase==='guess'?null:r.guess})
 if(r.phase==='guess'&&last===sig&&!drag&&!pendingAim&&!sendingAim&&Date.now()>=previewUntil&&angle!==r.guess)setAngle(r.guess,true)
 if(last!==sig&&!drag){
 if(r.phase!=='spin'&&r.phase!=='draw')closeCard()
 if(r.phase==='lobby'&&roomPrompt.dataset.action==='reset')roomPrompt.close()
 render()
 if(newResult(previous,r))showScore(r.activeTeam,r.points)
 if(r.phase==='spin'&&(previous!=='spin'||drawn.open||op==='flip'||op==='draw'))showCard()
 last=sig
 }
 connect(r)
 }catch(err){
 if(e!==epoch)return
 console.error(err)
 if(op==='draw'||op==='flip'){closeCard();toast('Could not display the card. Check your connection and try again.')}
 else toast('Connection lost. Try again.')
 }
}
const roomPrompt=document.createElement('dialog')
roomPrompt.id='roomPrompt'
roomPrompt.setAttribute('aria-labelledby','roomTitle')
roomPrompt.innerHTML=`<h2 id="roomTitle"></h2><p id="roomMessage"></p>
 <div class="actions"><button id="keepPlaying" type="button" autofocus>Cancel</button>
 <button id="proceed" type="button"></button></div>`
game.append(roomPrompt)
let pendingAction=false
view.addEventListener('click',event=>{
 const action=event.target.closest('[data-room-action]')?.dataset.roomAction
 if(!action||!room||pendingAction)return
 const leaving=action==='leave'
 const count=room.players.filter(p=>p.local).length
 roomPrompt.dataset.action=action
 $('roomTitle').textContent=leaving?'Leave room?':'End match?'
 $('roomMessage').textContent=leaving
 ?(count>1?'All '+count+' players on this device will leave the room.':'You’ll leave the room and disconnect from voice chat.')
 :'Everyone will return to the lobby. Scores will reset and teams will stay together.'
 $('proceed').textContent=leaving?'Leave room':'End match'
 roomPrompt.showModal()
})
$('keepPlaying').onclick=()=>roomPrompt.close()
$('proceed').onclick=async()=>{
 if(pendingAction||!room)return
 const action=roomPrompt.dataset.action
 roomPrompt.close()
 pendingAction=true
 try{await act(action)}finally{pendingAction=false}
}
function clearBurst(){document.querySelector('.scoreBurst')?.remove()}
function exitRoom(){
 clearBurst()
 silence()
 closeCard();roomPrompt.close();$('rules').close()
 epoch++;resetMeter();drag=false;last='';room=null;code=invite='';sessionStorage.removeItem('pitchRoom');if(location.hash)location.hash=''
 track?.stop();track=null;for(const id of Object.keys(peers))drop(id);home()
}
async function copyRoom(){try{await navigator.clipboard.writeText(location.origin+location.pathname+'#'+code);toast('Invite link copied!')}catch{toast('Share room code '+code)}}
function seatLobby(ready,host,btn){
 const local=room.players.filter(p=>p.local)
 const count=t=>room.players.filter(p=>p.team===t).length
 const initial=room.players.length===1?String(1-room.players[0].team):(room.mode==='teams'&&$('seatTeam')?.value)||String(count(0)<=count(1)?0:1)
 const solo=room.mode==='solo',n=room.players.length
 const format=n===3?(host?`<div class="formats" role="group" aria-label="Game format">
 <button aria-pressed="${!solo}" onclick="act('format',{solo:false})">2 vs 1</button>
 <button aria-pressed="${solo}" onclick="act('format',{solo:true})">1 vs 1 vs 1</button></div>`:'<h2>'+(solo?'1 vs 1 vs 1':'2 vs 1')+'</h2>'):''
 return `${format}<h2>Players on this device</h2>
 <p>Sharing a screen? Add each person here. Remote players join with the room code.</p>
 <div class="seats">${local.map(p=>`<div class="seat">
 <strong>${esc(p.name)}</strong>
 <button data-cue="switch" class="teamPick ${n<3?'fixedTeam':''} t${p.team}" aria-label="Move ${esc(p.name)} to ${teams[1-p.team]}" onclick="act('switch',{seat:'${p.id}'})">${teams[p.team]} ⇄</button>
 ${p.guest?`<button data-cue="removeSeat" aria-label="Remove ${esc(p.name)}" onclick="act('removeSeat',{seat:'${p.id}'})">×</button>`:''}</div>`).join('')}</div>
 ${room.players.length<10?`<form id="seatForm" onsubmit="event.preventDefault();act('addSeat',{name:$('seatName').value,team:Number($('seatTeam').value)})">
 <input required id="seatName" aria-label="New player nickname" placeholder="Nickname" maxlength="18" value="${esc($('seatName')?.value||'')}">
 <select  ${n===1?'disabled':''} id="seatTeam" aria-label="New player team">${teams.slice(0,2).map((t,i)=>`<option value="${i}" ${count(i)>=5?'disabled':String(i)===initial||count(1-i)>=5?'selected':''}>${t}${count(i)>=5?' (full)':''}</option>`).join('')}</select>
 <button data-cue="add">+ Add player</button></form>`:'<p>Room full</p>'}
 <p class="note">${solo?'Six rounds · Give a clue to each opponent once. Only the guesser scores.':n===3?'Clues cross teams. The pair take turns. Tap your team to switch.':n<3?'1 vs 1 · Take turns guessing for your own team.':'Team play · Tap a team name to switch. Each team needs 2–5 players.'}</p>
 ${host&&ready?btn('Start game','start'):ready?'<p>Waiting for the host to start…</p>':room.players.length<2?'<p>Add a player or share your invite.</p>':n===3?'<p>Move one player to the other team.</p>':'<p>Move players so each team has at least two.</p>'}`
}
function besideGiver(){
 return room.players.filter(p=>p.local&&p.name!==room.giver).map(p=>esc(p.name)).join(', ')
}
function guessNames(){
 return room.players.filter(p=>p.name!==room.giver&&(room.aimName?p.name===room.aimName:room.mode==='coop'||p.team===room.activeTeam)).map(p=>esc(p.name)).join(', ')
}
function handoff(phase,btn){
 if(phase==='pass')return `<h2>Time to guess</h2><p>The lid is closed. Everyone can look again.</p><p>Pass the dial to <b>${room.players.filter(p=>p.local&&p.name!==room.giver&&(room.aimName?p.name===room.aimName:room.mode==='coop'||p.team===room.activeTeam)).map(p=>esc(p.name)).join(', ')}</b>.</p>${btn('Ready to guess','ready')}`
 return `<h2>Pass to ${esc(room.giver)}</h2>
 <p class="privacy"><b>${besideGiver()}</b>, please turn away until the lid is closed.</p>
 ${btn(phase==='shield'?'Everyone’s facing away · Show target':'Everyone’s facing away · Continue','ready')}`
}
function roundTitle(){
 const {phase,round,rounds,giver,activeTeam,mode}=room
 const side=mode==='coop'?'':teams[activeTeam]+' · '
 const text=room.aimName&&phase!=='result'?esc(giver)+' gives · '+esc(room.aimName)+' guesses':phase==='result'?'Reveal':phase==='predict'?teams[1-activeTeam]+' predicts':
 ['pass','guess'].includes(phase)?side+'Guessing':side+esc(giver)+' gives the clue'
 return 'Round '+round+'/'+rounds+' · '+text
}
function scoreboard(){
 const {phase,mode,score,players}=room
 const lobby=phase==='lobby',coop=mode==='coop'
 return (coop?['Together']:teams.slice(0,mode==='solo'?3:2)).map((t,i)=>{
 const list=players.filter(p=>coop||p.team===i)
 return `<div class="panel team"><h3>${t} · ${lobby?(coop||mode==='solo'?list.length+(list.length===1?' player':' players'):list.length+'/5'):score[i]+' pts'}</h3><div class="names">${list.map(p=>'<p>'+esc(p.name)+(p.local?' (here)':'')+(p===players[0]?' ★':'')+(p.mic?' 🎙':'')+(!lobby&&p.name===room.giver?' · Clue':'')+'</p>').join('')||'Open seats'}</div></div>`
 }).join('')
}
function render(){
 const {players,id,phase}=room,host=players[0].id===id,ready=players.length>=2&&(room.mode==='solo'||[0,1].every(t=>players.filter(p=>p.team===t).length>=(players.length<4?1:2)))
 const btn=(label,op)=>`<button data-cue="${op}" class="primary" onclick="act('${op}')">${label} ${icon('arrow')}</button>`
 let board=''
 const typing=document.activeElement?.id==='seatName'
 if(phase==='lobby')board=seatLobby(ready,host,btn)
 else if(['handoff','shield','pass'].includes(phase))board=cardPrompt(room)+handoff(phase,btn)
 else board=turn(phase,host,btn)
 const editing=document.activeElement===$('hint')&&!!$('hint')
 const cursor=$('hint')?.selectionStart
 view.className='room '+(phase==='lobby'?'lobby':'playing')
 view.dataset.phase=phase
 view.dataset.mode=room.mode
 view.innerHTML=`<div class="line"><h3>Room ${code}</h3><button data-cue="copy" class="invite" onclick="copyRoom()">Copy link</button>${speaker()}${settingsButton()}<button data-cue="help" class="help" aria-label="How to play" onclick="$('rules').showModal()">${icon('help')}</button></div><div class="row">${scoreboard()}</div><div class="panel board">${phase==='lobby'?'':'<small>'+roundTitle()+'</small>'}${board}</div><div class="actions"><button data-cue="${track?.enabled?'mute':'mic'}" onclick="mic()" style="background:${track?.enabled?'#a6efba':'white'}">${icon('mic')} ${track?.enabled?'Mute':'Unmute'}</button><button type="button" data-room-action="leave">Leave room</button>${host&&phase!=='lobby'?'<button type="button" data-room-action="reset">End match</button>':''}</div><footer>One mic per device · Everyone can hear</footer>`
 if(typing&&$('seatName'))$('seatName').focus({preventScroll:true})
 if(editing&&$('hint')){$('hint').focus();$('hint').setSelectionRange(cursor,cursor)}
 if($('lift')){
 const lift=$('lift')
 setTimeout(()=>{lift.disabled=false;lift.textContent=room.mixed?'Facing away? Open lid':'Open lid'},room.remaining+50)
 }
}
const packs=['Everyday','Wild ideas']
function machine(phase,target,guess,move,marker){
 const open=target!=null
 function label(v,center){
 if(v!==4)return '<text y="-124" font-size="17" fill="#192638">'+v+'</text>'
 if(Math.abs(center)>90)return ''
 // Keep the numeral just above the base without moving the scoring wedge.
 const offset=Math.max(-86.8,Math.min(86.8,center))-center
 return rot(offset,'<text y="-124" font-size="16" fill="#192638">4</text>')
 }
 const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
 const ring=(r,color,stroke='none',w=1)=>`<circle r="${r}" fill="${color}" stroke="${stroke}" stroke-width="${w}"/>`
 const rot=(angle,inner)=>`<g transform="rotate(${angle})">${inner}</g>`
 const grad=(id,...colors)=>`<linearGradient id="${id}" x2=".25" y2="1">${colors.map((c,i)=>'<stop offset="'+i/(colors.length-1)+'" stop-color="'+c+'"/>').join('')}</linearGradient>`
 return `<svg class="instrument ${phase}" viewBox="0 0 440 255" aria-label="Spinning target and guessing dial">
 <defs>
 <clipPath id="upperArc"><rect x="-205" y="-201" width="410" height="201"/></clipPath>
 ${grad('mint','#eaffef','#8ee2d2','#35a99c','#17786e')}
 ${grad('shell','#fbfff6','#b5f3df','#78d5c3')}
 ${grad('rim','#0c1423','#576174','#1c2838')}
 ${grad('lid','#506580','#2b3a5b','#18233d')}
 ${grad('chrome','#fbfff8','#a2adbb','#ffffff','#8795a3')}
 ${grad('button','#ffb490','#ff765e','#e73c38')}
 <radialGradient id="paper"><stop stop-color="#fff9da"/><stop offset=".94" stop-color="#fff5d8"/><stop offset="1" stop-color="#b29877"/></radialGradient>
 </defs>
 <g transform="translate(220 201)" text-anchor="middle" font-family="Arial" font-weight="900">
 <g clip-path="url(#upperArc)">
 <g transform="translate(0 9)">${ring(196,'#13635e','#142f3b',3)}</g>
 ${ring(196,'url(#mint)','#273448',2)+ring(191,'url(#shell)','#eefff6',2)}
 <g class="rotor">${ring(177,'url(#rim)','#296863',3)}
 ${repeat(96,i=>rot(i*3.75,'<rect x="-2" y="-175" width="4" height="12" rx="2" fill="'+(i%8?'#94a1ae':'#ffbd50')+'"/>'))}
 </g>
 ${ring(160,'url(#chrome)')+ring(156,'url(#paper)','#152134',3)}
 ${open?rot(target,[2,3,4,3,2].map((v,i)=>rot((i-2)*10,`<path d="M0 0 L-13.42 -153.41 A154 154 0 0 1 13.42 -153.41Z" fill="${['#5ccfc2','#ffbd44','#ff6655'][v-2]}" stroke="#fff6df"/>${label(v,target)}`)).join('')):''}
 <g class="cover">${ring(154,'url(#lid)','#101c32',2)+ring(145,'none','#ffffff33',1)}
 ${repeat(8,i=>ring(55+i*8,'none','#ffffff0c',2))}
 <text y="-70" font-size="14" letter-spacing="3" fill="#b7d1df">PITCHPOP</text>
 <path d="M-94 -99Q0 -173 94 -99" stroke="#ffffff44" stroke-width="4" fill="none" stroke-linecap="round"/>
 <rect x="-32" y="-109" width="64" height="19" rx="9" fill="#121e32"/>
 ${repeat(7,i=>'<rect x="'+(i*7-22)+'" y="-105" width="3" height="10" rx="1" fill="#8196ad"/>')}</g>
 ${repeat(37,i=>rot(-90+i*5,`<path d="M0 -153V${i%2?-149:-143}" stroke="${open?'#18243f':'#fff6dc'}" stroke-width="2"/>`))}
 </g>
 <path d="M-196 0H196V28Q196 43 181 43H-181Q-196 43-196 28Z" fill="#13635e" stroke="#142f3b" stroke-width="3"/>
 <path d="M-196 0H196V20Q196 34 182 34H-182Q-196 34-196 20Z" fill="url(#shell)" stroke="#273448" stroke-width="2"/>
 <path d="M-192 3H192" stroke="#fff" stroke-width="2"/>
 <g id="pointer" transform="rotate(${guess??0})">
 <g visibility="${guess==null?'hidden':'visible'}">
 <path d="M-10 9L0 -151 10 9Z" fill="#0005" transform="translate(3 4)"/>
 <path d="M-9 8L-1 -151H1L9 8Z" fill="#ff573f" stroke="#591c27" stroke-width="2"/>
 <path d="M0 -141L0 0H-6Z" fill="#ffb490"/>
 </g>
 ${ring(36,'#10213688')+ring(32,'url(#chrome)','#253044',2)+ring(27,'#ab292f')+ring(24,'url(#button)','#ffbe95',1)}
 <rect x="-3" y="-21" width="6" height="16" rx="3" fill="white"/></g>
 ${Number.isInteger(marker)&&!open&&!move&&['clue','guess','predict'].includes(phase)?rot(marker,`<g class="privateTarget" pointer-events="none" aria-label="Your private target">
 <path d="M-7 -161L0 -151L7 -161" fill="#ffda54" stroke="#211c34" stroke-width="2"/>
 <circle cy="-172" r="14" fill="#ffda54" stroke="#211c34" stroke-width="2.5"/>
 <text y="-166" font-size="18" fill="#211c34">4</text></g>`):''}
 ${[-1,1].map(n=>'<g transform="translate('+n*175+' 17)">'+ring(7,'url(#chrome)','#38655f')+'<path d="M-3 0H3M0 -3V3" stroke="#465564" stroke-width="2"/></g>').join('')}
 </g>
 ${move?'<rect id="touch" role="slider" tabindex="0" aria-label="Aim dial" aria-valuemin="-90" aria-valuemax="90" aria-valuenow="'+guess+'" width="440" height="210" fill="transparent" onpointerdown="aim(event)" onpointermove="if(this.hasPointerCapture(event.pointerId))aim(event)" onlostpointercapture="commitAim()" onkeydown="keyAim(event)"/>':''}
 </svg>`
}
let angle=0
// Stream previews on the existing device connection. The server remains
// authoritative and also supplies updates when direct connections fail.
let pendingAim=null,sendingAim=false,lastPreview=0,previewUntil=0
function resetMeter(){
 clearTimeout(slide);slide=null;pendingAim=null;lastPreview=previewUntil=0
}
function watchDial(id,channel){
 if(channel.label!=='dial')return
 channel.onmessage=event=>{
  if(room?.phase!=='guess'||drag||pendingAim||sendingAim||peers[id]?.dial!==channel)return
  const player=room.players.find(p=>p.id===id&&!p.guest)
  if(!player?.canAim)return
  let data
  try{data=JSON.parse(event.data)}catch{return}
  if(data?.round!==room.round||!Number.isInteger(data.value)||Math.abs(data.value)>90)return
  previewUntil=Date.now()+550
  setAngle(data.value,true)
 }
}
function queueAim(final=false){
 if(room?.phase!=='guess'||!$('touch'))return
 const now=Date.now()
 if(final||now-lastPreview>=32){
  lastPreview=now
  const msg=JSON.stringify({round:room.round,value:angle})
  for(const {dial} of Object.values(peers)){
   if(dial?.readyState==='open'&&dial.bufferedAmount<1024){
    try{dial.send(msg)}catch{}
   }
  }
 }
 pendingAim={value:angle,final}
 if(final){clearTimeout(slide);slide=null}
 if(!slide&&!sendingAim)flushAim()
}
async function flushAim(){
 slide=null
 if(!pendingAim||room?.phase!=='guess')return
 const {value}=pendingAim
 pendingAim=null
 sendingAim=true
 await act('slide',{value})
 sendingAim=false
 if(pendingAim?.final)return flushAim()
 if(room?.phase==='guess'&&drag)slide=setTimeout(flushAim,140)
}
function setAngle(a,remote=false){
 angle=Math.max(-90,Math.min(90,Math.round(a)))
 const needle=$('pointer')
 if(!needle)return
 needle.style.transition=remote&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches?'transform 110ms linear':'none'
 needle.style.transform='rotate('+angle+'deg)'
 $('touch')?.setAttribute('aria-valuenow',angle)
}
function aim(e){
 const el=e.currentTarget
 el.setPointerCapture(e.pointerId);drag=true
 const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(el.getScreenCTM().inverse())
 if(Math.hypot(p.x-220,201-p.y)>10){
  setAngle(Math.atan2(p.x-220,Math.max(0,201-p.y))*180/Math.PI)
  queueAim()
 }
}
function commitAim(){drag=false;queueAim(true)}
function keyAim(e){
 if(e.key.startsWith('Arrow')){e.preventDefault();setAngle(angle+(['ArrowLeft','ArrowDown'].includes(e.key)?-1:1));commitAim()}
}
function cardPrompt({scale,pack,side}){
 if(!scale)return ''
 const [left,right]=scale.split('|')
 return `<div class="prompt"><div class="pack">${packs[pack]} · Side ${side?'B':'A'}</div><div class="pair"><b>${esc(left)}</b><span>↔</span><b>${esc(right)}</b></div></div>`
}
function turn(phase,host,btn){
 const {pack,side,scale,target,guess,clue,points,round,score}=room
 if(phase==='waiting')return scale
  ? `<div aria-live="polite">${cardPrompt(room)}</div><p>Listen for the clue. The dial will appear when it’s time to guess.</p>`
  : '<div class="deck">?</div><h2>Choosing a card</h2><p>The card will appear here when it’s drawn.</p>'
 if(phase==='draw')return `<h2>Pick a deck</h2><div class="stacks">${packs.map((p,i)=>`<button data-cue="${i?'wild':'draw'}" type="button" onclick="drawCard(${i})"><span>${i?'✦':'☀'}</span>${p}<small>Draw card</small></button>`).join('')}</div><p>300 double-sided cards per deck</p>`
 const playing=phase==='guess'&&room.canAim
 angle=guess??0
 const card=`<div class="pair"><b>${scale.split('|')[0]}</b><span>↔</span><b>${scale.split('|')[1]}</b></div>`
 const wheel=machine(phase,target,guess,playing,room.marker)
 let controls=''
 if(phase==='spin')controls=`<button data-cue="view" onclick="showCard()">View card</button> <button data-cue="flip" onclick="act('flip')">Flip card ↻</button><br>${btn('Spin wheel','spin')}`
 if(phase==='covered')controls='<button data-cue="open" id="lift" class="primary" disabled onclick="act(\'open\')">Spinning…</button>'
 if(phase==='covered'&&room.mixed)controls='<p class="privacy"><b>'+besideGiver()+'</b>, keep facing away while the lid is open.</p>'+controls
 if(phase==='peek')controls='<p>Remember where the 4 landed.</p>'+btn('Close lid','close')
 if(phase==='clue')controls=`<label for="hint">${room.marker!=null?'Only you see the gold 4. Give a clue.':'Give an example that fits the hidden 4'}</label><input id="hint" maxlength="90" placeholder="${room.players.every(p=>p.local)?'Type a clue or say it aloud':'Type a clue or say it on mic'}" value="${esc($('hint')?.value||'')}"><button data-cue="share" class="primary" onclick="act('share',{clue:$('hint').value})">Let them guess →</button>`
 if(phase==='guess')controls=playing?`<p>${room.mixed?guessNames()+', aim the dial.':'Drag the needle to your guess.'}</p><button data-cue="lock" class="primary" onclick="act('lock',{value:angle})">Lock guess</button>`:`<p>Live dial · Guessing now — ${guessNames()}</p>`
 if(phase==='predict'){
 const other=teams[1-room.activeTeam]
 const who=room.mixed?room.players.filter(p=>p.local&&p.team!==room.activeTeam).map(p=>esc(p.name)).join(', '):other
 controls=room.canPredict?`<p><b>${who}</b>, where is the 4 relative to the locked needle?</p>
 <div class="predictions"><button data-cue="switch" onclick="act('predict',{direction:'left'})">← Left</button><button data-cue="switch" onclick="act('predict',{direction:'right'})">Right →</button></div>`:
 `<p>Dial locked. ${other} is choosing left or right for a bonus point.</p>`
 }
 if(phase==='result'){
 const coop=room.mode==='coop',team=room.activeTeam
 const winner=coop?'Together · '+score[0]+' / '+room.rounds*4:score.filter(v=>v===Math.max(...score)).length>1?'It’s a tie!':teams[score.indexOf(Math.max(...score))]+' wins!'
 const bonus=room.mode!=='teams'?'':`<p>${teams[1-team]} chose ${room.prediction} · ${points===4?'Perfect hit, no bonus':room.bonus?'+1 bonus':'No bonus'}</p>`
 controls=`<h2>${coop?'Together':teams[team]} +${points}</h2>${bonus}`+(round===room.rounds?'<h2>'+winner+'</h2>'+(host?btn('Back to lobby','reset'):'Waiting for the host'):btn('Next round','next'))
 }
 return `<div class="prompt"><div class="pack">${packs[pack]} · Side ${side?'B':'A'}</div>${card}${['guess','predict','result'].includes(phase)?'<h3>'+esc(clue||'Listen for the spoken clue')+'</h3>':''}</div><div class="dialSpace">${wheel}</div><div class="turnControls">${controls}</div>`
}
let track,peers={},seen=new Set(),chain=Promise.resolve()
function drop(id){const p=peers[id];if(!p)return;delete peers[id];p.pc.close();p.audio.remove()}
async function mic(){
 try{
 if(!track||track.readyState==='ended'){
 const e=epoch,t=(await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})).getAudioTracks()[0]
 if(epoch!==e){t.stop();return}
 track=t;t.onended=()=>{if(track===t){track=null;act('mic',{on:false});render()}}
 }else track.enabled=!track.enabled
 for(const p of Object.values(peers))await p.sender.replaceTrack(track)
 render();act('mic',{on:track.enabled})
 }catch{toast('Allow microphone access in your browser to speak.')}
}
function peer(id){
 const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]}),audio=document.createElement('audio')
 audio.autoplay=true;document.body.append(audio)
 const sender=pc.addTransceiver('audio',{direction:'sendrecv'}).sender
 if(track)sender.replaceTrack(track)
 pc.ontrack=e=>{audio.srcObject=new MediaStream([e.track]);audio.play().catch(()=>toast('Tap anywhere to hear voice chat.'))}
 pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed'&&peers[id]?.pc===pc){toast('Voice connection failed for a player.');drop(id)}}
 const link=peers[id]={pc,audio,sender}
 if(pc.createDataChannel){
  if(room.id<id)watchDial(id,link.dial=pc.createDataChannel('dial',{ordered:true,maxRetransmits:0}))
  else pc.ondatachannel=e=>watchDial(id,link.dial=e.channel)
 }
 return link
}
document.addEventListener('click',()=>Object.values(peers).forEach(({audio})=>{if(audio.srcObject&&audio.paused)audio.play().catch(()=>{})}))
async function sendSDP(id,p){
 const pc=p.pc
 await pc.setLocalDescription()
 if(pc.iceGatheringState!=='complete')await new Promise(done=>{pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete')done()};setTimeout(done,2400)})
 if(peers[id]===p)await act('signal',{to:id,msg:pc.localDescription})
}
function connect(r){
 if(!window.RTCPeerConnection)return
 for(const id in peers)if(!r.players.some(p=>p.id===id))drop(id)
 for(const p of r.players)if(!p.guest&&r.id<p.id&&!peers[p.id])sendSDP(p.id,peer(p.id)).catch(()=>drop(p.id))
 for(const {id,from,msg} of r.signals)if(!seen.has(id)){
 seen.add(id)
 chain=chain.then(async()=>{
 if(room?.id!==r.id||!room.players.some(p=>p.id===from))return
 if(msg.type==='offer'){drop(from);const p=peer(from);await p.pc.setRemoteDescription(msg);await sendSDP(from,p)}
 else if(peers[from]?.pc.signalingState==='have-local-offer')await peers[from].pc.setRemoteDescription(msg)
 }).catch(()=>drop(from))
 }
}
if(invite&&invite!==code)code=''
home(!!invite)
if(code)act('resume')
async function pollRoom(){
 if(room)await act('sync')
 const fallback=room?.phase==='guess'&&room.players.some(p=>!p.local&&!p.guest&&peers[p.id]?.dial?.readyState!=='open')
 setTimeout(pollRoom,fallback?180:850)
}
pollRoom()
