// Public integration seam. This file intentionally starts with NO device connected.
// Connect your authorized local receiver here on the simulator computer.
const validScore=n=>Number.isFinite(n)&&n>=0&&(mode==='targets'||mode==='course'||isArcade(mode)||isChallenge(mode)?Number.isInteger(n)&&n<=99999:n<=650)
function showResults(){
 preview=false
 if(mode){renderRoster();showTurn()}
}
// The single point where an accepted attempt spends an allowance.
function applyResult(s){
 const p=current(),key=mode
 if(mode==='course'&&s.source==='tracker')courseOutcome(p,s)
 if(s.score!==null)tables[key][p.id]=s.score
 used[key][p.id]=spent(p)+1
 ;(historyByGame[key]??=[]).push(s)
 preview=false
 const next=(!left(p)||spent(p)%batch()===0)?nextPlayer():null
 if(next)selectPlayer(next)
 else{
   refreshActive(p.id)
   if(key==='course'&&activeId){renderRoster();renderTurn()}
   else showResults()
   signal()
 }
 if(mode!==key)return
 if(s.source==='tracker')$('#shotNote').textContent=s.caption||''
 if(!activeId)showStandings()
}
window.BirdieBay=Object.freeze({
 session(){
   const mapping=f=>mode?Object.fromEntries(people.map(p=>[p.id,f(p)])):{}
   const turn=mode&&!openPlay()&&activeId?progressFor(current()):{turnsPerPlayer:mode&&!openPlay()?limit()/batch():null,turnNumber:null,shotInTurn:null}
   return structuredClone({...turn,mode,players:people,activeId:mode?activeId:null,nextId:mode?nextPlayer()?.id??null:null,unit:prefs.unit,connected,
     shotLimits:mapping(p=>openPlay()?null:limit(p)),shotsLeft:mapping(p=>openPlay()?null:left(p)),shotsPerTurn:mode?batch():null,distanceType:mode?distanceType():null,
     page,busy:inFlight,testMode:testing(),lastShot:lastResult(),
     course:mode?viewInfo():null,scores:mode?tables[mode]:{},menuOpen:dialog.open})
 },
 connected(value){
   if(connected===(value===true))return
   connected=value===true
   if(connected)clearExamples()
   document.body.classList.toggle('online',connected)
   showResults()
 },
 setPlayer(id){
   if(!mode||inFlight||dialog.open||!people.some(p=>p.id===id&&left(p)))return false
   selectPlayer(people.find(p=>p.id===id));return true
 },
 // Update any subset of the active game's scoreboard with authoritative totals.
 setScores({game,values}={}){
   if(!mode||game!==mode||!values||typeof values!=='object'||Array.isArray(values))return false
   const entries=Object.entries(values)
   if(!entries.length||!entries.every(([id,n])=>people.some(p=>p.id===id)&&validScore(n)))return false
   if(inFlight&&!inFlightTest)return false
   if(testing()||inFlight)clearExamples()
   Object.assign(tables[mode],values)
   showResults()
   if(panel==='standings')showStandings()
   signal()
   return true
 },
 // Display only. Supply the new total or best distance from your external game logic.
 // Geometry uses yards regardless of display unit. Offline is positive right.
 present({game,playerId,carry,offline,apex,score,caption,total,ballSpeed,clubSpeed,launch,sideAngle,backspin,sidespin,descent,duration}={}){
   if(testing()||inFlight)return false
   if(!mode||game!==mode||dialog.open||!activeId||activeId!==playerId||!left(current()))return false
   if(isArcade(mode))score=null
   if(score!==null&&!validScore(score))return false
   if(carry!=null&&(!Number.isFinite(carry)||carry<0||carry>650))return false
   if(offline!=null&&(!Number.isFinite(offline)||Math.abs(offline)>400))return false
   if(apex!=null&&(!Number.isFinite(apex)||apex<0||apex>220))return false
   if([total,ballSpeed,clubSpeed,launch,sideAngle,backspin,sidespin,descent,duration].some(n=>n!=null&&!Number.isFinite(n)))return false
   if(total!=null&&(total<0||total>650))return false
   if(ballSpeed!=null&&(ballSpeed<0||ballSpeed>250)||launch!=null&&(launch<0||launch>90)||
      sideAngle!=null&&Math.abs(sideAngle)>90||descent!=null&&(descent<0||descent>90)||
      duration!=null&&(duration<0||duration>30)||[backspin,sidespin].some(n=>Math.abs(n??0)>18000))return false
   const p=current()
   const points=mode==='targets'||isChallenge(mode)
   const summary=score==null?'Miss':points?score+(score===1?' pt total':' pts total'):yards(score)
   const s={source:'tracker',game,playerId,score,carry,offline,apex,total,ballSpeed,clubSpeed,launch,sideAngle,backspin,sidespin,descent,duration,summary,caption:String(caption||'').slice(0,80),name:p.name,face:p.face,color:p.color,number:spent(p)+1}
   fillLaunch(s)
   if((mode==='course'||isArcade(mode))&&(s.carry==null||s.offline==null))return false
   if(isArcade(mode))arcadeResult(p,s)
   s.roll=s.total!=null&&s.carry!=null?r1(s.total-s.carry):null
   s.water=(mode==='edge'||mode==='zone')&&s.carry>viewInfo().edge
   if(s.carry!=null&&s.offline!=null&&!prefs.reduce)playAttempt(s)
   else{
     if(s.carry!=null&&s.offline!=null)world.point(s,colors[p.color])
     else world.point(null)
     applyResult(s)
   }
   return true
 },
 clearScores(){
   if(!mode)return false
   cancelFlight()
   if(dialog.open&&['standings','stats'].includes(panel))dismiss()
   resetBoard(mode);refreshActive(people[0].id);preview=false;renderRoster();renderTurn();signal()
   return true
 }
})
hub()
