// Four desktop destinations. Choosing a panel never starts a round by accident.
const hubs={
 course:['Course Play','Play three holes from tee to green.','Choose course'],
 practice:['Practice','Hit unlimited shots and review your stats.','Enter range'],
 games:['Games','Choose from five games, including Block Bash and Pin Rush.','Pick a game'],
 challenges:['Challenges','Test your power and accuracy in three events.','View challenges']
}
function resortMark(key){
 const marks={
  course:'<path d="M16 3v27M17 4l18 6-18 6Z" fill="currentColor"/><path d="M9 25C-3 27 3 35 19 35s23-8 6-10"/><circle cx="30" cy="21" r="3" fill="currentColor" stroke="none"/>',
  practice:'<path d="M4 16h32m-30 1 5 19h18l5-19M14 18l2 16m10-16-2 16M9 26h22M20 18v17"/><g fill="currentColor" stroke="none"><circle cx="10" cy="11" r="3.7"/><circle cx="20" cy="11" r="3.7"/><circle cx="30" cy="11" r="3.7"/><circle cx="15" cy="4" r="3.6"/><circle cx="25" cy="4" r="3.6"/></g>',
  games:'<circle cx="18" cy="22" r="15"/><circle cx="18" cy="22" r="8.5"/><circle cx="18" cy="22" r="2" fill="currentColor"/><path d="M18 22 35 5m-6 6V6l5-4v5h5l-5 5h-5" fill="currentColor"/>',
  challenges:'<path d="M9 9H3q0 12 10 12m18-12h6q0 12-10 12M20 25v8m-7 3h14M8 4h24"/><path d="M10 5h20c0 11-3 20-10 20S10 16 10 5ZM16 32h8l2 4H14Z" fill="currentColor"/>'
 }
 return `<svg class="resortMark" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.8" aria-hidden="true">${marks[key]}</svg>`
}
let section='games',hubChoice=null
function hub(){
 cancelFlight()
 if(dialog.open)dismiss()
 if(world)world.destroy()
 world=null;page='hub';mode=null;expanded=null;preview=false;hubChoice=null
 app.innerHTML=`<div class="screen hub"><header class="top">
  <div id="party"></div>
  <div class="logo baySignature" role="img" aria-label="Birdie Bay"></div>
  ${tools()}</header>
  <section class="hubDeck" aria-label="Main menu">
  ${Object.entries(hubs).map(([key,[name,info,cta]],j)=>`<button type="button" class="destination h-${key}" style="--d:${j*.055}s" data-act="hub-${key}" aria-label="${name}" aria-description="${info}">
     <span class="artCrop" aria-hidden="true"><span class="hubPhoto"></span><span class="hubShade"></span></span>
     <span class="railName">${resortMark(key)}<strong>${name}</strong></span>
     <span class="blurb"><strong>${name}</strong><span>${info}</span><b>${cta} ${courseArrows}</b></span>
    </button>`).join('')}
  </section>
 </div>`
 renderParty()
 const motion=world=menuMotion()
 for(const b of document.querySelectorAll('.destination')){
   const choose=()=>{
     if(b.classList.contains('chosen'))return
     $('.destination.chosen')?.classList.remove('chosen')
     b.classList.add('chosen')
     hubChoice=b.dataset.act.split('-')[1]
     motion.start(hubChoice,b.querySelector('.hubPhoto'))
   }
   // A menu appearing under a stationary pointer shouldn't expand on arrival.
   b.addEventListener('pointermove',e=>{
     if(e.pointerType!=='mouse')return
     if(document.activeElement!==b&&document.activeElement?.matches('.destination'))focusEl(b)
     choose()
   })
   b.addEventListener('focus',choose)
 }
 const closeCards=()=>{$('.destination.chosen')?.classList.remove('chosen');hubChoice=null;motion.stop()}
 $('.hubDeck').addEventListener('pointerleave',closeCards)
 $('.hubDeck').addEventListener('focusout',e=>{if(!e.relatedTarget?.closest('.hubDeck'))closeCards()})
 sceneIn();signal()
}
function renderParty(){
 if($('#party'))$('#party').innerHTML=btn('party',people.slice(0,3).map(avatar).join('')+'<b>'+people.length+(people.length===1?' player':' players')+'</b>'+icon('plus'),'party','Manage players')
}
function groupModal(){
 pop('party','Player Select','<aside id="players"></aside>'+btn('back','Done '+icon('check'),'primary'),'groupModal')
 renderRoster()
}
function visit(key){
 section=hubChoice=key
 if(key==='practice'){enter(key);return}
 home()
}
document.addEventListener('keydown',e=>{
 if(page!=='hub'||dialog.open||!['ArrowRight','ArrowLeft'].includes(e.key))return
 const all=[...document.querySelectorAll('.destination')]
 const i=all.indexOf($('.destination.chosen'))
 e.preventDefault()
 const step=e.key==='ArrowRight'?1:-1
 focusEl(all[i<0?(step===1?0:all.length-1):(i+all.length+step)%all.length])
})
