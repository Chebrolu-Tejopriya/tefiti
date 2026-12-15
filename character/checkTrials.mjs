import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 await page.route('**/main.ts*',r=>r.fulfill({contentType:'application/javascript',body:`
  import {Adventure} from '/adventure.ts'
  import {Helm} from '/helm.ts'
  import {sites} from '/story.ts'
  window.solo=()=>{
   const game=new Adventure(), h=new Helm()
   game.done=[0,1,2,3]
   function visit(id){
    h.x=sites[id].x;h.z=sites[id].z
    if(!game.engage(h))throw Error('unavailable '+id)
    while(game.phase==='talk')game.act(h)
   }
   visit(4);game.act(h,true);game.act(h)
   for(const id of [8,9,10]){
    if(id===10)game.done.push(5)
    visit(id)
    if(game.guard||game.companion)throw Error('solo guard')
    const tick=()=>game.tick(.05,h,false)
    for(let i=0;i<300&&game.strain<2;i++)tick()
    if(game.strain!==2)throw Error('misses')
    for(let i=0;i<100&&game.strain;i++)tick()
    if(game.progress||game.strain)throw Error('restart')
    for(let i=0;i<400&&game.trial;i++){
     if(id===10){
      if(Math.abs(game.lane)>.32)game.strike(game.lane>0?0:2)
     }else if(game.cue!==1||game.timer>=1.5)game.strike(game.cue)
     tick()
    }
    if(game.phase!=='after')throw Error('trial '+id)
    game.act(h)
   }
   visit(6)
   for(let i=0;i<20;i++)game.tick(.05,h,false)
   game.act(h)
   if(game.progress!==1)throw Error('deflect')
   for(let i=0;i<40;i++)game.tick(.05,h,false)
   if(game.progress!==0)throw Error('fire miss')
   for(let j=0;j<3;j++){
    for(let i=0;i<20;i++)game.tick(.05,h,false)
    game.act(h)
   }
   game.act(h)
   return game.active
  }
 `}))
 await page.goto('http://localhost:5173')
 await page.waitForFunction(()=>!!window.solo)
 assert.deepEqual(await page.evaluate(()=>window.solo()),[7])
 console.log('Solo choice, missed turns, retries, wind balance, fire counters passed')
}finally{await browser.close()}
