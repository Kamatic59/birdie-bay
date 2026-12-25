// Run with Node.js. No package install or network connection needed.
const fs=require('node:fs')
process.chdir(__dirname)
const read=f=>fs.readFileSync(f,'utf8'),base=f=>fs.readFileSync(f).toString('base64')
let css='',licenses=read('lib/THREE-LICENSE.txt')+'\n'+read('lib/CANNON-LICENSE.txt')
for(const family of ['Barlow','Outfit']){
 css+='@font-face{font-family:'+family+';font-weight:'+(family==='Outfit'?'100 900':'900')+';src:url(data:font/woff2;base64,'+base('fonts/'+family+'.woff2')+') format("woff2")}\n'
 licenses+='\n'+read('fonts/'+family+'-license.txt')
}
css+=['base','lounge','round','motion','shots','hub','club','refine','picker','tour','golfers','broadcast'].map(f=>read('src/'+f+'.css')).join('\n')
css+='.home.screen,.hub.screen,.profile .sheet,.tourMap{background:#031829 url(data:image/png;base64,'+base('art/course-map.png')+') center/cover no-repeat}.home.screen::before,.hub.screen::before{display:none}'
css+='.baySignature{background-image:url(data:image/png;base64,'+base('art/identity.png')+')}'
const script=read('lib/three.bundle.js')+'\n;'+read('lib/cannon.bundle.js')+'\n;(()=>{\n'+['common','avatars','trajectory','impact','arcade','world','menu3d','round','lounge','motion','shots','hub','activities','adapter'].map(f=>read('src/'+f+'.js')).join('\n;\n')+'\n})();'
new Function(script)
const html=read('src/shell.html').replace('/*STYLES*/',()=>css).replace('/*JS*/',()=>script.replaceAll('</script','<\\/script')).replace('<!--LICENSES-->',()=>'<template id="licenses"><pre>'+licenses.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</pre></template>')
fs.writeFileSync('Birdie-Bay.html',html)
console.log('Ready: Birdie-Bay.html')
