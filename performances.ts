import {journey} from './character/journey'

export function performances(){
 let recording:AudioBuffer|undefined,source:AudioBufferSourceNode|undefined
 let started=0,mutedAt=0,current='',audible=false
 function load(context:AudioContext){
  fetch(new URL('./character/journey.wav',import.meta.url)).then(r=>r.arrayBuffer())
   .then(bytes=>context.decodeAudioData(bytes)).then(buffer=>recording=buffer)
   .catch(()=>console.warn('Voice track unavailable. Subtitles remain active.'))
 }
 function stop(){
  source?.stop();source=undefined;current=''
 }
 function cue(line:string,context?:AudioContext){
  const clip=journey[line],on=!!recording&&context?.state==='running'
  if(line!==current||on!==audible){
   stop();current=line;audible=on;mutedAt=performance.now()
   if(clip&&context&&on){
    source=context.createBufferSource();source.buffer=recording!
    source.connect(context.destination);started=context.currentTime
    source.start(started,clip[0]/1000,clip[1]/1000)
   }
  }
  if(!clip)return 0
  const time=on?(context!.currentTime-started)*1000:performance.now()-mutedAt
  if(time>clip[1])return 0
  let id=0
  for(const [at,shape] of clip[2]){
   if(at>time+25)break
   id=shape
  }
  return id
 }
 return {cue,load,stop}
}
