// Short procedural button and impact sounds. No music or network requests.
let soundContext
iconPaths.volume='<path d="M3 9h4l5-5v16l-5-5H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/>'
iconPaths.silent='<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>'
iconPaths.chart='<path d="M3 4v16h18M6 14Q14-6 20 14"/><circle cx="20" cy="14" r="1"/>'
iconPaths.swing='<circle cx="15.8" cy="8" r="6.3" fill="white"/><path d="M4 12l4-4M2 19l7-7m-2 9 6-6M16 4.4a4 4 0 0 0-3.6 3"/>'
const soundBtn=()=>btn('sound',icon(prefs.sound===false?'silent':'volume'),'round',prefs.sound===false?'Enable effects':'Mute effects')
function sfx(type='tap'){
 if(prefs.sound===false||!window.AudioContext)return
 try{
   const c=soundContext??=new AudioContext()
   if(c.state==='suspended')c.resume().catch(()=>{})
   const tone=(from,to,length,vol,offset=0,noise=false)=>{
     const gain=c.createGain(),t=c.currentTime+offset
     gain.gain.setValueAtTime(.0001,t)
     gain.gain.exponentialRampToValueAtTime(vol,t+.006)
     gain.gain.exponentialRampToValueAtTime(.0001,t+length)
     gain.connect(c.destination)
     if(noise){
       const b=c.createBuffer(1,Math.ceil(length*c.sampleRate),c.sampleRate),a=b.getChannelData(0)
       for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
       const sound=c.createBufferSource(),f=c.createBiquadFilter()
       f.type='bandpass';f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+length)
       sound.buffer=b;sound.connect(f);f.connect(gain);sound.start(t);return
     }
     const o=c.createOscillator()
     o.type='sine';o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+length)
     o.connect(gain);o.start(t);o.stop(t+length+.02)
   }
   if(type==='strike'){
     tone(2200,330,.16,.33,0,true);tone(175,67,.17,.13)
     tone(1260,530,.18,.1,.013);tone(790,3200,.66,.14,.03,true)
   }else if(type==='splash'){tone(500,2100,.57,.26,0,true);tone(470,83,.18,.11)}
   else if(type==='score'){tone(500,1180,.24,.065);tone(1990,1610,.52,.026,.056);tone(5200,1000,.35,.09,.04,true)}
   else if(type==='go'){tone(470,1770,.45,.105,0,true);tone(260,830,.24,.067)}
   else if(type==='back')tone(510,160,.12,.06)
   else tone(350,710,.086,.055)
 }catch{}
}
function switchSound(){
 prefs.sound=prefs.sound===false
 save()
 document.querySelectorAll('[data-act=sound]').forEach(b=>b.outerHTML=soundBtn())
 if(prefs.sound)sfx()
}
function sparkle(x,y,many=false){
 if(prefs.reduce||!Number.isFinite(x)||!Number.isFinite(y))return
 const bounds=dialog.open?dialog.getBoundingClientRect():{x:0,y:0}
 const host=dialog.open?dialog:document.body
 for(let j=0,n=many?22:6;j<n;j++){
   const tip=document.createElement('i'),a=j*TAU/n+Math.random()*.3
   const d=(many?80:21)*(1+Math.random()),s=(many?9:4)*(1+Math.random())
   tip.className='glint'
   Object.assign(tip.style,{width:s+'px',height:s+'px',left:x-bounds.x+'px',top:y-bounds.y+'px',background:['#fff','#ffe23b','#fff','#7fe9ff'][j%4]})
   host.append(tip)
   tip.animate([{transform:'translate(0,0) scale(.6)',opacity:0},{opacity:1,offset:.13},{transform:'translate('+Math.cos(a)*d+'px,'+Math.sin(a)*d+'px) rotate(140deg) scale(.25)',opacity:0}],{duration:(many?710:365)+Math.random()*100,easing:'ease-out'}).onfinish=()=>tip.remove()
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button:enabled')
 if(!b||b.dataset.act==='sound')return
 const cmd=b.dataset.act?.split('-')[0]
 if(cmd==='testShot')return
 const go=['accept','again','endMatch','start'].includes(cmd)
 sfx(go?'go':cmd==='back'||cmd==='exit'?'back':'tap')
 if(e.detail>0&&!go)sparkle(e.clientX,e.clientY)
},true)
function sceneIn(){
 if(prefs.reduce)return
 const screen=$('.screen')
 screen.classList.add('arrive')
 setTimeout(()=>screen.classList.remove('arrive'),1180)
 const curtain=document.createElement('div')
 curtain.className='sweep'
 curtain.innerHTML=faces[current().face].svg
 document.body.append(curtain)
 setTimeout(()=>curtain.remove(),640)
}
const courseArrows=`<svg viewBox="0 0 46 30" fill="currentColor" aria-hidden="true"><path d="M0 0h11l15 15-15 15H0l15-15Zm20 0h11l15 15-15 15H20l15-15Z"/></svg>`
function bounceElement(node){
 if(!node||prefs.reduce)return
 node.animate([{scale:1},{scale:1.12,offset:.36},{scale:.96,offset:.68},{scale:1}],{duration:350,easing:'ease-out'})
}
function slideCards(old,opened){
 if(!old||prefs.reduce)return
 for(const item of document.querySelectorAll('.poster')){
   const first=old[item.id]
   if(first==null)continue
   const d=first-item.offsetTop
   if(d)item.animate([{translate:'0 '+d+'px'},{translate:'0 0'}],{duration:300,easing:'cubic-bezier(.23,.78,.29,1)'})
 }
 const more=$('.expanded .more')
 if(more&&opened)more.animate([{opacity:0,translate:'0 -16px'},{opacity:1,translate:'0 0'}],{duration:260,easing:'ease-out'})
}
