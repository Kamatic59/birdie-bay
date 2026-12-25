// Positions refer to the centers of the eight painted heads on golfers.png.
// The artwork is embedded once in CSS, independent of how many scores are visible.
const faces = ['Baseball cap','Crown','Captain’s hat','Wizard hat','Cowboy hat','Pink visor','Pom-pom beanie','Top hat'].map((name,i)=>{
 const [x,y]=[[252,230],[670,224],[1096,231],[1533,223],[241,664],[682,666],[1106,664],[1540,665]][i]
 const w=430
 return {name,svg:`<svg viewBox="0 0 1 1" class="portraitSprite" aria-hidden="true" style="background-size:${1774*100/w}% auto;background-position:${(x-w/2)*100/(1774-w)}% ${(y-w/2)*100/(887-w)}%"></svg>`}
})
