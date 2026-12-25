// One projector per menu. Geometry belongs to the same course builder used by live play.
function menuMotion(catalog=false){
 const plans=catalog?modeKeys():Object.keys(hubs)
 const cards=new Map()
 let renderer,frame,active=null,disposed=false,began=0
 try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})}
 catch{notify('Enable WebGL 2 to see 3D course previews.');return{destroy(){},start(){},stop(){},mount(){}}}
 const updateSize=new ResizeObserver(entries=>{
   for(const {target} of entries){
     const item=cards.get(target.dataset.scene)
     if(item)item.dirty=true
   }
   queue()
 })
 function mount(){
   if(disposed)return
   updateSize.disconnect()
   for(const key of plans){
     const tile=app.querySelector(catalog?'.pic-'+key:'.h-'+key+' .hubPhoto')
     if(!tile)continue
     const item=cards.get(key)||{canvas:document.createElement('canvas'),time:0,roll:0,yaw:0,tilt:0,mx:0,my:0}
     tile.dataset.scene=key
     item.node=tile
     item.canvas.className='liveVista'
     item.canvas.setAttribute('aria-hidden','true')
     tile.prepend(item.canvas)
     const region=catalog?tile:tile.closest('.destination')
     region.onpointermove=e=>{
       const rect=region.getBoundingClientRect()
       item.mx=(e.clientX-rect.left)/rect.width-.5
       item.my=(e.clientY-rect.top)/rect.height-.5
     }
     if(catalog){
       tile.onpointerenter=()=>start(key)
       tile.onpointerleave=()=>{if(active===key)stop()}
       tile.onfocusin=()=>start(key)
       tile.onfocusout=()=>{if(active===key)stop()}
     }
     item.dirty=true;cards.set(key,item);updateSize.observe(tile)
   }
   queue()
 }
 function build(key,host){
   const activity=({games:'targets',challenges:'edge'})[key]||key
   const poses=[[ -27,70,10],[27,80,10],[0,120,20],[-27,162,30],[28,183,30],[0,233,40]]
   return range3D(host,{mode:games[activity].world||activity,activity,mini:{renderer,key:catalog&&key==='course'?'coast':key,tall:!catalog},remaining:158,hole:1,goal:150,edge:150,
    unit:prefs.unit,reduce:true,targets:isArcade(activity)?[]:poses.map(([x,y,base])=>({x,y,base,radius:17}))})
 }
 function tick(now){
   frame=0
   if(disposed)return
   const delta=Math.max(0,Math.min(.08,(now-began)*.001))
   began=now
   let running=false,created=false
   for(const [key,item] of cards){
     if(!item.node?.isConnected)continue
     const hover=active===key&&!prefs.reduce&&!dialog.open
     const moving=hover||item.roll>.001||Math.abs(item.yaw)+Math.abs(item.tilt)>.002
     if(!moving&&!item.dirty)continue
     if(!item.scene){
       if(created){running=true;continue}
       item.scene=build(key,item.node);created=true
     }
     if(hover)item.time+=delta
     item.yaw=prefs.reduce?0:item.yaw+((hover?item.mx:0)-item.yaw)*(1-Math.exp(-delta*8))
     item.tilt=prefs.reduce?0:item.tilt+((hover?item.my:0)-item.tilt)*(1-Math.exp(-delta*8))
     item.roll=prefs.reduce?0:item.roll+((hover?1:0)-item.roll)*(1-Math.exp(-delta*6))
     const w=item.node.clientWidth,h=item.node.clientHeight
     const dpr=Math.min(1.35,1360/Math.max(w,h),devicePixelRatio)
     if(w&&h)item.scene.paint?.(item.canvas,Math.round(w*dpr),Math.round(h*dpr),item.time,item.roll,item.yaw,item.tilt)
     item.dirty=false;running||=moving&&!prefs.reduce
   }
   if(running)queue()
 }
 function queue(){if(!frame&&!disposed)frame=requestAnimationFrame(tick)}
 function start(key){active=key;queue()}
 function stop(){active=null;queue()}
 mount()
 return {mount,start,stop,destroy(){
   disposed=true;cancelAnimationFrame(frame);updateSize.disconnect()
   for(const item of cards.values())item.scene?.destroy()
   cards.clear();renderer.dispose();renderer.forceContextLoss()
 }}
}
