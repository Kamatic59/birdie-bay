// Arcade scoring uses the measured landing, in yards. Rendering and scoring
// share the same impact list, including under reduced motion.
const isArcade=k=>k==='blocks'||k==='pins'
const forts=[3,4,5,4,3].map((height,i)=>({x:(i-2)*13,height}))
const skittles=[]
for(let row=0;row<4;row++)for(let j=0;j<=row;j++)
 skittles.push({x:(j-row*.5)*9,d:130+row*8})
function arcadeResult(p,s){
 const {frames,fps,stride,seconds,ids,...a}=solveImpact(s.game,s.carry,s.offline,s.ballSpeed)
 if(frames)impactReplay.set(s,{frames,fps,stride,seconds,ids})
 const n=a.hits.length,blocks=s.game==='blocks'
 a.active=!!frames;s.arcade=a;s.points=a.points;s.hit=n>0
 s.headline=blocks?(n?n+(n===1?' block!':' blocks!'):'Missed the pads!'):
    n===10?'Strike!':n?n+(n===1?' pin!':' pins!'):s.carry<60?'Short of the lane':s.carry>120?'Past the lane':a.active?'No pins down':'Gutter ball!'
 s.summary='+'+a.points+' pts'
 s.score=(tables[s.game]?.[p.id]??0)+a.points
 return s
}
function arcadeTest(p){
 const seq=spent(p)%6
 const [d,x]=(mode==='blocks'?[[100,0],[96,-16],[113,12],[101,24],[73,-5],[105,7]]:[[100,2],[108,9],[63,-14],[110,-2],[49,7],[80,17]])[seq]
 const carry=r1(d+Math.random()*3-1.5),offline=r1(x+Math.random()*2-1)
 return arcadeResult(p,{source:'test',game:mode,playerId:p.id,name:p.name,color:p.color,face:p.face,number:spent(p)+1,
    measure:'carry',carry,offline,...profileFor(carry,offline)})
}

