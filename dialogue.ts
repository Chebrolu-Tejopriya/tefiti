import {cues} from './character/cues'


const lines=[
 new URL('./character/line0.wav',import.meta.url),
 new URL('./character/line1.wav',import.meta.url),
 new URL('./character/line2.wav',import.meta.url)
]

export function dialogue(){
 const audio=new Audio()
 const listen=document.createElement('button')
 listen.id='listen'
 listen.type='button'
 listen.hidden=true
 document.querySelector('#frame')!.append(listen)
 let line=-1,start=0
 function label(){
  listen.textContent=audio.paused?'▶ Listen':'■ Stop'
 }
 function play(){
  audio.currentTime=0
  audio.play().catch(label)
 }
 audio.onplay=audio.onpause=audio.onended=label
 listen.onclick=()=>audio.paused?play():audio.pause()
 function stop(){
  audio.pause()
  listen.hidden=true
  line=-1
 }
 function begin(chapter:number){
  stop()
  if(!lines[chapter])return
  line=chapter
  start=performance.now()
  audio.src=lines[line].href
  listen.hidden=false
  label()
  if(document.querySelector('#audio')?.getAttribute('aria-pressed')==='true')play()
 }
 function pose(){
  const time=audio.paused&&audio.currentTime===0?performance.now()-start:audio.currentTime*1000
  const events=cues[line]
  let id=0
  if(events&&(!audio.paused||audio.currentTime===0)){
   for(const [at,shape] of events){
    if(at>time+35)break
    id=shape
   }
   if(time>events[events.length-1][0]+150)id=0
  }
  const round=[7,8,9,10,13,16].includes(id)
  return {
   Jaw:id===2?1:id===4?.71:id===6?.29:id===7?.38:id===8?.62:id===0||id===21?0:.13,
   Seal:id===21?1:id===0?.47:id===18?.55:0,
   Purse:round?.92:0,
   Grin:id===6?.83:id===0?.16:.25
  }
 }
 return {begin,stop,pose}
}
