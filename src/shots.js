// Demo shot selection, playback controls and stats shared with the receiver.
const testBoards=new Set(),historyByGame={},clip=(n,a,b)=>Math.max(a,Math.min(b,n)),r1=n=>Math.round(n*10)/10
let inFlightTest=false,inFlight=false,shotEpoch=0,statsIndex=0,noticeTimeout
const testing=()=>testBoards.has(mode)
const lastResult=()=>historyByGame[mode]?.at(-1)||null
const canTest=()=>mode&&!connected&&(testing()||!hasRound(mode))
const estimate=(s,key)=>s.estimated?.includes(key)?'Est. ':''
const yards=(n,d=1)=>n==null?'—':(n*(prefs.unit==='m'?.9144:1)).toFixed(d)+' '+prefs.unit
const high=n=>n==null?'—':Math.round(n*(prefs.unit==='m'?.9144:3))+(prefs.unit==='m'?' m':' ft')
const speed=n=>n==null?'—':Math.round(n*(prefs.unit==='m'?1.609344:1))+(prefs.unit==='m'?' km/h':' mph')
const signed=(n,label)=>n===0?label:label+(n<0?' L':' R')
const displayNum=(n,u='')=>n==null?'—':n.toLocaleString('en-US',{maximumFractionDigits:1})+u

