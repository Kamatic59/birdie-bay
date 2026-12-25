// SI during integration. The replay and public payload use yards, mph, rpm and degrees.
// x is right, h is vertical and d is forward. Rotate around vertical after
// integrating in the launch plane so a tilted spin axis bends toward its signed side.
const flightRad=Math.PI/180
function solveFlight({ballSpeed,launch,backspin=0,sidespin=0},record=false){
 const a=clip(launch,0,89)*flightRad,initial=clip(ballSpeed,0,250)*.44704
 const back=clip(backspin,-18000,18000),side=clip(sidespin,-18000,18000)
 const rpm=Math.hypot(back,side),omega=rpm*Math.PI/30
 const vertical=back/(rpm||1),lateral=side/(rpm||1)
 const points=record?[{x:0,h:0,d:0}]:null,dt=1/120
 let x=0,h=0,d=0,vx=0,vh=initial*Math.sin(a),vd=initial*Math.cos(a),time=0,peak=0
 // Fixed-size integration with a midpoint velocity. Cd/Cl are smooth gameplay
 // fits over spin ratio, not calibration tables for a particular ball or sensor.
 for(let i=0;i<1800;i++){
   const speed=Math.max(.001,Math.hypot(vx,vh,vd))
   const ratio=.02135*omega*Math.exp(-.037*time)/speed
   const lift=.0189*speed*.34*(1-Math.exp(-5.7*ratio))
   const drag=.0189*speed*(.234+.083*Math.min(1,ratio))
   const ax=lift*lateral*vd-drag*vx
   const ah=lift*vertical*vd-drag*vh-9.80665
   const ad=-lift*(vertical*vh+lateral*vx)-drag*vd
   const y=h+(vh+ah*dt/2)*dt,step=y<0?dt*h/(h-y):dt
   x+=(vx+ax*step/2)*step;d+=(vd+ad*step/2)*step
   h=y<0?0:y
   vx+=ax*step;vh+=ah*step;vd+=ad*step;time+=step
   peak=Math.max(peak,h)
   if(record)points.push({x:x/.9144,h:h/.9144,d:d/.9144})
   if(y<0)break
 }
 return {points,time,dt,x:x/.9144,d:d/.9144,range:Math.hypot(x,d)/.9144,
   bend:Math.atan2(x,d)/flightRad,peak:peak/.9144,horizontal:Math.hypot(vd,vx),
   descent:Math.atan2(-vh,Math.hypot(vd,vx))/flightRad}
}
// Estimate run on level turf from impact velocity, descent and retained spin.
// Steep wedge approaches can check and unwind. Supplied total always takes priority.
function turfRun(s,flight){
 if(s.water||s.game==='edge'||s.game==='zone')return 0
 const angle=clip(s.descent??flight.descent,0,90)
 const spin=Math.max(0,s.backspin??0)*Math.exp(-.037*(s.duration??flight.time))
 const forward=flight.horizontal
 const grip=clip((angle-32)/18,0,1)
 const speed=forward*(.39-.14*grip)-spin*.00089*(.31+.69*grip)
 const run=speed*Math.abs(speed)/(speed>0?4.4:3.3)
 return r1(clip(run,-Math.min(5,s.carry*.12),Math.min(42,s.carry*.22)))
}
// Test shots aim at particular scoring zones. Solve for launch speed and start
// line so the physically integrated flight lands there without inventing a bend.
function profileFor(carry,offline,traits){
 const len=Math.hypot(carry,offline)
 if(!traits){
   const seq=spent(current())%6
   const rand=n=>(Math.random()*2-1)*n
   const launch=r1(clip(35.8-.101*len+rand(1.1),10,38))
   const backspin=Math.round(clip(10500-32*len+rand(300),1950,9900))
   const sidespin=Math.round([660,-570,160,-360,480,0][seq]+rand(84))
   traits={launch,backspin,sidespin}
   if(mode==='practice'&&seq===2)Object.assign(traits,{launch:r1(34+rand(1.4)),backspin:Math.round(10400+rand(320))})
 }
 const s={launch:traits.launch,backspin:traits.backspin,sidespin:traits.sidespin}
 let lo=0,hi=205
 for(let j=0;j<16;j++){
   const m=(lo+hi)/2
   if(solveFlight({...s,ballSpeed:m}).range<len)lo=m;else hi=m
 }
 s.ballSpeed=r1((lo+hi)/2)
 const f=solveFlight(s)
 s.sideAngle=r1(Math.atan2(offline,carry)/flightRad-f.bend)
 s.apex=r1(f.peak);s.descent=r1(f.descent);s.duration=r1(f.time)
 s.clubSpeed=r1(s.ballSpeed/clip(1+.0021*len,1.1,1.48))
 s.roll=turfRun({...s,carry,game:mode},f)
 s.total=r1(carry+s.roll)
 return s
}
// If a receiver provides launch data without calculated distances, fill only
// missing values. Never replace supplied carry, offset, total, peak or flight time.
function fillLaunch(s){
 if(!(s.ballSpeed>0&&s.launch>0&&s.launch<90))return
 const f=solveFlight(s),angle=(s.sideAngle??0)*flightRad
 const down=f.d*Math.cos(angle)-f.x*Math.sin(angle)
 const right=f.x*Math.cos(angle)+f.d*Math.sin(angle)
 if(down<=0||down>650||Math.abs(right)>400)return
 const set=(key,value)=>{
   if(s[key]!=null)return
   s[key]=r1(value)
   ;(s.estimated??=[]).push(key)
 }
 set('carry',down)
 set('offline',right)
 set('apex',f.peak)
 set('duration',f.time)
 set('descent',f.descent)
 if(s.total==null)set('total',clip(s.carry+turfRun(s,f),0,650))
}
// Sample by time, not distance. Constrain the integrated path to the reported
// start line, landing coordinates and peak, including shots that curve back to zero.
function flightPath(s){
 const {carry,offline=0}=s,len=Math.hypot(carry,offline)
 const f=solveFlight({launch:s.launch??clip(35-.10*len,10,36),
   ballSpeed:s.ballSpeed??clip(28+.5*len,16,200),backspin:s.backspin??clip(10100-30*len,1900,9400),
   sidespin:s.sidespin??0},true)
 const peak=s.apex??(f.range?f.peak*len/f.range:.15*len)
 const line=Math.atan2(offline,carry),cos=Math.cos(line),sin=Math.sin(line)
 const phi=Math.atan2(f.x,f.d),c=Math.cos(phi),b=Math.sin(phi)
 const delta=s.sideAngle==null?0:clip(s.sideAngle*flightRad-line+phi,-.55,.55)
 const sample=u=>{
   if(u<=0)return {x:0,d:0,h:0}
   if(u>=1)return {x:offline,d:carry,h:0}
   if(f.range<.01||f.peak<.001||f.d<=0)return {x:offline*u,d:carry*u,h:4*peak*u*(1-u)}
   const t=u*f.time/f.dt,i=Math.min(Math.floor(t),f.points.length-2)
   const p=f.points[i],q=f.points[i+1],mix=i===f.points.length-2?clip((t-i)/(f.time/f.dt-i),0,1):t-i
   const x=p.x+(q.x-p.x)*mix,d=p.d+(q.d-p.d)*mix,h=p.h+(q.h-p.h)*mix
   const a=clip((d*c+x*b)/f.range,0,1)
   const curve=(x*c-d*b)*len/f.range+len*Math.tan(delta)*a*(1-a)**3
   return {x:offline*a+curve*cos,d:carry*a-curve*sin,h:h*peak/f.peak}
 }
 return {sample,duration:s.duration??f.time,descent:s.descent??f.descent}
}
