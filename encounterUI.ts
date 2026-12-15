import {symbols} from './emblems'
import type {Adventure} from './adventure'

const badges=symbols.map(path=>{
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="none" stroke="#ffdf98" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="'+path+'"/></svg>'
 return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")'
})
const accents=['#ffb693','#82f2c3','#ffb54c','#ffd489','#ffc989','#71eaf6','#ff8654','#80fbc9','#ff9564','#c5a4ff','#87e2ff']
const $=(selector:string)=>document.querySelector<HTMLElement>(selector)!
const text=(selector:string,value:string)=>{
 const node=$(selector)
 if(node.textContent!==value)node.textContent=value
}
const sequence=Array.from(document.querySelectorAll<HTMLElement>('#sequence span'))
const tones=['Low','Mid','High']
let current=-2
export function displayEncounter(g:Adventure,id:number){
 if(id!==current){
  current=id
  document.body.dataset.encounter=String(id)
  document.body.style.setProperty('--badge',badges[id]??'none')
  document.body.style.setProperty('--accent',accents[id]??'#ffda88')
 }
 const action=g.phase==='play',choice=g.phase==='choice'
 const panel=action||choice
 const rescue=action&&g.task===1
 const drums=action&&g.task===3
 const wind=action&&g.task===10
 const ember=action&&g.task===2
 const fire=action&&g.task===6
 const interaction=$('#interaction')
 interaction.classList.toggle('active',panel&&!rescue)
 interaction.classList.toggle('lanes',g.trial)
 interaction.classList.toggle('choice',choice)
 interaction.classList.toggle('drumming',drums)
 document.body.classList.toggle('deciding',choice)
 $('#pattern').hidden=!panel
 $('#keys').hidden=!g.pattern
 $('#challenge').hidden=!panel||rescue
 $('#balance').hidden=!wind
 $('#sequence').hidden=!drums
 $('#notes').hidden=!rescue
 $('#meter').hidden=!(ember||fire||g.trial)
 $('#act').classList.toggle('pulse',fire&&g.window)
 if(!panel||rescue)return

 let stage='',cue='',hint='',lives='',fraction=0
 if(choice){
  stage='Maui’s choice'
  cue='Who needs Maui?'
  hint='Bring him for one save per challenge, or send him to guide the fishing boats.'
 }else if(ember){
  fraction=g.progress
  stage='Storm rescue · '+Math.floor(100*fraction)+'%'
  cue='Protect the ember'
  hint=g.release?'Release, then hold again':'Hold until the flame fills the bar'
 }else if(fire){
  fraction=g.timer/g.period
  stage='Fire reef · '+g.progress+' / 3'
  cue=g.window?'Offer light now':fraction>.93?'Wait for the next beat':'Watch the heartbeat'
  hint='Press when the spark reaches the gold band'
  lives=g.guard?'Maui ♥':''
 }else if(drums){
  stage='Drum circle · '+g.progress+' / 5'
  cue=g.listening?'Listen to the beat':'Echo the rhythm'
  const beat=Math.floor((g.timer-.45)/.8)
  sequence.forEach((el,i)=>{
   const value=i<g.progress?'✓':g.listening&&beat>=i?tones[g.rhythm[i]]:'·'
   if(el.textContent!==value)el.textContent=value
   el.classList.toggle('sounded',g.listening&&beat===i)
   el.classList.toggle('played',i<g.progress)
  })
 }else if(g.trial){
  fraction=1-g.timer/g.interval
  const time=Math.max(0,g.interval-g.timer).toFixed(1)+'s'
  stage=(wind?'Cyclone':g.task===9?'Blue hole':'Husk fleet')+' · '+g.progress+' / '+g.rounds+' · '+time
  lives='♥'.repeat(3-g.strain)+'♡'.repeat(g.strain)
  hint=g.guard?'Maui can block one hit':''
  if(wind){
   cue=Math.abs(g.lane)<.27?'Hold steady':g.lane>0?'Lean left':'Lean right'
   hint='Wind from the '+(g.cue===0?'left':'right')+' · Stay in the blue'
   $('#balance i').style.left=(50+g.lane/1.45*50)+'%'
  }else if(g.cue===1){
   hint='Press up when the shell opens'
   cue=g.timer<g.interval*.42?'Wait for the shell':'Pull the hook up'
  }else cue=g.cue===0?'Dodge left':'Dodge right'
 }
 text('#stage',stage+(g.rated&&g.clean?' · ★ +75':''))
 text('#cue',cue)
 text('#lives',lives)
 text('#feedback',g.toastTime>0?g.toast:hint)
 $('#meter').classList.toggle('fire',fire)
 $('#meter i').style.width=Math.max(0,Math.min(100,fraction*100))+'%'
}
