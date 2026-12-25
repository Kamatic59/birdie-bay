const $=s=>document.querySelector(s), app=$('#app'), dialog=$('#modal')
const iconPaths={
  game:'<path d="M8 5h8q4 0 5 6l1.1 6q0 5-4.5 2L15 16H9l-2.6 3q-4.5 3-4.5-2L3 11q1-6 5-6z"/><path d="M6 10.5h4m-2-2v4m7-1h.1m2.3-2.3h.1"/>',
  gear:'<path d="M10 2h4l.7 2.6 2 .9 2.6-1.2 2.2 3.6-2 2.1v4l2 2.1-2.2 3.6-2.6-1.2-2 .9L14 22h-4l-.7-2.6-2-.9-2.6 1.2-2.2-3.6 2-2.1v-4l-2-2.1 2.2-3.6 2.6 1.2 2-.9Z"/><circle cx="12" cy="12" r="3.2"/>',
  expand:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  shrink:'<path d="M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5"/>',
  down:'<path d="m6 9 6 6 6-6"/>',back:'<path d="m14 6-6 6 6 6"/>',ahead:'<path d="m10 6 6 6-6 6"/>',
  right:'<path d="M3 12h17m-7-7 7 7-7 7"/>',left:'<path d="M21 12H4m7 7-7-7 7-7"/>',
  play:'<path d="M6 4.8q0-2.5 2.3-1.1L20 10.6q2.3 1.4 0 2.8L8.3 20.3Q6 21.7 6 19.2Z" stroke="none" fill="currentColor"/>',
  help:'<circle cx="12" cy="12" r="10" fill="#1974e4" stroke="none"/><path d="M9.25 9a2.9 2.9 0 0 1 5.6.9c0 2.1-2.85 2.25-2.85 4M12 17.4v.05" stroke="white"/>',
  cup:'<g stroke="#ab5703" stroke-width="1.35" fill="#ffb50b"><path d="M7 5H1.5q-.1 7 7 8M17 5h5.5q.1 7-7 8M10 14h4v5h-4zM7 22v-2q0-1 2-1h6q2 0 2 1v2z"/><path d="M5.5 3h13q0 13-6.5 13T5.5 3" fill="#ffda17"/><path d="M8.7 5.4q0 5 1.6 6" stroke="#fff8b7" stroke-width="2"/></g>',
  x:'<path d="m6 6 12 12M6 18 18 6"/>',plus:'<path d="M4 12h16M12 4v16"/>',minus:'<path d="M4 12h16"/>',check:'<path d="m4 12 5 5L20 6"/>',
  pause:'<path d="M8 5v14M16 5v14" stroke-width="5"/>',replay:'<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/>',
  home:'<path d="M2 11 12 3l10 8m-18-1v11h6v-7h4v7h6V10"/>',
  players:'<circle cx="10" cy="8" r="4"/><path d="M2 20q0-6 8-6t8 6H2m15-16q6 4 0 8m3 2q3 1 3 6" fill="none"/>',
  aim:'<circle cx="12" cy="12" r="8"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5"/><circle cx="12" cy="12" r="1"/>',
  flag:'<path d="M6 21V3l14 5-14 5"/>',
  star:'<path fill="#ffda16" stroke="#ee9611" stroke-width="1.4" d="m12 1.5 3.45 6.7 7.05 1-5.15 5.25 1.25 7.1L12 18.1l-6.6 3.45 1.25-7.1L1.5 9.2l7.05-1Z"/>'
}
const icon=(key,cls='')=>`<svg class="ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[key]}</svg>`
const ballColors=['#fa465e','#13bde0','#9a64ff','#37bd76']
function buddy(i=0,mood=''){
  return `<svg class="buddy" viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke="#0e315e" stroke-linecap="round" stroke-linejoin="round">
  <g transform="rotate(-12 50 51)"><circle cx="51" cy="55" r="39" fill="white" stroke-width="5"/>
  <path d="M15 54Q26 89 65 84q14-2 22-18Q78 93 50 92T15 54" fill="#b1ddff" stroke="none"/>
  <path d="M67 26q15-4 22 4l5 8q-3 11-61 9L16 42Z" stroke-width="4" fill="#295481"/>
  <path d="M38 12Q39 4 46 4t7 7" stroke-width="4" fill="#ffd445"/>
  <path d="M11 43Q16 9 46 10q24-1 33 22L37 45Z" fill="${ballColors[i]}" stroke-width="5"/>
  <path d="M42 13Q26 16 23 38" stroke="#fff" opacity=".48" stroke-width="4"/>
  <path d="M32 39Q77 21 91 34q3 7-10 7l-39 4Z" fill="${ballColors[i]}" stroke-width="4"/>
  <path d="M53 18q-10 6-11 15" stroke="#0e315e" opacity=".4" stroke-width="3"/>
  <g fill="#bfdcf1" stroke="none"><circle cx="22" cy="50" r="3.2"/><circle cx="29" cy="58" r="2.9"/><circle cx="21" cy="62" r="2.6"/><circle cx="29" cy="69" r="3"/><circle cx="37" cy="75" r="2.6"/></g>
  <g fill="#ff9baa" stroke="none"><ellipse cx="42" cy="66" rx="6" ry="3.6"/><ellipse cx="78" cy="66" rx="5" ry="3.6"/></g>
  <g stroke-width="6"><path d="M47 55v5"/>${mood==='wink'?'<path d="m74 56-5 3 5 1" stroke-width="4.5"/>':'<path d="M71 55v5"/>'}</g>
  <path d="M52 67q7 2 14 0-1 9-7 9t-7-9Z" fill="#ff6e74" stroke-width="3.4"/></g></svg>`
}
const btn=(action,content,cls='',label='',attrs='')=>`<button type="button" class="${cls}" data-act="${action}" ${label?'aria-label="'+esc(label)+'" title="'+esc(label)+'"':''} ${attrs}>${content}</button>`
function notify(t){const n=$('#notice');n.textContent=t;n.classList.add('up');clearTimeout(timer);timer=setTimeout(()=>n.classList.remove('up'),2600)}
const focusEl=el=>el?.focus({preventScroll:true})
const parts=(items,value,prefix,aria)=>`<div class="segments" role="group" aria-label="${esc(aria)}">${items.map(([v,t])=>btn(prefix+v,t,'','',`aria-pressed="${v===value}"`)).join('')}</div>`
document.addEventListener('fullscreenchange',()=>{
  const b=$('[data-act="fullscreen"]')
  if(b){b.innerHTML=icon(document.fullscreenElement?'shrink':'expand');b.title=document.fullscreenElement?'Exit full screen':'Full screen';b.setAttribute('aria-label',b.title)}
})