function arcadeWorld(kind,{box,cyl,ball,quad,assemble,merge,solids,flag,label,fmt,navy,ivory}){
 const pieces=new Map(),blocks=kind==='blocks'
 const yellow=0xffc400,red=0xed2445,teal=0x00bfbb,blue=0x1258d7
 const piece=(id,start,x,y,z)=>{
   const mesh=merge(start)
   mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true
   pieces.set(id,{mesh,x,y,z})
 }
 const star=(x,y,z,r,color,horizontal=false)=>{
   function vertex(i){
     const a=i*Math.PI/5,s=i%2?r*.47:r
     return horizontal?[x+Math.sin(a)*s,y,z-Math.cos(a)*s]:[x+Math.sin(a)*s,y+Math.cos(a)*s,z]
   }
   for(let i=0;i<10;i+=2)quad(color,[x,y,z],vertex(i-1),vertex(i),vertex(i+1))
 }
 let roller
 if(blocks){
   // Painted trigger pads and five stacks of pegged toy bricks.
   box(0,.11,-112,68,.24,14,navy)
   box(0,.27,-112,67,.16,13,0xf7ad36)
   for(const [i,{x,height}] of forts.entries()){
     for(const [j,c] of [navy,ivory,red,yellow].entries())cyl(x,.08+j*.035,-100,6.35-j*.86,6.35-j*.86,.055,c,40)
     star(x,.253,-100,3.35,navy,true)
     for(let l=0;l<height;l++){
       const start=solids.length,top=l===height-1,c=top?yellow:[blue,red,teal,0xab38d6][(i+l)%4]
       box(0,0,0,11.9,6.1,9.6,navy)
       box(0,.07,0,11.5,5.76,9.86,c)
       box(0,2.65,4.96,11.36,.37,.12,top?0xfff3a5:ivory)
       for(const sx of [-4.8,4.8]){
         box(sx,0,5,.6,4.8,.18,top?0xe08000:navy)
         box(sx,1.8,5.12,.34,.34,.1,ivory)
         box(sx,-1.8,5.12,.34,.34,.1,ivory)
       }
       if(top){
         star(0,0,5,2.72,navy);star(0,0,5.12,2.06,ivory)
         for(let k=-1;k<=1;k++)box(k*4,4,0,2.42,2.2,9.4,yellow)
       }else{
         box(0,0,4.99,3.2,3.15,.12,navy)
         box(0,0,5.1,1.94,1.94,.12,ivory)
       }
       piece(i*10+l,start,x,3.42+l*6.22,-112)
     }
   }
   for(const side of [-1,1]){
     flag(side*37,0,-113,4.65,red,side)
     for(let d=60;d<=100;d+=10){
       box(side*34,.065,-d,1.6,.1,6,ivory)
       box(side*34,.065,-d-3.9,1.6,.1,1.85,red)
     }
   }
 }else{
   // Seaside bowling pier. Light hardwood ends at the striped pin deck.
   box(0,.01,-111,48,.22,105,navy)
   for(let i=-10;i<=10;i++)for(let j=0;j<8;j++){
     const c=[0xe49d42,0xffcc6b,0xf9bf5b,0xe8ad52][(i*7+j*3+80)%4]
     box(i*1.9,.145,-66.5-13*j,1.87,.08,12.97,j>=5?0x9f4d28:c)
   }
   for(const d of [60,120]){
     box(0,.206,-d,40,.04,1.5,navy)
     for(let i=-9;i<=9;i+=2)box(2*i,.238,-d,2,.04,1.5,ivory)
   }
   for(const side of [-1,1]){
     box(22*side,.56,-111,4,1.3,105,navy)
     box(22*side,1.32,-111,3.8,.35,105,teal)
     for(let j=0;j<20;j++)box(22*side,1.54,-61.5-j*5.2,2.7,.15,3.8,j%2?yellow:ivory)
     for(const d of [60,120])label(24*side,2,-d,fmt(d),'yard')
     for(const d of [67,90,114,139,163]){
       cyl(26*side,3,-d,.64,.8,6,navy)
       ball(26*side,6.4,-d,1.5,d===120?yellow:0xffec97)
     }
     flag(29*side,0,-162,3.3,red,side)
   }
   for(let i=-3;i<=3;i++){
     const x=i*5,d=-104+Math.abs(i)*4
     quad(navy,[x-1.8,.254,d+2],[x,.254,d-3],[x+1.8,.254,d+2],[x,.254,d+1])
     cyl(x,.23,-72,.58,.58,.04,navy)
   }
   for(const [i,{x,d}] of skittles.entries()){
     cyl(x,.21,-d,2.1,2.1,.02,0xf1b34f,20)
     const start=solids.length
     const shape=[[0,1.94],[.56,2.21],[3.8,2.87],[5.4,2.72],[8.55,1.56],[9.5,1.45],[10.13,1.4],[11.01,1.38],[12.65,1.97],[14.1,1.84],[15.12,1.27],[15.43,.35]]
     for(let j=1;j<shape.length;j++){
       const [y,r]=shape[j],[prev,base]=shape[j-1]
       cyl(0,(y+prev)/2-5,0,r,base,y-prev,j===5||j===7?red:0xfffcf0,18)
     }
     piece(i,start,x,5.24,-d)
   }
   const start=solids.length
   assemble(new T.SphereGeometry(3.28,28,18),0x4320ef,0,0,0)
   for(const [x,y] of [[-.7,1.2],[.7,1.2],[0,0]])ball(x,y,Math.sqrt(3.28**2-x*x-y*y)-.12,.39,navy)
   roller=merge(start);roller.visible=false;roller.castShadow=true
 }
 let playback=null
 function reset(){
   playback=null
   for(const {mesh,x,y,z} of pieces.values()){
     mesh.position.set(x,y,z);mesh.rotation.set(0,0,0)
   }
   if(roller)roller.visible=false
 }
 const nextRotation=pieces.get(0).mesh.quaternion.clone()
 function impact(shot,t){
   if(t<0)return
   if(!playback){
     playback=impactReplay.get(shot)
     if(!playback)return
     impactReplay.delete(shot)
   }
   const {frames,fps,stride,seconds,ids}=playback
   const tick=Math.min(t,seconds)*fps,lo=Math.floor(tick),hi=Math.ceil(tick),mix=tick-lo
   for(const [i,id] of ids.entries()){
     const mesh=id===-1?roller:pieces.get(id).mesh
     const a=lo*stride+i*7,b=hi*stride+i*7
     const pos=j=>frames[a+j]*(1-mix)+frames[b+j]*mix
     mesh.position.set(pos(0),pos(1),pos(2))
     mesh.quaternion.fromArray(frames,a+3).slerp(nextRotation.fromArray(frames,b+3),mix)
     if(id===-1){
       mesh.visible=true;mesh.scale.setScalar(Math.min(1,.13+11*t))
     }
   }
 }
 return {reset,impact}
}
