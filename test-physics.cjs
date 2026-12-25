// Run offline with Node. Check the final poses independently of the scoreboard.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8')
const solve=new Function(['lib/cannon.bundle.js','src/impact.js','src/arcade.js'].map(read).join('\n;\n')+'\nreturn solveImpact')()
function simulate(mode,carry,x,speed=95){
 const r=solve(mode,carry,x,speed)
 if(!r.frames){assert.equal(r.points,0);return r}
 const {frames,stride,ids,hits}=r
 assert(frames.every(Number.isFinite))
 assert.equal(ids.length,mode==='pins'?11:19)
 const down=[]
 for(const [i,id] of ids.entries()){
   if(id===-1)continue
   const a=i*7,b=frames.length-stride+a
   const [px,py,pz,qx,qy,qz,qw]=frames.slice(b,b+7)
   assert(Math.abs(Math.hypot(qx,qy,qz,qw)-1)<.001)
   assert(py>0)
   const vertical=1-2*(qx*qx+qz*qz)
   if(mode==='pins'?vertical<.5:vertical<.69||py<frames[a+1]-3||Math.hypot(px-frames[a],pz-frames[a+2])>6)down.push(id)
 }
 assert.deepEqual(hits.map(h=>h.id),down)
 const gold=[2,13,24,33,42]
 const points=mode==='pins'?down.length*10+(down.length===10?50:0):down.reduce((s,id)=>s+(gold.includes(id)?30:10),0)
 assert.equal(r.points,points)
 return r
}
for(const mode of ['blocks','pins']){
 const hit=simulate(mode,100,0),edge=simulate(mode,100,mode==='pins'?16:35)
 assert(hit.points>edge.points&&edge.points>0)
 assert.equal(simulate(mode,100,54).points,0)
 assert.equal(simulate(mode,10,0).points,0)
 assert.deepEqual(simulate(mode,100,0).frames,hit.frames)
 assert.notDeepEqual(simulate(mode,100,0,120).frames,hit.frames)
 console.log(mode,'center',hit.points,'glancing',edge.points,'miss',0)
}
assert.equal(simulate('pins',100,2).points,150)
assert.equal(simulate('pins',120.1,0).points,0)
assert.equal(simulate('pins',59.9,0).points,0)
console.log('Passed rigid-body scoring, replay consistency, impact speed, lane limits and strike bonus.')
