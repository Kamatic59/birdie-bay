// Eight original Birdie Bay player badges. The hat and expression stay readable
// even when two players select similar background colors.
const faces = (() => {
  const ink='#0b2d55',white='#fff',gold='#ffdf45'
  const outline=w=>w?' stroke="'+ink+'" stroke-width="'+w+'"':''
  const path=(c,d,w=0)=>'<path d="'+d+'" fill="'+c+'"'+outline(w)+'/>'
  const line=(c,d,w)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"/>'
  const oval=(c,x,y,rx,ry=rx,w=0)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+c+'"'+outline(w)+'/>'
  const group=(motion,svg)=>'<g transform="'+motion+'">'+svg+'</g>'
  const at=(x,y,svg)=>group('translate('+x+' '+y+')',svg)
  const tilt=(a,x,y,svg)=>group('rotate('+a+' '+x+' '+y+')',svg)
  const mirror=svg=>svg+group('translate(100 0) scale(-1 1)',svg)
  const jewel=(x,y,s,c,w)=>at(x,y,group('scale('+s+')',path(c,'M0 -9 2.8 -3.2 9 -2.5 4.2 2 5.4 8.4 0 5.2 -5.4 8.4 -4.2 2 -9 -2.5 -2.8 -3.2Z',w)))
  const dimples=[[19,48,2.3],[17,57,2.35],[24,53,2.6],[19,65,2.35],[23,73,2.1],[29,77,2.6],[34,83,2.25],[40,80,2.7],[45,86,2.35]]
  const shell=oval(white,50,58,37.4,37.4,4.7)+
    path('#deefff','M15 54C21 94 81 93 85 52C91 101 16 110 15 54')+
    path('#a7cff4','M15 60C26 97 79 94 85 57C85 76 70 93 50 93C31 93 16 79 15 60')+
    path('#daedff','M16 49Q49 41 84 48L79 35H23Z')+
    mirror(dimples.map(([x,y,r])=>oval('#b7d5f1',x,y,r*.89,r)+line('#effaff','M'+(x-r*.6)+' '+(y+r*.76)+'q'+(r*.76)+' '+(r*.68)+' '+(r*1.3)+' 0',1.3)).join(''))
  const eye=(x,y,r=4.9)=>oval(ink,x,y,r,r*1.32)+oval(white,x-r*.26,y-r*.51,r*.34)
  const closed=(x,y)=>at(x,y,line(ink,'M-5 1Q0 -8 5 1',4.5))
  const wink=(x,y)=>at(x,y,line(ink,'M5 -4L-4 0L5 3',4.4))
  const cheeks=mirror(oval('#ff98a8',29.4,66,5.7,3.45))
  const laugh=(y,size=1)=>at(50,y,group('scale('+size+')',path(ink,'M-11 -2Q0 1.5 11 -2C11 14 -11 14 -11 -2Z',2.6)+
    path('#ff6e82','M-7.5 4.5Q0 -.5 7.5 4.5Q.5 13 -7.5 4.5Z')))
  const grin=path(white,'M37 66Q50 70 63 66C59 81 41 81 37 66Z',3.3)
  const badge=(name,a,hat,face,x=0)=>({
    name,
    svg:'<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round">'+
      tilt(a,50,55,shell+at(x,0,cheeks+face)+hat)+'</svg>'
  })

  // Each silhouette is built from broad planes with a dark edge and a sunlit rim.
  const cap=oval(gold,43,11,5.6,4,3.2)+
    path('#ff4157','M11 44C13 9 58 -3 79 32L32 45Z',4.6)+
    path('#cc1d52','M14 41Q18 24 30 20Q21 30 22 41ZM44 13Q66 23 62 34L74 31Q65 15 44 13')+
    line('#ff99aa','M23 31Q27 22 37 19',4)+
    line('#a32149','M45 14Q38 25 40 36',2.4)+
    path('#ed244b','M28 42Q60 24 88 35Q102 42 78 43L48 45Z',4.3)+
    path('#ff7681','M36 41Q65 30 84 36Q63 35 50 41Z')+
    jewel(58,24,.65,gold,1.8)
  const crown=path('#ffc922','M18 15 37 26 50 8 63 26 82 15 76 43Q50 38 24 43Z',4.5)+
    path('#ffe85a','M22 20 36 29 41 38 26 39ZM50 12 61 28 50 39 40 28Z')+
    path('#f49900','M75 28 79 21 74 40 60 39Z')+
    path('#ffc526','M22 39Q50 34 78 39L77 46Q50 41 23 46Z',3.2)+
    mirror(oval('#ffde46',18,15,4.5,4.5,3.1)+oval('#17c5e5',31,32,3.3,3.3,1.8))+
    oval('#ffed83',50,8,4.6,4.6,3.2)+
    path('#ff3880','M50 18 58 27 50 36 42 27Z',2.5)+path('#ffb9db','M50 21 50 28 45 27Z')
  const captain=path('#fcffff','M18 32Q5 24 17 18L42 9Q50 6 59 9L83 18Q95 25 82 32L79 40H21Z',4.8)+
    path('#b9e1ff','M15 23Q27 31 41 26L43 34 20 33Z M85 22Q73 30 59 26L57 34 80 33Z')+
    path('#1974cb','M19 29Q49 24 81 29L80 38H20Z',3.9)+
    path('#1a4774','M18 38Q52 31 82 38C75 52 25 52 18 38Z',3.8)+
    line(gold,'M27 41Q50 47 73 41',2.8)+oval(ink,50,24,12)+
    line(gold,'M50 18V31 M44 26Q50 35 56 26 M46 22H54',2.65)+oval(gold,50,17,2.2)
  const wizard=path('#8852ed','M21 34Q29 2 49 4Q65 6 76 18L58 17L73 36Z',4.4)+
    path('#5332b8','M44 7Q46 25 70 32L55 16 69 16Q54 2 44 7')+
    path('#2c4daa','M23 27L68 26L72 36H20Z',2.9)+
    path('#ab69fa','M10 38Q46 25 89 38Q103 49 52 46Q-3 48 10 38Z',4.3)+
    path('#d3a6ff','M13 39Q42 31 73 37Q40 35 26 42Z')+
    jewel(45,27,1.03,gold,2.1)+jewel(65,40,.46,'#ffd970',0)+jewel(77,18,.8,gold,3.2)
  const cowboy=path('#f5a945','M23 36L28 14Q30 7 37 10Q50 17 63 10Q71 7 73 15L78 35Z',4.5)+
    path('#c37525','M31 19Q30 33 50 34L27 32ZM61 14 69 13 74 32 64 32Z')+
    line('#ffe688','M36 16L43 19',3.3)+
    path('#a83826','M24 25Q51 31 75 25L77 34Q50 40 22 34Z',3)+
    path('#ffba52','M7 31Q6 24 13 28Q23 36 34 34Q50 31 66 34Q77 36 87 28Q94 24 93 31Q91 48 69 45Q50 41 31 45Q11 48 7 31Z',4.5)+
    path('#c9762a','M10 33Q20 42 36 37L27 43Q13 44 10 33M90 33Q80 42 64 37L73 43Q87 44 90 33')+
    jewel(50,32,.98,'#ffe048',2.4)
  const daisy=[0,72,144,216,288].map(a=>tilt(a,71,24,oval(white,71,16,5.1,6,1.9))).join('')+oval(gold,71,24,6.2,6.2,2.2)
  const bucket=path('#ff6ab4','M19 34L23 17Q50 6 76 17L81 34Z',4.2)+
    path('#fc319c','M60 14 74 18 79 34 62 34ZM25 29Q36 31 45 29L48 35 23 35Z')+
    line('#ffc0e0','M30 23Q35 19 44 19',4.2)+
    path('#ff95bf','M19 31Q50 26 81 31L90 44Q87 50 74 47Q53 42 34 46Q6 52 10 43Z',4.3)+
    path('#f948a1','M16 43Q47 34 85 43Q78 47 65 43Q49 40 34 44Q19 48 16 43')+daisy
  const beanie=path('#14bbbc','M15 40Q15 11 43 11Q79 9 84 40Z',4.6)+
    line('#087d9f','M40 14Q31 19 29 33M55 14Q66 18 67 35',3.4)+
    path('#ffc934','M35 13Q29 8 35 6Q39 1 43 4Q48 2 50 7Q55 10 50 15Q50 21 43 19Q39 22 36 18Q31 18 35 13Z',3.5)+
    path('#29dfcc','M13 34Q50 26 86 34L86 46Q50 40 14 46Z',4.4)+
    [21,30,39,48,57,66,75].map(x=>line('#1287a8','M'+x+' '+(34+(x-50)**2/275)+'l1 5',2.6)).join('')+
    path('#ffe895','M58 32H73V44H58Z',2.1)
  const topper=path('#3a548b','M26 35 22 11Q47 2 78 11L74 35Z',4.5)+
    path('#7499d1','M29 13 36 12 37 30 31 30Z')+
    path('#ef3860','M25 24Q51 20 75 24L74 34 26 34Z',2.9)+
    path('#274273','M11 38Q48 28 89 38Q97 48 50 45Q3 47 11 38Z',4.1)+
    line('#6381b3','M23 39Q34 37 50 37',2.6)+
    path(gold,'M60 21 68 22 67 32 59 31Z',2)
  const shades=path(ink,'M21 51Q33 48 47 51L50 53L53 51Q68 48 79 51L77 56C75 70 55 70 53 56Q50 54 47 56C45 70 25 70 23 56Z',2.2)+
    mirror(path('#49c9ff','M29 54H37L31 61Q29 60 29 54M36 62 42 54H44L38 63Z'))
  const specs=mirror(oval('#e8fcff',33,57,9.8,9.8,3.7)+eye(33,57,4))+
    line(ink,'M43 56Q50 52 57 56',3.6)
  return [
    badge('Baseball cap',-9,cap,eye(35,57)+wink(65,57)+laugh(67),3),
    badge('Crown',6,crown,mirror(closed(35,58))+laugh(66,1.17)),
    badge('Captain’s hat',-4,captain,mirror(eye(35,57))+grin),
    badge('Wizard hat',5,wizard,mirror(jewel(33,56,.74,gold,3.4))+laugh(68,.86),-1),
    badge('Cowboy hat',-6,cowboy,shades+line(ink,'M43 70Q51 76 59 69',3.9)),
    badge('Daisy bucket hat',7,bucket,wink(35,58)+eye(65,58)+line(ink,'M42 67Q50 77 58 67',3.8),-2),
    badge('Pom-pom beanie',-5,beanie,specs+laugh(68,.83)),
    badge('Top hat',8,topper,mirror(eye(35,55,4.4))+laugh(68,.85)+mirror(path(ink,'M50 65Q46 58 39 63Q35 66 31 62Q34 74 50 67Z')))
  ]
})()
