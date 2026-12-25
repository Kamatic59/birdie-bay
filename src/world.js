// Birdie Bay • Desktop 3D range. World axes: +X right, -Z downrange. One unit = one yard.
const T=Bay3D, {mergeGeometries}=Bay3D
const TAU=Math.PI*2
const v=(x,y,z)=>new T.Vector3(x,y,z)
function range3D(host,{mode,targets=[],edge,unit,reduce,mini=null,remaining=365,hole=1,activity,goal}){
 let renderer
 try{renderer=mini?.renderer||new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'})}
 catch(e){if(!mini)host.innerHTML='<div class="requires">This 3D view needs WebGL 2. Enable hardware acceleration in your desktop browser.</div>';return {destroy(){},point(){},playShot(shot,color,finish){queueMicrotask(()=>finish?.())},view(){},resize(){}}}
 if(!mini)host.append(renderer.domElement)

 let seed=300,rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(42,1,1,1500),gl=renderer.domElement
 const arcade=isArcade(activity)
 const tropical=mode==='targets',desert=mode==='drive',rim=mode==='edge'
 const practice=mode==='practice',course=mode==='course',inland=practice||course
 const pin=course?Math.max(10,Math.min(600,Number(remaining)||10)):0
 if(course)seed+=hole*601
const golden=activity==='gold',twilight=activity==='zone'||activity==='ladder'
 const warm=practice||course||golden||desert
 const air=twilight?0xff9783:desert?0xffb058:warm?0xffda93:0xbde8ee
 const upper=twilight?0x452573:desert?0xe55335:warm?0x477eab:0x046398
 const mid=twilight?0xd7648a:desert?0xff8548:warm?0xffa468:0x40b9db
 const inkTime={value:0}
 host.style.background='#0d3a50'
 scene.fog=new T.Fog(air,170,1160)
 scene.add(new T.HemisphereLight(twilight?0xffceed:0xfff8ed,0x55729a,1.29))
 const light=new T.DirectionalLight(twilight?0xffc782:warm?0xffde8d:0xffecb5,3.05)
 // A world-space sky. Angular gradients stay aligned when the camera orbits.
 const skyMat=new T.MeshBasicMaterial({side:T.DoubleSide,depthWrite:false,fog:false})
 skyMat.onBeforeCompile=s=>{
   for(const [key,value] of Object.entries({inkSky:upper,inkMid:mid,inkLow:air}))s.uniforms[key]={value:new T.Color(value)}
   s.uniforms.sunBearing={value:new T.Vector3(course?.174:desert?-.34:-.405,twilight?.072:course?.062:desert?.085:.105,-1)}
   s.vertexShader='varying vec3 bearing;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n bearing=position;')
   s.fragmentShader=`
     float mistHash(vec2 c){vec3 a=fract(vec3(c.xyx)*vec3(.1031,.1153,.1099));a+=dot(a,a.yzx+19.91);return fract((a.x+a.y)*a.z);}
     float mist(vec2 p){
       vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
       return mix(mix(mistHash(i),mistHash(i+vec2(1,0)),f.x),mix(mistHash(i+vec2(0,1)),mistHash(i+vec2(1)),f.x),f.y);
     }
   `+'uniform vec3 inkSky, inkMid, inkLow, sunBearing; varying vec3 bearing;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 ray=normalize(bearing);
     float h=ray.y;
     vec3 col=mix(inkLow,inkMid,smoothstep(-.04,.14,h));
     col=mix(col,inkSky,smoothstep(.038,.29,h));
     vec2 st=ray.xy*vec2(7.5,17.);
     float billow=mist(st)*.57+mist(st*2.3)*.24+mist(st*4.3)*.12+mist(st*9.)*.07;
     float cloud=smoothstep(.48,.76,billow)*smoothstep(.01,.15,h)*(1.-smoothstep(.26,.50,h));
     col=mix(col,mix(vec3(.96,.58,.31),vec3(1.,.96,.79),smoothstep(.48,.66,billow)),floor(cloud*6.)/6.);
     float r=distance(ray,normalize(sunBearing));
     col+=vec3(.60,.29,.07)*exp(-10.*r);
     col=mix(col,vec3(1.,.91,.55),1.-smoothstep(.041,.043,r));
     outgoingLight=col;
     #include <opaque_fragment>
   `)
 }
 const sky=new T.Mesh(new T.SphereGeometry(1250,36,24),skyMat);sky.renderOrder=-5;scene.add(sky)

 const center=arcade?121:course?pin/2:rim?edge/2:desert||practice?182:141
 light.position.set(-209,204,64-center);light.target.position.set(0,0,-center)
 scene.add(light,light.target)
 // Bake the static scene once. Tiny wind and water animations do not invalidate its shadow map.
 const extent=arcade?91:course?Math.max(124,pin*.55+55):rim?160:desert||practice?236:203
 light.castShadow=true;light.shadow.mapSize.set(mini?768:2048,mini?768:2048)
 Object.assign(light.shadow.camera,{left:-extent,right:extent,bottom:-extent,top:extent,near:45,far:705})
 light.shadow.camera.updateProjectionMatrix()
 light.shadow.bias=-.00016;light.shadow.normalBias=.22
 renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
 const solids=[],signs=[],drifters=[],flags=[],spinners=[],gondolas=[]
 const mat=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide})
// Ink shadows, stippled turf, moving water and paper tooth sit on the actual surfaces.
 mat.onBeforeCompile=s=>{
   s.uniforms.bayClock=inkTime
   s.vertexShader='varying vec3 coursePoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n coursePoint=(modelMatrix*vec4(position,1.)).xyz;')
   s.fragmentShader=`varying vec3 coursePoint;
     uniform float bayClock;
     float fleck(vec2 p){
       vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1153,.1099)); a+=dot(a,a.yzx+19.91);
       return fract((a.x+a.y)*a.z);
     }
     float dappling(vec2 p){
       vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
       return mix(mix(fleck(a),fleck(a+vec2(1,0)),f.x),mix(fleck(a+vec2(0,1)),fleck(a+vec2(1)),f.x),f.y);
     }\n`+s.fragmentShader.replace('#include <opaque_fragment>',`
       vec3 p=coursePoint;
       float grit=fleck(gl_FragCoord.xy);
       vec3 alb=diffuseColor.rgb;
       bool turf=alb.g>alb.r*1.12&&alb.g>alb.b*1.6;
       if(turf){
         float grain=dappling(p.xz*.49)*.12+dappling(p.xz*.072)*.17;
         float blade=grit*.23+fleck(floor(p.xz*vec2(18.,11.)))*.12;
         outgoingLight*=.71+grain+blade;
         float penumbra=smoothstep(25.,68.,abs(p.x)+sin(p.z*.095)*10.);
         outgoingLight=mix(outgoingLight,outgoingLight*vec3(.41,.69,.84)+vec3(.0,.025,.025),penumbra);
       }
       if(p.y< -10.24 && alb.b>alb.r*2. && alb.g>alb.r*2.){
         vec2 q=p.xz*vec2(.095,.85);
         float chop=dappling(q+vec2(bayClock*.24,bayClock*.17));
         float wake=dappling(q*vec2(.57,.4)-vec2(bayClock*.18,0.));
         outgoingLight=mix(vec3(.003,.108,.229),vec3(.004,.48,.55),chop*.41+wake*.47);
         outgoingLight+=vec3(.85,.96,.93)*smoothstep(.77,.90,chop*.65+wake*.35);
       }
       outgoingLight=outgoingLight*vec3(.98,1.,1.02)+vec3(.001,.007,.018)*(.9-outgoingLight.g);
       outgoingLight*=.965+.07*grit;
       #include <opaque_fragment>
     `)
 }

 const block=new T.BoxGeometry(),rock=new T.DodecahedronGeometry(1),gem=new T.IcosahedronGeometry(1)
 function assemble(src,c,x,y,z,dx=1,dy=1,dz=1,rx=0,ry=0,rz=0){
   const g=src.index?src.toNonIndexed():src.clone()
   g.deleteAttribute('uv')
   const rgb=new T.Color(c),a=new Float32Array(g.attributes.position.count*3)
   for(let i=0;i<a.length;i+=3)rgb.toArray(a,i)
   g.setAttribute('color',new T.BufferAttribute(a,3))
   g.scale(dx,dy,dz);g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z)
   solids.push(g);return g
 }
 function merge(from=0){
   const gs=solids.splice(from)
   const geo=mergeGeometries(gs)
   const mesh=new T.Mesh(geo,mat)
   scene.add(mesh);gs.forEach(g=>g.dispose());return mesh
 }
 const box=(x,y,z,X,Y,Z,c,rot=0)=>assemble(block,c,x,y,z,X,Y,Z,0,rot)
 const cyl=(x,y,z,a,b,h,c,n=12,rz=0)=>assemble(new T.CylinderGeometry(a,b,h,n),c,x,y,z,1,1,1,0,0,rz)
 const ball=(x,y,z,s,c,sy=s,sz=s)=>assemble(rock,c,x,y,z,s,sy,sz,0,rand()*TAU)
 function shade(x,z,rx,rz,y=.035,c=0x64ad38){
  assemble(new T.CylinderGeometry(1,1,.025,14),c,x,y,z,rx,1,rz)
 }
 function quad(c,a,b,d,e){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...d,...a,...d,...e],3))
   g.computeVertexNormals();assemble(g,c,0,0,0)
 }
 function strut(a,b,r,c){
   const dir=v(...b).sub(v(...a)),len=dir.length()
   const g=assemble(block,c,0,0,0,r,r,len)
   g.rotateX(-Math.asin(dir.y/len));g.rotateY(Math.atan2(dir.x,dir.z))
   g.translate(...a.map((u,i)=>(b[i]+u)*.5))
 }
 const label=(x,y,z,text,cls='',idx=-1)=>{
   if(mini)return
   const el=document.createElement(idx<0?'div':'button')
   el.className='world-label '+cls;el.innerHTML=text
   if(idx>=0){
     el.type='button'
     const points=el.querySelector('b')?.textContent
     el.setAttribute('aria-label','Zoom in on '+(points?points+'-point ':'')+'target at '+el.querySelector('span').textContent)
     el.onclick=()=>view('focus',idx)
   }
   host.append(el);signs.push({pos:v(x,y,z),el,idx})
 }
 const fmt=n=>Math.round(unit==='m'?n*.9144:n)+' '+unit
 const grass=warm?[0x98ac32,0xb2c33c,0x91a533,0xa9bc3d]:[0x78ae36,0x9bc33b,0x72a537,0x90bc34]
 const end=course?pin+112:rim?edge:desert?435:practice?405:337
// Ridgelines are rings of triangulated rock with offset spurs and snowfields.
 box(0,practice?-.8:-11,-180,2200,1,1920,practice?0x507c36:desert?0xf3a35b:0x068bbc)
 for(let row=0;row<3;row++){
   const units=128,dist=480+row*123
   const layer=[]
   for(let j=0;j<units;j++){
     const a=j*TAU/units,u=Math.sin(a),w=Math.cos(a)
     const s=Math.pow(.5+.5*Math.cos(9*a+row*2.1-.82),2)
     let h=(34+28*row+rand()*27+65*s)*(rim?.97:desert?.55:practice?.56:.67)
     if(tropical||course)h*=.04+.9*Math.min(1,Math.abs(u-.08)*2.92)
     if(rim)h*=.49+.46*Math.abs(Math.sin(a*6+row*.33));if(desert)h=Math.floor(h/22)*22
     const r=dist+rand()*54+(rim?42:0)
     const spur=(rh,da,Y)=>[(r*rh)*Math.sin(a+da),Y,-(r*rh)*Math.cos(a+da)-end*.34]
     layer.push([spur(.75,0,-15),spur(.82,(rand()-.5)*.1,h*.19),spur(.925,(rand()-.5)*.04,h*.56),spur(.98,0,h*(.72+rand()*.19)),spur(1,.014,h)])
   }
   for(let i=0;i<units;i++)for(let k=0;k<4;k++){
     const A=layer[i],B=layer[(i+1)%units]
     const stone=desert?[0x70303a,0x99312c,0xc14928,0xe86832]:rim?[0x103556,0x174770,0x295e9e,0x488dbe]:[0x0e6167,0x166671,0x19638a,0x317aa4]
     const tone=rim&&k>1&&A[k][1]>76?0xfff3ec:stone[k]
     quad(tone,A[k],B[k],B[k+1],A[k+1])
   }
 }
 // Chunky island cutaway, fairway, grass stripes and softer rough.
 const width=desert?124:93
 if(course&&hole!==2){box(-22,-6,(14-end)/2,162,11.2,end+14,0x967459)}else box(0,-6,(14-end)/2,width*2+4,11.2,end+14,desert?0xc37737:0x967459)
 box(course&&hole!==2?-22:0,-1.1,(15-end)/2,course&&hole!==2?158:width*2,1.97,end+15,desert?0xfdbb54:inland?0x488638:0x608926)
 // Cross-cut the fairway and darken the apron. Keep the landing lane unobstructed.
 box(course&&hole!==2?-8:0,-.44,(14-end)/2,course&&hole!==2?126:138,.8,end+14,0x437d42)
 if(!course)for(let i=-6;i<6;i++){
   const x=5+i*10
   for(let j=-1;j*15<end;j++){
     const a=j*15,b=Math.min(end,a+15)
     quad(grass[(i+6)%2+2*((j+1)%2)],[x-5,0,-a],[x+5,0,-a],[x+5,0,-b],[x-5,0,-b])
   }
 }
 function pine(x,y,z,s){
   cyl(x,y+2*s,z,.46*s,.7*s,4*s,0x6c432d,7)
   for(let j=0;j<3;j++)cyl(x,y+(4+2.15*j)*s,z,0,(3.6-j*.64)*s,6*s,[0x073f43,0x075849,0x208053][j],8)
 }
 function palm(x,y,z,s,sign){
   const k=.69*sign*s
   for(let j=0;j<7;j++)cyl(x+k*j*.52,y+(j+.5)*1.4*s,z,.59*s,.7*s,s*1.57,j%2?0xaf6330:0x854827,7,-sign*.25)
   x+=k*3.6;y+=9.8*s
   for(let j=0;j<9;j++){
     const a=j*2.4,cs=Math.cos(a),sn=Math.sin(a),up=j%2
     const l=(m,h,w=0)=>[x+(m*cs+sn*w)*s,y+h*s,z+(m*sn-cs*w)*s]
     const tip=l(6.65,-1.4+3*up),left=l(3.4,1+2*up,-1.43),right=l(3.4,1+2*up,1.43),peak=l(3,1.85+up*2)
     quad(up?0xb6d430:0x338128,l(0,0),left,tip,peak)
     quad(up?0x629a28:0x045639,l(0,0),peak,tip,right)
   }
   for(let j=0;j<3;j++)ball(x+s*(j-1)*.7,y-.2*s,z+.5*s,s*.62,0x713a21)
 }
 function cactus(x,y,z,s){
   cyl(x,y+3*s,z,.86*s,.94*s,7*s,0x2a7344,7)
   ball(x,y+6.5*s,z,s*.85,0x2ca45a)
   for(let d of [-1,1]){
    const h=y+(2.2+d*.55)*s
    strut([x,h,z],[x+2.1*d*s,h+s*.4,z],s*1.07,0x296431)
    cyl(x+2.1*d*s,h+1.1*s,z,.55*s,.65*s,s*2.8,0x64922d,8)
   }
   if(rand()<.27)ball(x,y+7.5*s,z,.52*s,0xff444d)
 }
 const tree=desert?cactus:tropical?palm:pine
 if(!inland)for(const d of [-1,1]){
   for(let i=0;i<37;i++){
     const z=-end*(i+.44)/37,x=d*(76+rand()*10),size=.6+rand()*1.35
     if(rand()<(desert?.14:tropical?.12:.28)&&(rim||(-z<80||-z>234))){
       shade(x+size*2.5,z-2,5*size,2.3*size,-.076,desert?0xd98138:0x368f37)
       tree(x,-.1,z,size*(tropical?.93:1.24),tropical?d:-d)
     }
     for(let j=0;j<1;j++){
       const xx=x+(rand()-.5)*12,zz=z+rand()*5-2
       ball(xx,.3,zz,1.7+rand()*2.8,desert?[0xbd5e32,0xe88f43,0xf2a44a][j]:[0x0b5843,0x277632,0x84ad25][j],1.4+rand()*2.5,2.4)
     }
     if(i%3===0&&(rim||-z<80||-z>231))assemble(gem,desert?0xab4733:0x81949f,x-5*d,1,z,4.5,3+rand()*3,3.2,.55,rand(),.17)
     ball(92*d,-5,z,9,0x9c8066,6,10)
   }
   for(let i=0;i<15;i++){
    const x=d*(153+rand()*114),z=-15-i*32
    const s=rand()*35+21
    if(desert){
     cyl(x,s*.21-8,z,s*.66,s*1.37,s*.96,0xc75830,8)
     cyl(x,s-.35*s,z,s*.53,s*.64,s*.83,0xd46237,8)
     cyl(x,s,z,s*.56,s*.55,5,0xf18132,8)
    }else{
     cyl(x,-5,z,s,s*1.11,16,0x52453f,9)
     cyl(x,3,z,s*.91,s,2,0x558a25,9)
     for(let k=-1;k<=1;k++)tree(x+s*k*.5,4,z,1+rand()*1.5,-d)
    }
   }
 }
const navy=0x051e37,ivory=0xfff0c9,cyan=0x1fdbec
 const festival=[0xff3c24,0xfab80f,0x067477,0xdec05b,0xf14325,0xff883d]
 // Plant only the perimeter. The stem and folded leaf share a single pierced silhouette.
 function rosette(x,y,z,r,bloom){
   for(let j=0;j<9;j++){
     const a=j*2.4,w=Math.sin(a),u=Math.cos(a),ht=r*(.5+rand())
     const at=(l,h,b=0)=>[x+l*r*u+b*r*w,y+h*ht,z+l*r*w-b*r*u]
     quad(j%2?0x0e7049:0x739c21,at(0,0),at(.42,.57,-.22),at(.86,1),at(.48,.68))
     quad(0x084736,at(0,0),at(.48,.68),at(.86,1),at(.42,.57,.22))
   }
   if(bloom){
     const col=desert||rim?0xffc02a:0xff3918
     for(let j=0;j<5;j++)assemble(gem,col,x+r*.24*Math.sin(j*1.257),y+r*(1+.24*Math.cos(j*1.257)),z,r*.23,r*.23,r*.13)
     ball(x,y+r,z+.12*r,.114*r,0xffcb10)
   }
 }
 for(let side of [-1,1]){
   const spacing=mini?14:9
   for(let j=0;j<end-4;j+=spacing){
     const z=course?-pin+Math.floor(pin/spacing)*spacing-j:-j
     const x=side*((course?50:62)+Math.sin(j*.071+side)*4.5+rand()*6)
     ball(x,-.7,z,6+rand()*6,desert?0xd5602d:0x3b763a,1+rand()*3.4,9)
     if(rand()<.45)ball(x+side*3,1,z-1,3+rand()*4,desert?0xa84226:rim?0x3e5a5e:0x5f7242,rand()*5+3,5)
     if(rand()<.69)rosette(x-side*4,1,z+rand()*6,1.6+rand()*2.6,rand()<.56)
     if(!mini&&rand()<.42)rosette(x-side*6,0,z+3,1+rand()*2,true)
     if(rand()<(desert?.08:.18)&&!rim&&!(tropical&&z< -175)){
       if(inland&&hole!==3)ball(x+side*7,7,z,2.4,0x164633,11,2.3)
       else tree(x+side*7,0,z,1.4+rand(),-side)
     }
   }
 }
 if(tropical){
   for(let side of [-1,1]){
     const x=side*79,z=-152
     if(golden){if(side===1)lodge(x,z,1.0,0xaf3a25);else palm(x,0,z,2.4,1)}
     else{
       for(let k=-1;k<=1;k++){
         const roof=z+k*19
         for(let i=0;i<16;i++)assemble(new T.CylinderGeometry(.32,11,9,1,1,true,i*TAU/16,TAU/16),i%2?ivory:0xf43115,x,14,roof)
         for(const d of [-1,1])for(const e of [-1,1])cyl(x+6*d,5,roof+6*e,.26,.36,10,0x844b21)
         cyl(x,1.21,roof,10,10,2.43,0x9d5120)
       }
     }
   }
 }
 if(course){
   const x=102,z=-pin-156
   ball(x,-8,z,46,0x41594b,17,38)
   for(let k=0;k<5;k++)cyl(x,11+k*4,z,4.3-k*.41,4.71-k*.41,4,k%2?0xd62725:ivory,14)
   cyl(x,29.2,z,4.2,4.2,.8,navy);cyl(x,31.2,z,2.2,2.2,3.3,0xffcb25)
   cyl(x,34,z,0,3.8,3.8,0xdd2f20)
 }

 // Wind pennants made of two-tone triangles.
 function flag(x,y,z,s,color,dir=1){
   cyl(x,y+3*s,z,.082*s,.111*s,6*s,0xfff8da,8);ball(x,y+6*s,z,.16*s,0xfff8e3)
   const a=solids.length
   const hem=(t,low)=>[t*3.6*s*dir,(Math.sin(t*TAU)*.14-.81*t-(low?1.88*(1-t):0))*s,Math.sin(t*5)*.32*s]
   for(let j=0;j<10;j++)quad(color,hem(j/10,0),hem(j/10,1),hem((j+1)/10,1),hem((j+1)/10,0))
   box(.3*s*dir,-.89*s,.055*s,.22*s,1.53*s,.2*s,ivory)
   const f=merge(a);f.position.set(x,y+5.9*s,z);flags.push(f)
 }

 // Inland holes use a green-relative coordinate system. Trees and sand traps stay
 // anchored to the same green as the lie moves forward after a measured shot.
 function oak(x,z,s,autumn=false){
   const leaves=autumn?[0xf48928,0xffbf12,0xc75424,0xf9ac34]:[0x397233,0x8ca426,0x134637,0xc9be38]
   cyl(x,3*s,z,.63*s,.92*s,6.6*s,0x7b522f,7)
   ball(x,7*s,z,4.2*s,leaves[0])
   for(let d of [-1,1])ball(x+d*2.56*s,6.46*s,z+1.1*s,2.95*s,leaves[d===1?1:2])
   ball(x-.73*s,9.13*s,z,2.87*s,leaves[3])
   if(course&&hole===1){
     for(let j=0;j<7;j++){
       const a=j*2.4
       ball(x+Math.sin(a)*3.5*s,(7+Math.sin(3*a)*1.8)*s,z+3.1*s,s*.41,j%3?0xfe3613:0xfacd00)
     }
   }
 }
 function mill(x,z,scale){
   const s=scale
   cyl(x,9*s,z,5.2*s,8.4*s,18*s,ivory,14)
   cyl(x,17*s,z,6*s,6.6*s,2*s,0xd4462b,14)
   cyl(x,22*s,z,0,7.2*s,8*s,0xff5834,14)
   box(x,3*s,z+8*s,3*s,6*s,.8*s,0x7b361e)
   for(let d of [-1,1])box(x+d*3.5*s,10*s,z+5.42*s,1.72*s,2.88*s,.94*s,navy)
   const mark=solids.length
   for(let j=0;j<4;j++){
     const theta=TAU*j/4
     const pp=(r,w)=>[(Math.sin(theta)*r+Math.cos(theta)*w)*s,(Math.cos(theta)*r-Math.sin(theta)*w)*s,0]
     strut(pp(0,0),pp(12,0),s*.50,0x532415);strut(pp(2,.83),pp(12,3.15),s*.26,0x642a16)
     quad(ivory,pp(2,.1),pp(12,.1),pp(12,3.15),pp(2,.83))
     for(let k=3;k<=12;k++)strut([...pp(k,0).slice(0,2),.25*s],[...pp(k,k*.26).slice(0,2),.25*s],s*.17,0x8a3920)
   }
   ball(0,0,0,1.44*s,0xfc441b)
   const rotor=merge(mark);rotor.position.set(x,17.5*s,z+7.7*s)
   spinners.push([rotor,.00041])
 }
 function lodge(x,z,s,roof){
   const timber=0x925431
   box(x,5*s,z,35*s,10*s,13*s,ivory)
   for(const d of [-1,1]){
     assemble(block,roof,x,12*s,z+d*4*s,39*s,1.25*s,9.2*s,d*.38,0,0)
     box(x+d*12*s,13*s,z,2.5*s,8*s,2.4*s,timber)
   }
   box(x,5.7*s,z+7*s,37*s,1*s,7.5*s,timber)
   for(let j=-4;j<=4;j++){
     const xx=x+j*4*s
     for(let i=0;i<2;i++)box(xx,(3+i*5)*s,z+6.67*s,2.84*s,3.27*s,.34*s,0x2b6388)
     box(xx,2.75*s,z+10*s,.46*s,5.6*s,.46*s,ivory)
   }
   box(x,14*s,z,6*s,7*s,6*s,ivory)
   box(x,15.35*s,z+3.19*s,3.5*s,1.8*s,.4*s,navy)
   assemble(new T.CylinderGeometry(.02,6*s,5*s,4),roof,x,20*s,z,1,1,1,0,Math.PI/4)
 }
 function bunker(x,z,r,w){
   const oval=(y,xs,zs,c)=>{
     const spot=t=>{
       const pinch=1-.39*Math.max(0,Math.cos(t*2+.33))**3+.12*Math.sin(t*3+.9)
       return [x+xs*Math.cos(t)*pinch,y,z+zs*(Math.sin(t)+.29*Math.cos(t))]
     }
     for(let j=0;j<42;j++)quad(c,[x,y,z],spot(j*TAU/42),spot((j+1)*TAU/42),[x,y,z])
   }
   oval(.025,r+1.1,w+1.1,0x31883b)
   oval(.053,r+.22,w+.22,0xba8333)
   oval(.08,r,w,0xffdd8a)
   oval(.104,r*.89,w*.81,0xffecae)
 }
 if(inland){
   const base=course?-pin:-330
   if(course){
     const section=(d,t)=>{
       const radius=28.5+5.5*Math.sin(d*.039+hole)+2.5*Math.sin(d*.097)
       const drift=6*Math.sin(d*.027+hole)*Math.min(1,Math.abs(d)/55)
       return [drift+t*radius,0,base+d]
     }
     for(let j=-6;j<64;j++){
       const a=10*j,b=a+10
       if(a>pin+40)break
       for(let k=-6;k<6;k++){
         const i=k/5,o=(k+1)/5
         const tint=k===-6||k===5?0x6d9826:grass[(j+6)%2+(k%2===0?2:0)]
         quad(tint,section(b,i),section(b,o),section(a,o),section(a,i))
       }
     }
     const smoothDisc=(r,y,top)=>cyl(0,y,base,r,r,.035,top,64)
     smoothDisc(16,.051,0x277442)
     smoothDisc(15.5,.088,0x3ac154)
     smoothDisc(14,.126,0xbedd4d)
     for(let j=-6;j<6;j+=2){
       const a=14*j/6,b=14*(j+1)/6
       const w=z=>Math.sqrt(Math.max(0,196-z*z))
       quad(0xafcf3c,[-w(b),.164,base+b],[w(b),.164,base+b],[w(a),.164,base+a],[-w(a),.164,base+a])
     }
     smoothDisc(.69,.174,ivory);smoothDisc(.54,.207,navy)
     const scale=1.1+Math.min(1,pin/180)*.72
     flag(0,.19,base,scale,0xff2844)
     label(0,6.38*scale+.48,base,'Green · '+fmt(pin),'edge-tag')
     const direction=hole===2?-1:1
     bunker(-25*direction,base+6,6.82,5.1)
     bunker(25*direction,base-10,5.7,7.6)
     bunker(27*direction,base+29,6.3,4.7)
     for(let k=0;k<4;k++){
       const dx=(k%2?-1:1)*direction
       if(103+k*107<pin-18)bunker(dx*(32+k*1.5),base+103+k*107,7.3,12)
     }
     if(hole===2)mill(92,base-63,1.32)
     else lodge(hole===1?-103:103,base-65,1.28,hole===1?0xde4e32:0x086fc2)
     if(hole===3)mill(-92,base-103,1.15)
   }else{
     // Distance flags flank the range. Only painted markings cross the lane.
     const marks=[25,50,75,100,150,200,250,300,350].map((d,i)=>[d,i%2?54:-54])
     for(const [d,x] of marks){
       const s=.86+Math.min(d,300)*.0026
       flag(x,.03,-d,s,0xff283c,Math.sign(x)||1)
       label(d<75?Math.sign(x)*(d===25?25:35):x,6.2*s+.95,-d,fmt(d),'yard')
       for(let j=-12;j<=12;j++)if(Math.abs(j)>2)box(j*4.45,.041,-d,2,.085,.36,0xefffe4)
       for(const side of [-1,1]){
         const xx=59*side
         box(xx,.87,-d,.99,1.8,.99,ivory)
         box(xx,2.03,-d,1.03,.63,1.03,0xfe312b)
       }
     }
     mill(89,-197,1.76)
     lodge(-108,-248,1.54,0xef4836)
   }
   for(const d of [-1,1]){
     for(let j=0;j<(course?63:38);j++){
       const z=base-27+j*10.8,x=d*((course?68:78)+rand()*15)
       const s=.77+rand()*.88
       if(z>22||course&&d>0&&hole!==2||rand()<.25)continue
       if(practice&&Math.abs(z-(d>0?-212:-248))<31)continue
       if(course&&hole===3&&j%2===0)palm(x,0,z,s,-d)
       else if(j%3===1)pine(x,0,z,s*1.36)
       else oak(x,z,s,course&&hole===2)
       ball(x-4*d,.4,z+2,3.3,0x88d336,2.4,3.5)
       ball(x-6*d,.4,z-3,2.15,0x279447)
     }
   }
   for(let j=-10;j<=(course?-1:10);j++)oak(j*8,-end-1+rand()*12,1.2+rand()*.85,hole===2)
   for(const d of [-1,1]){
     for(let j=0;j<12;j++){
       if(course&&d===1&&hole!==2)continue
       const x=d*(198+rand()*47),z=base+j*62-50
       const y=15+rand()*12
       assemble(rock,j%2?0x68be4a:0x4dae45,x,-5,z,55,y,72)
       for(let i=-1;i<=1;i++)pine(x+i*13,y*.68-8,z+i*9,1+rand()*.7)
     }
   }
   if(course&&hole===3){
     const at=solids.length
     for(let j=0;j<12;j++)assemble(new T.SphereGeometry(9,2,8,j*TAU/12,TAU/12,0,2.68),j%2?ivory:0xff613a,0,0,0,1,1.12,1)
     cyl(0,-10,0,4,2,4,0xffab1f);box(0,-13,0,3.4,3,3.4,0x784320)
     const m=merge(at);m.position.set(116,42,base-107);drifters.push([m,42])
   }
 }
 if(rim){
   const z=-edge
   if(activity==='zone'){
     box(0,.063,z+6.5,120,.062,7,0x21d9c0)
     box(0,.067,z+2,120,.068,3,0xffd934)
     box(0,.103,z+10,120,.048,.52,0xfffff2)
   }
   // Alpine tramway and chalet stations. Cables are behind the lake, outside the landing lane.
   const rail=z-116
   for(let s of [-1,1]){
     for(let j=0;j<19;j++){
       const xx=s*(55+j*8+rand()*3),zz=rail-91+Math.sin(j*.41)*14
       const ht=10+Math.sin(j*.27)*5+rand()*5
       ball(xx,-8,zz,18,0x153e43,ht,22)
       pine(xx,ht*.78-8,zz,.75+rand()*.79)
       pine(xx+s*3,ht*.76-8,zz+4,.65+rand()*.76)
     }
   }
   for(const side of [-1,1]){
     const x=112*side
     cyl(x,-9,rail,27,45,43,0x588097,9)
     cyl(x,14,rail,25,28,4,0x42b252,9)
     box(x,21,rail,25,11,17,0x945238)
     box(x,24.6,rail+.1,26,3,17.4,0x163e68)
     for(let j=-3;j<=3;j++)box(x+j*3.52,24.6,rail+9,.4,3,.5,ivory)
     for(const d of [-1,1])assemble(block,0xf74d3b,x+d*7,29,rail,16.8,1.5,20,0,0,-d*.41)
     for(let k=0;k<7;k++)pine(x+side*(12+rand()*10),16,rail-12+k*4,.74+rand()*.92)
     for(const j of [-1,1])box(x+j*3,32,rail,1,16,1,navy)
     box(x,40,rail,9,1.5,9,navy)
     for(let i=0;i<10;i++)ball(x+side*(i*4-18),-9,rail+26+rand()*5,3+rand()*4,0x758197)
     const at=solids.length,col=side===1?0xe73233:0xffad09
     cyl(0,2,0,6.5,5.5,4,col,8);cyl(0,.27,0,5.6,5.2,.64,navy,8);cyl(0,4.2,0,6.45,6.5,.44,ivory,8)
     cyl(0,6.5,0,5.7,6.3,4.6,0x11345b,8)
     for(let k=0;k<8;k++){const a=k*TAU/8;strut([6.3*Math.sin(a),4,6.3*Math.cos(a)],[5.7*Math.sin(a),9,5.7*Math.cos(a)],.47,ivory)}
     cyl(0,9.5,0,4.7,6.45,1.7,col,8)
     box(0,12,0,.81,4,.81,navy)
     box(0,14,0,3,1,1,navy)
     const cab=merge(at)
     cab.position.set(72*side,26,rail+3*side)
     gondolas.push([cab,side*1.44])
     box(0,40,rail+3*side,224,.42,.46,navy)
   }
   for(let j=0;j<41;j++){
     box((rand()-.5)*178,-10.35,z-19-rand()*86,1+rand()*5,.12,.7,j%3?0x5be6f9:0xfaffff)
   }
   // Two crossing sailboats leave a split wake.
   for(const side of [-1,1]){
     const x=side*(edge===75?61:48),b=z-(side>0?70:82)
     for(const d of [-1,1])box(x-d*3,-10.19,b+4,1,.12,10,0xe9ffff,-d*.42)
     cyl(x,-9,b,5,3,2.7,0xfff1cc,7)
     box(x,2,b,.35,21,.35,navy)
     for(const d of [-1,1]){
       const p=[x+d*.5,-6,b]
       quad(d===1?ivory:side===1?0xff533e:0xffc732,p,[x+d*.5,10-d*2,b],[x+d*6,-5,b],p)
     }
   }
if(activity!=='zone'){
   for(let j=-22;j<22;j++)for(let k=0;k<2;k++)box(4*j+2,.085,z+1+k*2,4,.16,2,(j+k)%2?ivory:0x041728)
   box(0,.08,z+4.1,176,.18,.35,navy)
   }else{
     box(0,.135,z+1.5,120,.05,3,0xffc200)
     box(0,.14,z+3,120,.06,.22,ivory)
     box(0,.14,z+10,120,.06,.35,ivory)
     for(let d of [-1,1])for(let j=0;j<3;j++)box(60*d,.14,z+1+j*4,1,.1,2,navy)
   }
   for(const d of [-1,1])flag(d*50,.2,z+2,2.8,0xff2510,d)

   for(let i=-8;i<=8;i++)assemble(rock,0x7d7b6d,i*10,-6,z+5,9,5.8,7,rand(),rand())
   label(0,6,-edge,(activity==='zone'?'Safe zone · ':'Edge · ')+fmt(edge),'edge-tag')
   for(let d=50;d<edge-20;d+=50)for(const sign of [-1,1]){
     for(let j=5;j<15;j++)box(j*4*sign,.025,-d,2,.05,.45,0xe7ffbb)
     label(sign*50,1,-d,fmt(d),'yard')
   }
 }
 if(desert){
   if(activity==='ladder'){
     const at=solids.length
     box(0,.16,-goal,110,.18,3,0xffda08)
     for(let j=-13;j<=13;j++)box(j*4,.26,-goal,2,.04,1.35,0x0c3857)
     for(const d of [-1,1]){cyl(55*d,6,-goal,.42,.55,12,navy);box(55*d,12,-goal,3.3,6,1,0xffce08);box(55*d,12,-goal,3.5,.6,1.1,navy)}
     const stripe=merge(at)
     label(0,5,-goal,'Goal · '+fmt(goal),'goal-tag')
     const guide=signs.at(-1)
     host._moveLine=n=>{
       stripe.position.z=goal-n
       guide.pos.z=-n;guide.el.textContent='Goal · '+fmt(n)
       render()
     }
   }
   // Sandstone arch and wind farm at the far end of the canyon.
   for(const d of [-1,1]){
     for(let j=0;j<5;j++){
       const w=(5-j)*5.4+15
       cyl(d*(61-j*2.5),j*12.5,-end-68,w-4,w,17,[0x8d4035,0xd36634,0xec8542,0xd4633b,0xf7984e][j],9)
     }
     for(let i=0;i<(activity==="ladder"?2:0);i++){
       const x=d*(107+i*43),h=39+i*3,z=-323-i*26
       cyl(x,h*.5,z,1.15,2.6,h,0xffeed1,9)
       const at=solids.length
       for(let j=0;j<3;j++){
         const a=TAU*j/3,pt=(m,w)=>[Math.cos(a)*m+Math.sin(a)*w,Math.sin(a)*m-Math.cos(a)*w,0]
         quad(0xfffefa,pt(0,1.4),pt(7,2.2),pt(21,1.1),pt(8,-1.7))
         quad(0xff5546,pt(21,1.1),pt(18,.44),pt(18,1.32),pt(21,1.1))
       }
       ball(0,0,1,2.6,0xf45336)
       const blades=merge(at);blades.position.set(x,h,z+2.5)
       spinners.push([blades,.00023+i*.000026])
     }
   }
   for(let j=-3;j<=3;j++){
     const base=55-j*j*1.35
     assemble(rock,0xcf5e35,j*14,base,-end-67,24,10,22,0,j*.08,0)
     assemble(rock,0xf48c43,j*14,base+7,-end-67,22,6,21,0,j*.09,0)
   }
   if(activity==='ladder')for(let j=0;j<23;j++)for(let d of [-1,1]){
     const x=d*33,z=-45-12*j
     quad(ivory,[x-1.4,.082,z],[x+1.4,.082,z],[x,.082,z-3],[x-1.4,.082,z])
   }
   else if(!arcade)for(let j=0;j<3;j++){
     for(const d of [-1,1]){
       const x=8*d,z=-66-9*j
       box(x,.055,z,17.9,.1,2.5,j===2?0xffda30:0xf7ffcc,-d*.43)
     }
   }
   for(let d=50;!arcade&&d<=400;d+=50){
     for(let i=-16;i<17;i++)box(i*4,.025,-d,2.5,.05,.74,0xfdffe8)
     for(let j of [-1,1]){
       flag(j*54,0,-d,1.52,d%100?0xffd42c:0xf94514,j)
       if(d<=300) label(j*49,1,-d,fmt(d),'yard')
     }
   }
 }
 if(tropical){
   // Warm timber decks on stone pilings just beyond the out-of-play line.
   for(const side of [-1,1]){
     const start=side*79
     for(let i=0;i<23;i++){
       box(start,.27,-118-i*3,24,.45,2.99,i%2?0x915032:0xa96537)
       if(i%3===0)for(const d of [-1,1]){
          cyl(start+d*11,.6,-118-i*3,.43,.55,5,0x5b341c)
          cyl(start+d*11,3.24,-118-i*3,.58,.58,.34,ivory)
       }
     }
   }
   targets.forEach(({x,y,base},i)=>{
const z=-y,c=golden?0x102243:[0x0855c9,0x0855c9,0x009eae,0x0744c0,0x0744c0,0x008d9b][i]
     shade(x+.92,z-.5,18.6,17.95,.035,0x285420)
     const ring=(a,b,r,h,color)=>assemble(new T.LatheGeometry([new T.Vector2(a,r),new T.Vector2(b,h)],96),color,x,0,z)
     ring(17.62,17.38,.02,.75,0x03192d)
     ring(17.38,17,.75,1.79,golden?0xe58502:navy)
     ring(17,16.68,1.79,1.86,golden?0xffe577:0x57cae0)
     ring(16.68,15.36,1.86,1.77,c)
     ring(15.36,12,1.77,1.49,c)
     ring(12,11,1.49,1.42,golden?navy:ivory)
     ring(11,5,1.42,1.24,0xffbf00)
     ring(5,4.84,1.24,1.24,ivory)
     ring(4.84,4.73,1.24,.65,0x9b1426)
     ring(4.73,.32,.65,.51,0xff1713)
     cyl(x,.44,z,.68,.98,.24,navy,24)
     if(golden){
       for(let n=0;n<40;n++){
         const a=n*TAU/40
         box(x+Math.sin(a)*13.64,1.668,z+Math.cos(a)*13.64,1.12,.065,n%5===0?1.55:.32,0xffce18,a)
       }
     }else flag(x,.49,z,1.12,0xff2c10)

     label(x,7.3,z,(activity==='gold'?'':'<b>'+base+'</b>')+'<span>'+fmt(y)+'</span>','target-tag t'+base,i)
   })
   // Coastal funfair on its own pier. The gondolas stay upright as the wheel turns.
   if(!golden){
   const wheelX=89,wheelZ=-236,rad=24,wheelY=34
   cyl(wheelX,-5,wheelZ,32,37,11,0x4d3a2b,16)
   for(const side of [-1,1]){
     strut([wheelX+side*19,0,wheelZ-4],[wheelX,wheelY,wheelZ-4],2.5,navy)
   }
   for(let i=-4;i<=4;i++){box(wheelX+i*6,0,wheelZ+6,1.1,12,1.1,0x693821);box(wheelX+i*6,8,wheelZ+8,.36,4,.36,0x885123)}
   box(wheelX,9.8,wheelZ+8,49,.44,.44,0x723716)
   box(wheelX,3,wheelZ,51,6,16,0x9e4121)
   box(wheelX,6,wheelZ,54,1.3,18,ivory)
   const at=solids.length,cabs=[]
   for(let i=0;i<14;i++){
     const a=TAU*i/14,b=TAU*(i+1)/14,pt=(angle,r)=>[Math.cos(angle)*r,Math.sin(angle)*r,0]
     strut([0,0,0],pt(a,rad),.75,ivory)
     strut(pt(a,rad),pt(b,rad),1.55,i%2?0xff274c:0xffce00)
     strut(pt(a,rad-3.5),pt(b,rad-3.5),.83,ivory)
     const start=solids.length,col=festival[i%6]
     cyl(0,-3,0,2.7,1.85,2,col,8)
     cyl(0,-1.3,0,2.45,2.45,2.1,navy,8)
     cyl(0,.45,0,.8,3,1.35,col,8)
     const cab=merge(start)
     cab.position.set(...pt(a,rad));cab.position.z=2.1
     cabs.push(cab)
   }
   for(let j=0;j<14;j++){
      const a=j*TAU/14,b=(j+1)*TAU/14
      const q=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r,0]
      strut(q(a,rad-4),q(b,rad),.35,navy)
      strut(q(a,rad-1.4),q(b,rad-1.4),.55,navy)
      ball(...q(a,rad),.92,0xffed90)
   }
   cyl(0,0,0,2.1,2.1,5,0xffa023)
   ball(0,0,0,4.2,0xff5220)
   for(let j=0;j<5;j++){
     const a=j*TAU/5,q=(d,r)=>[Math.sin(d)*r,Math.cos(d)*r,4.13]
     quad(ivory,q(a-.63,1.6),q(a,3.4),q(a+.63,1.6),[0,0,4.13])
   }
   const wheel=merge(at)
   wheel.position.set(wheelX,wheelY,wheelZ)
   for(const c of cabs)wheel.add(c)
   spinners.push([wheel,.000077])
   }
   // Island lighthouse, offshore sailboats.
   ball(-96,-8,-268,19,0x215038,10,21)
   for(let i=0;i<5;i++)cyl(-96,3+i*6,-268,7-i*.68,7.68-i*.68,6,i%2?0xe5353d:0xfffefa,14)
   cyl(-96,30,-268,7,7,1,0x123654)
   cyl(-96,33,-268,4,4,5,0xffc60c)
   cyl(-96,37.3,-268,0,6,4,0xff4343)
   for(const d of [-1,1]){
    const x=d*122
    cyl(x,-9,-131,5,4,3,0xe6f7ff)
    box(x,-1,-131,.4,18,.4,0xffffff)
    quad(0xfff9de,[x,-7,-131],[x,7,-131],[x+7,-6,-131],[x,-6,-131])
   }
 }
 // Striped balloons over the tropical fairground.
 for(let j=0;tropical&&!golden&&j<1;j++){
   const at=solids.length,r=9+j*2,n=16
   for(let k=0;k<n;k++){
    const g=new T.SphereGeometry(r,2,8,k*TAU/n,TAU/n,0,2.67)
    assemble(g,k%2?0xfffaeb:[0xff446b,0xff9b00,0x3767f6][j],0,0,0,1,1.13,1)
   }
   cyl(0,-r,0,r*.48,r*.19,r*.72,0xff6944)
   box(0,-r*1.68,0,r*.45,r*.38,r*.45,0x98592b)
   for(let d of [-1,1])box(r*.16*d,-r*1.39,0,.16,r*.5,.16,0x3b4048)
   const m=merge(at)
   m.position.set([171,-139,-100][j],[56,54,77][j],[-239,-322,-465][j])
   drifters.push([m,m.position.y])
 }
 const toys=arcade?arcadeWorld(activity,{box,cyl,ball,quad,assemble,merge,solids,flag,label,fmt,navy,ivory}):null
 const fixed=merge()
 fixed.castShadow=true;fixed.receiveShadow=true
 let current='range',focus=-1,lastShot=null,frame=0,old=0,transition=null
 const look=v(0,0,-103)
 function resize(){
  const w=host.clientWidth,h=host.clientHeight
  if(!w||!h)return
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
  renderer.setSize(w,h,false);cam.aspect=w/h;cam.fov=Math.max(44,2*Math.atan(.64/cam.aspect)*180/Math.PI)
  cam.setViewOffset(w,h,-w*.112,0,w,h)
  cam.updateProjectionMatrix();if(transition===null&&!cinema)view(current,focus,true)
 }
 function view(type='range',idx=-1,instant=false){
   current=type;focus=idx
   const forward=tropical&&!arcade?70-targets[0].y:0
   let p=v(0,36,30+forward),l=v(0,1,-138+forward*1.38)
   if(rim){p=v(0,33,30);l=v(0,0,-(103+edge*.13))}
   if(desert){p=v(0,38,28);l=v(0,0,-129)}
   if(practice){p=v(0,30,36);l=v(0,3,-126)}
   if(course){
     const zoom=Math.min(1,pin/285)
     p=v(0,11+21*zoom,26+zoom*8)
     l=v(0,1,-Math.min(pin,34+pin*.34))
   }

   if(arcade){
     p=activity==='blocks'?v(0,31,-9):v(0,40,12)
     l=activity==='blocks'?v(0,10,-107):v(0,4,-105)
   }
   if(type==='over'){
    const length=arcade?155:course?pin+33:rim?edge:desert||practice?410:305-forward*3
    const focusZ=arcade?-102:tropical?-(targets[0].y+targets.at(-1).y)/2:-length*.5
    p=v(0,Math.max(length*(course?1.74:1.44),course?86:225),focusZ+(course?12:30));l=v(0,0,focusZ)
   }else if(type==='focus'&&targets[idx]){
     const t=targets[idx];p=v(t.x+19,23,43-t.y);l=v(t.x,0,-t.y)
   }else if(type==='landing'&&lastShot){
     p=v(lastShot.x+20,29,53-lastShot.y);l=v(lastShot.x,0,-lastShot.y)
   }
   if(instant||reduce){cam.position.copy(p);look.copy(l);transition=null;render()}
   else transition={p,l,from:cam.position.clone(),start:look.clone(),since:performance.now()}
   host.dataset.view=type;host.dispatchEvent(new Event('viewchange'))
 }
 function render(){
   // Preserve ground detail when viewing the entire 600-yard hole from above.
   const near=inland&&cam.position.y>100?15:1
   if(cam.near!==near){cam.near=near;cam.updateProjectionMatrix()}
   cam.lookAt(look);cam.updateMatrixWorld();inkTime.value=performance.now()*.001
   scene.fog.near=Math.max(165,cam.position.y+20)
   scene.fog.far=scene.fog.near+1050
   sky.position.copy(cam.position)
   renderer.render(scene,cam)
   const w=host.clientWidth,h=host.clientHeight,pts=[]
   for(const s of signs){
    const p=s.pos.clone().project(cam),X=w*(1+p.x)/2
    const offset=course&&current==='over'?Math.min(.052,6/cam.position.y):tropical&&current==='over'?Math.min(1,Math.max(0,(cam.position.y-100)/160))*.027:0
    const Y=h*((1-p.y)/2-offset)
    const hide=cinema||current==='landing'||p.z>1||p.z< -1||X<w*.249||X>w-35||Y<h*.13||Y>h*.824||current==='focus'&&s.idx!==focus
    if(hide||pts.some(q=>Math.abs(q.x-X)<(practice?68:76)&&Math.abs(q.y-Y)<(tropical?34:24))){s.el.hidden=true;continue}
    pts.push({x:X,y:Y});s.el.hidden=false
    s.el.style.left=X.toFixed(1)+'px';s.el.style.top=Y.toFixed(1)+'px'
   }
 }

 // All shot geometry is transient. Its timeline uses seconds and can be discarded
 // on navigation without causing a late turn change in a different game.
 let cinema=null
 const shotFX=[]
 const clamp=t=>Math.min(1,Math.max(0,t))
 const smooth=t=>{const u=clamp(t);return u*u*(3-2*u)}
 function meshFX(geo,opts,lit=false){
   const m=new T.Mesh(geo,lit?new T.MeshStandardMaterial(opts):new T.MeshBasicMaterial(opts))
   shotFX.push(m);scene.add(m);return m
 }
 function dimpleBall(radius,color){
   // Displace the physical surface in a staggered pattern so the dimples catch the key light.
   const geo=new T.SphereGeometry(radius,100,60),pos=geo.attributes.position
   const tint=new T.Color(color),white=new T.Color(0xfafcff),stripe=new T.Color(0x123567),colors=[]
   for(let i=0;i<pos.count;i++){
     const x=pos.getX(i)/radius,y=pos.getY(i)/radius,z=pos.getZ(i)/radius
     const lane=Math.acos(Math.min(1,Math.max(-1,y)))*18/Math.PI
     const teeth=Math.round(Math.sin(Math.round(lane)*Math.PI/18)*28)
     const tooth=Math.atan2(z,x)/TAU*teeth+(Math.round(lane)%2)*.5
     const d=Math.hypot(lane-Math.round(lane),tooth-Math.round(tooth))
     const f=1-.014*clamp(1-d*2.1)
     pos.setXYZ(i,x*f*radius,y*f*radius,z*f*radius)
     const mark=Math.abs(y)
     const c=mark<.071?tint:mark>.117&&mark<.175?stripe:white
     c.toArray(colors,i*3)
   }
   geo.computeVertexNormals()
   geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   return meshFX(geo,{vertexColors:true,roughness:.38,metalness:.035,emissive:0x282733},true)
 }
 function tracer(color){
   // A shared tube is deformed along the recent path, from a fine tail to a white core.
   const count=40,sides=8,coords=new T.Float32BufferAttribute(new Float32Array((count+1)*sides*3),3)
   const indices=[],geo=new T.BufferGeometry()
   for(let i=0;i<count;i++)for(let j=0;j<sides;j++){
      const a=i*sides+j,b=i*sides+(j+1)%sides
      indices.push(a,b,a+sides,b,b+sides,a+sides)
   }
   geo.setIndex(indices);geo.setAttribute('position',coords)
   const surfaces=[[0xffffff,.055,.96],[color,.137,.86],[color,.205,.19],[0xffffff,.29,.07]]
   const layers=surfaces.map(([tint,r,alpha],index)=>{
     const g=geo.clone(),m=meshFX(g,{color:tint,transparent:true,opacity:alpha,depthWrite:false,side:T.DoubleSide})
     m.renderOrder=14-index;m.frustumCulled=false
     return {m,r,alpha,buf:g.attributes.position}
   })
   geo.dispose()
   const tangent=v(0,0,0),right=v(0,0,0),up=v(0,0,0),normal=v(0,1,0)
   return (path,from,to,fade)=>{
     const points=Array.from({length:count+1},(_,i)=>path(from+(to-from)*i/count))
     for(let i=0;i<=count;i++){
       tangent.copy(points[Math.min(i+1,count)]).sub(points[Math.max(i-1,0)]).normalize()
       right.crossVectors(tangent,normal).normalize();up.crossVectors(right,tangent)
       const {x,y,z}=points[i]
       for(let j=0;j<sides;j++){
         const c=Math.cos(TAU*j/sides),s=Math.sin(TAU*j/sides)
         const dx=c*right.x+s*up.x,dy=c*right.y+s*up.y,dz=c*right.z+s*up.z
         for(const {r,buf} of layers){
           const width=r*(i/count)**.7
           buf.setXYZ(i*sides+j,x+dx*width,y+dy*width,z+dz*width)
         }
       }
     }
     for(const {m,alpha,buf} of layers){
       m.visible=fade>.001;m.material.opacity=alpha*fade;buf.needsUpdate=true
     }
   }
 }
 function pulse(spot,color,max,life){
   const geo=new T.LatheGeometry([new T.Vector2(.91,0),new T.Vector2(1,0)],52)
   const ring=meshFX(geo,{color,side:T.DoubleSide,transparent:true,depthWrite:false})
   ring.position.copy(spot);ring.visible=false
   return time=>{
     const t=clamp(time/life)
     ring.visible=t>0&&t<1
     ring.scale.setScalar(.48+max*(1-(1-t)**2))
     ring.material.opacity=(1-t)**1.5
   }
 }
 function burst(spot,palette,power,water=false){
   // A single dynamic buffer carries all the individual paper flecks, turf or spray.
   const pieces=power>1?74:33,verts=[],colors=[],motions=[]
   for(let i=0;i<pieces;i++){
     const theta=TAU*(i+rand()*.5)/pieces,speed=power*(2+rand()*6)
     const tint=new T.Color(palette[i%palette.length])
     for(let j=0;j<6;j++){verts.push(0,0,0);colors.push(tint.r,tint.g,tint.b)}
     motions.push({
       x:Math.cos(theta)*speed,z:Math.sin(theta)*speed,
       vy:power*(5+rand()*8),size:(.18+rand()*.22)*power,delay:rand()*.085,angle:rand()*TAU
     })
   }
   const geo=new T.BufferGeometry(),p=new T.Float32BufferAttribute(verts,3)
   geo.setAttribute('position',p);geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   const fx=meshFX(geo,{vertexColors:true,side:T.DoubleSide})
   fx.frustumCulled=false;fx.position.copy(spot);fx.visible=false
   return t=>{
     fx.visible=t>=0&&t<1.35
     if(!fx.visible)return
     motions.forEach((m,i)=>{
       const age=t-m.delay,y=age*(m.vy-age*16.3),size=y<0?0:m.size*(1-smooth(age/1.23))
       const a=m.angle+age*12.9,w=size*(water?.34:.58)
       const x=age*m.x,z=age*m.z,u=Math.cos(a)*w,v=Math.sin(a)*w,h=water?size:Math.cos(19*age+m.angle)*size
       const j=6*i
       p.setXYZ(j,x-u,y-h,z-v);p.setXYZ(j+1,x+u,y-h,z+v);p.setXYZ(j+2,x+u,y+h,z+v)
       p.setXYZ(j+3,x-u,y-h,z-v);p.setXYZ(j+4,x+u,y+h,z+v);p.setXYZ(j+5,x-u,y+h,z-v)
     })
     p.needsUpdate=true
   }
 }

 function playShot(shot,color,onFinish,onFrame){
   if(reduce){point(shot,color);queueMicrotask(()=>onFinish?.());return}
   erase();transition=null
   const {carry,offline=0,water=false}=shot
   const total=shot.total??carry,rollout=total-carry,slope=carry>0?offline/carry:0
   const model=flightPath(shot)
   const radius=.265,swing=.54,hang=clip(model.duration||3,.3,30),fall=water?.53:0
   const run=water?0:Math.min(3.8,.68+.58*Math.sqrt(Math.abs(rollout)))
   const impact=swing+hang+fall,finishAt=impact+(arcade?(shot.arcade?.active?(activity==='blocks'?3.48:3.86):1.38):Math.max(1.28,run+.65))
   const fromCam=cam.position.clone(),fromLook=look.clone(),tee=v(0,radius+.04,0)
   const teeCam=v(0,12,38),teeLook=v(0,6,-8)
   const ground=(x,y)=>{
     if(course&&Math.hypot(x,y-pin)<=14.4)return .23
     if(arcade)return .26
     if(!tropical)return .095
     for(const t of targets){
       const r=Math.hypot(t.x-x,t.y-y)
       if(r<5)return .53+.029*r
       if(r<11)return 1.24+.03*(r-5)
       if(r<17.56)return 1.42+.073*(r-11)
     }
     return .065
   }
   const land=v(offline,ground(offline,carry)+radius,-carry)
   const end=v(offline+rollout*slope,0,-carry-rollout)
   end.y=water?-10.38:ground(end.x,-end.z)+radius
   const splash=v(offline,-10.34,-carry)
   lastShot={x:end.x,y:-end.z}
   const air=t=>{
     const u=clamp(t),p=model.sample(u)
     return v(p.x,tee.y+p.h+(land.y-tee.y)*smooth((u-.74)/.26),-p.d)
   }
   const check=clamp(((shot.backspin??3500)-4300)/4500)*clamp((model.descent-26)/19)
   const hopHeight=rollout===0?.075:(.39+Math.min(.56,Math.abs(rollout)*.04))*(1-check*.68)
   const runDistance=u=>{
     if(rollout>=0)return rollout*u*(2-u)
     // A high-spin shot hops forward first, then checks and rolls back.
     const skid=Math.min(.82,-rollout*.36)
     if(u<.24)return skid*(1-(1-u/.24)**2)
     return skid+(rollout-skid)*smooth((u-.24)/.76)
   }
   const path=(t,bounce=true)=>{
     if(t<hang)return air(t/hang)
     if(water)return land.clone().lerp(splash,clamp((t-hang)/fall)**1.9)
     const u=clamp((t-hang)/run),distance=runDistance(u)
     const spot=v(offline+slope*distance,0,-carry-distance)
     spot.y=ground(spot.x,-spot.z)+radius
     if(bounce&&u<1){
       const j=(t-hang)/Math.min(run*.54,Math.sqrt(8*hopHeight/10.72))
       const hop=(start,len)=>{const k=clamp((j-start)/len);return 4*k*(1-k)}
       spot.y+=hopHeight*(hop(0,1)+.19*hop(1,.44)+.036*hop(1.44,.19))
     }
     return spot
   }
   let start=performance.now(),pausedAt=null
   const ball=dimpleBall(radius,color)
   // Keep the white ball distinct when the translucent streak runs toward the lens.
   ball.material.transparent=true;ball.renderOrder=20
   const shadow=meshFX(new T.CylinderGeometry(1,1,.018,24),{color:0x12243a,transparent:true,opacity:.35,depthWrite:false})
   const hit=(arcade||tropical)&&shot.hit,celebrate=hit||(!water&&rim&&Math.abs(edge-total)<4)||(course&&(shot.hit||Math.hypot(end.x,total-pin)<=14))
   const impactSpot=water?splash:land.clone().add(v(0,-radius+.18,0))
   const scorePoint=hit&&shot.measure==='total'?end.clone().add(v(0,-radius+.18,0)):impactSpot
   const scoreTime=impact+(hit&&shot.measure==='total'?run*.85:0)
   const celebrationColor=water?0xa7ffff:celebrate?0xffdb2d:color

   const ring=pulse(scorePoint,celebrationColor,water?7.2:celebrate?7.8:3.2,.8)
   const echo=pulse(scorePoint,0xffffff,water?5.2:celebrate?5.5:2.2,.76)
   const burstColors=water?[0x7deeff,0xffffff,0x8dffff]:celebrate?[...festival,0xffffff,color,0xffe22e]:[0xb9ec50,0xf3ffb2,color,0xffffff]
   const landFx=burst(scorePoint,burstColors,water?1.27:celebrate?1.14:.41,water)
   const grassFx=burst(tee,[0xeafe39,0xffffff,color],.39)
   const launch=pulse(v(0,.135,0),0xffffff,2.2,.39)
   const trace=tracer(color)
   const rpm=Math.hypot(shot.backspin??0,shot.sidespin??0)
   const spinAxis=v(shot.backspin??0,-(shot.sidespin??0),0).normalize()
   spinAxis.applyAxisAngle(v(0,1,0),-(shot.sideAngle??0)*flightRad)
   current='flight';focus=-1;host.dataset.view='flight'
   host.dispatchEvent(new Event('viewchange'))
   const tick=now=>{
     if(!reduce&&dialog.open){pausedAt??=now;return}
     if(pausedAt!==null){start+=now-pausedAt;pausedAt=null}
     const elapsed=Math.max(0,(now-start)/1000)
     const t=elapsed-swing,post=elapsed-impact,u=clamp(t/hang)
     const pos=path(t)
     toys?.impact(shot,post)
     if(toys&&post>=0)renderer.shadowMap.needsUpdate=true
     if(t>=0&&!reduce)onFrame?.({distance:-pos.z,height:t<hang?model.sample(u).h:Math.max(0,pos.y-radius-ground(pos.x,-pos.z)),impact:post>=0,elapsed:t})
     ball.position.copy(pos);ball.visible=(!water||post<0)&&!(arcade&&post>=0&&shot.arcade?.active)
     const spin=rpm*TAU/60*(1-Math.exp(-.037*u*hang))/.037
     ball.quaternion.setFromAxisAngle(spinAxis,spin)
     if(t>=hang&&!water)ball.rotateOnWorldAxis(v(1,0,slope).normalize(),-(-pos.z-carry)/radius)
     shadow.visible=ball.visible&&(!water||u<1)
     const h=ground(pos.x,-pos.z),elev=clamp((pos.y-h-radius)/26)
     shadow.position.set(pos.x+.31*elev,h+.03,pos.z-.24*elev)
     shadow.scale.set(.38+elev*.45,.68,.38+elev*.45);shadow.material.opacity=.41-.29*elev
     const trailAge=Math.min(.85,133/Math.max(1,carry))
     trace(air,Math.max(0,u-trailAge+clamp((t-hang)/.37)*trailAge),u,smooth(u/.045)*(1-smooth((t-hang)/.32)))
     if(!reduce){
       launch(t);grassFx(t);landFx(elapsed-scoreTime);ring(elapsed-scoreTime);echo(elapsed-scoreTime-.16)
       if(t<=0){
         const intro=smooth(elapsed/swing)
         cam.position.lerpVectors(fromCam,teeCam,intro);look.lerpVectors(fromLook,teeLook,intro)
       }else{
         // Glide above the tee-to-landing line rather than orbiting the moving
         // ball. Lateral curvature remains visible within the frame. Finish on
         // a wide, stationary landing view so run and spin-back are legible.
         const follow=smooth(t/.75),approach=smooth((u-.51)/.49)
         const wide=Math.sin(Math.PI*u)**2
         const sight=air(u),frac=carry>0?clamp(-sight.z/carry):u
         const x=offline*frac*.88+sight.x*.12
         const ahead=arcade?0:clamp(rollout/45)*18*approach
         const anchor=v(x+ahead*slope,sight.y,-carry*frac-ahead)
         const dist=38+32*wide-8*approach
         const side=water?1.73*approach:.32*approach
         const eye=v(anchor.x+Math.sin(side)*dist,12+11*wide+8*approach+sight.y*.73,anchor.z+Math.cos(side)*dist)
         const aim=v(anchor.x,sight.y*.82+6*(1-approach)+approach,anchor.z-8*(1-approach))
         if(arcade){
           const fort=activity==='blocks',hit=shot.arcade?.active
           const center=hit?Math.max(-16,Math.min(16,offline*.52)):offline
           const aimD=hit?(fort?107:Math.min(144,carry+Math.max(0,post)*75+9)):carry
           const ease=smooth((u-.48)/.52)
           eye.lerp(v(center+9,fort?48:36,(fort?80:50)-aimD),ease)
           aim.lerp(v(center,hit?(fort?14:4):0,-aimD),ease)
         }
         if(water)aim.y-=5.6*smooth((post+fall)/.74)
         cam.position.lerpVectors(teeCam,eye,follow)
         look.lerpVectors(teeLook,aim,follow)
       }
     }
     if(elapsed>=finishAt){
       cinema=null
       current='landing';host.dataset.view='landing';host.dispatchEvent(new Event('viewchange'))
       return onFinish
     }
   }
   cinema=tick
 }
 const erase=()=>{
    toys?.reset()
    if(toys)renderer.shadowMap.needsUpdate=true
    cinema=null
    for(const m of shotFX.splice(0)){scene.remove(m);m.geometry.dispose();m.material.dispose()}
    lastShot=null
 }
 // Reduced motion keeps a still rendering of the same line and finish.
 function point(shot,color){
   erase()
   if(!shot){render();return}
   toys?.impact(shot,4)
   const {carry,offline=0}=shot,total=shot.total??carry
   const x=carry>0?offline*total/carry:offline
   lastShot={x,y:total}
   const {sample}=flightPath(shot)
   const points=[]
   for(let i=0;i<=96;i++){
     const p=sample(i/96)
     points.push(v(p.x,.3+p.h+(tropical?1.76:.08)*i/96,-p.d))
   }
   if(!shot.water&&total!==carry)points.push(v(x,tropical?2.06:.38,-total))
   if(carry>0){
     const line=new T.TubeGeometry(new T.CatmullRomCurve3(points),100,.17,6,false)
     meshFX(line,{color,transparent:true,opacity:.88})
   }
   if(!shot.water){
     const m=meshFX(new T.SphereGeometry(.31,16,10),{color:0xffffff})
     m.position.copy(points.at(-1))
   }
   render()
 }
 function draw(now){
   frame=requestAnimationFrame(draw)
   if(!cinema&&!transition&&now-old<50||document.hidden)return
   old=now
   if(reduce&&!transition&&!cinema)return
   const onSettled=cinema?.(now)
   if(transition){
    const {from,start,p,l,since}=transition,u=Math.min(1,(now-since)/870),t=u*u*(3-2*u)
    cam.position.lerpVectors(from,p,t)
    look.lerpVectors(start,l,t)
    if(u>=1)transition=null
   }
   drifters.forEach(([m,y],j)=>{m.position.y=y+3*Math.sin(now*.00075+j)})
   flags.forEach((f,j)=>{f.rotation.y=.27*Math.sin(now*.003+j)})
   spinners.forEach(([m,s])=>{m.rotation.z=now*s;m.children.forEach(c=>c.rotation.z=-m.rotation.z)})
   gondolas.forEach(([m,s])=>m.position.x=Math.sin(now*.00014+s)*94)
   render()
   onSettled?.()
 }
// Menus point a second camera at the same meshes. A single shared WebGL context
 // draws only changed panels and holds each other panel at its last rendered pose.
 if(mini){
   const poses={
     course:[[-10,6.1,-126],[0,3.5,-158],43],
     practice:[[56,21,-108],[89,18,-197],68],
     games:[[66,32,-126],[89,16,-236],63],
     challenges:[[29,22,-169],[54,27,-266],50],
     blocks:[[-17,19,-45],[0,15,-110],39],
     pins:[[17,21,-85],[0,6,-138],33],
     targets:[[-4,22,-19],[-27,1,-70],36],
     drive:[[-18,20,-21],[0,7,-135],33],
     edge:[[26,20,-96],[9,4,-162],37],
     gold:[[-7,24,-28],[-27,1,-70],40],
     ladder:[[16,19,-84],[0,5,-155],36],
     zone:[[-11,17,-110],[0,2,-155],38],
     coast:[[-21,12,-128],[0,3,-158],36]
   }
   const [start,aim,fov]=poses[mini.key]
   let shadowDirty=true
   return {
     paint(surface,w,h,seconds,step,yaw,tilt){
       const thumb=mini.tall,angle=step*.072+Math.sin(seconds*.34)*.05+yaw*(thumb?.145:.18)
       const x=start[0]-aim[0],z=start[2]-aim[2]
       cam.position.set(aim[0]+x*Math.cos(angle)+z*Math.sin(angle),start[1]+step*1.4+tilt*4,aim[2]+z*Math.cos(angle)-x*Math.sin(angle))
       look.set(...aim)
       cam.fov=fov;cam.aspect=w/h;cam.setViewOffset(w,h,thumb?0:-w*.232,thumb?h*.093:0,w,h);cam.updateProjectionMatrix()
       flags.forEach((f,j)=>{f.rotation.y=.5*Math.sin(seconds*4+j)})
       spinners.forEach(([m,s])=>{m.rotation.z=.6+seconds*1250*s;m.children.forEach(c=>c.rotation.z=-m.rotation.z)})
       gondolas.forEach(([m,s])=>m.position.x=54+Math.sin(seconds*.53+s)*10.7)
       if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false)
       renderer.shadowMap.needsUpdate=shadowDirty;shadowDirty=false
       render()
       if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h}
       surface.getContext('2d',{alpha:false}).drawImage(renderer.domElement,0,0)
     },
     destroy(){
       scene.traverse(o=>o.geometry?.dispose());light.shadow.dispose();skyMat.dispose();mat.dispose()
     }
   }
 }

 const obs=new ResizeObserver(resize);obs.observe(host)
 resize();frame=requestAnimationFrame(draw)
 function destroy(){
   delete host._moveLine
   cancelAnimationFrame(frame);obs.disconnect();erase()
   scene.traverse(o=>{if(o.geometry)o.geometry.dispose()})
   sky.material.dispose();light.shadow.dispose();mat.dispose();renderer.dispose();renderer.forceContextLoss();host.replaceChildren()
 }
 return {view,point,playShot,resize,destroy}
}

