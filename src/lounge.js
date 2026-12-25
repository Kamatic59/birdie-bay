// Birdie Bay • desktop lounge and range UI. Device integration belongs in adapter.js.
const games={
 targets:{name:'Target Golf',tag:'Aim for the rings!',kind:'Accuracy',rule:'Land inside a target to score its base points. Gold doubles your points and a red bullseye triples them.',setting:'Tee position',options:[['short','Short'],['mid','Medium'],['full','Full']],intro:'Choose how far the targets sit from each player. Short brings them closest.'},
 drive:{name:'Long Drive',tag:'Go the distance!',kind:'Distance',rule:'Hit the ball as far as you can down the canyon. Choose carry or total distance. Your longest drive wins!'},
 edge:{name:'The Edge',tag:'Get close. Stay dry!',kind:'Precision',rule:'Land as close as possible to the striped edge without going over. Your closest safe landing wins!',setting:'Edge distance',intro:'Choose the distance to the edge for each player. A shot past the line lands in the lake.'}
}
const colors=['#ff5648','#208af5','#19bc7a','#9655ef','#ffac12','#f44897','#06b8cf','#415577']
const hues=['Coral','Blue','Green','Violet','Gold','Pink','Aqua','Slate']
const keys=Object.keys(games),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const defaultPlayer=i=>({id:'p'+i,name:'Player '+(i+1),face:i,color:i,targets:'full',edge:'150'})
let people=[defaultPlayer(0)],prefs={unit:'yd',reduce:matchMedia('(prefers-reduced-motion:reduce)').matches}
let page='home',mode=null,expanded=null,panel='',edit=null,setup=null,activeId=null,world=null,timer,returnFocus,sessionOnly=false,connected=false
let tables={},actions={},preview=false
const storageKey='birdie-bay.lounge.v1'
const validProfile=p=>typeof p.id==='string'&&/^[\w-]+$/.test(p.id)&&typeof p.name==='string'&&p.name.length<=16&&faces[p.face]&&colors[p.color]&&['short','mid','full'].includes(p.targets)&&['75','100','150','200'].includes(p.edge)
try{
 const s=JSON.parse(localStorage.getItem(storageKey)||'{}')
 if(s.players?.length>0&&s.players.length<=6&&s.players.every(validProfile)&&['id','face','color'].every(k=>new Set(s.players.map(p=>p[k])).size===s.players.length))people=s.players
 if(s.prefs&&['yd','m'].includes(s.prefs.unit))prefs=s.prefs
}catch{sessionOnly=true}
// Preserve a previous group's counts only when everyone had the same allowance.
for(const [k,n] of Object.entries(people[0].limits||{})){
 if(!validLimit(prefs.limits?.[k])&&validLimit(n)&&people.every(p=>p.limits?.[k]===n))prefs.limits={...prefs.limits,[k]:n}
}
for(const p of people)delete p.limits
function save(){
 try{localStorage.setItem(storageKey,JSON.stringify({players:people,prefs}))}catch{sessionOnly=true;notify('Roster kept for this session only.')}
}
function sync(){document.documentElement.classList.toggle('reduced',prefs.reduce)}
sync()
Object.assign(iconPaths,{
 pen:'<path d="m4 15 12-12q1-1 2 0l3 3q1 1 0 2L9 20l-6 1zM14 5l5 5"/>',
 camera:'<rect x="2" y="6" width="20" height="15" rx="4"/><path d="M8 6l2-3h4l2 3"/><circle cx="12" cy="13.5" r="3.6"/>',
 exit:'<path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5M8 12h13m-5-5 5 5-5 5"/>',
 eye:'<path d="M2 12Q12-3 22 12 12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>',
 radio:'<circle cx="12" cy="12" r="2.1" fill="currentColor"/><path d="M7 7a7 7 0 0 0 0 10m10 0a7 7 0 0 0 0-10M4 4a11 11 0 0 0 0 16m16 0a11 11 0 0 0 0-16"/>',
 up:'<path d="m6 15 6-6 6 6"/>'
})
const dist=n=>(prefs.unit==='yd'?Math.round(n):Math.round(n*.9144))+' '+prefs.unit
const current=()=>people.find(p=>p.id===activeId)||people[0]
const avatar=p=>`<span class="face" style="--tone:${colors[p.color]}" title="${hues[p.color]} ${faces[p.face].name}">${faces[p.face].svg}</span>`
const full=()=>document.fullscreenEnabled?btn('fullscreen',icon(document.fullscreenElement?'shrink':'expand'),'round',document.fullscreenElement?'Exit full screen':'Full screen'):''
const tools=()=>`<div class="tools">${soundBtn()}${btn('help',icon('help'),'round','How to play')}${btn('settings',icon('gear'),'round','Settings')}${full()}</div>`
function pop(id,title,html,cls='',focus=''){
 if(!dialog.open)returnFocus=document.activeElement
 panel=id;dialog.className=cls
 dialog.innerHTML=`<div class="sheet"><div class="sheet-top"><h2 id="modal-title">${title}</h2>${id==='exit'?'':btn('back',icon('x'),'round subtle','Close')}</div>${html}</div>`
 if(id==='exit'){
   dialog.setAttribute('role','alertdialog')
   dialog.setAttribute('aria-describedby','exitMessage')
 }
 if(!dialog.open)dialog.showModal()
 const el=(focus&&dialog.querySelector(focus))||dialog.querySelector('.primary')||dialog.querySelector('button')
 focusEl(el);dialog.scrollTop=0
 if(el.matches(':focus-visible'))el.scrollIntoView({block:'nearest'})
}
function dismiss(){
 panel='';dialog.close()
 dialog.replaceChildren()
 dialog.removeAttribute('role');dialog.removeAttribute('aria-describedby')
 if(returnFocus?.isConnected)focusEl(returnFocus)
}
// Sample scores are view-only. They never enter a real scoreboard or session payload.
const examples={targets:[130,80,210,90,160,50],drive:[212,148,268,175,225,183],edge:[6.4,4.2,12.7,1.8,7.2,2.5]}
const canPreview=()=>keys.includes(mode)&&limit()>1&&!connected&&!keys.some(hasRound)
function scoreText(value,digits=1){
 if(mode==='course'||isChallenge(mode)||isArcade(mode))return String(value??0)
 if(value==null)return mode==='targets'?'0':'—'
 if(mode==='targets')return String(value)
 return (prefs.unit==='yd'?value:value*.9144).toFixed(digits)
}
function renderRoster(){
 const playing=page==='range'
 const host=$('#players')
 const heading=scoreHeading()
 const board=playing?standings():[]
 host.innerHTML=`${playing?btn('standings',icon('cup')+'<span>'+(mode==='course'?'Scorecard':mode==='practice'?'Players':'Leaderboard')+'</span><b>'+heading+'</b>'+icon('ahead'),'boardHead','View full standings'):'<div class="rosterHead">'+icon('players')+'<h2>Players</h2><b>'+people.length+' / 6</b></div>'}
 <div class="team">${people.map((p,i)=>{
   const up=playing&&p.id===activeId
   const {rank,score,n}=board.find(q=>q.p===p)||{}
   const info=playing?`<small class="remaining">${rowDetail(p,n)}</small>`:''
   const label=playing?p.name+(up?', up now':'')+', '+heading+' '+score+', '+rowDetail(p,n)+(rank?', rank '+rank:''):'Edit '+p.name
   return `<div class="member ${up?'up':''} ${n===0?'finished':''}" style="--tone:${colors[p.color]};--left:${playing?100*n/limit(p):0}%">
     ${btn((playing?'active-':'edit-')+i,`${playing?medal(rank):''}${avatar(p)}<span class="memberName"><strong>${esc(p.name)}</strong>${info}</span>${playing?'<span class="score'+(score.length>4?' long':'')+'">'+esc(score)+'</span><span class="shotRail"></span>':''}`,'pickMember',label,(up?'aria-current="true"':'')+(playing&&!n?' disabled':''))}
     ${playing?'':btn('edit-'+i,icon('pen'),'editBtn','Edit '+p.name+' profile')}
    </div>`
 }).join('')}</div>
 ${!playing&&people.length<6?btn('add',icon('plus')+'Add player','addPerson'):''}
 ${playing&&canPreview()?btn('preview',icon('eye')+(preview?'Hide sample scores':'Preview scores'),'previewSwitch','','aria-pressed="'+preview+'"'):''}`
}
function home(restore=false){
 cancelFlight()
 if(dialog.open)dismiss()
 if(world)world.destroy()
 world=null;mode=null;page='home'
 const heading=section==='games'?'Game Select':menuName()
 app.innerHTML=`<div class="home screen gameShelf">
   <header class="top">${btn('hubHome',icon('left')+'Main menu','pill mainMenu')}
   <h1 id="shelfTitle"><i></i>${heading}<i></i></h1>${tools()}</header>
   <div class="lobby"><aside id="players" aria-label="Player roster"></aside><section id="library" aria-labelledby="shelfTitle"></section></div>
   ${section==='games'?btn('jumpGames','Arcade games ↓','jumpGames','','aria-controls="library"'):''}
 </div>`
 const jump=$('.jumpGames')
 if(jump){
   const list=$('#library')
   list.onscroll=()=>{
     const bottom=list.scrollTop+list.clientHeight>=list.scrollHeight-6
     jump.textContent=bottom?'Golf games ↑':'Arcade games ↓'
     jump.dataset.top=String(bottom)
   }
 }
 renderRoster();library(restore?expanded:null)
 sceneIn()
 signal()
}
// All type, marks and controls remain independent of the scenic illustrations.
function sportMark(k){
 const flag='<path fill-rule="evenodd" d="M9 28 13 2h2l15 5-15.7 5.4L12 28q13 .4 12 4c-1 6-26 5-24 0 .6-2.1 4-3.5 9-4Zm-3 3q-3 2 4.3 2t4.2-2l-3-.5-.2 1.4H8.5l.2-1.4Z"/>'
 const marks={
  blocks:'<path d="M7 6h8v6h8V2h10v10h8V6h8v30H33V25h-9v11H7Z"/><path d="m94 1 6 13 15 1-11 10 3 14-13-8-13 8 3-14-11-10 15-1Z"/><path d="m57 12 9 8-9 8" fill="none" stroke="currentColor" stroke-width="4"/>',
  pins:'<circle cx="28" cy="22" r="16"/><path d="M48 31Q70 33 87 11" fill="none" stroke="currentColor" stroke-width="4" stroke-dasharray="4 5"/>'+[91,107,123].map((x,i)=>'<path transform="translate('+x+' '+(i===1?5:0)+')" d="M-4 2q4-4 8 0v5h-8ZM-4 10h8c-1 6 9 11 1 23H-5C-13 21-3 16-4 10Z"/>').join(''),
  targets:`<g transform="translate(1 0) skewX(-10)">
   <path d="M45 20a18 18 0 1 1-36 0 18 18 0 1 1 36 0ZM37 20a10 10 0 1 1-20 0 10 10 0 1 1 20 0Z" fill="none" stroke="currentColor" stroke-width="4.5"/>
   <circle cx="27" cy="20" r="4"/>
  </g><path d="M52 32Q79 1 96 17" stroke="currentColor" stroke-width="3.3" stroke-dasharray="4 5" fill="none"/><g transform="translate(102 0)">${flag}</g>`,
  drive:`<path d="M8 10 63 7l-5 5ZM19 15l38 2v2ZM0 22l56-2 1 4ZM12 30l47-4 3 7Z"/>
   <path fill-rule="evenodd" d="M93 20a16 16 0 1 1-32 0 16 16 0 1 1 32 0ZM66 15a1 1 0 1 0 2 0 1 1 0 1 0-2 0ZM74 18a1.4 1.4 0 1 0 2.8 0 1.4 1.4 0 1 0-2.8 0ZM82 11a1 1 0 1 0 2 0 1 1 0 1 0-2 0ZM85 24a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0ZM68 26a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0ZM78 28a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0ZM73 32a1 1 0 1 0 2 0 1 1 0 1 0-2 0ZM80 20a1 1 0 1 0 2 0 1 1 0 1 0-2 0Z"/><g transform="translate(104 0)">${flag}</g>`,
  edge:`<g transform="skewX(-14)" fill="none" stroke="currentColor" stroke-width="3.7">
    ${[14,22,30].map(y=>`<path d="M10 ${y}q7-4 14 0t14 0t14 0t14 0"/>`).join('')}
   </g><g transform="translate(74 0)">${flag}</g><path d="M90 36q11-2 14-12t25-8l-6 3v17h-4V22l-7 14Z"/>`,
  gold:`<g transform="translate(5 0) skewX(-10)">
    <circle cx="23" cy="20" r="17.5" fill="none" stroke="currentColor" stroke-width="4"/>
    <path d="m23 7 3.7 8.4 9.2.9-7 6.3 2 9L23 27l-8 4.6 2-9-7-6.3 9.2-.9Z"/>
   </g><path d="M52 32Q79 1 96 17" stroke="currentColor" stroke-width="3.3" stroke-dasharray="4 5" fill="none"/><g transform="translate(102 0)">${flag}</g>`,
  ladder:`<g transform="translate(11 0) skewX(-15)">
    <path d="M2 36V26h17v10Zm22 0V18h17v18Zm22 0V10h17v26Zm22 0V2h17v34Z"/>
   </g><g transform="translate(102 0)">${flag}</g>`,
  zone:`<g transform="translate(10 0) skewX(-15)">
    <path d="M2 33V7h13v4H7v18h8v4Zm70 0V7H59v4h8v18h-8v4Z"/>
    <path d="m24 19 9 9L51 10" stroke="currentColor" stroke-width="6" fill="none"/>
   </g><g transform="translate(94 0)">${flag}</g>`,
  course:`<g transform="translate(1 0)">${flag}</g><g transform="translate(50 0)">${flag}</g><g transform="translate(100 0)">${flag}</g>
   <path d="M27 29Q39 13 49 26M77 29Q89 13 99 26" stroke="currentColor" stroke-width="3.3" stroke-dasharray="4 4" fill="none"/>`
 }
 return `<svg class="sportMark" viewBox="0 0 136 40" fill="currentColor" aria-hidden="true">${marks[k]}</svg>`
}
function illustratedGame(k,open){
 const g=games[k]
 const zoneDistance=n=>prefs.unit==='yd'?dist(n):yards(n)
 const summary={
   blocks:`Hit the star pads at ${dist(100)}.<br>Score 10 per block and 30 for gold.<br>Each shot gets a fresh fort.`,
   pins:`Land on the lane at ${dist(60)} – ${dist(120)}.<br>Score 10 per pin and 50 extra<br>for a strike.`,
   targets:'Land on a target to score.<br>Hit the center for triple points.',
   drive:'Choose carry or total distance.<br>The longest drive wins.',
   edge:'Land as close to the edge as you can.<br>Go over and the shot won’t count.',
   gold:'Score 2 points for gold or 5 for red.<br>Highest score wins.',
   ladder:`Start with a ${dist(150)} carry goal.<br>Each hit earns 1 point and raises<br>the goal by ${dist(25)}, up to ${dist(250)}.`,
   zone:`Land short of the ${dist(150)} cliff.<br>Score 5 points within ${zoneDistance(3)}<br>or 2 within ${zoneDistance(10)}.`,
   course:`Reach all three greens in the fewest strokes.<br>One shot per turn. No putting.<br><span class="holeLengths">${holes.map(h=>dist(h.length)).join(' · ')}</span>`
 }
 const heading=`<span class="gameType">${sportMark(k)}<strong>${g.name}</strong>${open?'':'<span class="tagline">'+g.tag.replace('!','.')+'</span>'}</span>
   <svg class="gameFold" viewBox="0 0 32 21" aria-hidden="true"><path d="m3 4 13 13L29 4" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/></svg>`
 const start=`<span class="goMark">
   <svg class="speedBars" viewBox="0 0 28 20" aria-hidden="true"><path d="m7 2 21-1-2 4ZM1 10l24-2-2 4Zm-1 8 22-3-2 4Z"/></svg>
   Start <svg class="goArrows" viewBox="0 0 46 30" aria-hidden="true"><path d="M0 0h11l15 15-15 15H0l15-15Zm20 0h11l15 15-15 15H20l15-15Z"/></svg>
 </span>`
 return `<article class="poster landscape pic-${k}${open?' expanded':''}" id="card-${k}">
   ${btn('expand-'+k,heading,'banner','',`aria-expanded="${open}" aria-controls="info-${k}"`)}
   <section class="more" id="info-${k}" ${open?'':'hidden'}>
     <p>${summary[k]}</p>
     ${btn('start-'+k,start,'goGame','','aria-label="Start '+g.name+'"')}
   </section>
 </article>`
}
function library(scrollTo){
 const list=$('#library')
 const old=list.children.length?Object.fromEntries(Array.from(list.children,el=>[el.id,el.offsetTop])):null
 list.innerHTML=modeKeys().map(k=>illustratedGame(k,k===expanded)).join('')
 list.insertAdjacentHTML('beforeend',placeHolders())
 slideCards(old,expanded)
 if(!world)world=menuMotion(true)
 else world.mount()
 if(scrollTo){
   const card=$('#card-'+scrollTo)
   focusEl(card.querySelector('.banner'))
   card.scrollIntoView({block:'nearest',behavior:prefs.reduce?'instant':'smooth'})
 }
}
function playerEditor(i){
 const adding=i===people.length
 let p=people[i]
 if(adding){
   const firstFree=k=>colors.findIndex((_,v)=>people.every(q=>q[k]!==v))
   let n=1
   while(people.some(q=>q.name.toLowerCase()==='player '+n))n++
   p={...defaultPlayer(n-1),face:firstFree('face'),color:firstFree('color'),id:'p'+Date.now()}
 }
 edit={i,p:{...p},original:p,adding}
 showEditor(true)
}
function showEditor(auto=false,focus=''){
 const {p,i,adding}=edit
 const options=(arr,key,draw,name)=>arr.map((q,j)=>{
   const other=people.find((x,n)=>x[key]===j&&n!==i)
   return btn(key+'-'+j,draw(q,j),'option '+key+'Option',name(q,j)+(other?' · Used by '+other.name:''),`aria-pressed="${p[key]===j}" ${other?'disabled':''}`)
 }).join('')
 const arrows='<svg class="ico" viewBox="0 0 46 30" aria-hidden="true"><path fill="currentColor" stroke="none" d="M0 0h11l15 15-15 15H0l15-15Zm20 0h11l15 15-15 15H20l15-15Z"/></svg>'
 pop('editor',adding?'Add player':'Edit player',`<div class="golferCard">
   <div class="playerPortrait">${avatar(p)}</div>
   <div class="golferFields">
     <label for="person">Player name</label><div class="nameField"><input id="person" type="text" maxlength="16" autocomplete="off" spellcheck="false" aria-describedby="error" value="${esc(p.name)}"></div>
     <p id="error" role="alert"></p>
     <h3 id="hatTitle">Choose a hat</h3><div class="options hats" role="group" aria-labelledby="hatTitle">${options(faces,'face',q=>q.svg,q=>q.name)}</div>
     <h3 id="colorTitle">Choose a color</h3><div class="options swatches" role="group" aria-labelledby="colorTitle">${options(colors,'color',(q,j)=>`<span style="background:${q}">${p.color===j?icon('check'):''}</span>`,(_,j)=>hues[j])}</div>
   </div>
 </div>
 <div class="row">${!adding&&people.length>1?btn('remove','Remove','danger'):''}${btn('savePlayer',(adding?'Add player':'Save')+arrows,'primary')}</div>`,page==='hub'?'profile partyProfile':'profile',auto?'#person':focus)
 const input=$('#person')
 input.addEventListener('input',()=>{$('#error').textContent=''})
 if(auto)input.select()
 if(page==='hub'){
   // The picker already has a roster. In the main menu, show it alongside the card.
   const group=document.createElement('aside')
   group.id='players'
   dialog.prepend(group)
   renderRoster()
   group.querySelector('.rosterHead h2').textContent='Your group'
   if(adding){
     group.querySelector('.addPerson').remove()
     group.querySelector('.team').insertAdjacentHTML('beforeend',`<div class="member"><span class="pickMember">${avatar(p)}<span class="memberName"><strong></strong></span></span><span class="newPlayer">New</span></div>`)
   }
   const active=group.querySelectorAll('.member')[i]
   active.setAttribute('aria-current','true')
   if(!adding)active.querySelector('.face').outerHTML=avatar(p)
   const preview=active.querySelector('.memberName strong')
   const note=document.createElement('p')
   note.setAttribute('role','status')
   group.append(note)
   const updateGroup=()=>{
     preview.textContent=input.value.trim()||edit.original.name
     const dirty=input.value!==edit.original.name||p.face!==edit.original.face||p.color!==edit.original.color
     group.querySelectorAll('button').forEach(b=>b.disabled=dirty||active.contains(b))
     if(dirty!==group.classList.contains('pending')){
       group.classList.toggle('pending',dirty)
       note.textContent=dirty?'Save to switch players.':''
     }
   }
   input.addEventListener('input',updateGroup)
   updateGroup()
 }
}
function savePerson(){
 const p=edit.p
 p.name=p.name.trim()
 if(!p.name||people.some((q,i)=>i!==edit.i&&q.name.toLowerCase()===p.name.toLowerCase())){
   $('#error').textContent=p.name?'That name is taken. Choose another name.':'Enter a player name.'
   $('#person').focus();return
 }
 people[edit.i]=p;commitRoster(p.id)
}
function commitRoster(id){
 save();dismiss()
 if(page==='hub'){renderParty();groupModal();signal();return}
 renderRoster()
 focusEl(document.querySelectorAll('.pickMember')[people.findIndex(q=>q.id===id)])
 signal()
}
function settings(focus=''){
 pop('settings','Settings',`<div class="line"><h3>Distance</h3>${parts([['yd','Yards'],['m','Meters']],prefs.unit,'unit-','Distance units')}</div>
 <div class="checkline"><div><h3>Reduce motion</h3><p>Use instant camera changes.</p></div>${btn('motion','<span></span>','toggle','Reduce motion',`role="switch" aria-checked="${prefs.reduce}"`)}</div>
 <div class="note"><h3>Player profiles</h3><p>${sessionOnly?'Available for this session only.':'Names, icons, colors and game settings are saved in this browser.'}</p></div>
 ${btn('back','Done '+icon('check'),'primary')}`,'',focus)
}
function help(){
 if(mode){rules();return}
 const steps=[['Add your group','Select the player button on the main menu, then Add player. Each golfer picks a name, hat and color. Your group stays together between games.'],['Choose a game','Select a game, then Start. Set one shot limit for everyone. In Target Golf, each golfer can pick a tee. In The Edge, each golfer can set a cliff distance.'],['Take turns','Choose 1, 2, 3 or 5 shots per turn. The total must divide evenly. Check the gold row for the current player and the banner for who’s next. End match clears the scores and keeps your group.']]
 pop('help','How to play',steps.map(([t,d],i)=>`<div class="step"><b>${i+1}</b><div><h3>${t}</h3><p>${d}</p></div></div>`).join('')+'<p class="note">Select Test shot on the range for a simulated swing. Stats opens the shot history. Reset test clears that game’s examples.</p>'+btn('back','Got it '+icon('check'),'primary'))
}
const viewInfo=()=>{
 const p=current(),scale=mode==='gold'?1:{full:1,mid:.8,short:.6}[p.targets]
 return {mode:games[mode]?.world||mode,activity:mode,goal:mode==='ladder'?ladderGoal(p):null,...(mode==='course'?position():{}),edge:mode==='zone'?150:+p.edge,unit:prefs.unit,reduce:prefs.reduce,
   targets:isArcade(mode)?[]:[[-27,70,10],[27,80,10],[0,120,20],[-27,162,30],[28,183,30],[0,233,40]].map(([x,y,base])=>({x,y:Math.round(y*scale),base,radius:17}))}
}
function enter(k){
 dismiss();mode=k;expanded=k;page='range'
 if(!tables[k])resetBoard(k)
 refreshActive(actions[k])
 app.innerHTML=`<div class="screen course ${mode}">
  <div id="world"></div>
  <header class="gameBar">
   ${btn('exit',icon('exit')+exitLabel(),'pill')}
   <h1>${games[k].name}</h1>
   <div class="tools">${btn('camera',icon('camera')+'<span>Overhead</span>','pill camera','Change camera')}${btn('help',icon('help')+'<span>Rules</span>','pill rulesBtn','Rules')}${soundBtn()}${full()}</div>
  </header>
  <aside id="players" aria-label="Players and scores"></aside>
  <div id="roundInfo"></div>
  <div id="turn" aria-live="polite"></div>
  <div id="connection"></div>
  <div id="shotTools"></div>
  <div id="lastResult"></div>
  <div id="liveStats"></div>
  <div id="shotNote" role="status"></div>
 </div>`
 $('#world').addEventListener('viewchange',()=>{const label=$('.camera span');if(label)label.textContent=$('#world').dataset.view==='range'?'Overhead':'Range view'})
 renderRoster();renderTurn();sceneIn();signal()
}
function showTurn(){
 const p=current(),next=nextPlayer()
 if(mode==='ladder')$('#world')._moveLine?.(ladderGoal(p))
 const note=mode==='targets'?games.targets.options.find(([key])=>key===p.targets)[1]+' tee':mode==='edge'?dist(+p.edge)+' edge':distanceType()==='total'?'Total distance':'Carry'
 const turn=openPlay()?null:progressFor(p,displayLeft(p,people.indexOf(p)))
 $('#roundInfo').textContent=activeId?(turn?'Turn '+turn.turnNumber+' / '+turn.turnsPerPlayer+'   ·   ':'')+(extraTurn(p)||note):'Final standings'
 $('#connection').innerHTML=`<span class="linkState">${icon(preview?'eye':'radio')}<span>${preview?'Sample scores':connected?(activeId?'Waiting for shot':'Connected'):'Tracker offline'}</span></span>`
 $('#turn').innerHTML=activeId?`<span class="upNow">${avatar(p)}<span><small>${icon('play')} UP NOW</small><strong>${esc(p.name)}</strong></span>${turnMeter(p)}</span>
 ${next?`<span class="upNext">${avatar(next)}<span><small>UP NEXT</small><strong>${esc(next.name)}</strong></span></span>`:`<span class="lastUp">${mode==='practice'?'Free play':mode==='course'?'To green':displayLeft(p,people.indexOf(p))===1?'Final shot':people.length===1?'Solo round':'Last player'}</span>`}`
 :`<span class="complete">${icon('cup')}Round complete</span>${btn('standings','Results '+icon('right'),'pill')}${btn('again','Play again','pill')}`
 renderShotTools()
}
function renderTurn(){
 const opts=viewInfo()
 showTurn()
 if(world)world.destroy()
 world=range3D($('#world'),opts)
 $('#shotNote').textContent=''
}
function selectPlayer(p){
 if(!p||p.id===activeId||!left(p))return
 const old=current()
 activeId=p.id;actions[mode]=p.id
 renderRoster()
 if(mode!=='course'&&(mode==='drive'||old[mode]===p[mode])){
   showTurn()
   $('#shotNote').textContent=''
   world.view('range');world.point(null)
 }else renderTurn()
 signal()
}
function action(a){
 const [cmd,v,w]=a.split('-'),focus='[data-act="'+a+'"]'
 if(inFlight&&!['sound','exit','endMatch','back','fullscreen'].includes(cmd))return
 if(mode&&['party','add','edit','savePlayer','remove','delete','face','color'].includes(cmd))return
 switch(cmd){
   case 'jumpGames':{
     const top=$('.jumpGames').dataset.top==='true'
     if(expanded){expanded=null;library()}
     const list=$('#library')
     list.scrollTo({top:top?0:list.scrollHeight,behavior:prefs.reduce?'instant':'smooth'})
     focusEl($(top?'#card-targets .banner':'#card-blocks .banner'))
     break
   }
   case 'hubHome':hub();break
   case 'hub':visit(v);break
   case 'party':groupModal();break
   case 'sound':switchSound();break
   case 'testShot':startTest();break
   case 'resetTest':resetExample();break
   case 'stats':showStats();break
   case 'older':showStats(statsIndex-1);break
   case 'newer':showStats(statsIndex+1);break
   case 'add':if(people.length<6)playerEditor(people.length);break
   case 'edit':playerEditor(+v);break
   case 'face':case 'color':edit.p[cmd]=+v;showEditor(false,focus);break
   case 'active':selectPlayer(people[+v]);break
   case 'preview':if(mode&&canPreview()){preview=!preview;renderRoster();showTurn();focusEl($(focus))}break
   case 'savePlayer':savePerson();break
   case 'remove':pop('remove','Remove player?',`<p>Remove ${esc(people[edit.i].name)} from this group?</p><div class="row">${btn('back','Cancel','secondary')+btn('delete','Remove','primary')}</div>`,'','[data-act="back"]');break
   case 'delete':{
     const [p]=people.splice(edit.i,1)
     Object.values(tables).forEach(t=>delete t[p.id])
     Object.values(used).forEach(t=>delete t[p.id])
     for(const k of keys)if(historyByGame[k])historyByGame[k]=historyByGame[k].filter(s=>s.playerId!==p.id)
     if(p.id===activeId)activeId=people[0].id
     commitRoster(null);focusEl($('[data-act="add"]'));break
   }
   case 'back':back();break
   case 'expand':expanded=expanded===v?null:v;library(v);break
   case 'start':startSetup(v);break
   case 'again':if(mode==='course')teeOff(true);else startSetup(mode);break
   case 'standings':showStandings();break
   case 'param':setup.values[+v]=w;$(focus).closest('.segments').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.act===a));break
   case 'preset':setLimit(+v);break
   case 'batch':case 'measure':setup[cmd]=cmd==='batch'?+v:v;if(cmd==='batch')syncCounter();$(focus).closest('.segments').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.act===a));break
   case 'less':case 'more':stepLimit(cmd==='more'?1:-1);break
   case 'accept':applySetup();break
   case 'settings':settings();break
   case 'help':help();break
   case 'motion':prefs.reduce=!prefs.reduce;sync();save();settings(focus);break
   case 'unit':prefs.unit=v;save();if(page==='home'&&expanded)library();settings(focus);break
   case 'exit':requestExit();break
   case 'endMatch':if(panel==='exit')leaveRange();break
   case 'camera':world?.view($('#world').dataset.view==='range'?'over':'range');break
   case 'fullscreen':(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>notify('Full screen is unavailable in this window.'));break
 }
}
function back(){
 if(panel==='remove')showEditor()
 else if((panel==='setup'&&mode&&!activeId)||(panel==='stats'&&statsFromBoard))showStandings()
 else if(panel==='exit'){dismiss();if(!activeId)showStandings();signal()}
 else if(dialog.open)dismiss()
 else if(page==='range'){
   if(!inFlight&&$('#world').dataset.view&&$('#world').dataset.view!=='range')world.view('range');else requestExit()
 }else if(expanded){const k=expanded;expanded=null;library(k)}
 else if(page==='home')hub()
}
dialog.addEventListener('cancel',e=>{e.preventDefault();back()})
dialog.addEventListener('click',e=>{if(e.target===dialog)back()})
document.addEventListener('input',e=>{
 if(e.target.id==='person')edit.p.name=e.target.value
 if(e.target.matches('[data-shots]'))syncCounter()
})
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]')
 if(b&&!b.disabled)action(b.dataset.act)
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!dialog.open){e.preventDefault();back();return}
 if(e.target.id==='person'&&e.key==='Enter'){e.preventDefault();savePerson();return}
 if(dialog.open||!['ArrowDown','ArrowUp'].includes(e.key))return
 const arr=[...document.querySelectorAll(e.target.closest('#players')?'.pickMember:enabled':'.banner:enabled')]
 if(!arr.length)return
 e.preventDefault()
 const i=arr.indexOf(e.target),node=arr[Math.max(0,Math.min(arr.length-1,i+(e.key==='ArrowDown'?1:-1)))]
 focusEl(node);node.scrollIntoView({block:'nearest'})
})
function signal(){
 if(typeof window.BirdieBay!=='undefined')window.dispatchEvent(new CustomEvent('birdiebay:change',{detail:window.BirdieBay.session()}))
}
