// The arcade props are toy-scale. Ten visual yards correspond to one physics meter.
// Solve once per shot, then play back at the display refresh rate. Keep the frames
// out of the public session and shot history so a long round stays small.
const impactReplay=new WeakMap()
function solveImpact(game,carry,x,speed=95){
 const {World,Body,Vec3,Box,Cylinder,Sphere}=BayPhysics
 const blocks=game==='blocks',lane=carry>=60&&carry<=120&&Math.abs(x)<=20
 if(blocks?forts.every(o=>Math.hypot(x-o.x,carry-100)>22):!lane)return {points:0,hits:[]}
 const world=new World({gravity:new Vec3(0,-10.7,0),allowSleep:true})
 world.solver.iterations=12
 world.defaultContactMaterial.friction=blocks?.073:.067
 world.defaultContactMaterial.restitution=blocks?.18:.49
 const objects=[],impulses=[]
 const solid=(mass,X,Y,Z,shape)=>{
   const body=new Body({mass,position:new Vec3(X/10,Y/10,Z/10),shape,allowSleep:true,sleepSpeedLimit:.12,sleepTimeLimit:.32,linearDamping:.09,angularDamping:.22})
   world.addBody(body)
   return body
 }
 const cube=(w,h,d)=>new Box(new Vec3(w/20,h/20,d/20))
 solid(0,0,-1,0,cube(750,2,750))
 if(blocks){
   solid(0,0,.175,-112,cube(67,.35,13))
   for(const [i,{x:cx,height}] of forts.entries()){
     const dist=Math.hypot(x-cx,carry-100)
     for(let level=0;level<height;level++){
       const gold=level===height-1,y=3.45+level*6.21
       const body=solid(gold?.9:1,cx,y,-112,cube(11.85,6.2,9.85))
       if(gold)for(let k=-1;k<=1;k++)body.addShape(cube(2.4,2.1,9.4),new Vec3(.4*k,.41,0))
       objects.push({id:10*i+level,body,gold,y,x:cx})
       if(dist>22)continue
       // The pressure pad delivers an off-center impulse at the lower face.
       // Pressure weakens with height and distance. Adjacent stacks can collide.
       const f=Math.pow(1-dist/23,1.1)*Math.max(.75,Math.min(1.35,speed/95))*[1,.87,.54,.32,.2][level]
       const dx=(cx-x)/Math.max(7,dist)
       impulses.push({at:Math.round(dist*.98+level*1.5),body,
          impulse:new Vec3(f*(dx*4.7+.46),f*5.5,-f*(14+(100-carry)*.14)),
          point:new Vec3(-dx*.49+.07,-.08,.41)})
     }
   }
 }else{
   solid(0,0,.095,-111,cube(40,.19,105))
   for(const side of [-1,1])solid(0,side*22,.75,-111,cube(4,1.5,105))
   for(const [id,p] of skittles.entries()){
     const body=solid(1.15,p.x,5.21,-p.d)
     // Broad foot, belly, tapered neck and head. The low mass center lets
     // a pin rock back upright after a light graze.
     body.addShape(new Cylinder(.206,.14,.32,10),new Vec3(0,-.34,0))
     body.addShape(new Sphere(.285),new Vec3(0,-.076,0))
     body.addShape(new Sphere(.206),new Vec3(0,.18,0))
     body.addShape(new Sphere(.145),new Vec3(0,.42,0))
     body.addShape(new Sphere(.194),new Vec3(0,.837,0))
     body.addShape(new Sphere(.145),new Vec3(0,.63,0))
     objects.push({id,body})
   }
   const ball=solid(8.4,x,3.49,-carry,new Sphere(.328))
   const rollSpeed=Math.max(7.55,Math.min(10.5,9.75+(speed-80)*.024))
   ball.velocity.z=-rollSpeed
   ball.angularVelocity.x=-rollSpeed/.328
   ball.angularDamping=.025;ball.linearDamping=.025
   objects.push({id:-1,body:ball})
 }
 const fps=80,seconds=blocks?3.2:3.6,n=fps*seconds,stride=objects.length*7
 const frames=new Float32Array((n+1)*stride)
 for(let i=0;i<=n;i++){
   for(const {at,body,impulse,point} of impulses)if(i===at)body.applyImpulse(impulse,point)
   if(i)world.step(1/fps)
   let k=i*stride
   for(const {body} of objects){
     const p=body.position,q=body.quaternion
     frames[k++]=10*p.x;frames[k++]=10*p.y;frames[k++]=10*p.z
     frames[k++]=q.x;frames[k++]=q.y;frames[k++]=q.z;frames[k++]=q.w
   }
 }
 const hits=[]
 for(const {id,body,gold,x:cx,y} of objects){
   if(id===-1)continue
   const p=body.position,q=body.quaternion,up=1-2*(q.x*q.x+q.z*q.z)
   // A slight wobble does not count. A brick must tip, drop or leave its slot.
   const down=blocks?(up<.69||p.y*10<y-3||Math.hypot(10*p.x-cx,10*p.z+112)>6):up<.5
   if(down)hits.push({id,points:gold?30:10})
 }
 const points=hits.reduce((sum,h)=>sum+h.points,0)+(!blocks&&hits.length===10?50:0)
 return {points,hits,frames,fps,stride,seconds,ids:objects.map(o=>o.id)}
}