function simulate(){
 if(isArcade(mode))return arcadeTest(current())
 if(!keys.includes(mode))return specialShot()
 const p=current(),opts=viewInfo(),seq=spent(p),measure=distanceType()
 const jitter=d=>(Math.random()*2-1)*d
 const best=tables[mode]?.[p.id]
 let carry,offline,flight,points=0,hit=false,water=false,score,summary,headline,target=null
 if(mode==='targets'){
   const t=opts.targets[[2,4,3,5,2,4][seq%6]]
   const angle=Math.random()*TAU,r=[2.3,7.9,13.5,3.3,19.7,6.6][seq%6]+jitter(.7)
   const x=t.x+Math.sin(angle)*r,y=t.y+Math.cos(angle)*r
   carry=r1(y);offline=r1(x)
   flight=profileFor(carry,offline)
   if(measure==='total'){
     for(let i=0;i<3;i++){
       carry=r1(y-flight.roll)
       offline=r1(x*carry/y)
       flight=profileFor(carry,offline,flight)
     }
   }
   const f=measure==='total'?flight.total/carry:1
   target=opts.targets.find(o=>Math.hypot(offline*f-o.x,carry*f-o.y)<=o.radius)
   hit=!!target
   if(hit){
     const offset=Math.hypot(offline*f-target.x,carry*f-target.y)
     const mult=offset<=5?3:offset<=11?2:1
     points=target.base*mult
     headline=mult===3?'Bullseye!':mult===2?'Gold ring!':'On target!'
   }else headline='Just wide!'
   score=(best??0)+points
   summary='+'+points+' pts'
 }else if(mode==='drive'){
   carry=r1([226,205,254,239,267,220][seq%6]+jitter(9))
   offline=r1(jitter(18));flight=profileFor(carry,offline)
   const n=measure==='total'?flight.total:carry
   score=Math.max(best||0,n)
   headline=n>(best??0)?'New best!':'Nice drive!'
   summary=yards(n)
 }else{
   const gap=[3.6,11,-7.1,1.1,8.3,5][seq%6]+jitter(.9)
   carry=r1(opts.edge-gap);water=carry>opts.edge;offline=r1(jitter(10));flight=profileFor(carry,offline)
   const safe=r1(opts.edge-carry)
   score=water?null:Math.min(best??Infinity,safe)
   headline=water?'Splash!':safe<2?'On the brink!':safe<(best??Infinity)?'New best!':'Safe landing!'
   summary=water?'Over the edge':yards(safe)+' short'
 }
 return {source:'test',game:mode,playerId:p.id,name:p.name,color:p.color,face:p.face,number:seq+1,measure,score,summary,headline,points,hit,water,carry,offline,...flight}
}
function resetExample(){
 if(!mode||!testing())return
 cancelFlight()
 if(dialog.open)dismiss()
 resetBoard(mode);refreshActive(people[0].id);preview=false
 renderRoster();renderTurn();signal()
}
function clearExamples(){
 const interrupted=inFlight&&inFlightTest
 if(interrupted)cancelFlight()
 const resetCurrent=testing()||interrupted
 for(const k of [...testBoards])resetBoard(k)
 preview=false
 if(resetCurrent){
   if(dialog.open)dismiss()
   refreshActive(people[0].id)
   renderRoster();renderTurn()
 }
}
function cancelFlight(){
 if(inFlight)world?.point(null)
 shotEpoch++;inFlight=false;inFlightTest=false
 $('.course')?.classList.remove('flying')
 clearTimeout(noticeTimeout)
}
function startTest(){
 if(!canTest()||inFlight||!activeId||dialog.open)return
 playAttempt(simulate())
}
function playAttempt(s){
 const player=current(),id=++shotEpoch,isTest=s.source==='test'
 inFlight=true;preview=false;inFlightTest=isTest
 renderRoster();showTurn()
 const stage=$('.course')
 stage.classList.add('flying')
 $('#shotNote').textContent=''
 $('#liveStats').innerHTML=`<span class="liveTag">${avatar(player)}<span>${isTest?'TEST SHOT':'TRACKER'}<strong>${esc(player.name)}</strong></span></span>
   <span>Distance<strong id="progressDist">0 ${prefs.unit}</strong></span>
   <span>Height<strong id="progressHigh">${high(0)}</strong></span>
   <span>Ball speed<strong>${speed(s.ballSpeed)}</strong></span>
   <span>Launch<strong>${displayNum(s.launch,'°')}</strong></span>
   <span>Backspin<strong>${displayNum(s.backspin,' rpm')}</strong></span>`
 const distEl=$('#progressDist'),highEl=$('#progressHigh')
 signal()
 let launched=false,landed=false
 function onFrame(info){
   if(id!==shotEpoch||prefs.reduce)return
   if(!launched){sfx('strike');launched=true}
   if(!landed&&info.impact){sfx(s.water?'splash':'score');landed=true}
   distEl.textContent=yards(Math.max(0,info.distance),0)
   highEl.textContent=high(info.height)
 }
 const finish=()=>{
   if(shotEpoch!==id||!inFlight)return
   stage.classList.remove('flying');inFlight=false
   if(isTest)testBoards.add(mode)
   inFlightTest=false
   if(!landed)sfx(s.water?'splash':'score')
   world.view('range')
   applyResult(s)
   if(mode!==s.game)return
   const scoreNode=document.querySelectorAll('.member .score')[people.indexOf(player)]
   bounceElement(scoreNode)
   if(dialog.open)return
   if(!isTest&&!s.arcade){$('#shotNote').textContent=s.caption||'';return}
   const note=$('#shotNote')
   note.innerHTML=`<span class="payoff">${avatar(s)}<span>${esc(s.headline)}<b>${esc(s.summary)}</b></span></span>`
   if(s.hit||s.headline==='New best!')sparkle(innerWidth*.61,innerHeight*.31,true)
   clearTimeout(noticeTimeout)
   noticeTimeout=setTimeout(()=>{if(shotEpoch===id)note.textContent=''},prefs.reduce?1500:2050)
 }
 world.playShot(s,colors[player.color],finish,onFrame)
}
function renderShotTools(){
 const s=lastResult()
 $('.course').classList.toggle('hasStats',!!s)
 const speedBall=`<svg class="speedBall" viewBox="0 0 62 38" aria-hidden="true">
  <path fill="currentColor" d="M1 10 42 5v8zM0 19l42-4v8zM3 28l39-3v8z"/>
  <circle cx="42" cy="19" r="16.8" stroke="currentColor" stroke-width="3.5" fill="#fff5da"/>
  <path fill="#dbceaf" d="M27 16q6 17 29 8A15 15 0 0 1 27 16"/>
  <g fill="currentColor"><circle cx="41" cy="10" r="1.3"/><circle cx="48" cy="12" r="1.6"/><circle cx="52" cy="18" r="1.7"/><circle cx="43" cy="17" r="1.45"/><circle cx="36" cy="16" r="1.35"/><circle cx="32" cy="22" r="1.35"/><circle cx="39" cy="23" r="1.65"/><circle cx="47" cy="24" r="1.65"/><circle cx="43" cy="30" r="1.4"/><circle cx="52" cy="27" r="1"/></g>
 </svg>`
 $('#shotTools').innerHTML=activeId&&canTest()?btn('testShot',speedBall+'Test shot','shootButton','Test shot',inFlight?'disabled':''):''
 if(testing())$('#connection').innerHTML=btn('resetTest',icon('replay')+'Reset test','linkState','Reset test')
 const host=$('#lastResult')
 if(!s){host.innerHTML='';return}
 const details=[[estimate(s,'carry')+'Carry',yards(s.carry)],[estimate(s,'total')+'Total',yards(s.total)],['Ball speed',speed(s.ballSpeed)],['Launch',displayNum(s.launch,'°')],['Backspin',displayNum(s.backspin,' rpm')]].filter(([,val])=>val!=='—')
 if(!details.length)details.push(['Shot',s.number+(openPlay()?'':' / '+limit())],['Data','Score only'])
 host.innerHTML=btn('stats',`<span class="resultOwner">${avatar(s)}<span>${s.source==='test'?'TEST · ':''}${esc(s.name)}<strong>${esc(s.summary)}</strong></span></span>
   ${details.map(([key,val])=>`<span>${key}<strong>${val}</strong></span>`).join('')}
   <b>Stats ${icon('ahead')}</b>`,'statStrip','Shot stats for '+s.name+', shot '+s.number+', '+s.summary)
}
let statsFromBoard=false
function showStats(index){
 if(panel!=='stats')statsFromBoard=panel==='standings'
 const shots=historyByGame[mode]||[]
 if(!shots.length)return
 statsIndex=clip(index??shots.length-1,0,shots.length-1)
 const s=shots[statsIndex],isTest=s.source==='test'
 const previous=shots.slice(0,statsIndex+1).filter(q=>q.playerId===s.playerId&&q.total!=null)
 const avg=previous.length?previous.reduce((sum,q)=>sum+q.total,0)/previous.length:null
 const nums=[['Ball speed',speed(s.ballSpeed)],['Launch angle',displayNum(s.launch,'°')],['Backspin',displayNum(s.backspin,' rpm')],['Sidespin',s.sidespin==null?'—':signed(s.sidespin,displayNum(Math.abs(s.sidespin),' rpm'))],
 ['Side angle',s.sideAngle==null?'—':signed(s.sideAngle,displayNum(Math.abs(s.sideAngle),'°'))],[estimate(s,'offline')+'Offline',s.offline==null?'—':signed(s.offline,yards(Math.abs(s.offline)))],[estimate(s,'apex')+'Peak height',high(s.apex)],[estimate(s,'descent')+'Descent angle',displayNum(s.descent,'°')],
 [estimate(s,'duration')+'Flight time',displayNum(s.duration,' s')],[estimate(s,'total')+(s.roll<0?'Roll back':'Roll'),yards(s.roll==null?null:Math.abs(s.roll))],['Avg. total',yards(avg)],[isTest?'Est. club speed':'Club speed',speed(s.clubSpeed)]]
 const scoreOnly=[s.carry,s.total,s.ballSpeed,s.launch,s.backspin,s.sidespin,s.clubSpeed,s.offline,s.apex,s.descent,s.sideAngle,s.duration].every(n=>n==null)
 pop('stats','Shot stats',`<div class="statHero">${avatar(s)}
   <div><small>${isTest?'SIMULATED':'TRACKER'} · SHOT ${s.number}</small><strong>${esc(s.name)}</strong></div>
   <div><small>${estimate(s,'carry')}CARRY</small><strong>${yards(s.carry)}</strong></div>
   <div><small>${estimate(s,'total')}TOTAL</small><strong>${yards(s.total)}</strong></div>
   <div><small>RESULT</small><strong>${esc(s.summary)}</strong></div>
   </div>
   ${scoreOnly?'<p class="note">Only the score was recorded for this shot.</p>':`<div class="statGrid">${nums.map(([key,val])=>`<div>${key}<strong>${val}</strong></div>`).join('')}</div>`}
   <div class="historyBar">${btn('older',icon('left'),'round subtle','Previous shot',statsIndex?'':'disabled')}
   <b>${statsIndex+1} / ${shots.length}</b>${btn('newer',icon('right'),'round subtle','Next shot',statsIndex+1===shots.length?'disabled':'')}
   ${btn('back','Done '+icon('check'),'primary')}</div>`,'stats')
}
