import {dist,type Point,Helm} from './helm'
import {available,sites,rayPath,shells} from './story'
export class Adventure{
 done:number[]=[]
 found:number[]=[]
 medals:number[]=[]
 // One optional three-stroke run per chapter. Only completed runs persist.
 runs:number[]=[]
 strokes={active:false,cycle:-1,position:0,hits:0,used:false,feedback:''}
 get inTime(){return Math.abs(this.strokes.position-.5)<=.145}
 paddleWindow(phase:number,available:boolean){
  const r=this.strokes
  if(!available||this.phase!=='roam'||this.runs.includes(this.done.length)){
   r.active=false;r.hits=0;r.used=false;r.feedback=''
   return
  }
  // Phase zero is the downward stroke. Centre that beat in the gold band.
  const beat=phase/(2*Math.PI)+.5,cycle=Math.floor(beat)
  r.position=beat-cycle
  if(!r.active||cycle!==r.cycle){
   if(!r.used||cycle!==r.cycle+1)r.hits=0
   r.used=false;r.feedback='';r.cycle=cycle
  }
  r.active=true
  if(!r.used&&r.position>.645&&r.hits){r.hits=0;r.feedback='Missed'}
 }
 paddle(helm:Helm){
  const r=this.strokes
  if(!r.active||r.used||this.phase!=='roam'||helm.swimmer)return
  r.used=true
  if(!this.inTime){
   r.hits=0;r.feedback=r.position<.5?'Too early':'Too late'
   return 'miss'
  }
  r.feedback='On beat'
  if(++r.hits<3)return 'hit'
  r.active=false
  this.runs.push(this.done.length)
  helm.wind=1
  this.notice('Perfect rhythm · +30 points · Tailwind ready')
  return 'win'
 }
 clean=true
 get rated(){return [1,3,6,8,9,10].includes(this.task)}
 get score(){return this.done.length*100+this.found.length*50+this.medals.length*75+this.runs.length*30}
 get rank(){return this.score>=1700?'Master Wayfinder':this.score>=1050?'Wayfinder':this.score>=500?'Voyager':this.score>=200?'Sailor':'Deckhand'}
 task=-1
 phase='roam'
 line=0
 progress=0
 timer=0
 total=0
 lead={...rayPath[0]}
 companion=false
 toast=''
 toastTime=0
 pulse=0
 beat=0
 tone=0
 readonly rhythm=[0,2,1,0,2]
 lane=0
 strain=0
 guard=false
 get trial(){return this.task>=8&&this.phase==='play'}
 get rounds(){return this.task===8?4:this.task===9?3:5}
 get cue(){
  if(this.task===9&&this.progress===2)return 1
  return [0,2,2,0,2][(this.progress+this.task)%5]
 }
 get interval(){return (this.task===10?2.35:2.8)+(this.companion?.55:0)}
 get pattern(){return this.phase==='play'&&(this.task===1||this.task===3||this.trial)}
 get listening(){return this.task===3&&this.timer<4.5}
 get expected(){return this.task===1?[2,0,1][this.progress]:this.rhythm[this.progress]}
 strike(index:number){
  if(!this.pattern||this.listening)return
  if(this.trial){
   if(this.task===10){
    this.lane=Math.max(-1,Math.min(1,this.lane+(index-1)*.42))
   }else if(this.cue===1){
    if(index===1&&this.timer>=this.interval*.42){this.progress++;this.after()}
    else{this.clean=false;this.notice('Wait for the shell to open')}
   }else this.lane=index-1
   return
  }
  this.beat=1;this.tone=index
  if(index===this.expected){
   this.toastTime=0
   if(++this.progress===(this.task===1?3:this.rhythm.length))this.after()
  }else if(this.task===3){
   this.clean=false;this.progress=0;this.timer=0;this.notice('Listen once more')
  }else{this.clean=false;this.notice('The knot is caught. Pull in the direction shown.')}
 }
 release=false
 notice(text:string){
  this.toast=text
  this.toastTime=this.trial?.75:this.task===6?.55:3
 }
 get active(){return available(this.done)}
 get scene(){return this.phase!=='roam'&&this.phase!=='escort'}
 get restoring(){return this.phase==='return'}
 get speech(){
  if(this.task<0)return ''
  const site=sites[this.task]
  if(this.phase==='talk'){
   if(this.task===6&&this.line===0&&!this.companion)return 'Moana|The fleet is safe now, Maui. I have to do this part alone.'
   return site.lines[this.line]
  }
  if(this.phase==='after')return site.ending[this.line]
  if(this.phase==='return')return this.timer>8?'Moana|I’ll bring them home.':this.timer>3?'Te Fiti|Can you hear it now?':''
  if(this.phase==='escort'&&this.timer<5)return 'Tala|Stay close, child. I’ll wait if you fall behind.'
  if(this.phase==='choice')return 'Moana|What do I ask of him?'
  return ''
 }
 get button(){
  if(this.phase==='choice')return 'Come with me'
  if(this.phase==='play')return ['','Pull knot','Hold to shield','Strike drum','','','Offer light'][this.task]
  if(this.phase==='after'&&this.task===7)return 'Give the Heart'
  return 'Continue'
 }
 get hint(){
  if(this.phase==='choice')return 'Choose Maui’s part in the journey'
  if(this.phase!=='play')return ''
  if(this.trial){
   const side=this.cue===0?'left':'right'
   if(this.task===10)return 'Wind from the '+side+' · '+(Math.abs(this.lane)<.27?'Hold steady':this.lane>0?'Tap left':'Tap right')+' · '+this.progress+'/5'
   if(this.cue===1)return this.timer<this.interval*.42?'Watch the shell…':'Pull the star hook ↑'
   return (this.task===8?'Raider':'Pincer')+' · Dodge '+side+' · '+this.progress+'/'+this.rounds
  }
  switch(this.task){
   case 1:return 'Slide the knot '+['left','up','right'][this.expected]+' · Swipe or tap the matching arrow'
   case 2:return 'Keep the ember covered · '+Math.floor(this.progress*100)+'%'
   case 3:return this.listening?'Listen and watch the five notes':'Your turn · '+this.progress+'/5 · Repeat the notes in order'
   case 6:return 'Deflect the fire on the beat · '+this.progress+'/3 · '+(this.window?'Now':'Breathe…')
  }
  return ''
 }
 get period(){return this.task===1?2.4:this.task===3?1.45:1.95}
 get window(){return this.timer>=this.period*.48&&this.timer%this.period>=this.period*.48&&this.timer%this.period<this.period*.93}
 target(i:number){return i===5?this.lead:sites[i]}
 closest(helm:Point){
  return this.active.slice().sort((a,b)=>dist(helm,this.target(a))-dist(helm,this.target(b)))[0]??-1
 }
 engage(helm:Helm){
  const id=this.closest(helm)
  if(id<0||dist(helm,this.target(id))>sites[id].radius)return false
  helm.path=[];helm.speed=helm.rudder=helm.burst=0
  this.clean=true
  this.lane=this.strain=0;this.guard=this.companion
  this.task=id;this.progress=this.line=this.timer=0;this.phase='talk'
  this.toastTime=0
  return true
 }
 after(){this.toastTime=0;this.phase='after';this.timer=this.line=0}
 act(helm:Helm,alternate=false){
  const id=this.task
  if(this.phase==='roam'){this.engage(helm);return}
  if(this.phase==='choice'){
   this.companion=!alternate
   this.after()
  }else if(this.phase==='talk'&&++this.line>=sites[id].lines.length){
   this.timer=this.line=0
   if(id===4)this.phase='choice'
   else if(id===5)this.phase='escort'
   else if([1,2,3,6,8,9,10].includes(id)){this.phase='play';this.release=true}
   else this.after()
  }else if(this.phase==='play'&&id===6){
   if(this.window){
    this.progress++;this.pulse=1;this.timer=0;this.toastTime=0
    if(this.progress>=3)this.after()
   }else{this.clean=false;this.notice('Wait for the pulse')}
  }else if(this.phase==='after'&&++this.line>=sites[id].ending.length){
   this.timer=this.line=0
   if(id===7){this.phase='return';return}
   const gold=this.rated&&this.clean
   if(gold&&!this.medals.includes(id))this.medals.push(id)
   this.done.push(id);this.phase='roam';this.task=-1;this.progress=0
   this.notice(gold?'★ Flawless · +175 points · '+this.rank:id===0?'Open the map to choose your first rescue or drum circle.':id>=1&&id<=3?(this.active.includes(4)?'All three voices found. Meet Maui at the twin peaks.':'Open the map · '+this.active.length+' more voices to find'):id===4?(this.companion?'Maui is aboard. He can save one missed turn per encounter.':'Maui will guide the fleet home.'):sites[id].name+' · Complete')
  }
 }
 tick(dt:number,helm:Helm,held:boolean,turn=0){
  this.total+=dt
  this.toastTime-=dt
  const before=this.window
  this.timer+=dt
  this.pulse=Math.max(0,this.pulse-dt*1.15)
  this.beat=Math.max(0,this.beat-dt*2)
  if(!held)this.release=false
  if(this.phase==='play'){
   if(this.trial){
    if(this.task===10){
     const wind=(1-this.cue)*(.64+.22*Math.sin(this.timer*4))
     this.lane=Math.max(-1.45,Math.min(1.45,this.lane+dt*(wind+turn*1.36)))
    }else if(turn&&this.cue!==1)this.lane=Math.sign(turn)
    if(this.timer>=this.interval){
     const pass=this.task===10?Math.abs(this.lane)<.65:this.cue!==1&&this.lane===this.cue-1
     if(!pass)this.clean=false
     if(pass||this.guard&&this.cue!==1){
      if(!pass){this.guard=false;this.notice('Maui steadies the canoe!')}
      this.progress++;this.beat=1
      if(this.progress>=this.rounds)this.after()
     }else{
      this.strain++
      this.notice(this.strain>=3?'Regroup and try again':this.cue===1?'Pull ↑ when the shell opens':'Hit! Change course')
      if(this.strain>=3){this.progress=this.strain=0;this.guard=this.companion}
     }
     this.lane=this.timer=0
    }
   }else if(this.task===3){
    const index=Math.floor((this.timer-.45)/.8)
    if(index>=0&&index<this.rhythm.length&&this.timer-dt<.45+index*.8){
     this.tone=this.rhythm[index];this.beat=1
    }
   }else if(this.task===2){
    this.progress=Math.max(0,this.progress+dt*(held&&!this.release?.36:-.15))
    if(this.progress>=1)this.after()
   }else if(this.task===6){
    if(this.window&&!before)this.beat=1
    if(this.timer>=this.period){
     this.timer=0
     this.clean=false
     if(this.guard){this.guard=false;this.pulse=1;this.notice('Maui deflected the fire!')}
     else{this.progress=Math.max(0,this.progress-1);this.notice('Fire broke through!')}
    }
   }
  }
  if(this.phase==='escort'){
   const next=rayPath[this.progress+1]
   const gap=dist(this.lead,next)
   if(dist(helm,this.lead)<27){
    const f=Math.min(1,dt*10/Math.max(gap,.01))
    this.lead.x+=(next.x-this.lead.x)*f
    this.lead.z+=(next.z-this.lead.z)*f
    if(f===1&&++this.progress===rayPath.length-1){this.after();helm.path=[];helm.speed=0}
   }
  }
  if(!this.scene)shells.forEach((p,i)=>{
   if(!this.found.includes(i)&&dist(p,helm)<3.6){this.found.push(i);helm.shells=this.found.length;helm.wind=1;this.notice('Shell '+helm.shells+'/10 · +50 points · Tailwind refilled')}
  })
 }
 snapshot(helm:Helm){
  return {x:helm.x,z:helm.z,heading:helm.heading,wind:helm.wind,runs:[...this.runs],medals:[...this.medals],done:this.done,found:this.found,total:this.total,companion:this.companion,escort:this.phase==='escort'?{lead:this.lead,progress:this.progress}:null}
 }
}
