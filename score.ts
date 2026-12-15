import {storm,night} from './ocean'

// Two interleaving phrases in 6/8. Schedule against the audio clock so that
// instruments keep time even when a frame takes longer to render.
export function score(ctx:AudioContext){
 const music=ctx.createGain(),echo=ctx.createDelay(),feedback=ctx.createGain()
 music.gain.value=.39;echo.delayTime.value=.37;feedback.gain.value=.18
 music.connect(ctx.destination);music.connect(echo).connect(feedback).connect(ctx.destination)
 feedback.connect(echo)
 const pitch=(midi:number)=>440*2**((midi-69)/12)
 function voice(at:number,root:number,amplitude:number,length:number,pluck:boolean){
  for(const [ratio,weight] of [[1,1],[2.002,.21],[3.005,.1]]){
   const o=ctx.createOscillator(),g=ctx.createGain()
   const f=pitch(root)*ratio
   o.frequency.setValueAtTime(f*(pluck?1.011:.994),at)
   o.frequency.exponentialRampToValueAtTime(f,at+.12)
   g.gain.setValueAtTime(.0001,at)
   g.gain.exponentialRampToValueAtTime(amplitude*weight,at+(pluck?.011:.44))
   g.gain.exponentialRampToValueAtTime(.0001,at+length)
   o.connect(g).connect(music);o.start(at);o.stop(at+length+.01)
  }
 }
 const chords=[[50,57,62,66],[45,52,59,64],[47,54,62,66],[43,50,59,62],[50,57,62,66],[45,52,61,64],[43,50,57,62],[45,52,59,64]]
 const phrase=[74,76,78,81,78,76,73,69,71,74,78,76,74,71,69,66]
 let time=0,step=0
 return (play:boolean,dialogue:boolean,drum:boolean,ending:boolean)=>{
  const now=ctx.currentTime
  music.gain.setTargetAtTime(!play||drum?.001:dialogue?.14:ending?.54:.36,now,.19)
  if(!play||drum||ctx.state!=='running')return
  if(time<now)time=now+.03
  while(time<now+.3){
   const bar=Math.floor(step/6)%8,sub=step%6,chord=chords[bar]
   const change=storm.value>.55?-3:night.value>.5?5:0
   if(sub===0){
    for(const m of chord)voice(time,m+change,.054,3.36,false)
    voice(time,chord[0]-12+change,.096,1.57,true)
   }
   if(sub===3)voice(time,chord[1]+change,.046,1.64,true)
   if(step%96<48||ending){
    if(sub===0||sub===3)voice(time,phrase[bar*2+sub/3]+change,.12,2.03,true)
    if(sub===2||sub===5)voice(time,chord[sub===2?2:3]+change,.043,1.49,true)
   }
   time+=.323;step++
  }
 }
}
