// Destinations share player profiles and keep their own round data.
const challengeKeys=['gold','ladder','zone']
const holes=[{name:'Orchard Run',length:158},{name:'Maple Mill',length:329},{name:'Palm Point',length:472}]
Object.assign(games,{
 blocks:{name:'Block Bash',world:'drive',tag:'Bring down the fort!',rule:'Aim for the five star pads. Land nearby to shake the fort. Harder hits push the blocks farther. Dislodge gold blocks for 30 points, others for 10. The fort resets for each shot.'},
 pins:{name:'Pin Rush',world:'targets',tag:'Roll for a strike!',rule:'Land between the checkered lines on the wood lane. A bowling ball rolls straight ahead from your landing spot. Each pin is worth 10 points. Knock all ten over for a 50-point bonus. Each shot gets a fresh rack.'},
 practice:{name:'Practice Range',rule:'Hit as many balls as you like. Select a player to change golfers. The board tracks average carry and the Stats button opens each shot.'},
 gold:{name:'Gold Rush',world:'targets',tag:'Find the golden rings!',rule:'Hit a gold ring for 2 points or a red center for 5. Other landings earn zero. Most points wins.'},
 ladder:{name:'Power Ladder',world:'drive',tag:'Climb the distance ladder!',rule:'Start at 150 yards of carry. Clear the goal for one point and move it 25 yards farther, up to 250. A miss keeps the same goal.'},
 zone:{name:'Safe Zone',world:'edge',tag:'Stay inside the scoring zone!',rule:'Land short of the 150-yard cliff. Finish within 3 yards for 5 points or 10 yards for 2. Anything else earns zero.'},
 course:{name:'Clover Coast',tag:'3 holes · Tee to green',rule:'Play three holes in the fewest strokes. Take one shot per turn. Once everyone reaches the green, the next hole opens automatically. No putting.'}
})
const isChallenge=k=>challengeKeys.includes(k)
const openPlay=(k=mode)=>['course','practice'].includes(k)
const modeKeys=()=>section==='course'?['course']:section==='challenges'?challengeKeys:[...keys,'blocks','pins']
const menuName=()=>section==='course'?'Course Play':section==='challenges'?'Challenges':'Pick a Game!'
const exitLabel=()=>mode==='practice'?'End practice':'Exit game'
const modeRule=k=>{
 if(k==='blocks')return 'The star pads are '+dist(100)+' away. '+games[k].rule
 if(k==='pins')return 'The landing zone runs from '+dist(60)+' to '+dist(120)+'. '+games[k].rule
 if(k==='ladder')return 'Start at '+dist(150)+' of carry. Clear the goal for one point and move it '+dist(25)+' farther, up to '+dist(250)+'. A miss keeps the same goal.'
 if(k==='zone')return 'Land short of the '+dist(150)+' cliff. Finish within '+yards(3)+' for 5 points or '+yards(10)+' for 2. Anything else earns zero.'
 return games[k].rule
}
function placeHolders(){
 if(section==='games')return ''
 const titles=section==='course'?['Sunset Canyon','Lake Pines']:['More challenges']
 const lock='<svg viewBox="0 0 20 23" aria-hidden="true"><path d="M5 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="3"/><path fill="currentColor" fill-rule="evenodd" d="M1 9h18v13H1Zm7 5a2 2 0 1 1 4 0l-1 2v3H9v-3Z"/></svg>'
 return titles.map((label,i)=>`<div class="stub stub${i}" aria-disabled="true"><strong>${label}</strong><b>${lock}Coming soon</b></div>`).join('')
}
function requestExit(){
 if(!mode)return
 if(!activeId&&!inFlight){leaveRange();return}
 const practice=mode==='practice'
 const label=practice?'End practice':'End match'
 const message=practice?'You’ll lose this session’s shot history. Your group will stay together.':'You’ll lose the scores and shots from this match. Your group will stay together.'
 pop('exit',label+'?',`<p id="exitMessage">${message}</p>
   <div class="row">${btn('back','Keep playing','secondary')}${btn('endMatch',label,'primary')}</div>`,'exitMatch','[data-act="back"]')
 signal()
}
function leaveRange(){
 resetBoard(mode)
 activeId=null
 preview=false
 if(mode==='practice')hub()
 else home(true)
}
function teeOff(restart=false){
 if(dialog.open)dismiss()
 if(world){world.destroy();world=null}
 if(restart||courseIndex()>=holes.length)resetBoard('course')
 enter('course')
}
function completed(p){
 return (historyByGame.course||[]).filter(s=>s.playerId===p.id&&s.hit).length
}
function courseIndex(){return Math.min(...people.map(completed))}
function position(p=current()){
 const index=Math.min(courseIndex(),holes.length-1)
 const q=holes[index]
 const now=(historyByGame.course||[]).filter(s=>s.playerId===p.id&&s.hole===index+1)
 const onGreen=!!now.at(-1)?.hit
 return {hole:index+1,name:q.name,length:q.length,remaining:onGreen?0:now.at(-1)?.remainingAfter??q.length,swings:now.length,onGreen}
}
function courseOutcome(p,s){
 const at=position(p),travel=s.total??s.carry
 const sideways=(s.offline||0)*travel/Math.max(s.carry??travel,.01)
 const gap=Math.hypot(at.remaining-travel,sideways)
 s.hit=gap<=14
 s.remainingAfter=s.hit?0:Math.max(14.1,r1(gap))
 s.hole=at.hole
 s.summary=s.hit?'On the green':yards(s.remainingAfter)+' left'
 s.headline=s.hit?'Hole '+at.hole+' · '+(at.swings+1)+(at.swings===0?' stroke':' strokes'):'Next approach'
 s.score=spent(p)+1
 return s
}
function specialShot(){
 const p=current(),seq=spent(p),best=tables[mode]?.[p.id]??0
 const jitter=d=>(Math.random()*2-1)*d
 let carry,offline,hit=false,water=false,points=0,headline,summary,score
 if(mode==='practice'){
   carry=r1([151,210,89,239,122,173][seq%6]+jitter(9));offline=r1(jitter(12))
   const totalCarry=(historyByGame.practice||[]).reduce((sum,q)=>q.playerId===p.id?sum+q.carry:sum,0)
   score=(totalCarry+carry)/(seq+1)
   headline='Practice shot';summary=yards(carry)+' carry'
 }else if(mode==='course'){
   const at=position()
   const d=at.remaining,drive=d>212
   const runEstimate=Math.min(9,d*.027)
   carry=r1(drive?191+jitter(11):d-runEstimate+jitter(Math.min(6,d*.15)))
   offline=r1(jitter(drive?9:5))
 }else if(mode==='gold'){
   const t=viewInfo().targets[[2,4,3,5,2][seq%5]]
   const radius=[2,8,14,3,7][seq%5]+jitter(.7)
   carry=r1(t.y+jitter(1));offline=r1(t.x+radius)
   const r=Math.hypot(carry-t.y,offline-t.x)
   points=r<=5?5:r<=11?2:0
   hit=points>0;headline=points===5?'Bullseye!':points?'Gold ring!':'Outside gold'
 }else if(mode==='ladder'){
   const goal=ladderGoal(p)
   carry=r1(goal+[13,8,-11,5,17,-6][seq%6]+jitter(4));offline=r1(jitter(14))
   hit=carry>=goal;points=hit?1:0;headline=hit?'Goal cleared!':'Short of goal'
 }else{
   const gap=[2,7,-5,14,1.1][seq%5]+jitter(.8)
   carry=r1(150-gap);offline=r1(jitter(9))
   water=carry>150;points=water?0:carry>=147?5:carry>=140?2:0
   hit=points>0;headline=water?'Splash!':hit?'Safe zone!':'Too short!'
 }
 if(isChallenge(mode)){score=best+points;summary='+'+points+(points===1?' pt':' pts')}
 const shot={source:'test',game:mode,playerId:p.id,name:p.name,color:p.color,face:p.face,number:seq+1,measure:distanceType(),score,summary,headline,points,hit,water,carry,offline,...profileFor(carry,offline)}
 return mode==='course'?courseOutcome(p,shot):shot
}
function ladderGoal(p){return Math.min(250,150+(tables.ladder?.[p.id]||0)*25)}
function extraTurn(p){
 if(mode==='blocks')return 'Star pads · '+dist(100)
 if(mode==='pins')return 'Lane · '+dist(60)+' – '+dist(120)
 if(mode==='practice')return 'Open range   ·   '+spent(p)+(spent(p)===1?' shot':' shots')
 if(mode==='course'){
   const at=position(p)
   return 'Hole '+at.hole+' / 3   ·   '+at.name+'   ·   '+dist(at.remaining)
 }
 if(mode==='ladder')return 'Carry goal   ·   '+dist(ladderGoal(p))
 if(mode==='zone')return 'Scoring zone   ·   '+dist(140)+' – '+dist(150)
 if(mode==='gold')return 'Gold +2   ·   Center +5'
}
function rowDetail(p,n){
 if(mode==='practice')return spent(p)+(spent(p)===1?' shot':' shots')
 if(mode==='course'){
   const at=position(p)
   return at.onGreen?'On green':dist(at.remaining)+' left'
 }
 return shotsLabel(n)
}
function openPlayTurn(p){
 return `<div class="turnMeter openMeter">${mode==='course'?'Stroke '+(position(p).swings+1):'Shot '+(spent(p)+1)}</div>`
}
function openPlayResults(){
 const course=mode==='course',done=!activeId
 const players=[...people]
 if(course&&done)players.sort((a,b)=>spent(a)-spent(b))
 const winner=done?players.filter(p=>spent(p)===spent(players[0])):[]
 const lead=done?leaderNames(winner):games[mode].name
 const label=done?winner.length>2?'FIRST PLACE':winner.length>1?'TIED FOR FIRST':'WINNER':course?'COURSE PROGRESS':'RANGE SESSION'
 const count=(p,i)=>(historyByGame.course||[]).filter(s=>s.hole===i+1&&s.playerId===p.id).length||'–'
 pop('standings',course?'Scorecard':'Practice summary',`<div class="victory"><div class="champFaces">${winner.length?winner.map(avatar).join(''):avatar(current())}</div><div><small>${testing()?'TEST · ':''}${label}</small><h3>${esc(lead)}</h3></div>${trophyArt()}</div>
  <div class="holeTable ${course?'':'practiceTable'}"><div><strong>Player</strong>${course?'<b>1</b><b>2</b><b>3</b><b>Total</b>':'<b>Shots</b><b>Avg. carry</b><b>Best carry</b>'}</div>
  ${players.map(p=>{
    const all=(historyByGame.practice||[]).filter(s=>s.playerId===p.id&&s.carry!=null)
    return `<div style="--tone:${colors[p.color]}"><strong>${avatar(p)}${esc(p.name)}</strong>
    ${course?[0,1,2].map(i=>'<b>'+count(p,i)+'</b>').join('')+'<b>'+spent(p)+'</b>':'<b>'+spent(p)+'</b><b>'+yards(tables.practice?.[p.id])+'</b><b>'+(all.length?yards(Math.max(...all.map(s=>s.carry))):'—')+'</b>'}</div>`
  }).join('')}</div>
  <div class="row">${btn('exit',exitLabel(),'secondary')}${lastResult()?btn('stats','Stats','secondary'):''}${done?btn('again','Play again','primary'):btn('back','Continue','primary')}</div>`,'resultsBoard')
}
