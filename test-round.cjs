// Offline regression test. Run with node test-round.cjs next to build.cjs.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const src=file=>fs.readFileSync(path.join(__dirname,'src',file+'.js'),'utf8')
const scope=vm.createContext({games:{}})
vm.runInContext(src('arcade')+'\n'+src('round')+'\n'+src('activities')+'\n'+`
const prefs={limits:{},batch:{}},mode='targets',people=[{id:'a'},{id:'b'}]
const check=(n,size)=>{
 prefs.limits.targets=n
 prefs.batch.targets=size
 const step=batch()
 return [completeTurns(n,size),step,nearbyTotals(n,size),progressFor(people[0],1)]
}
const defaults=(k,n)=>{
 prefs.batch[k]=3
 prefs.limits[k]=n
 return batch(k)
}
Object.assign(globalThis,{check,defaults})
`,scope)
for(let n=1;n<=99;n++)for(const size of [1,2,3,5]){
 const [valid,step,options,last]=scope.check(n,size)
 assert.equal(valid,n%size===0)
 assert.equal(n%step,0)
 if(valid)assert.equal(step,size)
 else{
  assert(options.length)
  for(const x of options)assert(x>=1&&x<=99&&x%size===0&&Math.abs(n-x)<size)
 }
 assert.equal(last.turnsPerPlayer,n/step)
 assert.equal(last.turnNumber,n/step)
 assert.equal(last.shotInTurn,step)
}
for(const k of ['targets','drive','edge','blocks','pins'])assert.equal(scope.defaults(k,undefined),2)
for(const k of ['gold','ladder','zone'])assert.equal(scope.defaults(k,undefined),1)
console.log('Passed 396 turn combinations and eight mode defaults.')
