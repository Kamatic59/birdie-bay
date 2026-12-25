// Each game has a single allowance. Only shots already used vary by player.
const used={},validLimit=n=>Number.isInteger(n)&&n>=1&&n<=99
function limit(_player,k=mode){
 const n=prefs.limits?.[k]
 return validLimit(n)?n:isChallenge(k)?5:10
}
const spent=(p,k=mode)=>used[k]?.[p.id]||0
const left=p=>mode==='practice'?1:mode==='course'?(position(p).onGreen?0:1):Math.max(0,limit(p)-spent(p))
const turnSizes=[1,2,3,5]
function completeTurns(n,size){return validLimit(n)&&turnSizes.includes(size)&&n%size===0}
function batch(k=mode){
 if(openPlay(k))return 1
 const n=limit(null,k),saved=prefs.batch?.[k]
 if(completeTurns(n,saved))return saved
 // Preserve the allowance in profiles saved before complete turns were required.
 return n%2===0?2:n%3===0?3:n>5&&n%5===0?5:1
}
function nearbyTotals(n,size){
 const lower=Math.floor(n/size)*size
 return [lower,lower+size].filter(validLimit)
}
function roundPlan(n,size){
 return (n/size)+(n===size?' turn':' turns')+' × '+size+(size===1?' shot':' shots')+' per player'
}
function progressFor(p,remaining=left(p)){
 const n=limit(p),size=batch(),sent=n-remaining
 return {turnsPerPlayer:n/size,turnNumber:1+Math.floor(sent/size),shotInTurn:1+sent%size}
}
const distanceType=(k=mode)=>k==='course'||(k!=='edge'&&!isArcade(k)&&prefs.measure?.[k]==='total')?'total':'carry'
const hasRound=k=>people.some(p=>spent(p,k)>0||tables[k]?.[p.id]!=null)
function nextPlayer(){
 if(mode==='practice')return null
 const i=people.findIndex(p=>p.id===activeId)
 if(i<0)return null
 for(let j=1;j<people.length;j++){
   const p=people[(i+j)%people.length]
   if(left(p))return p
 }
 return null
}
function refreshActive(id){
 activeId=people.find(p=>p.id===id&&left(p))?.id??people.find(p=>left(p))?.id??null
 actions[mode]=activeId
}
function resetBoard(k){
 testBoards.delete(k)
 historyByGame[k]=[]
 tables[k]={}
 used[k]={}
 actions[k]=null
}
function shotCounter(n){
 return `<div class="stepper">
  ${btn('less-all',icon('minus'),'','Fewer shots for everyone')}
  <input type="number" inputmode="numeric" id="shots-all" data-shots="all" value="${n}" min="1" max="99" step="1" aria-label="Shots per player" aria-describedby="plan" required>
  ${btn('more-all',icon('plus'),'','More shots for everyone')}
 </div>`
}
function syncCounter(){
 const input=$('#shots-all'),n=input.valueAsNumber,size=setup.batch
 const ok=completeTurns(n,size),plan=$('#plan')
 input.setAttribute('aria-invalid',String(!ok))
 dialog.querySelector('[data-act="accept"]').disabled=!ok
 plan.classList.toggle('invalid',!ok)
 if(ok){
   const total=n*people.length
   plan.innerHTML='<strong>'+roundPlan(n,size)+'</strong><span>'+total+(total===1?' shot':' shots')+' in the match</span>'
 }else if(!validLimit(n)){
   plan.textContent='Enter a whole number from 1 to 99.'
 }else{
   plan.innerHTML='<span>For turns of '+size+', choose a multiple of '+size+'.</span>'+nearbyTotals(n,size).map(v=>btn('preset-'+v,'Use '+v+' shots')).join('')
 }
 for(const toggle of dialog.querySelectorAll('.quickSet button'))toggle.setAttribute('aria-pressed',String(toggle.dataset.act==='preset-'+n))
 $('[data-act="less-all"]').disabled=n<=1
 $('[data-act="more-all"]').disabled=n>=99
}
function setLimit(n){
 if($('#plan').contains(document.activeElement))$('#shots-all').focus()
 $('#shots-all').value=n
 syncCounter()
}
function stepLimit(by){
 const n=$('#shots-all').valueAsNumber
 const base=Number.isFinite(n)?n:limit(null,setup.mode)
 setLimit(Math.max(1,Math.min(99,Math.round(base)+by)))
}
function startSetup(k){
 if(k==='course'){teeOff();return}
 setup={mode:k,values:people.map(p=>p[k]),batch:batch(k),measure:distanceType(k)}
 const g=games[k],choices=k==='targets'?g.options:['75','100','150','200'].map(v=>[v,dist(+v)])
 const quick=isChallenge(k)?5:10
 pop('setup',g.name,`<div class="shotDefault"><div><h3>Shots per player</h3></div>
   <div class="quickSet">${btn('preset-'+quick,'Quick · '+quick)+btn('preset-'+(2*quick),'Full · '+(2*quick))}</div>
   ${shotCounter(limit(null,k))}</div>
   <div class="roundOptions"><label>Shots per turn</label>${parts(turnSizes.map(n=>[n,String(n)]),setup.batch,'batch-','Shots per turn')}
   ${isArcade(k)?'<span>Score by landing spot</span>':isChallenge(k)?'<span>Score by carry</span>':k==='edge'?'<span>Land before the edge.</span>':'<label>Distance</label>'+parts([['carry','Carry'],['total','Total']],setup.measure,'measure-','Distance used')}</div>
   <div id="plan" role="status" aria-live="polite" aria-atomic="true"></div>
   <div class="setList ${g.setting?'':'basic'}">
   <div class="setHead"><span>${people.length===1?'Player':'Players'}</span>${g.setting?'<span>'+g.setting+'</span>':''}</div>
   ${people.map((p,i)=>`<div class="setRow">
    <span class="setupPerson">${avatar(p)}<strong title="${esc(p.name)}">${esc(p.name)}</strong></span>
    ${g.setting?parts(choices,setup.values[i],'param-'+i+'-',p.name+' '+g.setting):''}
   </div>`).join('')}</div>
   <div class="row">${btn('back','Back','secondary')}
   ${btn('accept',(mode?'New round':'Enter range')+' '+icon('right'),'primary')}</div>`,'config')
 syncCounter()
}
function applySetup(){
 const k=setup.mode
 const el=$('#shots-all')
 if(!el.reportValidity()||!completeTurns(el.valueAsNumber,setup.batch))return
 resetBoard(k)
 prefs.limits={...prefs.limits,[k]:el.valueAsNumber}
 prefs.batch={...prefs.batch,[k]:setup.batch}
 prefs.measure={...prefs.measure,[k]:setup.measure}
 people.forEach((p,i)=>{
   if(games[k].setting)p[k]=setup.values[i]
 })
 save()
 if(world){world.destroy();world=null}
 enter(k)
}
function shotsLabel(n){return n===0?'Finished':n+(n===1?' shot left':' shots left')}
// The offline preview illustrates progress without modifying actual shot counts.
function displayLeft(p,i){
 if(!preview)return left(p)
 const size=batch(),mid=Math.max(1,Math.floor(people.length/2)),pass=Math.floor(limit(p)*.45/size)
 const played=pass*size+(i<mid?size:i===mid?Math.floor(size/2):0)
 return Math.max(1,limit(p)-Math.max(1,played))
}
function scoreHeading(){
 if(mode==='practice')return 'Avg · '+prefs.unit
 if(mode==='course')return 'Strokes'
 if(isChallenge(mode)||isArcade(mode))return 'Pts'
 return mode==='targets'?'Pts':(mode==='edge'?'To edge':distanceType()==='carry'?'Carry':'Total')+' · '+prefs.unit
}
function standings(){
 const rows=people.map((p,i)=>{
   const n=displayLeft(p,i)
   const value=preview?(limit(p)===n?null:examples[mode][i]):tables[mode]?.[p.id]
   const score=scoreText(value)
   return {p,i,n,score,value,rank:0}
 })
 rows.sort((a,b)=>a.value==null?(b.value==null?0:1):b.value==null?-1:(a.value-b.value)*(mode==='edge'?1:-1))
 // Only expand precision when two distinct results would read as a tie.
 if(mode==='edge'||mode==='drive'){
   const conflict=()=>rows.some((r,i)=>i&&r.value!=null&&rows[i-1].value!==r.value&&rows[i-1].score===r.score)
   for(let digits=2;digits<=4&&conflict();digits++){
     for(const row of rows)row.score=scoreText(row.value,digits)
   }
 }
 rows.forEach((row,j)=>{
   if(row.value!=null&&!openPlay())row.rank=j&&rows[j-1].value===row.value?rows[j-1].rank:j+1
 })
 return rows
}
function medal(rank){
 return `<span class="medal m${rank}">${rank||'–'}</span>`
}
function leaderNames(players){
 const names=players.map(p=>p.name).join(' & ')
 return players.length>2||names.length>24?players.length+' players tied':names
}
function showStandings(){
 if(panel==='exit')return
 if(openPlay()){openPlayResults();return}
 const rows=standings(),leaders=rows.filter(r=>r.rank===1)
 const top=leaders.length>1?leaders.length>2?'First place':'Tied for first':leaders.length?(activeId?'In the lead':'Winner'):activeId?'Ready to play':'Round complete'
 const featured=leaders.length?leaders:activeId?[rows.find(q=>q.p.id===activeId)]:[]
 pop('standings',activeId?'Leaderboard':'Final standings',`<div class="victory">
  <span class="confetti" aria-hidden="true">${Array.from({length:32},(_,i)=>`<i style="left:${(i*71+3)%99}%;top:${(i*37)%97}%;--t:${i*35}deg;--delay:-${(i*33)%25/10}s"></i>`).join('')}</span>
  <div class="champFaces">${featured.map(q=>avatar(q.p)).join('')}</div>
  <div><small>${preview?'SAMPLE SCORES · ':testing()?'TEST ROUND · ':''}${top.toUpperCase()}</small>
  <h3>${featured.length?esc(leaderNames(featured.map(q=>q.p))):'No qualifying score'}</h3></div>${trophyArt()}</div>
  <div class="rankList"><div class="rankHead"><span>Player</span><span>Shots used</span><span>${scoreHeading()}</span></div>
  ${rows.map(q=>`<div class="placeRow" style="--tone:${colors[q.p.color]}">
  <div>${medal(q.rank)}${avatar(q.p)}<strong title="${esc(q.p.name)}">${esc(q.p.name)}</strong></div>
  <span>${limit(q.p)-q.n} / ${limit(q.p)}</span><b>${q.score}</b></div>`).join('')}</div>
  <div class="row">${btn('exit',exitLabel(),'secondary')}${lastResult()?btn('stats','Stats','secondary'):''}${activeId?btn('back','Back to range','primary'):btn('again','Play again','primary')}</div>`,'resultsBoard')
}
function trophyArt(){
 return `<svg class="prize" viewBox="0 0 140 110" aria-hidden="true">
 <defs><linearGradient id="metal"><stop stop-color="#ff9a08"/><stop offset=".22" stop-color="#fff49a"/><stop offset=".44" stop-color="#ffd532"/><stop offset=".8" stop-color="#ff9314"/><stop offset="1" stop-color="#fff88c"/></linearGradient></defs>
 <g stroke="#fec529" fill="none" stroke-width="6" stroke-linecap="round">
 <path d="M45 21H21Q19 53 56 53M95 21H119Q121 53 84 53M58 90Q28 94 11 61M82 90Q112 94 129 61" stroke-width="4"/>
 <path d="M20 74l1-12m9 21 1-10m11 14 3-7m75-6-1-12m-9 21-1-10m-11 14-3-7M17 71l-11-4m20 15-11-2m26 9-12 2m94-20 11-4m-20 15 11-2m-26 9 12 2" stroke-width="3"/>
 </g>
 <g fill="url(#metal)" stroke="#dd7705" stroke-width="2" stroke-linejoin="round">
 <path d="M63 60Q67 83 52 85V90H88V85Q73 83 77 60Z"/>
 <path d="M37 16H103Q103 65 70 68 37 65 37 16Z"/>
 <rect x="33" y="10" width="74" height="9" rx="4"/>
 <path d="M70 24 75 34 87 36 78 44 81 56 70 50 59 56 62 44 53 36 65 34Z" fill="#fff7ad"/>
 <path d="M48 88H92L97 101H43Z" fill="#103264" stroke="#0e214e"/>
 <rect x="57" y="91" width="26" height="7" rx="2"/>
 </g><path d="M44 24Q45 41 51 46" fill="none" stroke="#fffed1" stroke-width="4" stroke-linecap="round"/>
 <path fill="white" d="M21 0 24 8 32 11 24 14 21 22 18 14 10 11 18 8ZM115 1 117 6 123 8 117 10 115 15 113 10 107 8 113 6Z"/></svg>`
}
function rules(){
 if(openPlay()||isChallenge(mode)||isArcade(mode)){
   pop('help',games[mode].name,`<p>${modeRule(mode)}</p>
   <div class="note"><h3>${mode==='course'?'Tee to green':mode==='practice'?'Shot history':'Taking turns'}</h3>
   <p>${mode==='course'?holes.map((h,i)=>'Hole '+(i+1)+' · '+h.name+' · '+dist(h.length)).join('<br>'):mode==='practice'?'Select Stats after a shot to compare your ball flights. Change players on the left.':roundPlan(limit(),batch())+(mode==='gold'?'.':'. Highest score wins.')}</p></div>
   ${btn('back','Got it '+icon('check'),'primary')}`)
   return
 }
 const g=games[mode],player=current()
 const base=mode==='drive'?'Your longest '+(distanceType()==='total'?'total distance, including roll,':'carry, measured to the first landing,')+' wins.':g.rule
 const ringGrid=mode==='targets'?`<table class="pointsTable" aria-label="Points by target and ring">
 <thead><tr><th scope="col">Target</th><th scope="col">Outer</th><th scope="col">Gold ×2</th><th scope="col">Center ×3</th></tr></thead>
 <tbody>${[10,20,30,40].map(n=>`<tr><th scope="row"><i style="--ring:${n%20?'#0855c9':'#009eae'}"></i>${n}</th><td>${n}</td><td>${2*n}</td><td>${3*n}</td></tr>`).join('')}</tbody></table>`:''
 const extra=mode==='targets'?(distanceType()==='total'?'Total scores where the ball stops.':'Carry scores where the ball lands.')+' Select a target to zoom in.':mode==='edge'?esc(player.name)+' plays to '+dist(+player.edge)+'.':'The overhead view shows the full fairway.'
 pop('help',g.name+' rules',`<p>${mode==='targets'?'The outer ring scores the number on the target.':base} ${extra}</p>${ringGrid}<div class="note"><h3>Turn order</h3>
 <p>${roundPlan(limit(),batch())}. Turns follow the player list. Select a name to switch players.</p></div>
 ${btn('back','Got it '+icon('check'),'primary')}`,'rules')
}
function turnMeter(p){
 if(openPlay())return openPlayTurn(p)
 const count=batch(),sent=progressFor(p,displayLeft(p,people.indexOf(p))).shotInTurn-1
 return `<div class="turnMeter"><span>Shot ${sent+1} of ${count}</span><div>${Array.from({length:count},(_,j)=>`<i class="${j<sent?'spent':j===sent?'ready':''}"></i>`).join('')}</div></div>`
}
